/**
 * Reconciliation Metrics API Route
 *
 * GET /api/admin/reconciliation/metrics - Get lightweight reconciliation metrics
 */

import ReconciliationService from "@/lib/services/ReconciliationService.js";
import { requireManager } from "@/lib/auth/middleware.js";
import { success, error } from "@/lib/api/response.js";
import connectDB from "@/lib/db/connect.js";

/**
 * GET /api/admin/reconciliation/metrics
 * Get lightweight reconciliation metrics
 * Authorization: Manager only
 */
export async function GET(request) {
  try {
    await connectDB();
    await requireManager(request);

    const metrics = await ReconciliationService.getMetrics();

    return success(metrics, 200);
  } catch (err) {
    return error(err);
  }
}

