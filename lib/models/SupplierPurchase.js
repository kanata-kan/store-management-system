/**
 * SupplierPurchase Model
 *
 * Represents a purchase transaction from a supplier.
 * Records aggregated purchase data for expense tracking.
 * This is a simple expense tracking system, not a full accounting system.
 */

import mongoose from "mongoose";

const supplierPurchaseSchema = new mongoose.Schema(
  {
    supplier: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Supplier",
      required: [true, "Supplier is required"],
    },
    totalAmount: {
      type: Number,
      required: [true, "Total amount is required"],
      min: [0.01, "Total amount must be greater than 0"],
      set: (v) => Math.round(Number(v) * 100) / 100, // Round to 2 decimal places
    },
    // Optional: Manager may know the amount but not the exact product count
    productCount: {
      type: Number,
      min: [0, "Product count cannot be negative"],
      default: null, // Optional field
    },
    purchaseDate: {
      type: Date,
      required: [true, "Purchase date is required"],
      default: Date.now,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [1000, "Notes cannot exceed 1000 characters"],
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Created by is required"],
    },
    // Status field - designed to be extensible for future "archived" status
    // Current values: "active" | "cancelled"
    // Future: "active" | "cancelled" | "archived"
    status: {
      type: String,
      enum: ["active", "cancelled", "archived"], // Extensible enum - "archived" reserved for future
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
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Indexes for performance
supplierPurchaseSchema.index({ supplier: 1, purchaseDate: -1 }); // Supplier purchases by date
supplierPurchaseSchema.index({ purchaseDate: -1 }); // Date sorting
supplierPurchaseSchema.index({ status: 1 }); // Status filtering
supplierPurchaseSchema.index({ createdBy: 1 }); // Created by filtering

// Virtual for supplier name (for display)
supplierPurchaseSchema.virtual("supplierName", {
  ref: "Supplier",
  localField: "supplier",
  foreignField: "_id",
  justOne: true,
  options: { select: "name" },
});

// Export model with hot reload protection
export default mongoose.models.SupplierPurchase ||
  mongoose.model("SupplierPurchase", supplierPurchaseSchema);

