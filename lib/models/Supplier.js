/**
 * Supplier Model
 *
 * Represents a supplier/vendor.
 * Suppliers are referenced by products.
 */

import mongoose from "mongoose";

const supplierSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Supplier name is required"],
      trim: true,
      minlength: [2, "Supplier name must be at least 2 characters"],
      maxlength: [100, "Supplier name cannot exceed 100 characters"],
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      maxlength: [150, "Email cannot exceed 150 characters"],
      match: [/.+@.+\..+/, "Invalid email address"],
    },
    phone: {
      type: String,
      trim: true,
      maxlength: [20, "Phone number cannot exceed 20 caractères"],
      match: [/^[0-9+()\s-]*$/, "Invalid phone number format"],
      // Kept for backward compatibility
    },
    phones: {
      type: [String], // Array of phone numbers
      default: undefined,
      validate: {
        validator: function(phones) {
          if (!phones || phones.length === 0) return true;
          return phones.every(phone => 
            typeof phone === 'string' && 
            phone.trim().length > 0 && 
            phone.trim().length <= 20 &&
            /^[0-9+()\s-]*$/.test(phone.trim())
          );
        },
        message: "All phone numbers must be valid (max 20 characters each)"
      }
    },
    address: {
      type: String,
      trim: true,
      maxlength: [500, "Address cannot exceed 500 characters"],
    },
    // Legacy field for backward compatibility with previous tasks
    notes: {
      type: String,
      trim: true,
      maxlength: [500, "Notes cannot exceed 500 characters"],
    },
    firstTransactionDate: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Virtual for products
supplierSchema.virtual("products", {
  ref: "Product",
  localField: "_id",
  foreignField: "supplier",
});

// Virtual: Get all phones as array (prioritize phones array, fallback to phone string for backward compatibility)
supplierSchema.virtual("allPhones").get(function() {
  if (this.phones && Array.isArray(this.phones) && this.phones.length > 0) {
    return this.phones.filter(p => p && p.trim());
  }
  if (this.phone && this.phone.trim()) {
    return [this.phone.trim()];
  }
  return [];
});

// Pre-save middleware: Sync phone and phones for backward compatibility
// In Mongoose, async pre hooks don't need 'next' parameter
supplierSchema.pre('save', function() {
  // Clean phones array: remove empty strings and trim
  if (this.phones && Array.isArray(this.phones)) {
    this.phones = this.phones.map(p => typeof p === 'string' ? p.trim() : String(p).trim()).filter(p => p.length > 0);
    if (this.phones.length === 0) {
      this.phones = undefined;
    }
  }
  
  // Sync logic: prioritize phones array over phone field
  if (this.phones && Array.isArray(this.phones) && this.phones.length > 0) {
    // If phones array exists and has items, sync first one to phone (for backward compatibility)
    const firstPhone = this.phones[0]?.trim();
    if (firstPhone) {
      this.phone = firstPhone;
    }
  } else if (this.phone && this.phone.trim()) {
    // If only phone exists and phones is empty/undefined, create phones array from phone
    this.phones = [this.phone.trim()];
  } else {
    // Both are empty/undefined
    this.phone = undefined;
    this.phones = undefined;
  }
});

// Index
supplierSchema.index({ name: 1 });

// Prevent deletion if supplier has products
supplierSchema.pre(
  "deleteOne",
  { document: true, query: false },
  async function () {
    const Product = mongoose.model("Product");
    const productCount = await Product.countDocuments({ supplier: this._id });
    if (productCount > 0) {
      throw new Error("Cannot delete supplier with products");
    }
  }
);

// Export model with hot reload protection
export default mongoose.models.Supplier ||
  mongoose.model("Supplier", supplierSchema);
