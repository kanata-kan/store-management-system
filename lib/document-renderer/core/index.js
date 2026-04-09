/**
 * Document Renderer — Core Module
 *
 * Re-exports all core constants, tokens, and schemas.
 *
 * @module document-renderer/core
 */

export {
  A4,
  SECTION_HEIGHTS,
  SECTION_TYPES,
  DOCUMENT_TYPES,
  DOCUMENT_TITLES,
  PDF_OPTIONS,
} from "./constants.js";

export { TOKENS } from "./DesignTokens.js";

export {
  DocumentModelSchema,
  PagedDocumentSchema,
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
  validateDocumentModel,
  safeValidateDocumentModel,
} from "./DocumentModel.js";
