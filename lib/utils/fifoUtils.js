/**
 * FIFO Utilities
 *
 * Centralized FIFO batch management utilities.
 * These functions handle stock movement through FIFO batches (InventoryLog).
 *
 * 🔒 ARCHITECTURAL RULE:
 * - InventoryLog.remainingQty is the SINGLE SOURCE OF TRUTH for stock
 * - Product.stock is ONLY a cache derived from FIFO batches
 * - All stock changes MUST go through FIFO batch operations
 *
 * ⚠️ BUSINESS RULES:
 * - Sale/Order creation: CONSUME FIFO batches (oldest first)
 * - Sale/Order cancel/return: RESTORE FIFO batches (create new entry at original cost)
 */

import mongoose from "mongoose";
import InventoryLog from "../models/InventoryLog.js";
import Product from "../models/Product.js";

/**
 * Create an error with code and status
 */
function createError(message, code, status = 400) {
  const error = new Error(message);
  error.code = code;
  error.status = status;
  return error;
}

/**
 * Restore FIFO batches when a sale/order is cancelled or returned.
 *
 * Creates a new InventoryLog entry with the returned quantity at the original cost.
 * This is the correct accounting treatment for returns:
 * - Returned goods go back into inventory at their original cost
 * - Creates clear audit trail of the return
 * - FIFO ordering is preserved (new batch is at end of queue)
 *
 * @param {Object} params
 * @param {ObjectId|string} params.productId - Product ID
 * @param {number} params.quantity - Quantity to restore
 * @param {number} params.unitCostHT - Original unit cost from STI (costHT / quantity)
 * @param {ObjectId|string} params.managerId - Manager who authorized the return
 * @param {string} params.reason - Reason for restoration (cancellation/return)
 * @param {string} params.sourceType - "SALE" or "ORDER"
 * @param {ObjectId|string} params.sourceId - ID of the sale or order being reversed
 * @param {mongoose.ClientSession} params.session - MongoDB session for transaction (REQUIRED)
 * @returns {Promise<Object>} Created InventoryLog entry
 * @throws {Error} If validation fails or creation fails
 */
export async function restoreFifoBatches({
  productId,
  quantity,
  unitCostHT,
  managerId,
  reason,
  sourceType,
  sourceId,
  session,
}) {
  // Validate required parameters
  if (!productId) {
    throw createError(
      "Product ID is required for FIFO restoration",
      "VALIDATION_ERROR",
      400
    );
  }
  if (!quantity || quantity <= 0) {
    throw createError(
      "Quantity must be positive for FIFO restoration",
      "VALIDATION_ERROR",
      400
    );
  }
  if (unitCostHT === undefined || unitCostHT === null || unitCostHT < 0) {
    throw createError(
      "Unit cost HT must be non-negative for FIFO restoration",
      "VALIDATION_ERROR",
      400
    );
  }
  if (!managerId) {
    throw createError(
      "Manager ID is required for FIFO restoration",
      "VALIDATION_ERROR",
      400
    );
  }
  if (!session) {
    throw createError(
      "MongoDB session is required for FIFO restoration (atomicity)",
      "VALIDATION_ERROR",
      500
    );
  }

  // Create note for audit trail
  const note = `[${sourceType}_${reason.toUpperCase()}] Restored from ${sourceType} #${sourceId}. Original cost: ${unitCostHT} DA/unit.`;

  // Create new InventoryLog entry for the returned stock
  const inventoryLog = new InventoryLog({
    product: productId,
    quantityAdded: quantity,
    remainingQty: quantity, // Full quantity is available for future FIFO consumption
    purchasePrice: unitCostHT, // Restore at original purchase price
    manager: managerId,
    note: note,
    isOpeningStock: false, // This is a return, not opening stock
    // No supplier - returns don't have suppliers
  });

  await inventoryLog.save({ session });

  console.warn("[FIFO_RESTORE] Stock restored to FIFO batches", {
    productId: productId?.toString?.() || productId,
    quantity,
    unitCostHT,
    sourceType,
    sourceId: sourceId?.toString?.() || sourceId,
    inventoryLogId: inventoryLog._id?.toString?.(),
    reason,
  });

  return inventoryLog;
}

/**
 * Sync Product.stock cache from FIFO batches (InventoryLog.remainingQty)
 *
 * This ensures Product.stock matches the true FIFO inventory.
 * Call this after any FIFO batch modification.
 *
 * @param {ObjectId|string} productId - Product ID to sync
 * @param {mongoose.ClientSession} session - MongoDB session for transaction (REQUIRED)
 * @returns {Promise<number>} New stock value
 */
export async function syncProductStockFromFifo(productId, session) {
  if (!productId) {
    throw createError("Product ID is required", "VALIDATION_ERROR", 400);
  }
  if (!session) {
    throw createError(
      "MongoDB session is required (atomicity)",
      "VALIDATION_ERROR",
      500
    );
  }

  // Calculate true stock from FIFO batches
  const result = await InventoryLog.aggregate([
    {
      $match: {
        product: new mongoose.Types.ObjectId(productId),
        remainingQty: { $ne: null, $gt: 0 },
      },
    },
    {
      $group: {
        _id: null,
        totalStock: { $sum: "$remainingQty" },
      },
    },
  ]).session(session);

  const fifoStock = result[0]?.totalStock || 0;

  // Update Product.stock to match FIFO
  const updateResult = await Product.updateOne(
    { _id: productId },
    { $set: { stock: fifoStock } },
    { session }
  );

  if (updateResult.matchedCount === 0) {
    throw createError(
      "Product not found for stock sync",
      "PRODUCT_NOT_FOUND",
      404
    );
  }

  console.warn("[FIFO_SYNC] Product.stock synced from FIFO", {
    productId: productId?.toString?.() || productId,
    newStock: fifoStock,
  });

  return fifoStock;
}

/**
 * Restore FIFO batches AND sync Product.stock in one atomic operation.
 *
 * This is the main function to use when cancelling/returning a sale or order.
 * It ensures both FIFO batches and Product.stock are updated atomically.
 *
 * @param {Object} params - Same as restoreFifoBatches
 * @returns {Promise<Object>} { inventoryLog, newStock }
 */
export async function restoreFifoAndSyncStock(params) {
  const { productId, session } = params;

  // 1. Restore FIFO batches
  const inventoryLog = await restoreFifoBatches(params);

  // 2. Sync Product.stock from FIFO
  const newStock = await syncProductStockFromFifo(productId, session);

  return { inventoryLog, newStock };
}

export default {
  restoreFifoBatches,
  syncProductStockFromFifo,
  restoreFifoAndSyncStock,
};
