/**
 * Reconciliation Health Check API Route
 *
 * GET /api/health/reconciliation - Get reconciliation health status
 */

import ReconciliationService from "@/lib/services/ReconciliationService.js";
import { success, error } from "@/lib/api/response.js";
import connectDB from "@/lib/db/connect.js";

/**
 * GET /api/health/reconciliation
 * Get reconciliation health status
 * Authorization: Public (for monitoring tools)
 */
export async function GET(request) {
  try {
    await connectDB();

    const healthStatus = await ReconciliationService.getHealthStatus();

    // Return appropriate HTTP status based on health
    const httpStatus = healthStatus.status === "critical" ? 503 : healthStatus.status === "degraded" ? 200 : 200;

    return success(healthStatus, httpStatus);
  } catch (err) {
    return error(err);
  }
}

