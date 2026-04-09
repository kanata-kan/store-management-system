/**
 * Order API Routes (by ID)
 *
 * GET /api/orders/[id] - Get order by ID
 */

import OrderService from "@/lib/services/OrderService.js";
import { requireCashier } from "@/lib/auth/middleware.js";
import { success, error } from "@/lib/api/response.js";
import connectDB from "@/lib/db/connect.js";
import Order from "@/lib/models/Order.js";

/**
 * GET /api/orders/[id]
 * Get order by ID
 * Authorization: Cashier (own orders) or Manager (all orders)
 */
export async function GET(request, { params }) {
  try {
    await connectDB();
    const user = await requireCashier(request);

    const { id } = params;

    if (!id) {
      return error({
        message: "Order ID is required",
        code: "VALIDATION_ERROR",
        status: 400,
      });
    }

    // Find order
    const order = await Order.findById(id)
      .populate("cashier", "name email role")
      .populate("cancelledBy", "name email")
      .lean();

    if (!order) {
      return error({
        message: "Commande introuvable",
        code: "ORDER_NOT_FOUND",
        status: 404,
      });
    }

    // Authorization check: Manager can access any order, Cashier can only access own orders
    if (user.role !== "manager" && order.cashier?._id?.toString() !== user.id) {
      return error({
        message: "Vous n'êtes pas autorisé à accéder à cette commande.",
        code: "FORBIDDEN",
        status: 403,
      });
    }

    return success(order, 200);
  } catch (err) {
    return error(err);
  }
}

