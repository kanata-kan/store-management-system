/**
 * Finance Service
 *
 * Handles all financial calculations for the Finance Dashboard.
 *
 * 🔒 SSOT LOCKDOWN - PHASE 6:
 * ===========================
 * This service reads EXCLUSIVELY from SalesTransactionItem (STI).
 * All legacy Sale-based methods have been REMOVED.
 * Feature flags have been ELIMINATED - STI is the ONLY source.
 *
 * ❌ FORBIDDEN:
 *   - Reading from Sale model for statistics
 *   - Reading from Order model for statistics
 *   - Any fallback or legacy code paths
 *
 * ✅ SINGLE SOURCE OF TRUTH:
 *   - SalesTransactionItem (STI) ONLY
 *   - Includes all Sale and Order transactions
 *   - Complete, accurate, and immutable financial data
 *
 * FINANCIAL FORMULAS (from STI):
 * - RevenueHT = Σ(lineTotalHT) where status = "active"
 * - RevenueTTC = Σ(lineTotalTTC) where status = "active"
 * - TVACollected = Σ(lineTvaAmount) where status = "active"
 * - CostHT = Σ(costHT) where status = "active"
 * - Profit = Σ(profit) where status = "active"
 * - ProfitMargin = (Profit / RevenueHT) * 100 (0 if RevenueHT = 0)
 */

import SalesTransactionItem from "../models/SalesTransactionItem.js";
import { startOfDay, endOfDay, format, differenceInDays } from "date-fns";

class FinanceService {
  /**
   * Get comprehensive financial overview for a date range
   *
   * 🔒 SSOT: Reads ONLY from SalesTransactionItem (STI)
   *
   * @param {Object} options - Date range options
   * @param {Date|string} [options.startDate] - Start date (default: beginning of current day)
   * @param {Date|string} [options.endDate] - End date (default: end of current day)
   * @returns {Promise<Object>} Financial overview with revenue, cost, profit, and margins
   */
  static async getFinancialOverview(options = {}) {
    const {
      startDate = startOfDay(new Date()),
      endDate = endOfDay(new Date()),
    } = options;

    // Normalize dates to Date objects
    const normalizedStartDate =
      startDate instanceof Date ? startDate : new Date(startDate);
    const normalizedEndDate =
      endDate instanceof Date ? endDate : new Date(endDate);

    // Ensure proper date boundaries (start of day, end of day)
    const queryStartDate = startOfDay(normalizedStartDate);
    const queryEndDate = endOfDay(normalizedEndDate);

    // Build MongoDB aggregation pipeline for STI
    // STI already has lineTotalHT, lineTotalTTC, lineTvaAmount, costHT, profit calculated
    const pipeline = [
      // STEP 1: Match active items within date range
      // ⚠️ CRITICAL: Only include active items for financial calculations
      {
        $match: {
          status: "active", // ⚠️ Only active items
          transactionDate: {
            // Use transactionDate instead of createdAt
            $gte: queryStartDate,
            $lte: queryEndDate,
          },
        },
      },
      // STEP 2: Aggregate all items to get totals
      // Use pre-calculated fields from STI
      {
        $group: {
          _id: null, // Single group (all items)
          // Sum pre-calculated fields
          revenueHT: {
            $sum: { $ifNull: ["$lineTotalHT", 0] },
          },
          revenueTTC: {
            $sum: { $ifNull: ["$lineTotalTTC", 0] },
          },
          tvaCollected: {
            $sum: { $ifNull: ["$lineTvaAmount", 0] },
          },
          costHT: {
            $sum: { $ifNull: ["$costHT", 0] },
          },
          profit: {
            $sum: { $ifNull: ["$profit", 0] },
          },
        },
      },
      // STEP 3: Calculate profit margin (handle division by zero)
      {
        $project: {
          _id: 0, // Exclude _id from output
          revenueHT: { $ifNull: ["$revenueHT", 0] },
          revenueTTC: { $ifNull: ["$revenueTTC", 0] },
          tvaCollected: { $ifNull: ["$tvaCollected", 0] },
          costHT: { $ifNull: ["$costHT", 0] },
          profit: { $ifNull: ["$profit", 0] },
          // ProfitMargin = (Profit / RevenueHT) * 100
          // ⚠️ Handle division by zero: if RevenueHT = 0, profitMargin = 0
          profitMargin: {
            $cond: {
              if: { $gt: [{ $ifNull: ["$revenueHT", 0] }, 0] }, // If RevenueHT > 0
              then: {
                $multiply: [
                  {
                    $divide: [
                      { $ifNull: ["$profit", 0] },
                      { $ifNull: ["$revenueHT", 0] },
                    ],
                  },
                  100, // Convert to percentage
                ],
              },
              else: 0, // If RevenueHT = 0, profitMargin = 0 (avoid division by zero)
            },
          },
        },
      },
    ];

    // Execute aggregation pipeline
    const result = await SalesTransactionItem.aggregate(pipeline);

    // Handle edge case: No items found
    if (!result || result.length === 0) {
      return {
        revenueHT: 0,
        revenueTTC: 0,
        tvaCollected: 0,
        costHT: 0,
        profit: 0,
        profitMargin: 0,
      };
    }

    // Extract first (and only) result
    const financialData = result[0];

    // Return clean object with all metrics
    // Round profitMargin to 2 decimal places for readability
    return {
      revenueHT: financialData.revenueHT || 0,
      revenueTTC: financialData.revenueTTC || 0,
      tvaCollected: financialData.tvaCollected || 0,
      costHT: financialData.costHT || 0,
      profit: financialData.profit || 0,
      profitMargin: Math.round((financialData.profitMargin || 0) * 100) / 100, // Round to 2 decimals
    };
  }

  /**
   * Get TVA monitoring statistics for a date range
   *
   * 🔒 SSOT: Reads ONLY from SalesTransactionItem (STI)
   *
   * @param {Object} options - Date range options
   * @param {Date|string} [options.startDate] - Start date (default: beginning of current day)
   * @param {Date|string} [options.endDate] - End date (default: end of current day)
   * @returns {Promise<Object>} TVA monitoring statistics
   */
  static async getTVAMonitoring(options = {}) {
    const {
      startDate = startOfDay(new Date()),
      endDate = endOfDay(new Date()),
    } = options;

    // Normalize dates to Date objects
    const normalizedStartDate =
      startDate instanceof Date ? startDate : new Date(startDate);
    const normalizedEndDate =
      endDate instanceof Date ? endDate : new Date(endDate);

    // Ensure proper date boundaries (start of day, end of day)
    const queryStartDate = startOfDay(normalizedStartDate);
    const queryEndDate = endOfDay(normalizedEndDate);

    // Build MongoDB aggregation pipeline for TVA monitoring (STI)
    const pipeline = [
      // STEP 1: Match active items within date range
      {
        $match: {
          status: "active", // ⚠️ Only active items
          transactionDate: {
            // Use transactionDate instead of createdAt
            $gte: queryStartDate,
            $lte: queryEndDate,
          },
        },
      },
      // STEP 2: Calculate TVA metrics per item
      {
        $project: {
          // Check if item has TVA (lineTvaAmount > 0)
          hasTVA: {
            $gt: [{ $ifNull: ["$lineTvaAmount", 0] }, 0],
          },
          // TVA rate (for breakdown)
          tvaRate: { $ifNull: ["$tvaRate", 0] },
          // TVA collected per item (use pre-calculated field)
          tvaCollected: { $ifNull: ["$lineTvaAmount", 0] },
        },
      },
      // STEP 3: Aggregate all items
      {
        $group: {
          _id: null, // Single group (all items)
          // Total TVA collected
          totalTvaCollected: {
            $sum: "$tvaCollected",
          },
          // Count items with TVA (hasTVA = true)
          salesWithTVA: {
            $sum: { $cond: ["$hasTVA", 1, 0] },
          },
          // Count items without TVA (hasTVA = false)
          salesWithoutTVA: {
            $sum: { $cond: ["$hasTVA", 0, 1] },
          },
          // Total items count
          totalSales: { $sum: 1 },
        },
      },
    ];

    // Execute first aggregation for totals
    const totalsResult = await SalesTransactionItem.aggregate(pipeline);

    // Build pipeline for TVA rate breakdown (STI)
    const breakdownPipeline = [
      // STEP 1: Match active items within date range
      {
        $match: {
          status: "active",
          transactionDate: {
            $gte: queryStartDate,
            $lte: queryEndDate,
          },
        },
      },
      // STEP 2: Group by TVA rate
      {
        $group: {
          _id: {
            $ifNull: ["$tvaRate", 0], // Group by TVA rate
          },
          // Count of items with this rate
          count: { $sum: 1 },
          // Total TVA collected for this rate (use pre-calculated field)
          tvaCollected: {
            $sum: { $ifNull: ["$lineTvaAmount", 0] },
          },
        },
      },
      // STEP 3: Sort by rate (ascending)
      {
        $sort: { _id: 1 },
      },
      // STEP 4: Format output
      {
        $project: {
          _id: 0,
          rate: {
            $multiply: ["$_id", 100], // Convert to percentage (0.2 -> 20)
          },
          count: 1,
          tvaCollected: 1,
        },
      },
    ];

    // Execute breakdown aggregation
    const breakdownResult =
      await SalesTransactionItem.aggregate(breakdownPipeline);

    // Handle edge case: No items found
    if (!totalsResult || totalsResult.length === 0) {
      return {
        totalTvaCollected: 0,
        salesWithTVA: 0,
        salesWithoutTVA: 0,
        totalSales: 0,
        breakdownByRate: [],
      };
    }

    const totals = totalsResult[0];

    // Format breakdown by rate
    const breakdownByRate = (breakdownResult || []).map((item) => ({
      rate: Math.round(item.rate * 100) / 100, // Round to 2 decimals
      count: item.count || 0,
      tvaCollected: item.tvaCollected || 0,
    }));

    return {
      totalTvaCollected: totals.totalTvaCollected || 0,
      salesWithTVA: totals.salesWithTVA || 0,
      salesWithoutTVA: totals.salesWithoutTVA || 0,
      totalSales: totals.totalSales || 0,
      breakdownByRate,
    };
  }

  /**
   * Get revenue and profit time series data for charts
   *
   * 🔒 SSOT: Reads ONLY from SalesTransactionItem (STI)
   *
   * @param {Object} options - Date range options
   * @param {Date|string} [options.startDate] - Start date
   * @param {Date|string} [options.endDate] - End date
   * @returns {Promise<Array>} Time series data with date, revenueHT, and profit
   */
  static async getRevenueProfitTimeSeries(options = {}) {
    const {
      startDate = startOfDay(new Date()),
      endDate = endOfDay(new Date()),
    } = options;

    const normalizedStartDate =
      startDate instanceof Date ? startDate : new Date(startDate);
    const normalizedEndDate =
      endDate instanceof Date ? endDate : new Date(endDate);

    const queryStartDate = startOfDay(normalizedStartDate);
    const queryEndDate = endOfDay(normalizedEndDate);

    // Determine grouping: day if range < 60 days, month otherwise
    const daysDiff = differenceInDays(queryEndDate, queryStartDate);
    const groupByMonth = daysDiff > 60;

    // Build date grouping expression (use transactionDate instead of createdAt)
    const dateGroupExpr = groupByMonth
      ? {
          year: { $year: "$transactionDate" },
          month: { $month: "$transactionDate" },
        }
      : {
          year: { $year: "$transactionDate" },
          month: { $month: "$transactionDate" },
          day: { $dayOfMonth: "$transactionDate" },
        };

    const pipeline = [
      {
        $match: {
          status: "active",
          transactionDate: {
            // Use transactionDate instead of createdAt
            $gte: queryStartDate,
            $lte: queryEndDate,
          },
        },
      },
      {
        $group: {
          _id: dateGroupExpr,
          // Use pre-calculated fields from STI
          revenueHT: {
            $sum: { $ifNull: ["$lineTotalHT", 0] },
          },
          profit: {
            $sum: { $ifNull: ["$profit", 0] },
          },
        },
      },
      {
        $project: {
          _id: 0,
          date: "$_id",
          revenueHT: 1,
          profit: 1,
        },
      },
      {
        $sort: { "date.year": 1, "date.month": 1, "date.day": 1 },
      },
    ];

    const result = await SalesTransactionItem.aggregate(pipeline);

    // Format dates for display (same logic as legacy)
    return result.map((item) => {
      const date = item.date;
      const dateObj = new Date(date.year, date.month - 1, date.day || 1);
      const dateLabel = groupByMonth
        ? format(dateObj, "MMM yyyy")
        : format(dateObj, "dd MMM yyyy");

      return {
        date: dateLabel,
        dateObj: dateObj,
        revenueHT: item.revenueHT || 0,
        profit: item.profit || 0,
      };
    });
  }

  /**
   * Get TVA collected time series data for charts
   *
   * 🔒 SSOT: Reads ONLY from SalesTransactionItem (STI)
   *
   * @param {Object} options - Date range options
   * @param {Date|string} [options.startDate] - Start date
   * @param {Date|string} [options.endDate] - End date
   * @returns {Promise<Array>} Time series data with date and tvaCollected
   */
  static async getTVATimeSeries(options = {}) {
    const {
      startDate = startOfDay(new Date()),
      endDate = endOfDay(new Date()),
    } = options;

    const normalizedStartDate =
      startDate instanceof Date ? startDate : new Date(startDate);
    const normalizedEndDate =
      endDate instanceof Date ? endDate : new Date(endDate);

    const queryStartDate = startOfDay(normalizedStartDate);
    const queryEndDate = endOfDay(normalizedEndDate);

    const daysDiff = differenceInDays(queryEndDate, queryStartDate);
    const groupByMonth = daysDiff > 60;

    const dateGroupExpr = groupByMonth
      ? {
          year: { $year: "$transactionDate" },
          month: { $month: "$transactionDate" },
        }
      : {
          year: { $year: "$transactionDate" },
          month: { $month: "$transactionDate" },
          day: { $dayOfMonth: "$transactionDate" },
        };

    const pipeline = [
      {
        $match: {
          status: "active",
          transactionDate: {
            $gte: queryStartDate,
            $lte: queryEndDate,
          },
        },
      },
      {
        $group: {
          _id: dateGroupExpr,
          // Use pre-calculated field
          tvaCollected: {
            $sum: { $ifNull: ["$lineTvaAmount", 0] },
          },
        },
      },
      {
        $project: {
          _id: 0,
          date: "$_id",
          tvaCollected: 1,
        },
      },
      {
        $sort: { "date.year": 1, "date.month": 1, "date.day": 1 },
      },
    ];

    const result = await SalesTransactionItem.aggregate(pipeline);

    return result.map((item) => {
      const date = item.date;
      const dateObj = new Date(date.year, date.month - 1, date.day || 1);
      const dateLabel = groupByMonth
        ? format(dateObj, "MMM yyyy")
        : format(dateObj, "dd MMM yyyy");

      return {
        date: dateLabel,
        dateObj: dateObj,
        tvaCollected: item.tvaCollected || 0,
      };
    });
  }

  /**
   * Get sales volume time series data for charts
   *
   * 🔒 SSOT: Reads ONLY from SalesTransactionItem (STI)
   *
   * @param {Object} options - Date range options
   * @param {Date|string} [options.startDate] - Start date
   * @param {Date|string} [options.endDate] - End date
   * @returns {Promise<Array>} Time series data with date, salesCount, and quantity
   */
  static async getSalesVolumeTimeSeries(options = {}) {
    const {
      startDate = startOfDay(new Date()),
      endDate = endOfDay(new Date()),
    } = options;

    const normalizedStartDate =
      startDate instanceof Date ? startDate : new Date(startDate);
    const normalizedEndDate =
      endDate instanceof Date ? endDate : new Date(endDate);

    const queryStartDate = startOfDay(normalizedStartDate);
    const queryEndDate = endOfDay(normalizedEndDate);

    const daysDiff = differenceInDays(queryEndDate, queryStartDate);
    const groupByMonth = daysDiff > 60;

    const dateGroupExpr = groupByMonth
      ? {
          year: { $year: "$transactionDate" },
          month: { $month: "$transactionDate" },
        }
      : {
          year: { $year: "$transactionDate" },
          month: { $month: "$transactionDate" },
          day: { $dayOfMonth: "$transactionDate" },
        };

    const pipeline = [
      {
        $match: {
          status: "active",
          transactionDate: {
            $gte: queryStartDate,
            $lte: queryEndDate,
          },
        },
      },
      {
        $group: {
          _id: dateGroupExpr,
          salesCount: { $sum: 1 }, // Count of STI items (each item = one product sale)
          quantity: { $sum: "$quantity" }, // Sum of quantities
        },
      },
      {
        $project: {
          _id: 0,
          date: "$_id",
          salesCount: 1,
          quantity: 1,
        },
      },
      {
        $sort: { "date.year": 1, "date.month": 1, "date.day": 1 },
      },
    ];

    const result = await SalesTransactionItem.aggregate(pipeline);

    return result.map((item) => {
      const date = item.date;
      const dateObj = new Date(date.year, date.month - 1, date.day || 1);
      const dateLabel = groupByMonth
        ? format(dateObj, "MMM yyyy")
        : format(dateObj, "dd MMM yyyy");

      return {
        date: dateLabel,
        dateObj: dateObj,
        salesCount: item.salesCount || 0,
        quantity: item.quantity || 0,
      };
    });
  }

  /**
   * Get revenue by category for pie/donut chart
   *
   * 🔒 SSOT: Reads ONLY from SalesTransactionItem (STI)
   *
   * @param {Object} options - Date range options
   * @param {Date|string} [options.startDate] - Start date
   * @param {Date|string} [options.endDate] - End date
   * @returns {Promise<Array>} Revenue data grouped by category
   */
  static async getRevenueByCategory(options = {}) {
    const {
      startDate = startOfDay(new Date()),
      endDate = endOfDay(new Date()),
    } = options;

    const normalizedStartDate =
      startDate instanceof Date ? startDate : new Date(startDate);
    const normalizedEndDate =
      endDate instanceof Date ? endDate : new Date(endDate);

    const queryStartDate = startOfDay(normalizedStartDate);
    const queryEndDate = endOfDay(normalizedEndDate);

    const pipeline = [
      {
        $match: {
          status: "active",
          transactionDate: {
            $gte: queryStartDate,
            $lte: queryEndDate,
          },
          "productSnapshot.categoryId": { $exists: true, $ne: null },
        },
      },
      {
        $group: {
          _id: "$productSnapshot.categoryId",
          // Use pre-calculated field
          revenueHT: {
            $sum: { $ifNull: ["$lineTotalHT", 0] },
          },
          categoryName: { $first: "$productSnapshot.category" },
        },
      },
      {
        $project: {
          _id: 0,
          categoryId: "$_id",
          categoryName: {
            $ifNull: ["$categoryName", "Catégorie inconnue"],
          },
          revenueHT: 1,
        },
      },
      {
        $sort: { revenueHT: -1 },
      },
    ];

    const result = await SalesTransactionItem.aggregate(pipeline);

    return result.map((item) => ({
      categoryId: item.categoryId,
      categoryName: item.categoryName || "Catégorie inconnue",
      revenueHT: item.revenueHT || 0,
    }));
  }
}

export default FinanceService;
