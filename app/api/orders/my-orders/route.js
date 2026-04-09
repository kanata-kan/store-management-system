/**
 * Cashier's Orders API Route (Phase 5.1)
 *
 * GET /api/orders/my-orders - Get cashier's own orders (workflow documents)
 * Authorization: Cashier + Manager (own orders only)
 * 
 * This endpoint allows cashiers to view their own orders.
 * Orders are workflow documents, not the source of truth for statistics.
 */

import OrderService from "@/lib/services/OrderService.js";
import { requireCashier } from "@/lib/auth/middleware.js";
import { success, error } from "@/lib/api/response.js";
import connectDB from "@/lib/db/connect.js";

/**
 * GET /api/orders/my-orders
 * Get cashier's own orders (workflow documents)
 * Authorization: Cashier + Manager (own orders only)
 * 
 * Query Parameters:
 * - startDate: Start date (ISO format, optional)
 * - endDate: End date (ISO format, optional)
 * - status: Filter by status: "active" | "cancelled" | "returned" | "all" (default: "all")
 * - page: Page number (default: 1)
 * - limit: Items per page (default: 20, max: 100)
 * - sortBy: Sort field (default: "createdAt")
 * - sortOrder: Sort order: "asc" | "desc" (default: "desc")
 */
export async function GET(request) {
  try {
    await connectDB();
    const user = await requireCashier(request);

    const { searchParams } = new URL(request.url);

    // Extract query parameters
    const page = parseInt(searchParams.get("page") || "1", 10);
    const limit = parseInt(searchParams.get("limit") || "20", 10);
    const status = searchParams.get("status") || "all";
    const startDate = searchParams.get("startDate") || null;
    const endDate = searchParams.get("endDate") || null;
    const sortBy = searchParams.get("sortBy") || "createdAt";
    const sortOrder = searchParams.get("sortOrder") || "desc";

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

    // Get orders for authenticated cashier only
    const result = await OrderService.getCashierOrders(user.id, options);

    return success(result.items, 200, {
      pagination: result.pagination,
    });
  } catch (err) {
    return error(err);
  }
}

