/**
 * Inventory Validation Schemas
 *
 * Zod schemas for inventory entry operations.
 * Mirrors the exact domain structure from Phase-3 service layer.
 */

import { z } from "zod";
import { formatValidationError } from "./errorFormatter.js";

// ObjectId validation helper
// In development mode with SKIP_AUTH, allows "dev-user-id" as valid ID
const objectIdSchema = z
  .string()
  .min(1, "L'identifiant est requis.")
  .refine((val) => {
    // Allow dev-user-id in development mode
    if (process.env.SKIP_AUTH === "true" && val === "dev-user-id") {
      return true;
    }
    // Otherwise require valid MongoDB ObjectId format
    return /^[0-9a-fA-F]{24}$/.test(val);
  }, "L'identifiant doit être un ObjectId MongoDB valide.");

// Inventory Entry Schema
// Note: managerId is optional in request body because it's added automatically
// from authenticated user in the API route
export const InventoryEntrySchema = z.object({
  productId: objectIdSchema,
  quantityAdded: z
    .number({
      required_error: "La quantité ajoutée est requise.",
      invalid_type_error: "La quantité ajoutée doit être un nombre.",
    })
    .int("La quantité ajoutée doit être un nombre entier.")
    .min(1, "La quantité ajoutée doit être supérieure ou égale à 1."),
  purchasePrice: z
    .number({
      required_error: "Le prix d'achat est requis.",
      invalid_type_error: "Le prix d'achat doit être un nombre.",
    })
    .positive("Le prix d'achat doit être supérieur à 0."),
  // WHY: Supplier belongs to batch, not product (FIFO architecture)
  supplierId: objectIdSchema.optional(), // Optional for backward compatibility
  managerId: objectIdSchema.optional(), // Optional in request, added by API route
  note: z
    .string()
    .max(500, "La note ne peut pas dépasser 500 caractères.")
    .optional(),
  // WHY: Track opening stock initialization batches
  isOpeningStock: z.boolean().optional(),
});

/**
 * Validate inventory entry input
 * @param {unknown} input - Input data to validate
 * @returns {z.infer<typeof InventoryEntrySchema>} Validated data
 * @throws {Error} Formatted validation error
 */
export function validateInventoryEntry(input) {
  try {
    return InventoryEntrySchema.parse(input);
  } catch (error) {
    throw formatValidationError(error);
  }
}
