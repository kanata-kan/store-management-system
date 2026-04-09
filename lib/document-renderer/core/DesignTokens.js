/**
 * Document Renderer — Design Tokens
 *
 * SINGLE SOURCE OF TRUTH for all visual styling in rendered documents.
 * Every color, font size, and spacing value used in document components
 * MUST come from this file.
 *
 * Values extracted from the current production CSS in:
 *   - lib/utils/pdfHelpers.js (lines 58-889)
 *   - lib/utils/guaranteeHelpers.js
 *
 * @module document-renderer/core/DesignTokens
 */

export const TOKENS = {
  // =================================================================
  // Colors — Professional Enterprise Palette
  // =================================================================
  colors: {
    // --- Brand / Primary ---
    primary: "#1e3a8a",
    primaryLight: "#2563eb",
    primaryDark: "#172554",
    primaryMuted: "#1e40af",

    // --- Accent (Gold) ---
    accent: "#f59e0b",
    accentDark: "#d97706",
    accentSubtle: "rgba(245, 158, 11, 0.15)",
    accentBorder: "rgba(245, 158, 11, 0.6)",

    // --- Text hierarchy ---
    text: "#111827",
    textDark: "#0f172a",
    textMedium: "#374151",
    textLight: "#6b7280",
    textMuted: "#9ca3af",
    textTable: "#1f2937",

    // --- Header ---
    headerText: "#ffffff",
    headerSubtext: "#dbeafe",
    headerMuted: "#93c5fd",

    // --- Backgrounds ---
    background: "#ffffff",
    backgroundAlt: "#f9fafb",
    backgroundMuted: "#f3f4f6",
    backgroundFooter: "#f8fafc",
    backgroundSignature: "#fafafa",
    backgroundScreen: "#e5e7eb",

    // --- Borders ---
    border: "#e5e7eb",
    borderLight: "#f3f4f6",
    borderMedium: "#d1d5db",
    borderDark: "#9ca3af",

    // --- Warranty ---
    warrantyBg: "#f0f9ff",
    warrantyBgEnd: "#e0f2fe",
    warrantyBadgeBg: "#d1fae5",
    warrantyBadgeText: "#065f46",
    warrantyBadgeBorder: "#34d399",
    warrantyNoBadgeBg: "#f3f4f6",
    warrantyNoBadgeText: "#9ca3af",

    // --- Tax identifiers ---
    taxBg: "#fffbeb",
    taxBorder: "#fde68a",
    taxTitle: "#92400e",
    taxText: "#78350f",

    // --- Legal note ---
    legalBg: "#fef2f2",
    legalBorder: "#fecaca",
    legalText: "#991b1b",

    // --- Reference badge ---
    referenceBg: "#f3f4f6",
    referenceBorder: "#d1d5db",
    referenceText: "#1f2937",

    // --- Totals ---
    totalsBg: "#f8fafc",
    totalsBorder: "#e5e7eb",
  },

  // =================================================================
  // Typography — Print-Optimized Hierarchy
  // =================================================================
  typography: {
    fontFamily:
      "-apple-system, 'Segoe UI', 'Helvetica Neue', Arial, sans-serif",
    fontFamilyMono: "'Consolas', 'SF Mono', 'Courier New', monospace",

    // --- Size Scale (pt) ---
    heading: "15pt",
    subheading: "12pt",
    base: "10pt",
    grandTotal: "13pt",
    body: "8.5pt",
    small: "7.5pt",
    tiny: "6.5pt",
    micro: "5.5pt",

    // --- Line heights ---
    lineHeight: "1.45",
    lineHeightCompact: "1.3",
    lineHeightTight: "1.15",

    // --- Weights ---
    weightNormal: "400",
    weightMedium: "500",
    weightSemibold: "600",
    weightBold: "700",
    weightBlack: "800",
  },

  // =================================================================
  // Spacing — Consistent System (mm)
  // =================================================================
  spacing: {
    pageMargin: "10mm",
    sectionPadding: "3mm 5mm",
    cellPadding: "1.8mm 2.5mm",
    infoCardPadding: "3mm 4mm",
    footerPadding: "2mm 5mm",
    gridGap: "3mm",
    warrantyGridGap: "2mm",
  },

  // =================================================================
  // Borders
  // =================================================================
  borders: {
    headerBottom: "0.8mm solid #f59e0b",
    infoCardLeft: "0.6mm solid #2563eb",
    rowBottom: "0.15mm solid #e5e7eb",
    signatureDash: "0.2mm dashed #d1d5db",
    footerTop: "0.15mm solid #e5e7eb",
    signatureTop: "0.3mm dashed #d1d5db",
    warrantyLeft: "0.6mm solid #2563eb",
  },

  // =================================================================
  // Border Radius
  // =================================================================
  radius: {
    small: "0.8mm",
    medium: "1.2mm",
    large: "1.8mm",
  },

  // =================================================================
  // Grid Columns
  // =================================================================
  grid: {
    invoiceColumns: "minmax(0, 1fr) 9% 16% 16% 13%",
    guaranteeColumns: "minmax(0, 1fr) 9% 22% 18%",
    infoColumns: "1fr 1fr",
    taxColumns: "repeat(4, 1fr)",
    warrantyItemsColumns: "repeat(2, 1fr)",
    warrantyConditionsColumns: "1fr 1fr",
    signatureColumns: "1fr 1fr",
  },
};
