/**
 * OpeningStockInitialization Model
 *
 * Tracks the one-time initialization of opening stock for products.
 * This converts legacy Product.purchasePrice + stock into FIFO-compatible InventoryLog batches.
 *
 * WHY THIS EXISTS:
 * - Before FIFO, Product.purchasePrice was used directly for cost calculations
 * - After FIFO, InventoryLog is the ONLY source of truth for purchase cost
 * - This model ensures the migration happens ONCE per product and is auditable
 *
 * RULES:
 * - Each product can only have ONE opening stock initialization
 * - Once initialized, Product.purchasePrice is NEVER used for FIFO again
 * - The initialization creates an InventoryLog batch with isOpeningStock=true
 */

import mongoose from "mongoose";

const openingStockInitializationSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: [true, "Product is required"],
      unique: true, // WHY: Only ONE initialization per product allowed
    },
    // Snapshot of legacy data at initialization time
    legacyPurchasePrice: {
      type: Number,
      required: [true, "Legacy purchase price is required"],
      min: [0.01, "Legacy purchase price must be greater than 0"],
    },
    legacyStock: {
      type: Number,
      required: [true, "Legacy stock is required"],
      min: [0, "Legacy stock cannot be negative"],
    },
    // Reference to the created InventoryLog batch
    inventoryLogBatch: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "InventoryLog",
      required: [true, "Inventory log batch reference is required"],
    },
    // Who performed the initialization
    initializedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Initializer is required"],
    },
    // Optional note explaining the initialization
    note: {
      type: String,
      trim: true,
      maxlength: [500, "Note cannot exceed 500 characters"],
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Indexes
openingStockInitializationSchema.index({ product: 1 }, { unique: true });
openingStockInitializationSchema.index({ initializedBy: 1, createdAt: -1 });
openingStockInitializationSchema.index({ createdAt: -1 });

// Export model with hot reload protection
export default mongoose.models.OpeningStockInitialization ||
  mongoose.model(
    "OpeningStockInitialization",
    openingStockInitializationSchema
  );
