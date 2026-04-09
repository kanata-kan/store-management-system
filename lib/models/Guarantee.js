/**
 * Guarantee Model
 *
 * Represents a warranty/guarantee document generated from a sale.
 * Contains product warranty information WITHOUT financial data.
 * Linked to Sale via saleId (same as Invoice).
 *
 * ARCHITECTURAL DECISION:
 * - Guarantee is a SEPARATE document from Invoice
 * - Both share the same saleId for linkage
 * - Guarantee numbering is INDEPENDENT (GAR-YYYY-XXXX)
 * - Created automatically when invoice has warranty items
 */

import mongoose from "mongoose";

const guaranteeItemSchema = new mongoose.Schema(
  {
    productSnapshot: {
      reference: {
        type: String,
        trim: true,
        uppercase: true,
      },
      designation: {
        type: String,
        trim: true,
      },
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
    warranty: {
      durationMonths: {
        type: Number,
        required: [true, "Warranty duration is required"],
        min: [1, "Warranty duration must be at least 1 month"],
      },
      startDate: {
        type: Date,
        required: [true, "Warranty start date is required"],
      },
      expirationDate: {
        type: Date,
        required: [true, "Warranty expiration date is required"],
      },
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

const guaranteeSchema = new mongoose.Schema(
  {
    guaranteeNumber: {
      type: String,
      required: [true, "Guarantee number is required"],
      unique: true,
      trim: true,
    },
    sale: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Sale",
      default: null,
    },
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      default: null,
    },
    invoice: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Invoice",
      required: [true, "Invoice reference is required"],
    },
    customer: {
      type: {
        type: String,
        enum: ["PERSON", "COMPANY"],
        default: "PERSON",
      },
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
        trim: true,
        lowercase: true,
        maxlength: [100, "Email cannot exceed 100 characters"],
        default: null,
      },
      companyName: {
        type: String,
        trim: true,
        maxlength: [200, "Company name cannot exceed 200 characters"],
        default: null,
      },
      legalIdentifier: {
        type: String,
        trim: true,
        maxlength: [50, "Legal identifier cannot exceed 50 characters"],
        default: null,
      },
      companyAddress: {
        street: {
          type: String,
          trim: true,
          maxlength: [200, "Street address cannot exceed 200 characters"],
          default: null,
        },
        city: {
          type: String,
          trim: true,
          maxlength: [100, "City cannot exceed 100 characters"],
          default: null,
        },
        postalCode: {
          type: String,
          trim: true,
          maxlength: [20, "Postal code cannot exceed 20 characters"],
          default: null,
        },
        country: {
          type: String,
          trim: true,
          maxlength: [100, "Country cannot exceed 100 characters"],
          default: null,
        },
      },
      contactPerson: {
        name: {
          type: String,
          trim: true,
          maxlength: [100, "Contact person name cannot exceed 100 characters"],
          default: null,
        },
        phone: {
          type: String,
          trim: true,
          maxlength: [20, "Contact person phone cannot exceed 20 characters"],
          default: null,
        },
        email: {
          type: String,
          trim: true,
          lowercase: true,
          maxlength: [100, "Contact person email cannot exceed 100 characters"],
          default: null,
        },
      },
    },
    items: {
      type: [guaranteeItemSchema],
      required: [true, "Guarantee items are required"],
      validate: {
        validator: function (items) {
          return items && items.length > 0;
        },
        message: "Guarantee must have at least one item with warranty",
      },
    },
    cashier: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Cashier is required"],
    },
    status: {
      type: String,
      enum: ["active", "claimed", "expired", "cancelled"],
      default: "active",
    },
    // Cancellation metadata (Phase 7: Status Governance)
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
    claimedAt: {
      type: Date,
      default: null,
    },
    claimNotes: {
      type: String,
      trim: true,
      maxlength: [1000, "Claim notes cannot exceed 1000 characters"],
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

guaranteeSchema.pre("validate", async function () {
  const hasOrder = this.order != null;
  const hasSale = this.sale != null;

  if (!hasOrder && !hasSale) {
    throw new Error("Guarantee must reference either an order or a sale");
  }

  if (hasOrder && hasSale) {
    throw new Error("Guarantee cannot reference both an order and a sale");
  }
});

guaranteeSchema.index({ order: 1 });
guaranteeSchema.index({ sale: 1 });
guaranteeSchema.index({ invoice: 1 });
guaranteeSchema.index({ "customer.name": "text" });
guaranteeSchema.index({ "customer.phone": 1 });
guaranteeSchema.index({ "customer.companyName": "text" });
guaranteeSchema.index({ cashier: 1, createdAt: -1 });
guaranteeSchema.index({ status: 1, createdAt: -1 });
guaranteeSchema.index({ createdAt: -1 });
guaranteeSchema.index({ "items.warranty.expirationDate": 1 });
guaranteeSchema.index({ "items.warranty.serialNumber": 1 });

guaranteeSchema.virtual("hasActiveWarranty").get(function () {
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
    if (!warranty?.expirationDate) {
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

guaranteeSchema.virtual("hasExpiredWarranty").get(function () {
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
    if (!warranty?.expirationDate) {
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

guaranteeSchema.virtual("warrantyExpiringSoon").get(function () {
  const days = 7;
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
    if (!warranty?.expirationDate) {
      return false;
    }
    const expirationDate = new Date(warranty.expirationDate);
    const expirationDateOnly = new Date(
      expirationDate.getFullYear(),
      expirationDate.getMonth(),
      expirationDate.getDate()
    );
    return (
      expirationDateOnly >= nowDateOnly &&
      expirationDateOnly <= thresholdDateOnly
    );
  });
});

guaranteeSchema.virtual("earliestExpiration").get(function () {
  if (!this.items || !Array.isArray(this.items) || this.items.length === 0) {
    return null;
  }

  let earliest = null;
  for (const item of this.items) {
    if (item.warranty?.expirationDate) {
      const expDate = new Date(item.warranty.expirationDate);
      if (!earliest || expDate < earliest) {
        earliest = expDate;
      }
    }
  }
  return earliest;
});

guaranteeSchema.virtual("latestExpiration").get(function () {
  if (!this.items || !Array.isArray(this.items) || this.items.length === 0) {
    return null;
  }

  let latest = null;
  for (const item of this.items) {
    if (item.warranty?.expirationDate) {
      const expDate = new Date(item.warranty.expirationDate);
      if (!latest || expDate > latest) {
        latest = expDate;
      }
    }
  }
  return latest;
});

/**
 * Generate next guarantee number
 * Format: GAR-YYYY-XXXX (e.g., GAR-2026-0001)
 * @returns {Promise<string>} Next guarantee number
 */
guaranteeSchema.statics.generateGuaranteeNumber = async function () {
  const year = new Date().getFullYear();
  const prefix = `GAR-${year}-`;

  const lastGuarantee = await this.findOne({
    guaranteeNumber: new RegExp(`^${prefix}`),
  })
    .sort({ guaranteeNumber: -1 })
    .select("guaranteeNumber")
    .lean();

  let nextNumber = 1;
  if (lastGuarantee) {
    const lastNumberStr = lastGuarantee.guaranteeNumber.replace(prefix, "");
    const lastNumber = parseInt(lastNumberStr, 10);
    if (!isNaN(lastNumber)) {
      nextNumber = lastNumber + 1;
    }
  }

  return `${prefix}${String(nextNumber).padStart(4, "0")}`;
};

export default mongoose.models.Guarantee ||
  mongoose.model("Guarantee", guaranteeSchema);
