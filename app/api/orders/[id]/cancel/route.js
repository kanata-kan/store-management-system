/**
 * Order Cancellation API Route
 *
 * POST /api/orders/[id]/cancel - Cancel an order (Manager only)
 */

import OrderService from "@/lib/services/OrderService.js";
import { requireManager } from "@/lib/auth/middleware.js";
import { success, error } from "@/lib/api/response.js";
import connectDB from "@/lib/db/connect.js";

/**
 * POST /api/orders/[id]/cancel
 * Cancel an order
 * Authorization: Manager only
 */
export async function POST(request, { params }) {
  try {
    await connectDB();
    const user = await requireManager(request);

    const { id } = params;
    const body = await request.json();

    if (!id) {
      return error({
        message: "Order ID is required",
        code: "VALIDATION_ERROR",
        status: 400,
      });
    }

    if (!body.reason || !body.reason.trim()) {
      return error({
        message: "Cancellation reason is required",
        code: "VALIDATION_ERROR",
        status: 400,
      });
    }

    const result = await OrderService.cancelOrder(id, user.id, body.reason);

    return success(result, 200);
  } catch (err) {
    return error(err);
  }
}

