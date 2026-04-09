/**
 * System Health API Route
 *
 * GET /api/system/health - Get comprehensive system health report
 * Phase 4: Validation & Monitoring endpoint
 *
 * Authorization: Public (for monitoring tools) or Manager (for detailed reports)
 */

import ReconciliationService from "@/lib/services/ReconciliationService.js";
import { success, error } from "@/lib/api/response.js";
import connectDB from "@/lib/db/connect.js";

/**
 * GET /api/system/health
 * Get comprehensive system health report
 * Authorization: Public (for monitoring) or Manager (for detailed)
 * 
 * Returns health report according to Monitoring Execution Specification SECTION C
 * HTTP Status: 200 for HEALTHY/WARNING, 503 for CRITICAL
 */
export async function GET(request) {
  try {
    await connectDB();

    // Get system health report
    const healthReport = await ReconciliationService.getSystemHealth();

    // Determine HTTP status based on global status
    // HEALTHY or WARNING → HTTP 200
    // CRITICAL → HTTP 503
    const httpStatus = healthReport.status === "CRITICAL" ? 503 : 200;

    // Return response with exact structure required by specification
    return success(healthReport, httpStatus);
  } catch (err) {
    // Never fail the health check endpoint
    console.error("[System Health] Error:", err);
    return success(
      {
        status: "WARNING",
        score: 0,
        timestamp: new Date().toISOString(),
        summary: {
          totalSTI: 0,
          anomalies: 0,
          criticalIssues: 0,
          warningIssues: 0,
          infoIssues: 0,
        },
        checks: {
          connection: {
            status: "CRITICAL",
            readyState: 0,
            disconnectedDuration: null,
            errorCount: 0,
          },
          missingSTI: { sales: 0, orders: 0, items: [] },
          orphanedSTI: { count: 0, items: [] },
          statusMismatch: { count: 0, items: [] },
          stockMismatch: { count: 0, items: [] },
          brokenReferences: { total: 0, items: { orders: [], invoices: [] } },
          staleInvoices: { count: 0, items: [] },
        },
      },
      200
    );
  }
}

