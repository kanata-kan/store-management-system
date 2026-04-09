/**
 * Migration Script: Generate Product References
 *
 * This script generates unique reference codes for existing products
 * that don't have a reference field set.
 *
 * Reference Format: BRD-XXXXX (Brand prefix + 5 random chars)
 * Example: SAM-A1B2C, LG-X9Y8Z, APP-12345
 *
 * Usage:
 *   node scripts/migrate-product-references.js
 *   node scripts/migrate-product-references.js --dry-run
 */

import mongoose from "mongoose";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

// Load environment variables
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, "../.env.local") });

// Import models
import Product from "../lib/models/Product.js";
import Brand from "../lib/models/Brand.js";

const MONGODB_URI = process.env.MONGODB_URI;
const DRY_RUN = process.argv.includes("--dry-run");

/**
 * Generate a unique reference for a product
 * Format: BRD-XXXXX (Brand 3-letter prefix + 5 random alphanumeric)
 */
function generateReference(brandName, existingRefs) {
  // Get brand prefix (first 3 letters, uppercase)
  const brandPrefix = (brandName || "PRD")
    .replace(/[^a-zA-Z]/g, "")
    .substring(0, 3)
    .toUpperCase()
    .padEnd(3, "X");

  // Generate random suffix
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let reference;
  let attempts = 0;
  const maxAttempts = 100;

  do {
    let suffix = "";
    for (let i = 0; i < 5; i++) {
      suffix += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    reference = `${brandPrefix}-${suffix}`;
    attempts++;
  } while (existingRefs.has(reference) && attempts < maxAttempts);

  if (attempts >= maxAttempts) {
    // Fallback to timestamp-based reference
    reference = `${brandPrefix}-${Date.now().toString(36).toUpperCase().slice(-5)}`;
  }

  existingRefs.add(reference);
  return reference;
}

async function migrate() {
  console.log("🚀 Starting Product Reference Migration...");
  console.log(DRY_RUN ? "📋 DRY RUN MODE - No changes will be made\n" : "\n");

  try {
    // Connect to MongoDB
    await mongoose.connect(MONGODB_URI);
    console.log("✅ Connected to MongoDB\n");

    // Get all existing references to avoid duplicates
    const existingProducts = await Product.find(
      { reference: { $exists: true, $ne: null } },
      { reference: 1 }
    ).lean();
    const existingRefs = new Set(existingProducts.map((p) => p.reference));
    console.log(`📊 Found ${existingRefs.size} existing references\n`);

    // Find products without reference
    const productsToMigrate = await Product.find({
      $or: [
        { reference: { $exists: false } },
        { reference: null },
        { reference: "" },
      ],
    }).populate("brand", "name");

    console.log(`📦 Found ${productsToMigrate.length} products to migrate\n`);

    if (productsToMigrate.length === 0) {
      console.log("✅ All products already have references. Nothing to do.");
      await mongoose.disconnect();
      return;
    }

    // Generate references
    const updates = [];
    for (const product of productsToMigrate) {
      const brandName = product.brand?.name || "GENERIC";
      const reference = generateReference(brandName, existingRefs);

      updates.push({
        _id: product._id,
        name: product.name,
        brandName,
        reference,
      });

      console.log(`  ${product.name} → ${reference}`);
    }

    console.log("");

    // Apply updates
    if (!DRY_RUN) {
      console.log("💾 Applying updates...\n");

      let successCount = 0;
      let errorCount = 0;

      for (const update of updates) {
        try {
          await Product.updateOne(
            { _id: update._id },
            { $set: { reference: update.reference } }
          );
          successCount++;
        } catch (err) {
          console.error(`  ❌ Error updating ${update.name}: ${err.message}`);
          errorCount++;
        }
      }

      console.log(`\n✅ Migration complete!`);
      console.log(`   Success: ${successCount}`);
      console.log(`   Errors: ${errorCount}`);
    } else {
      console.log(
        "📋 DRY RUN complete. Run without --dry-run to apply changes."
      );
    }

    await mongoose.disconnect();
    console.log("\n🔌 Disconnected from MongoDB");
  } catch (err) {
    console.error("❌ Migration failed:", err.message);
    process.exit(1);
  }
}

// Run migration
migrate();
