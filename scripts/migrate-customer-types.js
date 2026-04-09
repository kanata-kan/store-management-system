/**
 * Migration Script: Add customer.type = "PERSON" to existing documents
 * 
 * Phase 2: Safe, idempotent migration for customer type field
 * 
 * This script ensures all existing Invoice, Order, and Sale documents
 * have customer.type = "PERSON" if the field is missing.
 * 
 * ⚠️ SAFETY:
 * - Only updates documents where customer.type does NOT exist
 * - Does NOT overwrite existing type values
 * - Idempotent (safe to run multiple times)
 * 
 * Usage:
 *   node scripts/migrate-customer-types.js
 */

import mongoose from "mongoose";
import dotenv from "dotenv";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

// Load environment variables
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
dotenv.config({ path: join(__dirname, "..", ".env.local") });

// Import models
import Invoice from "../lib/models/Invoice.js";
import Order from "../lib/models/Order.js";
import Sale from "../lib/models/Sale.js";

/**
 * Main migration function
 */
async function migrateCustomerTypes() {
  try {
    // Connect to MongoDB
    const mongoUri = process.env.MONGODB_URI;
    if (!mongoUri) {
      throw new Error("MONGODB_URI environment variable is required");
    }

    console.log("🔌 Connecting to MongoDB...");
    await mongoose.connect(mongoUri);
    console.log("✅ Connected to MongoDB");

    const results = {
      invoices: { updated: 0, total: 0 },
      orders: { updated: 0, total: 0 },
      sales: { updated: 0, total: 0 },
    };

    // ============================================
    // 1. Migrate Invoice Collection
    // ============================================
    console.log("\n📄 Migrating Invoice collection...");
    
    // Count total invoices with customer data
    const invoiceTotal = await Invoice.countDocuments({
      customer: { $exists: true, $ne: null },
    });
    results.invoices.total = invoiceTotal;
    console.log(`   Found ${invoiceTotal} invoices with customer data`);

    // Update invoices where customer.type does NOT exist
    const invoiceResult = await Invoice.updateMany(
      {
        customer: { $exists: true, $ne: null },
        "customer.type": { $exists: false },
      },
      {
        $set: { "customer.type": "PERSON" },
      }
    );

    results.invoices.updated = invoiceResult.modifiedCount;
    console.log(`   ✅ Updated ${invoiceResult.modifiedCount} invoices`);

    // ============================================
    // 2. Migrate Order Collection
    // ============================================
    console.log("\n📦 Migrating Order collection...");
    
    // Count total orders with customer data
    const orderTotal = await Order.countDocuments({
      customer: { $exists: true, $ne: null },
    });
    results.orders.total = orderTotal;
    console.log(`   Found ${orderTotal} orders with customer data`);

    // Update orders where customer.type does NOT exist
    const orderResult = await Order.updateMany(
      {
        customer: { $exists: true, $ne: null },
        "customer.type": { $exists: false },
      },
      {
        $set: { "customer.type": "PERSON" },
      }
    );

    results.orders.updated = orderResult.modifiedCount;
    console.log(`   ✅ Updated ${orderResult.modifiedCount} orders`);

    // ============================================
    // 3. Migrate Sale Collection
    // ============================================
    console.log("\n💰 Migrating Sale collection...");
    
    // Count total sales with customer data
    const saleTotal = await Sale.countDocuments({
      customer: { $exists: true, $ne: null },
    });
    results.sales.total = saleTotal;
    console.log(`   Found ${saleTotal} sales with customer data`);

    // Update sales where customer.type does NOT exist
    const saleResult = await Sale.updateMany(
      {
        customer: { $exists: true, $ne: null },
        "customer.type": { $exists: false },
      },
      {
        $set: { "customer.type": "PERSON" },
      }
    );

    results.sales.updated = saleResult.modifiedCount;
    console.log(`   ✅ Updated ${saleResult.modifiedCount} sales`);

    // ============================================
    // Summary
    // ============================================
    console.log("\n" + "=".repeat(60));
    console.log("📊 MIGRATION SUMMARY");
    console.log("=".repeat(60));
    console.log(`Invoices:  ${results.invoices.updated}/${results.invoices.total} updated`);
    console.log(`Orders:    ${results.orders.updated}/${results.orders.total} updated`);
    console.log(`Sales:     ${results.sales.updated}/${results.sales.total} updated`);
    console.log("=".repeat(60));
    
    const totalUpdated = results.invoices.updated + results.orders.updated + results.sales.updated;
    console.log(`\n✅ Migration completed successfully!`);
    console.log(`   Total documents updated: ${totalUpdated}`);
    
    if (totalUpdated === 0) {
      console.log("\n💡 No documents needed updating (all already have customer.type)");
    }

  } catch (error) {
    console.error("\n❌ Migration failed:", error);
    throw error;
  } finally {
    // Close MongoDB connection
    await mongoose.connection.close();
    console.log("\n🔌 Disconnected from MongoDB");
  }
}

// Run migration
migrateCustomerTypes()
  .then(() => {
    console.log("\n✅ Migration script completed");
    process.exit(0);
  })
  .catch((error) => {
    console.error("\n❌ Migration script failed:", error);
    process.exit(1);
  });

