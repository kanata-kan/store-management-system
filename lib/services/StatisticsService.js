/**
 * Statistics Service - TVA-Aware Version
 *
 * Provides advanced analytics and statistics for the dashboard.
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
 *   - SalesTransactionItem (STI) for sales statistics
 *   - InventoryLog for FIFO stock and cost
 *   - Product for non-financial product data
 *
 * Financial formulas (from STI):
 *   - RevenueHT = Σ(lineTotalHT) where status = "active"
 *   - RevenueTTC = Σ(lineTotalTTC) where status = "active"
 *   - TVACollected = Σ(lineTvaAmount) where status = "active"
 *   - CostHT = Σ(costHT) where status = "active"
 *   - Profit = Σ(profit) where status = "active"
 */

import SalesTransactionItem from "../models/SalesTransactionItem.js";
import Product from "../models/Product.js";
import InventoryLog from "../models/InventoryLog.js";
import Invoice from "../models/Invoice.js";
import { createError } from "../utils/errorFactory.js";
import { formatCurrency } from "../utils/currencyConfig.js";
import { startOfDay, endOfDay, subDays, format } from "date-fns";

class StatisticsService {
  /**
   * Get comprehensive dashboard statistics
   * @param {Object} options - Date range options
   * @param {Date} [options.startDate] - Start date (default: today)
   * @param {Date} [options.endDate] - End date (default: today)
   * @returns {Promise<Object>} Dashboard statistics
   */
  static async getDashboardStatistics(_options = {}) {
    try {
      // Fetch data in parallel for performance
      const [
        salesToday,
        salesThisMonth,
        totalProducts,
        lowStockProducts,
        totalInventoryValue,
        topProducts,
        salesLast7Days,
        salesByCategory,
      ] = await Promise.all([
        this.getSalesToday(),
        this.getSalesThisMonth(),
        this.getTotalProducts(),
        this.getLowStockProducts(),
        this.getTotalInventoryValue(),
        this.getTopSellingProducts(5),
        this.getSalesLast7Days(),
        this.getSalesByCategory(),
      ]);

      return {
        kpis: {
          salesToday,
          salesThisMonth,
          totalProducts,
          lowStockProducts,
          totalInventoryValue,
        },
        topProducts,
        salesLast7Days,
        salesByCategory,
        generatedAt: new Date(),
      };
    } catch (error) {
      console.error("StatisticsService Error:", error);
      throw createError(
        "Erreur lors de la récupération des statistiques",
        "STATISTICS_FETCH_ERROR",
        500
      );
    }
  }

  /**
   * Get sales statistics for today
   *
   * 🔒 SSOT: Reads ONLY from SalesTransactionItem (STI)
   *
   * @returns {Promise<Object>} Today's sales stats with HT/TTC/TVA breakdown
   */
  static async getSalesToday() {
    const today = startOfDay(new Date());
    const tomorrow = endOfDay(new Date());
    const yesterday = startOfDay(subDays(new Date(), 1));
    const yesterdayEnd = endOfDay(subDays(new Date(), 1));

    // Performance Optimization: Use MongoDB aggregation instead of find().lean().reduce()
    // This processes data in MongoDB (faster) and reduces memory usage
    const [todayResult, yesterdayResult] = await Promise.all([
      SalesTransactionItem.aggregate([
        {
          $match: {
            transactionDate: { $gte: today, $lte: tomorrow },
            status: "active",
          },
        },
        {
          $group: {
            _id: null,
            revenueHT: { $sum: { $ifNull: ["$lineTotalHT", 0] } },
            revenueTTC: { $sum: { $ifNull: ["$lineTotalTTC", 0] } },
            tvaCollected: { $sum: { $ifNull: ["$lineTvaAmount", 0] } },
            costHT: { $sum: { $ifNull: ["$costHT", 0] } },
            profit: { $sum: { $ifNull: ["$profit", 0] } },
            count: { $sum: 1 },
          },
        },
      ]),
      SalesTransactionItem.aggregate([
        {
          $match: {
            transactionDate: { $gte: yesterday, $lte: yesterdayEnd },
            status: "active",
          },
        },
        {
          $group: {
            _id: null,
            revenueHT: { $sum: { $ifNull: ["$lineTotalHT", 0] } },
          },
        },
      ]),
    ]);

    const todayData = todayResult[0] || {
      revenueHT: 0,
      revenueTTC: 0,
      tvaCollected: 0,
      costHT: 0,
      profit: 0,
      count: 0,
    };
    const yesterdayData = yesterdayResult[0] || { revenueHT: 0 };

    const trend =
      yesterdayData.revenueHT > 0
        ? ((todayData.revenueHT - yesterdayData.revenueHT) /
            yesterdayData.revenueHT) *
          100
        : 0;

    return {
      totalAmount: todayData.revenueHT, // Keep for backward compatibility (HT value)
      revenueHT: todayData.revenueHT,
      revenueTTC: todayData.revenueTTC,
      tvaCollected: todayData.tvaCollected,
      costHT: todayData.costHT,
      profit: todayData.profit,
      count: todayData.count,
      trend: Math.round(trend),
      formattedAmount: formatCurrency(todayData.revenueHT), // HT formatted
      formattedRevenueHT: formatCurrency(todayData.revenueHT),
      formattedRevenueTTC: formatCurrency(todayData.revenueTTC),
      formattedTvaCollected: formatCurrency(todayData.tvaCollected),
      formattedProfit: formatCurrency(todayData.profit),
    };
  }

  /**
   * Get sales statistics for this month
   *
   * 🔒 SSOT: Reads ONLY from SalesTransactionItem (STI)
   *
   * @returns {Promise<Object>} This month's sales stats with HT/TTC/TVA breakdown
   */
  static async getSalesThisMonth() {
    const today = new Date();
    const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const lastDayOfMonth = new Date(
      today.getFullYear(),
      today.getMonth() + 1,
      0,
      23,
      59,
      59
    );
    const firstDayOfLastMonth = new Date(
      today.getFullYear(),
      today.getMonth() - 1,
      1
    );
    const lastDayOfLastMonth = new Date(
      today.getFullYear(),
      today.getMonth(),
      0,
      23,
      59,
      59
    );

    // Performance Optimization: Use MongoDB aggregation instead of find().lean().reduce()
    // This processes data in MongoDB (faster) and reduces memory usage
    const [thisMonthResult, lastMonthResult] = await Promise.all([
      SalesTransactionItem.aggregate([
        {
          $match: {
            transactionDate: { $gte: firstDayOfMonth, $lte: lastDayOfMonth },
            status: "active",
          },
        },
        {
          $group: {
            _id: null,
            revenueHT: { $sum: { $ifNull: ["$lineTotalHT", 0] } },
            revenueTTC: { $sum: { $ifNull: ["$lineTotalTTC", 0] } },
            tvaCollected: { $sum: { $ifNull: ["$lineTvaAmount", 0] } },
            costHT: { $sum: { $ifNull: ["$costHT", 0] } },
            profit: { $sum: { $ifNull: ["$profit", 0] } },
            count: { $sum: 1 },
          },
        },
      ]),
      SalesTransactionItem.aggregate([
        {
          $match: {
            transactionDate: {
              $gte: firstDayOfLastMonth,
              $lte: lastDayOfLastMonth,
            },
            status: "active",
          },
        },
        {
          $group: {
            _id: null,
            revenueHT: { $sum: { $ifNull: ["$lineTotalHT", 0] } },
          },
        },
      ]),
    ]);

    const thisMonthData = thisMonthResult[0] || {
      revenueHT: 0,
      revenueTTC: 0,
      tvaCollected: 0,
      costHT: 0,
      profit: 0,
      count: 0,
    };
    const lastMonthData = lastMonthResult[0] || { revenueHT: 0 };

    const trend =
      lastMonthData.revenueHT > 0
        ? ((thisMonthData.revenueHT - lastMonthData.revenueHT) /
            lastMonthData.revenueHT) *
          100
        : 0;

    return {
      totalAmount: thisMonthData.revenueHT, // Keep for backward compatibility (HT value)
      revenueHT: thisMonthData.revenueHT,
      revenueTTC: thisMonthData.revenueTTC,
      tvaCollected: thisMonthData.tvaCollected,
      costHT: thisMonthData.costHT,
      profit: thisMonthData.profit,
      count: thisMonthData.count,
      trend: Math.round(trend),
      formattedAmount: formatCurrency(thisMonthData.revenueHT), // HT formatted
      formattedRevenueHT: formatCurrency(thisMonthData.revenueHT),
      formattedRevenueTTC: formatCurrency(thisMonthData.revenueTTC),
      formattedTvaCollected: formatCurrency(thisMonthData.tvaCollected),
      formattedProfit: formatCurrency(thisMonthData.profit),
    };
  }

  /**
   * Get total products count
   * @returns {Promise<Object>} Total products stats
   */
  static async getTotalProducts() {
    const count = await Product.countDocuments();
    return { count };
  }

  /**
   * Get low stock products
   * @returns {Promise<Object>} Low stock stats
   */
  static async getLowStockProducts() {
    const products = await Product.find().lean();
    const lowStockProducts = products.filter(
      (p) => p.stock <= p.lowStockThreshold
    );

    return {
      count: lowStockProducts.length,
      products: lowStockProducts.slice(0, 5).map((p) => ({
        id: p._id,
        name: p.name,
        stock: p.stock,
        threshold: p.lowStockThreshold,
      })),
    };
  }

  /**
   * Get total inventory value (FIFO-Based)
   *
   * FIFO LOCKDOWN: Inventory value is calculated from FIFO batches ONLY
   * Formula: Σ(InventoryLog.remainingQty × InventoryLog.purchasePrice)
   *
   * This is the only correct way to calculate inventory value under FIFO.
   * Product.purchasePrice is deprecated and NOT used.
   *
   * @returns {Promise<Object>} Total inventory value from FIFO batches
   */
  static async getTotalInventoryValue() {
    // FIFO-Only: Calculate from InventoryLog batches
    const result = await InventoryLog.aggregate([
      {
        $match: {
          remainingQty: { $gt: 0 }, // Only batches with remaining stock
        },
      },
      {
        $group: {
          _id: null,
          totalValue: {
            $sum: { $multiply: ["$remainingQty", "$purchasePrice"] },
          },
          totalUnits: { $sum: "$remainingQty" },
          batchCount: { $sum: 1 },
        },
      },
    ]);

    const totalValue = result[0]?.totalValue || 0;
    const totalUnits = result[0]?.totalUnits || 0;
    const batchCount = result[0]?.batchCount || 0;

    return {
      totalValue,
      totalUnits,
      batchCount,
      formattedValue: formatCurrency(totalValue),
      source: "FIFO_BATCHES", // Audit trail: confirms FIFO source
    };
  }

  /**
   * Stock Reconciliation - FIFO Integrity Check
   *
   * 🔒 FIFO LOCKDOWN: Verifies that Product.stock matches FIFO batches
   * Rule: Product.stock MUST equal Σ(InventoryLog.remainingQty) for each product
   *
   * This is a critical audit function to detect stock inconsistencies.
   * Any discrepancy indicates a bug in the system that must be investigated.
   *
   * @returns {Promise<Object>} Reconciliation results with any discrepancies
   */
  static async reconcileStock() {
    // Get all products with their stock
    const products = await Product.find().select("_id name stock").lean();

    // Get FIFO stock per product
    const fifoStockByProduct = await InventoryLog.aggregate([
      {
        $match: {
          remainingQty: { $gt: 0 },
        },
      },
      {
        $group: {
          _id: "$product",
          fifoStock: { $sum: "$remainingQty" },
          batchCount: { $sum: 1 },
        },
      },
    ]);

    // Create a map for quick lookup
    const fifoMap = new Map();
    fifoStockByProduct.forEach((item) => {
      fifoMap.set(item._id.toString(), {
        fifoStock: item.fifoStock,
        batchCount: item.batchCount,
      });
    });

    // Compare and find discrepancies
    const discrepancies = [];
    let totalProductStock = 0;
    let totalFifoStock = 0;

    for (const product of products) {
      const productId = product._id.toString();
      const productStock = product.stock || 0;
      const fifoData = fifoMap.get(productId) || {
        fifoStock: 0,
        batchCount: 0,
      };
      const fifoStock = fifoData.fifoStock;

      totalProductStock += productStock;
      totalFifoStock += fifoStock;

      if (productStock !== fifoStock) {
        discrepancies.push({
          productId: product._id,
          productName: product.name,
          productStock,
          fifoStock,
          difference: productStock - fifoStock,
          batchCount: fifoData.batchCount,
        });
      }
    }

    const isReconciled = discrepancies.length === 0;

    return {
      isReconciled,
      totalProducts: products.length,
      totalProductStock,
      totalFifoStock,
      globalDifference: totalProductStock - totalFifoStock,
      discrepancyCount: discrepancies.length,
      discrepancies: discrepancies.slice(0, 20), // Limit to 20 for performance
      checkedAt: new Date().toISOString(),
    };
  }

  /**
   * Get top selling products
   *
   * 🔒 SSOT: Reads ONLY from SalesTransactionItem (STI)
   *
   * @param {number} limit - Number of top products to return
   * @returns {Promise<Array>} Top selling products with HT/TTC/TVA breakdown
   */
  static async getTopSellingProducts(limit = 5) {
    // Aggregate STI data to find top products
    // Use productSnapshot.productId (identity field) for grouping
    // STI already has lineTotalHT, lineTotalTTC, lineTvaAmount calculated
    const topProducts = await SalesTransactionItem.aggregate([
      {
        $match: {
          status: "active",
          "productSnapshot.productId": { $exists: true },
        },
      },
      {
        $group: {
          _id: "$productSnapshot.productId", // IDENTITY FIELD (stable)
          totalQuantity: { $sum: "$quantity" },
          // Use pre-calculated fields
          totalRevenueHT: { $sum: { $ifNull: ["$lineTotalHT", 0] } },
          totalRevenueTTC: { $sum: { $ifNull: ["$lineTotalTTC", 0] } },
          totalTvaCollected: { $sum: { $ifNull: ["$lineTvaAmount", 0] } },
          // Get product name from snapshot (display field)
          productName: { $first: "$productSnapshot.name" },
        },
      },
      { $sort: { totalQuantity: -1 } },
      { $limit: limit },
      {
        $project: {
          _id: 1,
          name: { $ifNull: ["$productName", "Produit supprimé"] },
          totalQuantity: 1,
          totalRevenueHT: 1,
          totalRevenueTTC: 1,
          totalTvaCollected: 1,
          // Keep totalRevenue for backward compatibility (uses HT)
          totalRevenue: "$totalRevenueHT",
        },
      },
    ]);

    return topProducts.map((product) => ({
      ...product,
      formattedRevenue: formatCurrency(product.totalRevenueHT), // HT formatted for backward compatibility
      formattedRevenueHT: formatCurrency(product.totalRevenueHT),
      formattedRevenueTTC: formatCurrency(product.totalRevenueTTC),
      formattedTvaCollected: formatCurrency(product.totalTvaCollected),
    }));
  }

  /**
   * Get sales for last 7 days (for line chart)
   *
   * 🔒 SSOT: Reads ONLY from SalesTransactionItem (STI)
   *
   * @returns {Promise<Array>} Sales data for last 7 days with HT/TTC breakdown
   */
  static async getSalesLast7Days() {
    const today = endOfDay(new Date());
    const sevenDaysAgo = startOfDay(subDays(new Date(), 6));

    // Performance Optimization: Use single MongoDB aggregation instead of 7 separate queries
    // This groups data by day in MongoDB (much faster than JavaScript loops)
    const dailyData = await SalesTransactionItem.aggregate([
      {
        $match: {
          transactionDate: { $gte: sevenDaysAgo, $lte: today },
          status: "active",
        },
      },
      {
        $group: {
          _id: {
            $dateToString: { format: "%Y-%m-%d", date: "$transactionDate" },
          },
          revenueHT: { $sum: { $ifNull: ["$lineTotalHT", 0] } },
          revenueTTC: { $sum: { $ifNull: ["$lineTotalTTC", 0] } },
          tvaCollected: { $sum: { $ifNull: ["$lineTvaAmount", 0] } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    // Fill missing days with 0 and format results
    const salesData = [];
    for (let i = 6; i >= 0; i--) {
      const date = subDays(new Date(), i);
      const dateStr = format(date, "yyyy-MM-dd");
      const dayData = dailyData.find((d) => d._id === dateStr) || {
        _id: dateStr,
        revenueHT: 0,
        revenueTTC: 0,
        tvaCollected: 0,
        count: 0,
      };

      salesData.push({
        date: format(date, "dd/MM"),
        fullDate: dateStr,
        totalAmount: dayData.revenueHT, // Keep for backward compatibility (HT value)
        revenueHT: dayData.revenueHT,
        revenueTTC: dayData.revenueTTC,
        tvaCollected: dayData.tvaCollected,
        count: dayData.count,
        formattedAmount: formatCurrency(dayData.revenueHT), // HT formatted for backward compatibility
        formattedRevenueHT: formatCurrency(dayData.revenueHT),
        formattedRevenueTTC: formatCurrency(dayData.revenueTTC),
        formattedTvaCollected: formatCurrency(dayData.tvaCollected),
      });
    }

    return salesData;
  }

  /**
   * Get sales by category (for pie chart)
   *
   * 🔒 SSOT: Reads ONLY from SalesTransactionItem (STI)
   *
   * @returns {Promise<Array>} Sales by category with HT/TTC/TVA breakdown
   */
  static async getSalesByCategory() {
    // Use productSnapshot.categoryId (identity field) for grouping
    // STI already has lineTotalHT, lineTotalTTC, lineTvaAmount calculated
    const categoryData = await SalesTransactionItem.aggregate([
      {
        $match: {
          status: "active",
          "productSnapshot.categoryId": { $exists: true },
        },
      },
      {
        $group: {
          _id: "$productSnapshot.categoryId", // IDENTITY FIELD (stable)
          // Use pre-calculated fields
          totalRevenueHT: { $sum: { $ifNull: ["$lineTotalHT", 0] } },
          totalRevenueTTC: { $sum: { $ifNull: ["$lineTotalTTC", 0] } },
          totalTvaCollected: { $sum: { $ifNull: ["$lineTvaAmount", 0] } },
          count: { $sum: "$quantity" },
          // Get category name from snapshot (display field)
          categoryName: { $first: "$productSnapshot.category" },
        },
      },
      { $sort: { totalRevenueHT: -1 } }, // Sort by HT revenue
      {
        $project: {
          _id: 1,
          name: { $ifNull: ["$categoryName", "Non catégorisé"] },
          totalRevenueHT: 1,
          totalRevenueTTC: 1,
          totalTvaCollected: 1,
          // Keep totalRevenue for backward compatibility (uses HT)
          totalRevenue: "$totalRevenueHT",
          count: 1,
        },
      },
    ]);

    return categoryData.map((cat) => ({
      name: cat.name || "Non catégorisé", // Use category name from snapshot (display field)
      value: cat.totalRevenueHT, // Keep for backward compatibility (HT value)
      revenueHT: cat.totalRevenueHT,
      revenueTTC: cat.totalRevenueTTC,
      tvaCollected: cat.totalTvaCollected,
      count: cat.count,
      formattedValue: formatCurrency(cat.totalRevenueHT), // HT formatted for backward compatibility
      formattedRevenueHT: formatCurrency(cat.totalRevenueHT),
      formattedRevenueTTC: formatCurrency(cat.totalRevenueTTC),
      formattedTvaCollected: formatCurrency(cat.totalTvaCollected),
    }));
  }

  /**
   * Get invoices today count
   * @returns {Promise<number>} Number of invoices today
   */
  static async getInvoicesToday() {
    const today = startOfDay(new Date());
    const tomorrow = endOfDay(new Date());

    const count = await Invoice.countDocuments({
      createdAt: { $gte: today, $lte: tomorrow },
      status: "paid",
    });

    return { count };
  }
}

export default StatisticsService;
