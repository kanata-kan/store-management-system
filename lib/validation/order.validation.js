/**
 * Order Validation Schema
 *
 * Zod validation schemas for order operations.
 * Validates order creation, cancellation, and return requests.
 */

import { z } from "zod";

/**
 * Order item validation schema
 */
export const orderItemSchema = z.object({
  productId: z.string().min(1, "Product ID is required"),
  quantity: z
    .number()
    .int("Quantity must be an integer")
    .positive("Quantity must be greater than 0"),
  sellingPriceHT: z
    .number()
    .positive("Selling price HT must be greater than 0"),
  tvaRate: z
    .number()
    .min(0, "TVA rate cannot be negative")
    .max(1, "TVA rate cannot exceed 100% (1.0)")
    .optional()
    .default(0),
});

/**
 * Create order validation schema
 */
export const createOrderSchema = z.object({
  items: z
    .array(orderItemSchema)
    .min(1, "Order must have at least one item"),
  customer: z
    .object({
      name: z.string().trim().max(100, "Customer name cannot exceed 100 characters").optional(),
      phone: z.string().trim().max(20, "Phone number cannot exceed 20 characters").optional(),
    })
    .optional(),
  saleDocumentType: z
    .enum(["NONE", "RECEIPT", "INVOICE"], {
      errorMap: () => ({
        message: "Sale document type must be 'NONE', 'RECEIPT', or 'INVOICE'",
      }),
    })
    .optional()
    .default("NONE"),
  allowPriceOverride: z.boolean().optional().default(false),
  cashierId: z.string().min(1, "Cashier ID is required").optional(), // Added by API from session
});

/**
 * Cancel order validation schema
 */
export const cancelOrderSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(1, "Cancellation reason is required")
    .max(500, "Cancellation reason cannot exceed 500 characters"),
});

/**
 * Return order validation schema
 */
export const returnOrderSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(1, "Return reason is required")
    .max(500, "Return reason cannot exceed 500 characters"),
});

/**
 * Validate order creation data
 * @param {Object} data - Order data to validate
 * @returns {Object} Validated order data
 * @throws {Error} If validation fails
 */
export function validateOrder(data) {
  return createOrderSchema.parse(data);
}

/**
 * Validate order cancellation data
 * @param {Object} data - Cancellation data to validate
 * @returns {Object} Validated cancellation data
 * @throws {Error} If validation fails
 */
export function validateCancelOrder(data) {
  return cancelOrderSchema.parse(data);
}

/**
 * Validate order return data
 * @param {Object} data - Return data to validate
 * @returns {Object} Validated return data
 * @throws {Error} If validation fails
 */
export function validateReturnOrder(data) {
  return returnOrderSchema.parse(data);
}

