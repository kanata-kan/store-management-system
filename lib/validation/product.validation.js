/**
 * Product Validation Schemas
 *
 * Zod schemas for product creation and update operations.
 * Mirrors the exact domain structure from Phase-3 service layer.
 *
 * FIFO Architecture Update:
 * - purchasePrice: REMOVED (now per InventoryLog batch)
 * - supplierId: REMOVED (now per InventoryLog batch)
 * - stock: REMOVED (managed via inventory-in operations)
 */

import { z } from "zod";
import { formatValidationError } from "./errorFormatter.js";

// ObjectId validation helper
const objectIdSchema = z
  .string()
  .min(1, "L'identifiant est requis.")
  .refine(
    (val) => /^[0-9a-fA-F]{24}$/.test(val),
    "L'identifiant doit être un ObjectId MongoDB valide."
  );

// Specs schema - designation is REQUIRED, others optional
// 🔒 REFERENCE-FIRST: designation is the official commercial name
const specsSchema = z.object({
  // 🔒 DESIGNATION: Required - the ONLY commercial name used everywhere
  designation: z
    .string({
      required_error: "La désignation est requise.",
      invalid_type_error: "La désignation doit être une chaîne de caractères.",
    })
    .min(3, "La désignation doit contenir au moins 3 caractères.")
    .max(150, "La désignation ne peut pas dépasser 150 caractères.")
    .trim(),
  // ⚠️ DEPRECATED: Use designation instead
  model: z
    .string()
    .max(50, "Le modèle ne peut pas dépasser 50 caractères.")
    .optional(),
  color: z
    .string()
    .max(30, "La couleur ne peut pas dépasser 30 caractères.")
    .optional(),
  capacity: z
    .string()
    .max(50, "La capacité ne peut pas dépasser 50 caractères.")
    .optional(),
  size: z
    .string()
    .max(50, "La taille ne peut pas dépasser 50 caractères.")
    .optional(),
  attributes: z.unknown().optional(),
});

// Warranty schema (optional object)
const warrantySchema = z
  .object({
    enabled: z
      .boolean({
        invalid_type_error: "Le statut de garantie doit être un booléen.",
      })
      .optional(),
    durationMonths: z
      .number({
        invalid_type_error: "La durée de garantie doit être un nombre.",
      })
      .int("La durée de garantie doit être un nombre entier.")
      .min(1, "La durée de garantie doit être d'au moins 1 mois.")
      .optional()
      .nullable(),
  })
  .refine(
    (data) => {
      // If enabled is true, durationMonths must be provided and >= 1
      if (data.enabled === true) {
        return (
          data.durationMonths !== undefined &&
          data.durationMonths !== null &&
          data.durationMonths >= 1
        );
      }
      return true;
    },
    {
      message:
        "La durée de garantie est requise lorsque la garantie est activée.",
      path: ["durationMonths"],
    }
  )
  .optional();

// Price Range schema (optional object)
const priceRangeSchema = z
  .object({
    min: z
      .number({
        required_error: "Le prix minimum est requis.",
        invalid_type_error: "Le prix minimum doit être un nombre.",
      })
      .positive("Le prix minimum doit être supérieur à 0."),
    max: z
      .number({
        required_error: "Le prix maximum est requis.",
        invalid_type_error: "Le prix maximum doit être un nombre.",
      })
      .positive("Le prix maximum doit être supérieur à 0."),
  })
  .refine((data) => data.max >= data.min, {
    message: "Le prix maximum doit être supérieur ou égal au prix minimum.",
    path: ["max"],
  })
  .optional();

// Reference schema for manufacturer reference validation (flexible - only required + unique)
const referenceSchema = z
  .string({
    required_error: "La référence (fabricant) est requise.",
    invalid_type_error: "La référence doit être une chaîne de caractères.",
  })
  .min(1, "La référence est requise.")
  .transform((val) => val.trim());

// Create Product Schema
// 🔒 PRODUCT IDENTITY: reference is the primary identifier (not name)
// 🔒 PRICING LIFECYCLE: priceRange removed - use PricingService after creation
// FIFO Architecture: purchasePrice, supplierId, stock are no longer required
export const CreateProductSchema = z.object({
  // 🔒 PRODUCT IDENTITY: reference (manufacturer reference) is required
  reference: referenceSchema,
  // @DEPRECATED: name is now derived (displayName virtual)
  // Kept for backward compatibility only
  name: z
    .string()
    .min(2, "Le nom doit contenir au moins 2 caractères.")
    .max(100, "Le nom ne peut pas dépasser 100 caractères.")
    .optional(),
  brandId: objectIdSchema,
  subCategoryId: objectIdSchema,
  // @DEPRECATED: supplierId now belongs to InventoryLog (per batch)
  supplierId: objectIdSchema.optional(),
  // @DEPRECATED: purchasePrice now belongs to InventoryLog (per batch)
  purchasePrice: z
    .number({
      invalid_type_error: "Le prix d'achat doit être un nombre.",
    })
    .positive("Le prix d'achat doit être supérieur à 0.")
    .optional(),
  // @DEPRECATED: stock is now managed via inventory-in operations
  stock: z
    .number({
      invalid_type_error: "Le stock doit être un nombre.",
    })
    .int("Le stock doit être un nombre entier.")
    .min(0, "Le stock ne peut pas être négatif.")
    .optional()
    .default(0),
  lowStockThreshold: z
    .number({
      invalid_type_error: "Le seuil de stock faible doit être un nombre.",
    })
    .int("Le seuil de stock faible doit être un nombre entier.")
    .min(0, "Le seuil de stock faible ne peut pas être négatif.")
    .optional(),
  // 🔒 PRICING LIFECYCLE: priceRange blocked at creation
  // Use PUT /api/products/[id]/pricing after product creation
  priceRange: priceRangeSchema,
  specs: specsSchema,
  warranty: warrantySchema,
});

// Update Product Schema (all fields optional, partial update)
// FIFO Architecture: purchasePrice, supplierId, stock updates are deprecated
export const UpdateProductSchema = z.object({
  // ✅ REFERENCE UPDATE: reference can be changed (uniqueness checked in service)
  reference: z
    .string()
    .min(1, "La référence est requise.")
    .transform((val) => val.trim())
    .optional(),
  // name: NOT ALLOWED in update (deprecated anyway)
  brandId: objectIdSchema.optional(),
  subCategoryId: objectIdSchema.optional(),
  // @DEPRECATED: supplierId now belongs to InventoryLog (per batch)
  supplierId: objectIdSchema.optional(),
  // @DEPRECATED: purchasePrice now belongs to InventoryLog (per batch)
  purchasePrice: z
    .number()
    .positive("Le prix d'achat doit être supérieur à 0.")
    .optional(),
  // @DEPRECATED: stock is managed via inventory-in operations
  stock: z
    .number()
    .int("Le stock doit être un nombre entier.")
    .min(0, "Le stock ne peut pas être négatif.")
    .optional(),
  lowStockThreshold: z
    .number()
    .int("Le seuil de stock faible doit être un nombre entier.")
    .min(0, "Le seuil de stock faible ne peut pas être négatif.")
    .optional(),
  // 🔒 PRICING LIFECYCLE: priceRange blocked in updateProduct
  // Use PUT /api/products/[id]/pricing instead
  priceRange: priceRangeSchema,
  specs: specsSchema,
  warranty: warrantySchema,
});

/**
 * Validate create product input
 * @param {unknown} input - Input data to validate
 * @returns {z.infer<typeof CreateProductSchema>} Validated data
 * @throws {Error} Formatted validation error
 */
export function validateCreateProduct(input) {
  try {
    return CreateProductSchema.parse(input);
  } catch (error) {
    throw formatValidationError(error);
  }
}

/**
 * Validate update product input
 * @param {unknown} input - Input data to validate
 * @returns {z.infer<typeof UpdateProductSchema>} Validated data
 * @throws {Error} Formatted validation error
 */
export function validateUpdateProduct(input) {
  try {
    return UpdateProductSchema.parse(input);
  } catch (error) {
    throw formatValidationError(error);
  }
}
