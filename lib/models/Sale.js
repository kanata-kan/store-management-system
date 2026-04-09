/**
 * Sale Model
 *
 * Represents a sale transaction.
 * Records product sales with quantity, price, and cashier information.
 */

import mongoose from "mongoose";

const saleSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: [true, "Product is required"],
    },
    quantity: {
      type: Number,
      required: [true, "Quantity is required"],
      min: [1, "Quantity must be at least 1"],
    },
    // TVA System - Financial fields (Sale is single source of truth for money)
    // ⚠️ sellingPrice is now virtual only (points to sellingPriceHT) - for backward compatibility
    sellingPriceHT: {
      type: Number,
      required: [true, "Selling price HT is required"],
      min: [1, "Selling price HT must be at least 1"],
      set: (v) => Math.round(Number(v)), // Convert to integer (no decimals)
    },
    tvaRate: {
      type: Number,
      required: [true, "TVA rate is required"],
      min: [0, "TVA rate cannot be negative"],
      max: [1, "TVA rate cannot exceed 100% (1.0)"],
      default: 0, // Default to 0 for sales without TVA (backward compatibility)
    },
    tvaAmount: {
      type: Number,
      required: [true, "TVA amount is required"],
      min: [0, "TVA amount cannot be negative"],
      default: 0, // Default to 0 for sales without TVA
      set: (v) => Math.round(Number(v)), // Convert to integer (no decimals)
    },
    sellingPriceTTC: {
      type: Number,
      required: [true, "Selling price TTC is required"],
      min: [1, "Selling price TTC must be at least 1"],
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
    priceOverride: {
      type: Boolean,
      default: false,
      // Indicates if the sale was made outside the product's price range
      // Only managers can override price range restrictions
    },
    // Phase 1: Product snapshot for historical data integrity
    // Optional for backward compatibility with existing sales
    productSnapshot: {
      // 🔒 REFERENCE-FIRST: Primary identifiers for invoices
      reference: {
        type: String,
        trim: true,
        uppercase: true,
        maxlength: [50, "Reference cannot exceed 50 characters"],
      },
      designation: {
        type: String,
        trim: true,
        maxlength: [150, "Designation cannot exceed 150 characters"],
      },
      // ⚠️ IDENTITY FIELDS (for aggregations - must be stable)
      productId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Product",
        // Not required for backward compatibility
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
      // TODO: Legacy cleanup - remove name field after full migration to reference-first
      // ⚠️ DISPLAY FIELDS (for display only - can change)
      name: {
        type: String,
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
      // ⚠️ DEPRECATED - DO NOT USE FOR COST CALCULATIONS
      // This stores the Product.purchasePrice at sale time (legacy)
      // ❌ NEVER use for financial calculations
      // ✅ Use SalesTransactionItem.costHT instead (from FIFO)
      purchasePrice: {
        type: Number,
        min: [0, "Purchase price cannot be negative"],
        set: (v) => (v !== null && v !== undefined ? Math.round(Number(v)) : v), // Convert to integer
      },
      priceRange: {
        min: {
          type: Number,
          min: [0, "Minimum price cannot be negative"],
          set: (v) =>
            v !== null && v !== undefined ? Math.round(Number(v)) : v, // Convert to integer
        },
        max: {
          type: Number,
          min: [0, "Maximum price cannot be negative"],
          set: (v) =>
            v !== null && v !== undefined ? Math.round(Number(v)) : v, // Convert to integer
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
    cashier: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Cashier is required"],
    },
    status: {
      type: String,
      enum: ["active", "cancelled", "returned"],
      default: "active",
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
    // Phase 1: Reference to SalesTransactionItem (optional for backward compatibility)
    transactionItemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SalesTransactionItem",
      default: null,
      index: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Virtual: sellingPrice (temporary - for backward compatibility)
// ⚠️ Points to sellingPriceHT. Old code should be updated to use sellingPriceHT directly.
saleSchema.virtual("sellingPrice").get(function () {
  return this.sellingPriceHT || 0;
});

// Virtual: totalAmount (for backward compatibility - uses HT)
// ⚠️ Old virtual kept for compatibility, but should use totalAmountHT or totalAmountTTC explicitly
saleSchema.virtual("totalAmount").get(function () {
  return this.quantity * (this.sellingPriceHT || 0);
});

// TVA System - Virtuals for financial calculations
// Total amount without tax (HT)
saleSchema.virtual("totalAmountHT").get(function () {
  return this.quantity * this.sellingPriceHT;
});

// Total amount with tax (TTC)
saleSchema.virtual("totalAmountTTC").get(function () {
  return this.quantity * this.sellingPriceTTC;
});

// Total TVA amount for the sale
saleSchema.virtual("totalTvaAmount").get(function () {
  return this.quantity * this.tvaAmount;
});

// Compound indexes for performance
saleSchema.index({ product: 1, createdAt: -1 }); // Product sales history
saleSchema.index({ cashier: 1, createdAt: -1 }); // Cashier sales
saleSchema.index({ createdAt: -1 }); // Recent sales
saleSchema.index({ createdAt: 1 }); // Date range queries
saleSchema.index({ status: 1, createdAt: -1 }); // Filter by status
saleSchema.index({ cashier: 1, status: 1, createdAt: -1 }); // Cashier sales by status

// Phase 1: Indexes for productSnapshot (identity-based aggregations)
saleSchema.index({ "productSnapshot.productId": 1, status: 1, createdAt: -1 }); // Product aggregations
saleSchema.index({ "productSnapshot.categoryId": 1, status: 1, createdAt: -1 }); // Category aggregations
saleSchema.index({
  "productSnapshot.subCategoryId": 1,
  status: 1,
  createdAt: -1,
}); // SubCategory aggregations

// Export model with hot reload protection
export default mongoose.models.Sale || mongoose.model("Sale", saleSchema);
