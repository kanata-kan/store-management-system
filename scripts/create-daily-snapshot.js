/**
 * Create Daily STI Snapshot
 *
 * Creates a daily snapshot of aggregated STI totals for drift detection.
 * Phase 4: Historical snapshot strategy
 *
 * This script should be run daily via cron job.
 * It is safe to run multiple times per day (idempotent).
 *
 * Usage: npm run snapshot:create
 */

import dotenv from "dotenv";
import { fileURLToPath } from "url";
import { dirname, resolve } from "path";
import { existsSync } from "fs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load .env
const envPath = resolve(__dirname, "..", ".env");
if (existsSync(envPath)) {
  dotenv.config({ path: envPath });
}

import connectDB from "../lib/db/connect.js";
import SalesTransactionItem from "../lib/models/SalesTransactionItem.js";
import STIDailySnapshot from "../lib/models/STIDailySnapshot.js";

/**
 * Create snapshot for a specific date
 * @param {Date} date - Date to snapshot (default: yesterday)
 */
async function createSnapshot(date = null) {
  try {
    await connectDB();

    // Use yesterday if no date provided
    const snapshotDate = date || new Date(Date.now() - 24 * 60 * 60 * 1000);
    const dateStart = new Date(snapshotDate);
    dateStart.setHours(0, 0, 0, 0);
    const dateEnd = new Date(snapshotDate);
    dateEnd.setHours(23, 59, 59, 999);

    // Check if snapshot already exists
    const existing = await STIDailySnapshot.findOne({
      date: { $gte: dateStart, $lte: dateEnd },
    });

    if (existing) {
      console.log(`✅ Snapshot already exists for ${dateStart.toISOString().split("T")[0]}`);
      return existing;
    }

    // Aggregate STI totals for this date
    const totals = await SalesTransactionItem.aggregate([
      {
        $match: {
          transactionDate: { $gte: dateStart, $lte: dateEnd },
        },
      },
      {
        $group: {
          _id: "$status",
          revenueHT: { $sum: { $ifNull: ["$lineTotalHT", 0] } },
          revenueTTC: { $sum: { $ifNull: ["$lineTotalTTC", 0] } },
          tvaCollected: { $sum: { $ifNull: ["$lineTvaAmount", 0] } },
          costHT: { $sum: { $ifNull: ["$costHT", 0] } },
          profit: { $sum: { $ifNull: ["$profit", 0] } },
          count: { $sum: 1 },
        },
      },
    ]);

    // Calculate totals across all statuses
    const aggregatedTotals = {
      revenueHT: 0,
      revenueTTC: 0,
      tvaCollected: 0,
      costHT: 0,
      profit: 0,
    };

    const counts = {
      totalItems: 0,
      activeItems: 0,
      cancelledItems: 0,
      returnedItems: 0,
    };

    for (const group of totals) {
      aggregatedTotals.revenueHT += group.revenueHT || 0;
      aggregatedTotals.revenueTTC += group.revenueTTC || 0;
      aggregatedTotals.tvaCollected += group.tvaCollected || 0;
      aggregatedTotals.costHT += group.costHT || 0;
      aggregatedTotals.profit += group.profit || 0;

      counts.totalItems += group.count || 0;

      if (group._id === "active") {
        counts.activeItems = group.count || 0;
      } else if (group._id === "cancelled") {
        counts.cancelledItems = group.count || 0;
      } else if (group._id === "returned") {
        counts.returnedItems = group.count || 0;
      }
    }

    // Create snapshot
    const snapshot = new STIDailySnapshot({
      date: dateStart,
      totals: aggregatedTotals,
      counts,
      snapshotDate: new Date(),
    });

    await snapshot.save();

    console.log(`✅ Snapshot created for ${dateStart.toISOString().split("T")[0]}`);
    console.log(`   Revenue HT: ${aggregatedTotals.revenueHT}`);
    console.log(`   Revenue TTC: ${aggregatedTotals.revenueTTC}`);
    console.log(`   TVA Collected: ${aggregatedTotals.tvaCollected}`);
    console.log(`   Profit: ${aggregatedTotals.profit}`);
    console.log(`   Total Items: ${counts.totalItems}`);

    return snapshot;
  } catch (error) {
    console.error("❌ Error creating snapshot:", error);
    throw error;
  }
}

// Main execution
async function main() {
  const args = process.argv.slice(2);
  let date = null;

  // Parse date argument if provided (format: YYYY-MM-DD)
  if (args.length > 0) {
    const dateStr = args[0];
    if (dateStr.match(/^\d{4}-\d{2}-\d{2}$/)) {
      date = new Date(dateStr);
      date.setHours(0, 0, 0, 0);
    } else {
      console.error("❌ Invalid date format. Use YYYY-MM-DD");
      process.exit(1);
    }
  }

  try {
    await createSnapshot(date);
    process.exit(0);
  } catch (error) {
    console.error("❌ Failed to create snapshot:", error);
    process.exit(1);
  }
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}

export { createSnapshot };

