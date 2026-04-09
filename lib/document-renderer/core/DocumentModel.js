/**
 * Document Renderer — Document Model (Zod Schemas)
 *
 * Internal data model for the document rendering system.
 * This is NOT a Mongoose schema — it's a pure validation layer
 * that sits between Adapters and the Layout Engine.
 *
 * Data flow:
 *   Mongoose Document → Adapter → DocumentModel (validated) → Layout Engine
 *
 * Schema design is based on actual fields from:
 *   - lib/models/Invoice.js (invoiceSchema + invoiceItemSchema)
 *   - lib/models/Guarantee.js (guaranteeSchema + guaranteeItemSchema)
 *   - lib/utils/storeLegalInfo.js (getStoreLegalInfo)
 *
 * @module document-renderer/core/DocumentModel
 */

import { z } from "zod";

// =================================================================
// Shared Sub-Schemas
// =================================================================

/**
 * Company address sub-schema
 * Matches Invoice.customer.companyAddress and Guarantee.customer.companyAddress
 */
const CompanyAddressSchema = z
  .object({
    street: z.string().nullable().optional(),
    city: z.string().nullable().optional(),
    postalCode: z.string().nullable().optional(),
    country: z.string().nullable().optional(),
  })
  .nullable()
  .optional();

/**
 * Contact person sub-schema
 * Matches Invoice.customer.contactPerson and Guarantee.customer.contactPerson
 */
const ContactPersonSchema = z
  .object({
    name: z.string().nullable().optional(),
    phone: z.string().nullable().optional(),
    email: z.string().nullable().optional(),
  })
  .nullable()
  .optional();

// =================================================================
// Document Meta
// =================================================================

const DocumentMetaSchema = z.object({
  type: z.enum(["INVOICE", "GUARANTEE"]),
  documentTitle: z.enum([
    "FACTURE",
    "FACTURE SANS TVA",
    "BON DE VENTE",
    "BON DE GARANTIE",
  ]),
  number: z.string().min(1), // e.g. "FAC-2025-000123" or "GAR-2025-0001"
  date: z.string(), // ISO date string
  generatedAt: z.string(), // ISO datetime string
  status: z.enum([
    "active",
    "cancelled",
    "returned",
    "paid",
    "claimed",
    "expired",
  ]),
});

// =================================================================
// Store Info
// =================================================================

const TaxIdentifiersSchema = z
  .object({
    ICE: z.string().nullable().optional(),
    IF: z.string().nullable().optional(),
    RC: z.string().nullable().optional(),
    Patente: z.string().nullable().optional(),
  })
  .nullable()
  .optional();

const StoreSchema = z.object({
  name: z.string().min(1),
  address: z.string().nullable().optional(),
  phoneLandline: z.string().nullable().optional(),
  phoneWhatsApp: z.string().nullable().optional(),
  email: z.string().nullable().optional(),
  taxIdentifiers: TaxIdentifiersSchema,
  footer: z.object({
    mainText: z.string().nullable().optional(),
    warrantyNotice: z.string().nullable().optional(),
  }),
  logoPath: z.string().nullable().optional(),
});

// =================================================================
// Customer Info
// =================================================================

const CustomerSchema = z.object({
  type: z.enum(["PERSON", "COMPANY"]).default("PERSON"),
  name: z.string().nullable().optional(),
  phone: z.string().nullable().optional(),
  email: z.string().nullable().optional(),
  // COMPANY-only fields
  companyName: z.string().nullable().optional(),
  legalIdentifier: z.string().nullable().optional(),
  companyAddress: CompanyAddressSchema,
  contactPerson: ContactPersonSchema,
});

// =================================================================
// Invoice Items
//
// Matches invoiceItemSchema from lib/models/Invoice.js
// Adapters handle the mapping from productSnapshot.* to flat fields.
// =================================================================

const WarrantyInfoSchema = z
  .object({
    hasWarranty: z.boolean().default(false),
    durationMonths: z.number().min(1).nullable().optional(),
    startDate: z.string().nullable().optional(),
    expirationDate: z.string().nullable().optional(),
    serialNumber: z.string().nullable().optional(),
  })
  .nullable()
  .optional();

const InvoiceItemSchema = z.object({
  reference: z.string().nullable().optional(), // productSnapshot.reference
  designation: z.string().min(1), // productSnapshot.designation or name
  quantity: z.number().min(1),
  unitPriceHT: z.number().min(0),
  tvaRate: z.number().min(0).max(1).default(0),
  tvaAmount: z.number().min(0).default(0),
  totalPriceHT: z.number().min(0),
  totalPriceTTC: z.number().min(0),
  warranty: WarrantyInfoSchema,
});

// =================================================================
// Guarantee Items
//
// Matches guaranteeItemSchema from lib/models/Guarantee.js
// No financial data — warranty info only.
// =================================================================

const GuaranteeItemSchema = z.object({
  reference: z.string().nullable().optional(),
  designation: z.string().min(1),
  quantity: z.number().min(1),
  warranty: z.object({
    hasWarranty: z.boolean().default(true),
    durationMonths: z.number().min(1),
    startDate: z.string(),
    expirationDate: z.string(),
    serialNumber: z.string().nullable().optional(),
  }),
});

// =================================================================
// Totals (INVOICE only)
//
// Matches Invoice financial fields: subtotal, tvaAmount, totalAmount
// =================================================================

const TotalsSchema = z
  .object({
    hasTVA: z.boolean(),
    subtotalHT: z.number().min(0), // sum of items HT
    tvaRate: z.number().min(0).max(1).default(0),
    tvaAmount: z.number().min(0).default(0),
    totalTTC: z.number().min(0), // subtotalHT + tvaAmount
    totalAmount: z.number().min(0), // = totalTTC (or subtotalHT if no TVA)
  })
  .nullable()
  .optional();

// =================================================================
// Section Visibility Controls
// =================================================================

const SectionsSchema = z.object({
  showTaxIdentifiers: z.boolean().default(false),
  showLegalNote: z.boolean().default(false),
  showWarrantyTerms: z.boolean().default(false),
  showWarrantyItems: z.boolean().default(false),
  showSignatureZone: z.boolean().default(true),
});

// =================================================================
// Cashier
// =================================================================

const CashierSchema = z.object({
  name: z.string().nullable().optional(),
});

// =================================================================
// DocumentModel — The unified schema
//
// This is what Adapters produce and what the Layout Engine consumes.
// =================================================================

export const DocumentModelSchema = z.object({
  meta: DocumentMetaSchema,
  store: StoreSchema,
  customer: CustomerSchema,
  cashier: CashierSchema,
  items: z.array(InvoiceItemSchema).optional(), // INVOICE only
  warrantyItems: z.array(GuaranteeItemSchema).optional(), // GUARANTEE only
  totals: TotalsSchema,
  sections: SectionsSchema,
});

// =================================================================
// PagedDocument — Output of PageLayoutEngine.paginate()
//
// Describes the fully laid-out document as independent pages,
// each containing an ordered list of typed sections with data.
// =================================================================

const PageSectionSchema = z.object({
  type: z.string(), // matches SECTION_TYPES from constants.js
  data: z.record(z.string(), z.any()).optional(),
});

const PageSchema = z.object({
  pageNumber: z.number().min(1),
  isFirstPage: z.boolean(),
  isLastPage: z.boolean(),
  sections: z.array(PageSectionSchema),
  layout: z.object({
    usedHeight: z.number(),
    availableHeight: z.number(),
    remainingHeight: z.number(),
  }),
});

export const PagedDocumentSchema = z.object({
  meta: DocumentMetaSchema,
  store: StoreSchema,
  customer: CustomerSchema,
  cashier: CashierSchema,
  totals: TotalsSchema,
  totalPages: z.number().min(1),
  pages: z.array(PageSchema).min(1),
});

// =================================================================
// Validation Helpers
// =================================================================

/**
 * Validate raw data against DocumentModel schema.
 * @param {Object} data - Raw document data from an Adapter
 * @returns {Object} Validated and parsed DocumentModel
 * @throws {ZodError} If validation fails
 */
export function validateDocumentModel(data) {
  return DocumentModelSchema.parse(data);
}

/**
 * Safe validation — returns result object instead of throwing.
 * @param {Object} data - Raw document data from an Adapter
 * @returns {{ success: boolean, data?: Object, error?: ZodError }}
 */
export function safeValidateDocumentModel(data) {
  const result = DocumentModelSchema.safeParse(data);
  if (result.success) {
    return { success: true, data: result.data };
  }
  return { success: false, error: result.error };
}

// =================================================================
// Re-exports for convenience
// =================================================================

export {
  DocumentMetaSchema,
  StoreSchema,
  CustomerSchema,
  CashierSchema,
  InvoiceItemSchema,
  GuaranteeItemSchema,
  TotalsSchema,
  SectionsSchema,
  PageSectionSchema,
  PageSchema,
};
