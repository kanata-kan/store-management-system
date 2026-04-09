/**
 * Reconciliation API Routes
 *
 * GET /api/admin/reconciliation - Run full reconciliation and return report
 * POST /api/admin/reconciliation/fix - Auto-fix repairable inconsistencies
 */

import ReconciliationService from "@/lib/services/ReconciliationService.js";
import { requireManager } from "@/lib/auth/middleware.js";
import { success, error } from "@/lib/api/response.js";
import connectDB from "@/lib/db/connect.js";

/**
 * GET /api/admin/reconciliation
 * Run full reconciliation and return comprehensive report
 * Authorization: Manager only
 */
export async function GET(request) {
  try {
    await connectDB();
    await requireManager(request);

    const searchParams = request.nextUrl.searchParams;
    const staleThresholdMinutes = parseInt(
      searchParams.get("staleThresholdMinutes") || "5",
      10
    );

    const report = await ReconciliationService.runFullReconciliation({
      staleThresholdMinutes,
    });

    return success(report, 200);
  } catch (err) {
    return error(err);
  }
}

/**
 * POST /api/admin/reconciliation/fix
 * Auto-fix repairable inconsistencies
 * Authorization: Manager only
 */
export async function POST(request) {
  try {
    await connectDB();
    await requireManager(request);

    const body = await request.json();
    const { action, options = {} } = body;

    if (!action) {
      return error({
        message: "Action is required",
        code: "VALIDATION_ERROR",
        status: 400,
      });
    }

    let result = null;

    switch (action) {
      case "retryMissingInvoices":
        result = await ReconciliationService.retryMissingInvoices(
          options.orderIds,
          options.maxAttempts || 3
        );
        break;

      case "fixOrphanedInvoices":
        result = await ReconciliationService.fixOrphanedInvoices(
          options.invoiceIds
        );
        break;

      case "syncStatusMismatches":
        result = await ReconciliationService.syncStatusMismatches(
          options.orderIds
        );
        break;

      case "fixAll": {
        // Fix all repairable issues
        const [missingResult, orphanedResult, statusResult] = await Promise.all(
          [
            ReconciliationService.retryMissingInvoices(),
            ReconciliationService.fixOrphanedInvoices(),
            ReconciliationService.syncStatusMismatches(),
          ]
        );

        result = {
          missingInvoices: missingResult,
          orphanedInvoices: orphanedResult,
          statusMismatches: statusResult,
          summary: {
            totalAttempted:
              missingResult.attempted +
              orphanedResult.attempted +
              statusResult.attempted,
            totalSucceeded:
              missingResult.succeeded +
              orphanedResult.succeeded +
              statusResult.succeeded,
            totalFailed:
              missingResult.failed +
              orphanedResult.failed +
              statusResult.failed,
          },
        };
        break;
      }

      default:
        return error({
          message: `Unknown action: ${action}`,
          code: "VALIDATION_ERROR",
          status: 400,
        });
    }

    return success(result, 200);
  } catch (err) {
    return error(err);
  }
}
