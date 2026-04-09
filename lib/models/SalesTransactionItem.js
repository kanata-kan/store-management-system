/**
 * SalesTransactionItem Model
 *
 * Represents a single product sale event (canonical truth).
 * This is the Single Source of Truth for all financial calculations and statistics.
 * Each record represents one product sold in one quantity at one price.
 *
 * ⚠️ CRITICAL - PHASE 5 GOVERNANCE:
 * ==================================
 * This model contains IMMUTABLE financial data.
 *
 * ⚠️ DO NOT MODIFY:
 * - Financial fields (prices, quantities, totals)
 * - Transaction date
 * - Product snapshot
 * - Cashier reference
 * - Source references
 *
 * ⚠️ DO NOT DELETE:
 * - STI records (they are permanent)
 * - Historical financial data
 * - Audit trail records
 *
 * ⚠️ ONLY ALLOWED CHANGES:
 * - Status (active → cancelled/returned)
 * - Cancellation metadata (cancelledBy, cancelledAt, reason)
 * - Invoice link (invoiceId)
 *
 * If correction is needed:
 * - Create cancellation record
 * - Create new sale/order
 * - Both records preserved
 * - Audit trail intact
 *
 * Phase 1: Dual-write only (write-only in this phase)
 */

import mongoose from "mongoose";

const salesTransactionItemSchema = new mongoose.Schema(
  {
    // Identity
    transactionItemId: {
      type: mongoose.Schema.Types.ObjectId,
      default: () => new mongoose.Types.ObjectId(),
      unique: true,
      index: true,
    },
    transactionNumber: {
      type: String,
      required: [true, "Transaction number is required"],
      trim: true,
    },

    // Source Reference (which entry point created this)
    sourceType: {
      type: String,
      enum: ["SALE", "ORDER"],
      required: [true, "Source type is required"],
      index: true,
    },
    sourceId: {
      type: mongoose.Schema.Types.ObjectId,
      required: [true, "Source ID is required"],
      index: true,
    },
    sourceItemIndex: {
      type: Number,
      required: [true, "Source item index is required"],
      default: 0,
      // For Sale: always 0
      // For Order: index of item in Order.items[] array
    },

    // Business Event Data (immutable)
    transactionDate: {
      type: Date,
      required: [true, "Transaction date is required"],
      default: Date.now,
      index: true,
    },
    cashier: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Cashier is required"],
      index: true,
    },

    // Product Snapshot (immutable - historical data)
    productSnapshot: {
      // ⚠️ IDENTITY FIELDS (for aggregations - must be stable)
      productId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Product",
        required: [true, "Product ID is required"],
      },
      categoryId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Category",
        default: null,
      },
      subCategoryId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "SubCategory",
        default: null,
      },
      // ⚠️ DISPLAY FIELDS (for display only - can change)
      name: {
        type: String,
        required: [true, "Product name is required"],
        trim: true,
        maxlength: [100, "Product name cannot exceed 100 characters"],
      },
      brand: {
        type: String,
        trim: true,
        maxlength: [50, "Brand name cannot exceed 50 characters"],
        default: "",
      },
      category: {
        type: String,
        trim: true,
        maxlength: [50, "Category name cannot exceed 50 characters"],
        default: "",
      },
      subCategory: {
        type: String,
        trim: true,
        maxlength: [50, "SubCategory name cannot exceed 50 characters"],
        default: "",
      },
      // ⚠️ DEPRECATED DISPLAY FIELD - DO NOT USE FOR COST CALCULATIONS
      // This stores the Product.purchasePrice at sale time (legacy)
      // ❌ NEVER use for financial calculations
      // ✅ Use costHT field instead (calculated from FIFO batches)
      purchasePrice: {
        type: Number,
        min: [0, "Purchase price cannot be negative"],
        default: 0,
        set: (v) => (v !== null && v !== undefined ? Math.round(Number(v)) : v),
      },
      priceRange: {
        min: {
          type: Number,
          min: [0, "Minimum price cannot be negative"],
          default: null,
          set: (v) =>
            v !== null && v !== undefined ? Math.round(Number(v)) : v,
        },
        max: {
          type: Number,
          min: [0, "Maximum price cannot be negative"],
          default: null,
          set: (v) =>
            v !== null && v !== undefined ? Math.round(Number(v)) : v,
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

    // Financial Data (immutable)
    quantity: {
      type: Number,
      required: [true, "Quantity is required"],
      min: [1, "Quantity must be at least 1"],
    },
    unitPriceHT: {
      type: Number,
      required: [true, "Unit price HT is required"],
      min: [1, "Unit price HT must be at least 1"],
      set: (v) => Math.round(Number(v)), // Convert to integer (no decimals)
    },
    tvaRate: {
      type: Number,
      required: [true, "TVA rate is required"],
      min: [0, "TVA rate cannot be negative"],
      max: [1, "TVA rate cannot exceed 100% (1.0)"],
      default: 0,
    },
    tvaAmount: {
      type: Number,
      required: [true, "TVA amount is required"],
      min: [0, "TVA amount cannot be negative"],
      default: 0,
      set: (v) => Math.round(Number(v)), // Convert to integer (no decimals)
    },
    unitPriceTTC: {
      type: Number,
      required: [true, "Unit price TTC is required"],
      min: [1, "Unit price TTC must be at least 1"],
      set: (v) => Math.round(Number(v)), // Convert to integer (no decimals)
    },
    // Line Totals (calculated)
    lineTotalHT: {
      type: Number,
      required: [true, "Line total HT is required"],
      min: [1, "Line total HT must be at least 1"],
      set: (v) => Math.round(Number(v)), // Convert to integer (no decimals)
    },
    lineTotalTTC: {
      type: Number,
      required: [true, "Line total TTC is required"],
      min: [1, "Line total TTC must be at least 1"],
      set: (v) => Math.round(Number(v)), // Convert to integer (no decimals)
    },
    lineTvaAmount: {
      type: Number,
      required: [true, "Line TVA amount is required"],
      min: [0, "Line TVA amount cannot be negative"],
      set: (v) => Math.round(Number(v)), // Convert to integer (no decimals)
    },
    // 🔒 SSOT: True cost from FIFO batches (InventoryLog)
    // This is calculated at sale time from consumed FIFO batches
    // ✅ Use this for ALL cost/profit calculations
    // ❌ NEVER use productSnapshot.purchasePrice
    costHT: {
      type: Number,
      required: [true, "Cost HT is required"],
      min: [0, "Cost HT cannot be negative"],
      default: 0,
      set: (v) => Math.round(Number(v)), // Convert to integer (no decimals)
    },
    profit: {
      type: Number,
      required: [true, "Profit is required"],
      default: 0,
      set: (v) => Math.round(Number(v)), // Convert to integer (no decimals)
    },

    // Status (mutable - lifecycle)
    status: {
      type: String,
      enum: ["active", "cancelled", "returned"],
      default: "active",
      required: [true, "Status is required"],
      index: true,
    },
    cancelledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    cancelledAt: {
      type: Date,
      default: null,
    },
    cancellationReason: {
      type: String,
      trim: true,
      maxlength: [500, "Cancellation reason cannot exceed 500 characters"],
      default: null,
    },

    // Document Reference (optional)
    invoiceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Invoice",
      default: null,
      index: true,
    },

    // Metadata
    priceOverride: {
      type: Boolean,
      default: false,
      // Indicates if the item was sold outside the product's price range
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Indexes for performance and queries
// For reconciliation
salesTransactionItemSchema.index({ sourceType: 1, sourceId: 1 });

// For statistics queries (future phases)
salesTransactionItemSchema.index({ status: 1, transactionDate: -1 });
salesTransactionItemSchema.index({
  cashier: 1,
  status: 1,
  transactionDate: -1,
});
salesTransactionItemSchema.index({
  "productSnapshot.productId": 1,
  status: 1,
  transactionDate: -1,
});
salesTransactionItemSchema.index({
  "productSnapshot.categoryId": 1,
  status: 1,
  transactionDate: -1,
});

// Pre-save hook: Calculate totals (CRITICAL: async function, no next)
// ✅ Following Mongoose Hooks Pattern from architecture
salesTransactionItemSchema.pre("save", async function () {
  // Calculate totals if not set or if quantity/price changed
  if (
    this.isNew ||
    this.isModified("quantity") ||
    this.isModified("unitPriceHT") ||
    this.isModified("tvaAmount")
  ) {
    this.lineTotalHT = this.quantity * this.unitPriceHT;
    this.lineTvaAmount = this.quantity * this.tvaAmount;
    this.lineTotalTTC = this.quantity * this.unitPriceTTC;
    this.costHT = this.quantity * (this.productSnapshot?.purchasePrice || 0);
    this.profit = this.lineTotalHT - this.costHT;
  }
  // No next() needed - async function returns Promise automatically
});

// Pre-validate hook: Validate required fields (CRITICAL: async function, no next)
salesTransactionItemSchema.pre("validate", async function () {
  if (!this.productSnapshot?.productId) {
    throw new Error("Product snapshot productId is required");
  }
  // No next() needed
});

// Export model with hot reload protection
export default mongoose.models.SalesTransactionItem ||
  mongoose.model("SalesTransactionItem", salesTransactionItemSchema);
