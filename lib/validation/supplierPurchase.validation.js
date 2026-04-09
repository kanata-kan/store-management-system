/**
 * SupplierPurchase Validation Schemas
 *
 * Zod schemas for supplier purchase operations.
 * Validates input at the API boundary before entering business logic.
 */

import { z } from "zod";
import { formatValidationError } from "./errorFormatter.js";

// SupplierPurchase Schema (for create)
export const SupplierPurchaseSchema = z.object({
  supplier: z
    .string({
      required_error: "Le fournisseur est requis.",
      invalid_type_error: "L'identifiant du fournisseur doit être une chaîne de caractères.",
    })
    .min(1, "L'identifiant du fournisseur est requis."),
  totalAmount: z
    .number({
      required_error: "Le montant total est requis.",
      invalid_type_error: "Le montant total doit être un nombre.",
    })
    .positive("Le montant total doit être supérieur à 0.")
    .min(0.01, "Le montant total doit être supérieur à 0."),
  // Optional: Manager may know the amount but not the exact product count
  productCount: z
    .number({
      invalid_type_error: "Le nombre de produits doit être un nombre.",
    })
    .int("Le nombre de produits doit être un entier.")
    .min(0, "Le nombre de produits ne peut pas être négatif.")
    .optional()
    .nullable(),
  purchaseDate: z
    .union([z.string().datetime(), z.date()])
    .transform((val) => (typeof val === "string" ? new Date(val) : val))
    .refine((date) => !isNaN(date.getTime()), {
      message: "La date d'achat n'est pas valide.",
    })
    .optional()
    .default(() => new Date()),
  notes: z
    .string()
    .max(1000, "Les notes ne peuvent pas dépasser 1000 caractères.")
    .optional()
    .nullable(),
});

// Update SupplierPurchase Schema (all fields optional for partial updates)
export const UpdateSupplierPurchaseSchema = z.object({
  supplier: z
    .string()
    .min(1, "L'identifiant du fournisseur est requis.")
    .optional(),
  totalAmount: z
    .number()
    .positive("Le montant total doit être supérieur à 0.")
    .min(0.01, "Le montant total doit être supérieur à 0.")
    .optional(),
  productCount: z
    .number()
    .int("Le nombre de produits doit être un entier.")
    .min(0, "Le nombre de produits ne peut pas être négatif.")
    .optional()
    .nullable(),
  purchaseDate: z
    .union([z.string().datetime(), z.date()])
    .transform((val) => (typeof val === "string" ? new Date(val) : val))
    .refine((date) => !isNaN(date.getTime()), {
      message: "La date d'achat n'est pas valide.",
    })
    .optional(),
  notes: z
    .string()
    .max(1000, "Les notes ne peuvent pas dépasser 1000 caractères.")
    .optional()
    .nullable(),
});

// Filter Schema for queries
export const SupplierPurchaseFilterSchema = z.object({
  supplier: z.string().optional(),
  startDate: z
    .union([z.string().datetime(), z.date()])
    .transform((val) => (typeof val === "string" ? new Date(val) : val))
    .refine((date) => !isNaN(date.getTime()), {
      message: "La date de début n'est pas valide.",
    })
    .optional(),
  endDate: z
    .union([z.string().datetime(), z.date()])
    .transform((val) => (typeof val === "string" ? new Date(val) : val))
    .refine((date) => !isNaN(date.getTime()), {
      message: "La date de fin n'est pas valide.",
    })
    .optional(),
  minAmount: z
    .number()
    .min(0, "Le montant minimum ne peut pas être négatif.")
    .optional(),
  maxAmount: z
    .number()
    .min(0, "Le montant maximum ne peut pas être négatif.")
    .optional(),
  status: z.enum(["active", "cancelled", "archived", "all"]).optional().default("all"),
  search: z.string().optional(), // Search in notes
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
  sortBy: z.enum(["purchaseDate", "totalAmount", "createdAt"]).optional().default("purchaseDate"),
  sortOrder: z.enum(["asc", "desc"]).optional().default("desc"),
});

/**
 * Validate supplier purchase input
 * @param {unknown} input - Input data to validate
 * @returns {z.infer<typeof SupplierPurchaseSchema>} Validated data
 * @throws {Error} Formatted validation error
 */
export function validateSupplierPurchase(input) {
  try {
    return SupplierPurchaseSchema.parse(input);
  } catch (error) {
    throw formatValidationError(error);
  }
}

/**
 * Validate update supplier purchase input
 * @param {unknown} input - Input data to validate
 * @returns {z.infer<typeof UpdateSupplierPurchaseSchema>} Validated data
 * @throws {Error} Formatted validation error
 */
export function validateUpdateSupplierPurchase(input) {
  try {
    return UpdateSupplierPurchaseSchema.parse(input);
  } catch (error) {
    throw formatValidationError(error);
  }
}

/**
 * Validate supplier purchase filters
 * @param {unknown} input - Filter data to validate
 * @returns {z.infer<typeof SupplierPurchaseFilterSchema>} Validated filters
 * @throws {Error} Formatted validation error
 */
export function validateSupplierPurchaseFilters(input) {
  try {
    return SupplierPurchaseFilterSchema.parse(input);
  } catch (error) {
    throw formatValidationError(error);
  }
}

