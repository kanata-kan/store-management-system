/**
 * GuaranteeService
 *
 * Handles all business logic related to warranty/guarantee documents.
 * Guarantee is a SEPARATE document from Invoice, linked via saleId.
 *
 * ARCHITECTURAL DECISIONS:
 * - Guarantee numbering is INDEPENDENT (GAR-YYYY-XXXX)
 * - Created automatically with invoice IF warranty items exist
 * - Contains NO financial data (prices, TVA, totals)
 * - Contains ONLY warranty-related information
 */

import Guarantee from "../models/Guarantee.js";
import "../models/Invoice.js"; // Ensure Invoice model is registered for .populate('invoice')
import { createError } from "../utils/errorFactory.js";
import { formatPagination, calculateSkip } from "../utils/pagination.js";
import { renderGuaranteeHTML } from "../utils/guaranteeHelpers.js";
import PdfServiceClient from "../utils/pdfServiceClient.js";
import {
  shouldUseNewDocumentRenderer,
  isDocumentRendererShadowMode,
} from "../utils/featureFlags.js";
import {
  renderGuarantee as renderGuaranteeV3,
  PDF_OPTIONS as V3_PDF_OPTIONS,
} from "../document-renderer/index.js";

/**
 * Extract warranty items from invoice items
 * @param {Array} invoiceItems - Invoice items array
 * @returns {Array} Items with warranty only
 */
function extractWarrantyItems(invoiceItems) {
  if (!invoiceItems || !Array.isArray(invoiceItems)) {
    return [];
  }

  return invoiceItems
    .filter((item) => item.warranty?.hasWarranty === true)
    .map((item) => ({
      productSnapshot: {
        reference: item.productSnapshot?.reference || null,
        designation: item.productSnapshot?.designation || null,
        name: item.productSnapshot?.name || "N/A",
        brand: item.productSnapshot?.brand || "",
        category: item.productSnapshot?.category || "",
        subCategory: item.productSnapshot?.subCategory || "",
        model: item.productSnapshot?.model || null,
        color: item.productSnapshot?.color || null,
        capacity: item.productSnapshot?.capacity || null,
      },
      quantity: item.quantity,
      warranty: {
        durationMonths: item.warranty.durationMonths,
        startDate: item.warranty.startDate,
        expirationDate: item.warranty.expirationDate,
        serialNumber: item.warranty.serialNumber || null,
      },
    }));
}

class GuaranteeService {
  /**
   * Create guarantee document from invoice
   * Called automatically when invoice is created with warranty items
   * @param {Object} invoice - Invoice document (with warranty items)
   * @param {Object} options - Additional options
   * @param {mongoose.ClientSession} [options.session] - MongoDB session for transaction
   * @returns {Promise<Object|null>} Created guarantee or null if no warranty items
   */
  static async createGuaranteeFromInvoice(invoice, options = {}) {
    const { session } = options;

    if (!invoice) {
      throw createError(
        "Invoice is required to create guarantee",
        "VALIDATION_ERROR",
        400
      );
    }

    const warrantyItems = extractWarrantyItems(invoice.items);

    if (warrantyItems.length === 0) {
      return null;
    }

    const guaranteeNumber = await Guarantee.generateGuaranteeNumber();

    const guarantee = new Guarantee({
      guaranteeNumber,
      sale: invoice.sale || null,
      order: invoice.order || null,
      invoice: invoice._id,
      customer: invoice.customer
        ? {
            type: invoice.customer.type || "PERSON",
            name: invoice.customer.name || null,
            phone: invoice.customer.phone || null,
            email: invoice.customer.email || null,
            companyName: invoice.customer.companyName || null,
            legalIdentifier: invoice.customer.legalIdentifier || null,
            companyAddress: invoice.customer.companyAddress || null,
            contactPerson: invoice.customer.contactPerson || null,
          }
        : null,
      items: warrantyItems,
      cashier: invoice.cashier,
      status: "active",
    });

    if (session) {
      await guarantee.save({ session });
    } else {
      await guarantee.save();
    }

    const createdGuarantee = await Guarantee.findById(guarantee._id).lean();

    return createdGuarantee;
  }

  /**
   * Get guarantee by ID
   * @param {string} guaranteeId - Guarantee ID
   * @returns {Promise<Object>} Guarantee document
   */
  static async getGuaranteeById(guaranteeId) {
    if (!guaranteeId) {
      throw createError("Guarantee ID is required", "VALIDATION_ERROR", 400);
    }

    const guarantee = await Guarantee.findById(guaranteeId)
      .populate("cashier", "name")
      .populate("invoice", "invoiceNumber")
      .lean();

    if (!guarantee) {
      throw createError("Guarantee not found", "NOT_FOUND", 404);
    }

    return guarantee;
  }

  /**
   * Get guarantee by guarantee number
   * @param {string} guaranteeNumber - Guarantee number (GAR-YYYY-XXXX)
   * @returns {Promise<Object>} Guarantee document
   */
  static async getGuaranteeByNumber(guaranteeNumber) {
    if (!guaranteeNumber) {
      throw createError(
        "Guarantee number is required",
        "VALIDATION_ERROR",
        400
      );
    }

    const guarantee = await Guarantee.findOne({ guaranteeNumber })
      .populate("cashier", "name")
      .populate("invoice", "invoiceNumber")
      .lean();

    if (!guarantee) {
      throw createError("Guarantee not found", "NOT_FOUND", 404);
    }

    return guarantee;
  }

  /**
   * Get guarantees by invoice ID
   * @param {string} invoiceId - Invoice ID
   * @returns {Promise<Array>} Array of guarantee documents
   */
  static async getGuaranteesByInvoice(invoiceId) {
    if (!invoiceId) {
      throw createError("Invoice ID is required", "VALIDATION_ERROR", 400);
    }

    const guarantees = await Guarantee.find({ invoice: invoiceId })
      .populate("cashier", "name")
      .sort({ createdAt: -1 })
      .lean();

    return guarantees;
  }

  /**
   * Get guarantees by sale ID
   * @param {string} saleId - Sale ID
   * @returns {Promise<Array>} Array of guarantee documents
   */
  static async getGuaranteesBySale(saleId) {
    if (!saleId) {
      throw createError("Sale ID is required", "VALIDATION_ERROR", 400);
    }

    const guarantees = await Guarantee.find({ sale: saleId })
      .populate("cashier", "name")
      .populate("invoice", "invoiceNumber")
      .sort({ createdAt: -1 })
      .lean();

    return guarantees;
  }

  /**
   * Get guarantees with filters, sorting, and pagination
   * @param {Object} filters - Filter options
   * @returns {Promise<Object>} Guarantees array and pagination metadata
   */
  static async getGuarantees(filters = {}) {
    const {
      q,
      searchType = "all",
      guaranteeNumber,
      warrantyStatus,
      startDate,
      endDate,
      expiringSoon,
      status = "all",
      cashierId,
      customerType,
      serialNumber,
      page = 1,
      limit = 20,
      sortBy = "createdAt",
      sortOrder = "desc",
    } = filters;

    const query = {};

    if (q) {
      // Search based on searchType
      switch (searchType) {
        case "phone":
          query["customer.phone"] = { $regex: q, $options: "i" };
          break;
        case "name":
          query["customer.name"] = { $regex: q, $options: "i" };
          break;
        case "guarantee":
          query.guaranteeNumber = { $regex: q, $options: "i" };
          break;
        case "product":
          query.$or = [
            { "items.productSnapshot.reference": { $regex: q, $options: "i" } },
            {
              "items.productSnapshot.designation": { $regex: q, $options: "i" },
            },
          ];
          break;
        default:
          // Search in all fields
          query.$or = [
            { "customer.name": { $regex: q, $options: "i" } },
            { "customer.phone": { $regex: q, $options: "i" } },
            { "customer.companyName": { $regex: q, $options: "i" } },
            { guaranteeNumber: { $regex: q, $options: "i" } },
            { "items.warranty.serialNumber": { $regex: q, $options: "i" } },
          ];
      }
    }

    if (guaranteeNumber) {
      query.guaranteeNumber = { $regex: guaranteeNumber, $options: "i" };
    }

    if (serialNumber) {
      query["items.warranty.serialNumber"] = {
        $regex: serialNumber,
        $options: "i",
      };
    }

    if (status && status !== "all") {
      query.status = status;
    }

    if (cashierId) {
      query.cashier = cashierId;
    }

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

    if (customerType && customerType !== "all") {
      query["customer.type"] = customerType;
    }

    const skip = calculateSkip(page, limit);
    const sortOptions = { [sortBy]: sortOrder === "asc" ? 1 : -1 };

    let guarantees = await Guarantee.find(query)
      .populate("cashier", "name")
      .populate("invoice", "invoiceNumber")
      .sort(sortOptions)
      .skip(skip)
      .limit(limit)
      .lean();

    if (warrantyStatus && warrantyStatus !== "all") {
      const now = new Date();
      const nowDateOnly = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate()
      );

      guarantees = guarantees.filter((guarantee) => {
        const hasActive = guarantee.items.some((item) => {
          if (!item.warranty?.expirationDate) return false;
          const expDate = new Date(item.warranty.expirationDate);
          return expDate >= nowDateOnly;
        });

        const hasExpired = guarantee.items.some((item) => {
          if (!item.warranty?.expirationDate) return false;
          const expDate = new Date(item.warranty.expirationDate);
          return expDate < nowDateOnly;
        });

        if (warrantyStatus === "active") return hasActive;
        if (warrantyStatus === "expired") return hasExpired && !hasActive;
        return true;
      });
    }

    if (expiringSoon) {
      const days = parseInt(expiringSoon, 10) || 7;
      const now = new Date();
      const threshold = new Date();
      threshold.setDate(now.getDate() + days);

      guarantees = guarantees.filter((guarantee) => {
        return guarantee.items.some((item) => {
          if (!item.warranty?.expirationDate) return false;
          const expDate = new Date(item.warranty.expirationDate);
          return expDate >= now && expDate <= threshold;
        });
      });
    }

    const totalCount = await Guarantee.countDocuments(query);
    const pagination = formatPagination(page, limit, totalCount);

    return {
      guarantees,
      pagination,
    };
  }

  /**
   * Get cashier's guarantees with filters and pagination
   * @param {string} cashierId - Cashier user ID
   * @param {Object} options - Filter options
   * @returns {Promise<Object>} Guarantees array and pagination metadata
   */
  static async getCashierGuarantees(cashierId, options = {}) {
    if (!cashierId) {
      throw createError("Cashier ID is required", "VALIDATION_ERROR", 400);
    }

    const {
      q,
      searchType = "all",
      guaranteeNumber,
      status = "all",
      startDate,
      endDate,
      page = 1,
      limit = 15,
      sortBy = "createdAt",
      sortOrder = "desc",
    } = options;

    const query = { cashier: cashierId };

    if (q) {
      // Search based on searchType
      switch (searchType) {
        case "phone":
          query["customer.phone"] = { $regex: q, $options: "i" };
          break;
        case "name":
          query["customer.name"] = { $regex: q, $options: "i" };
          break;
        case "guarantee":
          query.guaranteeNumber = { $regex: q, $options: "i" };
          break;
        case "product":
          query.$or = [
            { "items.productSnapshot.reference": { $regex: q, $options: "i" } },
            {
              "items.productSnapshot.designation": { $regex: q, $options: "i" },
            },
          ];
          break;
        default:
          // Search in all fields
          query.$or = [
            { "customer.name": { $regex: q, $options: "i" } },
            { "customer.phone": { $regex: q, $options: "i" } },
            { guaranteeNumber: { $regex: q, $options: "i" } },
            { "items.productSnapshot.reference": { $regex: q, $options: "i" } },
            {
              "items.productSnapshot.designation": { $regex: q, $options: "i" },
            },
          ];
      }
    }

    if (guaranteeNumber) {
      query.guaranteeNumber = { $regex: guaranteeNumber, $options: "i" };
    }

    if (status && status !== "all") {
      query.status = status;
    }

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

    const skip = calculateSkip(page, limit);
    const sortOptions = { [sortBy]: sortOrder === "asc" ? 1 : -1 };

    const guarantees = await Guarantee.find(query)
      .populate("cashier", "name")
      .populate("invoice", "invoiceNumber")
      .sort(sortOptions)
      .skip(skip)
      .limit(limit)
      .lean();

    const totalCount = await Guarantee.countDocuments(query);
    const pagination = formatPagination(page, limit, totalCount);

    // Calculate stats for this cashier (unfiltered by status for accurate card counts)
    const baseQuery = { cashier: cashierId };
    const now = new Date();
    const thirtyDaysFromNow = new Date();
    thirtyDaysFromNow.setDate(now.getDate() + 30);

    const [totalAll, activeCount, expiringCount, expiredCount, cancelledCount] =
      await Promise.all([
        Guarantee.countDocuments(baseQuery),
        Guarantee.countDocuments({
          ...baseQuery,
          status: "active",
          "items.warranty.expirationDate": { $gt: now },
        }),
        Guarantee.countDocuments({
          ...baseQuery,
          status: "active",
          "items.warranty.expirationDate": {
            $gt: now,
            $lte: thirtyDaysFromNow,
          },
        }),
        Guarantee.countDocuments({
          ...baseQuery,
          $or: [
            { status: "expired" },
            {
              status: "active",
              "items.warranty.expirationDate": { $lte: now },
            },
          ],
        }),
        Guarantee.countDocuments({
          ...baseQuery,
          status: "cancelled",
        }),
      ]);

    return {
      guarantees,
      pagination,
      stats: {
        total: totalAll,
        active: activeCount,
        expiring: expiringCount,
        expired: expiredCount,
        cancelled: cancelledCount,
      },
    };
  }

  /**
   * Update guarantee status (e.g., mark as claimed)
   * @param {string} guaranteeId - Guarantee ID
   * @param {Object} updateData - Update data
   * @returns {Promise<Object>} Updated guarantee
   */
  static async updateGuaranteeStatus(guaranteeId, updateData) {
    const { status, claimNotes } = updateData;

    if (!guaranteeId) {
      throw createError("Guarantee ID is required", "VALIDATION_ERROR", 400);
    }

    const validStatuses = ["active", "claimed", "expired", "cancelled"];
    if (status && !validStatuses.includes(status)) {
      throw createError(
        `Invalid status. Must be one of: ${validStatuses.join(", ")}`,
        "VALIDATION_ERROR",
        400
      );
    }

    const updateFields = {};
    if (status) {
      updateFields.status = status;
      if (status === "claimed") {
        updateFields.claimedAt = new Date();
      }
    }
    if (claimNotes !== undefined) {
      updateFields.claimNotes = claimNotes;
    }

    const guarantee = await Guarantee.findByIdAndUpdate(
      guaranteeId,
      { $set: updateFields },
      { new: true, runValidators: true }
    )
      .populate("cashier", "name")
      .populate("invoice", "invoiceNumber")
      .lean();

    if (!guarantee) {
      throw createError("Guarantee not found", "NOT_FOUND", 404);
    }

    return guarantee;
  }

  /**
   * Generate PDF for guarantee
   * @param {string} guaranteeId - Guarantee ID
   * @param {Object} storeSettings - Store settings for legal info
   * @returns {Promise<Buffer>} PDF buffer
   */
  static async generateGuaranteePdf(guaranteeId, storeSettings = null) {
    const guarantee = await this.getGuaranteeById(guaranteeId);

    const useV3 = shouldUseNewDocumentRenderer();
    const shadowMode = isDocumentRendererShadowMode();

    let html;
    let pdfOptions;

    if (useV3) {
      html = renderGuaranteeV3(guarantee, storeSettings);
      pdfOptions = V3_PDF_OPTIONS;
    } else {
      html = renderGuaranteeHTML(guarantee, storeSettings);
      pdfOptions = {
        format: "A4",
        printBackground: true,
        margin: { top: "10mm", right: "10mm", bottom: "10mm", left: "10mm" },
      };
    }

    if (shadowMode) {
      try {
        const _v3Html = renderGuaranteeV3(guarantee, storeSettings);
        if (process.env.NODE_ENV === "development") {
          console.warn(
            `[DocRenderer Shadow] v3 guarantee rendered for ${guarantee.guaranteeNumber}, ` +
              `v2 length=${html.length}, v3 length=${_v3Html.length}`
          );
        }
      } catch (shadowErr) {
        console.error(
          `[DocRenderer Shadow] v3 guarantee FAILED for ${guarantee.guaranteeNumber}: ${shadowErr.message}`
        );
      }
    }

    const pdfBuffer = await PdfServiceClient.generatePDF(html, pdfOptions);

    return pdfBuffer;
  }

  /**
   * Get guarantee HTML for printing
   * @param {string} guaranteeId - Guarantee ID
   * @param {Object} storeSettings - Store settings for legal info
   * @returns {Promise<string>} HTML string
   */
  static async getGuaranteeHtml(guaranteeId, storeSettings = null) {
    const guarantee = await this.getGuaranteeById(guaranteeId);

    const useV3 = shouldUseNewDocumentRenderer();

    if (useV3) {
      return renderGuaranteeV3(guarantee, storeSettings);
    }

    return renderGuaranteeHTML(guarantee, storeSettings);
  }

  /**
   * Check if invoice has associated guarantees
   * @param {string} invoiceId - Invoice ID
   * @returns {Promise<boolean>} True if guarantees exist
   */
  static async invoiceHasGuarantees(invoiceId) {
    const count = await Guarantee.countDocuments({ invoice: invoiceId });
    return count > 0;
  }

  /**
   * Get warranty statistics
   * Phase 7: Updated to include cancelled guarantees and consistent field names
   * @returns {Promise<Object>} Warranty statistics
   */
  static async getWarrantyStats() {
    const now = new Date();
    const sevenDaysFromNow = new Date();
    sevenDaysFromNow.setDate(now.getDate() + 7);
    const thirtyDaysFromNow = new Date();
    thirtyDaysFromNow.setDate(now.getDate() + 30);

    const [
      totalGuarantees,
      activeGuarantees,
      claimedGuarantees,
      expiredGuarantees,
      cancelledGuarantees,
    ] = await Promise.all([
      Guarantee.countDocuments({}),
      Guarantee.countDocuments({ status: "active" }),
      Guarantee.countDocuments({ status: "claimed" }),
      Guarantee.countDocuments({ status: "expired" }),
      Guarantee.countDocuments({ status: "cancelled" }),
    ]);

    const expiringIn7Days = await Guarantee.countDocuments({
      status: "active",
      "items.warranty.expirationDate": {
        $gte: now,
        $lte: sevenDaysFromNow,
      },
    });

    const expiringIn30Days = await Guarantee.countDocuments({
      status: "active",
      "items.warranty.expirationDate": {
        $gte: now,
        $lte: thirtyDaysFromNow,
      },
    });

    return {
      total: totalGuarantees,
      active: activeGuarantees,
      claimed: claimedGuarantees,
      expired: expiredGuarantees,
      cancelled: cancelledGuarantees,
      expiringSoon: expiringIn7Days,
      expiringIn7Days,
      expiringIn30Days,
    };
  }
}

export default GuaranteeService;
