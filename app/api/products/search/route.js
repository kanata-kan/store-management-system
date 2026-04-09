/**
 * Product Search API Route
 *
 * GET /api/products/search - Advanced product search using UnifiedSearchService (Phase 2)
 * Authorization: Manager + Cashier
 */

import ProductService from "@/lib/services/ProductService.js";
import { requireCashier } from "@/lib/auth/middleware.js";
import { error } from "@/lib/api/response.js";
import connectDB from "@/lib/db/connect.js";

/**
 * GET /api/products/search
 * Search products using the new UnifiedSearchService architecture
 * Returns data, pagination, and search metadata
 * Authorization: Manager + Cashier
 */
export async function GET(request) {
  try {
    await connectDB();
    await requireCashier(request);

    const { searchParams } = new URL(request.url);

    const query = (searchParams.get("q") || "").trim();

    if (!query) {
      return error({
        message: "Le paramètre de recherche 'q' est requis.",
        code: "VALIDATION_ERROR",
        status: 400,
      });
    }

    // Parse search options
    const options = {};

    // Pagination
    if (searchParams.get("page")) {
      options.page = parseInt(searchParams.get("page"), 10);
    }
    if (searchParams.get("limit")) {
      options.limit = parseInt(searchParams.get("limit"), 10);
    }

    // Sorting
    if (searchParams.get("sortBy")) {
      options.sortBy = searchParams.get("sortBy");
    }
    if (searchParams.get("sortOrder")) {
      options.sortOrder = searchParams.get("sortOrder");
    }

    // Use the new searchProductsV2 method
    const result = await ProductService.searchProductsV2(query, options);

    return Response.json({
      status: "success",
      data: result.data,
      meta: {
        pagination: result.pagination,
        search: result.search,
      },
    });
  } catch (err) {
    return error(err);
  }
}
