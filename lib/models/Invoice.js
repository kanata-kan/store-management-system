/**
 * Invoice Model
 *
 * Represents an invoice document generated from a sale.
 * Contains immutable snapshot data of customer, products, and warranty information.
 * Phase 1: Model structure only (no business logic)
 */

import mongoose from "mongoose";

const invoiceItemSchema = new mongoose.Schema(
  {
    productSnapshot: {
      // 🔒 REFERENCE-FIRST: reference is the primary identifier for invoices
      reference: {
        type: String,
        trim: true,
        uppercase: true,
      },
      // 🔒 DESIGNATION: Primary product description for invoices
      designation: {
        type: String,
        trim: true,
      },
      // SECONDARY: Legacy fields for backward compatibility
      name: {
        type: String,
        required: [true, "Product name is required"],
        trim: true,
      },
      brand: {
        type: String,
        required: [true, "Brand name is required"],
        trim: true,
      },
      category: {
        type: String,
        trim: true,
      },
      subCategory: {
        type: String,
        trim: true,
      },
      model: {
        type: String,
        trim: true,
      },
      color: {
        type: String,
        trim: true,
      },
      capacity: {
        type: String,
        trim: true,
      },
    },
    quantity: {
      type: Number,
      required: [true, "Quantity is required"],
      min: [1, "Quantity must be at least 1"],
    },
    // TVA System - HT/TTC breakdown (clear separation)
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
      // TVA amount for this item (unitPriceHT * tvaRate * quantity)
      set: (v) => Math.round(Number(v)), // Convert to integer (no decimals)
    },
    totalPriceHT: {
      type: Number,
      required: [true, "Total price HT is required"],
      min: [1, "Total price HT must be at least 1"],
      // Total HT (unitPriceHT * quantity)
      set: (v) => Math.round(Number(v)), // Convert to integer (no decimals)
    },
    totalPriceTTC: {
      type: Number,
      required: [true, "Total price TTC is required"],
      min: [1, "Total price TTC must be at least 1"],
      // Total TTC (totalPriceHT + tvaAmount)
      set: (v) => Math.round(Number(v)), // Convert to integer (no decimals)
    },
    // ⚠️ DEPRECATED: Backward compatibility (maps to HT values)
    unitPrice: {
      type: Number,
      min: [1, "Unit price must be at least 1"],
      default: function () {
        return this.unitPriceHT || 0;
      },
      set: (v) => Math.round(Number(v)), // Convert to integer (no decimals)
    },
    totalPrice: {
      type: Number,
      min: [1, "Total price must be at least 1"],
      default: function () {
        return this.totalPriceHT || 0;
      },
      set: (v) => Math.round(Number(v)), // Convert to integer (no decimals)
    },
    warranty: {
      hasWarranty: {
        type: Boolean,
        default: false,
      },
      durationMonths: {
        type: Number,
        min: [1, "Warranty duration must be at least 1 month"],
        default: null,
      },
      startDate: {
        type: Date,
        default: null,
      },
      expirationDate: {
        type: Date,
        default: null,
      },
      // Serial number for warranty tracking
      serialNumber: {
        type: String,
        trim: true,
        maxlength: [100, "Serial number cannot exceed 100 characters"],
        default: null,
      },
    },
  },
  { _id: false }
);

const invoiceSchema = new mongoose.Schema(
  {
    invoiceNumber: {
      type: String,
      required: [true, "Invoice number is required"],
      unique: true,
      trim: true,
    },
    // Order reference (new - for multi-product orders)
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      default: null,
      // Not required for backward compatibility with Sale-based invoices
    },
    // Sale reference (legacy - for backward compatibility)
    sale: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Sale",
      default: null,
      // Not required for backward compatibility - can be null for Order-based invoices
    },
    // Phase 1: Customer snapshot (supports both PERSON and COMPANY)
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
        required: false, // Optional - can create invoices without customer info
        trim: true,
        maxlength: [100, "Customer name cannot exceed 100 characters"],
        default: null, // No default - null means customer info not provided
      },
      phone: {
        type: String,
        required: false, // Optional - can create invoices without customer info
        trim: true,
        maxlength: [20, "Phone number cannot exceed 20 characters"],
        default: null, // No default - null means customer info not provided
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
    items: {
      type: [invoiceItemSchema],
      required: [true, "Invoice items are required"],
      validate: {
        validator: function (items) {
          return items && items.length > 0;
        },
        message: "Invoice must have at least one item",
      },
    },
    // Document System - Document type and title
    documentType: {
      type: String,
      enum: ["RECEIPT", "INVOICE"],
      required: [true, "Document type is required"],
      // "RECEIPT" = Bon de vente / Reçu
      // "INVOICE" = Facture (legal invoice)
    },
    documentTitle: {
      type: String,
      enum: ["FACTURE", "FACTURE SANS TVA", "BON DE VENTE"],
      required: [true, "Document title is required"],
      // "FACTURE" = Has TVA
      // "FACTURE SANS TVA" = Invoice without TVA
      // "BON DE VENTE" = Receipt
    },
    // Financial fields (clarified HT/TTC separation)
    subtotal: {
      type: Number,
      required: [true, "Subtotal is required"],
      min: [0, "Subtotal cannot be negative"],
      // HT total (sum of all items HT)
      set: (v) => Math.round(Number(v)), // Convert to integer (no decimals)
    },
    tvaAmount: {
      type: Number,
      required: [true, "TVA amount is required"],
      min: [0, "TVA amount cannot be negative"],
      default: 0,
      // Total TVA (sum of all items TVA), 0 if no TVA
      set: (v) => Math.round(Number(v)), // Convert to integer (no decimals)
    },
    totalAmount: {
      type: Number,
      required: [true, "Total amount is required"],
      min: [0, "Total amount cannot be negative"],
      // TTC total (subtotal + tvaAmount)
      // Equals subtotal if tvaAmount = 0
      set: (v) => Math.round(Number(v)), // Convert to integer (no decimals)
    },
    cashier: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Cashier is required"],
      // Index defined below with compound indexes
    },
    status: {
      type: String,
      enum: ["active", "cancelled", "returned", "paid"],
      default: "active",
      // Index defined below with compound indexes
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
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Validate that either order or sale is provided (but not both)
// ✅ Using async function (no next) for transaction compatibility
invoiceSchema.pre("validate", async function () {
  const hasOrder = this.order != null;
  const hasSale = this.sale != null;

  if (!hasOrder && !hasSale) {
    throw new Error("Invoice must reference either an order or a sale");
  }

  if (hasOrder && hasSale) {
    throw new Error("Invoice cannot reference both an order and a sale");
  }

  // No next() needed - async function returns Promise automatically
});

// Indexes for performance (as per architecture document)
// Note: invoiceNumber index is automatically created by unique: true constraint
invoiceSchema.index({ order: 1 }); // Link to order (new)
invoiceSchema.index({ sale: 1 }); // Link to sale (legacy, for backward compatibility)
invoiceSchema.index({ "customer.name": "text" }); // Text search (PERSON)
invoiceSchema.index({ "customer.phone": 1 }); // Phone search
invoiceSchema.index({ "customer.type": 1 }); // Customer type filter (PERSON/COMPANY)
invoiceSchema.index({ "customer.companyName": "text" }); // Company name search
invoiceSchema.index({ "customer.legalIdentifier": 1 }); // Legal identifier search
invoiceSchema.index({ cashier: 1, createdAt: -1 }); // Cashier invoices
invoiceSchema.index({ status: 1, createdAt: -1 }); // Status filter
invoiceSchema.index({ createdAt: -1 }); // Recent invoices
invoiceSchema.index({ createdAt: 1 }); // Date range queries
invoiceSchema.index({ "items.warranty.expirationDate": 1 }); // Warranty queries
invoiceSchema.index({
  "items.warranty.hasWarranty": 1,
  "items.warranty.expirationDate": 1,
}); // Warranty filter

// TVA System - Virtuals
/**
 * Check if invoice has TVA
 * @returns {boolean} True if TVA amount > 0
 */
invoiceSchema.virtual("hasTVA").get(function () {
  return (this.tvaAmount || 0) > 0;
});

// Phase 3: Warranty Virtual Fields (computed dynamically, not stored)
/**
 * Check if invoice has any warranty
 * @returns {boolean} True if at least one item has warranty
 */
invoiceSchema.virtual("hasWarranty").get(function () {
  if (!this.items || !Array.isArray(this.items) || this.items.length === 0) {
    return false;
  }
  return this.items.some((item) => item.warranty?.hasWarranty === true);
});

/**
 * Check if invoice has any active warranty
 * @returns {boolean} True if at least one item has active (not expired) warranty
 */
invoiceSchema.virtual("hasActiveWarranty").get(function () {
  if (!this.items || !Array.isArray(this.items) || this.items.length === 0) {
    return false;
  }
  const now = new Date();
  const nowDateOnly = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  );

  return this.items.some((item) => {
    const warranty = item.warranty;
    if (!warranty?.hasWarranty || !warranty.expirationDate) {
      return false;
    }
    const expirationDate = new Date(warranty.expirationDate);
    const expirationDateOnly = new Date(
      expirationDate.getFullYear(),
      expirationDate.getMonth(),
      expirationDate.getDate()
    );
    return expirationDateOnly >= nowDateOnly;
  });
});

/**
 * Check if invoice has any expired warranty
 * @returns {boolean} True if at least one item has expired warranty
 */
invoiceSchema.virtual("hasExpiredWarranty").get(function () {
  if (!this.items || !Array.isArray(this.items) || this.items.length === 0) {
    return false;
  }
  const now = new Date();
  const nowDateOnly = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  );

  return this.items.some((item) => {
    const warranty = item.warranty;
    if (!warranty?.hasWarranty || !warranty.expirationDate) {
      return false;
    }
    const expirationDate = new Date(warranty.expirationDate);
    const expirationDateOnly = new Date(
      expirationDate.getFullYear(),
      expirationDate.getMonth(),
      expirationDate.getDate()
    );
    return expirationDateOnly < nowDateOnly;
  });
});

/**
 * Check if warranty is expiring soon
 * @param {number} days - Number of days threshold (default: 7)
 * @returns {boolean} True if any warranty expires within the specified days
 */
invoiceSchema.virtual("warrantyExpiringSoon").get(function () {
  const days = 7; // Default threshold
  if (!this.items || !Array.isArray(this.items) || this.items.length === 0) {
    return false;
  }
  const now = new Date();
  const threshold = new Date();
  threshold.setDate(now.getDate() + days);
  const nowDateOnly = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  );
  const thresholdDateOnly = new Date(
    threshold.getFullYear(),
    threshold.getMonth(),
    threshold.getDate()
  );

  return this.items.some((item) => {
    const warranty = item.warranty;
    if (!warranty?.hasWarranty || !warranty.expirationDate) {
      return false;
    }
    const expirationDate = new Date(warranty.expirationDate);
    const expirationDateOnly = new Date(
      expirationDate.getFullYear(),
      expirationDate.getMonth(),
      expirationDate.getDate()
    );
    // Expiring soon: not expired yet, but expires within threshold
    return (
      expirationDateOnly >= nowDateOnly &&
      expirationDateOnly <= thresholdDateOnly
    );
  });
});

// Export model with hot reload protection
export default mongoose.models.Invoice ||
  mongoose.model("Invoice", invoiceSchema);
