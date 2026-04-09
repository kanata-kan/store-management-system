/**
 * Product Price Range API Routes
 *
 * PATCH /api/products/[id]/price-range - Update product selling price range
 */

import ProductService from "@/lib/services/ProductService.js";
import { requireManager } from "@/lib/auth/middleware.js";
import { success, error } from "@/lib/api/response.js";
import connectDB from "@/lib/db/connect.js";

/**
 * PATCH /api/products/[id]/price-range
 * Update product selling price range (min/max)
 * Authorization: Manager only
 *
 * Body:
 * - priceRange: { min: number, max: number }
 */
export async function PATCH(request, { params }) {
  try {
    await connectDB();
    await requireManager(request);

    const { id } = params;
    const body = await request.json();
    const { priceRange } = body;

    // Validate priceRange
    if (!priceRange || typeof priceRange !== "object") {
      return error({
        message: "priceRange est requis",
        code: "VALIDATION_ERROR",
        status: 400,
      });
    }

    const { min, max } = priceRange;

    if (min === undefined || min === null || min <= 0) {
      return error({
        message: "Le prix minimum doit être supérieur à 0",
        code: "VALIDATION_ERROR",
        status: 400,
      });
    }

    if (max === undefined || max === null || max <= 0) {
      return error({
        message: "Le prix maximum doit être supérieur à 0",
        code: "VALIDATION_ERROR",
        status: 400,
      });
    }

    if (max < min) {
      return error({
        message: "Le prix maximum doit être supérieur ou égal au prix minimum",
        code: "VALIDATION_ERROR",
        status: 400,
      });
    }

    // Update product price range
    const updatedProduct = await ProductService.updateProduct(id, {
      priceRange: {
        min: Number(min),
        max: Number(max),
      },
    });

    return success(
      {
        id: updatedProduct._id,
        name: updatedProduct.name,
        priceRange: updatedProduct.priceRange,
      },
      200
    );
  } catch (err) {
    return error(err);
  }
}
