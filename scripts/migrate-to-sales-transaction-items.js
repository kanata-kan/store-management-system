/**
 * Migration Script: Backfill SalesTransactionItem for Historical Data
 *
 * Phase 2: Convert all existing Sale and Order records to SalesTransactionItem records.
 * This script:
 * - Finds all Sales without transactionItemId
 * - Finds all Orders without transactionItemIds or incomplete
 * - Creates SalesTransactionItem records (idempotent)
 * - Links Sale.transactionItemId and Order.transactionItemIds[]
 * - Preserves all historical data (amounts, dates, status)
 * - Validates migration results
 *
 * ⚠️ WARNING: This script creates new records in SalesTransactionItem collection.
 * Always backup your database before running this script.
 *
 * Usage:
 *   npm run migrate-sti              # Run migration
 *   npm run migrate-sti:dry-run      # Dry run (no changes)
 *   npm run migrate-sti:validate     # Validate only (no changes)
 */

// Load environment variables from .env file
import dotenv from "dotenv";
import { fileURLToPath } from "url";
import { dirname, resolve } from "path";
import { existsSync } from "fs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load .env from project root (absolute path)
const envPath = resolve(__dirname, "..", ".env");
if (existsSync(envPath)) {
  const result = dotenv.config({ path: envPath });
  if (result.error) {
    console.error("⚠️  Warning: Error loading .env file:", result.error.message);
    process.exit(1);
  }
  // Verify MONGODB_URI was loaded
  if (!process.env.MONGODB_URI) {
    console.error("❌ Error: MONGODB_URI not found in .env file");
    console.error("   Please add MONGODB_URI to your .env file");
    process.exit(1);
  }
} else {
  console.error("❌ Error: .env file not found at:", envPath);
  console.error("   Please create .env file with MONGODB_URI variable.");
  process.exit(1);
}

import mongoose from "mongoose";
import connectDB from "../lib/db/connect.js";

// Import ALL models to register schemas
import User from "../lib/models/User.js";
import Category from "../lib/models/Category.js";
import SubCategory from "../lib/models/SubCategory.js";
import Brand from "../lib/models/Brand.js";
import Supplier from "../lib/models/Supplier.js";
import Product from "../lib/models/Product.js";
import Sale from "../lib/models/Sale.js";
import Order from "../lib/models/Order.js";
import SalesTransactionItem from "../lib/models/SalesTransactionItem.js";
import Invoice from "../lib/models/Invoice.js";

// Parse command line arguments
const args = process.argv.slice(2);
const command = args[0] || "migrate";
const isDryRun = args.includes("--dry-run");
const isValidateOnly = command === "validate";

// Check environment
if (process.env.NODE_ENV === "production" && !isDryRun && !isValidateOnly) {
  console.error("⚠️  WARNING: This migration script will modify production data!");
  console.error("   Make sure you have a backup before proceeding.");
  console.error("   Press Ctrl+C to cancel, or wait 5 seconds...\n");
  await new Promise((resolve) => setTimeout(resolve, 5000));
}

// Connect to database
try {
  await connectDB();
  console.log("✅ Connected to MongoDB\n");
} catch (error) {
  console.error("❌ Failed to connect to MongoDB:", error.message);
  process.exit(1);
}

/**
 * Build SalesTransactionItem from Sale
 * @param {Object} sale - Sale document
 * @returns {Object} SalesTransactionItem data
 */
function buildSTIFromSale(sale) {
  // Generate transaction number
  const saleDate = sale.createdAt || new Date();
  const dateStr = `${saleDate.getFullYear()}${String(
    saleDate.getMonth() + 1
  ).padStart(2, "0")}${String(saleDate.getDate()).padStart(2, "0")}`;
  const saleIdShort = sale._id.toString().slice(-4);
  const transactionNumber = `SALE-${dateStr}-${saleIdShort}`;

  // Calculate financial totals
  const lineTotalHT = sale.quantity * sale.sellingPriceHT;
  const lineTotalTTC = sale.quantity * sale.sellingPriceTTC;
  const lineTvaAmount = sale.quantity * sale.tvaAmount;
  const purchasePrice = sale.productSnapshot?.purchasePrice || 0;
  const costHT = sale.quantity * purchasePrice;
  const profit = lineTotalHT - costHT;

  return {
    transactionNumber,
    sourceType: "SALE",
    sourceId: sale._id,
    sourceItemIndex: 0, // Sale always has index 0
    transactionDate: sale.createdAt || new Date(),
    cashier: sale.cashier,
    productSnapshot: sale.productSnapshot || {
      productId: sale.product,
      categoryId: null,
      subCategoryId: null,
      name: "Unknown Product",
      brand: "",
      category: "",
      subCategory: "",
      purchasePrice: 0,
      priceRange: null,
      warranty: { enabled: false, durationMonths: null },
    },
    quantity: sale.quantity,
    unitPriceHT: sale.sellingPriceHT,
    tvaRate: sale.tvaRate || 0,
    tvaAmount: sale.tvaAmount || 0,
    unitPriceTTC: sale.sellingPriceTTC || sale.sellingPriceHT,
    lineTotalHT: lineTotalHT,
    lineTotalTTC: lineTotalTTC,
    lineTvaAmount: lineTvaAmount,
    costHT: costHT,
    profit: profit,
    status: sale.status || "active",
    cancelledBy: sale.cancelledBy || null,
    cancelledAt: sale.cancelledAt || null,
    cancellationReason: sale.cancellationReason || null,
    invoiceId: null, // Will be set later if invoice exists
    priceOverride: sale.priceOverride || false,
    createdAt: sale.createdAt || new Date(),
    updatedAt: sale.updatedAt || new Date(),
  };
}

/**
 * Build SalesTransactionItem from Order item
 * @param {Object} order - Order document
 * @param {Object} item - Order item
 * @param {number} index - Item index in Order.items[]
 * @returns {Object} SalesTransactionItem data
 */
function buildSTIFromOrderItem(order, item, index) {
  // Generate transaction number
  const transactionNumber = `ORD-${order.orderNumber}-ITEM-${index + 1}`;

  // Calculate cost and profit
  const purchasePrice = item.productSnapshot?.purchasePrice || 0;
  const costHT = item.quantity * purchasePrice;
  const profit = item.lineTotalHT - costHT;

  return {
    transactionNumber,
    sourceType: "ORDER",
    sourceId: order._id,
    sourceItemIndex: index,
    transactionDate: order.createdAt || new Date(),
    cashier: order.cashier,
    productSnapshot: item.productSnapshot || {
      productId: item.productId,
      categoryId: null,
      subCategoryId: null,
      name: "Unknown Product",
      brand: "",
      category: "",
      subCategory: "",
      purchasePrice: 0,
      priceRange: null,
      warranty: { enabled: false, durationMonths: null },
    },
    quantity: item.quantity,
    unitPriceHT: item.unitPriceHT,
    tvaRate: item.tvaRate || 0,
    tvaAmount: item.tvaAmount || 0,
    unitPriceTTC: item.unitPriceTTC,
    lineTotalHT: item.lineTotalHT,
    lineTotalTTC: item.lineTotalTTC,
    lineTvaAmount: item.lineTvaAmount,
    costHT: costHT,
    profit: profit,
    status: order.status || "active", // All items have same status as order
    cancelledBy: order.cancelledBy || null,
    cancelledAt: order.cancelledAt || null,
    cancellationReason: order.cancellationReason || null,
    invoiceId: order.invoice || null,
    priceOverride: item.priceOverride || false,
    createdAt: order.createdAt || new Date(),
    updatedAt: order.updatedAt || new Date(),
  };
}

/**
 * Migrate Sales to SalesTransactionItem
 * @param {Object} options - Migration options
 * @param {boolean} options.dryRun - If true, don't save changes
 * @param {number} options.batchSize - Number of sales to process per batch
 * @returns {Promise<Object>} Migration results
 */
async function migrateSales(options = {}) {
  const { dryRun = false, batchSize = 100 } = options;

  console.log("🔍 Finding Sales without transactionItemId...\n");

  // Find all sales without transactionItemId
  const salesToMigrate = await Sale.find({
    $or: [
      { transactionItemId: { $exists: false } },
      { transactionItemId: null },
    ],
  })
    .sort({ createdAt: 1 }) // Process oldest first
    .lean();

  const totalSales = salesToMigrate.length;

  if (totalSales === 0) {
    console.log(
      "✅ No Sales need migration. All Sales already have transactionItemId.\n"
    );
    return {
      total: 0,
      migrated: 0,
      skipped: 0,
      errors: 0,
      errorDetails: [],
    };
  }

  console.log(`📊 Found ${totalSales} Sales without transactionItemId\n`);

  if (dryRun) {
    console.log("🔍 DRY RUN MODE: No changes will be saved\n");
  }

  let migrated = 0;
  let skipped = 0;
  let errors = 0;
  const errorDetails = [];

  // Process in batches
  for (let i = 0; i < totalSales; i += batchSize) {
    const batch = salesToMigrate.slice(i, i + batchSize);
    const batchNumber = Math.floor(i / batchSize) + 1;
    const totalBatches = Math.ceil(totalSales / batchSize);

    console.log(
      `📦 Processing batch ${batchNumber}/${totalBatches} (${batch.length} Sales)...`
    );

    for (const sale of batch) {
      try {
        // Idempotency check: Check if STI already exists
        const existingSTI = await SalesTransactionItem.findOne({
          sourceType: "SALE",
          sourceId: sale._id,
          sourceItemIndex: 0,
        }).lean();

        if (existingSTI) {
          // STI already exists, just link it
          if (!dryRun) {
            await Sale.findByIdAndUpdate(sale._id, {
              transactionItemId: existingSTI._id,
            });
          }
          skipped++;
          continue;
        }

        // Validate sale has required fields
        if (!sale.sellingPriceHT || !sale.quantity) {
          errorDetails.push({
            type: "SALE",
            id: sale._id,
            error: "Missing required fields (sellingPriceHT or quantity)",
          });
          errors++;
          continue;
        }

        // Build STI data
        const stiData = buildSTIFromSale(sale);

        if (!dryRun) {
          // Create STI
          const sti = new SalesTransactionItem(stiData);
          await sti.save();

          // Link Sale to STI
          await Sale.findByIdAndUpdate(sale._id, {
            transactionItemId: sti._id,
          });
        }

        migrated++;
      } catch (error) {
        errorDetails.push({
          type: "SALE",
          id: sale._id,
          error: error.message,
        });
        errors++;
        console.error(`  ❌ Error migrating Sale ${sale._id}:`, error.message);
      }
    }

    console.log(
      `  ✅ Batch ${batchNumber} complete: ${migrated} migrated, ${skipped} skipped, ${errors} errors\n`
    );
  }

  return {
    total: totalSales,
    migrated,
    skipped,
    errors,
    errorDetails,
  };
}

/**
 * Migrate Orders to SalesTransactionItem
 * @param {Object} options - Migration options
 * @param {boolean} options.dryRun - If true, don't save changes
 * @param {number} options.batchSize - Number of orders to process per batch
 * @returns {Promise<Object>} Migration results
 */
async function migrateOrders(options = {}) {
  const { dryRun = false, batchSize = 50 } = options;

  console.log("🔍 Finding Orders without transactionItemIds or incomplete...\n");

  // Find all orders
  const allOrders = await Order.find().sort({ createdAt: 1 }).lean();

  // Filter orders that need migration
  const ordersToMigrate = [];
  for (const order of allOrders) {
    // Check if order has transactionItemIds
    if (
      !order.transactionItemIds ||
      !Array.isArray(order.transactionItemIds) ||
      order.transactionItemIds.length === 0
    ) {
      ordersToMigrate.push(order);
      continue;
    }

    // Check if count matches (might be incomplete)
    if (order.transactionItemIds.length !== order.items.length) {
      ordersToMigrate.push(order);
      continue;
    }

    // Verify all STIs exist
    const existingSTIs = await SalesTransactionItem.find({
      sourceType: "ORDER",
      sourceId: order._id,
    }).lean();

    if (existingSTIs.length !== order.items.length) {
      ordersToMigrate.push(order);
    }
  }

  const totalOrders = ordersToMigrate.length;

  if (totalOrders === 0) {
    console.log(
      "✅ No Orders need migration. All Orders already have transactionItemIds.\n"
    );
    return {
      total: 0,
      migrated: 0,
      skipped: 0,
      errors: 0,
      errorDetails: [],
    };
  }

  console.log(`📊 Found ${totalOrders} Orders needing migration\n`);

  if (dryRun) {
    console.log("🔍 DRY RUN MODE: No changes will be saved\n");
  }

  let migrated = 0;
  let skipped = 0;
  let errors = 0;
  const errorDetails = [];

  // Process in batches
  for (let i = 0; i < totalOrders; i += batchSize) {
    const batch = ordersToMigrate.slice(i, i + batchSize);
    const batchNumber = Math.floor(i / batchSize) + 1;
    const totalBatches = Math.ceil(totalOrders / batchSize);

    console.log(
      `📦 Processing batch ${batchNumber}/${totalBatches} (${batch.length} Orders)...`
    );

    for (const order of batch) {
      try {
        // Get existing STIs for this order
        const existingSTIs = await SalesTransactionItem.find({
          sourceType: "ORDER",
          sourceId: order._id,
        }).lean();

        const existingIndexes = new Set(
          existingSTIs.map((sti) => sti.sourceItemIndex)
        );

        // Check which items need STI creation
        const itemsToMigrate = [];
        for (let idx = 0; idx < order.items.length; idx++) {
          if (!existingIndexes.has(idx)) {
            itemsToMigrate.push({ item: order.items[idx], index: idx });
          }
        }

        if (itemsToMigrate.length === 0) {
          // All STIs exist, just ensure links are correct
          const stiIds = existingSTIs.map((sti) => sti._id);
          if (!dryRun) {
            await Order.findByIdAndUpdate(order._id, {
              transactionItemIds: stiIds,
            });
          }
          skipped++;
          continue;
        }

        // Validate order has required fields
        if (!order.items || order.items.length === 0) {
          errorDetails.push({
            type: "ORDER",
            id: order._id,
            error: "Order has no items",
          });
          errors++;
          continue;
        }

        // Create missing STIs
        const newSTIIds = [];
        for (const { item, index } of itemsToMigrate) {
          try {
            // Validate item has required fields
            if (!item.unitPriceHT || !item.quantity) {
              errorDetails.push({
                type: "ORDER",
                id: order._id,
                itemIndex: index,
                error: "Item missing required fields",
              });
              errors++;
              continue;
            }

            const stiData = buildSTIFromOrderItem(order, item, index);

            if (!dryRun) {
              const sti = new SalesTransactionItem(stiData);
              await sti.save();
              newSTIIds.push(sti._id);
            } else {
              newSTIIds.push("DRY_RUN_ID");
            }
          } catch (error) {
            errorDetails.push({
              type: "ORDER",
              id: order._id,
              itemIndex: index,
              error: error.message,
            });
            errors++;
            console.error(
              `  ❌ Error creating STI for Order ${order._id}, item ${index}:`,
              error.message
            );
          }
        }

        // Link Order to all STIs (existing + new)
        if (!dryRun && newSTIIds.length > 0) {
          const allSTIIds = [
            ...existingSTIs.map((sti) => sti._id),
            ...newSTIIds,
          ];
          await Order.findByIdAndUpdate(order._id, {
            transactionItemIds: allSTIIds,
          });
        }

        if (itemsToMigrate.length > 0) {
          migrated++;
        } else {
          skipped++;
        }
      } catch (error) {
        errorDetails.push({
          type: "ORDER",
          id: order._id,
          error: error.message,
        });
        errors++;
        console.error(`  ❌ Error migrating Order ${order._id}:`, error.message);
      }
    }

    console.log(
      `  ✅ Batch ${batchNumber} complete: ${migrated} migrated, ${skipped} skipped, ${errors} errors\n`
    );
  }

  return {
    total: totalOrders,
    migrated,
    skipped,
    errors,
    errorDetails,
  };
}

/**
 * Validate migration results
 * @returns {Promise<Object>} Validation results
 */
async function validateMigration() {
  console.log("🔍 Validating migration results...\n");

  const results = {
    counts: {},
    financials: {},
    status: {},
    links: {},
    errors: [],
  };

  try {
    // Count validation
    const totalSales = await Sale.countDocuments();
    const totalOrders = await Order.countDocuments();
    const stiFromSales = await SalesTransactionItem.countDocuments({
      sourceType: "SALE",
    });
    const stiFromOrders = await SalesTransactionItem.countDocuments({
      sourceType: "ORDER",
    });

    results.counts = {
      totalSales,
      totalOrders,
      stiFromSales,
      stiFromOrders,
      salesWithLink: await Sale.countDocuments({
        transactionItemId: { $exists: true, $ne: null },
      }),
      ordersWithLink: await Order.countDocuments({
        transactionItemIds: { $exists: true, $ne: [] },
      }),
    };

    // Financial totals validation
    const salesFinancial = await Sale.aggregate([
      {
        $group: {
          _id: null,
          totalAmountTTC: {
            $sum: { $multiply: ["$quantity", "$sellingPriceTTC"] },
          },
        },
      },
    ]);

    const stiSalesFinancial = await SalesTransactionItem.aggregate([
      {
        $match: { sourceType: "SALE" },
      },
      {
        $group: {
          _id: null,
          totalAmountTTC: { $sum: "$lineTotalTTC" },
        },
      },
    ]);

    const ordersFinancial = await Order.aggregate([
      {
        $group: {
          _id: null,
          totalAmountTTC: { $sum: "$totalAmountTTC" },
        },
      },
    ]);

    const stiOrdersFinancial = await SalesTransactionItem.aggregate([
      {
        $match: { sourceType: "ORDER" },
      },
      {
        $group: {
          _id: null,
          totalAmountTTC: { $sum: "$lineTotalTTC" },
        },
      },
    ]);

    results.financials = {
      salesTotalTTC: salesFinancial[0]?.totalAmountTTC || 0,
      stiSalesTotalTTC: stiSalesFinancial[0]?.totalAmountTTC || 0,
      ordersTotalTTC: ordersFinancial[0]?.totalAmountTTC || 0,
      stiOrdersTotalTTC: stiOrdersFinancial[0]?.totalAmountTTC || 0,
      salesMatch:
        Math.abs(
          (salesFinancial[0]?.totalAmountTTC || 0) -
            (stiSalesFinancial[0]?.totalAmountTTC || 0)
        ) < 1, // Allow 1 DZD difference for rounding
      ordersMatch:
        Math.abs(
          (ordersFinancial[0]?.totalAmountTTC || 0) -
            (stiOrdersFinancial[0]?.totalAmountTTC || 0)
        ) < 1,
    };

    // Status consistency check
    const statusMismatches = await Sale.aggregate([
      {
        $lookup: {
          from: "salestransactionitems",
          localField: "transactionItemId",
          foreignField: "_id",
          as: "sti",
        },
      },
      {
        $match: {
          sti: { $ne: [] },
          $expr: { $ne: ["$status", { $arrayElemAt: ["$sti.status", 0] }] },
        },
      },
      {
        $project: {
          saleId: "$_id",
          saleStatus: "$status",
          stiStatus: { $arrayElemAt: ["$sti.status", 0] },
        },
      },
    ]);

    results.status = {
      saleStatusMismatches: statusMismatches.length,
      statusMismatchDetails: statusMismatches,
    };

    // Link validation
    const salesWithoutLink = await Sale.countDocuments({
      $or: [
        { transactionItemId: { $exists: false } },
        { transactionItemId: null },
      ],
    });

    const ordersWithoutLink = await Order.countDocuments({
      $or: [
        { transactionItemIds: { $exists: false } },
        { transactionItemIds: null },
        { transactionItemIds: [] },
      ],
    });

    // Check for orphaned STIs (sourceId doesn't exist)
    const orphanedSTIs = await SalesTransactionItem.aggregate([
      {
        $facet: {
          fromSales: [
            { $match: { sourceType: "SALE" } },
            {
              $lookup: {
                from: "sales",
                localField: "sourceId",
                foreignField: "_id",
                as: "sale",
              },
            },
            { $match: { sale: [] } },
          ],
          fromOrders: [
            { $match: { sourceType: "ORDER" } },
            {
              $lookup: {
                from: "orders",
                localField: "sourceId",
                foreignField: "_id",
                as: "order",
              },
            },
            { $match: { order: [] } },
          ],
        },
      },
      {
        $project: {
          orphanedCount: {
            $add: [
              { $size: "$fromSales" },
              { $size: "$fromOrders" },
            ],
          },
        },
      },
    ]);

    results.links = {
      salesWithoutLink,
      ordersWithoutLink,
      orphanedSTIs: orphanedSTIs[0]?.orphanedCount || 0,
    };

    // Print validation results
    console.log("📊 Validation Results:\n");
    console.log("Counts:");
    console.log(`  Total Sales: ${results.counts.totalSales}`);
    console.log(`  STIs from Sales: ${results.counts.stiFromSales}`);
    console.log(`  Sales with link: ${results.counts.salesWithLink}`);
    console.log(`  Total Orders: ${results.counts.totalOrders}`);
    console.log(`  STIs from Orders: ${results.counts.stiFromOrders}`);
    console.log(`  Orders with link: ${results.counts.ordersWithLink}\n`);

    console.log("Financial Totals:");
    console.log(
      `  Sales Total TTC: ${results.financials.salesTotalTTC} DZD`
    );
    console.log(
      `  STI Sales Total TTC: ${results.financials.stiSalesTotalTTC} DZD`
    );
    console.log(
      `  Match: ${results.financials.salesMatch ? "✅" : "❌"}`
    );
    console.log(
      `  Orders Total TTC: ${results.financials.ordersTotalTTC} DZD`
    );
    console.log(
      `  STI Orders Total TTC: ${results.financials.stiOrdersTotalTTC} DZD`
    );
    console.log(
      `  Match: ${results.financials.ordersMatch ? "✅" : "❌"}\n`
    );

    console.log("Status Consistency:");
    console.log(
      `  Status mismatches: ${results.status.saleStatusMismatches}`
    );
    if (results.status.saleStatusMismatches > 0) {
      console.log("  ⚠️  Warning: Some Sales have status mismatches with STI");
    } else {
      console.log("  ✅ All statuses match\n");
    }

    console.log("Links:");
    console.log(`  Sales without link: ${results.links.salesWithoutLink}`);
    console.log(`  Orders without link: ${results.links.ordersWithoutLink}`);
    console.log(`  Orphaned STIs: ${results.links.orphanedSTIs}\n`);

    // Check for errors
    // Note: For Orders, we check that each order has correct number of STIs
    // by verifying that orders with links have matching STI count
    const ordersWithCorrectSTIs = await Order.aggregate([
      {
        $match: {
          transactionItemIds: { $exists: true, $ne: [] },
        },
      },
      {
        $project: {
          itemCount: { $size: "$items" },
          stiCount: { $size: "$transactionItemIds" },
        },
      },
      {
        $match: {
          $expr: { $eq: ["$itemCount", "$stiCount"] },
        },
      },
    ]);

    const ordersWithIncorrectSTIs = await Order.aggregate([
      {
        $match: {
          transactionItemIds: { $exists: true, $ne: [] },
        },
      },
      {
        $project: {
          itemCount: { $size: "$items" },
          stiCount: { $size: "$transactionItemIds" },
        },
      },
      {
        $match: {
          $expr: { $ne: ["$itemCount", "$stiCount"] },
        },
      },
    ]);

    if (
      results.counts.totalSales !== results.counts.stiFromSales ||
      ordersWithIncorrectSTIs.length > 0 ||
      !results.financials.salesMatch ||
      !results.financials.ordersMatch ||
      results.status.saleStatusMismatches > 0 ||
      results.links.salesWithoutLink > 0 ||
      results.links.ordersWithoutLink > 0 ||
      results.links.orphanedSTIs > 0
    ) {
      results.errors.push("Validation found inconsistencies");
      if (ordersWithIncorrectSTIs.length > 0) {
        results.errors.push(
          `${ordersWithIncorrectSTIs.length} orders have incorrect STI count`
        );
      }
    }

    if (results.errors.length === 0) {
      console.log("✅ Validation passed: All checks successful\n");
    } else {
      console.log("❌ Validation found issues. Please review above.\n");
    }
  } catch (error) {
    results.errors.push(error.message);
    console.error("❌ Validation error:", error.message);
  }

  return results;
}

/**
 * Main execution
 */
async function main() {
  try {
    if (isValidateOnly) {
      // Validation only
      await validateMigration();
    } else {
      // Run migration
      console.log("🚀 Starting SalesTransactionItem backfill migration\n");
      console.log(`Mode: ${isDryRun ? "DRY RUN" : "LIVE"}\n`);

      // Migrate Sales
      console.log("=".repeat(60));
      console.log("PHASE 1: Migrating Sales");
      console.log("=".repeat(60) + "\n");
      const salesResults = await migrateSales({ dryRun: isDryRun });

      console.log("\n" + "=".repeat(60));
      console.log("Sales Migration Summary:");
      console.log("=".repeat(60));
      console.log(`Total Sales found: ${salesResults.total}`);
      console.log(`Migrated: ${salesResults.migrated}`);
      console.log(`Skipped (already exists): ${salesResults.skipped}`);
      console.log(`Errors: ${salesResults.errors}`);
      if (salesResults.errorDetails.length > 0) {
        console.log("\nError Details:");
        salesResults.errorDetails.slice(0, 10).forEach((err) => {
          console.log(`  - ${err.type} ${err.id}: ${err.error}`);
        });
        if (salesResults.errorDetails.length > 10) {
          console.log(
            `  ... and ${salesResults.errorDetails.length - 10} more errors`
          );
        }
      }

      // Migrate Orders
      console.log("\n" + "=".repeat(60));
      console.log("PHASE 2: Migrating Orders");
      console.log("=".repeat(60) + "\n");
      const ordersResults = await migrateOrders({ dryRun: isDryRun });

      console.log("\n" + "=".repeat(60));
      console.log("Orders Migration Summary:");
      console.log("=".repeat(60));
      console.log(`Total Orders found: ${ordersResults.total}`);
      console.log(`Migrated: ${ordersResults.migrated}`);
      console.log(`Skipped (already exists): ${ordersResults.skipped}`);
      console.log(`Errors: ${ordersResults.errors}`);
      if (ordersResults.errorDetails.length > 0) {
        console.log("\nError Details:");
        ordersResults.errorDetails.slice(0, 10).forEach((err) => {
          console.log(
            `  - ${err.type} ${err.id}${err.itemIndex !== undefined ? ` (item ${err.itemIndex})` : ""}: ${err.error}`
          );
        });
        if (ordersResults.errorDetails.length > 10) {
          console.log(
            `  ... and ${ordersResults.errorDetails.length - 10} more errors`
          );
        }
      }

      // Overall summary
      console.log("\n" + "=".repeat(60));
      console.log("OVERALL SUMMARY");
      console.log("=".repeat(60));
      console.log(
        `Total migrated: ${salesResults.migrated + ordersResults.migrated}`
      );
      console.log(
        `Total skipped: ${salesResults.skipped + ordersResults.skipped}`
      );
      console.log(
        `Total errors: ${salesResults.errors + ordersResults.errors}`
      );

      // Run validation
      if (!isDryRun) {
        console.log("\n" + "=".repeat(60));
        console.log("VALIDATION");
        console.log("=".repeat(60) + "\n");
        await validateMigration();
      } else {
        console.log(
          "\n⚠️  DRY RUN: Validation skipped. Run migration without --dry-run to validate."
        );
      }
    }

    console.log("\n✅ Migration script completed\n");
  } catch (error) {
    console.error("\n❌ Migration failed:", error);
    process.exit(1);
  } finally {
    await mongoose.connection.close();
    console.log("✅ Database connection closed");
  }
}

// Run main function
main();

