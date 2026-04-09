/**
 * Transactions API Route (Manager Dashboard)
 *
 * GET /api/transactions - Get all transactions from STI (read-only)
 * Authorization: Manager only
 *
 * This endpoint provides a unified view of all transactions (Sale + Order) from STI.
 * It ensures that the list matches exactly what is counted in statistics.
 */

import SaleService from "@/lib/services/SaleService.js";
import { requireManager } from "@/lib/auth/middleware.js";
import { success, error } from "@/lib/api/response.js";
import connectDB from "@/lib/db/connect.js";

/**
 * GET /api/transactions
 * Get all transactions from STI (read-only)
 * Authorization: Manager only
 *
 * Query Parameters:
 * - sourceType: Filter by source type: "SALE" | "ORDER" | "all" (default: "all")
 * - productId: Filter by product ID (optional)
 * - cashierId: Filter by cashier ID (optional)
 * - startDate: Start date (ISO format, optional)
 * - endDate: End date (ISO format, optional)
 * - status: Filter by status: "active" | "cancelled" | "returned" | "all" (default: "all")
 * - page: Page number (default: 1)
 * - limit: Items per page (default: 20, max: 1000)
 * - sortBy: Sort field (default: "transactionDate")
 * - sortOrder: Sort order: "asc" | "desc" (default: "desc")
 */
export async function GET(request) {
  try {
    await connectDB();
    await requireManager(request);

    const { searchParams } = new URL(request.url);

    // Extract query parameters
    const page = parseInt(searchParams.get("page") || "1", 10);
    const limit = parseInt(searchParams.get("limit") || "20", 10);
    const sourceType = searchParams.get("sourceType") || "all";
    const productId = searchParams.get("productId") || null;
    const cashierId = searchParams.get("cashierId") || null;
    const status = searchParams.get("status") || "all";
    const startDate = searchParams.get("startDate") || null;
    const endDate = searchParams.get("endDate") || null;
    const sortBy = searchParams.get("sortBy") || "transactionDate";
    const sortOrder = searchParams.get("sortOrder") || "desc";

    // Build options object
    const options = {
      page,
      limit,
      sourceType,
      productId,
      cashierId,
      status,
      startDate,
      endDate,
      sortBy,
      sortOrder,
    };

    // Get transactions and stats in parallel
    const [result, stats] = await Promise.all([
      SaleService.getAllTransactions(options),
      SaleService.getTransactionStats(options),
    ]);

    return success(result.items, 200, {
      pagination: result.pagination,
      stats,
    });
  } catch (err) {
    return error(err);
  }
}
