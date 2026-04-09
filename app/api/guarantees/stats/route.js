/**
 * Guarantee Statistics API Route
 *
 * GET /api/guarantees/stats - Get warranty statistics
 */

import GuaranteeService from "@/lib/services/GuaranteeService.js";
import { requireManager } from "@/lib/auth/middleware.js";
import { success, error } from "@/lib/api/response.js";
import connectDB from "@/lib/db/connect.js";

/**
 * GET /api/guarantees/stats
 * Get warranty statistics (total, active, claimed, expired, expiring soon)
 * Authorization: Manager only
 */
export async function GET(request) {
  try {
    await connectDB();
    await requireManager(request);

    const stats = await GuaranteeService.getWarrantyStats();

    return success(stats, 200);
  } catch (err) {
    return error(err);
  }
}
