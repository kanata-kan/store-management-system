/**
 * Sale Validation Schemas
 *
 * Zod schemas for sale registration operations.
 * Mirrors the exact domain structure from Phase-3 service layer.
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

// Customer Schema (for invoice) - Phase 3: Support PERSON and COMPANY types
const customerSchema = z
  .object({
    // Customer type (PERSON or COMPANY)
    type: z
      .enum(["PERSON", "COMPANY"], {
        errorMap: () => ({
          message: "Le type de client doit être 'PERSON' ou 'COMPANY'.",
        }),
      })
      .default("PERSON")
      .optional(),
    // PERSON fields (when type = "PERSON")
    name: z
      .string({
        invalid_type_error: "Le nom du client doit être une chaîne.",
      })
      .max(100, "Le nom du client ne peut pas dépasser 100 caractères.")
      .optional()
      .nullable(),
    phone: z
      .string({
        invalid_type_error: "Le téléphone du client doit être une chaîne.",
      })
      .max(20, "Le numéro de téléphone ne peut pas dépasser 20 caractères.")
      .optional()
      .nullable(),
    email: z
      .string({
        invalid_type_error: "L'email du client doit être une chaîne.",
      })
      .email("L'email du client doit être valide.")
      .max(100, "L'email ne peut pas dépasser 100 caractères.")
      .optional()
      .nullable(),
    // COMPANY fields (when type = "COMPANY")
    companyName: z
      .string({
        invalid_type_error: "La raison sociale doit être une chaîne.",
      })
      .max(200, "La raison sociale ne peut pas dépasser 200 caractères.")
      .optional()
      .nullable(),
    legalIdentifier: z
      .string({
        invalid_type_error: "L'identifiant fiscal doit être une chaîne.",
      })
      .max(50, "L'identifiant fiscal ne peut pas dépasser 50 caractères.")
      .optional()
      .nullable(),
    companyAddress: z
      .object({
        street: z
          .string({
            invalid_type_error: "La rue doit être une chaîne.",
          })
          .max(200, "La rue ne peut pas dépasser 200 caractères.")
          .optional()
          .nullable(),
        city: z
          .string({
            invalid_type_error: "La ville doit être une chaîne.",
          })
          .max(100, "La ville ne peut pas dépasser 100 caractères.")
          .optional()
          .nullable(),
        postalCode: z
          .string({
            invalid_type_error: "Le code postal doit être une chaîne.",
          })
          .max(20, "Le code postal ne peut pas dépasser 20 caractères.")
          .optional()
          .nullable(),
        country: z
          .string({
            invalid_type_error: "Le pays doit être une chaîne.",
          })
          .max(100, "Le pays ne peut pas dépasser 100 caractères.")
          .optional()
          .nullable(),
      })
      .optional()
      .nullable(),
    contactPerson: z
      .object({
        name: z
          .string({
            invalid_type_error: "Le nom du contact doit être une chaîne.",
          })
          .max(100, "Le nom du contact ne peut pas dépasser 100 caractères.")
          .optional()
          .nullable(),
        phone: z
          .string({
            invalid_type_error: "Le téléphone du contact doit être une chaîne.",
          })
          .max(
            20,
            "Le téléphone du contact ne peut pas dépasser 20 caractères."
          )
          .optional()
          .nullable(),
        email: z
          .string({
            invalid_type_error: "L'email du contact doit être une chaîne.",
          })
          .email("L'email du contact doit être valide.")
          .max(100, "L'email du contact ne peut pas dépasser 100 caractères.")
          .optional()
          .nullable(),
      })
      .optional()
      .nullable(),
  })
  .refine(
    (data) => {
      // If type is PERSON, at least name should be provided (if customer object is provided)
      if (data.type === "PERSON" || !data.type) {
        return true; // All fields optional for backward compatibility
      }
      // If type is COMPANY, validation is handled by service layer (VAT validation)
      return true;
    },
    {
      message: "Les informations client sont invalides.",
    }
  );

// Sale Schema
export const SaleSchema = z.object({
  productId: objectIdSchema,
  quantity: z
    .number({
      required_error: "La quantité est requise.",
      invalid_type_error: "La quantité doit être un nombre.",
    })
    .int("La quantité doit être un nombre entier.")
    .min(1, "La quantité doit être supérieure ou égale à 1."),
  sellingPrice: z
    .number({
      required_error: "Le prix de vente est requis.",
      invalid_type_error: "Le prix de vente doit être un nombre.",
    })
    .positive("Le prix de vente doit être supérieur à 0."),
  cashierId: objectIdSchema,
  // Phase 2: Customer information for invoice (optional - required only when document type is not NONE)
  customer: customerSchema.optional(),
  // TVA System: TVA rate (0 = no TVA, > 0 = TVA enabled)
  tvaRate: z
    .number({
      invalid_type_error: "Le taux de TVA doit être un nombre.",
    })
    .min(0, "Le taux de TVA ne peut pas être négatif.")
    .max(1, "Le taux de TVA ne peut pas dépasser 100% (1.0).")
    .default(0)
    .optional(),
  // Document System: Document creation decision
  saleDocumentType: z
    .enum(["NONE", "RECEIPT", "INVOICE"], {
      errorMap: () => ({
        message: "saleDocumentType doit être 'NONE', 'RECEIPT' ou 'INVOICE'.",
      }),
    })
    .default("NONE")
    .optional(),
  // Phase 10: Price override permission (Manager only)
  allowPriceOverride: z
    .boolean({
      invalid_type_error: "allowPriceOverride doit être un booléen.",
    })
    .optional(),
  // Serial number for warranty tracking
  serialNumber: z
    .string({
      invalid_type_error: "Le numéro de série doit être une chaîne.",
    })
    .max(100, "Le numéro de série ne peut pas dépasser 100 caractères.")
    .optional()
    .nullable(),
});

/**
 * Validate sale input
 * @param {unknown} input - Input data to validate
 * @returns {z.infer<typeof SaleSchema>} Validated data
 * @throws {Error} Formatted validation error
 */
export function validateSale(input) {
  try {
    return SaleSchema.parse(input);
  } catch (error) {
    throw formatValidationError(error);
  }
}
