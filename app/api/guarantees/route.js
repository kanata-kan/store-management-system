/**
 * Guarantees API Routes
 *
 * GET /api/guarantees - Get all guarantees with filters and pagination (Manager only)
 */

import GuaranteeService from "@/lib/services/GuaranteeService.js";
import { requireManager } from "@/lib/auth/middleware.js";
import { success, error } from "@/lib/api/response.js";
import connectDB from "@/lib/db/connect.js";

/**
 * GET /api/guarantees
 * Get all guarantees with filters, sorting, and pagination
 * Authorization: Manager only
 */
export async function GET(request) {
  try {
    await connectDB();
    await requireManager(request);

    const { searchParams } = new URL(request.url);

    const queryParams = {};

    if (searchParams.get("q")) {
      queryParams.q = searchParams.get("q");
    }
    if (searchParams.get("searchType")) {
      queryParams.searchType = searchParams.get("searchType");
    }
    if (searchParams.get("guaranteeNumber")) {
      queryParams.guaranteeNumber = searchParams.get("guaranteeNumber");
    }
    if (searchParams.get("serialNumber")) {
      queryParams.serialNumber = searchParams.get("serialNumber");
    }
    if (searchParams.get("warrantyStatus")) {
      queryParams.warrantyStatus = searchParams.get("warrantyStatus");
    }
    if (searchParams.get("startDate")) {
      queryParams.startDate = searchParams.get("startDate");
    }
    if (searchParams.get("endDate")) {
      queryParams.endDate = searchParams.get("endDate");
    }
    if (searchParams.get("expiringSoon")) {
      queryParams.expiringSoon = searchParams.get("expiringSoon");
    }
    if (searchParams.get("status")) {
      queryParams.status = searchParams.get("status");
    }
    if (searchParams.get("cashierId")) {
      queryParams.cashierId = searchParams.get("cashierId");
    }
    if (searchParams.get("customerType")) {
      queryParams.customerType = searchParams.get("customerType");
    }

    queryParams.page = searchParams.get("page") || "1";
    queryParams.limit = searchParams.get("limit") || "20";
    queryParams.sortBy = searchParams.get("sortBy") || "createdAt";
    queryParams.sortOrder = searchParams.get("sortOrder") || "desc";

    if (!queryParams.status) {
      queryParams.status = "all";
    }

    const result = await GuaranteeService.getGuarantees(queryParams);

    return success(result.guarantees, 200, {
      pagination: result.pagination,
    });
  } catch (err) {
    return error(err);
  }
}
