/**
 * Supplier Purchases API Routes
 *
 * GET /api/finance/purchases - Get purchases with filtering and pagination
 * POST /api/finance/purchases - Create a new purchase (Manager only)
 */

import {
  validateSupplierPurchase,
  validateSupplierPurchaseFilters,
} from "@/lib/validation/supplierPurchase.validation.js";
import SupplierPurchaseService from "@/lib/services/SupplierPurchaseService.js";
import { requireManager } from "@/lib/auth/middleware.js";
import { success, error } from "@/lib/api/response.js";
import connectDB from "@/lib/db/connect.js";

/**
 * GET /api/finance/purchases
 * Get purchases with optional filtering, pagination, and sorting
 * Authorization: Manager only
 * Query params: supplier, startDate, endDate, minAmount, maxAmount, status, search, page, limit, sortBy, sortOrder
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
      search: searchParams.get("search") || undefined,
      page: searchParams.get("page") || 1,
      limit: searchParams.get("limit") || 20,
      sortBy: searchParams.get("sortBy") || "purchaseDate",
      sortOrder: searchParams.get("sortOrder") || "desc",
    };

    // Validate filters
    const validatedFilters = validateSupplierPurchaseFilters(filters);

    // Get purchases
    const result = await SupplierPurchaseService.getPurchases(validatedFilters);

    return success(result.data, 200, {
      pagination: result.pagination,
    });
  } catch (err) {
    return error(err);
  }
}

/**
 * POST /api/finance/purchases
 * Create a new supplier purchase
 * Authorization: Manager only
 */
export async function POST(request) {
  try {
    await connectDB();
    const manager = await requireManager(request);

    const body = await request.json();
    const validated = validateSupplierPurchase(body);

    // Add createdBy from authenticated manager
    const purchase = await SupplierPurchaseService.createPurchase({
      ...validated,
      createdBy: manager.id,
    });

    return success(purchase, 201);
  } catch (err) {
    return error(err);
  }
}

