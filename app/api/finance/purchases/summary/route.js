/**
 * Supplier Purchases Summary API Route
 *
 * GET /api/finance/purchases/summary - Get purchase summary (totals and statistics)
 * Authorization: Manager only
 */

import { validateSupplierPurchaseFilters } from "@/lib/validation/supplierPurchase.validation.js";
import SupplierPurchaseService from "@/lib/services/SupplierPurchaseService.js";
import { requireManager } from "@/lib/auth/middleware.js";
import { success, error } from "@/lib/api/response.js";
import connectDB from "@/lib/db/connect.js";

/**
 * GET /api/finance/purchases/summary
 * Get purchase summary with totals, averages, and counts
 * Authorization: Manager only
 * Query params: supplier, startDate, endDate, minAmount, maxAmount, status
 */
export async function GET(request) {
  try {
    await connectDB();
    await requireManager(request);

    const { searchParams } = new URL(request.url);

    // Build filters object
    const filters = {
      supplier: searchParams.get("supplier") || undefined,
      startDate: searchParams.get("startDate") || undefined,
      endDate: searchParams.get("endDate") || undefined,
      minAmount: searchParams.get("minAmount")
        ? parseFloat(searchParams.get("minAmount"))
        : undefined,
      maxAmount: searchParams.get("maxAmount")
        ? parseFloat(searchParams.get("maxAmount"))
        : undefined,
      status: searchParams.get("status") || "all",
    };

    // Validate filters
    const validatedFilters = validateSupplierPurchaseFilters(filters);

    // Get summary
    const summary = await SupplierPurchaseService.getSummary(validatedFilters);

    return success(summary);
  } catch (err) {
    return error(err);
  }
}

