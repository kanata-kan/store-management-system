/**
 * InvoiceService
 *
 * Handles all business logic related to invoices.
 * Phase 2: Core invoice logic implemented
 *
 * This service implements invoice creation from sales.
 *
 * ⚠️ IMPORTANT - PHASE 5 GOVERNANCE:
 * ===================================
 * Invoice is a LEGAL/ACCOUNTING document ONLY.
 *
 * ❌ NEVER use Invoice model for:
 *   - Statistics calculations
 *   - Financial reporting
 *   - Revenue calculations
 *   - Profit calculations
 *   - TVA calculations
 *
 * ✅ ALWAYS use SalesTransactionItem for:
 *   - All statistics
 *   - All financial calculations
 *   - All reporting
 *   - All analytics
 *
 * Invoice's role:
 *   - Legal document (FACTURE, BON DE VENTE)
 *   - Accounting record
 *   - Customer receipt
 *   - Tax compliance document
 *
 * Financial truth source:
 *   - SalesTransactionItem (canonical)
 *   - Invoice is derived from STI
 *   - Invoice totals MUST match STI totals
 *   - Statistics read from STI only
 *
 * Invoice creation:
 *   - Reads from Sale/Order (workflow documents)
 *   - Creates legal document
 *   - Links to STI for validation
 *   - Never used as source of truth
 */

import Invoice from "../models/Invoice.js";
import Product from "../models/Product.js";
import { createError } from "../utils/errorFactory.js";
import { productPopulateConfig } from "../utils/populateConfigs.js";
import { formatPagination, calculateSkip } from "../utils/pagination.js";
import { renderInvoiceHTML } from "../utils/pdfHelpers.js";
import PdfServiceClient from "../utils/pdfServiceClient.js";
import {
  shouldUseNewDocumentRenderer,
  isDocumentRendererShadowMode,
} from "../utils/featureFlags.js";
import {
  renderInvoice as renderInvoiceV3,
  PDF_OPTIONS as V3_PDF_OPTIONS,
} from "../document-renderer/index.js";
import { validateCustomerForVATInvoice } from "../utils/vatCustomerValidator.js";
import GuaranteeService from "./GuaranteeService.js";
import mongoose from "mongoose";

/**
 * Generate invoice/document number
 *
 * Accountant-friendly numbering system with document type prefixes.
 *
 * Current format: INV-YYYYMMDD-XXXX (for all documents)
 *
 * Future-ready: Can be extended to use different prefixes:
 * - FACTURE → FAC-YYYYMMDD-XXXX
 * - BON DE VENTE → BV-YYYYMMDD-XXXX
 *
 * @param {Date} saleDate - Sale date
 * @param {string} documentType - Document type: "RECEIPT" or "INVOICE"
 * @param {string} documentTitle - Document title: "FACTURE" | "FACTURE SANS TVA" | "BON DE VENTE"
 * @returns {Promise<string>} Document number
 */
async function generateInvoiceNumber(saleDate, documentType, documentTitle) {
  // Date format: YYYYMMDD
  const dateStr = `${saleDate.getFullYear()}${String(
    saleDate.getMonth() + 1
  ).padStart(2, "0")}${String(saleDate.getDate()).padStart(2, "0")}`;

  // CURRENT IMPLEMENTATION: Use "INV" prefix for all documents
  // This is safe and accountant-friendly (sequential numbering)
  const prefix = "INV";

  // FUTURE-READY: Uncomment below to enable prefixed numbering by document type
  // This can be activated later when client requests it
  /*
  let prefix;
  if (documentTitle === "FACTURE" || documentTitle === "FACTURE SANS TVA") {
    prefix = "FAC"; // FACTURE prefix
  } else if (documentTitle === "BON DE VENTE") {
    prefix = "BV"; // BON DE VENTE prefix
  } else {
    prefix = "INV"; // Fallback
  }
  */

  const datePrefix = `${prefix}-${dateStr}`;

  // Find the last invoice number for today with same prefix
  const todayStart = new Date(saleDate);
  todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date(saleDate);
  todayEnd.setHours(23, 59, 59, 999);

  const lastInvoice = await Invoice.findOne({
    invoiceNumber: { $regex: `^${datePrefix}-` },
    createdAt: {
      $gte: todayStart,
      $lte: todayEnd,
    },
  })
    .sort({ invoiceNumber: -1 })
    .select("invoiceNumber")
    .lean();

  let sequence = 1;
  if (lastInvoice && lastInvoice.invoiceNumber) {
    // Extract sequence number from last invoice
    const lastSequence = parseInt(
      lastInvoice.invoiceNumber.split("-").pop(),
      10
    );
    if (!isNaN(lastSequence)) {
      sequence = lastSequence + 1;
    }
  }

  // Format: PREFIX-YYYYMMDD-XXXX (4 digits)
  const invoiceNumber = `${datePrefix}-${String(sequence).padStart(4, "0")}`;

  return invoiceNumber;
}

/**
 * Calculate warranty expiration date
 * @param {Date} startDate - Warranty start date (sale date)
 * @param {number} durationMonths - Warranty duration in months
 * @returns {Date} Warranty expiration date
 */
function calculateWarrantyExpiration(startDate, durationMonths) {
  const expirationDate = new Date(startDate);
  expirationDate.setMonth(expirationDate.getMonth() + durationMonths);
  return expirationDate;
}

/**
 * Phase 3: Helper function to check if invoice matches warranty filter
 * @param {Object} invoice - Invoice object
 * @param {Object} filter - Warranty filter options
 * @param {boolean} [filter.hasWarranty] - Filter by has warranty
 * @param {string} [filter.warrantyStatus] - Filter by status: "active" | "expired" | "none"
 * @param {number} [filter.expiringSoon] - Filter by expiring within N days (7 or 30)
 * @returns {boolean} True if invoice matches filter
 */
function matchesWarrantyFilter(invoice, filter) {
  // No warranty filter specified
  if (
    !filter ||
    (filter.hasWarranty === undefined &&
      !filter.warrantyStatus &&
      !filter.expiringSoon)
  ) {
    return true;
  }

  // Calculate warranty status for this invoice
  const warrantyStatus = InvoiceService.calculateWarrantyStatus(invoice, {
    expiringSoonDays: filter.expiringSoon || 7,
  });

  // Filter by hasWarranty
  if (filter.hasWarranty !== undefined) {
    if (filter.hasWarranty === true && !warrantyStatus.hasWarranty) {
      return false;
    }
    if (filter.hasWarranty === false && warrantyStatus.hasWarranty) {
      return false;
    }
  }

  // Filter by warrantyStatus
  if (filter.warrantyStatus) {
    if (filter.warrantyStatus !== warrantyStatus.status) {
      return false;
    }
  }

  // Filter by expiringSoon
  if (filter.expiringSoon !== undefined) {
    const expiringStatus = InvoiceService.calculateWarrantyStatus(invoice, {
      expiringSoonDays: filter.expiringSoon,
    });
    if (!expiringStatus.warrantyExpiringSoon) {
      return false;
    }
  }

  return true;
}

class InvoiceService {
  /**
   * Create invoice from order (multi-product)
   * Creates invoice with multiple items from an order
   * @param {Object} data - Invoice data from order
   * @param {string} data.orderId - Order ID
   * @param {string} data.documentType - Document type: "RECEIPT" or "INVOICE"
   * @param {Object} [data.customer] - Customer information (optional)
   * @param {string} [data.customer.name] - Customer name (optional)
   * @param {string} [data.customer.phone] - Customer phone (optional)
   * @param {string} data.cashierId - Cashier user ID
   * @param {Date} data.orderDate - Order date (defaults to now)
   * @returns {Promise<Object>} Created invoice
   * @throws {Error} If validation fails or creation fails
   */
  static async createInvoiceFromOrder(data) {
    const {
      orderId,
      documentType,
      customer,
      cashierId,
      orderDate = new Date(),
    } = data;

    // Validate required fields
    if (!orderId || !documentType || !cashierId) {
      throw createError(
        "Champs requis manquants: orderId, documentType, cashierId",
        "VALIDATION_ERROR",
        400
      );
    }

    // Validate documentType
    if (!["RECEIPT", "INVOICE"].includes(documentType)) {
      throw createError(
        "documentType must be 'RECEIPT' or 'INVOICE'",
        "VALIDATION_ERROR",
        400
      );
    }

    // Get order with items
    const Order = (await import("../models/Order.js")).default;
    const order = await Order.findById(orderId).lean();

    if (!order) {
      throw createError("La commande est introuvable", "ORDER_NOT_FOUND", 404);
    }

    // Verify order has items
    if (!order.items || order.items.length === 0) {
      throw createError(
        "La commande n'a pas d'articles",
        "ORDER_HAS_NO_ITEMS",
        400
      );
    }

    // Phase 2: Validate customer data for VAT invoices
    // Calculate max TVA rate from order items to determine if VAT is enabled
    const maxTvaRate = order.items.reduce((max, item) => {
      return Math.max(max, item.tvaRate || 0);
    }, 0);

    // Use provided customer or order customer
    const finalCustomer = customer || order.customer;

    // Only validate if TVA is enabled AND document type is INVOICE
    if (maxTvaRate > 0 && documentType === "INVOICE") {
      validateCustomerForVATInvoice(finalCustomer, maxTvaRate, documentType);
    }

    // Customer data is optional - use order customer if not provided
    // Phase 2: Support both PERSON and COMPANY customer types
    const customerData = finalCustomer
      ? {
          type: finalCustomer.type || "PERSON", // Default to PERSON if not specified
          name: finalCustomer.name?.trim() || null,
          phone: finalCustomer.phone?.trim() || null,
          email: finalCustomer.email?.trim() || null,
          companyName: finalCustomer.companyName?.trim() || null,
          legalIdentifier: finalCustomer.legalIdentifier?.trim() || null,
          companyAddress: finalCustomer.companyAddress
            ? {
                street: finalCustomer.companyAddress.street?.trim() || null,
                city: finalCustomer.companyAddress.city?.trim() || null,
                postalCode:
                  finalCustomer.companyAddress.postalCode?.trim() || null,
                country: finalCustomer.companyAddress.country?.trim() || null,
              }
            : null,
          contactPerson: finalCustomer.contactPerson
            ? {
                name: finalCustomer.contactPerson.name?.trim() || null,
                phone: finalCustomer.contactPerson.phone?.trim() || null,
                email: finalCustomer.contactPerson.email?.trim() || null,
              }
            : null,
        }
      : null;

    // Build invoice items from order items
    const invoiceItems = order.items.map((orderItem) => {
      // Calculate warranty information
      const warranty = {
        hasWarranty: orderItem.productSnapshot.warranty?.enabled || false,
        durationMonths: orderItem.productSnapshot.warranty?.enabled
          ? orderItem.productSnapshot.warranty.durationMonths
          : null,
        startDate: orderItem.productSnapshot.warranty?.enabled
          ? orderDate
          : null,
        expirationDate: null,
      };

      // Calculate warranty expiration date if warranty is enabled
      if (warranty.hasWarranty && warranty.durationMonths) {
        warranty.expirationDate = calculateWarrantyExpiration(
          orderDate,
          warranty.durationMonths
        );
      }

      // Add serial number if provided (for warranty tracking)
      if (orderItem.serialNumber) {
        warranty.serialNumber = orderItem.serialNumber;
      }

      // Build product snapshot for invoice item
      // 🔒 REFERENCE-FIRST: reference and designation are mandatory for invoices
      const productSnapshot = {
        // 🔒 PRIMARY: Reference (Manufacturer Reference) - from order snapshot
        reference: orderItem.productSnapshot.reference || null,
        // 🔒 DESIGNATION: Primary product description for invoices
        designation: orderItem.productSnapshot.designation || null,
        // SECONDARY: Legacy fields for backward compatibility
        name: orderItem.productSnapshot.name,
        brand: orderItem.productSnapshot.brand || "",
        category: orderItem.productSnapshot.category || "",
        subCategory: orderItem.productSnapshot.subCategory || "",
        model: orderItem.productSnapshot.model || null,
        color: orderItem.productSnapshot.color || null,
        capacity: orderItem.productSnapshot.capacity || null,
      };

      // Build invoice item
      return {
        productSnapshot,
        quantity: orderItem.quantity,
        unitPriceHT: orderItem.unitPriceHT,
        tvaRate: orderItem.tvaRate,
        tvaAmount: orderItem.lineTvaAmount, // Total TVA for this item
        totalPriceHT: orderItem.lineTotalHT,
        totalPriceTTC: orderItem.lineTotalTTC,
        warranty,
        // Backward compatibility (deprecated)
        unitPrice: orderItem.unitPriceHT,
        totalPrice: orderItem.lineTotalHT,
      };
    });

    // Calculate invoice totals (from order totals)
    const subtotal = order.subtotalHT;
    const tvaAmount = order.totalTvaAmount;
    const totalAmount = order.totalAmountTTC;

    // Determine document title (LEGAL COMPLIANCE)
    let documentTitle;
    if (tvaAmount > 0) {
      documentTitle = "FACTURE"; // Has TVA
    } else if (documentType === "INVOICE") {
      documentTitle = "FACTURE SANS TVA"; // Invoice but no TVA
    } else {
      documentTitle = "BON DE VENTE"; // Receipt
    }

    // Generate invoice/document number
    const invoiceNumber = await generateInvoiceNumber(
      orderDate,
      documentType,
      documentTitle
    );

    // Create invoice document
    const invoice = new Invoice({
      invoiceNumber,
      order: orderId, // Link to order (new)
      sale: null, // Not linked to sale
      documentType,
      documentTitle,
      customer: customerData, // Phase 2: Full customer data with type support
      items: invoiceItems,
      subtotal,
      tvaAmount,
      totalAmount,
      cashier: cashierId,
      status: "active",
    });

    // Save invoice
    await invoice.save();

    // Update order to link invoice
    await Order.findByIdAndUpdate(orderId, { invoice: invoice._id });

    // Return created invoice (lean for performance)
    const createdInvoice = await Invoice.findById(invoice._id).lean();

    // AUTO-CREATE GUARANTEE if invoice has warranty items
    // Guarantee is a separate document linked to invoice via saleId
    try {
      await GuaranteeService.createGuaranteeFromInvoice(createdInvoice);
    } catch (guaranteeError) {
      // Log error but don't fail invoice creation
      console.error(
        "[InvoiceService] Failed to create guarantee:",
        guaranteeError.message
      );
    }

    return createdInvoice;
  }

  /**
   * Create invoice from sale
   * CORRECTED: Document creation is independent of TVA
   * @param {Object} data - Invoice data from sale
   * @param {string} data.saleId - Sale ID
   * @param {string} data.documentType - Document type: "RECEIPT" or "INVOICE"
   * @param {Object} [data.customer] - Customer information (optional)
   * @param {string} [data.customer.name] - Customer name (optional, defaults to "Non spécifié")
   * @param {string} [data.customer.phone] - Customer phone (optional, defaults to "N/A")
   * @param {string} data.productId - Product ID
   * @param {number} data.quantity - Quantity sold
   * @param {number} data.sellingPriceHT - Selling price HT per unit
   * @param {number} data.tvaRate - TVA rate (may be 0)
   * @param {string} data.cashierId - Cashier user ID
   * @param {Date} data.saleDate - Sale date (defaults to now)
   * @returns {Promise<Object>} Created invoice
   * @throws {Error} If validation fails or creation fails
   */
  static async createInvoiceFromSale(data) {
    const {
      saleId,
      documentType, // NEW: "RECEIPT" or "INVOICE"
      customer,
      productId,
      quantity,
      sellingPriceHT, // HT price (NOT TTC)
      tvaRate = 0, // May be 0
      cashierId,
      saleDate = new Date(),
      serialNumber = null, // Serial number for warranty tracking
    } = data;

    // Validate required fields (customer is optional)
    if (
      !saleId ||
      !documentType ||
      !productId ||
      !quantity ||
      !sellingPriceHT ||
      !cashierId
    ) {
      throw createError(
        "Champs requis manquants: saleId, documentType, productId, quantity, sellingPriceHT, cashierId",
        "VALIDATION_ERROR",
        400
      );
    }

    // Validate documentType
    if (!["RECEIPT", "INVOICE"].includes(documentType)) {
      throw createError(
        "documentType must be 'RECEIPT' or 'INVOICE'",
        "VALIDATION_ERROR",
        400
      );
    }

    // Phase 2: Validate customer data for VAT invoices
    // Only validate if TVA is enabled AND document type is INVOICE
    if (tvaRate > 0 && documentType === "INVOICE") {
      validateCustomerForVATInvoice(customer, tvaRate, documentType);
    }

    // Customer data is optional - use null if not provided (no default values)
    // Phase 2: Support both PERSON and COMPANY customer types
    const customerData = customer
      ? {
          type: customer.type || "PERSON", // Default to PERSON if not specified
          name: customer.name?.trim() || null,
          phone: customer.phone?.trim() || null,
          email: customer.email?.trim() || null,
          companyName: customer.companyName?.trim() || null,
          legalIdentifier: customer.legalIdentifier?.trim() || null,
          companyAddress: customer.companyAddress
            ? {
                street: customer.companyAddress.street?.trim() || null,
                city: customer.companyAddress.city?.trim() || null,
                postalCode: customer.companyAddress.postalCode?.trim() || null,
                country: customer.companyAddress.country?.trim() || null,
              }
            : null,
          contactPerson: customer.contactPerson
            ? {
                name: customer.contactPerson.name?.trim() || null,
                phone: customer.contactPerson.phone?.trim() || null,
                email: customer.contactPerson.email?.trim() || null,
              }
            : null,
        }
      : null;

    // Get product with all populated references
    const product = await Product.findById(productId)
      .populate(productPopulateConfig)
      .lean();

    if (!product) {
      throw createError("Le produit est introuvable", "PRODUCT_NOT_FOUND", 404);
    }

    // Build product snapshot
    // 🔒 REFERENCE-FIRST: reference and designation are mandatory for invoices
    const productSnapshot = {
      // 🔒 PRIMARY: Reference (Manufacturer Reference) - mandatory for legal/accounting compliance
      reference: product.reference || null,
      // 🔒 DESIGNATION: Primary product description for invoices
      designation: product.specs?.designation || null,
      // SECONDARY: Legacy fields for backward compatibility
      name: product.name,
      brand: product.brand?.name || "",
      category: product.subCategory?.category?.name || "",
      subCategory: product.subCategory?.name || "",
      model: product.specs?.model || null,
      color: product.specs?.color || null,
      capacity: product.specs?.capacity || null,
    };

    // Calculate warranty information
    const warranty = {
      hasWarranty: product.warranty?.enabled || false,
      durationMonths: product.warranty?.enabled
        ? product.warranty.durationMonths
        : null,
      startDate: product.warranty?.enabled ? saleDate : null,
      expirationDate: null,
      serialNumber:
        product.warranty?.enabled && serialNumber ? serialNumber : null,
    };

    // Calculate warranty expiration date if warranty is enabled
    if (warranty.hasWarranty && warranty.durationMonths) {
      warranty.expirationDate = calculateWarrantyExpiration(
        saleDate,
        warranty.durationMonths
      );
    }

    // Calculate TVA amounts (may be 0)
    const tvaAmountPerUnit = sellingPriceHT * tvaRate;
    const totalTvaAmountPerItem = tvaAmountPerUnit * quantity;
    const sellingPriceTTCPerUnit = sellingPriceHT * (1 + tvaRate);
    const totalPriceHT = sellingPriceHT * quantity;
    const totalPriceTTC = sellingPriceTTCPerUnit * quantity;

    // Build invoice item with TVA breakdown
    const invoiceItem = {
      productSnapshot,
      quantity,
      unitPriceHT: sellingPriceHT, // HT per unit
      tvaRate: tvaRate, // TVA rate snapshot (may be 0)
      tvaAmount: totalTvaAmountPerItem, // TVA for this item (may be 0)
      totalPriceHT: totalPriceHT, // Total HT
      totalPriceTTC: totalPriceTTC, // Total TTC
      warranty,
      // Backward compatibility (deprecated)
      unitPrice: sellingPriceHT,
      totalPrice: totalPriceHT,
    };

    // Calculate invoice totals
    const subtotal = totalPriceHT; // HT total
    const tvaAmount = totalTvaAmountPerItem; // Total TVA (may be 0)
    const totalAmount = totalPriceTTC; // TTC total (equals HT if no TVA)

    // Determine document title (LEGAL COMPLIANCE)
    let documentTitle;
    if (tvaRate > 0) {
      documentTitle = "FACTURE"; // Has TVA
    } else if (documentType === "INVOICE") {
      documentTitle = "FACTURE SANS TVA"; // Invoice but no TVA
    } else {
      documentTitle = "BON DE VENTE"; // Receipt
    }

    // Generate invoice/document number (with document type support)
    const invoiceNumber = await generateInvoiceNumber(
      saleDate,
      documentType,
      documentTitle
    );

    // Create invoice document
    const invoice = new Invoice({
      invoiceNumber,
      sale: saleId,
      documentType, // "RECEIPT" or "INVOICE"
      documentTitle, // "FACTURE" | "FACTURE SANS TVA" | "BON DE VENTE"
      customer: customerData, // Phase 2: Full customer data with type support
      items: [invoiceItem],
      subtotal, // HT
      tvaAmount, // Total TVA (may be 0)
      totalAmount, // TTC (equals HT if no TVA)
      cashier: cashierId,
      status: "active",
    });

    // Save invoice
    await invoice.save();

    // Return created invoice (lean for performance)
    const createdInvoice = await Invoice.findById(invoice._id).lean();

    // AUTO-CREATE GUARANTEE if invoice has warranty items
    // Guarantee is a separate document linked to invoice via saleId
    try {
      await GuaranteeService.createGuaranteeFromInvoice(createdInvoice);
    } catch (guaranteeError) {
      // Log error but don't fail invoice creation
      console.error(
        "[InvoiceService] Failed to create guarantee:",
        guaranteeError.message
      );
    }

    return createdInvoice;
  }

  /**
   * Get invoices with filters, sorting, and pagination
   * Phase 4: Full implementation for admin dashboard
   * @param {Object} filters - Filter options
   * @param {string} filters.q - Search query (customer name, phone, invoice number)
   * @param {string} filters.invoiceNumber - Search by invoice number
   * @param {string} filters.warrantyStatus - Filter by warranty status: "active" | "expired" | "none" | "all"
   * @param {boolean} filters.hasWarranty - Filter by has warranty
   * @param {string} filters.startDate - Start date (ISO format)
   * @param {string} filters.endDate - End date (ISO format)
   * @param {number} filters.expiringSoon - Warranty expiring in N days (7 or 30)
   * @param {string} filters.status - Invoice status filter: "active" | "cancelled" | "returned" | "all"
   * @param {string} filters.cashierId - Filter by cashier
   * @param {number} filters.page - Page number (default: 1)
   * @param {number} filters.limit - Items per page (default: 20)
   * @param {string} filters.sortBy - Sort field (default: 'createdAt')
   * @param {string} filters.sortOrder - Sort order ('asc' or 'desc', default: 'desc')
   * @returns {Promise<Object>} Invoices array and pagination metadata
   */
  static async getInvoices(filters = {}) {
    const {
      q,
      invoiceNumber,
      warrantyStatus,
      hasWarranty,
      startDate,
      endDate,
      expiringSoon,
      status = "all",
      cashierId,
      // Phase 3: Customer and VAT filters
      customerType,
      hasVat,
      companyName,
      legalIdentifier,
      page = 1,
      limit = 20,
      sortBy = "createdAt",
      sortOrder = "desc",
    } = filters;

    // Build MongoDB query
    const query = {};

    // Text search (customer name, phone, invoice number, company name, legal identifier)
    if (q) {
      query.$or = [
        { "customer.name": { $regex: q, $options: "i" } },
        { "customer.phone": { $regex: q, $options: "i" } },
        { "customer.companyName": { $regex: q, $options: "i" } },
        { "customer.legalIdentifier": { $regex: q, $options: "i" } },
        { invoiceNumber: { $regex: q, $options: "i" } },
      ];
    }

    // Invoice number search (exact or partial)
    if (invoiceNumber) {
      query.invoiceNumber = { $regex: invoiceNumber, $options: "i" };
    }

    // Status filter
    if (status && status !== "all") {
      query.status = status;
    }

    // Cashier filter
    if (cashierId) {
      query.cashier = cashierId;
    }

    // Date range filter
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) {
        query.createdAt.$gte = new Date(startDate);
      }
      if (endDate) {
        const endDateObj = new Date(endDate);
        endDateObj.setHours(23, 59, 59, 999);
        query.createdAt.$lte = endDateObj;
      }
    }

    // Phase 3: Customer type filter
    if (customerType && customerType !== "all") {
      query["customer.type"] = customerType;
    }

    // Phase 3: VAT filter (hasVat: "true" = tvaAmount > 0, "false" = tvaAmount = 0)
    if (hasVat && hasVat !== "all") {
      if (hasVat === "true") {
        query.tvaAmount = { $gt: 0 };
      } else if (hasVat === "false") {
        query.tvaAmount = { $eq: 0 };
      }
    }

    // Phase 3: Company name search (text search)
    if (companyName) {
      query["customer.companyName"] = { $regex: companyName, $options: "i" };
    }

    // Phase 3: Legal identifier search (exact or partial)
    if (legalIdentifier) {
      query["customer.legalIdentifier"] = {
        $regex: legalIdentifier,
        $options: "i",
      };
    }

    // Phase 3: Customer type filter
    if (customerType && customerType !== "all") {
      query["customer.type"] = customerType;
    }

    // Phase 3: VAT filter (hasVat: "true" = tvaAmount > 0, "false" = tvaAmount = 0)
    if (hasVat && hasVat !== "all") {
      if (hasVat === "true") {
        query.tvaAmount = { $gt: 0 };
      } else if (hasVat === "false") {
        query.tvaAmount = { $eq: 0 };
      }
    }

    // Phase 3: Company name search (text search)
    if (companyName) {
      query["customer.companyName"] = { $regex: companyName, $options: "i" };
    }

    // Phase 3: Legal identifier search (exact or partial)
    if (legalIdentifier) {
      query["customer.legalIdentifier"] = {
        $regex: legalIdentifier,
        $options: "i",
      };
    }

    // Build sort
    const sort = {};
    sort[sortBy] = sortOrder === "asc" ? 1 : -1;

    // Calculate pagination
    const skip = calculateSkip(page, limit);

    // Execute query with pagination
    const [invoices, total] = await Promise.all([
      Invoice.find(query)
        .populate("cashier", "name email")
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      Invoice.countDocuments(query),
    ]);

    // Apply warranty filters (client-side filtering after query)
    // This is acceptable because warranty status is computed, not stored
    let filteredInvoices = invoices;

    if (
      warrantyStatus ||
      hasWarranty !== undefined ||
      expiringSoon !== undefined
    ) {
      const warrantyFilter = {};
      if (warrantyStatus && warrantyStatus !== "all") {
        warrantyFilter.warrantyStatus = warrantyStatus;
      }
      if (hasWarranty !== undefined) {
        warrantyFilter.hasWarranty = hasWarranty;
      }
      if (expiringSoon !== undefined) {
        warrantyFilter.expiringSoon = expiringSoon;
      }

      filteredInvoices = invoices.filter((invoice) =>
        matchesWarrantyFilter(invoice, warrantyFilter)
      );
    }

    // Calculate warranty status for each invoice
    const invoicesWithWarrantyStatus = filteredInvoices.map((invoice) => {
      const warrantyStatus = InvoiceService.calculateWarrantyStatus(invoice, {
        expiringSoonDays: expiringSoon || 7,
      });

      return {
        ...invoice,
        warrantyStatus: warrantyStatus.status,
        hasWarranty: warrantyStatus.hasWarranty,
        hasActiveWarranty: warrantyStatus.hasActiveWarranty,
        warrantyExpiringSoon: warrantyStatus.warrantyExpiringSoon,
      };
    });

    // Recalculate total after warranty filtering
    const finalTotal =
      warrantyStatus || hasWarranty !== undefined || expiringSoon !== undefined
        ? filteredInvoices.length
        : total;

    // Calculate stats (unfiltered by status for accurate card counts)
    const baseQuery = cashierId ? { cashier: cashierId } : {};
    const [totalAll, activeCount, cancelledCount, returnedCount] =
      await Promise.all([
        Invoice.countDocuments(baseQuery),
        Invoice.countDocuments({ ...baseQuery, status: "active" }),
        Invoice.countDocuments({ ...baseQuery, status: "cancelled" }),
        Invoice.countDocuments({ ...baseQuery, status: "returned" }),
      ]);

    return {
      items: invoicesWithWarrantyStatus,
      pagination: formatPagination(page, limit, finalTotal),
      stats: {
        total: totalAll,
        active: activeCount,
        cancelled: cancelledCount,
        returned: returnedCount,
      },
    };
  }

  /**
   * Get single invoice by ID
   * Phase 4: Implemented for invoice detail view
   * @param {string} invoiceId - Invoice ID
   * @param {Object} user - User object (for authorization check)
   * @param {string} user.id - User ID
   * @param {string} user.role - User role ("manager" or "cashier")
   * @returns {Promise<Object>} Invoice object with warranty status
   * @throws {Error} If invoice not found or unauthorized
   */
  static async getInvoiceById(invoiceId, user) {
    if (!invoiceId) {
      throw createError(
        "L'ID de la facture est requis",
        "VALIDATION_ERROR",
        400
      );
    }

    if (!user || !user.id || !user.role) {
      throw createError(
        "Les informations de l'utilisateur sont requises",
        "VALIDATION_ERROR",
        400
      );
    }

    // Find invoice
    const invoice = await Invoice.findById(invoiceId)
      .populate("cashier", "name email role")
      .populate("cancelledBy", "name email")
      .lean();

    if (!invoice) {
      throw createError("La facture est introuvable", "INVOICE_NOT_FOUND", 404);
    }

    // Authorization check: Manager can access any invoice, Cashier can only access own invoices
    if (
      user.role !== "manager" &&
      invoice.cashier?._id?.toString() !== user.id
    ) {
      throw createError(
        "Vous n'êtes pas autorisé à accéder à cette facture.",
        "FORBIDDEN",
        403
      );
    }

    // Calculate warranty status for each item
    const warrantyStatus = InvoiceService.calculateWarrantyStatus(invoice);

    // Add warranty status to invoice
    const invoiceWithWarranty = {
      ...invoice,
      warrantyStatus: warrantyStatus.status,
      hasWarranty: warrantyStatus.hasWarranty,
      hasActiveWarranty: warrantyStatus.hasActiveWarranty,
      hasExpiredWarranty: warrantyStatus.hasExpiredWarranty,
      warrantyExpiringSoon: warrantyStatus.warrantyExpiringSoon,
      items: invoice.items.map((item, index) => {
        const itemWarranty = warrantyStatus.items[index] || {};
        return {
          ...item,
          warrantyStatus: itemWarranty.status,
          isActive: itemWarranty.isActive,
          isExpired: itemWarranty.isExpired,
          expiringSoon: itemWarranty.expiringSoon,
          daysRemaining: itemWarranty.daysRemaining,
        };
      }),
    };

    return invoiceWithWarranty;
  }

  /**
   * Generate PDF for invoice
   * Phase 4: Implemented for PDF generation
   * @param {string} invoiceId - Invoice ID
   * @param {Object} user - User object (for authorization check)
   * @param {string} user.id - User ID
   * @param {string} user.role - User role ("manager" or "cashier")
   * @returns {Promise<Buffer>} PDF file buffer
   * @throws {Error} If invoice not found or unauthorized
   */
  static async generatePDF(invoiceId, user) {
    // Get invoice (with authorization check)
    const invoice = await InvoiceService.getInvoiceById(invoiceId, user);

    // Get store settings (Core v1: inject store info into invoice)
    let storeSettings = null;
    try {
      // Dynamically import StoreSettingsService to avoid circular dependencies
      const { default: StoreSettingsService } =
        await import("./StoreSettingsService.js");
      storeSettings = await StoreSettingsService.getSettings();
    } catch (error) {
      // If settings not found, continue with defaults (no blocking error)
      if (process.env.NODE_ENV === "development") {
        console.warn("[Invoice PDF] Store settings not found, using defaults");
      }
    }

    // Determine which renderer to use based on feature flag
    const useV3 = shouldUseNewDocumentRenderer();
    const shadowMode = isDocumentRendererShadowMode();

    let html;
    let pdfOptions;

    if (useV3) {
      // V3: New document renderer (React SSR + deterministic pagination)
      html = renderInvoiceV3(invoice, storeSettings);
      pdfOptions = V3_PDF_OPTIONS;
    } else {
      // V2: Legacy string template renderer
      html = renderInvoiceHTML(invoice, storeSettings);
      pdfOptions = {
        format: "A4",
        margin: { top: "40px", right: "40px", bottom: "40px", left: "40px" },
        printBackground: true,
      };
    }

    // Shadow mode: run v3 in parallel for comparison (v2 output is used)
    if (shadowMode) {
      try {
        const _v3Html = renderInvoiceV3(invoice, storeSettings);
        if (process.env.NODE_ENV === "development") {
          console.warn(
            `[DocRenderer Shadow] v3 rendered successfully for ${invoice.invoiceNumber}, ` +
              `v2 length=${html.length}, v3 length=${_v3Html.length}`
          );
        }
      } catch (shadowErr) {
        console.error(
          `[DocRenderer Shadow] v3 FAILED for ${invoice.invoiceNumber}: ${shadowErr.message}`
        );
      }
    }

    // Generate PDF using external PDF service
    // PDF generation is now handled by a dedicated microservice (not in Vercel)
    try {
      if (process.env.NODE_ENV === "development") {
        console.warn("[PDF] Sending HTML to PDF service...");
      }

      const pdfBuffer = await PdfServiceClient.generatePDF(html, pdfOptions);

      if (process.env.NODE_ENV === "development") {
        console.warn(
          `[PDF] PDF generated successfully, size: ${pdfBuffer.length} bytes`
        );
      }

      return pdfBuffer;
    } catch (error) {
      // Re-throw if already a proper error
      if (error.code && error.status) {
        throw error;
      }

      // Wrap unexpected errors
      throw createError(
        `Erreur lors de la génération du PDF: ${error.message}`,
        "PDF_GENERATION_ERROR",
        500
      );
    }
  }

  /**
   * Update invoice status (cancelled/returned)
   *
   * 🔒 PHASE 7: STATUS GOVERNANCE - INTERNAL USE ONLY
   * =================================================
   * ⚠️ WARNING: This method is for INTERNAL SYNCHRONIZATION ONLY.
   *
   * ❌ DO NOT call this method directly from API routes or UI actions.
   * ❌ DO NOT use this to cancel/return invoices independently.
   *
   * ✅ Invoice status changes MUST be triggered by:
   *    - SaleService.cancelSale() / SaleService.returnSale()
   *    - OrderService.cancelOrder() / OrderService.returnOrder()
   *
   * ARCHITECTURAL RULE:
   * Invoice is a LEGAL MIRROR of the Sale/Order business event.
   * It MUST NOT:
   *   - Trigger stock movements
   *   - Modify Sale/Order state
   *   - Cause any business side effects
   *
   * Invoice status MUST always reflect the underlying Sale/Order status.
   * Direct manipulation of Invoice status without updating Sale/Order
   * creates illegal state inconsistency.
   *
   * @deprecated For external use. Use SaleService.cancelSale() or OrderService.cancelOrder() instead.
   * @internal Called by SaleService/OrderService during atomic transactions
   * @param {string} invoiceId - Invoice ID
   * @param {string} status - New status ("cancelled" or "returned")
   * @param {string} managerId - Manager ID (who performs the action)
   * @param {string} reason - Cancellation/return reason
   * @returns {Promise<Object>} Updated invoice
   * @throws {Error} If invoice not found, invalid status transition, or validation fails
   */
  static async updateInvoiceStatus(invoiceId, status, managerId, reason) {
    // Log warning for direct calls (helps identify misuse in production)
    console.warn(
      "[InvoiceService.updateInvoiceStatus] WARNING: This method should only be called internally by SaleService/OrderService. " +
        "Direct calls may cause state inconsistency. Invoice ID:",
      invoiceId
    );

    // Validate inputs
    if (!invoiceId) {
      throw createError(
        "L'ID de la facture est requis",
        "VALIDATION_ERROR",
        400
      );
    }

    if (!status || (status !== "cancelled" && status !== "returned")) {
      throw createError(
        "Status must be 'cancelled' or 'returned'",
        "VALIDATION_ERROR",
        400
      );
    }

    if (!managerId) {
      throw createError(
        "L'ID du gestionnaire est requis",
        "VALIDATION_ERROR",
        400
      );
    }

    if (!reason || !reason.trim()) {
      throw createError(
        status === "cancelled"
          ? "Le motif d'annulation est requis"
          : "Le motif de retour est requis",
        "VALIDATION_ERROR",
        400
      );
    }

    // Find invoice
    const invoice = await Invoice.findById(invoiceId);

    if (!invoice) {
      throw createError("La facture est introuvable", "INVOICE_NOT_FOUND", 404);
    }

    // Validate status transition
    // Only allow: active → cancelled, active → returned
    // Do not allow: cancelled → returned, returned → cancelled, or re-applying same status
    if (invoice.status === "cancelled") {
      throw createError(
        "Cette facture est déjà annulée",
        "INVOICE_ALREADY_CANCELLED",
        409
      );
    }

    if (invoice.status === "returned") {
      throw createError(
        "Cette facture est déjà retournée",
        "INVOICE_ALREADY_RETURNED",
        409
      );
    }

    if (invoice.status !== "active") {
      throw createError(
        `Impossible de modifier le statut d'une facture ${invoice.status}`,
        "INVALID_STATUS_TRANSITION",
        409
      );
    }

    // Update invoice status
    invoice.status = status;
    invoice.cancelledBy = managerId;
    invoice.cancelledAt = new Date();
    invoice.cancellationReason = reason.trim();

    // Save invoice
    await invoice.save();

    // Return updated invoice (populated)
    const updatedInvoice = await Invoice.findById(invoice._id)
      .populate("cashier", "name email")
      .populate("cancelledBy", "name email")
      .lean();

    return updatedInvoice;
  }

  /**
   * Get cashier invoices
   * Phase 5: Implemented for cashier invoice view
   * @param {string} cashierId - Cashier user ID (required, enforced)
   * @param {Object} options - Filter and pagination options
   * @param {string} options.q - Search query (customer name, phone, invoice number)
   * @param {string} options.invoiceNumber - Search by invoice number
   * @param {string} options.warrantyStatus - Filter by warranty status: "active" | "expired" | "none" | "all"
   * @param {boolean} options.hasWarranty - Filter by has warranty
   * @param {number} options.expiringSoon - Warranty expiring in N days (7 or 30)
   * @param {string} options.startDate - Start date (ISO format)
   * @param {string} options.endDate - End date (ISO format)
   * @param {string} options.status - Invoice status filter: "active" | "cancelled" | "returned" | "all"
   * @param {number} options.page - Page number (default: 1)
   * @param {number} options.limit - Items per page (default: 20, max: 100)
   * @param {string} options.sortBy - Sort field (default: 'createdAt')
   * @param {string} options.sortOrder - Sort order ('asc' or 'desc', default: 'desc')
   * @returns {Promise<Object>} Invoices array and pagination metadata
   * @throws {Error} If cashierId is missing
   */
  static async getCashierInvoices(cashierId, options = {}) {
    if (!cashierId) {
      throw createError("L'ID du caissier est requis", "VALIDATION_ERROR", 400);
    }

    const {
      q,
      invoiceNumber,
      warrantyStatus,
      hasWarranty,
      expiringSoon,
      startDate,
      endDate,
      status = "all",
      page = 1,
      limit = 20,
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

    // Build MongoDB query - STRICTLY filter by cashierId
    const query = { cashier: cashierObjectId };

    // Text search (customer name, phone, invoice number)
    if (q) {
      query.$or = [
        { "customer.name": { $regex: q, $options: "i" } },
        { "customer.phone": { $regex: q, $options: "i" } },
        { invoiceNumber: { $regex: q, $options: "i" } },
      ];
    }

    // Invoice number search (exact or partial)
    if (invoiceNumber) {
      query.invoiceNumber = { $regex: invoiceNumber, $options: "i" };
    }

    // Status filter
    if (status !== "all") {
      query.status = status;
    }

    // Date range filter
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) {
        query.createdAt.$gte = new Date(startDate);
      }
      if (endDate) {
        // Set end date to end of day
        const endDateTime = new Date(endDate);
        endDateTime.setHours(23, 59, 59, 999);
        query.createdAt.$lte = endDateTime;
      }
    }

    // Warranty filters (if needed for cashier view)
    // Note: Cashier view might not need all warranty filters, but keeping for consistency
    if (hasWarranty !== undefined) {
      if (hasWarranty === true) {
        query["items.warranty.hasWarranty"] = true;
      } else {
        query.$or = [
          { "items.warranty.hasWarranty": { $ne: true } },
          { "items.warranty": { $exists: false } },
        ];
      }
    }

    // Build sort object
    const sort = {};
    sort[sortBy] = sortOrder === "asc" ? 1 : -1;

    // Execute query with pagination
    const skip = (page - 1) * actualLimit;

    const [invoices, total] = await Promise.all([
      Invoice.find(query).sort(sort).skip(skip).limit(actualLimit).lean(),
      Invoice.countDocuments(query),
    ]);

    // Calculate warranty status for each invoice (required for frontend display)
    const invoicesWithWarrantyStatus = invoices.map((invoice) => {
      const warrantyStatus = InvoiceService.calculateWarrantyStatus(invoice, {
        expiringSoonDays: expiringSoon || 7,
      });

      return {
        ...invoice,
        warrantyStatus: warrantyStatus.status,
        hasWarranty: warrantyStatus.hasWarranty,
        hasActiveWarranty: warrantyStatus.hasActiveWarranty,
        warrantyExpiringSoon: warrantyStatus.warrantyExpiringSoon,
      };
    });

    // Calculate stats for this cashier (unfiltered by status for accurate card counts)
    const baseQuery = { cashier: cashierObjectId };
    const [totalAll, activeCount, cancelledCount] = await Promise.all([
      Invoice.countDocuments(baseQuery),
      Invoice.countDocuments({ ...baseQuery, status: "active" }),
      Invoice.countDocuments({ ...baseQuery, status: "cancelled" }),
    ]);

    return {
      invoices: invoicesWithWarrantyStatus,
      pagination: formatPagination(page, actualLimit, total),
      stats: {
        total: totalAll,
        active: activeCount,
        cancelled: cancelledCount,
      },
    };
  }

  /**
   * Get manager invoices (all invoices with filters)
   * Phase 6: Implemented for manager invoice management
   * @param {Object} options - Filter and pagination options
   * @param {string} options.q - Search query (customer name, phone, invoice number)
   * @param {string} options.invoiceNumber - Search by invoice number
   * @param {string} options.cashierId - Filter by cashier ID
   * @param {string} options.status - Invoice status filter: "active" | "cancelled" | "returned" | "paid" | "all"
   * @param {boolean} options.hasWarranty - Filter by has warranty
   * @param {number} options.expiringSoon - Warranty expiring in N days (7 or 30)
   * @param {string} options.startDate - Start date (ISO format)
   * @param {string} options.endDate - End date (ISO format)
   * @param {number} options.page - Page number (default: 1)
   * @param {number} options.limit - Items per page (default: 20, max: 100)
   * @param {string} options.sortBy - Sort field (default: 'createdAt')
   * @param {string} options.sortOrder - Sort order ('asc' or 'desc', default: 'desc')
   * @returns {Promise<Object>} Invoices array and pagination metadata
   */
  static async getManagerInvoices(options = {}) {
    const {
      q,
      invoiceNumber,
      cashierId,
      status = "all",
      hasWarranty,
      expiringSoon,
      startDate,
      endDate,
      page = 1,
      limit = 20,
      sortBy = "createdAt",
      sortOrder = "desc",
    } = options;

    // Cap limit at 100
    const actualLimit = Math.min(limit, 100);

    // Build MongoDB query
    const query = {};

    // Text search (customer name, phone, invoice number)
    if (q) {
      query.$or = [
        { "customer.name": { $regex: q, $options: "i" } },
        { "customer.phone": { $regex: q, $options: "i" } },
        { invoiceNumber: { $regex: q, $options: "i" } },
      ];
    }

    // Invoice number search
    if (invoiceNumber) {
      query.invoiceNumber = { $regex: invoiceNumber, $options: "i" };
    }

    // Cashier filter
    if (cashierId && mongoose.Types.ObjectId.isValid(cashierId)) {
      query.cashier = new mongoose.Types.ObjectId(cashierId);
    }

    // Status filter
    if (status !== "all") {
      query.status = status;
    }

    // Date range filter
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) {
        query.createdAt.$gte = new Date(startDate);
      }
      if (endDate) {
        const endDateTime = new Date(endDate);
        endDateTime.setHours(23, 59, 59, 999);
        query.createdAt.$lte = endDateTime;
      }
    }

    // Warranty filters
    if (hasWarranty !== undefined) {
      if (hasWarranty === true) {
        query["items.warranty.hasWarranty"] = true;
      } else {
        query.$or = [
          ...(query.$or || []),
          { "items.warranty.hasWarranty": { $ne: true } },
          { "items.warranty": { $exists: false } },
        ];
      }
    }

    // Expiring soon filter
    if (expiringSoon !== undefined && expiringSoon > 0) {
      const today = new Date();
      const expiryDate = new Date(today);
      expiryDate.setDate(today.getDate() + expiringSoon);

      query["items.warranty.expirationDate"] = {
        $gte: today,
        $lte: expiryDate,
      };
      query["items.warranty.hasWarranty"] = true;
    }

    // Build sort object
    const sort = {};
    sort[sortBy] = sortOrder === "asc" ? 1 : -1;

    // Execute query with pagination
    const skip = (page - 1) * actualLimit;

    const [invoices, total] = await Promise.all([
      Invoice.find(query)
        .populate("cashier", "name email")
        .sort(sort)
        .skip(skip)
        .limit(actualLimit)
        .lean(),
      Invoice.countDocuments(query),
    ]);

    return {
      invoices,
      pagination: formatPagination(page, actualLimit, total),
    };
  }

  /**
   * Calculate warranty status for an invoice
   * Phase 3: Implemented for warranty status calculation
   * @param {Object} invoice - Invoice object (Mongoose document or plain object)
   * @param {Object} options - Options for calculation
   * @param {number} options.expiringSoonDays - Days threshold for "expiring soon" (default: 7)
   * @returns {Object} Warranty status object with overall status and per-item status
   */
  static calculateWarrantyStatus(invoice, options = {}) {
    const { expiringSoonDays = 7 } = options;

    if (!invoice || !invoice.items || !Array.isArray(invoice.items)) {
      return {
        status: "none",
        hasWarranty: false,
        hasActiveWarranty: false,
        hasExpiredWarranty: false,
        warrantyExpiringSoon: false,
        items: [],
      };
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const itemStatuses = invoice.items.map((item, index) => {
      const warranty = item.warranty || {};
      const hasWarranty = warranty.hasWarranty === true;

      if (!hasWarranty) {
        return {
          itemIndex: index,
          hasWarranty: false,
          status: "none",
          isActive: false,
          isExpired: false,
          expiringSoon: false,
          expirationDate: null,
          daysRemaining: null,
          startDate: null,
          durationMonths: null,
        };
      }

      const expirationDate = warranty.expirationDate
        ? new Date(warranty.expirationDate)
        : null;
      const startDate = warranty.startDate
        ? new Date(warranty.startDate)
        : null;
      const durationMonths = warranty.durationMonths || null;

      if (!expirationDate) {
        return {
          itemIndex: index,
          hasWarranty: true,
          status: "none",
          isActive: false,
          isExpired: false,
          expiringSoon: false,
          expirationDate: null,
          daysRemaining: null,
          startDate,
          durationMonths,
        };
      }

      // Normalize expiration date to start of day for comparison
      const expDate = new Date(expirationDate);
      expDate.setHours(0, 0, 0, 0);

      // Calculate days remaining
      const daysRemaining = Math.ceil(
        (expDate - today) / (1000 * 60 * 60 * 24)
      );

      // Determine status
      const isExpired = expDate < today;
      const isActive = !isExpired;
      const expiringSoon =
        isActive && daysRemaining <= expiringSoonDays && daysRemaining >= 0;

      let status;
      if (isExpired) {
        status = "expired";
      } else if (isActive) {
        status = "active";
      } else {
        status = "none";
      }

      return {
        itemIndex: index,
        hasWarranty: true,
        status,
        isActive,
        isExpired,
        expiringSoon,
        expirationDate,
        daysRemaining,
        startDate,
        durationMonths,
      };
    });

    // Calculate overall status
    const hasWarranty = itemStatuses.some((item) => item.hasWarranty);
    const hasActiveWarranty = itemStatuses.some((item) => item.isActive);
    const hasExpiredWarranty = itemStatuses.some((item) => item.isExpired);
    const warrantyExpiringSoon = itemStatuses.some((item) => item.expiringSoon);

    let overallStatus;
    if (!hasWarranty) {
      overallStatus = "none";
    } else if (hasActiveWarranty) {
      overallStatus = "active";
    } else if (hasExpiredWarranty) {
      overallStatus = "expired";
    } else {
      overallStatus = "none";
    }

    return {
      status: overallStatus,
      hasWarranty,
      hasActiveWarranty,
      hasExpiredWarranty,
      warrantyExpiringSoon,
      items: itemStatuses,
    };
  }
}

export default InvoiceService;
