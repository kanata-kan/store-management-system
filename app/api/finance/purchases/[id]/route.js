/**
 * Supplier Purchase by ID API Routes
 *
 * GET /api/finance/purchases/[id] - Get purchase by ID
 * PUT /api/finance/purchases/[id] - Update purchase (Manager only)
 * DELETE /api/finance/purchases/[id] - Cancel purchase (Manager only)
 */

import { validateUpdateSupplierPurchase } from "@/lib/validation/supplierPurchase.validation.js";
import SupplierPurchaseService from "@/lib/services/SupplierPurchaseService.js";
import { requireManager } from "@/lib/auth/middleware.js";
import { success, error } from "@/lib/api/response.js";
import connectDB from "@/lib/db/connect.js";

/**
 * GET /api/finance/purchases/[id]
 * Get purchase by ID
 * Authorization: Manager only
 */
export async function GET(request, { params }) {
  try {
    await connectDB();
    await requireManager(request);

    const { id } = params;

    if (!id) {
      return error(
        new Error("Purchase ID is required"),
        "VALIDATION_ERROR",
        400
      );
    }

    const purchase = await SupplierPurchaseService.getPurchaseById(id);

    return success(purchase);
  } catch (err) {
    return error(err);
  }
}

/**
 * PUT /api/finance/purchases/[id]
 * Update purchase
 * Authorization: Manager only
 */
export async function PUT(request, { params }) {
  try {
    await connectDB();
    await requireManager(request);

    const { id } = params;

    if (!id) {
      return error(
        new Error("Purchase ID is required"),
        "VALIDATION_ERROR",
        400
      );
    }

    const body = await request.json();
    const validated = validateUpdateSupplierPurchase(body);

    const purchase = await SupplierPurchaseService.updatePurchase(id, validated);

    return success(purchase);
  } catch (err) {
    return error(err);
  }
}

/**
 * DELETE /api/finance/purchases/[id]
 * Cancel purchase (soft delete)
 * Authorization: Manager only
 */
export async function DELETE(request, { params }) {
  try {
    await connectDB();
    const manager = await requireManager(request);

    const { id } = params;

    if (!id) {
      return error(
        new Error("Purchase ID is required"),
        "VALIDATION_ERROR",
        400
      );
    }

    // Get cancellation reason from query params or body
    const { searchParams } = new URL(request.url);
    let cancellationReason = searchParams.get("reason") || null;

    // Try to get from body if not in query
    if (!cancellationReason) {
      try {
        const body = await request.json();
        cancellationReason = body.reason || null;
      } catch {
        // Body might be empty, that's okay
      }
    }

    const purchase = await SupplierPurchaseService.cancelPurchase(
      id,
      manager.id,
      cancellationReason
    );

    return success(purchase);
  } catch (err) {
    return error(err);
  }
}

