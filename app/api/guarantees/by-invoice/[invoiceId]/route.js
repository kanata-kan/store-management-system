/**
 * Guarantees by Invoice API Route
 *
 * GET /api/guarantees/by-invoice/[invoiceId] - Get guarantees for a specific invoice
 */

import GuaranteeService from "@/lib/services/GuaranteeService.js";
import { requireCashier } from "@/lib/auth/middleware.js";
import { success, error } from "@/lib/api/response.js";
import connectDB from "@/lib/db/connect.js";

/**
 * GET /api/guarantees/by-invoice/[invoiceId]
 * Get all guarantees associated with an invoice
 * Authorization: Cashier or Manager
 */
export async function GET(request, { params }) {
  try {
    await connectDB();
    await requireCashier(request);

    const { invoiceId } = await params;

    if (!invoiceId) {
      return error(
        new Error("Invoice ID is required"),
        "VALIDATION_ERROR",
        400
      );
    }

    const guarantees = await GuaranteeService.getGuaranteesByInvoice(invoiceId);

    return success(guarantees, 200);
  } catch (err) {
    return error(err);
  }
}
