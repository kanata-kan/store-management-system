/**
 * Opening Stock Initialization API Routes
 *
 * GET /api/opening-stock - Get initialization status
 * POST /api/opening-stock - Initialize opening stock for a product or all products
 */

import OpeningStockService from "@/lib/services/OpeningStockService.js";
import { requireManager } from "@/lib/auth/middleware.js";
import { success, error } from "@/lib/api/response.js";
import connectDB from "@/lib/db/connect.js";

/**
 * GET /api/opening-stock
 * Get opening stock initialization status
 * Authorization: Manager only
 */
export async function GET(request) {
  try {
    await connectDB();
    await requireManager(request);

    const status = await OpeningStockService.getInitializationStatus();

    return success(status);
  } catch (err) {
    return error(err);
  }
}

/**
 * POST /api/opening-stock
 * Initialize opening stock for a product or all products
 * Authorization: Manager only
 *
 * Body:
 * - productId: string (optional) - Initialize single product
 * - initializeAll: boolean (optional) - Initialize all pending products
 */
export async function POST(request) {
  try {
    await connectDB();
    const user = await requireManager(request);

    const body = await request.json();
    const { productId, initializeAll } = body;

    if (initializeAll) {
      // Initialize all products with legacy data
      const result = await OpeningStockService.initializeAllProducts(user.id);
      return success(result, 200);
    }

    if (productId) {
      // Initialize single product
      const result = await OpeningStockService.initializeProduct({
        productId,
        userId: user.id,
        note: body.note || null,
      });
      return success(result, 201);
    }

    return error({
      message: "Either productId or initializeAll is required",
      code: "VALIDATION_ERROR",
      status: 400,
    });
  } catch (err) {
    return error(err);
  }
}
