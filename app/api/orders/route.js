/**
 * Orders API Routes
 *
 * GET /api/orders - Get all orders with filters and pagination (Manager only)
 * POST /api/orders - Create an order (Cashier + Manager)
 */

import OrderService from "@/lib/services/OrderService.js";
import { requireManager, requireCashier } from "@/lib/auth/middleware.js";
import { success, error } from "@/lib/api/response.js";
import connectDB from "@/lib/db/connect.js";
import { logSlowOperation } from "@/lib/utils/monitoring.js";

/**
 * GET /api/orders
 * Get all orders with filters, sorting, and pagination
 * Authorization: Manager only
 */
export async function GET(request) {
  try {
    await connectDB();
    await requireManager(request);

    const { searchParams } = new URL(request.url);

    // Parse filters
    const filters = {};
    if (searchParams.get("cashierId")) {
      filters.cashierId = searchParams.get("cashierId");
    }
    if (searchParams.get("startDate")) {
      filters.startDate = searchParams.get("startDate");
    }
    if (searchParams.get("endDate")) {
      filters.endDate = searchParams.get("endDate");
    }
    if (searchParams.get("status")) {
      filters.status = searchParams.get("status");
    }

    // Pagination
    const page = parseInt(searchParams.get("page") || "1", 10);
    const limit = parseInt(searchParams.get("limit") || "20", 10);

    // Sorting
    const sortBy = searchParams.get("sortBy") || "createdAt";
    const sortOrder = searchParams.get("sortOrder") || "desc";

    filters.page = page;
    filters.limit = limit;
    filters.sortBy = sortBy;
    filters.sortOrder = sortOrder;

    const result = await OrderService.getOrders(filters);

    return success(result.items, 200, {
      pagination: result.pagination,
    });
  } catch (err) {
    return error(err);
  }
}

/**
 * POST /api/orders
 * Create an order
 * Authorization: Cashier + Manager
 */
export async function POST(request) {
  const startTime = Date.now();
  try {
    await connectDB();
    const user = await requireCashier(request);

    const body = await request.json();

    // Add cashierId from authenticated user BEFORE validation
    body.cashierId = user.id;

    // Validate order structure
    if (!body.items || !Array.isArray(body.items) || body.items.length === 0) {
      return error({
        message: "Order must have at least one item",
        code: "VALIDATION_ERROR",
        status: 400,
      });
    }

    // Validate each item
    for (let i = 0; i < body.items.length; i++) {
      const item = body.items[i];
      if (!item.productId || !item.quantity || !item.sellingPriceHT) {
        return error({
          message: `Item ${i + 1} is missing required fields: productId, quantity, sellingPriceHT`,
          code: "VALIDATION_ERROR",
          status: 400,
        });
      }
    }

    const result = await OrderService.createOrder(body);

    // Check API response time
    const duration = Date.now() - startTime;
    if (duration > 3000) {
      logSlowOperation("API_RESPONSE_TIME", duration, {
        endpoint: "POST /api/orders",
      });
      console.warn(`[WARNING] API slow: POST /api/orders – ${duration} ms`);
    }

    return success(
      {
        orderId: result.order._id,
        orderNumber: result.order.orderNumber,
        items: result.order.items,
        totals: {
          subtotalHT: result.order.subtotalHT,
          totalTvaAmount: result.order.totalTvaAmount,
          totalAmountTTC: result.order.totalAmountTTC,
        },
        newStock: result.newStock,
        cashier: result.order.cashier,
        createdAt: result.order.createdAt,
        // Invoice information
        invoiceId: result.invoice?.invoiceId || null,
        invoiceNumber: result.invoice?.invoiceNumber || null,
        invoiceError: result.invoiceError || null,
      },
      201
    );
  } catch (err) {
    // Check API response time
    const duration = Date.now() - startTime;
    if (duration > 3000) {
      logSlowOperation("API_RESPONSE_TIME", duration, {
        endpoint: "POST /api/orders",
      });
      console.warn(`[WARNING] API slow: POST /api/orders – ${duration} ms`);
    }
    return error(err);
  }
}

