/**
 * OpeningStockService
 *
 * Handles the one-time initialization of opening stock for products.
 * Converts legacy Product.purchasePrice + stock into FIFO-compatible InventoryLog batches.
 *
 * WHY THIS EXISTS:
 * - Before FIFO, Product.purchasePrice was used directly for cost calculations
 * - After FIFO, InventoryLog is the ONLY source of truth for purchase cost
 * - This service ensures the migration happens ONCE per product and is auditable
 *
 * RULES:
 * - Each product can only have ONE opening stock initialization
 * - Once initialized, Product.purchasePrice is NEVER used for FIFO again
 * - The initialization creates an InventoryLog batch with isOpeningStock=true
 */

import mongoose from "mongoose";
import Product from "../models/Product.js";
import InventoryLog from "../models/InventoryLog.js";
import OpeningStockInitialization from "../models/OpeningStockInitialization.js";
import { createError } from "../utils/errorFactory.js";

class OpeningStockService {
  /**
   * Initialize opening stock for a single product
   * Creates an InventoryLog batch from legacy Product.purchasePrice + stock
   *
   * @param {Object} data - Initialization data
   * @param {string} data.productId - Product ID to initialize
   * @param {string} data.userId - User performing the initialization
   * @param {string} data.note - Optional note
   * @returns {Promise<Object>} Initialization result
   * @throws {Error} If product already initialized or validation fails
   */
  static async initializeProduct(data) {
    const { productId, userId, note } = data;

    if (!productId || !userId) {
      throw createError(
        "Missing required fields: productId, userId",
        "VALIDATION_ERROR"
      );
    }

    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      // Check if product exists
      const product = await Product.findById(productId).session(session);
      if (!product) {
        throw createError("Product not found", "PRODUCT_NOT_FOUND", 404);
      }

      // Check if already initialized
      if (product.fifoInitialized) {
        throw createError(
          "Product already initialized for FIFO",
          "ALREADY_INITIALIZED",
          400
        );
      }

      // Check if initialization record already exists
      const existingInit = await OpeningStockInitialization.findOne({
        product: productId,
      }).session(session);

      if (existingInit) {
        throw createError(
          "Opening stock already initialized for this product",
          "ALREADY_INITIALIZED",
          400
        );
      }

      // Validate legacy data exists
      if (!product.purchasePrice || product.purchasePrice <= 0) {
        throw createError(
          "Product has no valid legacy purchase price to initialize",
          "NO_LEGACY_PRICE",
          400
        );
      }

      if (!product.stock || product.stock <= 0) {
        throw createError(
          "Product has no stock to initialize",
          "NO_STOCK",
          400
        );
      }

      // Create InventoryLog batch for opening stock
      const inventoryLog = new InventoryLog({
        product: productId,
        quantityAdded: product.stock,
        remainingQty: product.stock, // WHY: Full stock available for FIFO consumption
        purchasePrice: product.purchasePrice,
        supplier: product.supplier || null, // WHY: Use legacy supplier if exists
        note: note || "Opening stock initialization (legacy migration)",
        isOpeningStock: true, // WHY: Mark as opening stock for audit
        manager: new mongoose.Types.ObjectId(userId),
      });

      await inventoryLog.save({ session });

      // Create initialization record
      const initialization = new OpeningStockInitialization({
        product: productId,
        legacyPurchasePrice: product.purchasePrice,
        legacyStock: product.stock,
        inventoryLogBatch: inventoryLog._id,
        initializedBy: new mongoose.Types.ObjectId(userId),
        note: note || null,
      });

      await initialization.save({ session });

      // Mark product as FIFO initialized
      product.fifoInitialized = true;
      await product.save({ session });

      await session.commitTransaction();

      return {
        success: true,
        initialization: {
          productId: productId,
          productName: product.name,
          legacyPurchasePrice: product.purchasePrice,
          legacyStock: product.stock,
          inventoryLogId: inventoryLog._id,
          initializationId: initialization._id,
        },
      };
    } catch (error) {
      await session.abortTransaction();
      throw error;
    } finally {
      session.endSession();
    }
  }

  /**
   * Initialize opening stock for all products with legacy data
   * Batch operation for initial system migration
   *
   * @param {string} userId - User performing the initialization
   * @returns {Promise<Object>} Batch initialization result
   */
  static async initializeAllProducts(userId) {
    if (!userId) {
      throw createError("Missing required field: userId", "VALIDATION_ERROR");
    }

    // Find all products with legacy data that haven't been initialized
    const products = await Product.find({
      fifoInitialized: { $ne: true },
      purchasePrice: { $gt: 0 },
      stock: { $gt: 0 },
    }).lean();

    const results = {
      total: products.length,
      success: 0,
      failed: 0,
      errors: [],
    };

    for (const product of products) {
      try {
        await this.initializeProduct({
          productId: product._id.toString(),
          userId,
          note: "Batch opening stock initialization",
        });
        results.success++;
      } catch (error) {
        results.failed++;
        results.errors.push({
          productId: product._id.toString(),
          productName: product.name,
          error: error.message,
        });
      }
    }

    return results;
  }

  /**
   * Get initialization status for all products
   *
   * @returns {Promise<Object>} Status summary
   */
  static async getInitializationStatus() {
    const [totalProducts, initializedCount, pendingProducts] =
      await Promise.all([
        Product.countDocuments(),
        Product.countDocuments({ fifoInitialized: true }),
        Product.find({
          fifoInitialized: { $ne: true },
          purchasePrice: { $gt: 0 },
          stock: { $gt: 0 },
        })
          .select("_id name purchasePrice stock")
          .lean(),
      ]);

    return {
      totalProducts,
      initializedCount,
      pendingCount: pendingProducts.length,
      pendingProducts: pendingProducts.map((p) => ({
        id: p._id.toString(),
        name: p.name,
        purchasePrice: p.purchasePrice,
        stock: p.stock,
      })),
      isComplete: pendingProducts.length === 0,
    };
  }
}

export default OpeningStockService;
