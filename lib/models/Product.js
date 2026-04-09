/**
 * Product Model
 *
 * Represents a product in the inventory system.
 * Includes all product information, stock management, and relationships.
 *
 * 🔒 SSOT LOCKDOWN (Phase 6):
 * ===========================
 *
 * ❌ FROZEN FIELDS (do not use):
 *   - purchasePrice: Cost comes from InventoryLog batches ONLY
 *   - supplier: Supplier is per-batch in InventoryLog
 *
 * ⚠️ CACHED FIELD (read-only derived):
 *   - stock: CACHED value computed from Σ(InventoryLog.remainingQty)
 *     - Updated ONLY via ProductService.adjustStock()
 *     - NEVER write directly to this field
 *     - Use StatisticsService.reconcileStock() to verify/sync
 *
 * ✅ SINGLE SOURCE OF TRUTH:
 *   - Stock quantity: InventoryLog.remainingQty (FIFO batches)
 *   - Cost: InventoryLog.purchasePrice (FIFO batches)
 *   - Product.stock is a CACHE for performance only
 */

import mongoose from "mongoose";

const productSchema = new mongoose.Schema(
  {
    // 🔒 FROZEN FIELD - @DEPRECATED
    // Product name is now DERIVED (displayName virtual)
    // This field remains for backward compatibility only
    // New products should rely on displayName = Brand + Model + Specs
    // 📅 Will become optional in next version
    name: {
      type: String,
      required: [true, "Product name is required"], // TODO: Make optional after migration
      trim: true,
      minlength: [2, "Product name must be at least 2 characters"],
      maxlength: [100, "Product name cannot exceed 100 characters"],
    },
    // 🔒 REFERENCE-FIRST: Product Reference (Manufacturer Reference) - SINGLE SOURCE OF TRUTH
    // This is the PRIMARY identifier for all operations: search, invoices, stock, POS
    // NON-NEGOTIABLE: No product may exist without a valid reference
    // NOTE: SKU was removed - reference is the only commercial identifier
    reference: {
      type: String,
      required: [true, "Product reference is required"],
      unique: true,
      index: true,
      trim: true,
    },
    brand: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Brand",
      required: [true, "Brand is required"],
      index: true,
    },
    subCategory: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SubCategory",
      required: [true, "SubCategory is required"],
    },
    // 🔒 FROZEN FIELD - DO NOT USE
    // @DEPRECATED: Supplier now belongs to InventoryLog (batch-level) for FIFO architecture
    // ❌ This field is NEVER written to (blocked in ProductService, InventoryService)
    // ❌ This field is NEVER read from for business logic
    // 📅 Scheduled for removal in next major version
    supplier: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Supplier",
      required: false,
      index: true,
    },
    // 🔒 FROZEN FIELD - DO NOT USE
    // @DEPRECATED: Purchase price now belongs to InventoryLog (batch-level) for FIFO architecture
    // ❌ This field is NEVER written to (blocked in ProductService, InventoryService)
    // ❌ This field is NEVER read from for cost calculations
    // ✅ Cost source: InventoryLog.purchasePrice (FIFO batches)
    // 📅 Scheduled for removal in next major version
    purchasePrice: {
      type: Number,
      required: false,
      min: [1, "Purchase price must be at least 1"],
      set: (v) => (v !== null && v !== undefined ? Math.round(Number(v)) : v),
    },
    // WHY: Track if this product has FIFO batches (inventory logs)
    // Default: true - all new products are considered FIFO-ready
    // Products without inventory logs simply have 0 stock
    fifoInitialized: {
      type: Boolean,
      default: true,
    },
    priceRange: {
      min: {
        type: Number,
        required: false, // Optional for backward compatibility
        min: [1, "Minimum selling price must be at least 1"],
        set: (v) => (v !== null && v !== undefined ? Math.round(Number(v)) : v), // Convert to integer
      },
      max: {
        type: Number,
        required: false, // Optional for backward compatibility
        min: [1, "Maximum selling price must be at least 1"],
        set: (v) => (v !== null && v !== undefined ? Math.round(Number(v)) : v), // Convert to integer
      },
    },
    // ⚠️ CACHED FIELD - DO NOT WRITE DIRECTLY
    // This is a performance cache of Σ(InventoryLog.remainingQty)
    // Updated ONLY via ProductService.adjustStock()
    // Verify with StatisticsService.reconcileStock()
    stock: {
      type: Number,
      required: [true, "Stock is required"],
      min: [0, "Stock cannot be negative"],
      default: 0,
    },
    lowStockThreshold: {
      type: Number,
      required: [true, "Low stock threshold is required"],
      min: [0, "Low stock threshold cannot be negative"],
      default: 3,
    },
    specs: {
      // 🔒 DESIGNATION: The ONLY commercial name used everywhere
      // This is the official product description for invoices, UI, and legal documents
      // NON-NEGOTIABLE: Required for all products
      // Example: "Galaxy S24 Ultra 256GB Noir", "Smart TV 55\" 4K HDR"
      designation: {
        type: String,
        required: [
          true,
          "Product designation is required - this is the commercial name",
        ],
        trim: true,
        minlength: [3, "Designation must be at least 3 characters"],
        maxlength: [150, "Designation cannot exceed 150 characters"],
      },
      // ⚠️ DEPRECATED: Use designation instead. Kept for backward compatibility.
      // TODO: Remove in next major version after full migration
      model: {
        type: String,
        trim: true,
        maxlength: [50, "Model name cannot exceed 50 characters"],
      },
      color: {
        type: String,
        trim: true,
        maxlength: [30, "Color cannot exceed 30 characters"],
      },
      capacity: {
        type: String,
        trim: true,
        maxlength: [50, "Capacity cannot exceed 50 characters"],
      },
      size: {
        type: String,
        trim: true,
        maxlength: [50, "Size cannot exceed 50 characters"],
      },
      attributes: {
        type: mongoose.Schema.Types.Mixed,
        default: {},
      },
    },
    warranty: {
      enabled: {
        type: Boolean,
        default: false,
      },
      durationMonths: {
        type: Number,
        min: [1, "Warranty duration must be at least 1 month"],
        default: null,
      },
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Virtual for low stock status
productSchema.virtual("isLowStock").get(function () {
  return this.stock <= this.lowStockThreshold;
});

// 🔒 REFERENCE-FIRST: Virtual for display name (DERIVED - not stored)
// Format: "Brand Designation" - NO FALLBACK to legacy fields
// designation is now REQUIRED, so fallback logic is removed
productSchema.virtual("displayName").get(function () {
  const parts = [];

  // 1. Brand name (if populated)
  if (this.brand?.name) {
    parts.push(this.brand.name);
  }

  // 2. Designation (REQUIRED - no fallback)
  // 🔒 ENFORCEMENT: designation is now mandatory
  if (this.specs?.designation) {
    parts.push(this.specs.designation);
  }

  // Return computed name or reference as absolute fallback
  // NOTE: With required designation, this fallback should rarely trigger
  if (parts.length > 0) {
    return parts.join(" ");
  }
  // 🔒 REFERENCE-FIRST: reference is always available (required field)
  return this.reference;
});

// Virtual for pricing status
productSchema.virtual("hasPricing").get(function () {
  return !!(this.priceRange?.min && this.priceRange?.max);
});

// Virtual for suggested selling price (calculated automatically)
productSchema.virtual("priceRange.suggested").get(function () {
  // Only calculate if priceRange exists with both min and max
  if (!this.priceRange?.min || !this.priceRange?.max) {
    return undefined;
  }

  // Calculate midpoint (average of min and max)
  const suggested = (this.priceRange.min + this.priceRange.max) / 2;

  // Round to 2 decimal places
  return Math.round(suggested * 100) / 100;
});

// Indexes for performance
// 🔒 REFERENCE-FIRST: Text search prioritizes reference and designation
productSchema.index({
  reference: "text",
  "specs.designation": "text",
  name: "text",
  "specs.model": "text",
}); // Text search (reference + designation + name + model)
// Note: reference index is already created by unique: true in schema definition
productSchema.index({ brand: 1, stock: 1 }); // Brand and stock queries
productSchema.index({ subCategory: 1 }); // SubCategory queries
productSchema.index({ stock: 1 }); // Low stock queries
productSchema.index({ createdAt: -1 }); // Recent products
productSchema.index({ "priceRange.min": 1 }); // Non-priced products query

// 🔒 REFERENCE-FIRST ENFORCEMENT: Validate critical fields before saving
productSchema.pre("save", function () {
  // 🔒 NON-NEGOTIABLE: reference is mandatory
  if (!this.reference || this.reference.trim().length < 3) {
    throw new Error(
      "Product reference is mandatory and must be at least 3 characters"
    );
  }

  // 🔒 NON-NEGOTIABLE: designation is mandatory
  if (!this.specs?.designation || this.specs.designation.trim().length < 3) {
    throw new Error(
      "Product designation is mandatory and must be at least 3 characters"
    );
  }

  // Skip priceRange validation if not set
  if (!this.priceRange || (!this.priceRange.min && !this.priceRange.max)) {
    return;
  }

  // If priceRange is set, both min and max must be present
  if (!this.priceRange.min || !this.priceRange.max) {
    throw new Error(
      "Both minimum and maximum prices are required when setting price range"
    );
  }

  // Validate: min must be >= purchasePrice (only if purchasePrice exists - legacy check)
  // WHY: For new FIFO products, purchasePrice may not exist on Product
  if (this.purchasePrice && this.priceRange.min < this.purchasePrice) {
    throw new Error(
      "Minimum selling price must be greater than or equal to purchase price"
    );
  }

  // Validate: max must be >= min
  if (this.priceRange.max < this.priceRange.min) {
    throw new Error(
      "Maximum selling price must be greater than or equal to minimum selling price"
    );
  }
});

// Prevent deletion if product has sales
productSchema.pre(
  "deleteOne",
  { document: true, query: false },
  async function () {
    const Sale = mongoose.model("Sale");
    const saleCount = await Sale.countDocuments({ product: this._id });
    if (saleCount > 0) {
      throw new Error("Cannot delete product with sales history");
    }
  }
);

// Export model with hot reload protection
export default mongoose.models.Product ||
  mongoose.model("Product", productSchema);
