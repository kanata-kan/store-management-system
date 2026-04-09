/**
 * ReconciliationService
 *
 * Detects and fixes accounting inconsistencies between Orders and Invoices.
 * This service is read-only for detection, and provides safe auto-fix methods
 * for repairable inconsistencies.
 *
 * Used by background jobs and admin endpoints for operational monitoring.
 */

import Order from "../models/Order.js";
import Sale from "../models/Sale.js";
import Invoice from "../models/Invoice.js";
import SalesTransactionItem from "../models/SalesTransactionItem.js";
import STIDailySnapshot from "../models/STIDailySnapshot.js";
import InvoiceService from "./InvoiceService.js";
import { createError } from "../utils/errorFactory.js";
import {
  calculateHealthScore,
  determineSystemStatus,
  classifySeverity,
  formatHealthSummary,
} from "../utils/healthScoring.js";
import mongoose from "mongoose";

class ReconciliationService {
  /**
   * Detect orders missing invoices
   * Orders with saleDocumentType != "NONE" but invoice = null
   * @param {Object} options - Options
   * @param {number} options.staleThresholdMinutes - Consider orders stale if older than this (default: 5)
   * @returns {Promise<Array>} Array of orders missing invoices
   */
  static async detectMissingInvoices(options = {}) {
    const { staleThresholdMinutes = 5 } = options;

    const query = {
      saleDocumentType: { $in: ["RECEIPT", "INVOICE"] },
      invoice: null,
      status: "active",
    };

    const orders = await Order.find(query)
      .select("_id orderNumber createdAt saleDocumentType cashier customer")
      .populate("cashier", "name email")
      .sort({ createdAt: -1 })
      .lean();

    // Separate fresh vs stale
    const now = new Date();
    const staleThreshold = new Date(now.getTime() - staleThresholdMinutes * 60 * 1000);

    const result = {
      fresh: orders.filter((order) => new Date(order.createdAt) > staleThreshold),
      stale: orders.filter((order) => new Date(order.createdAt) <= staleThreshold),
      total: orders.length,
    };

    return result;
  }

  /**
   * Detect orphaned invoices
   * Invoices with order reference but Order.invoice doesn't point back
   * @returns {Promise<Array>} Array of orphaned invoices
   */
  static async detectOrphanedInvoices() {
    // Find all invoices with order reference
    const invoices = await Invoice.find({
      order: { $ne: null },
    })
      .select("_id invoiceNumber order createdAt status")
      .lean();

    if (invoices.length === 0) {
      return [];
    }

    // Get all order IDs
    const orderIds = invoices.map((inv) => inv.order).filter(Boolean);

    // Find orders that reference these invoices
    const orders = await Order.find({
      _id: { $in: orderIds },
      invoice: { $ne: null },
    })
      .select("_id invoice orderNumber")
      .lean();

    // Create map of orderId -> invoiceId
    const orderInvoiceMap = new Map();
    orders.forEach((order) => {
      if (order.invoice) {
        orderInvoiceMap.set(order._id.toString(), order.invoice.toString());
      }
    });

    // Find orphaned invoices (invoice.order exists but order.invoice != invoice._id)
    const orphaned = invoices.filter((invoice) => {
      const orderId = invoice.order?.toString();
      if (!orderId) return false;

      const orderInvoiceId = orderInvoiceMap.get(orderId);
      return orderInvoiceId !== invoice._id.toString();
    });

    return orphaned;
  }

  /**
   * Detect status mismatches
   * Orders with status != Invoice status
   * @returns {Promise<Array>} Array of status mismatches
   */
  static async detectStatusMismatches() {
    // Find orders with invoices
    const orders = await Order.find({
      invoice: { $ne: null },
      status: { $in: ["cancelled", "returned"] },
    })
      .select("_id orderNumber status invoice")
      .lean();

    if (orders.length === 0) {
      return [];
    }

    // Get invoice IDs
    const invoiceIds = orders.map((order) => order.invoice).filter(Boolean);

    // Get invoices
    const invoices = await Invoice.find({
      _id: { $in: invoiceIds },
    })
      .select("_id invoiceNumber status")
      .lean();

    // Create map of invoiceId -> invoice
    const invoiceMap = new Map();
    invoices.forEach((invoice) => {
      invoiceMap.set(invoice._id.toString(), invoice);
    });

    // Find mismatches
    const mismatches = orders
      .map((order) => {
        const invoice = invoiceMap.get(order.invoice?.toString());
        if (!invoice) return null;

        // Check if status matches
        const orderStatus = order.status;
        const invoiceStatus = invoice.status;

        // Map order status to expected invoice status
        const expectedInvoiceStatus = orderStatus === "cancelled" ? "cancelled" : "returned";

        if (invoiceStatus !== expectedInvoiceStatus) {
          return {
            orderId: order._id,
            orderNumber: order.orderNumber,
            orderStatus: orderStatus,
            invoiceId: invoice._id,
            invoiceNumber: invoice.invoiceNumber,
            invoiceStatus: invoiceStatus,
            expectedInvoiceStatus: expectedInvoiceStatus,
          };
        }

        return null;
      })
      .filter(Boolean);

    return mismatches;
  }

  /**
   * Detect broken references
   * Orders pointing to non-existent invoices OR invoices pointing to non-existent orders
   * @returns {Promise<Object>} Object with brokenOrderReferences and brokenInvoiceReferences
   */
  static async detectBrokenReferences() {
    // Find orders with invoice references
    const ordersWithInvoices = await Order.find({
      invoice: { $ne: null },
    })
      .select("_id orderNumber invoice")
      .lean();

    // Find invoices with order references
    const invoicesWithOrders = await Invoice.find({
      order: { $ne: null },
    })
      .select("_id invoiceNumber order")
      .lean();

    // Get all invoice IDs referenced by orders
    const invoiceIds = ordersWithInvoices
      .map((order) => order.invoice)
      .filter(Boolean)
      .map((id) => id.toString());

    // Get all order IDs referenced by invoices
    const orderIds = invoicesWithOrders
      .map((invoice) => invoice.order)
      .filter(Boolean)
      .map((id) => id.toString());

    // Check which invoices exist
    const existingInvoices = await Invoice.find({
      _id: { $in: invoiceIds },
    })
      .select("_id")
      .lean();

    const existingInvoiceIds = new Set(
      existingInvoices.map((inv) => inv._id.toString())
    );

    // Check which orders exist
    const existingOrders = await Order.find({
      _id: { $in: orderIds },
    })
      .select("_id")
      .lean();

    const existingOrderIds = new Set(
      existingOrders.map((order) => order._id.toString())
    );

    // Find broken references
    const brokenOrderReferences = ordersWithInvoices.filter(
      (order) => !existingInvoiceIds.has(order.invoice?.toString())
    );

    const brokenInvoiceReferences = invoicesWithOrders.filter(
      (invoice) => !existingOrderIds.has(invoice.order?.toString())
    );

    return {
      brokenOrderReferences: brokenOrderReferences.map((order) => ({
        orderId: order._id,
        orderNumber: order.orderNumber,
        invoiceId: order.invoice,
      })),
      brokenInvoiceReferences: brokenInvoiceReferences.map((invoice) => ({
        invoiceId: invoice._id,
        invoiceNumber: invoice.invoiceNumber,
        orderId: invoice.order,
      })),
      total: brokenOrderReferences.length + brokenInvoiceReferences.length,
    };
  }

  /**
   * Detect stale invoice creation
   * Orders created > threshold minutes ago without invoice
   * @param {number} thresholdMinutes - Threshold in minutes (default: 5)
   * @returns {Promise<Array>} Array of stale orders
   */
  static async detectStaleInvoices(thresholdMinutes = 5) {
    const now = new Date();
    const threshold = new Date(now.getTime() - thresholdMinutes * 60 * 1000);

    const orders = await Order.find({
      saleDocumentType: { $in: ["RECEIPT", "INVOICE"] },
      invoice: null,
      status: "active",
      createdAt: { $lt: threshold },
    })
      .select("_id orderNumber createdAt saleDocumentType cashier customer")
      .populate("cashier", "name email")
      .sort({ createdAt: -1 })
      .lean();

    return orders;
  }

  /**
   * Run all detection methods and return comprehensive report
   * @param {Object} options - Options
   * @param {number} options.staleThresholdMinutes - Stale threshold (default: 5)
   * @returns {Promise<Object>} Comprehensive reconciliation report
   */
  static async runFullReconciliation(options = {}) {
    const { staleThresholdMinutes = 5 } = options;

    const [
      missingInvoices,
      orphanedInvoices,
      statusMismatches,
      brokenReferences,
      staleInvoices,
    ] = await Promise.all([
      this.detectMissingInvoices({ staleThresholdMinutes }),
      this.detectOrphanedInvoices(),
      this.detectStatusMismatches(),
      this.detectBrokenReferences(),
      this.detectStaleInvoices(staleThresholdMinutes),
    ]);

    return {
      timestamp: new Date().toISOString(),
      missingInvoices: {
        fresh: missingInvoices.fresh.length,
        stale: missingInvoices.stale.length,
        total: missingInvoices.total,
        items: missingInvoices.stale, // Only return stale items
      },
      orphanedInvoices: {
        count: orphanedInvoices.length,
        items: orphanedInvoices,
      },
      statusMismatches: {
        count: statusMismatches.length,
        items: statusMismatches,
      },
      brokenReferences: {
        orderReferences: brokenReferences.brokenOrderReferences.length,
        invoiceReferences: brokenReferences.brokenInvoiceReferences.length,
        total: brokenReferences.total,
        items: {
          orders: brokenReferences.brokenOrderReferences,
          invoices: brokenReferences.brokenInvoiceReferences,
        },
      },
      staleInvoices: {
        count: staleInvoices.length,
        items: staleInvoices,
      },
      summary: {
        totalIssues:
          missingInvoices.stale.length +
          orphanedInvoices.length +
          statusMismatches.length +
          brokenReferences.total +
          staleInvoices.length,
        criticalIssues: brokenReferences.total,
        repairableIssues:
          missingInvoices.stale.length +
          orphanedInvoices.length +
          statusMismatches.length +
          staleInvoices.length,
      },
    };
  }

  /**
   * Auto-fix: Retry invoice creation for missing invoices
   * @param {Array} orderIds - Order IDs to retry (optional, if not provided uses stale missing invoices)
   * @param {number} maxAttempts - Maximum retry attempts (default: 3)
   * @returns {Promise<Object>} Fix results
   */
  static async retryMissingInvoices(orderIds = null, maxAttempts = 3) {
    let ordersToFix = orderIds
      ? await Order.find({ _id: { $in: orderIds } })
          .select("_id orderNumber saleDocumentType customer cashier createdAt")
          .populate("cashier", "name email")
          .lean()
      : (await this.detectMissingInvoices()).stale;

    const results = {
      attempted: ordersToFix.length,
      succeeded: 0,
      failed: 0,
      errors: [],
    };

    for (const order of ordersToFix) {
      try {
        // Get order with items for invoice creation
        const fullOrder = await Order.findById(order._id).lean();
        if (!fullOrder || !fullOrder.items || fullOrder.items.length === 0) {
          results.failed++;
          results.errors.push({
            orderId: order._id,
            orderNumber: order.orderNumber,
            error: "Order has no items",
          });
          continue;
        }

        // Determine document type
        const documentType =
          fullOrder.saleDocumentType === "INVOICE" ? "INVOICE" : "RECEIPT";

        // Create invoice
        const invoice = await InvoiceService.createInvoiceFromOrder({
          orderId: fullOrder._id.toString(),
          documentType: documentType,
          customer: fullOrder.customer || null,
          cashierId: fullOrder.cashier.toString(),
          orderDate: fullOrder.createdAt || new Date(),
        });

        results.succeeded++;
      } catch (error) {
        results.failed++;
        results.errors.push({
          orderId: order._id,
          orderNumber: order.orderNumber,
          error: error.message || "Unknown error",
          code: error.code || "INVOICE_CREATION_FAILED",
        });
      }
    }

    return results;
  }

  /**
   * Auto-fix: Fix orphaned invoice references
   * Updates Order.invoice to point to orphaned invoice
   * @param {Array} invoiceIds - Invoice IDs to fix (optional, if not provided uses detected orphaned invoices)
   * @returns {Promise<Object>} Fix results
   */
  static async fixOrphanedInvoices(invoiceIds = null) {
    let invoicesToFix = invoiceIds
      ? await Invoice.find({ _id: { $in: invoiceIds } })
          .select("_id invoiceNumber order")
          .lean()
      : await this.detectOrphanedInvoices();

    const results = {
      attempted: invoicesToFix.length,
      succeeded: 0,
      failed: 0,
      errors: [],
    };

    for (const invoice of invoicesToFix) {
      try {
        if (!invoice.order) {
          results.failed++;
          results.errors.push({
            invoiceId: invoice._id,
            invoiceNumber: invoice.invoiceNumber,
            error: "Invoice has no order reference",
          });
          continue;
        }

        // Update order to reference invoice
        await Order.findByIdAndUpdate(invoice.order, {
          invoice: invoice._id,
        });

        results.succeeded++;
      } catch (error) {
        results.failed++;
        results.errors.push({
          invoiceId: invoice._id,
          invoiceNumber: invoice.invoiceNumber,
          error: error.message || "Unknown error",
        });
      }
    }

    return results;
  }

  /**
   * Auto-fix: Sync invoice status to match order status
   * @param {Array} mismatchIds - Mismatch order IDs to fix (optional, if not provided uses detected mismatches)
   * @returns {Promise<Object>} Fix results
   */
  static async syncStatusMismatches(mismatchIds = null) {
    let mismatchesToFix = mismatchIds
      ? await this.detectStatusMismatches().then((mismatches) =>
          mismatches.filter((m) => mismatchIds.includes(m.orderId.toString()))
        )
      : await this.detectStatusMismatches();

    const results = {
      attempted: mismatchesToFix.length,
      succeeded: 0,
      failed: 0,
      errors: [],
    };

    for (const mismatch of mismatchesToFix) {
      try {
        // Get order to find who cancelled/returned it
        const order = await Order.findById(mismatch.orderId)
          .select("cancelledBy")
          .lean();

        const managerId = order?.cancelledBy?.toString() || null;

        if (!managerId) {
          // If no manager ID, we can't update invoice status (requires manager)
          results.failed++;
          results.errors.push({
            orderId: mismatch.orderId,
            orderNumber: mismatch.orderNumber,
            error: "No manager ID found for status update",
          });
          continue;
        }

        // Update invoice status
        await InvoiceService.updateInvoiceStatus(
          mismatch.invoiceId.toString(),
          mismatch.expectedInvoiceStatus,
          managerId,
          `Auto-synced from order ${mismatch.orderNumber}`
        );

        results.succeeded++;
      } catch (error) {
        results.failed++;
        results.errors.push({
          orderId: mismatch.orderId,
          orderNumber: mismatch.orderNumber,
          error: error.message || "Unknown error",
        });
      }
    }

    return results;
  }

  /**
   * Get reconciliation metrics (lightweight)
   * @returns {Promise<Object>} Metrics object
   */
  static async getMetrics() {
    const [
      missingInvoices,
      orphanedInvoices,
      statusMismatches,
      brokenReferences,
      staleInvoices,
    ] = await Promise.all([
      this.detectMissingInvoices(),
      this.detectOrphanedInvoices(),
      this.detectStatusMismatches(),
      this.detectBrokenReferences(),
      this.detectStaleInvoices(),
    ]);

    return {
      missingInvoices: missingInvoices.stale.length,
      orphanedInvoices: orphanedInvoices.length,
      statusMismatches: statusMismatches.length,
      brokenReferences: brokenReferences.total,
      staleInvoices: staleInvoices.length,
      lastCheck: new Date().toISOString(),
    };
  }

  /**
   * Get health status (Legacy - Order/Invoice only)
   * @returns {Promise<Object>} Health status object
   */
  static async getHealthStatus() {
    const metrics = await this.getMetrics();

    let status = "healthy";
    if (metrics.brokenReferences > 0) {
      status = "critical";
    } else if (
      metrics.missingInvoices > 0 ||
      metrics.orphanedInvoices > 0 ||
      metrics.statusMismatches > 0 ||
      metrics.staleInvoices > 0
    ) {
      status = "degraded";
    }

    return {
      status,
      metrics,
      timestamp: new Date().toISOString(),
    };
  }

  // ============================================
  // Phase 4: STI Validation Methods
  // ============================================

  /**
   * Validate STI ↔ Sale consistency
   * Phase 4: Detects inconsistencies between Sale and STI
   * @returns {Promise<Object>} Validation results
   */
  static async validateSTIvsSale() {
    const checks = {
      missingSTI: [],
      statusMismatch: [],
      orphanedSTI: [],
      quantityMismatch: [],
      amountMismatch: [],
    };

    try {
      // Find all Sales
      const sales = await Sale.find({})
        .select("_id transactionItemId status quantity sellingPriceHT sellingPriceTTC tvaAmount")
        .lean();

      // Find all STI with sourceType = "SALE"
      const stiItems = await SalesTransactionItem.find({ sourceType: "SALE" })
        .select("_id sourceId status quantity lineTotalHT lineTotalTTC lineTvaAmount")
        .lean();

      // Create maps for efficient lookup
      const saleMap = new Map(sales.map((s) => [s._id.toString(), s]));
      const stiMap = new Map(stiItems.map((s) => [s.sourceId.toString(), s]));

      // Check 1: Sale exists but STI missing
      for (const sale of sales) {
        const saleId = sale._id.toString();
        const stiId = sale.transactionItemId?.toString();

        if (!stiId || !stiMap.has(saleId)) {
          checks.missingSTI.push({
            saleId: sale._id,
            transactionItemId: stiId || null,
          });
        }
      }

      // Check 2: STI exists but Sale missing
      for (const sti of stiItems) {
        const sourceId = sti.sourceId.toString();
        if (!saleMap.has(sourceId)) {
          checks.orphanedSTI.push({
            stiId: sti._id,
            sourceId: sti.sourceId,
            sourceType: "SALE",
          });
        }
      }

      // Check 3: Status mismatch
      for (const sale of sales) {
        const saleId = sale._id.toString();
        const sti = stiMap.get(saleId);

        if (sti && sale.status !== sti.status) {
          checks.statusMismatch.push({
            saleId: sale._id,
            stiId: sti._id,
            saleStatus: sale.status,
            stiStatus: sti.status,
          });
        }
      }

      // Check 4: Quantity mismatch
      for (const sale of sales) {
        const saleId = sale._id.toString();
        const sti = stiMap.get(saleId);

        if (sti && sale.quantity !== sti.quantity) {
          checks.quantityMismatch.push({
            saleId: sale._id,
            stiId: sti._id,
            saleQuantity: sale.quantity,
            stiQuantity: sti.quantity,
          });
        }
      }

      // Check 5: Amount mismatch
      for (const sale of sales) {
        const saleId = sale._id.toString();
        const sti = stiMap.get(saleId);

        if (sti) {
          const saleTotalHT = sale.quantity * sale.sellingPriceHT;
          const saleTotalTTC = sale.quantity * sale.sellingPriceTTC;
          const saleTvaAmount = sale.quantity * sale.tvaAmount;

          const tolerance = 1; // 1 DZD tolerance for rounding

          if (
            Math.abs(saleTotalHT - sti.lineTotalHT) > tolerance ||
            Math.abs(saleTotalTTC - sti.lineTotalTTC) > tolerance ||
            Math.abs(saleTvaAmount - sti.lineTvaAmount) > tolerance
          ) {
            checks.amountMismatch.push({
              saleId: sale._id,
              stiId: sti._id,
              saleTotalHT,
              stiTotalHT: sti.lineTotalHT,
              saleTotalTTC,
              stiTotalTTC: sti.lineTotalTTC,
              saleTvaAmount,
              stiTvaAmount: sti.lineTvaAmount,
            });
          }
        }
      }
    } catch (error) {
      console.error("[ReconciliationService] Error in validateSTIvsSale:", error);
      // Return empty checks on error (non-blocking)
    }

    return checks;
  }

  /**
   * Validate STI ↔ Order consistency
   * Phase 4: Detects inconsistencies between Order and STI
   * @returns {Promise<Object>} Validation results
   */
  static async validateSTIvsOrder() {
    const checks = {
      missingSTI: [],
      statusMismatch: [],
      orphanedSTI: [],
      itemCountMismatch: [],
      amountMismatch: [],
    };

    try {
      // Find all Orders
      const orders = await Order.find({})
        .select("_id transactionItemIds status items subtotalHT totalAmountTTC totalTvaAmount")
        .lean();

      // Find all STI with sourceType = "ORDER"
      const stiItems = await SalesTransactionItem.find({ sourceType: "ORDER" })
        .select("_id sourceId status lineTotalHT lineTotalTTC lineTvaAmount")
        .lean();

      // Create maps
      const orderMap = new Map(orders.map((o) => [o._id.toString(), o]));
      const stiByOrderMap = new Map();

      // Group STI by order
      for (const sti of stiItems) {
        const orderId = sti.sourceId.toString();
        if (!stiByOrderMap.has(orderId)) {
          stiByOrderMap.set(orderId, []);
        }
        stiByOrderMap.get(orderId).push(sti);
      }

      // Check 1: Order exists but STI items missing
      for (const order of orders) {
        const orderId = order._id.toString();
        const expectedSTICount = order.items?.length || 0;
        const actualSTICount = stiByOrderMap.get(orderId)?.length || 0;

        if (actualSTICount === 0 && expectedSTICount > 0) {
          checks.missingSTI.push({
            orderId: order._id,
            expectedCount: expectedSTICount,
            actualCount: 0,
          });
        } else if (actualSTICount < expectedSTICount) {
          checks.missingSTI.push({
            orderId: order._id,
            expectedCount: expectedSTICount,
            actualCount: actualSTICount,
          });
        }
      }

      // Check 2: STI items exist but Order missing
      for (const sti of stiItems) {
        const sourceId = sti.sourceId.toString();
        if (!orderMap.has(sourceId)) {
          checks.orphanedSTI.push({
            stiId: sti._id,
            sourceId: sti.sourceId,
            sourceType: "ORDER",
          });
        }
      }

      // Check 3: Status mismatch
      for (const order of orders) {
        const orderId = order._id.toString();
        const stiItemsForOrder = stiByOrderMap.get(orderId) || [];

        for (const sti of stiItemsForOrder) {
          if (order.status !== sti.status) {
            checks.statusMismatch.push({
              orderId: order._id,
              stiId: sti._id,
              orderStatus: order.status,
              stiStatus: sti.status,
            });
          }
        }
      }

      // Check 4: Item count mismatch
      for (const order of orders) {
        const orderId = order._id.toString();
        const expectedCount = order.items?.length || 0;
        const actualCount = stiByOrderMap.get(orderId)?.length || 0;

        if (expectedCount !== actualCount) {
          checks.itemCountMismatch.push({
            orderId: order._id,
            expectedCount,
            actualCount,
          });
        }
      }

      // Check 5: Amount mismatch
      for (const order of orders) {
        const orderId = order._id.toString();
        const stiItemsForOrder = stiByOrderMap.get(orderId) || [];

        if (stiItemsForOrder.length > 0) {
          const stiTotalHT = stiItemsForOrder.reduce(
            (sum, sti) => sum + (sti.lineTotalHT || 0),
            0
          );
          const stiTotalTTC = stiItemsForOrder.reduce(
            (sum, sti) => sum + (sti.lineTotalTTC || 0),
            0
          );
          const stiTvaAmount = stiItemsForOrder.reduce(
            (sum, sti) => sum + (sti.lineTvaAmount || 0),
            0
          );

          const tolerance = 1; // 1 DZD tolerance

          if (
            Math.abs(order.subtotalHT - stiTotalHT) > tolerance ||
            Math.abs(order.totalAmountTTC - stiTotalTTC) > tolerance ||
            Math.abs(order.totalTvaAmount - stiTvaAmount) > tolerance
          ) {
            checks.amountMismatch.push({
              orderId: order._id,
              orderTotalHT: order.subtotalHT,
              stiTotalHT,
              orderTotalTTC: order.totalAmountTTC,
              stiTotalTTC,
              orderTvaAmount: order.totalTvaAmount,
              stiTvaAmount,
            });
          }
        }
      }
    } catch (error) {
      console.error("[ReconciliationService] Error in validateSTIvsOrder:", error);
      // Return empty checks on error (non-blocking)
    }

    return checks;
  }

  /**
   * Validate STI ↔ Invoice consistency
   * Phase 4: Detects inconsistencies between Invoice and STI
   * @returns {Promise<Object>} Validation results
   */
  static async validateSTIvsInvoice() {
    const checks = {
      missingInvoice: [],
      orphanedInvoice: [],
      amountMismatch: [],
      statusMismatch: [],
    };

    try {
      // Find all Invoices
      const invoices = await Invoice.find({})
        .select("_id sale order subtotal tvaAmount totalAmount status")
        .lean();

      // Find all STI
      const stiItems = await SalesTransactionItem.find({})
        .select("_id sourceId sourceType invoiceId status lineTotalHT lineTotalTTC lineTvaAmount")
        .lean();

      // Create maps
      const invoiceMap = new Map(invoices.map((inv) => [inv._id.toString(), inv]));
      const stiByInvoiceMap = new Map();

      // Group STI by invoice
      for (const sti of stiItems) {
        if (sti.invoiceId) {
          const invoiceId = sti.invoiceId.toString();
          if (!stiByInvoiceMap.has(invoiceId)) {
            stiByInvoiceMap.set(invoiceId, []);
          }
          stiByInvoiceMap.get(invoiceId).push(sti);
        }
      }

      // Check 1: STI active but invoice missing (when required)
      for (const sti of stiItems) {
        if (sti.status === "active" && !sti.invoiceId) {
          // This is a warning, not critical (invoice creation may be delayed)
          checks.missingInvoice.push({
            stiId: sti._id,
            sourceId: sti.sourceId,
            sourceType: sti.sourceType,
          });
        }
      }

      // Check 2: Invoice exists but STI missing
      for (const invoice of invoices) {
        const invoiceId = invoice._id.toString();
        const stiItemsForInvoice = stiByInvoiceMap.get(invoiceId) || [];

        // If invoice has sale/order reference, check if STI exists
        if (invoice.sale || invoice.order) {
          const sourceId = (invoice.sale || invoice.order).toString();
          const sourceType = invoice.sale ? "SALE" : "ORDER";

          const relatedSTI = stiItems.filter(
            (sti) =>
              sti.sourceId.toString() === sourceId && sti.sourceType === sourceType
          );

          if (relatedSTI.length === 0) {
            checks.orphanedInvoice.push({
              invoiceId: invoice._id,
              sourceId,
              sourceType,
            });
          }
        }
      }

      // Check 3: Amount mismatch
      for (const invoice of invoices) {
        const invoiceId = invoice._id.toString();
        const stiItemsForInvoice = stiByInvoiceMap.get(invoiceId) || [];

        if (stiItemsForInvoice.length > 0) {
          const stiTotalHT = stiItemsForInvoice.reduce(
            (sum, sti) => sum + (sti.lineTotalHT || 0),
            0
          );
          const stiTvaAmount = stiItemsForInvoice.reduce(
            (sum, sti) => sum + (sti.lineTvaAmount || 0),
            0
          );
          const stiTotalTTC = stiItemsForInvoice.reduce(
            (sum, sti) => sum + (sti.lineTotalTTC || 0),
            0
          );

          const tolerance = 1; // 1 DZD tolerance

          if (
            Math.abs(invoice.subtotal - stiTotalHT) > tolerance ||
            Math.abs(invoice.tvaAmount - stiTvaAmount) > tolerance ||
            Math.abs(invoice.totalAmount - stiTotalTTC) > tolerance
          ) {
            checks.amountMismatch.push({
              invoiceId: invoice._id,
              invoiceSubtotal: invoice.subtotal,
              stiTotalHT,
              invoiceTvaAmount: invoice.tvaAmount,
              stiTvaAmount,
              invoiceTotalAmount: invoice.totalAmount,
              stiTotalTTC,
            });
          }
        }
      }

      // Check 4: Status mismatch (invoice linked to cancelled STI)
      for (const invoice of invoices) {
        const invoiceId = invoice._id.toString();
        const stiItemsForInvoice = stiByInvoiceMap.get(invoiceId) || [];

        for (const sti of stiItemsForInvoice) {
          if (sti.status !== "active" && invoice.status === "active") {
            checks.statusMismatch.push({
              invoiceId: invoice._id,
              stiId: sti._id,
              invoiceStatus: invoice.status,
              stiStatus: sti.status,
            });
          }
        }
      }
    } catch (error) {
      console.error("[ReconciliationService] Error in validateSTIvsInvoice:", error);
      // Return empty checks on error (non-blocking)
    }

    return checks;
  }

  /**
   * Detect financial drift by comparing current totals with historical snapshot
   * Phase 4: Detects retroactive changes to financial data
   * @param {Date} [date] - Date to check (default: yesterday)
   * @returns {Promise<Object>} Drift detection results
   */
  static async detectFinancialDrift(date = null) {
    const checks = {
      revenueDrift: [],
      tvaDrift: [],
      profitDrift: [],
    };

    try {
      // Use yesterday if no date provided
      const checkDate = date || new Date(Date.now() - 24 * 60 * 60 * 1000);
      const dateStart = new Date(checkDate);
      dateStart.setHours(0, 0, 0, 0);
      const dateEnd = new Date(checkDate);
      dateEnd.setHours(23, 59, 59, 999);

      // Get snapshot for this date
      const snapshot = await STIDailySnapshot.findOne({
        date: { $gte: dateStart, $lte: dateEnd },
      }).lean();

      if (!snapshot) {
        // No snapshot exists (first run or snapshot not created yet)
        return checks;
      }

      // Calculate current totals for this date
      const currentTotals = await SalesTransactionItem.aggregate([
        {
          $match: {
            transactionDate: { $gte: dateStart, $lte: dateEnd },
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
          },
        },
      ]);

      const current = currentTotals[0] || {
        revenueHT: 0,
        revenueTTC: 0,
        tvaCollected: 0,
        costHT: 0,
        profit: 0,
      };

      const tolerance = 1; // 1 DZD tolerance

      // Check revenue drift
      if (Math.abs(current.revenueHT - snapshot.totals.revenueHT) > tolerance) {
        checks.revenueDrift.push({
          date: checkDate,
          snapshotRevenueHT: snapshot.totals.revenueHT,
          currentRevenueHT: current.revenueHT,
          drift: current.revenueHT - snapshot.totals.revenueHT,
        });
      }

      // Check TVA drift
      if (Math.abs(current.tvaCollected - snapshot.totals.tvaCollected) > tolerance) {
        checks.tvaDrift.push({
          date: checkDate,
          snapshotTvaCollected: snapshot.totals.tvaCollected,
          currentTvaCollected: current.tvaCollected,
          drift: current.tvaCollected - snapshot.totals.tvaCollected,
        });
      }

      // Check profit drift
      if (Math.abs(current.profit - snapshot.totals.profit) > tolerance) {
        checks.profitDrift.push({
          date: checkDate,
          snapshotProfit: snapshot.totals.profit,
          currentProfit: current.profit,
          drift: current.profit - snapshot.totals.profit,
        });
      }
    } catch (error) {
      console.error("[ReconciliationService] Error in detectFinancialDrift:", error);
      // Return empty checks on error (non-blocking)
    }

    return checks;
  }

  /**
   * Validate referential integrity of STI
   * Phase 4: Checks for missing references and orphaned records
   * @returns {Promise<Object>} Validation results
   */
  static async validateReferentialIntegrity() {
    const checks = {
      missingProductSnapshot: [],
      deletedProduct: [],
      deletedCategory: [],
      deletedCashier: [],
      orphanSTI: [],
    };

    try {
      // Find all STI
      const stiItems = await SalesTransactionItem.find({})
        .select(
          "_id sourceId sourceType productSnapshot cashier status"
        )
        .lean();

      // Get all product IDs, category IDs, cashier IDs
      const productIds = new Set();
      const categoryIds = new Set();
      const cashierIds = new Set();

      for (const sti of stiItems) {
        if (sti.productSnapshot?.productId) {
          productIds.add(sti.productSnapshot.productId.toString());
        }
        if (sti.productSnapshot?.categoryId) {
          categoryIds.add(sti.productSnapshot.categoryId.toString());
        }
        if (sti.cashier) {
          cashierIds.add(sti.cashier.toString());
        }
      }

      // Check products exist
      const Product = (await import("../models/Product.js")).default;
      const Category = (await import("../models/Category.js")).default;
      const User = (await import("../models/User.js")).default;

      const [existingProducts, existingCategories, existingCashiers] = await Promise.all([
        Product.find({
          _id: { $in: Array.from(productIds) },
        })
          .select("_id")
          .lean(),
        Category.find({
          _id: { $in: Array.from(categoryIds) },
        })
          .select("_id")
          .lean(),
        User.find({
          _id: { $in: Array.from(cashierIds) },
        })
          .select("_id")
          .lean(),
      ]);

      const existingProductIds = new Set(
        existingProducts.map((p) => p._id.toString())
      );
      const existingCategoryIds = new Set(
        existingCategories.map((c) => c._id.toString())
      );
      const existingCashierIds = new Set(
        existingCashiers.map((u) => u._id.toString())
      );

      // Validate each STI
      for (const sti of stiItems) {
        // Check 1: Missing productSnapshot
        if (!sti.productSnapshot || !sti.productSnapshot.productId) {
          checks.missingProductSnapshot.push({
            stiId: sti._id,
            sourceId: sti.sourceId,
            sourceType: sti.sourceType,
          });
          continue;
        }

        // Check 2: Deleted product (INFO - acceptable, product deleted but STI preserved)
        const productId = sti.productSnapshot.productId.toString();
        if (!existingProductIds.has(productId)) {
          checks.deletedProduct.push({
            stiId: sti._id,
            productId: sti.productSnapshot.productId,
          });
        }

        // Check 3: Deleted category (INFO - acceptable)
        if (sti.productSnapshot.categoryId) {
          const categoryId = sti.productSnapshot.categoryId.toString();
          if (!existingCategoryIds.has(categoryId)) {
            checks.deletedCategory.push({
              stiId: sti._id,
              categoryId: sti.productSnapshot.categoryId,
            });
          }
        }

        // Check 4: Deleted cashier (WARNING - should investigate)
        if (sti.cashier) {
          const cashierId = sti.cashier.toString();
          if (!existingCashierIds.has(cashierId)) {
            checks.deletedCashier.push({
              stiId: sti._id,
              cashierId: sti.cashier,
            });
          }
        }

        // Check 5: Orphan STI (no valid source document)
        // This will be checked in batch after the loop for efficiency
      }

      // Batch check for orphan STI (efficient)
      const saleSourceIds = stiItems
        .filter((sti) => sti.sourceType === "SALE")
        .map((sti) => sti.sourceId);
      const orderSourceIds = stiItems
        .filter((sti) => sti.sourceType === "ORDER")
        .map((sti) => sti.sourceId);

      const [existingSales, existingOrders] = await Promise.all([
        Sale.find({ _id: { $in: saleSourceIds } }).select("_id").lean(),
        Order.find({ _id: { $in: orderSourceIds } }).select("_id").lean(),
      ]);

      const existingSaleIds = new Set(existingSales.map((s) => s._id.toString()));
      const existingOrderIds = new Set(existingOrders.map((o) => o._id.toString()));

      for (const sti of stiItems) {
        const sourceId = sti.sourceId.toString();
        if (sti.sourceType === "SALE" && !existingSaleIds.has(sourceId)) {
          checks.orphanSTI.push({
            stiId: sti._id,
            sourceId: sti.sourceId,
            sourceType: "SALE",
          });
        } else if (sti.sourceType === "ORDER" && !existingOrderIds.has(sourceId)) {
          checks.orphanSTI.push({
            stiId: sti._id,
            sourceId: sti.sourceId,
            sourceType: "ORDER",
          });
        }
      }
    } catch (error) {
      console.error("[ReconciliationService] Error in validateReferentialIntegrity:", error);
      // Return empty checks on error (non-blocking)
    }

    return checks;
  }

  /**
   * Run full STI validation
   * Phase 4: Comprehensive validation of all STI consistency checks
   * @param {Object} options - Options
   * @param {boolean} options.includeDrift - Include financial drift detection (default: true)
   * @returns {Promise<Object>} Comprehensive validation report
   */
  static async runFullSTIValidation(options = {}) {
    const { includeDrift = true } = options;

    try {
      const [
        stiVsSale,
        stiVsOrder,
        stiVsInvoice,
        referentialIntegrity,
        financialDrift,
      ] = await Promise.all([
        this.validateSTIvsSale(),
        this.validateSTIvsOrder(),
        this.validateSTIvsInvoice(),
        this.validateReferentialIntegrity(),
        includeDrift ? this.detectFinancialDrift() : Promise.resolve({}),
      ]);

      return {
        timestamp: new Date().toISOString(),
        stiVsSale,
        stiVsOrder,
        stiVsInvoice,
        referentialIntegrity,
        financialDrift,
      };
    } catch (error) {
      console.error("[ReconciliationService] Error in runFullSTIValidation:", error);
      // Return partial results on error (non-blocking)
      return {
        timestamp: new Date().toISOString(),
        error: error.message,
        stiVsSale: {},
        stiVsOrder: {},
        stiVsInvoice: {},
        referentialIntegrity: {},
        financialDrift: {},
      };
    }
  }

  /**
   * Get system health report
   * Phase 4: Comprehensive health report with scoring
   * Returns health report according to Monitoring Execution Specification SECTION C
   * @returns {Promise<Object>} Health report
   */
  static async getSystemHealth() {
    try {
      // Check MongoDB connection state
      const connectionState = mongoose.connection.readyState;
      const connectionStatus = 
        connectionState === 1 ? "OK" :
        connectionState === 0 || connectionState === 3 ? "CRITICAL" :
        "WARNING";
      
      const connectionCheck = {
        status: connectionStatus,
        readyState: connectionState,
        disconnectedDuration: connectionState === 0 ? 0 : null,
        errorCount: 0,
      };

      // Get total STI count
      const totalSTI = await SalesTransactionItem.countDocuments({});

      // Run all validations
      const validationResults = await this.runFullSTIValidation();

      // Get reconciliation checks
      const [missingInvoicesResult, brokenReferencesResult, statusMismatchesResult] = await Promise.all([
        this.detectMissingInvoices(),
        this.detectBrokenReferences(),
        this.detectStatusMismatches(),
      ]);

      const staleInvoicesResult = await this.detectStaleInvoices();

      // Collect missing STI from Sales and Orders
      const missingSTISales = validationResults.stiVsSale?.missingSTI || [];
      const missingSTIOrders = validationResults.stiVsOrder?.missingSTI || [];
      const allMissingSTI = [...missingSTISales, ...missingSTIOrders];

      // Collect orphaned STI from Sales and Orders
      const orphanedSTISales = validationResults.stiVsSale?.orphanedSTI || [];
      const orphanedSTIOrders = validationResults.stiVsOrder?.orphanedSTI || [];
      const allOrphanedSTI = [...orphanedSTISales, ...orphanedSTIOrders];

      // Collect status mismatches from Sales and Orders
      const statusMismatchSales = validationResults.stiVsSale?.statusMismatch || [];
      const statusMismatchOrders = validationResults.stiVsOrder?.statusMismatch || [];
      const allStatusMismatches = [...statusMismatchSales, ...statusMismatchOrders, ...(statusMismatchesResult || [])];

      // Count issues by severity
      const severityCounts = {
        critical: 0,
        warning: 0,
        info: 0,
      };

      // Count missing STI
      const missingSTICount = allMissingSTI.length;
      if (missingSTICount > 0) {
        severityCounts.critical += missingSTICount;
      }

      // Count orphaned STI
      const orphanedSTICount = allOrphanedSTI.length;
      if (orphanedSTICount > 0) {
        severityCounts.critical += orphanedSTICount;
      }

      // Count status mismatches
      const statusMismatchCount = allStatusMismatches.length;
      if (statusMismatchCount > 0) {
        severityCounts.critical += statusMismatchCount;
      }

      // Count broken references
      const brokenReferencesCount = brokenReferencesResult?.total || 0;
      if (brokenReferencesCount > 0) {
        severityCounts.critical += brokenReferencesCount;
      }

      // Count stale invoices (WARNING)
      const staleInvoicesCount = staleInvoicesResult?.length || 0;
      if (staleInvoicesCount > 0) {
        severityCounts.warning += staleInvoicesCount;
      }

      // Add connection status to severity counts
      if (connectionStatus === "CRITICAL") {
        severityCounts.critical += 1;
      } else if (connectionStatus === "WARNING") {
        severityCounts.warning += 1;
      }

      // Build checks object according to specification
      const checks = {
        connection: connectionCheck,
        missingSTI: {
          sales: missingSTISales.length,
          orders: missingSTIOrders.length,
          items: allMissingSTI.slice(0, 50), // Limit items
        },
        orphanedSTI: {
          count: orphanedSTICount,
          items: allOrphanedSTI.slice(0, 50), // Limit items
        },
        statusMismatch: {
          count: statusMismatchCount,
          items: allStatusMismatches.slice(0, 50), // Limit items
        },
        stockMismatch: {
          count: 0,
          items: [],
        },
        brokenReferences: {
          total: brokenReferencesCount,
          items: {
            orders: brokenReferencesResult?.brokenOrderReferences || [],
            invoices: brokenReferencesResult?.brokenInvoiceReferences || [],
          },
        },
        staleInvoices: {
          count: staleInvoicesCount,
          items: staleInvoicesResult?.slice(0, 50) || [], // Limit items
        },
      };

      // Calculate health score and global status
      const score = calculateHealthScore(severityCounts);
      
      // Global status rules: ANY CRITICAL → CRITICAL, else ANY WARNING → WARNING, else HEALTHY
      let globalStatus = "HEALTHY";
      if (severityCounts.critical > 0) {
        globalStatus = "CRITICAL";
      } else if (severityCounts.warning > 0) {
        globalStatus = "WARNING";
      }

      const summary = formatHealthSummary(severityCounts, totalSTI);

      return {
        status: globalStatus,
        score,
        timestamp: new Date().toISOString(),
        summary,
        checks,
      };
    } catch (error) {
      console.error("[ReconciliationService] Error in getSystemHealth:", error);
      // Return safe fallback on error
      return {
        status: "WARNING",
        score: 0,
        timestamp: new Date().toISOString(),
        summary: {
          totalSTI: 0,
          anomalies: 0,
          criticalIssues: 0,
          warningIssues: 0,
          infoIssues: 0,
        },
        checks: {
          connection: {
            status: "CRITICAL",
            readyState: mongoose.connection.readyState || 0,
            disconnectedDuration: null,
            errorCount: 0,
          },
          missingSTI: { sales: 0, orders: 0, items: [] },
          orphanedSTI: { count: 0, items: [] },
          statusMismatch: { count: 0, items: [] },
          stockMismatch: { count: 0, items: [] },
          brokenReferences: { total: 0, items: { orders: [], invoices: [] } },
          staleInvoices: { count: 0, items: [] },
        },
      };
    }
  }
}

/**
 * Get check description for human-readable output
 * @param {string} checkName - Name of the check
 * @returns {string} Description
 */
function getCheckDescription(checkName) {
  const descriptions = {
    missingSTI: "Sales/Orders without corresponding STI records",
    statusMismatch: "Status mismatch between source document and STI",
    orphanedSTI: "STI records with missing source documents",
    quantityMismatch: "Quantity mismatch between Sale and STI",
    amountMismatch: "Financial amount mismatch",
    itemCountMismatch: "Order item count mismatch with STI items",
    missingInvoice: "Active STI without invoice (may be acceptable)",
    orphanedInvoice: "Invoices with missing STI records",
    invoiceStatusMismatch: "Invoice status mismatch with STI status",
    revenueDrift: "Revenue drift detected vs historical snapshot",
    tvaDrift: "TVA collected drift detected",
    profitDrift: "Profit drift detected",
    missingProductSnapshot: "STI missing required product snapshot",
    deletedProduct: "STI referencing deleted product (acceptable)",
    deletedCategory: "STI referencing deleted category (acceptable)",
    deletedCashier: "STI referencing deleted cashier",
    orphanSTI: "STI with invalid source document reference",
  };

  return descriptions[checkName] || "Unknown check";
}

export default ReconciliationService;

