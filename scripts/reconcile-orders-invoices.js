/**
 * Reconciliation Background Job
 *
 * This script runs periodically (via cron) to detect and report
 * accounting inconsistencies between Orders and Invoices.
 *
 * Usage:
 *   node scripts/reconcile-orders-invoices.js [--fix] [--stale-threshold=5]
 *
 * Options:
 *   --fix: Auto-fix repairable inconsistencies
 *   --stale-threshold=N: Minutes threshold for stale invoices (default: 5)
 */

// Load environment variables
import dotenv from "dotenv";
import { fileURLToPath } from "url";
import { dirname, resolve } from "path";
import { existsSync } from "fs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load .env from project root
const envPath = resolve(__dirname, "..", ".env");
if (existsSync(envPath)) {
  dotenv.config({ path: envPath });
}

import ReconciliationService from "../lib/services/ReconciliationService.js";
import connectDB from "../lib/db/connect.js";

// Parse command line arguments
const args = process.argv.slice(2);
const shouldFix = args.includes("--fix");
const staleThresholdArg = args.find((arg) => arg.startsWith("--stale-threshold="));
const staleThresholdMinutes = staleThresholdArg
  ? parseInt(staleThresholdArg.split("=")[1], 10)
  : 5;

async function main() {
  try {
    console.log("[Reconciliation] Starting reconciliation check...");
    console.log(`[Reconciliation] Stale threshold: ${staleThresholdMinutes} minutes`);
    console.log(`[Reconciliation] Auto-fix: ${shouldFix ? "enabled" : "disabled"}`);

    // Connect to database
    await connectDB();
    console.log("[Reconciliation] Database connected");

    // Run full reconciliation
    const report = await ReconciliationService.runFullReconciliation({
      staleThresholdMinutes,
    });

    // Log summary
    console.log("\n[Reconciliation] Summary:");
    console.log(`  Missing Invoices (stale): ${report.missingInvoices.stale}`);
    console.log(`  Orphaned Invoices: ${report.orphanedInvoices.count}`);
    console.log(`  Status Mismatches: ${report.statusMismatches.count}`);
    console.log(`  Broken References: ${report.brokenReferences.total}`);
    console.log(`  Stale Invoices: ${report.staleInvoices.count}`);
    console.log(`  Total Issues: ${report.summary.totalIssues}`);
    console.log(`  Critical Issues: ${report.summary.criticalIssues}`);
    console.log(`  Repairable Issues: ${report.summary.repairableIssues}`);

    // Auto-fix if enabled
    if (shouldFix && report.summary.repairableIssues > 0) {
      console.log("\n[Reconciliation] Auto-fixing repairable issues...");

      const fixResults = {
        missingInvoices: null,
        orphanedInvoices: null,
        statusMismatches: null,
      };

      // Fix missing invoices
      if (report.missingInvoices.stale > 0) {
        console.log(`  Retrying ${report.missingInvoices.stale} missing invoices...`);
        fixResults.missingInvoices = await ReconciliationService.retryMissingInvoices();
        console.log(
          `    Succeeded: ${fixResults.missingInvoices.succeeded}, Failed: ${fixResults.missingInvoices.failed}`
        );
      }

      // Fix orphaned invoices
      if (report.orphanedInvoices.count > 0) {
        console.log(`  Fixing ${report.orphanedInvoices.count} orphaned invoices...`);
        fixResults.orphanedInvoices = await ReconciliationService.fixOrphanedInvoices();
        console.log(
          `    Succeeded: ${fixResults.orphanedInvoices.succeeded}, Failed: ${fixResults.orphanedInvoices.failed}`
        );
      }

      // Fix status mismatches
      if (report.statusMismatches.count > 0) {
        console.log(`  Syncing ${report.statusMismatches.count} status mismatches...`);
        fixResults.statusMismatches = await ReconciliationService.syncStatusMismatches();
        console.log(
          `    Succeeded: ${fixResults.statusMismatches.succeeded}, Failed: ${fixResults.statusMismatches.failed}`
        );
      }

      // Log errors if any
      const allErrors = [
        ...(fixResults.missingInvoices?.errors || []),
        ...(fixResults.orphanedInvoices?.errors || []),
        ...(fixResults.statusMismatches?.errors || []),
      ];

      if (allErrors.length > 0) {
        console.log("\n[Reconciliation] Fix Errors:");
        allErrors.forEach((err) => {
          console.error(`  - ${JSON.stringify(err)}`);
        });
      }
    }

    // Alert on critical issues
    if (report.summary.criticalIssues > 0) {
      console.error(
        `\n[Reconciliation] ⚠️  CRITICAL: ${report.summary.criticalIssues} broken references detected!`
      );
      console.error("[Reconciliation] Manual intervention required.");
      process.exit(1);
    }

    // Alert on high number of issues
    if (report.summary.totalIssues > 10) {
      console.warn(
        `\n[Reconciliation] ⚠️  WARNING: ${report.summary.totalIssues} total issues detected.`
      );
    }

    console.log("\n[Reconciliation] Reconciliation check completed successfully.");

    // Exit with appropriate code
    process.exit(report.summary.totalIssues > 0 ? 1 : 0);
  } catch (error) {
    console.error("[Reconciliation] Error during reconciliation:", error);
    process.exit(1);
  }
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('reconcile-orders-invoices.js')) {
  main();
}

export default main;

