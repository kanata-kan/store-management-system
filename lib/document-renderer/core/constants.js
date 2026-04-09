/**
 * Document Renderer — Physical Constants & Section Heights
 *
 * SINGLE SOURCE OF TRUTH for all dimensional values used in layout calculations.
 * All measurements are in millimeters (mm) matching A4 print specifications.
 *
 * These constants drive the deterministic PageLayoutEngine.
 * Changing any value here will affect pagination across ALL document types.
 *
 * @module document-renderer/core/constants
 */

// =================================================================
// A4 Page Dimensions
// =================================================================

export const A4 = {
  width: 210, // mm
  height: 297, // mm
  margin: {
    top: 10,
    right: 10,
    bottom: 10,
    left: 10,
  },
  printableWidth: 190, // 210 - 10 - 10
  printableHeight: 277, // 297 - 10 - 10
};

// =================================================================
// Section Heights (mm)
//
// Derived from actual CSS measurements in pdfHelpers.js:
//   - HEADER: height: 35mm (line 108-109)
//   - INFO_GRID: min-height: 18mm + padding 6mm = ~22mm (line 186)
//   - TAX_IDENTIFIERS: padding 6mm + content ~2mm = ~8mm (line 226)
//   - LEGAL_NOTE: padding 4mm + content ~2mm = ~6mm (line 255-256)
//   - ITEMS_TABLE_HEADER: padding + row = ~8mm (line 278-286)
//   - ITEMS_TABLE_ROW: min-height: 8mm (line 313)
//   - TOTALS: height: 28mm (line 435)
//   - SIGNATURE_ZONE: height: 28mm (line 667-668)
//   - FOOTER: height: 10mm (line 719-720)
// =================================================================

export const SECTION_HEIGHTS = {
  // --- Headers ---
  HEADER_FULL: 35, // Full header with company info + document badge (first page)
  HEADER_CONTINUATION: 35, // Full header repeated on continuation pages (same as page 1)

  // --- Information Sections ---
  INFO_GRID: 22, // Customer + invoice details (PERSON)
  INFO_GRID_COMPANY: 30, // Customer + company details (COMPANY — taller)
  TAX_IDENTIFIERS: 8, // ICE, IF, RC, Patente row (FACTURE only)
  LEGAL_NOTE: 6, // Legal disclaimer (BON DE VENTE only)

  // --- Items Table ---
  ITEMS_TABLE_HEADER: 8, // Table column headers row
  ITEMS_TABLE_ROW: 8, // Standard product row (single line)
  ITEMS_TABLE_ROW_WITH_REF: 12, // Product row with reference code (two lines)

  // --- Totals ---
  TOTALS: 28, // Subtotal + Total (no TVA)
  TOTALS_WITH_TVA: 35, // Subtotal HT + TVA + Total TTC

  // --- Warranty (GUARANTEE documents) ---
  WARRANTY_TERMS: 40, // Bilingual warranty conditions (FR/AR)
  WARRANTY_ITEM_CARD: 22, // Single warranty item card

  // --- Shared Sections ---
  SIGNATURE_ZONE: 28, // Dual signature boxes (seller + buyer)
  FOOTER: 10, // Footer with store info + page number
  SPACING: 2, // Gap between sections
};

// =================================================================
// Section Type Identifiers
//
// Used by PageLayoutEngine to describe page sections,
// and by React components to render the correct component.
// =================================================================

export const SECTION_TYPES = {
  HEADER: "HEADER",
  HEADER_CONTINUATION: "HEADER_CONTINUATION",
  INFO_GRID: "INFO_GRID",
  TAX_IDENTIFIERS: "TAX_IDENTIFIERS",
  LEGAL_NOTE: "LEGAL_NOTE",
  ITEMS_TABLE_HEADER: "ITEMS_TABLE_HEADER",
  ITEMS_TABLE_ROWS: "ITEMS_TABLE_ROWS",
  TOTALS: "TOTALS",
  WARRANTY_TERMS: "WARRANTY_TERMS",
  WARRANTY_ITEMS: "WARRANTY_ITEMS",
  SIGNATURE_ZONE: "SIGNATURE_ZONE",
  FOOTER: "FOOTER",
};

// =================================================================
// Document Types & Titles
// =================================================================

export const DOCUMENT_TYPES = {
  INVOICE: "INVOICE",
  GUARANTEE: "GUARANTEE",
};

export const DOCUMENT_TITLES = {
  FACTURE: "FACTURE",
  FACTURE_SANS_TVA: "FACTURE SANS TVA",
  BON_DE_VENTE: "BON DE VENTE",
  BON_DE_GARANTIE: "BON DE GARANTIE",
};

// =================================================================
// Puppeteer PDF Options
//
// Centralized config — eliminates margin conflicts between
// pdfHelpers (@page margin: 10mm) and InvoiceService (margin: 40px).
// =================================================================

export const PDF_OPTIONS = {
  format: "A4",
  printBackground: true,
  preferCSSPageSize: false,
  margin: {
    top: "0mm",
    right: "0mm",
    bottom: "0mm",
    left: "0mm",
  },
  // Margins are handled by the document-page div padding (10mm),
  // not by Puppeteer or @page CSS — this gives us full control.
};
