/**
 * SaleService
 *
 * Handles all business logic related to sales.
 * Uses MongoDB transactions to ensure atomicity of sale operations.
 *
 * ⚠️ IMPORTANT - PHASE 5 GOVERNANCE:
 * ===================================
 * Sale is a WORKFLOW document ONLY.
 *
 * ❌ NEVER use Sale model for:
 *   - Statistics calculations
 *   - Financial reporting
 *   - Revenue calculations
 *   - Profit calculations
 *   - TVA calculations
 *   - Cashier performance tracking
 *
 * ✅ ALWAYS use SalesTransactionItem for:
 *   - All statistics
 *   - All financial calculations
 *   - All reporting
 *   - All analytics
 *
 * Sale's role:
 *   - Workflow entry point (UI)
 *   - Business process document
 *   - Invoice creation source
 *   - Historical record (workflow)
 *
 * Financial truth source:
 *   - SalesTransactionItem (canonical)
 *   - Sale creates STI (dual-write)
 *   - Statistics read from STI only
 *
 * This service contains legacy methods marked @deprecated.
 * They exist for backward compatibility only.
 * New code MUST use SalesTransactionItem.
 */

import Sale from "../models/Sale.js";
import Product from "../models/Product.js";
import SalesTransactionItem from "../models/SalesTransactionItem.js";
import InventoryLog from "../models/InventoryLog.js";
import Invoice from "../models/Invoice.js";
import Guarantee from "../models/Guarantee.js";
import ProductService from "./ProductService.js";
import InvoiceService from "./InvoiceService.js";
import { restoreFifoAndSyncStock } from "../utils/fifoUtils.js";
import { createError } from "../utils/errorFactory.js";
import {
  salePopulateConfig,
  productPopulateConfig,
} from "../utils/populateConfigs.js";
import { formatPagination, calculateSkip } from "../utils/pagination.js";
import {
  validateProduct,
  validateUser,
  validateManager,
} from "../utils/validators.js";
import {
  shouldUseSTIForStats,
  shouldVerifySTIStats,
} from "../utils/featureFlags.js";
import { verifyStatsResults } from "../utils/statsVerification.js";
import { validateCustomerForVATInvoice } from "../utils/vatCustomerValidator.js";
import mongoose from "mongoose";
import {
  logTransactionAbort,
  recordTransactionAttempt,
  logSTICreationFailure,
} from "../utils/monitoring.js";

/**
 * FIFO-Only Cost Computation (Phase 6: FIFO Lockdown)
 *
 * 🔒 FIFO ENFORCEMENT:
 * - NO fallback to Product.purchasePrice
 * - NO legacy cost path
 * - Hard failure if FIFO batches are insufficient
 *
 * This function consumes stock from FIFO batches and calculates cost.
 * If there are not enough FIFO batches, it throws an error immediately.
 *
 * @param {Object} params
 * @param {ObjectId} params.productId - Product ID
 * @param {number} params.quantity - Quantity to consume
 * @param {Object} params.session - MongoDB session for transaction
 * @param {Object} params.logContext - Context for logging
 * @returns {Object} { unitCostHT, costHT, costSource: "FIFO", fifoConsumedQty }
 * @throws {Error} FIFO_BATCHES_EXHAUSTED if not enough FIFO batches
 */
async function computeAndConsumeFifoCost({
  productId,
  quantity,
  session,
  logContext,
}) {
  let remainingToCost = quantity;
  let fifoConsumedQty = 0;
  let fifoCostHT = 0;

  while (remainingToCost > 0) {
    const batch = await InventoryLog.findOne({
      product: productId,
      remainingQty: { $ne: null, $gt: 0 },
    })
      .sort({ createdAt: 1, _id: 1 })
      .session(session)
      .lean();

    // 🔒 FIFO ENFORCEMENT: No batches = Hard failure (NO FALLBACK)
    if (!batch) {
      throw createError(
        `Stock FIFO insuffisant pour ce produit. Quantité demandée: ${quantity}, disponible en FIFO: ${fifoConsumedQty}. Veuillez d'abord ajouter du stock.`,
        "FIFO_BATCHES_EXHAUSTED",
        400
      );
    }

    const consumeQty = Math.min(batch.remainingQty, remainingToCost);

    const updateResult = await InventoryLog.updateOne(
      {
        _id: batch._id,
        remainingQty: { $ne: null, $gte: consumeQty },
      },
      { $inc: { remainingQty: -consumeQty } },
      { session }
    );

    if (updateResult.modifiedCount !== 1) {
      throw createError(
        "Concurrent inventory update detected. Please retry.",
        "INVENTORY_BATCH_CONFLICT",
        409
      );
    }

    fifoConsumedQty += consumeQty;
    fifoCostHT += consumeQty * (batch.purchasePrice || 0);
    remainingToCost -= consumeQty;
  }

  // 🔒 FIFO-Only: No legacy cost, no fallback
  const costHT = fifoCostHT;
  const unitCostHT = quantity > 0 ? costHT / quantity : 0;

  // ✅ costSource is ALWAYS "FIFO" now (enforced)
  const costSource = "FIFO";

  console.warn("[FIFO] Cost computed successfully", {
    costSource,
    productId: productId?.toString?.() || productId,
    quantity,
    fifoConsumedQty,
    unitCostHT,
    costHT,
    ...logContext,
  });

  return { unitCostHT, costHT, costSource, fifoConsumedQty };
}

class SaleService {
  /**
   * Register a sale (atomic transaction)
   * Creates sale record and updates product stock atomically
   * Phase 2: Also creates invoice after successful sale
   * @param {Object} data - Sale data
   * @param {string} data.productId - Product ID
   * @param {number} data.quantity - Quantity sold
   * @param {number} data.sellingPrice - Selling price per unit
   * @param {string} data.cashierId - Cashier user ID
   * @param {Object} [data.customer] - Customer information (for invoice)
   * @param {string} [data.customer.name] - Customer name
   * @param {string} [data.customer.phone] - Customer phone
   * @returns {Promise<Object>} Created sale with product, stock info, and invoice
   * @throws {Error} If validation fails, product not found, or insufficient stock
   */
  static async registerSale(data) {
    const { productId, quantity, sellingPrice, cashierId } = data;

    // Validate required fields
    if (!productId || !quantity || !sellingPrice || !cashierId) {
      throw createError(
        "Missing required fields: productId, quantity, sellingPrice, cashierId",
        "VALIDATION_ERROR"
      );
    }

    // Validate quantity
    if (quantity <= 0 || !Number.isInteger(quantity)) {
      throw createError(
        "Quantity must be a positive integer",
        "INVALID_QUANTITY"
      );
    }

    // TVA System: sellingPrice from user input is sellingPriceHT (HT = Hors Taxe)
    const sellingPriceHT = sellingPrice;

    // Validate selling price HT
    if (sellingPriceHT <= 0) {
      throw createError(
        "Selling price HT must be greater than 0",
        "INVALID_PRICE"
      );
    }

    // TVA System: Get TVA rate from data, default to 0 if not provided
    // ⚠️ Do NOT guess or hardcode TVA rates - must be provided or default to 0
    const tvaRate =
      data.tvaRate !== undefined && data.tvaRate !== null
        ? Number(data.tvaRate)
        : 0;

    // Validate TVA rate (must be between 0 and 1)
    if (tvaRate < 0 || tvaRate > 1) {
      throw createError(
        "TVA rate must be between 0 and 1 (0% to 100%)",
        "INVALID_TVA_RATE"
      );
    }

    // TVA System: Calculate TVA amounts
    // tvaAmount = sellingPriceHT * tvaRate (per unit)
    const tvaAmount = sellingPriceHT * tvaRate;

    // sellingPriceTTC = sellingPriceHT * (1 + tvaRate) (per unit)
    const sellingPriceTTC = sellingPriceHT * (1 + tvaRate);

    // Start MongoDB transaction
    const session = await mongoose.startSession();
    session.startTransaction();

    // Record transaction attempt for monitoring
    recordTransactionAttempt("SALE");

    try {
      // Validate product exists (within session)
      await validateProduct(productId, session);

      // Phase 1: Populate product with all relationships for snapshot
      // Use exec() to ensure populate completes, then convert to plain object
      const populatedProductDoc = await Product.findById(productId)
        .populate(productPopulateConfig)
        .session(session)
        .exec();

      if (!populatedProductDoc) {
        throw createError(
          "Le produit est introuvable",
          "PRODUCT_NOT_FOUND",
          404
        );
      }

      // 🔒 PRICING LIFECYCLE: Block sale if product has no pricing
      // Products must have priceRange configured via PricingService before they can be sold
      if (
        !populatedProductDoc.priceRange?.min ||
        !populatedProductDoc.priceRange?.max
      ) {
        throw createError(
          "Produit non tarifé. Veuillez définir le prix via l'interface de tarification avant la vente.",
          "PRODUCT_NOT_PRICED",
          400
        );
      }

      // Convert to plain object for easier access
      const populatedProduct = populatedProductDoc.toObject();

      if (!populatedProduct) {
        throw createError(
          "Le produit est introuvable",
          "PRODUCT_NOT_FOUND",
          404
        );
      }

      // Validate cashier exists (within session)
      const cashier = await validateUser(cashierId, session);

      // Check if cashier account is suspended
      if (cashier.isSuspended) {
        throw createError(
          "Votre compte a été suspendu temporairement par l'administration. Veuillez contacter votre gestionnaire.",
          "ACCOUNT_SUSPENDED",
          403
        );
      }

      // Validate sufficient stock
      if (populatedProduct.stock < quantity) {
        throw createError("Stock insuffisant", "INSUFFICIENT_STOCK");
      }

      // 🔒 FIFO GUARD: Verify FIFO batches have sufficient stock before proceeding
      // This is an early check to provide clear error message before heavy processing
      const availableFifoStock = await InventoryLog.aggregate([
        {
          $match: {
            product: new mongoose.Types.ObjectId(productId),
            remainingQty: { $gt: 0 },
          },
        },
        { $group: { _id: null, total: { $sum: "$remainingQty" } } },
      ]).session(session);

      const totalFifoStock = availableFifoStock[0]?.total || 0;
      if (totalFifoStock < quantity) {
        throw createError(
          `Stock FIFO insuffisant. Disponible: ${totalFifoStock}, demandé: ${quantity}. Veuillez initialiser le stock FIFO ou ajouter du stock.`,
          "INSUFFICIENT_FIFO_STOCK",
          400
        );
      }

      // Validate price range (if product has priceRange set)
      // ⚠️ Price range validation uses sellingPriceHT (HT values)
      let priceOverride = false;
      if (
        populatedProduct.priceRange?.min &&
        populatedProduct.priceRange?.max
      ) {
        // Check if price HT is outside range
        const isPriceOutsideRange =
          sellingPriceHT < populatedProduct.priceRange.min ||
          sellingPriceHT > populatedProduct.priceRange.max;

        if (isPriceOutsideRange) {
          // Non-blocking rule: allow completing the sale even if outside min/max.
          // We keep tracking the condition via priceOverride for auditing.
          priceOverride = true;
        }
      }

      // Phase 1: Build product snapshot (identity + display + business fields)
      // ⚠️ TVA System: productSnapshot MUST NOT contain any TVA fields
      // Get category ID - handle both populated and non-populated cases
      let categoryId = null;
      if (populatedProduct.subCategory?.category) {
        // Category is populated (object with _id)
        const category = populatedProduct.subCategory.category;
        categoryId = category._id || category;
      }

      const productSnapshot = {
        // ⚠️ IDENTITY FIELDS (for aggregations - must be stable)
        productId: populatedProduct._id,
        categoryId: categoryId,
        subCategoryId:
          populatedProduct.subCategory?._id ||
          populatedProduct.subCategory ||
          null,

        // 🔒 REFERENCE-FIRST: Primary identifiers for invoices
        reference: populatedProduct.reference || null,
        designation: populatedProduct.specs?.designation || null,
        // TODO: Legacy cleanup - remove name field after full migration to reference-first
        // ⚠️ DISPLAY FIELDS (for display only - can change)
        name: populatedProduct.name,
        brand: populatedProduct.brand?.name || "",
        category: populatedProduct.subCategory?.category?.name || "",
        subCategory: populatedProduct.subCategory?.name || "",

        // ⚠️ BUSINESS FIELDS (for historical accuracy)
        purchasePrice: populatedProduct.purchasePrice, // HT only
        priceRange: populatedProduct.priceRange || null,
        warranty: populatedProduct.warranty || {
          enabled: false,
          durationMonths: null,
        },
        // ❌ NO TVA fields here - TVA is a financial event, not a product attribute
      };

      // TVA System: Create sale record with TVA fields in Sale entity (not in productSnapshot)
      const sale = new Sale({
        product: productId,
        quantity,
        // TVA System: Financial fields in Sale entity (single source of truth for money)
        sellingPriceHT, // User input (HT)
        tvaRate, // TVA rate snapshot at sale time
        tvaAmount, // TVA amount per unit (calculated)
        sellingPriceTTC, // Selling price TTC per unit (calculated)
        saleDocumentType: data.saleDocumentType || "NONE", // Document creation decision (independent of TVA)
        cashier: cashierId,
        priceOverride, // Track if price was overridden
        productSnapshot, // Snapshot for historical data integrity (NO TVA fields)
      });

      await sale.save({ session });

      // 🔒 FIFO LOCKDOWN: Cost MUST come from FIFO batches only (no fallback)
      const { unitCostHT, costHT } = await computeAndConsumeFifoCost({
        productId,
        quantity,
        session,
        logContext: { sourceType: "SALE", sourceId: sale._id?.toString?.() },
      });

      const stiProductSnapshot = {
        ...productSnapshot,
        purchasePrice: unitCostHT, // 🔒 FIFO-Only: Cost from InventoryLog batches
      };

      // Phase 1: Create SalesTransactionItem (dual-write) - within same transaction
      let salesTransactionItem = null;
      try {
        // Generate transaction number
        const dateStr = `${sale.createdAt.getFullYear()}${String(
          sale.createdAt.getMonth() + 1
        ).padStart(
          2,
          "0"
        )}${String(sale.createdAt.getDate()).padStart(2, "0")}`;
        const saleIdShort = sale._id.toString().slice(-4);
        const transactionNumber = `SALE-${dateStr}-${saleIdShort}`;

        // Create SalesTransactionItem from sale data
        salesTransactionItem = new SalesTransactionItem({
          transactionNumber,
          sourceType: "SALE",
          sourceId: sale._id,
          sourceItemIndex: 0, // Sale always has index 0
          transactionDate: sale.createdAt || new Date(),
          cashier: cashierId,
          productSnapshot: stiProductSnapshot,
          quantity: quantity,
          unitPriceHT: sellingPriceHT,
          tvaRate: tvaRate,
          tvaAmount: tvaAmount,
          unitPriceTTC: sellingPriceTTC,
          lineTotalHT: quantity * sellingPriceHT,
          lineTotalTTC: quantity * sellingPriceTTC,
          lineTvaAmount: quantity * tvaAmount,
          costHT: costHT,
          profit: quantity * sellingPriceHT - costHT,
          status: "active",
          priceOverride: priceOverride,
        });

        await salesTransactionItem.save({ session });

        // Link Sale to SalesTransactionItem
        sale.transactionItemId = salesTransactionItem._id;
        await sale.save({ session });
      } catch (error) {
        // If STI creation fails, transaction will rollback (atomicity)
        // Log STI creation failure for monitoring (non-blocking)
        logSTICreationFailure("SALE", sale._id, error).catch((alertError) => {
          console.error("[Monitoring] Alert logging error:", alertError);
        });
        console.error(
          "[SaleService] Failed to create SalesTransactionItem:",
          error
        );
        throw createError(
          "Failed to create sales transaction item",
          "STI_CREATION_FAILED",
          500
        );
      }

      // Update product stock using ProductService (with session support)
      await ProductService.adjustStock(productId, -quantity, session);

      // Get updated product to check low stock
      const updatedProduct = await Product.findById(productId).session(session);

      // Commit transaction
      await session.commitTransaction();

      // Populate sale for response
      const populatedSale = await Sale.findById(sale._id)
        .populate(salePopulateConfig)
        .lean();

      // CORRECTED: Always create a document (RECEIPT or INVOICE)
      // Customer data is optional - invoice will use null/default values if not provided
      let invoice = null;
      let invoiceError = null;

      const saleDocumentType = data.saleDocumentType || "RECEIPT"; // Default to RECEIPT if not specified

      // Phase 2: Validate customer data for VAT invoices
      // Only validate if TVA is enabled AND document type is INVOICE
      if (tvaRate > 0 && saleDocumentType === "INVOICE") {
        validateCustomerForVATInvoice(data.customer, tvaRate, saleDocumentType);
      }

      // Always create document (RECEIPT or INVOICE)
      try {
        invoice = await InvoiceService.createInvoiceFromSale({
          saleId: sale._id.toString(),
          documentType: saleDocumentType, // "RECEIPT" or "INVOICE"
          customer: data.customer || null, // Optional - can be null
          productId: productId.toString(),
          quantity,
          sellingPriceHT: sellingPriceHT, // HT price
          tvaRate: tvaRate, // TVA rate (may be 0)
          cashierId: cashierId.toString(),
          saleDate: sale.createdAt || new Date(),
          serialNumber: data.serialNumber || null, // Serial number for warranty tracking
        });
      } catch (error) {
        // Log error but don't fail the sale
        invoiceError = error;
        console.error("Failed to create document for sale:", sale._id, error);
      }

      return {
        sale: populatedSale,
        newStock: updatedProduct.stock,
        isLowStock: updatedProduct.stock <= updatedProduct.lowStockThreshold,
        invoice: invoice
          ? {
              invoiceId: invoice._id.toString(),
              invoiceNumber: invoice.invoiceNumber,
              documentType: invoice.documentType,
              documentTitle: invoice.documentTitle,
            }
          : null,
        invoiceError: invoiceError
          ? {
              message: invoiceError.message || "Failed to create invoice",
              code: invoiceError.code || "INVOICE_CREATION_FAILED",
            }
          : null,
      };
    } catch (error) {
      // Abort transaction on error
      await session.abortTransaction();
      // Log transaction abort for monitoring (non-blocking)
      logTransactionAbort("SALE", error).catch((alertError) => {
        console.error("[Monitoring] Alert logging error:", alertError);
      });
      throw error;
    } finally {
      session.endSession();
    }
  }

  /**
   * Get sales with filters, sorting, and pagination
   * @param {Object} filters - Filter options
   * @param {string} filters.productId - Filter by product
   * @param {string} filters.cashierId - Filter by cashier
   * @param {string} filters.startDate - Start date (ISO format)
   * @param {string} filters.endDate - End date (ISO format)
   * @param {string} filters.status - Filter by status: "active" | "cancelled" | "returned" | "all" (default: "all")
   * @param {string} filters.sortBy - Sort field (default: 'createdAt')
   * @param {string} filters.sortOrder - Sort order ('asc' or 'desc', default: 'desc')
   * @param {number} filters.page - Page number (default: 1)
   * @param {number} filters.limit - Items per page (default: 20)
   * @returns {Promise<Object>} Sales array and pagination metadata
   */
  /**
   * Get sales with filters, sorting, and pagination
   *
   * ⚠️ IMPORTANT - STI Compliance:
   * =============================
   * @workflow-only
   *
   * This method returns Sale records as WORKFLOW DOCUMENTS ONLY.
   * It is used for displaying individual sale records, not for statistics.
   *
   * ✅ Use this method for:
   *   - Displaying sale history
   *   - Showing individual sale records
   *   - Filtering and searching sales
   *
   * ❌ DO NOT use this method for:
   *   - Statistics calculations
   *   - Financial reporting
   *   - Revenue calculations
   *   - Analytics
   *
   * ✅ For statistics, use:
   *   - SalesTransactionItem (STI) via StatisticsService
   *   - SalesTransactionItem (STI) via FinanceService
   *
   * @param {Object} filters - Filter options
   * @returns {Promise<Object>} Sales array and pagination metadata
   */
  static async getSales(filters = {}) {
    const {
      productId,
      cashierId,
      startDate,
      endDate,
      status = "all",
      sortBy = "createdAt",
      sortOrder = "desc",
      page = 1,
      limit = 20,
    } = filters;

    // Build query
    const query = {};

    if (productId) {
      query.product = productId;
    }

    if (cashierId) {
      query.cashier = cashierId;
    }

    // Filter by status if specified
    if (status && status !== "all") {
      query.status = status;
    }

    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) {
        query.createdAt.$gte = new Date(startDate);
      }
      if (endDate) {
        query.createdAt.$lte = new Date(endDate);
      }
    }

    // Build sort
    const sort = {};
    sort[sortBy] = sortOrder === "asc" ? 1 : -1;

    // Calculate pagination
    const skip = calculateSkip(page, limit);

    // Execute query
    // Snapshot-Only Architecture: No populate for product (use snapshot only)
    const [sales, total] = await Promise.all([
      Sale.find(query)
        .populate("cancelledBy", "name email")
        .populate("cashier", "name email role") // Cashier is not in snapshot
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      Sale.countDocuments(query),
    ]);

    // Snapshot-Only: Transform sales to use snapshot data
    const transformedSales = sales.map((sale) => {
      // All sales must have productSnapshot (Snapshot-Only architecture)
      if (!sale.productSnapshot?.productId) {
        throw new Error(
          `Sale ${sale._id} is missing productSnapshot. This should not happen in Snapshot-Only architecture.`
        );
      }

      // Calculate totalAmount for display (workflow document only, not for statistics)
      // Note: .lean() doesn't include virtuals, so we calculate manually
      // Use sellingPriceHT (actual field) instead of sellingPrice (virtual)
      const quantity = sale.quantity || 0;
      const sellingPriceHT = sale.sellingPriceHT || 0;
      const sellingPrice = sellingPriceHT; // For backward compatibility (virtual field)
      const totalAmount = quantity * sellingPriceHT;

      // Use snapshot data to build product object for API consistency
      return {
        ...sale,
        // Build product object from snapshot for API consistency
        product: {
          _id: sale.productSnapshot.productId,
          name: sale.productSnapshot.name,
          purchasePrice: sale.productSnapshot.purchasePrice,
          priceRange: sale.productSnapshot.priceRange,
          warranty: sale.productSnapshot.warranty,
          // Format display fields as objects for UI compatibility
          brand: sale.productSnapshot.brand
            ? { name: sale.productSnapshot.brand }
            : null,
          category: sale.productSnapshot.category || null,
          subCategory: sale.productSnapshot.subCategory || null,
        },
        // Keep snapshot for identity-based aggregations
        productSnapshot: sale.productSnapshot,
        // Add calculated fields for display (workflow document only)
        // Note: .lean() doesn't include virtuals, so we add them manually
        sellingPrice: sellingPrice, // For backward compatibility (virtual field)
        totalAmount: totalAmount, // Calculated: quantity * sellingPriceHT
      };
    });

    return {
      items: transformedSales,
      pagination: formatPagination(page, limit, total),
    };
  }

  /**
   * Get cashier's sales with filters, sorting, and pagination
   * @param {string} cashierId - Cashier user ID
   * @param {Object} options - Filter and pagination options
   * @param {number} options.limit - Items per page (default: 20, max: 100)
   * @param {number} options.page - Page number (default: 1)
   * @param {string} options.status - Filter by status: "active" | "cancelled" | "returned" | "all" (default: "all")
   * @param {string} options.startDate - Start date (ISO format)
   * @param {string} options.endDate - End date (ISO format)
   * @param {string} options.sortBy - Sort field (default: 'createdAt')
   * @param {string} options.sortOrder - Sort order ('asc' or 'desc', default: 'desc')
   * @returns {Promise<Object>} Sales array and pagination metadata
   */
  static async getCashierSales(cashierId, options = {}) {
    const {
      limit = 20,
      page = 1,
      status = "all",
      startDate,
      endDate,
      sortBy = "createdAt",
      sortOrder = "desc",
    } = options;

    // Cap limit at 100 for cashier (more than manager's 50 limit for better UX)
    const actualLimit = Math.min(limit, 100);

    // Convert cashierId to ObjectId if it's a string
    let cashierObjectId = cashierId;
    if (
      typeof cashierId === "string" &&
      mongoose.Types.ObjectId.isValid(cashierId)
    ) {
      cashierObjectId = new mongoose.Types.ObjectId(cashierId);
    }

    // Build query
    const query = { cashier: cashierObjectId };

    // Filter by status if specified
    if (status && status !== "all") {
      query.status = status;
    }

    // Filter by date range if specified
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) {
        query.createdAt.$gte = new Date(startDate);
      }
      if (endDate) {
        // Set end date to end of day (23:59:59.999)
        const endDateObj = new Date(endDate);
        endDateObj.setHours(23, 59, 59, 999);
        query.createdAt.$lte = endDateObj;
      }
    }

    // Build sort
    const sort = {};
    sort[sortBy] = sortOrder === "asc" ? 1 : -1;

    // Calculate pagination
    const skip = calculateSkip(page, actualLimit);

    // Execute query
    // Phase 3: Use snapshot instead of populate for better performance
    // But we still populate product for backward compatibility with old sales
    const [sales, total] = await Promise.all([
      Sale.find(query)
        .populate("cancelledBy", "name email")
        .populate({
          path: "product",
          select: "name purchasePrice priceRange warranty",
          populate: productPopulateConfig,
        }) // Backward compatibility for old sales
        .sort(sort)
        .skip(skip)
        .limit(actualLimit)
        .lean(),
      Sale.countDocuments(query),
    ]);

    // Phase 3: Transform sales to use snapshot (or populate for backward compatibility)
    const transformedSales = sales.map((sale) => {
      // Phase 3: Use productSnapshot if available (new format)
      if (sale.productSnapshot?.productId) {
        // New format: Use snapshot data
        return {
          ...sale,
          // Replace product reference with snapshot data for consistency
          product: {
            _id: sale.productSnapshot.productId,
            name: sale.productSnapshot.name,
            purchasePrice: sale.productSnapshot.purchasePrice,
            priceRange: sale.productSnapshot.priceRange,
            warranty: sale.productSnapshot.warranty,
            // Additional snapshot fields for display (format as objects for compatibility)
            brand: sale.productSnapshot.brand
              ? { name: sale.productSnapshot.brand }
              : null,
            category: sale.productSnapshot.category || null,
            subCategory: sale.productSnapshot.subCategory || null,
          },
          // Keep snapshot for identity-based aggregations
          productSnapshot: sale.productSnapshot,
        };
      } else {
        // Old format: Backward compatibility - product should be populated by query
        // If product is not populated (string ID), we can't fix it here
        // This should rarely happen after migration, but we keep it for safety
        return sale;
      }
    });

    return {
      items: transformedSales,
      pagination: formatPagination(page, actualLimit, total),
    };
  }

  /**
   * Get cashier's sales statistics
   * TVA-Aware: Calculates RevenueHT, RevenueTTC, TVACollected, and Profit
   * Phase 3: Reads from SalesTransactionItem (canonical source) with fallback to Sale.
   * @param {string} cashierId - Cashier user ID
   * @param {string} [startDate] - Start date (ISO format)
   * @param {string} [endDate] - End date (ISO format)
   * @returns {Promise<Object>} Statistics object with counts and amounts (HT/TTC/TVA) by status
   */
  static async getCashierStatistics(cashierId, startDate, endDate) {
    const useSTI = shouldUseSTIForStats();
    const verify = shouldVerifySTIStats();

    if (useSTI) {
      const stiResult = await this._getCashierStatisticsFromSTI(
        cashierId,
        startDate,
        endDate
      );

      if (verify) {
        const saleResult = await this._getCashierStatisticsFromSale(
          cashierId,
          startDate,
          endDate
        );
        verifyStatsResults(stiResult, saleResult, "getCashierStatistics");
      }

      return stiResult;
    }

    // Legacy: Use Sale (deprecated)
    return await this._getCashierStatisticsFromSale(
      cashierId,
      startDate,
      endDate
    );
  }

  /**
   * Get cashier statistics from SalesTransactionItem (Phase 3)
   * @private
   * @param {string} cashierId - Cashier user ID
   * @param {string} [startDate] - Start date (ISO format)
   * @param {string} [endDate] - End date (ISO format)
   * @returns {Promise<Object>} Statistics from STI
   */
  static async _getCashierStatisticsFromSTI(cashierId, startDate, endDate) {
    // Convert cashierId to ObjectId if it's a string
    let cashierObjectId = cashierId;
    if (
      typeof cashierId === "string" &&
      mongoose.Types.ObjectId.isValid(cashierId)
    ) {
      cashierObjectId = new mongoose.Types.ObjectId(cashierId);
    }

    // Build base query
    const query = { cashier: cashierObjectId };

    // Filter by date range if specified (use transactionDate instead of createdAt)
    if (startDate || endDate) {
      query.transactionDate = {};
      if (startDate) {
        query.transactionDate.$gte = new Date(startDate);
      }
      if (endDate) {
        // Set end date to end of day (23:59:59.999)
        const endDateObj = new Date(endDate);
        endDateObj.setHours(23, 59, 59, 999);
        query.transactionDate.$lte = endDateObj;
      }
    }

    // Aggregate STI items by status using pre-calculated fields
    const stats = await SalesTransactionItem.aggregate([
      { $match: query },
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
          // Use pre-calculated fields
          totalAmountHT: {
            $sum: { $ifNull: ["$lineTotalHT", 0] },
          },
          totalAmountTTC: {
            $sum: { $ifNull: ["$lineTotalTTC", 0] },
          },
          totalTvaCollected: {
            $sum: { $ifNull: ["$lineTvaAmount", 0] },
          },
        },
      },
    ]);

    // Initialize result object with HT/TTC/TVA breakdown
    const result = {
      totalActive: {
        count: 0,
        amountHT: 0,
        amountTTC: 0,
        tvaCollected: 0,
        amount: 0, // Keep for backward compatibility (uses HT)
      },
      totalCancelled: {
        count: 0,
        amountHT: 0,
        amountTTC: 0,
        tvaCollected: 0,
        amount: 0, // Keep for backward compatibility (uses HT)
      },
      totalReturned: {
        count: 0,
        amountHT: 0,
        amountTTC: 0,
        tvaCollected: 0,
        amount: 0, // Keep for backward compatibility (uses HT)
      },
      totalAll: {
        count: 0,
        amountHT: 0,
        amountTTC: 0,
        tvaCollected: 0,
        amount: 0, // Keep for backward compatibility (uses HT)
      },
      averageSale: 0, // Uses HT for backward compatibility
      averageSaleHT: 0,
      averageSaleTTC: 0,
    };

    // Process aggregation results
    stats.forEach((stat) => {
      const count = stat.count || 0;
      const amountHT = stat.totalAmountHT || 0;
      const amountTTC = stat.totalAmountTTC || 0;
      const tvaCollected = stat.totalTvaCollected || 0;

      result.totalAll.count += count;
      result.totalAll.amountHT += amountHT;
      result.totalAll.amountTTC += amountTTC;
      result.totalAll.tvaCollected += tvaCollected;
      result.totalAll.amount += amountHT; // Backward compatibility

      switch (stat._id) {
        case "active":
          result.totalActive.count = count;
          result.totalActive.amountHT = amountHT;
          result.totalActive.amountTTC = amountTTC;
          result.totalActive.tvaCollected = tvaCollected;
          result.totalActive.amount = amountHT; // Backward compatibility
          break;
        case "cancelled":
          result.totalCancelled.count = count;
          result.totalCancelled.amountHT = amountHT;
          result.totalCancelled.amountTTC = amountTTC;
          result.totalCancelled.tvaCollected = tvaCollected;
          result.totalCancelled.amount = amountHT; // Backward compatibility
          break;
        case "returned":
          result.totalReturned.count = count;
          result.totalReturned.amountHT = amountHT;
          result.totalReturned.amountTTC = amountTTC;
          result.totalReturned.tvaCollected = tvaCollected;
          result.totalReturned.amount = amountHT; // Backward compatibility
          break;
      }
    });

    // Calculate average sale amounts (only for active sales)
    // Use HT for backward compatibility
    if (result.totalActive.count > 0) {
      result.averageSale =
        result.totalActive.amountHT / result.totalActive.count;
      result.averageSaleHT =
        result.totalActive.amountHT / result.totalActive.count;
      result.averageSaleTTC =
        result.totalActive.amountTTC / result.totalActive.count;
    }

    return result;
  }

  /**
   * Get cashier transactions from STI (Phase 5.1)
   * Read-only projection of all transactions (Sale + Order) for cashier
   *
   * This method provides a unified view of all transactions from STI,
   * including both Sale-based and Order-based transactions.
   *
   * @param {string} cashierId - Cashier user ID
   * @param {Object} options - Filter and pagination options
   * @param {string} [options.startDate] - Start date (ISO format)
   * @param {string} [options.endDate] - End date (ISO format)
   * @param {string} [options.status] - Status filter: "active" | "cancelled" | "returned" | "all" (default: "all")
   * @param {number} [options.page] - Page number (default: 1)
   * @param {number} [options.limit] - Items per page (default: 20, max: 100)
   * @param {string} [options.sortBy] - Sort field (default: "transactionDate")
   * @param {string} [options.sortOrder] - Sort order: "asc" | "desc" (default: "desc")
   * @returns {Promise<Object>} Transactions array and pagination metadata
   */
  static async getCashierTransactions(cashierId, options = {}) {
    const {
      startDate,
      endDate,
      status = "all",
      page = 1,
      limit = 20,
      sortBy = "transactionDate",
      sortOrder = "desc",
    } = options;

    // Cap limit at 1000 for daily summary and large queries
    const actualLimit = Math.min(limit, 1000);

    // Convert cashierId to ObjectId if it's a string
    let cashierObjectId = cashierId;
    if (
      typeof cashierId === "string" &&
      mongoose.Types.ObjectId.isValid(cashierId)
    ) {
      cashierObjectId = new mongoose.Types.ObjectId(cashierId);
    }

    // Build query
    const query = { cashier: cashierObjectId };

    // Filter by status if specified
    if (status && status !== "all") {
      query.status = status;
    }

    // Filter by date range using transactionDate (not createdAt)
    if (startDate || endDate) {
      query.transactionDate = {};
      if (startDate) {
        const startDateObj = new Date(startDate);
        startDateObj.setHours(0, 0, 0, 0);
        query.transactionDate.$gte = startDateObj;
      }
      if (endDate) {
        const endDateObj = new Date(endDate);
        endDateObj.setHours(23, 59, 59, 999);
        query.transactionDate.$lte = endDateObj;
      }
    }

    // Build sort
    const sort = {};
    sort[sortBy] = sortOrder === "asc" ? 1 : -1;

    // Calculate pagination
    const skip = calculateSkip(page, actualLimit);

    // Execute query - read-only from STI
    const [transactions, total] = await Promise.all([
      SalesTransactionItem.find(query)
        .populate("cashier", "name email role")
        .populate("cancelledBy", "name email")
        .sort(sort)
        .skip(skip)
        .limit(actualLimit)
        .lean(),
      SalesTransactionItem.countDocuments(query),
    ]);

    // Transform transactions for UI
    const transformedTransactions = transactions.map((sti) => ({
      id: sti._id.toString(),
      transactionItemId:
        sti.transactionItemId?.toString() || sti._id.toString(),
      transactionNumber: sti.transactionNumber,
      type: sti.sourceType === "SALE" ? "Vente rapide" : "Commande",
      sourceType: sti.sourceType,
      sourceId: sti.sourceId?.toString() || null,
      sourceItemIndex: sti.sourceItemIndex,
      productName: sti.productSnapshot?.name || "Produit inconnu",
      productId: sti.productSnapshot?.productId?.toString() || null,
      quantity: sti.quantity,
      unitPriceHT: sti.unitPriceHT,
      totalAmountHT: sti.lineTotalHT,
      totalAmountTTC: sti.lineTotalTTC,
      tvaAmount: sti.lineTvaAmount,
      tvaRate: sti.tvaRate,
      status: sti.status,
      transactionDate: sti.transactionDate,
      createdAt: sti.createdAt,
      cancelledBy: sti.cancelledBy,
      cancelledAt: sti.cancelledAt,
      cancellationReason: sti.cancellationReason,
      invoiceId: sti.invoiceId?.toString() || null,
      // Product snapshot data for display
      productSnapshot: {
        name: sti.productSnapshot?.name,
        brand: sti.productSnapshot?.brand,
        category: sti.productSnapshot?.category,
        subCategory: sti.productSnapshot?.subCategory,
      },
    }));

    return {
      items: transformedTransactions,
      pagination: formatPagination(page, actualLimit, total),
    };
  }

  /**
   * Get all transactions from STI (Manager dashboard)
   * Read-only projection of all transactions (Sale + Order) for manager view
   *
   * This method provides a unified view of all transactions from STI,
   * including both Sale-based and Order-based transactions.
   *
   * @param {Object} options - Filter and pagination options
   * @param {string} [options.sourceType] - Filter by source type: "SALE" | "ORDER" | "all" (default: "all")
   * @param {string} [options.productId] - Filter by product ID
   * @param {string} [options.cashierId] - Filter by cashier ID
   * @param {string} [options.startDate] - Start date (ISO format)
   * @param {string} [options.endDate] - End date (ISO format)
   * @param {string} [options.status] - Status filter: "active" | "cancelled" | "returned" | "all" (default: "all")
   * @param {number} [options.page] - Page number (default: 1)
   * @param {number} [options.limit] - Items per page (default: 20, max: 1000)
   * @param {string} [options.sortBy] - Sort field (default: "transactionDate")
   * @param {string} [options.sortOrder] - Sort order: "asc" | "desc" (default: "desc")
   * @returns {Promise<Object>} Transactions array and pagination metadata
   */
  static async getAllTransactions(options = {}) {
    const {
      sourceType = "all",
      productId,
      cashierId,
      startDate,
      endDate,
      status = "all",
      page = 1,
      limit = 20,
      sortBy = "transactionDate",
      sortOrder = "desc",
    } = options;

    // Cap limit at 1000 for large queries
    const actualLimit = Math.min(limit, 1000);

    // Build query
    const query = {};

    // Filter by sourceType if specified
    if (sourceType && sourceType !== "all") {
      query.sourceType = sourceType;
    }

    // Filter by productId if specified
    if (productId) {
      if (mongoose.Types.ObjectId.isValid(productId)) {
        query["productSnapshot.productId"] = new mongoose.Types.ObjectId(
          productId
        );
      }
    }

    // Filter by cashierId if specified
    if (cashierId) {
      let cashierObjectId = cashierId;
      if (
        typeof cashierId === "string" &&
        mongoose.Types.ObjectId.isValid(cashierId)
      ) {
        cashierObjectId = new mongoose.Types.ObjectId(cashierId);
      }
      query.cashier = cashierObjectId;
    }

    // Filter by status if specified
    if (status && status !== "all") {
      query.status = status;
    }

    // Filter by date range using transactionDate (not createdAt)
    if (startDate || endDate) {
      query.transactionDate = {};
      if (startDate) {
        const startDateObj = new Date(startDate);
        startDateObj.setHours(0, 0, 0, 0);
        query.transactionDate.$gte = startDateObj;
      }
      if (endDate) {
        const endDateObj = new Date(endDate);
        endDateObj.setHours(23, 59, 59, 999);
        query.transactionDate.$lte = endDateObj;
      }
    }

    // Build sort
    const sort = {};
    sort[sortBy] = sortOrder === "asc" ? 1 : -1;

    // Calculate pagination
    const skip = calculateSkip(page, actualLimit);

    // Execute query - read-only from STI
    const [transactions, total] = await Promise.all([
      SalesTransactionItem.find(query)
        .populate("cashier", "name email role")
        .populate("cancelledBy", "name email")
        .sort(sort)
        .skip(skip)
        .limit(actualLimit)
        .lean(),
      SalesTransactionItem.countDocuments(query),
    ]);

    // Transform transactions for UI
    const transformedTransactions = transactions.map((sti) => ({
      id: sti._id.toString(),
      transactionItemId:
        sti.transactionItemId?.toString() || sti._id.toString(),
      transactionNumber: sti.transactionNumber,
      type: sti.sourceType === "SALE" ? "Vente rapide" : "Commande",
      sourceType: sti.sourceType,
      sourceId: sti.sourceId?.toString() || null,
      sourceItemIndex: sti.sourceItemIndex,
      productName: sti.productSnapshot?.name || "Produit inconnu",
      productId: sti.productSnapshot?.productId?.toString() || null,
      quantity: sti.quantity,
      unitPriceHT: sti.unitPriceHT,
      totalAmountHT: sti.lineTotalHT,
      totalAmountTTC: sti.lineTotalTTC,
      tvaAmount: sti.lineTvaAmount,
      tvaRate: sti.tvaRate,
      status: sti.status,
      transactionDate: sti.transactionDate,
      createdAt: sti.createdAt,
      cancelledBy: sti.cancelledBy,
      cancelledAt: sti.cancelledAt,
      cancellationReason: sti.cancellationReason,
      invoiceId: sti.invoiceId?.toString() || null,
      // Product snapshot data for display
      productSnapshot: {
        name: sti.productSnapshot?.name,
        brand: sti.productSnapshot?.brand,
        category: sti.productSnapshot?.category,
        subCategory: sti.productSnapshot?.subCategory,
      },
      // Cashier data for display
      cashier: sti.cashier
        ? {
            _id: sti.cashier._id?.toString() || null,
            name: sti.cashier.name || null,
            email: sti.cashier.email || null,
          }
        : null,
    }));

    return {
      items: transformedTransactions,
      pagination: formatPagination(page, actualLimit, total),
    };
  }

  /**
   * Get transaction statistics for manager dashboard
   * Returns counts by status and type for quick overview
   *
   * @param {Object} options - Filter options (same as getAllTransactions)
   * @returns {Promise<Object>} Transaction statistics
   */
  static async getTransactionStats(options = {}) {
    const {
      sourceType = "all",
      productId,
      cashierId,
      startDate,
      endDate,
    } = options;

    // Build base query (without status filter to get all counts)
    const baseQuery = {};

    if (sourceType && sourceType !== "all") {
      baseQuery.sourceType = sourceType;
    }

    if (productId && mongoose.Types.ObjectId.isValid(productId)) {
      baseQuery["productSnapshot.productId"] = new mongoose.Types.ObjectId(
        productId
      );
    }

    if (cashierId && mongoose.Types.ObjectId.isValid(cashierId)) {
      baseQuery.cashier = new mongoose.Types.ObjectId(cashierId);
    }

    if (startDate || endDate) {
      baseQuery.transactionDate = {};
      if (startDate) {
        const startDateObj = new Date(startDate);
        startDateObj.setHours(0, 0, 0, 0);
        baseQuery.transactionDate.$gte = startDateObj;
      }
      if (endDate) {
        const endDateObj = new Date(endDate);
        endDateObj.setHours(23, 59, 59, 999);
        baseQuery.transactionDate.$lte = endDateObj;
      }
    }

    // Get counts in parallel
    const [total, active, cancelled, returned, salesCount, ordersCount] =
      await Promise.all([
        SalesTransactionItem.countDocuments(baseQuery),
        SalesTransactionItem.countDocuments({ ...baseQuery, status: "active" }),
        SalesTransactionItem.countDocuments({
          ...baseQuery,
          status: "cancelled",
        }),
        SalesTransactionItem.countDocuments({
          ...baseQuery,
          status: "returned",
        }),
        SalesTransactionItem.countDocuments({
          ...baseQuery,
          sourceType: "SALE",
        }),
        SalesTransactionItem.countDocuments({
          ...baseQuery,
          sourceType: "ORDER",
        }),
      ]);

    return {
      total,
      active,
      cancelled,
      returned,
      byType: {
        sales: salesCount,
        orders: ordersCount,
      },
    };
  }

  /**
   * Get cashier statistics from Sale (Legacy - deprecated)
   *
   * @deprecated
   * ⚠️ DO NOT USE FOR STATISTICS
   * =============================
   * This method exists for backward compatibility only.
   * Financial truth MUST be read from SalesTransactionItem.
   *
   * Why this exists:
   *   - Fallback when feature flag is disabled
   *   - Verification mode comparison
   *   - Legacy system support
   *
   * Why it's deprecated:
   *   - Only includes Sale-based transactions
   *   - Missing Order-based transactions
   *   - Incomplete financial data
   *
   * Use instead:
   *   - SalesTransactionItem (canonical source)
   *   - Includes both Sale and Order transactions
   *   - Complete and accurate financial data
   *
   * @private
   * @param {string} cashierId - Cashier user ID
   * @param {string} [startDate] - Start date (ISO format)
   * @param {string} [endDate] - End date (ISO format)
   * @returns {Promise<Object>} Statistics from Sale
   */
  static async _getCashierStatisticsFromSale(cashierId, startDate, endDate) {
    // Convert cashierId to ObjectId if it's a string
    let cashierObjectId = cashierId;
    if (
      typeof cashierId === "string" &&
      mongoose.Types.ObjectId.isValid(cashierId)
    ) {
      cashierObjectId = new mongoose.Types.ObjectId(cashierId);
    }

    // Build base query
    const query = { cashier: cashierObjectId };

    // Filter by date range if specified
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) {
        query.createdAt.$gte = new Date(startDate);
      }
      if (endDate) {
        // Set end date to end of day (23:59:59.999)
        const endDateObj = new Date(endDate);
        endDateObj.setHours(23, 59, 59, 999);
        query.createdAt.$lte = endDateObj;
      }
    }

    // TVA System: Aggregate sales by status using HT/TTC/TVA fields
    // Sale is single source of truth for financial data
    const stats = await Sale.aggregate([
      { $match: query },
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
          // RevenueHT = Σ(quantity * sellingPriceHT)
          totalAmountHT: {
            $sum: {
              $multiply: ["$quantity", { $ifNull: ["$sellingPriceHT", 0] }],
            },
          },
          // RevenueTTC = Σ(quantity * sellingPriceTTC)
          totalAmountTTC: {
            $sum: {
              $multiply: [
                "$quantity",
                {
                  $ifNull: [
                    "$sellingPriceTTC",
                    { $ifNull: ["$sellingPriceHT", 0] },
                  ],
                },
              ],
            },
          },
          // TVACollected = Σ(quantity * tvaAmount)
          totalTvaCollected: {
            $sum: {
              $multiply: ["$quantity", { $ifNull: ["$tvaAmount", 0] }],
            },
          },
        },
      },
    ]);

    // Initialize result object with HT/TTC/TVA breakdown
    const result = {
      totalActive: {
        count: 0,
        amountHT: 0,
        amountTTC: 0,
        tvaCollected: 0,
        amount: 0, // Keep for backward compatibility (uses HT)
      },
      totalCancelled: {
        count: 0,
        amountHT: 0,
        amountTTC: 0,
        tvaCollected: 0,
        amount: 0, // Keep for backward compatibility (uses HT)
      },
      totalReturned: {
        count: 0,
        amountHT: 0,
        amountTTC: 0,
        tvaCollected: 0,
        amount: 0, // Keep for backward compatibility (uses HT)
      },
      totalAll: {
        count: 0,
        amountHT: 0,
        amountTTC: 0,
        tvaCollected: 0,
        amount: 0, // Keep for backward compatibility (uses HT)
      },
      averageSale: 0, // Uses HT for backward compatibility
      averageSaleHT: 0,
      averageSaleTTC: 0,
    };

    // Process aggregation results
    stats.forEach((stat) => {
      const count = stat.count || 0;
      const amountHT = stat.totalAmountHT || 0;
      const amountTTC = stat.totalAmountTTC || 0;
      const tvaCollected = stat.totalTvaCollected || 0;

      result.totalAll.count += count;
      result.totalAll.amountHT += amountHT;
      result.totalAll.amountTTC += amountTTC;
      result.totalAll.tvaCollected += tvaCollected;
      result.totalAll.amount += amountHT; // Backward compatibility

      switch (stat._id) {
        case "active":
          result.totalActive.count = count;
          result.totalActive.amountHT = amountHT;
          result.totalActive.amountTTC = amountTTC;
          result.totalActive.tvaCollected = tvaCollected;
          result.totalActive.amount = amountHT; // Backward compatibility
          break;
        case "cancelled":
          result.totalCancelled.count = count;
          result.totalCancelled.amountHT = amountHT;
          result.totalCancelled.amountTTC = amountTTC;
          result.totalCancelled.tvaCollected = tvaCollected;
          result.totalCancelled.amount = amountHT; // Backward compatibility
          break;
        case "returned":
          result.totalReturned.count = count;
          result.totalReturned.amountHT = amountHT;
          result.totalReturned.amountTTC = amountTTC;
          result.totalReturned.tvaCollected = tvaCollected;
          result.totalReturned.amount = amountHT; // Backward compatibility
          break;
      }
    });

    // Calculate average sale amounts (only for active sales)
    // Use HT for backward compatibility
    if (result.totalActive.count > 0) {
      result.averageSale =
        result.totalActive.amountHT / result.totalActive.count;
      result.averageSaleHT =
        result.totalActive.amountHT / result.totalActive.count;
      result.averageSaleTTC =
        result.totalActive.amountTTC / result.totalActive.count;
    }

    return result;
  }

  /**
   * Cancel a sale (Manager only)
   *
   * 🔒 ATOMIC STATUS GOVERNANCE (Phase 7):
   * =====================================
   * This method implements FULLY ATOMIC cancellation of a sale.
   * ALL status changes happen in ONE transaction - no partial success allowed.
   *
   * Transaction includes:
   * 1. Sale status → "cancelled"
   * 2. FIFO batches restoration (InventoryLog)
   * 3. Product.stock sync from FIFO
   * 4. STI status → "cancelled"
   * 5. Invoice status → "cancelled"
   * 6. Guarantee status → "cancelled"
   *
   * ⚠️ BUSINESS RULES:
   * - Sale is the ONLY trigger for all downstream changes
   * - FIFO restoration creates new InventoryLog entry at original cost
   * - All entities MUST reflect the same state after completion
   *
   * @param {string} saleId - Sale ID to cancel
   * @param {string} managerId - Manager ID (who cancels)
   * @param {string} reason - Cancellation reason (required)
   * @returns {Promise<Object>} Updated sale with sync status
   * @throws {Error} If sale not found, already cancelled/returned, or validation fails
   */
  static async cancelSale(saleId, managerId, reason) {
    // Validate reason
    if (!reason || !reason.trim()) {
      throw createError(
        "Cancellation reason is required",
        "VALIDATION_ERROR",
        400
      );
    }

    // Start transaction - ALL changes must be atomic
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      // ========== 1. FIND AND VALIDATE SALE ==========
      const sale = await Sale.findById(saleId).session(session);
      if (!sale) {
        throw createError("Vente introuvable", "SALE_NOT_FOUND", 404);
      }

      // Verify productSnapshot exists (Snapshot-Only architecture)
      if (!sale.productSnapshot?.productId) {
        throw createError(
          "Sale is missing productSnapshot. This should not happen in Snapshot-Only architecture.",
          "MISSING_PRODUCT_SNAPSHOT",
          500
        );
      }

      // Check if already cancelled/returned
      if (sale.status !== "active") {
        throw createError(
          `Sale is already ${sale.status}`,
          "SALE_ALREADY_CANCELLED",
          409
        );
      }

      // Validate manager exists
      await validateManager(managerId, session);

      // ========== 2. GET STI FOR COST INFORMATION ==========
      const sti = await SalesTransactionItem.findOne({
        sourceType: "SALE",
        sourceId: saleId,
      }).session(session);

      if (!sti) {
        throw createError(
          "SalesTransactionItem not found for this sale. Cannot restore FIFO without cost data.",
          "STI_NOT_FOUND",
          500
        );
      }

      // Calculate unit cost from STI (costHT / quantity)
      const unitCostHT = sti.quantity > 0 ? sti.costHT / sti.quantity : 0;

      // ========== 3. UPDATE SALE STATUS ==========
      sale.status = "cancelled";
      sale.cancelledBy = managerId;
      sale.cancelledAt = new Date();
      sale.cancellationReason = reason.trim();
      await sale.save({ session });

      // ========== 4. RESTORE FIFO BATCHES + SYNC PRODUCT.STOCK ==========
      await restoreFifoAndSyncStock({
        productId: sale.productSnapshot.productId,
        quantity: sale.quantity,
        unitCostHT: unitCostHT,
        managerId: managerId,
        reason: "cancelled",
        sourceType: "SALE",
        sourceId: saleId,
        session: session,
      });

      // ========== 5. UPDATE STI STATUS ==========
      sti.status = "cancelled";
      sti.cancelledBy = managerId;
      sti.cancelledAt = new Date();
      sti.cancellationReason = reason.trim();
      await sti.save({ session });

      // ========== 6. UPDATE INVOICE STATUS (IN TRANSACTION) ==========
      const invoice = await Invoice.findOne({ sale: saleId }).session(session);
      if (invoice && invoice.status === "active") {
        invoice.status = "cancelled";
        invoice.cancelledBy = managerId;
        invoice.cancelledAt = new Date();
        invoice.cancellationReason = reason.trim();
        await invoice.save({ session });
      }

      // ========== 7. CANCEL GUARANTEE (IN TRANSACTION) ==========
      // Try to find guarantee by sale reference first, then by invoice reference
      let guarantee = await Guarantee.findOne({ sale: saleId }).session(
        session
      );

      // Fallback: If not found by sale, try finding via invoice
      if (!guarantee && invoice) {
        guarantee = await Guarantee.findOne({ invoice: invoice._id }).session(
          session
        );
      }

      if (guarantee && guarantee.status === "active") {
        guarantee.status = "cancelled";
        guarantee.cancelledBy = managerId;
        guarantee.cancelledAt = new Date();
        guarantee.cancellationReason = reason.trim();
        await guarantee.save({ session });
      }

      // ========== 8. COMMIT TRANSACTION ==========
      await session.commitTransaction();

      // Populate and return
      const populatedSale = await Sale.findById(sale._id)
        .populate(salePopulateConfig)
        .populate("cancelledBy", "name email")
        .lean();

      return {
        ...populatedSale,
        _syncStatus: {
          sale: "cancelled",
          sti: "cancelled",
          fifo: "restored",
          invoice: invoice ? "cancelled" : "not_found",
          guarantee: guarantee ? "cancelled" : "not_found",
        },
      };
    } catch (error) {
      // Abort transaction on error - ALL changes rolled back
      await session.abortTransaction();
      throw error;
    } finally {
      session.endSession();
    }
  }

  /**
   * Return a sale (Manager only)
   *
   * 🔒 ATOMIC STATUS GOVERNANCE (Phase 7):
   * =====================================
   * This method implements FULLY ATOMIC return of a sale.
   * ALL status changes happen in ONE transaction - no partial success allowed.
   *
   * Transaction includes:
   * 1. Sale status → "returned"
   * 2. FIFO batches restoration (InventoryLog)
   * 3. Product.stock sync from FIFO
   * 4. STI status → "returned"
   * 5. Invoice status → "returned"
   * 6. Guarantee status → "cancelled" (returns void warranties)
   *
   * ⚠️ BUSINESS RULES:
   * - Sale is the ONLY trigger for all downstream changes
   * - FIFO restoration creates new InventoryLog entry at original cost
   * - Returned goods go back to inventory at original cost
   * - Guarantee is CANCELLED (not "returned") as warranty is voided on return
   *
   * @param {string} saleId - Sale ID to return
   * @param {string} managerId - Manager ID (who processes return)
   * @param {string} reason - Return reason (required)
   * @returns {Promise<Object>} Updated sale with sync status
   * @throws {Error} If sale not found, already cancelled/returned, or validation fails
   */
  static async returnSale(saleId, managerId, reason) {
    // Validate reason
    if (!reason || !reason.trim()) {
      throw createError("Return reason is required", "VALIDATION_ERROR", 400);
    }

    // Start transaction - ALL changes must be atomic
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      // ========== 1. FIND AND VALIDATE SALE ==========
      const sale = await Sale.findById(saleId).session(session);
      if (!sale) {
        throw createError("Vente introuvable", "SALE_NOT_FOUND", 404);
      }

      // Verify productSnapshot exists (Snapshot-Only architecture)
      if (!sale.productSnapshot?.productId) {
        throw createError(
          "Sale is missing productSnapshot. This should not happen in Snapshot-Only architecture.",
          "MISSING_PRODUCT_SNAPSHOT",
          500
        );
      }

      // Check if already cancelled/returned
      if (sale.status !== "active") {
        throw createError(
          `Sale is already ${sale.status}`,
          "SALE_ALREADY_CANCELLED",
          409
        );
      }

      // Validate manager exists
      await validateManager(managerId, session);

      // ========== 2. GET STI FOR COST INFORMATION ==========
      const sti = await SalesTransactionItem.findOne({
        sourceType: "SALE",
        sourceId: saleId,
      }).session(session);

      if (!sti) {
        throw createError(
          "SalesTransactionItem not found for this sale. Cannot restore FIFO without cost data.",
          "STI_NOT_FOUND",
          500
        );
      }

      // Calculate unit cost from STI (costHT / quantity)
      const unitCostHT = sti.quantity > 0 ? sti.costHT / sti.quantity : 0;

      // ========== 3. UPDATE SALE STATUS ==========
      sale.status = "returned";
      sale.cancelledBy = managerId; // Using same field for consistency
      sale.cancelledAt = new Date();
      sale.cancellationReason = reason.trim();
      await sale.save({ session });

      // ========== 4. RESTORE FIFO BATCHES + SYNC PRODUCT.STOCK ==========
      await restoreFifoAndSyncStock({
        productId: sale.productSnapshot.productId,
        quantity: sale.quantity,
        unitCostHT: unitCostHT,
        managerId: managerId,
        reason: "returned",
        sourceType: "SALE",
        sourceId: saleId,
        session: session,
      });

      // ========== 5. UPDATE STI STATUS ==========
      sti.status = "returned";
      sti.cancelledBy = managerId;
      sti.cancelledAt = new Date();
      sti.cancellationReason = reason.trim();
      await sti.save({ session });

      // ========== 6. UPDATE INVOICE STATUS (IN TRANSACTION) ==========
      const invoice = await Invoice.findOne({ sale: saleId }).session(session);
      if (invoice && invoice.status === "active") {
        invoice.status = "returned";
        invoice.cancelledBy = managerId;
        invoice.cancelledAt = new Date();
        invoice.cancellationReason = reason.trim();
        await invoice.save({ session });
      }

      // ========== 7. CANCEL GUARANTEE (IN TRANSACTION) ==========
      // Note: Guarantee is CANCELLED on return, not "returned"
      // A returned sale voids any warranty commitment
      // Try to find guarantee by sale reference first, then by invoice reference
      let guarantee = await Guarantee.findOne({ sale: saleId }).session(
        session
      );

      // Fallback: If not found by sale, try finding via invoice
      if (!guarantee && invoice) {
        guarantee = await Guarantee.findOne({ invoice: invoice._id }).session(
          session
        );
      }

      if (guarantee && guarantee.status === "active") {
        guarantee.status = "cancelled";
        guarantee.cancelledBy = managerId;
        guarantee.cancelledAt = new Date();
        guarantee.cancellationReason = `Sale returned: ${reason.trim()}`;
        await guarantee.save({ session });
      }

      // ========== 8. COMMIT TRANSACTION ==========
      await session.commitTransaction();

      // Populate and return
      const populatedSale = await Sale.findById(sale._id)
        .populate(salePopulateConfig)
        .populate("cancelledBy", "name email")
        .lean();

      return {
        ...populatedSale,
        _syncStatus: {
          sale: "returned",
          sti: "returned",
          fifo: "restored",
          invoice: invoice ? "returned" : "not_found",
          guarantee: guarantee ? "cancelled" : "not_found",
        },
      };
    } catch (error) {
      // Abort transaction on error - ALL changes rolled back
      await session.abortTransaction();
      throw error;
    } finally {
      session.endSession();
    }
  }
}

export default SaleService;
