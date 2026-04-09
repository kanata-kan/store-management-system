/**
 * Migration Script: Fix Product Names
 *
 * This script updates all products to have auto-generated names
 * from brand + specs (same logic as displayName virtual)
 *
 * Usage:
 *   node scripts/fix-product-names.js [--dry-run]
 *
 * Options:
 *   --dry-run  Preview changes without saving
 */

import mongoose from "mongoose";
import dotenv from "dotenv";
import Product from "../lib/models/Product.js";
import Brand from "../lib/models/Brand.js";

dotenv.config();

const isDryRun = process.argv.includes("--dry-run");

/**
 * Generate product name from brand and specs
 * Uses the same logic as displayName virtual field
 */
function generateProductName(brandName, specs) {
  const parts = [];

  // 1. Brand name
  if (brandName) {
    parts.push(brandName);
  }

  // 2. Model (if exists)
  if (specs?.model) {
    parts.push(specs.model);
  }

  // 3. Capacity or Size (if exists)
  if (specs?.capacity) {
    parts.push(specs.capacity);
  } else if (specs?.size) {
    parts.push(specs.size);
  }

  // 4. Color (if exists) - with separator
  if (specs?.color) {
    parts.push(`- ${specs.color}`);
  }

  return parts.length > 0 ? parts.join(" ") : null;
}

async function fixProductNames() {
  console.log("🔧 Product Names Migration Script");
  console.log("=".repeat(50));

  if (isDryRun) {
    console.log("🔍 DRY RUN MODE - No changes will be saved\n");
  }

  try {
    // Connect to MongoDB
    const mongoUri = process.env.MONGODB_URI;
    if (!mongoUri) {
      throw new Error("MONGODB_URI not found in environment variables");
    }

    await mongoose.connect(mongoUri);
    console.log("✅ Connected to MongoDB\n");

    // Get all products with their brands
    const products = await Product.find({}).populate("brand", "name");

    console.log(`📦 Found ${products.length} products to check\n`);

    let updated = 0;
    let skipped = 0;
    const changes = [];

    for (const product of products) {
      const brandName = product.brand?.name;
      const newName = generateProductName(brandName, product.specs);

      // Skip if we can't generate a better name
      if (!newName) {
        skipped++;
        continue;
      }

      // Check if name needs updating (name = reference or name is empty/different from generated)
      const needsUpdate =
        !product.name ||
        product.name === product.reference ||
        product.name !== newName;

      if (needsUpdate) {
        changes.push({
          id: product._id,
          reference: product.reference,
          oldName: product.name,
          newName: newName,
        });

        if (!isDryRun) {
          product.name = newName;
          await product.save();
        }
        updated++;
      } else {
        skipped++;
      }
    }

    // Print results
    console.log("📊 Results:");
    console.log("-".repeat(50));

    if (changes.length > 0) {
      console.log("\n🔄 Changed products:\n");
      for (const change of changes) {
        console.log(`  📦 ${change.reference}`);
        console.log(`     Old: "${change.oldName}"`);
        console.log(`     New: "${change.newName}"`);
        console.log("");
      }
    }

    console.log("-".repeat(50));
    console.log(`✅ Updated: ${updated} products`);
    console.log(
      `⏭️  Skipped: ${skipped} products (already correct or no specs)`
    );

    if (isDryRun && updated > 0) {
      console.log("\n💡 Run without --dry-run to apply these changes");
    }
  } catch (error) {
    console.error("❌ Error:", error.message);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    console.log("\n🔌 Disconnected from MongoDB");
  }
}

fixProductNames();
