/**
 * PDF Helpers
 *
 * Helper functions for rendering invoice HTML templates.
 *
 * This module only handles HTML rendering - PDF generation is handled by an external service.
 *
 * CRITICAL: HTML template is embedded directly in code to avoid filesystem dependencies.
 * This ensures 100% reliability in both development and production environments.
 */

import { formatCurrency } from "./currencyConfig.js";
import { formatDateOnly } from "./dateFormatters.js";
import {
  getStoreLegalInfo,
  hasCompleteTaxIdentifiers,
} from "./storeLegalInfo.js";

/**
 * Invoice HTML template - PROFESSIONAL PRINT DOCUMENT
 *
 * Architecture: A4 Print-First Design (210mm × 297mm)
 *
 * DOCUMENT STRUCTURE:
 * ┌─────────────────────────────────────┐
 * │ HEADER (fixed: 45mm)               │
 * │ - Company info + Invoice badge     │
 * ├─────────────────────────────────────┤
 * │ INFO GRID (min: 25mm)              │
 * │ - Customer + Invoice details       │
 * ├─────────────────────────────────────┤
 * │ PRODUCTS TABLE (flexible)          │
 * │ - Min: 40mm, grows as needed       │
 * ├─────────────────────────────────────┤
 * │ TOTALS (fixed: 25mm)               │
 * ├─────────────────────────────────────┤
 * │ WARRANTY CONDITIONS (flexible)     │
 * │ - Min: 35mm, can break pages       │
 * ├─────────────────────────────────────┤
 * │ SIGNATURE ZONE (fixed: 40mm)       │
 * ├─────────────────────────────────────┤
 * │ FOOTER (fixed: 15mm)               │
 * └─────────────────────────────────────┘
 *
 * TYPOGRAPHY (Print-optimized):
 * - Base: 11pt (3.88mm) - minimum readable size
 * - Headers: 14pt (4.94mm)
 * - Table: 10pt (3.53mm)
 * - Fine print: 9pt (3.18mm)
 * - Line height: 1.4 (optimal for print)
 */
const INVOICE_HTML_TEMPLATE = `<!DOCTYPE html>
<html lang="fr" dir="ltr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Facture {{invoiceNumber}}</title>
  <style>
    /* =================================================================
       CSS RESET - Print Document Foundation
       ================================================================= */
    *, *::before, *::after {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }

    /* =================================================================
       A4 PAGE CONFIGURATION
       A4 = 210mm × 297mm
       Printable area with 10mm margins = 190mm × 277mm
       ================================================================= */
    @page {
      size: A4 portrait;
      margin: 10mm 10mm 10mm 10mm;
    }

    html {
      font-size: 11pt; /* Base: 11pt = 3.88mm - professional print standard */
    }

    body {
      font-family: 'Segoe UI', 'Helvetica Neue', Arial, sans-serif;
      font-size: 11pt;
      line-height: 1.4;
      color: #1a1a1a;
      background: #ffffff;
      width: 190mm; /* A4 width minus margins */
      min-height: 277mm; /* A4 height minus margins */
      margin: 0 auto;
      padding: 0;
    }

    /* =================================================================
       DOCUMENT CONTAINER - Flexbox for smart space distribution
       ================================================================= */
    .invoice-document {
      display: flex;
      flex-direction: column;
      min-height: 277mm;
      background: #ffffff;
    }

    /* =================================================================
       HEADER SECTION - Optimized height: 35mm
       ================================================================= */
    .invoice-header {
      height: 35mm;
      min-height: 35mm;
      max-height: 35mm;
      background: linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%);
      padding: 3mm 5mm;
      display: grid;
      grid-template-columns: 1fr auto;
      gap: 3mm;
      align-items: center;
      border-bottom: 1mm solid #fbbf24;
      color: #ffffff;
    }

    .company-info {
      display: flex;
      flex-direction: column;
      gap: 1mm;
    }

    .company-name {
      font-size: 14pt;
      font-weight: 700;
      color: #ffffff;
      letter-spacing: 0.2pt;
    }

    .company-details {
      font-size: 9pt;
      color: #e0e7ff;
      line-height: 1.3;
    }

    .company-details p {
      margin: 0.3mm 0;
    }

    .invoice-badge {
      text-align: right;
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 2mm;
    }

    .document-type-label {
      font-size: 9pt;
      font-weight: 600;
      color: #bfdbfe;
      text-transform: uppercase;
      letter-spacing: 0.5pt;
    }

    .invoice-title {
      font-size: 12pt;
      font-weight: 700;
      color: #fbbf24;
      text-transform: uppercase;
      letter-spacing: 0.3pt;
    }

    .invoice-number {
      font-size: 11pt;
      font-weight: 700;
      color: #ffffff;
      background: rgba(251, 191, 36, 0.2);
      padding: 1.5mm 3mm;
      border-radius: 1.5mm;
      border: 0.4mm solid #fbbf24;
    }

    /* =================================================================
       INFO GRID - Customer & Invoice Details - Min height: 18mm
       ================================================================= */
    .info-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 3mm;
      padding: 3mm 5mm;
      min-height: 18mm;
      background: #f8fafc;
      border-bottom: 0.2mm solid #e2e8f0;
    }

    .info-section {
      background: #ffffff;
      padding: 2mm 3mm;
      border-radius: 1.5mm;
      border-left: 0.8mm solid #2563eb;
      box-shadow: 0 0.3mm 1.5mm rgba(0, 0, 0, 0.03);
    }

    .section-title {
      font-size: 9pt;
      font-weight: 700;
      color: #1e40af;
      margin-bottom: 1.5mm;
      padding-bottom: 0.8mm;
      border-bottom: 0.15mm solid #dbeafe;
      text-transform: uppercase;
      letter-spacing: 0.2pt;
    }

    .info-section p {
      font-size: 9pt;
      color: #334155;
      margin-bottom: 0.8mm;
      line-height: 1.3;
    }

    .info-section strong {
      color: #1e293b;
      font-weight: 600;
    }

    /* =================================================================
       TAX IDENTIFIERS - For FACTURE documents
       ================================================================= */
    .tax-identifiers-section {
      padding: 3mm 6mm;
      background: #fef9c3;
      border-bottom: 0.3mm solid #fde047;
    }

    .tax-identifiers-section .section-title {
      color: #854d0e;
      font-size: 9pt;
      margin-bottom: 2mm;
    }

    .tax-identifiers-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 3mm;
    }

    .tax-identifier-item {
      font-size: 9pt;
      color: #713f12;
    }

    .tax-identifier-item strong {
      font-weight: 700;
    }

    /* =================================================================
       LEGAL NOTE - For BON DE VENTE
       ================================================================= */
    .legal-note-section {
      padding: 2mm 6mm;
      background: #fef2f2;
      border-bottom: 0.3mm solid #fecaca;
      text-align: center;
    }

    .legal-note-text {
      font-size: 9pt;
      color: #991b1b;
      font-style: italic;
    }

    /* =================================================================
       PRODUCTS SECTION - Grid Layout for better control
       ================================================================= */
    .products-section {
      flex: 1 1 auto;
      min-height: 30mm;
      padding: 3mm 5mm;
    }

    /* Table Header */
 .items-header {
  display: grid;
  grid-template-columns: 45% 8% 17% 15% 15%;
  background: #1e40af;
  color: #ffffff;
  border-bottom: 0.4mm solid #fbbf24;

  padding: 6px 12px; /* ↑↓ 6px | ←→ 12px */
}

    .items-header-cell {
      padding: 2mm 2.5mm;
      font-size: 8pt;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.2pt;
    }

    .items-header-cell:first-child {
      padding-left: 0;
    }

    .items-header-cell.text-center { text-align: center; }
    .items-header-cell.text-right { text-align: right; }

    /* Items Grid */
    .items-grid {
      display: flex;
      flex-direction: column;
    }

    .item-row {
      display: grid;
      grid-template-columns: 45% 8% 17% 15% 15%;
      border-bottom: 0.2mm solid #e5e7eb;
      min-height: 8mm;
      page-break-inside: avoid;
      break-inside: avoid;
    }

    .item-row:nth-child(even) {
      background: #f8fafc;
    }

    .item-cell {
      padding: 2mm 2.5mm;
      font-size: 9pt;
      color: #374151;
      display: flex;
      align-items: center;
      line-height: 1.3;
    }

    /* Product name cell - flexible */
    .item-cell:first-child {
      align-items: flex-start;
      padding-right: 3mm;
      word-wrap: break-word;
      overflow-wrap: break-word;
      hyphens: auto;
    }

    /* Compact cells - centered */
    .item-cell.text-center {
      justify-content: center;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      font-size: 8pt;
    }

    .item-cell.text-right {
      justify-content: flex-end;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      font-size: 8pt;
    }
    
    /* Warranty cell - more space */
    .item-cell:last-child {
      justify-content: center;
      font-size: 7pt;
      line-height: 1.2;
    }

    .product-name {
      font-weight: 600;
      color: #1e293b;
    }

    /* 🔒 REFERENCE-FIRST: Product designation - secondary to reference */
    .product-designation {
      font-weight: 500;
      color: #374151;
      font-size: 8pt;
      display: block;
      margin-top: 1mm;
    }

    /* 🔒 REFERENCE-FIRST: Product reference styling for invoices
       LEGAL GRADE: Must be visible even in B/W print
       NON-NEGOTIABLE: Reference is the PRIMARY identifier on invoices */
    .product-reference {
      font-family: 'Consolas', 'Courier New', monospace;
      font-weight: 700;
      color: #000000;
      background: #e5e7eb;
      padding: 0.8mm 2mm;
      border-radius: 1mm;
      border: 0.3mm solid #374151;
      font-size: 9pt;
      margin-right: 2mm;
      display: inline-block;
      letter-spacing: 0.3px;
    }

    /* Ensure reference is visible in B/W print */
    @media print {
      .product-reference {
        background: #f0f0f0 !important;
        border: 0.4mm solid #000000 !important;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
    }

    .currency {
      font-family: 'Consolas', 'Courier New', monospace;
      font-weight: 600;
      color: #1e293b;
    }

    /* Warranty badges - compact */
    .warranty-badge {
      display: inline-block;
      padding: 0.5mm 1.5mm;
      border-radius: 2mm;
      font-size: 6pt;
      font-weight: 600;
      background: #d1fae5;
      color: #065f46;
      border: 0.15mm solid #10b981;
      line-height: 1.2;
      text-align: center;
    }

    .warranty-badge.no-warranty {
      background: #f3f4f6;
      color: #6b7280;
      border-color: #9ca3af;
    }

    /* =================================================================
       TOTALS SECTION - Fixed height: 20mm
       ================================================================= */
    .totals-section {
      height: 28mm; /* Increase height to accommodate flex-end alignment */
      min-height: 28mm;
      padding: 3mm 5mm 5mm 5mm; /* Add more bottom padding */
      display: flex;
      justify-content: flex-end;
      align-items: center;
      background: #ffffff; /* Clean white background - remove gradient stripe */
      border-top: 0.3mm solid #ffffff;
      border-bottom: 0.5mm solid #ffffff;
      margin-bottom: 3mm; /* Increase margin for better separation */
      position: relative;
    }

    .totals-box {
      width: 75mm;
      background: linear-gradient(135deg, #1e3a8a 0%, #1e40af 100%);
      padding: 3mm 4mm;
      border-radius: 2mm;
      border: 0.5mm solid #fbbf24;
      box-shadow: 0 0.5mm 2mm rgba(0, 0, 0, 0.1);
    }

    .total-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 1mm 0;
      border-bottom: 0.15mm solid rgba(255, 255, 255, 0.2);
    }

    .total-row:last-child {
      border-bottom: none;
    }

    .total-label {
      font-size: 9pt;
      font-weight: 600;
      color: #bfdbfe;
    }

    .total-value {
      font-size: 9pt;
      font-weight: 700;
      color: #ffffff;
      font-family: 'Consolas', 'Courier New', monospace;
    }

    .total-row.grand-total {
      margin-top: 1mm;
      padding-top: 2mm;
      border-top: 0.5mm solid #fbbf24;
      background: rgba(251, 191, 36, 0.1);
      border-radius: 1mm;
      margin-left: -1mm;
      margin-right: -1mm;
      padding-left: 1mm;
      padding-right: 1mm;
    }

    .total-row.grand-total .total-label {
      font-size: 11pt;
      color: #fbbf24;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.3pt;
    }

    .total-row.grand-total .total-value {
      font-size: 13pt;
      color: #fbbf24;
      font-weight: 700;
      text-shadow: 0 0.1mm 0.2mm rgba(0, 0, 0, 0.2);
    }

/* =================================================================
   WARRANTY SECTION - Compact layout
       
   PAGE BREAK ARCHITECTURE:
   - Section uses atomic header group pattern
   - Title + first content block stay together
   - Remaining content can break naturally
   ================================================================= */
    .warranty-section {
      padding: 6mm 5mm 4mm 5mm; /* Increase top padding significantly */
      background: linear-gradient(to bottom, #eff6ff 0%, #dbeafe 100%);
      border-top: 3mm solid transparent; /* Increase spacing border */
      border-bottom: 0.3mm solid #bfdbfe;
      position: relative;
      margin-top: 0;
      clear: both;
    }

    .warranty-section::before {
      display: none; /* Remove decorative stripe to prevent overlap */
    }

    .warranty-section .section-title {
      color: #1e40af;
      margin-bottom: 3mm;
      margin-top: 1mm;
      font-size: 10pt;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.3pt;
      text-align: center;
      padding-bottom: 2mm;
      border-bottom: 0.2mm solid #dbeafe;
      position: relative;
    }

    .warranty-section .section-title::after {
      content: "";
      position: absolute;
      bottom: -0.1mm;
      left: 25%;
      right: 25%;
      height: 0.3mm;
      background: #2563eb;
      border-radius: 0.15mm;
    }

    /* -----------------------------------------------------------------
       ATOMIC HEADER GROUP
       Ensures title + first content block are NEVER separated.
       This wrapper keeps them as an indivisible unit.
       ----------------------------------------------------------------- */
    .section-header-group {
      /* This is the key: title + first block = atomic unit */
    }

    .warranty-items-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 2mm;
      margin-bottom: 3mm;
    }

    .warranty-item {
      background: linear-gradient(135deg, #ffffff 0%, #f8fafc 100%);
      padding: 2.5mm 3mm;
      border-radius: 1.5mm;
      border-left: 0.8mm solid #2563eb;
      box-shadow: 0 0.3mm 1mm rgba(0, 0, 0, 0.08);
      transition: all 0.2s ease;
    }

    .warranty-item-name {
      font-weight: 600;
      font-size: 8pt;
      color: #1e293b;
      margin-bottom: 1mm;
    }

    .warranty-details {
      font-size: 7pt;
      color: #475569;
      line-height: 1.3;
    }

    .warranty-details span {
      display: inline-block;
      margin-right: 2mm;
      background: #f1f5f9;
      padding: 0.3mm 1.5mm;
      border-radius: 0.8mm;
      margin-bottom: 0.8mm;
    }

    .serial-number {
      font-family: 'Consolas', 'Courier New', monospace;
      background: #e0f2fe !important;
      font-weight: 600;
    }

    /* =================================================================
       WARRANTY CONDITIONS - Bilingual (FR/AR)
       Can break across pages if needed
       ================================================================= */
    .warranty-conditions {
      background: #ffffff;
      padding: 3mm;
      border-radius: 1.5mm;
      border: 0.2mm solid #cbd5e1;
    }

    .warranty-conditions-title {
      font-weight: 700;
      color: #1e40af;
      font-size: 8pt;
      margin-bottom: 2mm;
      text-align: center;
      padding-bottom: 1.5mm;
      border-bottom: 0.15mm solid #e2e8f0;
    }

    .warranty-conditions-bilingual {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 5mm;
    }

    .warranty-text-fr,
    .warranty-text-ar {
      font-size: 7pt;
      line-height: 1.3;
      color: #475569;
      text-align: justify;
    }

    .warranty-text-ar {
      direction: rtl;
      font-family: 'Segoe UI', 'Arial', sans-serif;
      text-align: right;
      border-right: 0.5mm solid #2563eb;
      padding-right: 3mm;
    }

    .warranty-text-fr {
      border-left: 0.5mm solid #2563eb;
      padding-left: 3mm;
    }

    .warranty-text-fr strong,
    .warranty-text-ar strong {
      color: #1e293b;
      font-weight: 600;
    }

    /* =================================================================
       SIGNATURE ZONE - Compact validation area - Fixed: 28mm
       ================================================================= */
    .signature-zone {
      height: 28mm;
      min-height: 28mm;
      padding: 3mm 5mm;
      background: #ffffff;
      border-top: 0.4mm dashed #94a3b8;
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8mm;
    }

    .signature-box {
      display: flex;
      flex-direction: column;
      align-items: center;
    }

    .signature-label {
      font-size: 8pt;
      font-weight: 600;
      color: #64748b;
      text-transform: uppercase;
      letter-spacing: 0.2pt;
      margin-bottom: 1.5mm;
    }

    .signature-line {
      width: 100%;
      height: 12mm;
      border: 0.25mm dashed #cbd5e1;
      border-radius: 1.5mm;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #fafafa;
    }

    .signature-placeholder {
      font-size: 7pt;
      color: #94a3b8;
      font-style: italic;
    }

    .signature-date {
      font-size: 7pt;
      color: #64748b;
      margin-top: 1mm;
    }

    /* =================================================================
       FOOTER - Fixed height: 10mm
       ================================================================= */
    .invoice-footer {
      height: 10mm;
      min-height: 10mm;
      padding: 1.5mm 5mm;
      background: #f1f5f9;
      border-top: 0.2mm solid #cbd5e1;
      text-align: center;
      display: flex;
      flex-direction: column;
      justify-content: center;
    }

    .footer-main {
      font-size: 8pt;
      font-weight: 600;
      color: #1e40af;
    }

    .footer-sub {
      font-size: 7pt;
      color: #64748b;
      margin-top: 0.5mm;
    }

    /* =================================================================
       PRINT STYLES - Critical for professional output
       ================================================================= */
    @media print {
      /* Force exact colors */
      *, *::before, *::after {
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
        color-adjust: exact !important;
      }

      html {
        font-size: 11pt !important;
      }

      body {
        width: 100% !important;
        min-height: auto !important;
        margin: 0 !important;
        padding: 0 !important;
        background: #ffffff !important;
      }

      .invoice-document {
        min-height: auto !important;
        box-shadow: none !important;
      }

      /* =============================================================
         PAGE BREAK RULES - Section-Aware System
         
         ARCHITECTURE:
         - Atomic units: header, info-grid, totals, signature, footer
         - Section-aware: title + first block stay together
         - Flexible: warranty conditions can break if needed
         ============================================================= */

      /* --- ATOMIC SECTIONS (never break inside) --- */
      .invoice-header {
        page-break-inside: avoid;
        break-inside: avoid;
      }

      .info-grid {
        page-break-inside: avoid;
        break-inside: avoid;
      }

      .totals-section {
        page-break-inside: avoid;
        break-inside: avoid;
      }

      .signature-zone {
        page-break-inside: avoid;
        break-inside: avoid;
      }

      .invoice-footer {
        page-break-inside: avoid;
        break-inside: avoid;
      }

      /* --- TABLE BEHAVIOR --- */
      .items-table thead {
        display: table-header-group;
      }

      .items-table tbody tr {
        page-break-inside: avoid;
        break-inside: avoid;
      }

      /* =============================================================
         SECTION-AWARE PAGE BREAK SYSTEM
         
         PROBLEM: Section titles appearing alone at page bottom
         SOLUTION: Three-layer protection system
         
         Layer 1: break-after: avoid on title
         Layer 2: break-before: avoid on first content
         Layer 3: break-inside: avoid on header group
         
         RESULT: Title + first block stay together as atomic unit
         ============================================================= */

      /* LAYER 1: Prevent break after ANY section title */
      .section-title {
        break-after: avoid;
        page-break-after: avoid;
      }

      /* LAYER 2: Prevent break before first content blocks */
      .warranty-items-grid {
        break-before: avoid;
        page-break-before: avoid;
      }

      .warranty-conditions {
        break-before: avoid;
        page-break-before: avoid;
      }

      /* LAYER 3: Atomic header group - title + first block */
      .section-header-group {
        page-break-inside: avoid;
        break-inside: avoid;
      }

      /* --- WARRANTY ITEMS (individual items don't break) --- */
      .warranty-item {
        page-break-inside: avoid;
        break-inside: avoid;
      }

      /* --- WARRANTY CONDITIONS TEXT (can break internally) --- */
      .warranty-conditions-bilingual {
        page-break-inside: auto;
        break-inside: auto;
      }

      /* --- BILINGUAL COLUMNS (each column stays together) --- */
      .warranty-text-fr,
      .warranty-text-ar {
        page-break-inside: avoid;
        break-inside: avoid;
      }

      /* Hide screen-only elements */
      .no-print, .screen-only {
        display: none !important;
      }
    }

    /* =================================================================
       SCREEN PREVIEW - Shows document boundaries
       ================================================================= */
    @media screen {
      body {
        background: #e5e7eb;
        padding: 10mm;
      }

      .invoice-document {
        box-shadow: 0 4mm 20mm rgba(0, 0, 0, 0.15);
        border: 0.2mm solid #d1d5db;
      }
    }
  </style>
</head>
<body>
  <div class="invoice-document">
    <!-- ============================================================
         HEADER SECTION
         ============================================================ -->
    <header class="invoice-header">
      <div class="company-info">
        <div class="company-name">{{storeName}}</div>
        <div class="company-details">
          <p>📍 {{storeAddress}}</p>
          <p>📞 {{storePhone}}</p>
          {{storeEmailLine}}
        </div>
      </div>
      <div class="invoice-badge">
        <div class="document-type-label">Document</div>
        <div class="invoice-title">{{documentTitle}}</div>
        <div class="invoice-number">{{invoiceNumber}}</div>
      </div>
    </header>

    <!-- ============================================================
         INFO GRID - Customer & Invoice Details
         ============================================================ -->
    <section class="info-grid">
      {{customerInfoSection}}

      <div class="info-section">
        <div class="section-title">Détails Facture</div>
        <p><strong>Date:</strong> {{invoiceDate}}</p>
        <p><strong>Caissier:</strong> {{cashierName}}</p>
      </div>
    </section>

    <!-- Tax Identifiers (FACTURE only) -->
    {{taxIdentifiersSection}}

    <!-- Legal Note (BON DE VENTE only) -->
    {{legalNoteSection}}

    <!-- ============================================================
         PRODUCTS GRID
         ============================================================ -->
    <section class="products-section">
      <div class="items-header">
        <div class="items-header-cell">Article</div>
        <div class="items-header-cell text-center">Qté</div>
        <div class="items-header-cell text-right">Prix unit.</div>
        <div class="items-header-cell text-right">Total</div>
        <div class="items-header-cell text-center">Garantie</div>
      </div>
      <div class="items-grid">
        {{itemsRows}}
      </div>
    </section>

    <!-- ============================================================
         TOTALS SECTION
         ============================================================ -->
    <section class="totals-section">
      <div class="totals-box">
        {{totalsSection}}
      </div>
    </section>

    <!-- ============================================================
         WARRANTY SECTION (if applicable)
         ============================================================ -->
    {{warrantySection}}

    <!-- ============================================================
         SIGNATURE ZONE
         ============================================================ -->
    <section class="signature-zone">
      <div class="signature-box">
        <div class="signature-label">Cachet & Signature Vendeur</div>
        <div class="signature-line">
          <span class="signature-placeholder">Tampon du magasin</span>
        </div>
        <div class="signature-date">Date: {{invoiceDate}}</div>
      </div>
      <div class="signature-box">
        <div class="signature-label">Signature Client</div>
        <div class="signature-line">
          <span class="signature-placeholder">Lu et approuvé</span>
        </div>
        <div class="signature-date">Bon pour accord</div>
      </div>
    </section>

    <!-- ============================================================
         FOOTER
         ============================================================ -->
    <footer class="invoice-footer">
      <div class="footer-main">{{footerText}}</div>
      <div class="footer-sub">{{warrantyNotice}} • Généré le {{generatedDate}}</div>
    </footer>
  </div>
</body>
</html>`;

/**
 * Render invoice HTML template with invoice data
 * @param {Object} invoice - Invoice object (populated)
 * @param {Object} storeSettings - Store settings object (optional, uses defaults if not provided)
 * @returns {string} Rendered HTML string
 */
export function renderInvoiceHTML(invoice, storeSettings = null) {
  // SINGLE SOURCE OF TRUTH: Get store legal information from centralized helper
  // This ensures consistent data across all invoice renders
  const storeLegalInfo = getStoreLegalInfo(storeSettings);

  // Store information (from centralized helper)
  const storeName = storeLegalInfo.storeName;
  const storeAddress = storeLegalInfo.address;
  const storePhone =
    storeLegalInfo.phoneLandline || storeLegalInfo.phoneWhatsApp;
  const storeEmail = storeLegalInfo.email;

  // Document System - Determine sections to show
  const hasTVA = (invoice.tvaAmount || 0) > 0;
  const documentTitle = invoice.documentTitle || "FACTURE";

  // Tax identifiers (only for FACTURE documents)
  const showTaxIdentifiers =
    documentTitle === "FACTURE" || documentTitle === "FACTURE SANS TVA";
  const taxIdentifiers = storeLegalInfo.taxIdentifiers;
  const hasValidTaxIds =
    showTaxIdentifiers && hasCompleteTaxIdentifiers(storeSettings);

  // Legal note for BON DE VENTE (required by law)
  const isReceipt = documentTitle === "BON DE VENTE";

  const footerText = storeLegalInfo.invoice.footerText;
  const warrantyNotice = storeLegalInfo.invoice.warrantyNotice;

  // Format invoice date
  const invoiceDate = formatDateOnly(invoice.createdAt);

  // Format generated date
  const generatedDate = new Date().toLocaleString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  // Format currency values
  const subtotalHT = formatCurrency(invoice.subtotal);
  const tvaAmount = formatCurrency(invoice.tvaAmount || 0);
  const totalAmountTTC = formatCurrency(invoice.totalAmount);
  const totalAmount = formatCurrency(invoice.totalAmount);

  // TVA rate as percentage (for display)
  const tvaRatePercent = invoice.items?.[0]?.tvaRate
    ? (invoice.items[0].tvaRate * 100).toFixed(0)
    : "0";

  // Build items grid rows (conditional columns based on hasTVA)
  const itemsRows = invoice.items
    .map((item) => {
      // 🔒 REFERENCE-FIRST: Build product display with reference as primary identifier
      // LEGAL GRADE: Reference MUST be clearly visible and separated
      // NON-NEGOTIABLE: Every invoice line shows Reference + Designation
      const reference = item.productSnapshot?.reference || null;
      const designation = item.productSnapshot?.designation || null;
      const productName = item.productSnapshot?.name || "N/A";

      // Format: Reference on its own line/block, then Designation below
      // Reference is visually separated and labeled for legal compliance
      let productDisplay;
      if (reference) {
        const desc = designation || productName;
        productDisplay = `<span class="product-reference">${escapeHtml(reference)}</span><br/><span class="product-designation">${escapeHtml(desc)}</span>`;
      } else {
        // TODO: Legacy cleanup - products without reference should not reach invoices
        productDisplay = `<span class="product-designation">${escapeHtml(designation || productName)}</span>`;
      }

      const quantity = item.quantity || 0;
      const unitPriceHT = formatCurrency(
        item.unitPriceHT || item.unitPrice || 0
      );
      const _itemTvaAmount = formatCurrency(item.tvaAmount || 0);
      const totalPriceHT = formatCurrency(
        item.totalPriceHT || item.totalPrice || 0
      );
      const _totalPriceTTC = formatCurrency(
        item.totalPriceTTC || item.totalPrice || 0
      );
      const unitPrice = formatCurrency(item.unitPriceHT || item.unitPrice || 0);
      const totalPrice = formatCurrency(
        item.totalPriceHT || item.totalPrice || 0
      );

      // Warranty badge - compact
      let warrantyBadge;
      if (item.warranty?.hasWarranty) {
        const durationMonths = item.warranty.durationMonths;
        let warrantyText = durationMonths ? `${durationMonths}m` : "Oui";

        if (item.warranty.expirationDate) {
          const expDate = formatDateOnly(item.warranty.expirationDate);
          warrantyText += `<br>${expDate}`;
        }

        warrantyBadge = `<span class="warranty-badge">🛡️ ${warrantyText}</span>`;
      } else {
        warrantyBadge = `<span class="warranty-badge no-warranty">-</span>`;
      }

      // Conditional columns based on hasTVA
      // 🔒 REFERENCE-FIRST: Use productDisplay which includes reference + designation
      if (hasTVA) {
        return `
          <div class="item-row">
            <div class="item-cell">
              <span class="product-name">${productDisplay}</span>
            </div>
            <div class="item-cell text-center">${quantity}</div>
            <div class="item-cell text-right currency">${unitPriceHT}</div>
            <div class="item-cell text-right currency">${totalPriceHT}</div>
            <div class="item-cell text-center">${warrantyBadge}</div>
          </div>
        `;
      } else {
        return `
          <div class="item-row">
            <div class="item-cell">
              <span class="product-name">${productDisplay}</span>
            </div>
            <div class="item-cell text-center">${quantity}</div>
            <div class="item-cell text-right currency">${unitPrice}</div>
            <div class="item-cell text-right currency">${totalPrice}</div>
            <div class="item-cell text-center">${warrantyBadge}</div>
          </div>
        `;
      }
    })
    .join("");

  // Build items table header (conditional columns based on hasTVA)
  let itemsTableHeader;
  if (hasTVA) {
    itemsTableHeader = `
      <th class="text-right">Prix Unit. HT</th>
      <th class="text-right">TVA</th>
      <th class="text-right">Total HT</th>
      <th class="text-right">Total TTC</th>
    `;
  } else {
    itemsTableHeader = `
      <th class="text-right">Prix Unit.</th>
      <th class="text-right">Total</th>
    `;
  }

  // Build totals section (conditional TVA display)
  let totalsSection;
  if (hasTVA) {
    totalsSection = `
      <div class="total-row">
        <span class="total-label">Sous-total HT</span>
        <span class="total-value currency">${subtotalHT}</span>
      </div>
      <div class="total-row">
        <span class="total-label">TVA (${tvaRatePercent}%)</span>
        <span class="total-value currency">${tvaAmount}</span>
      </div>
      <div class="total-row grand-total">
        <span class="total-label">TOTAL TTC</span>
        <span class="total-value currency">${totalAmountTTC}</span>
      </div>
    `;
  } else {
    totalsSection = `
      <div class="total-row grand-total">
        <span class="total-label">TOTAL</span>
        <span class="total-value currency">${totalAmount}</span>
      </div>
    `;
  }

  // Build tax identifiers section (FACTURE only)
  let taxIdentifiersSection = "";
  if (showTaxIdentifiers && hasValidTaxIds) {
    const taxItems = [];
    if (taxIdentifiers.ICE) {
      taxItems.push(
        `<div class="tax-identifier-item"><strong>ICE:</strong> ${escapeHtml(taxIdentifiers.ICE)}</div>`
      );
    }
    if (taxIdentifiers.IF) {
      taxItems.push(
        `<div class="tax-identifier-item"><strong>IF:</strong> ${escapeHtml(taxIdentifiers.IF)}</div>`
      );
    }
    if (taxIdentifiers.RC) {
      taxItems.push(
        `<div class="tax-identifier-item"><strong>RC:</strong> ${escapeHtml(taxIdentifiers.RC)}</div>`
      );
    }
    if (taxIdentifiers.Patente) {
      taxItems.push(
        `<div class="tax-identifier-item"><strong>Patente:</strong> ${escapeHtml(taxIdentifiers.Patente)}</div>`
      );
    }

    if (taxItems.length > 0) {
      taxIdentifiersSection = `
        <div class="tax-identifiers-section">
          <div class="section-title">Informations fiscales du vendeur</div>
          <div class="tax-identifiers-grid">
            ${taxItems.join("")}
          </div>
        </div>
      `;
    }
  }

  // Build legal note section (BON DE VENTE only)
  let legalNoteSection = "";
  if (isReceipt) {
    legalNoteSection = `
      <div class="legal-note-section">
        <div class="legal-note-text">
          ⚠️ Ce document ne constitue pas une facture fiscale.
        </div>
      </div>
    `;
  }

  // WARRANTY SECTION REMOVED FROM INVOICE
  // Warranty details are now in separate Guarantee document (BON DE GARANTIE)
  // Invoice only shows warranty badge in product table for quick reference
  // Full warranty information: /api/guarantees/by-invoice/[invoiceId]
  const warrantySection = "";

  // Build customer info section (dynamic based on customer type) - Compact layout
  let customerInfoSection = "";
  const customerType = invoice.customer?.type || "PERSON";

  if (customerType === "COMPANY") {
    // Company customer information - Compact format
    const companyInfo = [];
    companyInfo.push(
      `<p><strong>Raison sociale:</strong> ${escapeHtml(invoice.customer?.companyName || "-")}</p>`
    );
    companyInfo.push(
      `<p><strong>Identifiant fiscal:</strong> ${escapeHtml(invoice.customer?.legalIdentifier || "-")}</p>`
    );

    // Address information - Compact: Combine city, postal code, country on one line if possible
    if (invoice.customer?.companyAddress) {
      const address = invoice.customer.companyAddress;
      const addressParts = [];
      if (address.street) addressParts.push(escapeHtml(address.street));
      if (address.city) addressParts.push(escapeHtml(address.city));
      if (address.postalCode) addressParts.push(escapeHtml(address.postalCode));
      if (address.country) addressParts.push(escapeHtml(address.country));

      if (addressParts.length > 0) {
        // Try to fit on one or two lines for compactness
        if (addressParts.length <= 3) {
          companyInfo.push(
            `<p><strong>Adresse:</strong> ${addressParts.join(", ")}</p>`
          );
        } else {
          // Split: Street on one line, city/postal/country on another
          if (address.street) {
            companyInfo.push(
              `<p><strong>Adresse:</strong> ${escapeHtml(address.street)}</p>`
            );
          }
          const cityLine = [address.city, address.postalCode, address.country]
            .filter(Boolean)
            .map(escapeHtml)
            .join(", ");
          if (cityLine) {
            companyInfo.push(`<p><strong>Ville/Pays:</strong> ${cityLine}</p>`);
          }
        }
      }
    }

    // Contact person information - Compact: Combine on fewer lines
    if (invoice.customer?.contactPerson) {
      const contact = invoice.customer.contactPerson;
      const contactParts = [];
      if (contact.name)
        contactParts.push(
          `<strong>Contact:</strong> ${escapeHtml(contact.name)}`
        );
      if (contact.phone) contactParts.push(`Tel: ${escapeHtml(contact.phone)}`);
      if (contact.email)
        contactParts.push(`Email: ${escapeHtml(contact.email)}`);

      if (contactParts.length > 0) {
        companyInfo.push(`<p>${contactParts.join(" | ")}</p>`);
      }
    }

    customerInfoSection = `
      <div class="info-section">
        <div class="section-title">Informations Société</div>
        ${companyInfo.join("")}
      </div>
    `;
  } else {
    // Person customer information - Compact
    const personInfo = [];
    personInfo.push(
      `<p><strong>Nom:</strong> ${escapeHtml(invoice.customer?.name || "-")}</p>`
    );
    const contactParts = [];
    if (invoice.customer?.phone) {
      contactParts.push(`Tel: ${escapeHtml(invoice.customer.phone)}`);
    }
    if (invoice.customer?.email) {
      contactParts.push(`Email: ${escapeHtml(invoice.customer.email)}`);
    }
    if (contactParts.length > 0) {
      personInfo.push(`<p>${contactParts.join(" | ")}</p>`);
    }

    customerInfoSection = `
      <div class="info-section">
        <div class="section-title">Informations Client</div>
        ${personInfo.join("")}
      </div>
    `;
  }

  // Build store email line
  const storeEmailLine = storeEmail
    ? `<p>✉️ ${escapeHtml(storeEmail)}</p>`
    : "";

  // Replace template placeholders
  const html = INVOICE_HTML_TEMPLATE.replace(
    /\{\{invoiceNumber\}\}/g,
    escapeHtml(invoice.invoiceNumber)
  )
    .replace(/\{\{documentTitle\}\}/g, escapeHtml(documentTitle))
    .replace(/\{\{storeName\}\}/g, escapeHtml(storeName))
    .replace(/\{\{storeAddress\}\}/g, escapeHtml(storeAddress))
    .replace(/\{\{storePhone\}\}/g, escapeHtml(storePhone))
    .replace(/\{\{storeEmailLine\}\}/g, storeEmailLine)
    .replace(/\{\{customerInfoSection\}\}/g, customerInfoSection)
    .replace(/\{\{invoiceDate\}\}/g, invoiceDate)
    .replace(/\{\{cashierName\}\}/g, escapeHtml(invoice.cashier?.name || "N/A"))
    .replace(/\{\{itemsTableHeader\}\}/g, itemsTableHeader)
    .replace(/\{\{itemsRows\}\}/g, itemsRows)
    .replace(/\{\{totalsSection\}\}/g, totalsSection)
    .replace(/\{\{taxIdentifiersSection\}\}/g, taxIdentifiersSection)
    .replace(/\{\{legalNoteSection\}\}/g, legalNoteSection)
    .replace(/\{\{warrantySection\}\}/g, warrantySection)
    .replace(/\{\{footerText\}\}/g, escapeHtml(footerText))
    .replace(/\{\{warrantyNotice\}\}/g, escapeHtml(warrantyNotice))
    .replace(/\{\{generatedDate\}\}/g, generatedDate);

  return html;
}

/**
 * Escape HTML special characters
 * @param {string} text - Text to escape
 * @returns {string} Escaped text
 */
function escapeHtml(text) {
  if (!text) return "";

  const map = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;",
  };

  return String(text).replace(/[&<>"']/g, (m) => map[m]);
}
