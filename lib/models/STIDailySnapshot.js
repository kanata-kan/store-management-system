/**
 * STI Daily Snapshot Model
 *
 * Stores daily aggregated totals from SalesTransactionItem for drift detection.
 * This is a READ-ONLY snapshot used ONLY for comparison, NEVER for reporting.
 *
 * Phase 4: Historical snapshot strategy for financial drift detection.
 */

import mongoose from "mongoose";

const stiDailySnapshotSchema = new mongoose.Schema(
  {
    // Date (unique - one snapshot per day)
    date: {
      type: Date,
      required: [true, "Date is required"],
      unique: true,
      index: true,
    },

    // Aggregated Financial Totals (from STI)
    totals: {
      revenueHT: {
        type: Number,
        required: true,
        default: 0,
      },
      revenueTTC: {
        type: Number,
        required: true,
        default: 0,
      },
      tvaCollected: {
        type: Number,
        required: true,
        default: 0,
      },
      costHT: {
        type: Number,
        required: true,
        default: 0,
      },
      profit: {
        type: Number,
        required: true,
        default: 0,
      },
    },

    // Item Counts
    counts: {
      totalItems: {
        type: Number,
        required: true,
        default: 0,
      },
      activeItems: {
        type: Number,
        required: true,
        default: 0,
      },
      cancelledItems: {
        type: Number,
        required: true,
        default: 0,
      },
      returnedItems: {
        type: Number,
        required: true,
        default: 0,
      },
    },

    // Metadata
    snapshotDate: {
      type: Date,
      required: true,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// Index for date queries
stiDailySnapshotSchema.index({ date: -1 });

// Prevent modifications (read-only)
stiDailySnapshotSchema.pre("save", async function () {
  if (!this.isNew) {
    throw new Error(
      "⚠️ STI Daily Snapshots are immutable. Cannot update existing snapshot. " +
      "Snapshots are historical records used for drift detection and audit trail."
    );
  }
});

stiDailySnapshotSchema.pre("remove", async function () {
  throw new Error(
    "⚠️ STI Daily Snapshots cannot be deleted. They are historical records. " +
    "Deleting snapshots breaks drift detection and audit trail. " +
    "If snapshot is incorrect, create a new one for the correct date."
  );
});

const STIDailySnapshot =
  mongoose.models.STIDailySnapshot ||
  mongoose.model("STIDailySnapshot", stiDailySnapshotSchema);

export default STIDailySnapshot;

