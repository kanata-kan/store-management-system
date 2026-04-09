/**
 * Products API Routes
 *
 * GET /api/products - Get all products with filters and pagination
 * POST /api/products - Create a new product (Manager only)
 */

import { revalidatePath } from "next/cache";
import { validateCreateProduct } from "@/lib/validation/product.validation.js";
import ProductService from "@/lib/services/ProductService.js";
import { requireManager, requireCashier } from "@/lib/auth/middleware.js";
import { success, error } from "@/lib/api/response.js";
import connectDB from "@/lib/db/connect.js";

/**
 * GET /api/products
 * Get all products with filters, sorting, and pagination
 * Authorization: Manager + Cashier
 */
export async function GET(request) {
  try {
    await connectDB();
    await requireCashier(request);

    const { searchParams } = new URL(request.url);

    // Parse query parameters
    const filters = {};
    if (searchParams.get("name")) {
      filters.name = searchParams.get("name");
    }
    if (searchParams.get("brandId")) {
      filters.brandId = searchParams.get("brandId");
    }
    if (searchParams.get("categoryId")) {
      filters.categoryId = searchParams.get("categoryId");
    }
    if (searchParams.get("subCategoryId")) {
      filters.subCategoryId = searchParams.get("subCategoryId");
    }
    if (searchParams.get("stockLevel")) {
      filters.stockLevel = searchParams.get("stockLevel");
    }
    if (searchParams.get("alertLevel")) {
      filters.alertLevel = searchParams.get("alertLevel");
    }
    if (searchParams.get("minPrice")) {
      filters.minPrice = parseFloat(searchParams.get("minPrice"));
    }
    if (searchParams.get("maxPrice")) {
      filters.maxPrice = parseFloat(searchParams.get("maxPrice"));
    }

    // Pagination
    const page = parseInt(searchParams.get("page") || "1", 10);
    const limit = parseInt(searchParams.get("limit") || "20", 10);

    // Sorting
    const sortBy = searchParams.get("sortBy") || "createdAt";
    const sortOrder = searchParams.get("sortOrder") || "desc";

    // Check if stats are requested
    const includeStats = searchParams.get("includeStats") === "true";

    filters.page = page;
    filters.limit = limit;
    filters.sortBy = sortBy;
    filters.sortOrder = sortOrder;

    // Get products and optionally stats in parallel
    const promises = [ProductService.getProducts(filters)];
    if (includeStats) {
      promises.push(
        ProductService.getProductStats({
          brandId: filters.brandId,
          categoryId: filters.categoryId,
          subCategoryId: filters.subCategoryId,
        })
      );
    }

    const results = await Promise.all(promises);
    const result = results[0];
    const stats = includeStats ? results[1] : null;

    return success(result.items, 200, {
      pagination: result.pagination,
      ...(stats && { stats }),
    });
  } catch (err) {
    return error(err);
  }
}

/**
 * POST /api/products
 * Create a new product
 * Authorization: Manager only
 */
export async function POST(request) {
  try {
    await connectDB();
    await requireManager(request);

    const body = await request.json();
    const validated = validateCreateProduct(body);

    const product = await ProductService.createProduct(validated);

    // Invalidate products list cache to ensure fresh data on redirect
    revalidatePath("/dashboard/products");

    return success(product, 201);
  } catch (err) {
    return error(err);
  }
}
