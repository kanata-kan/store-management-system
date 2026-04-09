/**
 * Cashier's Transactions API Route (Phase 5.1)
 *
 * GET /api/transactions/my-transactions - Get cashier's transactions from STI (read-only)
 * Authorization: Cashier + Manager
 * 
 * This endpoint provides a unified view of all transactions (Sale + Order) from STI.
 * It ensures that the list matches exactly what is counted in statistics.
 */

import SaleService from "@/lib/services/SaleService.js";
import { requireCashier } from "@/lib/auth/middleware.js";
import { success, error } from "@/lib/api/response.js";
import connectDB from "@/lib/db/connect.js";

/**
 * GET /api/transactions/my-transactions
 * Get cashier's transactions from STI (read-only)
 * Authorization: Cashier + Manager
 * 
 * Query Parameters:
 * - startDate: Start date (ISO format, optional)
 * - endDate: End date (ISO format, optional)
 * - status: Filter by status: "active" | "cancelled" | "returned" | "all" (default: "all")
 * - page: Page number (default: 1)
 * - limit: Items per page (default: 20, max: 100)
 * - sortBy: Sort field (default: "transactionDate")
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
    const sortBy = searchParams.get("sortBy") || "transactionDate";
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

    // Get transactions from STI (read-only)
    const result = await SaleService.getCashierTransactions(user.id, options);

    return success(result.items, 200, {
      pagination: result.pagination,
    });
  } catch (err) {
    return error(err);
  }
}

