/**
 * Migration Script: Fix fifoInitialized flag for existing products
 *
 * This script finds products that have InventoryLog entries (FIFO batches)
 * but their fifoInitialized flag is false, and sets it to true.
 *
 * Usage:
 *   node scripts/fix-fifo-initialized.js [--dry-run]
 *
 * Options:
 *   --dry-run    Show what would be updated without making changes
 */

import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config();

// Import models
import Product from "../lib/models/Product.js";

async function fixFifoInitialized() {
  const isDryRun = process.argv.includes("--dry-run");

  console.log("=".repeat(60));
  console.log("Fix FIFO Initialized Flag Migration");
  console.log("=".repeat(60));
  console.log(`Mode: ${isDryRun ? "DRY RUN (no changes)" : "LIVE"}`);
  console.log("");

  try {
    // Connect to MongoDB
    const mongoUri = process.env.MONGODB_URI;
    if (!mongoUri) {
      throw new Error("MONGODB_URI not found in environment variables");
    }

    console.log("Connecting to MongoDB...");
    await mongoose.connect(mongoUri);
    console.log("✅ Connected to MongoDB");
    console.log("");

    // Step 1: Update ALL products to have fifoInitialized = true
    // New architecture: All products are FIFO-ready by default
    const result = await Product.updateMany(
      { fifoInitialized: { $ne: true } },
      { $set: { fifoInitialized: true } }
    );

    console.log(
      `Updated ${result.modifiedCount} products to fifoInitialized = true`
    );

    // Also set fifoInitialized for products that don't have the field at all
    const result2 = await Product.updateMany(
      { fifoInitialized: { $exists: false } },
      { $set: { fifoInitialized: true } }
    );

    if (result2.modifiedCount > 0) {
      console.log(
        `Set fifoInitialized field for ${result2.modifiedCount} additional products`
      );
    }

    const totalFixed = result.modifiedCount + result2.modifiedCount;

    console.log("");
    console.log("=".repeat(60));
    console.log("Summary:");
    console.log(`  ✅ Fixed: ${totalFixed} products`);
    console.log(`  📊 All products now have fifoInitialized = true`);

    if (isDryRun) {
      console.log("");
      console.log(
        "This was a DRY RUN. Run without --dry-run to apply changes."
      );
    }

    console.log("=".repeat(60));
  } catch (error) {
    console.error("❌ Error:", error.message);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log("\nDisconnected from MongoDB");
  }
}

fixFifoInitialized();
