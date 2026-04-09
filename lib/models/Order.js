/**
 * Order Model
 *
 * Represents a multi-product business transaction (order).
 * Contains multiple order items, each representing one product with quantity and pricing.
 * Replaces the single-product Sale model for multi-product transactions.
 */

import mongoose from "mongoose";

// OrderItem Schema (embedded in Order)
const orderItemSchema = new mongoose.Schema(
  {
    // Product Reference (for current data - stock validation, etc.)
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: [true, "Product ID is required"],
    },
    // Product Snapshot (immutable historical data)
    productSnapshot: {
      // 🔒 REFERENCE-FIRST: reference is the primary identifier
      reference: {
        type: String,
        trim: true,
        uppercase: true,
        maxlength: [50, "Reference cannot exceed 50 characters"],
      },
      // 🔒 DESIGNATION: Primary product description for invoices
      designation: {
        type: String,
        trim: true,
        maxlength: [150, "Designation cannot exceed 150 characters"],
      },
      // ⚠️ IDENTITY FIELDS (for aggregations - must be stable)
      productId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Product",
        required: true,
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
      },
      category: {
        type: String,
        trim: true,
        maxlength: [50, "Category name cannot exceed 50 characters"],
      },
      subCategory: {
        type: String,
        trim: true,
        maxlength: [50, "SubCategory name cannot exceed 50 characters"],
      },
      // Model field for display name generation
      model: {
        type: String,
        trim: true,
        maxlength: [50, "Model cannot exceed 50 characters"],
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
      // ⚠️ BUSINESS FIELDS (for historical accuracy)
      purchasePrice: {
        type: Number,
        min: [0, "Purchase price cannot be negative"],
        set: (v) => (v !== null && v !== undefined ? Math.round(Number(v)) : v),
      },
      priceRange: {
        min: {
          type: Number,
          min: [0, "Minimum price cannot be negative"],
          set: (v) =>
            v !== null && v !== undefined ? Math.round(Number(v)) : v,
        },
        max: {
          type: Number,
          min: [0, "Maximum price cannot be negative"],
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
    // Quantity & Pricing
    quantity: {
      type: Number,
      required: [true, "Quantity is required"],
      min: [1, "Quantity must be at least 1"],
    },
    // TVA System - Financial fields per item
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
    // Price Override Tracking
    priceOverride: {
      type: Boolean,
      default: false,
      // Indicates if the item was sold outside the product's price range
      // Only managers can override price range restrictions
    },
    // Serial Number for Warranty Tracking
    serialNumber: {
      type: String,
      trim: true,
      maxlength: [100, "Serial number cannot exceed 100 characters"],
      default: null,
      // Optional: Only for products with warranty
    },
  },
  { _id: false }
);

// Order Schema
const orderSchema = new mongoose.Schema(
  {
    // Identity
    orderNumber: {
      type: String,
      required: [true, "Order number is required"],
      unique: true,
      trim: true,
      index: true,
    },
    // Items (embedded documents)
    items: {
      type: [orderItemSchema],
      required: [true, "Order items are required"],
      validate: {
        validator: function (items) {
          return items && items.length > 0;
        },
        message: "Order must have at least one item",
      },
    },
    // Financial Totals (calculated from items)
    subtotalHT: {
      type: Number,
      required: [true, "Subtotal HT is required"],
      min: [0, "Subtotal HT cannot be negative"],
      set: (v) => Math.round(Number(v)), // Convert to integer (no decimals)
    },
    totalTvaAmount: {
      type: Number,
      required: [true, "Total TVA amount is required"],
      min: [0, "Total TVA amount cannot be negative"],
      default: 0,
      set: (v) => Math.round(Number(v)), // Convert to integer (no decimals)
    },
    totalAmountTTC: {
      type: Number,
      required: [true, "Total amount TTC is required"],
      min: [0, "Total amount TTC cannot be negative"],
      set: (v) => Math.round(Number(v)), // Convert to integer (no decimals)
    },
    // Document System - Document creation decision (independent of TVA)
    saleDocumentType: {
      type: String,
      enum: ["NONE", "RECEIPT", "INVOICE"],
      default: "NONE",
      required: [true, "Sale document type is required"],
      // "NONE" = no document (quick sale)
      // "RECEIPT" = Bon de vente / Reçu (document without TVA)
      // "INVOICE" = Facture (legal invoice, may have TVA)
    },
    // Phase 1: Customer (optional, for invoice) - supports both PERSON and COMPANY
    // All fields optional for backward compatibility
    customer: {
      // Customer type discriminator
      type: {
        type: String,
        enum: ["PERSON", "COMPANY"],
        default: "PERSON", // Default for existing data
        required: false, // Optional during transition
      },
      // PERSON fields (when type = "PERSON")
      name: {
        type: String,
        trim: true,
        maxlength: [100, "Customer name cannot exceed 100 characters"],
        default: null,
      },
      phone: {
        type: String,
        trim: true,
        maxlength: [20, "Phone number cannot exceed 20 characters"],
        default: null,
      },
      email: {
        type: String,
        required: false,
        trim: true,
        lowercase: true,
        maxlength: [100, "Email cannot exceed 100 characters"],
        default: null,
      },
      // COMPANY fields (when type = "COMPANY")
      companyName: {
        type: String,
        required: false, // Will be required in Phase 2 when TVA enabled
        trim: true,
        maxlength: [200, "Company name cannot exceed 200 characters"],
        default: null,
      },
      legalIdentifier: {
        type: String,
        required: false, // Will be required in Phase 2 when TVA enabled
        trim: true,
        maxlength: [50, "Legal identifier cannot exceed 50 characters"],
        default: null,
        // Can be ICE, VAT ID, RC, etc. depending on country
      },
      companyAddress: {
        street: {
          type: String,
          required: false,
          trim: true,
          maxlength: [200, "Street address cannot exceed 200 characters"],
          default: null,
        },
        city: {
          type: String,
          required: false,
          trim: true,
          maxlength: [100, "City cannot exceed 100 characters"],
          default: null,
        },
        postalCode: {
          type: String,
          required: false,
          trim: true,
          maxlength: [20, "Postal code cannot exceed 20 characters"],
          default: null,
        },
        country: {
          type: String,
          required: false,
          trim: true,
          maxlength: [100, "Country cannot exceed 100 characters"],
          default: null,
        },
      },
      // Contact person (optional, for company customers)
      contactPerson: {
        name: {
          type: String,
          required: false,
          trim: true,
          maxlength: [100, "Contact person name cannot exceed 100 characters"],
          default: null,
        },
        phone: {
          type: String,
          required: false,
          trim: true,
          maxlength: [20, "Contact person phone cannot exceed 20 characters"],
          default: null,
        },
        email: {
          type: String,
          required: false,
          trim: true,
          lowercase: true,
          maxlength: [100, "Contact person email cannot exceed 100 characters"],
          default: null,
        },
      },
    },
    // Staff
    cashier: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Cashier is required"],
      index: true,
    },
    // Status
    status: {
      type: String,
      enum: ["active", "cancelled", "returned"],
      default: "active",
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
    // Relationships
    invoice: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Invoice",
      default: null,
      // Index defined below with orderSchema.index()
    },
    // Phase 1: References to SalesTransactionItem records (optional for backward compatibility)
    transactionItemIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "SalesTransactionItem",
      },
    ],
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Virtual: Check if order has TVA
orderSchema.virtual("hasTVA").get(function () {
  return (this.totalTvaAmount || 0) > 0;
});

// Virtual: Item count (for convenience)
orderSchema.virtual("itemCount").get(function () {
  return this.items ? this.items.length : 0;
});

// Virtual: Total quantity (sum of all item quantities)
orderSchema.virtual("totalQuantity").get(function () {
  if (!this.items || !Array.isArray(this.items)) {
    return 0;
  }
  return this.items.reduce((sum, item) => sum + (item.quantity || 0), 0);
});

// Compound indexes for performance
orderSchema.index({ cashier: 1, createdAt: -1 }); // Cashier orders
orderSchema.index({ status: 1, createdAt: -1 }); // Status filter
orderSchema.index({ createdAt: -1 }); // Recent orders
orderSchema.index({ createdAt: 1 }); // Date range queries
orderSchema.index({ cashier: 1, status: 1, createdAt: -1 }); // Cashier orders by status
orderSchema.index({ invoice: 1 }); // Link to invoice

// Indexes for productSnapshot (identity-based aggregations)
orderSchema.index({
  "items.productSnapshot.productId": 1,
  status: 1,
  createdAt: -1,
}); // Product aggregations
orderSchema.index({
  "items.productSnapshot.categoryId": 1,
  status: 1,
  createdAt: -1,
}); // Category aggregations
orderSchema.index({
  "items.productSnapshot.subCategoryId": 1,
  status: 1,
  createdAt: -1,
}); // SubCategory aggregations

// Pre-save hook: Calculate totals from items (if not already set)
// ✅ Using async function (no next) for transaction compatibility
orderSchema.pre("save", async function () {
  if (this.isNew || this.isModified("items")) {
    // Calculate totals from items
    let subtotalHT = 0;
    let totalTvaAmount = 0;
    let totalAmountTTC = 0;

    if (this.items && Array.isArray(this.items)) {
      this.items.forEach((item) => {
        subtotalHT += item.lineTotalHT || 0;
        totalTvaAmount += item.lineTvaAmount || 0;
        totalAmountTTC += item.lineTotalTTC || 0;
      });
    }

    // Update totals (only if not already set or if items changed)
    if (this.isNew || this.isModified("items")) {
      this.subtotalHT = subtotalHT;
      this.totalTvaAmount = totalTvaAmount;
      this.totalAmountTTC = totalAmountTTC;
    }
  }
  // No next() needed - async function returns Promise automatically
});

// Export model with hot reload protection
export default mongoose.models.Order || mongoose.model("Order", orderSchema);
