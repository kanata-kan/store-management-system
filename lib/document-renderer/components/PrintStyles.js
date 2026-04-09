/**
 * Document Renderer — Print CSS Stylesheet (v3 Professional)
 *
 * Generates enterprise-grade CSS for document rendering.
 * Designed print-first for A4 paper, optimized for Moroccan business documents.
 *
 * Key design principles:
 *   - Print-first: every decision optimized for paper output
 *   - Vertical balance: signature+footer always anchored to page bottom
 *   - Professional typography: clear hierarchy, readable at any size
 *   - Legal compliance: all required fields prominently displayed
 *
 * @module document-renderer/components/PrintStyles
 */

import { TOKENS } from "../core/DesignTokens.js";

/**
 * Generate the complete print stylesheet.
 * @returns {string} CSS string
 */
export function generatePrintCSS() {
  const t = TOKENS;

  return `
    /* ================================================================
       RESET & FOUNDATION
       ================================================================ */
    *, *::before, *::after {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }

    @page {
      size: A4 portrait;
      margin: 0;
    }

    html {
      font-size: ${t.typography.base};
      -webkit-text-size-adjust: 100%;
    }

    body {
      font-family: ${t.typography.fontFamily};
      font-size: ${t.typography.base};
      line-height: ${t.typography.lineHeight};
      color: ${t.colors.text};
      background: ${t.colors.background};
      -webkit-font-smoothing: antialiased;
    }

    /* ================================================================
       PAGE — Each .document-page = one A4 sheet
       Flex column layout with bottom-anchored footer
       ================================================================ */
    .document-page {
      width: 210mm;
      height: 297mm;
      min-height: 297mm;
      max-height: 297mm;
      padding: ${t.spacing.pageMargin};
      background: ${t.colors.background};
      position: relative;
      overflow: hidden;
      page-break-after: always;
      display: flex;
      flex-direction: column;
    }

    .document-page:last-child {
      page-break-after: auto;
    }

    /* ================================================================
       CLAMPED SPACE DISTRIBUTION — Last page vertical balancing
       
       Rules + Limits (not just percentages):
         1. top-space grows with flex-grow:3 BUT capped at 80mm max
         2. bottom-space grows with flex-grow:2 (absorbs overflow)
       
       When free space is small  → 60/40 proportional split (natural)
       When free space is large  → top capped at 80mm, rest goes bottom
       
       Result: totals group always sits in the upper-middle zone,
       never too far from header, never glued to bottom.
       ================================================================ */
    .space-distributor {
      flex-shrink: 0;
    }

    .top-space {
      flex-grow: 3;
      max-height: 80mm;
    }

    .bottom-space {
      flex-grow: 2;
    }

    .bottom-anchor {
      display: flex;
      flex-direction: column;
      flex-shrink: 0;
    }

    /* On last page, signature zone doesn't need its own margin-top:auto */
    .last-page .signature-zone {
      margin-top: 0;
    }

    /* ================================================================
       HEADER — Full (first page only)
       35mm fixed height, gradient background
       ================================================================ */
    .doc-header {
      height: 35mm;
      min-height: 35mm;
      max-height: 35mm;
      background: linear-gradient(135deg, ${t.colors.primaryDark} 0%, ${t.colors.primary} 40%, ${t.colors.primaryLight} 100%);
      padding: 4mm 6mm;
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: ${t.borders.headerBottom};
      color: ${t.colors.headerText};
      border-radius: ${t.radius.medium} ${t.radius.medium} 0 0;
    }

    .header-left {
      display: flex;
      align-items: center;
      gap: 4mm;
      flex: 1;
    }

    .header-logo {
      width: 18mm;
      height: 18mm;
      min-width: 18mm;
      border-radius: ${t.radius.medium};
      object-fit: contain;
      background: rgba(255,255,255,0.12);
      padding: 1mm;
    }

    .company-info {
      display: flex;
      flex-direction: column;
      gap: 0.5mm;
    }

    .company-name {
      font-size: ${t.typography.heading};
      font-weight: ${t.typography.weightBold};
      color: ${t.colors.headerText};
      letter-spacing: 0.5pt;
      line-height: 1.1;
    }

    .company-detail-line {
      font-size: ${t.typography.small};
      color: ${t.colors.headerSubtext};
      line-height: ${t.typography.lineHeightCompact};
      display: flex;
      align-items: center;
      gap: 1mm;
    }

    .company-detail-line .icon {
      font-size: ${t.typography.tiny};
      opacity: 0.8;
      width: 3.5mm;
      text-align: center;
    }

    .header-right {
      text-align: right;
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 1.5mm;
    }

    .doc-type-badge {
      font-size: ${t.typography.subheading};
      font-weight: ${t.typography.weightBlack};
      color: ${t.colors.headerText};
      text-transform: uppercase;
      letter-spacing: 1pt;
      line-height: 1;
    }

    .doc-number-badge {
      font-size: ${t.typography.body};
      font-weight: ${t.typography.weightBold};
      color: ${t.colors.headerText};
      background: rgba(255,255,255,0.15);
      padding: 1.2mm 3mm;
      border-radius: ${t.radius.small};
      border: 0.3mm solid rgba(255,255,255,0.3);
      font-family: ${t.typography.fontFamilyMono};
      letter-spacing: 0.3pt;
    }

    /* ================================================================
       INFO GRID — Client + Document details
       ================================================================ */
    .info-grid {
      display: grid;
      grid-template-columns: ${t.grid.infoColumns};
      gap: ${t.spacing.gridGap};
      padding: 3mm 5mm;
      background: ${t.colors.backgroundAlt};
      border-bottom: 0.15mm solid ${t.colors.border};
    }

    .info-card {
      background: ${t.colors.background};
      padding: ${t.spacing.infoCardPadding};
      border-radius: ${t.radius.medium};
      border: 0.15mm solid ${t.colors.border};
      border-left: ${t.borders.infoCardLeft};
    }

    .info-card-title {
      font-size: ${t.typography.small};
      font-weight: ${t.typography.weightBold};
      color: ${t.colors.primaryMuted};
      margin-bottom: 1.5mm;
      padding-bottom: 1mm;
      border-bottom: 0.1mm solid ${t.colors.borderLight};
      text-transform: uppercase;
      letter-spacing: 0.4pt;
    }

    .info-row {
      display: flex;
      align-items: baseline;
      gap: 1.5mm;
      margin-bottom: 0.6mm;
      font-size: ${t.typography.body};
      line-height: ${t.typography.lineHeightCompact};
      color: ${t.colors.textMedium};
    }

    .info-label {
      color: ${t.colors.textLight};
      font-size: ${t.typography.small};
      min-width: 12mm;
      flex-shrink: 0;
    }

    .info-value {
      color: ${t.colors.textDark};
      font-weight: ${t.typography.weightMedium};
    }

    .info-value-bold {
      color: ${t.colors.textDark};
      font-weight: ${t.typography.weightBold};
      font-size: ${t.typography.body};
    }

    /* ================================================================
       TAX IDENTIFIERS — Moroccan legal requirements
       ================================================================ */
    .tax-identifiers-section {
      padding: 2.5mm 6mm;
      background: ${t.colors.taxBg};
      border-bottom: 0.2mm solid ${t.colors.taxBorder};
    }

    .tax-identifiers-title {
      font-size: ${t.typography.small};
      font-weight: ${t.typography.weightBold};
      color: ${t.colors.taxTitle};
      text-transform: uppercase;
      letter-spacing: 0.3pt;
      margin-bottom: 1.5mm;
    }

    .tax-identifiers-grid {
      display: grid;
      grid-template-columns: ${t.grid.taxColumns};
      gap: 3mm;
    }

    .tax-item {
      font-size: ${t.typography.small};
      color: ${t.colors.taxText};
      display: flex;
      align-items: baseline;
      gap: 1mm;
    }

    .tax-item-label {
      font-weight: ${t.typography.weightBold};
      color: ${t.colors.taxTitle};
    }

    .tax-item-value {
      font-family: ${t.typography.fontFamilyMono};
      font-weight: ${t.typography.weightSemibold};
      letter-spacing: 0.3pt;
    }

    /* ================================================================
       LEGAL NOTE (BON DE VENTE)
       ================================================================ */
    .legal-note-section {
      padding: 1.5mm 6mm;
      background: ${t.colors.legalBg};
      border-bottom: 0.2mm solid ${t.colors.legalBorder};
      text-align: center;
    }

    .legal-note-text {
      font-size: ${t.typography.small};
      color: ${t.colors.legalText};
      font-weight: ${t.typography.weightMedium};
    }

    /* ================================================================
       ITEMS TABLE — Products list
       ================================================================ */
    .items-table-wrapper {
      flex: 1 1 auto;
      padding: 0 0mm;
    }

    .items-header {
      display: grid;
      grid-template-columns: ${t.grid.invoiceColumns};
      background: ${t.colors.primaryDark};
      color: ${t.colors.headerText};
      border-bottom: 0.5mm solid ${t.colors.accent};
      padding: 0 3mm;
    }

    /* Space between header and table on continuation pages */
    .doc-header + .items-header {
      margin-top: 4mm;
      border-radius: ${t.radius.small} ${t.radius.small} 0 0;
    }

    .items-header-cell {
      padding: 2.2mm 2mm;
      font-size: ${t.typography.small};
      font-weight: ${t.typography.weightBold};
      text-transform: uppercase;
      letter-spacing: 0.3pt;
    }

    .items-page-index {
      display: inline-block;
      margin-left: 3mm;
      padding: 0.5mm 2mm;
      background: rgba(255,255,255,0.18);
      border: 0.2mm solid rgba(255,255,255,0.3);
      border-radius: ${t.radius.small};
      font-size: 6pt;
      font-weight: ${t.typography.weightMedium};
      text-transform: none;
      letter-spacing: 0.2pt;
      color: ${t.colors.headerSubtext};
      vertical-align: middle;
    }

    .items-header-cell.text-center { text-align: center; }
    .items-header-cell.text-right { text-align: right; }

    .items-grid {
      display: flex;
      flex-direction: column;
    }

    .item-row {
      display: grid;
      grid-template-columns: ${t.grid.invoiceColumns};
      border-bottom: ${t.borders.rowBottom};
      min-height: 8mm;
      padding: 0 3mm;
    }

    /* Guarantee layout — 4 columns: Désignation | Qté | N° Série | Garantie */
    .items-header.guarantee-layout,
    .item-row.guarantee-layout {
      grid-template-columns: ${t.grid.guaranteeColumns};
    }

    .serial-badge {
      display: inline-flex;
      align-items: center;
      padding: 0.4mm 2mm;
      background: ${t.colors.backgroundMuted};
      border: 0.15mm solid ${t.colors.border};
      border-radius: ${t.radius.small};
      font-family: ${t.typography.fontFamilyMono};
      font-size: 6.5pt;
      font-weight: ${t.typography.weightMedium};
      color: ${t.colors.textDark};
      letter-spacing: 0.2pt;
    }

    .serial-badge.no-serial {
      background: transparent;
      border-color: transparent;
      color: ${t.colors.textMuted};
    }

    .item-row:nth-child(even) {
      background: ${t.colors.backgroundAlt};
    }

    .item-row:last-child {
      border-bottom: 0.3mm solid ${t.colors.border};
    }

    .item-cell {
      padding: ${t.spacing.cellPadding};
      font-size: ${t.typography.body};
      color: ${t.colors.textTable};
      display: flex;
      align-items: center;
      line-height: ${t.typography.lineHeightCompact};
    }

    .item-cell:first-child {
      align-items: flex-start;
      flex-direction: column;
      justify-content: center;
      gap: 0.3mm;
      padding-right: 2mm;
      overflow: hidden;
    }

    .item-cell.text-center {
      justify-content: center;
      font-size: ${t.typography.body};
      font-weight: ${t.typography.weightMedium};
    }

    .item-cell.text-right {
      justify-content: flex-end;
      white-space: nowrap;
      font-family: ${t.typography.fontFamilyMono};
      font-size: ${t.typography.body};
      font-weight: ${t.typography.weightMedium};
      color: ${t.colors.textDark};
    }

    .item-cell:last-child {
      justify-content: center;
      font-size: ${t.typography.tiny};
    }

    .product-reference {
      font-family: ${t.typography.fontFamilyMono};
      font-weight: ${t.typography.weightBold};
      color: ${t.colors.referenceText};
      background: ${t.colors.referenceBg};
      padding: 0.4mm 1.8mm;
      border-radius: ${t.radius.small};
      border: 0.2mm solid ${t.colors.referenceBorder};
      font-size: ${t.typography.small};
      display: inline-block;
      letter-spacing: 0.3pt;
      line-height: ${t.typography.lineHeightCompact};
    }

    .product-designation {
      font-weight: ${t.typography.weightMedium};
      color: ${t.colors.textMedium};
      font-size: ${t.typography.small};
      line-height: ${t.typography.lineHeightCompact};
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      max-width: 100%;
    }

    .warranty-badge {
      display: inline-flex;
      align-items: center;
      gap: 0.5mm;
      padding: 0.4mm 1.5mm;
      border-radius: 1mm;
      font-size: ${t.typography.micro};
      font-weight: ${t.typography.weightSemibold};
      background: ${t.colors.warrantyBadgeBg};
      color: ${t.colors.warrantyBadgeText};
      border: 0.15mm solid ${t.colors.warrantyBadgeBorder};
      line-height: ${t.typography.lineHeightTight};
      text-align: center;
      white-space: nowrap;
    }

    .warranty-badge.no-warranty {
      background: ${t.colors.warrantyNoBadgeBg};
      color: ${t.colors.warrantyNoBadgeText};
      border-color: ${t.colors.borderMedium};
    }

    /* ================================================================
       TOTALS — Financial summary
       ================================================================ */
    .totals-section {
      height: 28mm;
      min-height: 28mm;
      padding: 2mm 3mm;
      display: flex;
      justify-content: flex-end;
      align-items: center;
    }

    .totals-section.with-tva {
      height: 35mm;
      min-height: 35mm;
    }

    .totals-table {
      width: 80mm;
      border-collapse: collapse;
    }

    .totals-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 1.2mm 3mm;
    }

    .totals-row + .totals-row {
      border-top: 0.1mm solid ${t.colors.border};
    }

    .totals-label {
      font-size: ${t.typography.body};
      font-weight: ${t.typography.weightMedium};
      color: ${t.colors.textMedium};
    }

    .totals-value {
      font-size: ${t.typography.body};
      font-weight: ${t.typography.weightSemibold};
      color: ${t.colors.textDark};
      font-family: ${t.typography.fontFamilyMono};
      text-align: right;
    }

    .totals-row-grand {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 2mm 3mm;
      margin-top: 0.5mm;
      background: ${t.colors.primaryDark};
      border-radius: ${t.radius.medium};
    }

    .totals-row-grand .totals-label {
      font-size: ${t.typography.base};
      font-weight: ${t.typography.weightBold};
      color: ${t.colors.accent};
      text-transform: uppercase;
      letter-spacing: 0.5pt;
    }

    .totals-row-grand .totals-value {
      font-size: ${t.typography.grandTotal};
      font-weight: ${t.typography.weightBold};
      color: ${t.colors.accent};
      letter-spacing: 0.3pt;
    }

    /* ================================================================
       WARRANTY SECTIONS
       ================================================================ */
    .warranty-section {
      padding: 4mm 5mm 3mm 5mm;
      background: linear-gradient(180deg, ${t.colors.warrantyBg} 0%, ${t.colors.warrantyBgEnd} 100%);
      border-top: 0.2mm solid ${t.colors.warrantyBgEnd};
    }

    .warranty-section-title {
      color: ${t.colors.primaryMuted};
      font-size: ${t.typography.body};
      font-weight: ${t.typography.weightBold};
      text-transform: uppercase;
      letter-spacing: 0.4pt;
      text-align: center;
      margin-bottom: 3mm;
      padding-bottom: 1.5mm;
      border-bottom: 0.15mm solid #bfdbfe;
    }

    .warranty-items-grid {
      display: grid;
      grid-template-columns: ${t.grid.warrantyItemsColumns};
      gap: ${t.spacing.warrantyGridGap};
      margin-bottom: 2mm;
    }

    .warranty-item {
      background: ${t.colors.background};
      padding: 2mm 3mm;
      border-radius: ${t.radius.medium};
      border-left: ${t.borders.warrantyLeft};
      border: 0.1mm solid ${t.colors.border};
      border-left: ${t.borders.warrantyLeft};
    }

    .warranty-item-name {
      font-weight: ${t.typography.weightSemibold};
      font-size: ${t.typography.small};
      color: ${t.colors.textDark};
      margin-bottom: 1mm;
    }

    .warranty-details {
      font-size: ${t.typography.tiny};
      color: ${t.colors.textMedium};
      line-height: ${t.typography.lineHeightCompact};
    }

    .warranty-details span {
      display: inline-block;
      margin-right: 1.5mm;
      background: ${t.colors.backgroundAlt};
      padding: 0.3mm 1.5mm;
      border-radius: 0.6mm;
      margin-bottom: 0.5mm;
      border: 0.1mm solid ${t.colors.border};
    }

    .serial-number {
      font-family: ${t.typography.fontFamilyMono};
      background: #e0f2fe !important;
      border-color: #93c5fd !important;
      font-weight: ${t.typography.weightSemibold};
    }

    /* WARRANTY CONDITIONS (Bilingual FR/AR) */
    .warranty-conditions {
      background: ${t.colors.background};
      padding: 2.5mm;
      border-radius: ${t.radius.medium};
      border: 0.15mm solid ${t.colors.border};
    }

    .warranty-conditions-title {
      font-weight: ${t.typography.weightBold};
      color: ${t.colors.primaryMuted};
      font-size: ${t.typography.small};
      margin-bottom: 2mm;
      text-align: center;
      padding-bottom: 1mm;
      border-bottom: 0.1mm solid ${t.colors.border};
    }

    .warranty-conditions-bilingual {
      display: grid;
      grid-template-columns: ${t.grid.warrantyConditionsColumns};
      gap: 4mm;
    }

    .warranty-text-fr,
    .warranty-text-ar {
      font-size: ${t.typography.tiny};
      line-height: ${t.typography.lineHeightCompact};
      color: ${t.colors.textMedium};
    }

    .warranty-text-ar {
      direction: rtl;
      text-align: right;
      border-right: 0.4mm solid ${t.colors.primaryLight};
      padding-right: 2.5mm;
    }

    .warranty-text-fr {
      border-left: 0.4mm solid ${t.colors.primaryLight};
      padding-left: 2.5mm;
    }

    .warranty-text-fr strong,
    .warranty-text-ar strong {
      color: ${t.colors.textDark};
      font-weight: ${t.typography.weightSemibold};
    }

    /* ================================================================
       SIGNATURE ZONE
       margin-top: auto pushes this + footer to page bottom
       ================================================================ */
    .signature-zone {
      height: 28mm;
      min-height: 28mm;
      margin-top: auto;
      flex-shrink: 0;
      padding: 3mm 5mm 2mm 5mm;
      border-top: ${t.borders.signatureTop};
      display: grid;
      grid-template-columns: ${t.grid.signatureColumns};
      gap: 10mm;
    }

    .signature-box {
      display: flex;
      flex-direction: column;
      align-items: center;
    }

    .signature-label {
      font-size: ${t.typography.small};
      font-weight: ${t.typography.weightSemibold};
      color: ${t.colors.textLight};
      text-transform: uppercase;
      letter-spacing: 0.3pt;
      margin-bottom: 1.5mm;
    }

    .signature-line {
      width: 100%;
      height: 13mm;
      border: ${t.borders.signatureDash};
      border-radius: ${t.radius.medium};
      display: flex;
      align-items: center;
      justify-content: center;
      background: ${t.colors.backgroundSignature};
    }

    .signature-placeholder {
      font-size: ${t.typography.tiny};
      color: ${t.colors.textMuted};
      font-style: italic;
    }

    .signature-date {
      font-size: ${t.typography.tiny};
      color: ${t.colors.textLight};
      margin-top: 0.8mm;
    }

    /* ================================================================
       FOOTER
       ================================================================ */
    .doc-footer {
      height: 10mm;
      min-height: 10mm;
      padding: ${t.spacing.footerPadding};
      background: ${t.colors.backgroundFooter};
      border-top: ${t.borders.footerTop};
      text-align: center;
      display: flex;
      flex-direction: column;
      justify-content: center;
      border-radius: 0 0 ${t.radius.medium} ${t.radius.medium};
    }

    .footer-main {
      font-size: ${t.typography.small};
      font-weight: ${t.typography.weightSemibold};
      color: ${t.colors.primaryMuted};
    }

    .footer-sub {
      font-size: ${t.typography.tiny};
      color: ${t.colors.textLight};
      margin-top: 0.3mm;
    }

    /* ================================================================
       PRINT MEDIA
       ================================================================ */
    @media print {
      *, *::before, *::after {
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
        color-adjust: exact !important;
      }

      html { font-size: ${t.typography.base} !important; }

      body {
        width: 100% !important;
        margin: 0 !important;
        padding: 0 !important;
        background: #fff !important;
      }

      .document-page {
        box-shadow: none !important;
        border: none !important;
        margin: 0 !important;
      }

      .no-print { display: none !important; }
    }

    /* ================================================================
       SCREEN PREVIEW
       ================================================================ */
    @media screen {
      body {
        background: ${t.colors.backgroundScreen};
        padding: 8mm 0;
      }

      .document-page {
        box-shadow: 0 2mm 12mm rgba(0,0,0,0.12), 0 0.5mm 3mm rgba(0,0,0,0.08);
        border: 0.1mm solid ${t.colors.borderMedium};
        margin: 0 auto 8mm auto;
      }
    }
  `;
}
