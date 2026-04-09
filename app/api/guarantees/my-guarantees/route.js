/**
 * Cashier's Guarantees API Route
 *
 * GET /api/guarantees/my-guarantees - Get cashier's guarantees with filters
 * Authorization: Cashier + Manager
 */

import GuaranteeService from "@/lib/services/GuaranteeService.js";
import { requireCashier } from "@/lib/auth/middleware.js";
import { success, error } from "@/lib/api/response.js";
import connectDB from "@/lib/db/connect.js";

/**
 * GET /api/guarantees/my-guarantees
 * Get cashier's guarantees with filters, sorting, and pagination
 * Authorization: Cashier + Manager
 */
export async function GET(request) {
  try {
    await connectDB();
    const user = await requireCashier(request);

    const { searchParams } = new URL(request.url);

    // Extract query parameters
    const page = parseInt(searchParams.get("page") || "1", 10);
    const limit = parseInt(searchParams.get("limit") || "15", 10);
    const status = searchParams.get("status") || "all";
    const startDate = searchParams.get("startDate") || null;
    const endDate = searchParams.get("endDate") || null;
    const sortBy = searchParams.get("sortBy") || "createdAt";
    const sortOrder = searchParams.get("sortOrder") || "desc";
    const q = searchParams.get("q") || null;
    const searchType = searchParams.get("searchType") || "all";
    const guaranteeNumber = searchParams.get("guaranteeNumber") || null;

    // Build options object
    const options = {
      page,
      limit,
      status,
      startDate,
      endDate,
      sortBy,
      sortOrder,
    };

    // Add optional filters
    if (q) {
      options.q = q;
      options.searchType = searchType;
    }
    if (guaranteeNumber) options.guaranteeNumber = guaranteeNumber;

    // Get guarantees - STRICTLY filter by cashierId
    const result = await GuaranteeService.getCashierGuarantees(
      user.id,
      options
    );

    return success(result.guarantees, 200, {
      pagination: result.pagination,
      stats: result.stats,
    });
  } catch (err) {
    return error(err);
  }
}
