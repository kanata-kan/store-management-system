/**
 * SupplierPurchaseService
 *
 * Handles all business logic related to supplier purchases.
 * This service manages expense tracking for purchases from suppliers.
 * Simple expense tracking system, not a full accounting system.
 */

import SupplierPurchase from "../models/SupplierPurchase.js";
import Supplier from "../models/Supplier.js";
import { createError } from "../utils/errorFactory.js";
import { formatPagination, calculateSkip } from "../utils/pagination.js";
import { validateSupplier, validateUser, validateManager } from "../utils/validators.js";
import { startOfDay, endOfDay } from "date-fns";

class SupplierPurchaseService {
  /**
   * Create a new supplier purchase
   * @param {Object} data - Purchase data
   * @param {string} data.supplier - Supplier ID
   * @param {number} data.totalAmount - Total purchase amount
   * @param {number} [data.productCount] - Number of products (optional)
   * @param {Date|string} [data.purchaseDate] - Purchase date (default: today)
   * @param {string} [data.notes] - Optional notes
   * @param {string} data.createdBy - Manager user ID
   * @returns {Promise<Object>} Created purchase
   * @throws {Error} If validation fails
   */
  static async createPurchase(data) {
    const { supplier, totalAmount, productCount, purchaseDate, notes, createdBy } = data;

    // Validate required fields
    if (!supplier || !totalAmount || !createdBy) {
      throw createError(
        "Les champs requis sont manquants: supplier, totalAmount, createdBy",
        "VALIDATION_ERROR"
      );
    }

    // Validate total amount
    if (totalAmount <= 0) {
      throw createError(
        "Le montant total doit être supérieur à 0",
        "INVALID_AMOUNT"
      );
    }

    // Validate product count if provided
    if (productCount !== undefined && productCount !== null) {
      if (productCount < 0 || !Number.isInteger(productCount)) {
        throw createError(
          "Le nombre de produits doit être un entier positif ou zéro",
          "INVALID_PRODUCT_COUNT"
        );
      }
    }

    // Validate supplier exists
    await validateSupplier(supplier);

    // Validate manager exists
    await validateManager(createdBy);

    // Normalize purchase date
    const normalizedPurchaseDate = purchaseDate
      ? new Date(purchaseDate)
      : new Date();

    // Create purchase
    const purchase = new SupplierPurchase({
      supplier,
      totalAmount,
      productCount: productCount !== undefined ? productCount : null,
      purchaseDate: normalizedPurchaseDate,
      notes: notes ? notes.trim() : null,
      createdBy,
      status: "active",
    });

    await purchase.save();

    // Populate supplier for response
    await purchase.populate("supplier", "name email phone");

    return purchase;
  }

  /**
   * Get purchases with filtering, pagination, and sorting
   * @param {Object} [filters] - Filter options
   * @param {string} [filters.supplier] - Filter by supplier ID
   * @param {Date|string} [filters.startDate] - Start date filter
   * @param {Date|string} [filters.endDate] - End date filter
   * @param {number} [filters.minAmount] - Minimum amount filter
   * @param {number} [filters.maxAmount] - Maximum amount filter
   * @param {string} [filters.status] - Status filter: "active" | "cancelled" | "archived" | "all"
   * @param {string} [filters.search] - Search in notes
   * @param {number} [filters.page=1] - Page number
   * @param {number} [filters.limit=20] - Items per page
   * @param {string} [filters.sortBy="purchaseDate"] - Sort field
   * @param {string} [filters.sortOrder="desc"] - Sort order
   * @returns {Promise<Object>} { data: Array, pagination: Object }
   */
  static async getPurchases(filters = {}) {
    const {
      supplier,
      startDate,
      endDate,
      minAmount,
      maxAmount,
      status = "all",
      search,
      page = 1,
      limit = 20,
      sortBy = "purchaseDate",
      sortOrder = "desc",
    } = filters;

    // Build query
    const query = {};

    // Supplier filter
    if (supplier) {
      query.supplier = supplier;
    }

    // Date range filter
    if (startDate || endDate) {
      query.purchaseDate = {};
      if (startDate) {
        query.purchaseDate.$gte = startOfDay(new Date(startDate));
      }
      if (endDate) {
        query.purchaseDate.$lte = endOfDay(new Date(endDate));
      }
    }

    // Amount range filter
    if (minAmount !== undefined || maxAmount !== undefined) {
      query.totalAmount = {};
      if (minAmount !== undefined) {
        query.totalAmount.$gte = minAmount;
      }
      if (maxAmount !== undefined) {
        query.totalAmount.$lte = maxAmount;
      }
    }

    // Status filter
    if (status && status !== "all") {
      query.status = status;
    }

    // Search in notes
    if (search && typeof search === "string" && search.trim().length > 0) {
      query.$or = [
        { notes: { $regex: search.trim(), $options: "i" } },
      ];
    }

    // Build sort object
    const sortObj = {};
    const validSortFields = ["purchaseDate", "totalAmount", "createdAt"];
    const validSortOrder = ["asc", "desc"];

    const sortField = validSortFields.includes(sortBy) ? sortBy : "purchaseDate";
    const sortDirection = validSortOrder.includes(sortOrder) ? sortOrder : "desc";
    sortObj[sortField] = sortDirection === "asc" ? 1 : -1;

    // Calculate pagination
    const skip = calculateSkip(page, limit);

    // Get total count
    const total = await SupplierPurchase.countDocuments(query);

    // Fetch purchases with pagination and sorting
    const purchases = await SupplierPurchase.find(query)
      .populate("supplier", "name email phone")
      .populate("createdBy", "name email")
      .sort(sortObj)
      .skip(skip)
      .limit(limit)
      .lean();

    // Format response
    const formattedPurchases = purchases.map((purchase) => ({
      ...purchase,
      id: purchase._id.toString(),
      supplierId: purchase.supplier?._id?.toString(),
      supplierName: purchase.supplier?.name,
      createdByName: purchase.createdBy?.name,
    }));

    return {
      data: formattedPurchases,
      pagination: formatPagination(page, limit, total),
    };
  }

  /**
   * Get purchase by ID
   * @param {string} id - Purchase ID
   * @returns {Promise<Object>} Purchase
   * @throws {Error} If purchase not found
   */
  static async getPurchaseById(id) {
    const purchase = await SupplierPurchase.findById(id)
      .populate("supplier")
      .populate("createdBy", "name email")
      .populate("cancelledBy", "name email")
      .lean();

    if (!purchase) {
      throw createError(
        "L'achat est introuvable",
        "PURCHASE_NOT_FOUND",
        404
      );
    }

    return {
      ...purchase,
      id: purchase._id.toString(),
      supplierId: purchase.supplier?._id?.toString(),
      supplierName: purchase.supplier?.name,
      createdByName: purchase.createdBy?.name,
      cancelledByName: purchase.cancelledBy?.name,
    };
  }

  /**
   * Update a purchase
   * @param {string} id - Purchase ID
   * @param {Object} data - Update data
   * @param {string} [data.supplier] - New supplier ID
   * @param {number} [data.totalAmount] - New total amount
   * @param {number} [data.productCount] - New product count
   * @param {Date|string} [data.purchaseDate] - New purchase date
   * @param {string} [data.notes] - New notes
   * @returns {Promise<Object>} Updated purchase
   * @throws {Error} If purchase not found or validation fails
   */
  static async updatePurchase(id, data) {
    const purchase = await SupplierPurchase.findById(id);

    if (!purchase) {
      throw createError(
        "L'achat est introuvable",
        "PURCHASE_NOT_FOUND",
        404
      );
    }

    // Cannot update cancelled purchases
    if (purchase.status === "cancelled") {
      throw createError(
        "Impossible de modifier un achat annulé",
        "CANNOT_UPDATE_CANCELLED",
        400
      );
    }

    // Update fields
    if (data.supplier !== undefined) {
      await validateSupplier(data.supplier);
      purchase.supplier = data.supplier;
    }

    if (data.totalAmount !== undefined) {
      if (data.totalAmount <= 0) {
        throw createError(
          "Le montant total doit être supérieur à 0",
          "INVALID_AMOUNT"
        );
      }
      purchase.totalAmount = data.totalAmount;
    }

    if (data.productCount !== undefined) {
      if (data.productCount !== null) {
        if (data.productCount < 0 || !Number.isInteger(data.productCount)) {
          throw createError(
            "Le nombre de produits doit être un entier positif ou zéro",
            "INVALID_PRODUCT_COUNT"
          );
        }
      }
      purchase.productCount = data.productCount;
    }

    if (data.purchaseDate !== undefined) {
      purchase.purchaseDate = new Date(data.purchaseDate);
    }

    if (data.notes !== undefined) {
      purchase.notes = data.notes ? data.notes.trim() : null;
    }

    await purchase.save();

    // Populate supplier for response
    await purchase.populate("supplier", "name email phone");
    await purchase.populate("createdBy", "name email");

    return purchase;
  }

  /**
   * Cancel a purchase (soft delete)
   * @param {string} id - Purchase ID
   * @param {string} managerId - Manager user ID
   * @param {string} [reason] - Cancellation reason
   * @returns {Promise<Object>} Cancelled purchase
   * @throws {Error} If purchase not found or already cancelled
   */
  static async cancelPurchase(id, managerId, reason = null) {
    const purchase = await SupplierPurchase.findById(id);

    if (!purchase) {
      throw createError(
        "L'achat est introuvable",
        "PURCHASE_NOT_FOUND",
        404
      );
    }

    if (purchase.status === "cancelled") {
      throw createError(
        "L'achat est déjà annulé",
        "ALREADY_CANCELLED",
        400
      );
    }

    // Validate manager
    await validateManager(managerId);

    // Update status
    purchase.status = "cancelled";
    purchase.cancelledBy = managerId;
    purchase.cancelledAt = new Date();
    purchase.cancellationReason = reason ? reason.trim() : null;

    await purchase.save();

    // Populate for response
    await purchase.populate("supplier", "name email phone");
    await purchase.populate("createdBy", "name email");
    await purchase.populate("cancelledBy", "name email");

    return purchase;
  }

  /**
   * Get purchase summary (totals and statistics)
   * @param {Object} [filters] - Filter options (same as getPurchases)
   * @returns {Promise<Object>} Summary with totals, averages, and counts
   */
  static async getSummary(filters = {}) {
    const {
      supplier,
      startDate,
      endDate,
      minAmount,
      maxAmount,
      status = "all",
    } = filters;

    // Build query (same as getPurchases)
    const query = {};

    if (supplier) {
      query.supplier = supplier;
    }

    if (startDate || endDate) {
      query.purchaseDate = {};
      if (startDate) {
        query.purchaseDate.$gte = startOfDay(new Date(startDate));
      }
      if (endDate) {
        query.purchaseDate.$lte = endOfDay(new Date(endDate));
      }
    }

    if (minAmount !== undefined || maxAmount !== undefined) {
      query.totalAmount = {};
      if (minAmount !== undefined) {
        query.totalAmount.$gte = minAmount;
      }
      if (maxAmount !== undefined) {
        query.totalAmount.$lte = maxAmount;
      }
    }

    if (status && status !== "all") {
      query.status = status;
    }

    // Use MongoDB aggregation for efficient calculations
    const pipeline = [
      { $match: query },
      {
        $group: {
          _id: null,
          totalAmount: { $sum: "$totalAmount" },
          totalPurchases: { $sum: 1 },
          averageAmount: { $avg: "$totalAmount" },
          minAmount: { $min: "$totalAmount" },
          maxAmount: { $max: "$totalAmount" },
        },
      },
    ];

    const result = await SupplierPurchase.aggregate(pipeline);

    if (result.length === 0) {
      return {
        totalAmount: 0,
        totalPurchases: 0,
        averageAmount: 0,
        minAmount: 0,
        maxAmount: 0,
      };
    }

    const summary = result[0];

    return {
      totalAmount: summary.totalAmount || 0,
      totalPurchases: summary.totalPurchases || 0,
      averageAmount: summary.averageAmount ? Math.round(summary.averageAmount * 100) / 100 : 0,
      minAmount: summary.minAmount || 0,
      maxAmount: summary.maxAmount || 0,
    };
  }

  /**
   * Get purchases by supplier (for supplier summary)
   * @param {string} supplierId - Supplier ID
   * @param {Object} [filters] - Additional filters
   * @returns {Promise<Object>} Supplier purchase summary
   */
  static async getPurchasesBySupplier(supplierId, filters = {}) {
    const purchases = await this.getPurchases({
      ...filters,
      supplier: supplierId,
    });

    const summary = await this.getSummary({
      ...filters,
      supplier: supplierId,
    });

    return {
      purchases: purchases.data,
      summary,
      pagination: purchases.pagination,
    };
  }
}

export default SupplierPurchaseService;

