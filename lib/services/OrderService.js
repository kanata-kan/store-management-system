/**
 * OrderService
 *
 * Handles all business logic related to orders (multi-product transactions).
 * Uses MongoDB transactions to ensure atomicity of order operations.
 * Replaces SaleService for multi-product sales.
 *
 * ⚠️ IMPORTANT - PHASE 5 GOVERNANCE:
 * ===================================
 * Order is a WORKFLOW document ONLY.
 *
 * ❌ NEVER use Order model for:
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
 * Order's role:
 *   - Workflow entry point (UI)
 *   - Business process document
 *   - Invoice creation source
 *   - Historical record (workflow)
 *
 * Financial truth source:
 *   - SalesTransactionItem (canonical)
 *   - Order creates N STI records (one per item)
 *   - Statistics read from STI only
 *
 * This service contains legacy methods marked @deprecated.
 * They exist for backward compatibility only.
 * New code MUST use SalesTransactionItem.
 */

import Order from "../models/Order.js";
import Product from "../models/Product.js";
import SalesTransactionItem from "../models/SalesTransactionItem.js";
import InventoryLog from "../models/InventoryLog.js";
import Invoice from "../models/Invoice.js";
import Guarantee from "../models/Guarantee.js";
import ProductService from "./ProductService.js";
import InvoiceService from "./InvoiceService.js";
import { restoreFifoAndSyncStock } from "../utils/fifoUtils.js";
import { createError } from "../utils/errorFactory.js";
import { productPopulateConfig } from "../utils/populateConfigs.js";
import { formatPagination, calculateSkip } from "../utils/pagination.js";
import { validateUser, validateManager } from "../utils/validators.js";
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

/**
 * Generate order number
 * Format: ORD-YYYYMMDD-XXXX
 * @param {Date} orderDate - Order date
 * @returns {Promise<string>} Order number
 */
async function generateOrderNumber(orderDate) {
  // Date format: YYYYMMDD
  const dateStr = `${orderDate.getFullYear()}${String(
    orderDate.getMonth() + 1
  ).padStart(2, "0")}${String(orderDate.getDate()).padStart(2, "0")}`;

  const prefix = "ORD";
  const datePrefix = `${prefix}-${dateStr}`;

  // Find the last order number for today
  const todayStart = new Date(orderDate);
  todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date(orderDate);
  todayEnd.setHours(23, 59, 59, 999);

  const lastOrder = await Order.findOne({
    orderNumber: { $regex: `^${datePrefix}-` },
    createdAt: {
      $gte: todayStart,
      $lte: todayEnd,
    },
  })
    .sort({ orderNumber: -1 })
    .select("orderNumber")
    .lean();

  let sequence = 1;
  if (lastOrder && lastOrder.orderNumber) {
    // Extract sequence number from last order
    const lastSequence = parseInt(lastOrder.orderNumber.split("-").pop(), 10);
    if (!isNaN(lastSequence)) {
      sequence = lastSequence + 1;
    }
  }

  // Format: ORD-YYYYMMDD-XXXX (4 digits)
  const orderNumber = `${datePrefix}-${String(sequence).padStart(4, "0")}`;

  return orderNumber;
}

class OrderService {
  /**
   * Create an order (atomic transaction)
   * Creates order with multiple items and updates all product stocks atomically
   * @param {Object} data - Order data
   * @param {Array} data.items - Array of order items
   * @param {string} data.items[].productId - Product ID
   * @param {number} data.items[].quantity - Quantity
   * @param {number} data.items[].sellingPriceHT - Selling price HT per unit
   * @param {number} [data.items[].tvaRate] - TVA rate (default: 0)
   * @param {string} data.cashierId - Cashier user ID
   * @param {Object} [data.customer] - Customer information (for invoice)
   * @param {string} [data.customer.name] - Customer name
   * @param {string} [data.customer.phone] - Customer phone
   * @param {string} [data.saleDocumentType] - Document type: "NONE" | "RECEIPT" | "INVOICE" (default: "NONE")
   * @param {boolean} [data.allowPriceOverride] - Allow price override (manager only)
   * @returns {Promise<Object>} Created order with items, stock info, and invoice
   * @throws {Error} If validation fails, products not found, or insufficient stock
   */
  static async createOrder(data) {
    const { items, cashierId } = data;

    // Validate required fields
    if (!items || !Array.isArray(items) || items.length === 0) {
      throw createError(
        "Order must have at least one item",
        "VALIDATION_ERROR",
        400
      );
    }

    if (!cashierId) {
      throw createError("Cashier ID is required", "VALIDATION_ERROR", 400);
    }

    // Validate each item
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (!item.productId || !item.quantity || !item.sellingPriceHT) {
        throw createError(
          `Item ${i + 1} is missing required fields: productId, quantity, sellingPriceHT`,
          "VALIDATION_ERROR",
          400
        );
      }

      if (item.quantity <= 0 || !Number.isInteger(item.quantity)) {
        throw createError(
          `Item ${i + 1}: Quantity must be a positive integer`,
          "INVALID_QUANTITY",
          400
        );
      }

      if (item.sellingPriceHT <= 0) {
        throw createError(
          `Item ${i + 1}: Selling price HT must be greater than 0`,
          "INVALID_PRICE",
          400
        );
      }

      // Validate TVA rate
      const tvaRate =
        item.tvaRate !== undefined && item.tvaRate !== null
          ? Number(item.tvaRate)
          : 0;

      if (tvaRate < 0 || tvaRate > 1) {
        throw createError(
          `Item ${i + 1}: TVA rate must be between 0 and 1 (0% to 100%)`,
          "INVALID_TVA_RATE",
          400
        );
      }
    }

    // Start MongoDB transaction
    const session = await mongoose.startSession();
    session.startTransaction();

    // Record transaction attempt for monitoring
    recordTransactionAttempt("ORDER");

    try {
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

      // Validate all products exist and get their data (within transaction)
      const productIds = items.map((item) => item.productId);
      const products = await Product.find({ _id: { $in: productIds } })
        .populate(productPopulateConfig)
        .session(session)
        .lean();

      if (products.length !== productIds.length) {
        const foundIds = products.map((p) => p._id.toString());
        const missingIds = productIds.filter(
          (id) => !foundIds.includes(id.toString())
        );
        throw createError(
          `Products not found: ${missingIds.join(", ")}`,
          "PRODUCT_NOT_FOUND",
          404
        );
      }

      // Create a map for quick product lookup
      const productMap = new Map();
      products.forEach((product) => {
        productMap.set(product._id.toString(), product);
      });

      // Validate all stock available (within transaction)
      const stockValidationErrors = [];
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        const product = productMap.get(item.productId.toString());

        if (!product) {
          stockValidationErrors.push({
            itemIndex: i,
            productId: item.productId,
            error: "Product not found",
          });
          continue;
        }

        if (product.stock < item.quantity) {
          stockValidationErrors.push({
            itemIndex: i,
            productId: item.productId,
            productName: product.name,
            availableStock: product.stock,
            requestedQuantity: item.quantity,
            error: "Insufficient stock",
          });
        }
      }

      if (stockValidationErrors.length > 0) {
        throw createError(
          `Stock insuffisant pour ${stockValidationErrors.length} produit(s)`,
          "INSUFFICIENT_STOCK",
          400,
          { stockErrors: stockValidationErrors }
        );
      }

      // 🔒 FIFO GUARD: Verify all products have sufficient FIFO batches
      // This is an early check to provide clear error messages before heavy processing
      const fifoValidationErrors = [];
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        const availableFifoStock = await InventoryLog.aggregate([
          {
            $match: {
              product: new mongoose.Types.ObjectId(item.productId),
              remainingQty: { $gt: 0 },
            },
          },
          { $group: { _id: null, total: { $sum: "$remainingQty" } } },
        ]).session(session);

        const totalFifoStock = availableFifoStock[0]?.total || 0;
        if (totalFifoStock < item.quantity) {
          const product = productMap.get(item.productId.toString());
          fifoValidationErrors.push({
            itemIndex: i,
            productId: item.productId,
            productName: product?.name || "Unknown",
            availableFifoStock: totalFifoStock,
            requestedQuantity: item.quantity,
            error: "Insufficient FIFO stock",
          });
        }
      }

      if (fifoValidationErrors.length > 0) {
        throw createError(
          `Stock FIFO insuffisant pour ${fifoValidationErrors.length} produit(s). Veuillez initialiser le stock FIFO ou ajouter du stock.`,
          "INSUFFICIENT_FIFO_STOCK",
          400,
          { fifoErrors: fifoValidationErrors }
        );
      }

      // Validate all prices (if priceRange set) and build order items
      const orderItems = [];

      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        const product = productMap.get(item.productId.toString());

        // Calculate TVA amounts
        const tvaRate =
          item.tvaRate !== undefined && item.tvaRate !== null
            ? Number(item.tvaRate)
            : 0;
        const tvaAmount = item.sellingPriceHT * tvaRate;
        const unitPriceTTC = item.sellingPriceHT * (1 + tvaRate);
        const lineTotalHT = item.sellingPriceHT * item.quantity;
        const lineTotalTTC = unitPriceTTC * item.quantity;
        const lineTvaAmount = tvaAmount * item.quantity;

        // Validate price range (if product has priceRange set)
        let priceOverride = false;
        if (product.priceRange?.min && product.priceRange?.max) {
          const isPriceOutsideRange =
            item.sellingPriceHT < product.priceRange.min ||
            item.sellingPriceHT > product.priceRange.max;

          if (isPriceOutsideRange) {
            priceOverride = true;
          }
        }

        // Get category ID for snapshot
        let categoryId = null;
        if (product.subCategory?.category) {
          const category = product.subCategory.category;
          categoryId = category._id || category;
        }

        // Build product snapshot
        // 🔒 REFERENCE-FIRST: reference and designation are mandatory for invoices
        const productSnapshot = {
          // 🔒 PRIMARY: Reference (Manufacturer Reference) - mandatory for legal/accounting compliance
          reference: product.reference || null,
          // 🔒 DESIGNATION: Primary product description for invoices
          designation: product.specs?.designation || null,
          // IDENTITY FIELDS
          productId: product._id,
          categoryId: categoryId,
          subCategoryId:
            product.subCategory?._id || product.subCategory || null,
          // DISPLAY FIELDS
          name: product.name,
          brand: product.brand?.name || "",
          category: product.subCategory?.category?.name || "",
          subCategory: product.subCategory?.name || "",
          // SPECS FIELDS (for displayName generation)
          model: product.specs?.model || null,
          color: product.specs?.color || null,
          capacity: product.specs?.capacity || null,
          // BUSINESS FIELDS
          purchasePrice: product.purchasePrice,
          priceRange: product.priceRange || null,
          warranty: product.warranty || {
            enabled: false,
            durationMonths: null,
          },
        };

        // Build order item
        const orderItem = {
          productId: item.productId,
          productSnapshot,
          quantity: item.quantity,
          unitPriceHT: item.sellingPriceHT,
          tvaRate: tvaRate,
          tvaAmount: tvaAmount,
          unitPriceTTC: unitPriceTTC,
          lineTotalHT: lineTotalHT,
          lineTotalTTC: lineTotalTTC,
          lineTvaAmount: lineTvaAmount,
          priceOverride: priceOverride,
          // Serial number for warranty tracking (optional)
          serialNumber: item.serialNumber?.trim() || null,
        };

        orderItems.push(orderItem);
      }

      // Calculate order totals
      const subtotalHT = orderItems.reduce(
        (sum, item) => sum + item.lineTotalHT,
        0
      );
      const totalTvaAmount = orderItems.reduce(
        (sum, item) => sum + item.lineTvaAmount,
        0
      );
      const totalAmountTTC = orderItems.reduce(
        (sum, item) => sum + item.lineTotalTTC,
        0
      );

      // Generate order number
      const orderDate = new Date();
      const orderNumber = await generateOrderNumber(orderDate);

      // Create order document
      const order = new Order({
        orderNumber,
        items: orderItems,
        subtotalHT,
        totalTvaAmount,
        totalAmountTTC,
        saleDocumentType: data.saleDocumentType || "NONE",
        customer: {
          name: data.customer?.name?.trim() || null,
          phone: data.customer?.phone?.trim() || null,
        },
        cashier: cashierId,
        status: "active",
      });

      await order.save({ session });

      // Phase 1: Create SalesTransactionItem records (dual-write) - within same transaction
      const salesTransactionItemIds = [];
      try {
        for (let i = 0; i < order.items.length; i++) {
          const item = order.items[i];

          // Generate transaction number
          const transactionNumber = `ORD-${order.orderNumber}-ITEM-${i + 1}`;

          // 🔒 FIFO LOCKDOWN: Cost MUST come from FIFO batches only (no fallback)
          const { unitCostHT, costHT } = await computeAndConsumeFifoCost({
            productId: item.productId,
            quantity: item.quantity,
            session,
            logContext: {
              sourceType: "ORDER",
              sourceId: order._id?.toString?.(),
              sourceItemIndex: i,
            },
          });

          const stiProductSnapshot = {
            ...item.productSnapshot,
            purchasePrice: unitCostHT, // 🔒 FIFO-Only: Cost from InventoryLog batches
          };

          // Create SalesTransactionItem for this order item
          const sti = new SalesTransactionItem({
            transactionNumber,
            sourceType: "ORDER",
            sourceId: order._id,
            sourceItemIndex: i,
            transactionDate: order.createdAt || new Date(),
            cashier: cashierId,
            productSnapshot: stiProductSnapshot,
            quantity: item.quantity,
            unitPriceHT: item.unitPriceHT,
            tvaRate: item.tvaRate,
            tvaAmount: item.tvaAmount,
            unitPriceTTC: item.unitPriceTTC,
            lineTotalHT: item.lineTotalHT,
            lineTotalTTC: item.lineTotalTTC,
            lineTvaAmount: item.lineTvaAmount,
            costHT: costHT,
            profit: item.lineTotalHT - costHT,
            status: "active",
            priceOverride: item.priceOverride,
          });

          await sti.save({ session });
          salesTransactionItemIds.push(sti._id);
        }

        // Link Order to SalesTransactionItem records
        order.transactionItemIds = salesTransactionItemIds;
        await order.save({ session });
      } catch (error) {
        // If any STI creation fails, transaction will rollback (atomicity)
        // Log STI creation failure for monitoring (non-blocking)
        logSTICreationFailure("ORDER", order._id, error).catch((alertError) => {
          console.error("[Monitoring] Alert logging error:", alertError);
        });
        console.error(
          "[OrderService] Failed to create SalesTransactionItem records:",
          error
        );
        throw createError(
          "Failed to create sales transaction items",
          "STI_CREATION_FAILED",
          500
        );
      }

      // Update stock for all products (atomic)
      for (const item of items) {
        await ProductService.adjustStock(
          item.productId,
          -item.quantity,
          session
        );
      }

      // Get updated products to check low stock
      const updatedProducts = await Product.find({ _id: { $in: productIds } })
        .session(session)
        .lean();

      const newStockMap = new Map();
      updatedProducts.forEach((product) => {
        newStockMap.set(product._id.toString(), {
          stock: product.stock,
          isLowStock: product.stock <= product.lowStockThreshold,
        });
      });

      // Commit transaction
      await session.commitTransaction();

      // Populate order for response
      const populatedOrder = await Order.findById(order._id)
        .populate("cashier", "name email role")
        .lean();

      // Create invoice (outside transaction, non-blocking)
      let invoice = null;
      let invoiceError = null;

      const saleDocumentType = data.saleDocumentType || "RECEIPT";

      if (saleDocumentType !== "NONE") {
        // Phase 2: Validate customer data for VAT invoices
        // Calculate max TVA rate from order items to determine if VAT is enabled
        const maxTvaRate = order.items.reduce((max, item) => {
          return Math.max(max, item.tvaRate || 0);
        }, 0);

        // Only validate if TVA is enabled AND document type is INVOICE
        if (maxTvaRate > 0 && saleDocumentType === "INVOICE") {
          validateCustomerForVATInvoice(
            data.customer,
            maxTvaRate,
            saleDocumentType
          );
        }

        try {
          invoice = await InvoiceService.createInvoiceFromOrder({
            orderId: order._id.toString(),
            documentType: saleDocumentType,
            customer: data.customer || null,
            cashierId: cashierId.toString(),
            orderDate: order.createdAt || new Date(),
          });
        } catch (error) {
          // Log error but don't fail the order
          invoiceError = error;
          console.error(
            "Failed to create invoice for order:",
            order._id,
            error
          );
        }
      }

      return {
        order: populatedOrder,
        newStock: Object.fromEntries(newStockMap),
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
      logTransactionAbort("ORDER", error).catch((alertError) => {
        console.error("[Monitoring] Alert logging error:", alertError);
      });
      throw error;
    } finally {
      session.endSession();
    }
  }

  /**
   * Get orders with filters, sorting, and pagination
   * @param {Object} filters - Filter options
   * @param {string} filters.cashierId - Filter by cashier
   * @param {string} filters.startDate - Start date (ISO format)
   * @param {string} filters.endDate - End date (ISO format)
   * @param {string} filters.status - Filter by status: "active" | "cancelled" | "returned" | "all" (default: "all")
   * @param {string} filters.sortBy - Sort field (default: 'createdAt')
   * @param {string} filters.sortOrder - Sort order ('asc' or 'desc', default: 'desc')
   * @param {number} filters.page - Page number (default: 1)
   * @param {number} filters.limit - Items per page (default: 20)
   * @returns {Promise<Object>} Orders array and pagination metadata
   */
  /**
   * Get orders with filters, sorting, and pagination
   *
   * ⚠️ IMPORTANT - STI Compliance:
   * =============================
   * @workflow-only
   *
   * This method returns Order records as WORKFLOW DOCUMENTS ONLY.
   * It is used for displaying individual order records, not for statistics.
   *
   * ✅ Use this method for:
   *   - Displaying order history
   *   - Showing individual order records
   *   - Filtering and searching orders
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
   * @returns {Promise<Object>} Orders array and pagination metadata
   */
  static async getOrders(filters = {}) {
    const {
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
    const [orders, total] = await Promise.all([
      Order.find(query)
        .populate("cashier", "name email role")
        .populate("cancelledBy", "name email")
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      Order.countDocuments(query),
    ]);

    return {
      items: orders,
      pagination: formatPagination(page, limit, total),
    };
  }

  /**
   * Get cashier's orders with filters, sorting, and pagination
   * @param {string} cashierId - Cashier user ID
   * @param {Object} options - Filter and pagination options
   * @param {number} options.limit - Items per page (default: 20, max: 100)
   * @param {number} options.page - Page number (default: 1)
   * @param {string} options.status - Filter by status: "active" | "cancelled" | "returned" | "all" (default: "all")
   * @param {string} options.startDate - Start date (ISO format)
   * @param {string} options.endDate - End date (ISO format)
   * @param {string} options.sortBy - Sort field (default: 'createdAt')
   * @param {string} options.sortOrder - Sort order ('asc' or 'desc', default: 'desc')
   * @returns {Promise<Object>} Orders array and pagination metadata
   */
  static async getCashierOrders(cashierId, options = {}) {
    const {
      limit = 20,
      page = 1,
      status = "all",
      startDate,
      endDate,
      sortBy = "createdAt",
      sortOrder = "desc",
    } = options;

    // Cap limit at 100 for cashier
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
    const [orders, total] = await Promise.all([
      Order.find(query)
        .populate("cancelledBy", "name email")
        .sort(sort)
        .skip(skip)
        .limit(actualLimit)
        .lean(),
      Order.countDocuments(query),
    ]);

    return {
      items: orders,
      pagination: formatPagination(page, actualLimit, total),
    };
  }

  /**
   * Get cashier's order statistics
   * TVA-Aware: Calculates RevenueHT, RevenueTTC, TVACollected
   * Phase 3.6: Reads from SalesTransactionItem (canonical source) with fallback to Order.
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
        const orderResult = await this._getCashierStatisticsFromOrder(
          cashierId,
          startDate,
          endDate
        );
        verifyStatsResults(stiResult, orderResult, "getCashierStatistics");
      }

      return stiResult;
    }

    // Legacy: Use Order (deprecated)
    return await this._getCashierStatisticsFromOrder(
      cashierId,
      startDate,
      endDate
    );
  }

  /**
   * Get cashier statistics from SalesTransactionItem (Phase 3.6)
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
      averageOrder: 0, // Uses HT for backward compatibility
      averageOrderHT: 0,
      averageOrderTTC: 0,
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

    // Calculate average order amounts (only for active orders)
    // Use HT for backward compatibility
    if (result.totalActive.count > 0) {
      result.averageOrder =
        result.totalActive.amountHT / result.totalActive.count;
      result.averageOrderHT =
        result.totalActive.amountHT / result.totalActive.count;
      result.averageOrderTTC =
        result.totalActive.amountTTC / result.totalActive.count;
    }

    return result;
  }

  /**
   * Get cashier statistics from Order (Legacy - deprecated)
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
   *   - Only includes Order-based transactions
   *   - Missing Sale-based transactions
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
   * @returns {Promise<Object>} Statistics from Order
   */
  static async _getCashierStatisticsFromOrder(cashierId, startDate, endDate) {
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

    // TVA System: Aggregate orders by status using HT/TTC/TVA fields
    const stats = await Order.aggregate([
      { $match: query },
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
          // RevenueHT = Σ(subtotalHT)
          totalAmountHT: { $sum: { $ifNull: ["$subtotalHT", 0] } },
          // RevenueTTC = Σ(totalAmountTTC)
          totalAmountTTC: { $sum: { $ifNull: ["$totalAmountTTC", 0] } },
          // TVACollected = Σ(totalTvaAmount)
          totalTvaCollected: { $sum: { $ifNull: ["$totalTvaAmount", 0] } },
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
      averageOrder: 0, // Uses HT for backward compatibility
      averageOrderHT: 0,
      averageOrderTTC: 0,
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

    // Calculate average order amounts (only for active orders)
    if (result.totalActive.count > 0) {
      result.averageOrder =
        result.totalActive.amountHT / result.totalActive.count;
      result.averageOrderHT =
        result.totalActive.amountHT / result.totalActive.count;
      result.averageOrderTTC =
        result.totalActive.amountTTC / result.totalActive.count;
    }

    return result;
  }

  /**
   * Cancel an order (Manager only)
   *
   * 🔒 ATOMIC STATUS GOVERNANCE (Phase 7):
   * =====================================
   * This method implements FULLY ATOMIC cancellation of an order.
   * ALL status changes happen in ONE transaction - no partial success allowed.
   *
   * Transaction includes (for each item):
   * 1. Order status → "cancelled"
   * 2. FIFO batches restoration (InventoryLog) for each product
   * 3. Product.stock sync from FIFO for each product
   * 4. All STI statuses → "cancelled"
   * 5. Invoice status → "cancelled"
   * 6. Guarantee status → "cancelled"
   *
   * ⚠️ BUSINESS RULES:
   * - Order is the ONLY trigger for all downstream changes
   * - FIFO restoration creates new InventoryLog entry at original cost per item
   * - All entities MUST reflect the same state after completion
   *
   * @param {string} orderId - Order ID to cancel
   * @param {string} managerId - Manager ID (who cancels)
   * @param {string} reason - Cancellation reason (required)
   * @returns {Promise<Object>} Updated order with sync status
   * @throws {Error} If order not found, already cancelled/returned, or validation fails
   */
  static async cancelOrder(orderId, managerId, reason) {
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
      // ========== 1. FIND AND VALIDATE ORDER ==========
      const order = await Order.findById(orderId).session(session);
      if (!order) {
        throw createError("Commande introuvable", "ORDER_NOT_FOUND", 404);
      }

      // Verify order has items
      if (!order.items || order.items.length === 0) {
        throw createError(
          "Order is missing items. This should not happen.",
          "MISSING_ORDER_ITEMS",
          500
        );
      }

      // Check if already cancelled/returned
      if (order.status !== "active") {
        throw createError(
          `Order is already ${order.status}`,
          "ORDER_ALREADY_CANCELLED",
          409
        );
      }

      // Validate manager exists
      await validateManager(managerId, session);

      // ========== 2. GET ALL STIs FOR THIS ORDER ==========
      const stiRecords = await SalesTransactionItem.find({
        sourceType: "ORDER",
        sourceId: orderId,
      }).session(session);

      if (stiRecords.length === 0) {
        throw createError(
          "No SalesTransactionItems found for this order. Cannot restore FIFO without cost data.",
          "STI_NOT_FOUND",
          500
        );
      }

      // ========== 3. UPDATE ORDER STATUS ==========
      order.status = "cancelled";
      order.cancelledBy = managerId;
      order.cancelledAt = new Date();
      order.cancellationReason = reason.trim();
      await order.save({ session });

      // ========== 4. RESTORE FIFO + UPDATE STI FOR EACH ITEM ==========
      for (const sti of stiRecords) {
        // Calculate unit cost from STI
        const unitCostHT = sti.quantity > 0 ? sti.costHT / sti.quantity : 0;

        // Restore FIFO batches + sync Product.stock
        await restoreFifoAndSyncStock({
          productId: sti.productSnapshot.productId,
          quantity: sti.quantity,
          unitCostHT: unitCostHT,
          managerId: managerId,
          reason: "cancelled",
          sourceType: "ORDER",
          sourceId: orderId,
          session: session,
        });

        // Update STI status
        sti.status = "cancelled";
        sti.cancelledBy = managerId;
        sti.cancelledAt = new Date();
        sti.cancellationReason = reason.trim();
        await sti.save({ session });
      }

      // ========== 5. UPDATE INVOICE STATUS (IN TRANSACTION) ==========
      let invoiceUpdated = false;
      if (order.invoice) {
        const invoice = await Invoice.findById(order.invoice).session(session);
        if (invoice && invoice.status === "active") {
          invoice.status = "cancelled";
          invoice.cancelledBy = managerId;
          invoice.cancelledAt = new Date();
          invoice.cancellationReason = reason.trim();
          await invoice.save({ session });
          invoiceUpdated = true;
        }
      }

      // ========== 6. CANCEL GUARANTEE (IN TRANSACTION) ==========
      // Try to find guarantee by order reference first, then by invoice reference
      let guaranteeUpdated = false;
      let guarantee = await Guarantee.findOne({ order: orderId }).session(
        session
      );

      // Fallback: If not found by order, try finding via invoice
      if (!guarantee && order.invoice) {
        guarantee = await Guarantee.findOne({ invoice: order.invoice }).session(
          session
        );
      }

      if (guarantee && guarantee.status === "active") {
        guarantee.status = "cancelled";
        guarantee.cancelledBy = managerId;
        guarantee.cancelledAt = new Date();
        guarantee.cancellationReason = reason.trim();
        await guarantee.save({ session });
        guaranteeUpdated = true;
      }

      // ========== 7. COMMIT TRANSACTION ==========
      await session.commitTransaction();

      // Populate and return
      const populatedOrder = await Order.findById(order._id)
        .populate("cashier", "name email role")
        .populate("cancelledBy", "name email")
        .lean();

      return {
        ...populatedOrder,
        _syncStatus: {
          order: "cancelled",
          stiCount: stiRecords.length,
          stiStatus: "cancelled",
          fifo: "restored",
          invoice: invoiceUpdated ? "cancelled" : "not_found",
          guarantee: guaranteeUpdated ? "cancelled" : "not_found",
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
   * Return an order (Manager only)
   *
   * 🔒 ATOMIC STATUS GOVERNANCE (Phase 7):
   * =====================================
   * This method implements FULLY ATOMIC return of an order.
   * ALL status changes happen in ONE transaction - no partial success allowed.
   *
   * Transaction includes (for each item):
   * 1. Order status → "returned"
   * 2. FIFO batches restoration (InventoryLog) for each product
   * 3. Product.stock sync from FIFO for each product
   * 4. All STI statuses → "returned"
   * 5. Invoice status → "returned"
   * 6. Guarantee status → "cancelled" (returns void warranties)
   *
   * ⚠️ BUSINESS RULES:
   * - Order is the ONLY trigger for all downstream changes
   * - FIFO restoration creates new InventoryLog entry at original cost per item
   * - Returned goods go back to inventory at original cost
   * - Guarantee is CANCELLED (not "returned") as warranty is voided on return
   *
   * @param {string} orderId - Order ID to return
   * @param {string} managerId - Manager ID (who processes return)
   * @param {string} reason - Return reason (required)
   * @returns {Promise<Object>} Updated order with sync status
   * @throws {Error} If order not found, already cancelled/returned, or validation fails
   */
  static async returnOrder(orderId, managerId, reason) {
    // Validate reason
    if (!reason || !reason.trim()) {
      throw createError("Return reason is required", "VALIDATION_ERROR", 400);
    }

    // Start transaction - ALL changes must be atomic
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      // ========== 1. FIND AND VALIDATE ORDER ==========
      const order = await Order.findById(orderId).session(session);
      if (!order) {
        throw createError("Commande introuvable", "ORDER_NOT_FOUND", 404);
      }

      // Verify order has items
      if (!order.items || order.items.length === 0) {
        throw createError(
          "Order is missing items. This should not happen.",
          "MISSING_ORDER_ITEMS",
          500
        );
      }

      // Check if already cancelled/returned
      if (order.status !== "active") {
        throw createError(
          `Order is already ${order.status}`,
          "ORDER_ALREADY_CANCELLED",
          409
        );
      }

      // Validate manager exists
      await validateManager(managerId, session);

      // ========== 2. GET ALL STIs FOR THIS ORDER ==========
      const stiRecords = await SalesTransactionItem.find({
        sourceType: "ORDER",
        sourceId: orderId,
      }).session(session);

      if (stiRecords.length === 0) {
        throw createError(
          "No SalesTransactionItems found for this order. Cannot restore FIFO without cost data.",
          "STI_NOT_FOUND",
          500
        );
      }

      // ========== 3. UPDATE ORDER STATUS ==========
      order.status = "returned";
      order.cancelledBy = managerId; // Using same field for consistency
      order.cancelledAt = new Date();
      order.cancellationReason = reason.trim();
      await order.save({ session });

      // ========== 4. RESTORE FIFO + UPDATE STI FOR EACH ITEM ==========
      for (const sti of stiRecords) {
        // Calculate unit cost from STI
        const unitCostHT = sti.quantity > 0 ? sti.costHT / sti.quantity : 0;

        // Restore FIFO batches + sync Product.stock
        await restoreFifoAndSyncStock({
          productId: sti.productSnapshot.productId,
          quantity: sti.quantity,
          unitCostHT: unitCostHT,
          managerId: managerId,
          reason: "returned",
          sourceType: "ORDER",
          sourceId: orderId,
          session: session,
        });

        // Update STI status
        sti.status = "returned";
        sti.cancelledBy = managerId;
        sti.cancelledAt = new Date();
        sti.cancellationReason = reason.trim();
        await sti.save({ session });
      }

      // ========== 5. UPDATE INVOICE STATUS (IN TRANSACTION) ==========
      let invoiceUpdated = false;
      if (order.invoice) {
        const invoice = await Invoice.findById(order.invoice).session(session);
        if (invoice && invoice.status === "active") {
          invoice.status = "returned";
          invoice.cancelledBy = managerId;
          invoice.cancelledAt = new Date();
          invoice.cancellationReason = reason.trim();
          await invoice.save({ session });
          invoiceUpdated = true;
        }
      }

      // ========== 6. CANCEL GUARANTEE (IN TRANSACTION) ==========
      // Note: Guarantee is CANCELLED on return, not "returned"
      // A returned order voids any warranty commitment
      // Try to find guarantee by order reference first, then by invoice reference
      let guaranteeUpdated = false;
      let guarantee = await Guarantee.findOne({ order: orderId }).session(
        session
      );

      // Fallback: If not found by order, try finding via invoice
      if (!guarantee && order.invoice) {
        guarantee = await Guarantee.findOne({ invoice: order.invoice }).session(
          session
        );
      }

      if (guarantee && guarantee.status === "active") {
        guarantee.status = "cancelled";
        guarantee.cancelledBy = managerId;
        guarantee.cancelledAt = new Date();
        guarantee.cancellationReason = `Order returned: ${reason.trim()}`;
        await guarantee.save({ session });
        guaranteeUpdated = true;
      }

      // ========== 7. COMMIT TRANSACTION ==========
      await session.commitTransaction();

      // Populate and return
      const populatedOrder = await Order.findById(order._id)
        .populate("cashier", "name email role")
        .populate("cancelledBy", "name email")
        .lean();

      return {
        ...populatedOrder,
        _syncStatus: {
          order: "returned",
          stiCount: stiRecords.length,
          stiStatus: "returned",
          fifo: "restored",
          invoice: invoiceUpdated ? "returned" : "not_found",
          guarantee: guaranteeUpdated ? "cancelled" : "not_found",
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

export default OrderService;
