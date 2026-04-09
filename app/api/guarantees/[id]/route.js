/**
 * Guarantee Detail API Route
 *
 * GET /api/guarantees/[id] - Get single guarantee by ID
 * PATCH /api/guarantees/[id] - Update guarantee status (e.g., mark as claimed)
 */

import GuaranteeService from "@/lib/services/GuaranteeService.js";
import { requireCashier, requireManager } from "@/lib/auth/middleware.js";
import { success, error } from "@/lib/api/response.js";
import connectDB from "@/lib/db/connect.js";

/**
 * GET /api/guarantees/[id]
 * Get single guarantee by ID
 * Authorization: Cashier or Manager
 */
export async function GET(request, { params }) {
  try {
    await connectDB();
    await requireCashier(request);

    const { id } = await params;

    if (!id) {
      return error(
        new Error("Guarantee ID is required"),
        "VALIDATION_ERROR",
        400
      );
    }

    const guarantee = await GuaranteeService.getGuaranteeById(id);

    return success(guarantee, 200);
  } catch (err) {
    return error(err);
  }
}

/**
 * PATCH /api/guarantees/[id]
 * Update guarantee status (e.g., mark as claimed)
 * Authorization: Manager only
 */
export async function PATCH(request, { params }) {
  try {
    await connectDB();
    await requireManager(request);

    const { id } = await params;

    if (!id) {
      return error(
        new Error("Guarantee ID is required"),
        "VALIDATION_ERROR",
        400
      );
    }

    const body = await request.json();
    const { status, claimNotes } = body;

    const guarantee = await GuaranteeService.updateGuaranteeStatus(id, {
      status,
      claimNotes,
    });

    return success(guarantee, 200);
  } catch (err) {
    return error(err);
  }
}
