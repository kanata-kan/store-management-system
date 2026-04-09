/**
 * Document Renderer — Public API
 *
 * Single entry point for the entire document rendering system.
 *
 * Usage:
 *   import { renderInvoice, renderGuarantee } from '../lib/document-renderer/index.js';
 *
 *   // Full pipeline: Mongoose doc → validated model → paginated → HTML
 *   const html = renderInvoice(invoice, storeSettings);
 *   const html = renderGuarantee(guarantee, storeSettings);
 *
 * @module document-renderer
 */

import { adaptInvoice, adaptGuarantee } from "./adapters/index.js";
import { paginate } from "./core/PageLayoutEngine.js";
import { renderHTML } from "./components/DocumentRenderer.js";

/**
 * Render an invoice to a complete HTML string.
 *
 * Pipeline: Invoice → Adapter → DocumentModel → Layout → HTML
 *
 * @param {Object} invoice - Populated Mongoose Invoice document
 * @param {Object} [storeSettings=null] - StoreSettings document
 * @returns {string} Complete HTML string ready for PDF generation
 */
export function renderInvoice(invoice, storeSettings = null) {
  const model = adaptInvoice(invoice, storeSettings);
  const pagedDocument = paginate(model);
  return renderHTML(pagedDocument);
}

/**
 * Render a guarantee to a complete HTML string.
 *
 * Pipeline: Guarantee → Adapter → DocumentModel → Layout → HTML
 *
 * @param {Object} guarantee - Populated Mongoose Guarantee document
 * @param {Object} [storeSettings=null] - StoreSettings document
 * @returns {string} Complete HTML string ready for PDF generation
 */
export function renderGuarantee(guarantee, storeSettings = null) {
  const model = adaptGuarantee(guarantee, storeSettings);
  const pagedDocument = paginate(model);
  return renderHTML(pagedDocument);
}

/**
 * Lower-level API: adapt + paginate + render as separate steps.
 * Useful for debugging, testing, or shadow comparison.
 */
export { adaptInvoice, adaptGuarantee, paginate, renderHTML };

/**
 * Re-export core for advanced usage.
 */
export {
  A4,
  SECTION_HEIGHTS,
  SECTION_TYPES,
  DOCUMENT_TYPES,
  DOCUMENT_TITLES,
  PDF_OPTIONS,
  TOKENS,
  DocumentModelSchema,
  PagedDocumentSchema,
  validateDocumentModel,
  safeValidateDocumentModel,
} from "./core/index.js";
