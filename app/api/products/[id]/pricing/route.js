/**
 * Product Pricing API
 *
 * 🔒 PRICING LIFECYCLE - Separate endpoint for managing product pricing
 *
 * GET /api/products/[id]/pricing - Get pricing info
 * PUT /api/products/[id]/pricing - Set or update price range
 * DELETE /api/products/[id]/pricing - Remove price range
 */

import PricingService from "@/lib/services/PricingService.js";
import {
  requireManager,
  requireCashier,
  getSession,
} from "@/lib/auth/middleware.js";
import { success, error } from "@/lib/api/response.js";
import connectDB from "@/lib/db/connect.js";

/**
 * GET /api/products/[id]/pricing
 * Get product pricing information
 * Authorization: Cashier or Manager
 */
export async function GET(request, { params }) {
  try {
    await connectDB();
    await requireCashier(request);

    const { id } = params;
    const pricing = await PricingService.getProductPricing(id);

    return success(pricing, 200);
  } catch (err) {
    console.error("Get pricing error:", err);
    return error({
      message: err.message || "Erreur lors de la récupération du prix",
      code: err.code || "PRICING_ERROR",
      status: err.statusCode || 500,
    });
  }
}

/**
 * PUT /api/products/[id]/pricing
 * Set or update product price range
 * Authorization: Manager only
 *
 * Body: { priceRange: { min: number, max: number } }
 */
export async function PUT(request, { params }) {
  try {
    await connectDB();
    await requireManager(request);

    const { id } = params;
    const body = await request.json();

    if (!body.priceRange) {
      return error({
        message: "priceRange est requis",
        code: "VALIDATION_ERROR",
        status: 400,
      });
    }

    // Get user session for audit
    const session = await getSession(request);
    const userId = session?.user?.id || null;

    const result = await PricingService.setProductPrice(
      id,
      body.priceRange,
      userId
    );

    return success(result, 200);
  } catch (err) {
    console.error("Set pricing error:", err);
    return error({
      message: err.message || "Erreur lors de la mise à jour du prix",
      code: err.code || "PRICING_ERROR",
      status: err.statusCode || 500,
    });
  }
}

/**
 * DELETE /api/products/[id]/pricing
 * Remove product price range (makes product non-sellable)
 * Authorization: Manager only
 */
export async function DELETE(request, { params }) {
  try {
    await connectDB();
    await requireManager(request);

    const { id } = params;

    // Get user session for audit
    const session = await getSession(request);
    const userId = session?.user?.id || null;

    const result = await PricingService.removeProductPrice(id, userId);

    return success(result, 200);
  } catch (err) {
    console.error("Remove pricing error:", err);
    return error({
      message: err.message || "Erreur lors de la suppression du prix",
      code: err.code || "PRICING_ERROR",
      status: err.statusCode || 500,
    });
  }
}
