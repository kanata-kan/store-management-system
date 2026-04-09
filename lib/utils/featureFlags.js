/**
 * Feature Flags Utility
 *
 * Centralized feature flag management for gradual rollout of new features.
 * Used for Phase 3: Single Sales Truth read switch.
 *
 * Feature flags are controlled via environment variables.
 * This allows safe, reversible, and gradual feature rollout.
 *
 * ⚠️ IMPORTANT - STI Compliance:
 * =============================
 * The USE_SALES_TRANSACTION_ITEM_FOR_STATS flag MUST be set to "true" in production.
 * Legacy Sale-based statistics are INCOMPLETE (missing Order transactions).
 * STI provides complete and accurate statistics (includes Sale + Order).
 */

/**
 * Check if SalesTransactionItem should be used for statistics reads
 *
 * ⚠️ IMPORTANT - STI Compliance:
 * =============================
 * This function controls whether the system uses SalesTransactionItem (STI)
 * as the single source of truth for statistics and financial calculations.
 *
 * Environment Variable: USE_SALES_TRANSACTION_ITEM_FOR_STATS
 *
 * Values:
 * - "true" or "1" → Use STI (new canonical source) ✅ RECOMMENDED FOR PRODUCTION
 * - "false", "0", or unset → Use Sale (legacy, deprecated) ⚠️ NOT RECOMMENDED
 * - "verify" → Use STI + run parallel verification (for validation)
 *
 * ⚠️ PRODUCTION REQUIREMENT:
 *   - MUST be set to "true" in production environment
 *   - Legacy Sale-based statistics are incomplete (missing Order transactions)
 *   - STI provides complete and accurate statistics (includes Sale + Order)
 *
 * @returns {boolean} True if STI should be used for statistics
 */
export function shouldUseSTIForStats() {
  const flag = process.env.USE_SALES_TRANSACTION_ITEM_FOR_STATS;
  const useSTI = flag === "true" || flag === "1" || flag === "verify";

  // Warning in production if flag is not set to "true"
  if (process.env.NODE_ENV === "production" && !useSTI) {
    console.warn(
      "⚠️ [STI Compliance Warning] USE_SALES_TRANSACTION_ITEM_FOR_STATS is not set to 'true' in production. " +
        "System is using legacy Sale-based statistics which are INCOMPLETE (missing Order transactions). " +
        "Please set USE_SALES_TRANSACTION_ITEM_FOR_STATS=true in production environment."
    );
  }

  return useSTI;
}

/**
 * Check if parallel verification should be run
 *
 * When enabled, both STI and Sale queries are executed,
 * results are compared, and discrepancies are logged.
 *
 * @returns {boolean} True if verification mode is enabled
 */
export function shouldVerifySTIStats() {
  return process.env.USE_SALES_TRANSACTION_ITEM_FOR_STATS === "verify";
}

/**
 * Get current feature flag status for logging/debugging
 *
 * @returns {Object} Feature flag status
 */
export function getFeatureFlagStatus() {
  const flag = process.env.USE_SALES_TRANSACTION_ITEM_FOR_STATS;
  const useSTI = shouldUseSTIForStats();
  const verify = shouldVerifySTIStats();

  return {
    flag,
    useSTI,
    verify,
    mode: verify ? "verify" : useSTI ? "sti" : "legacy",
    documentRenderer: getDocumentRendererVersion(),
  };
}

// =================================================================
// Document Renderer Version Flag
//
// Controls which document rendering system is used for PDF/HTML generation.
// Part of the Strangle Fig migration pattern (see ARCHITECTURE_DESIGN_V3_FINAL.md).
//
// Environment Variable: DOCUMENT_RENDERER_VERSION
//
// Values:
//   - "v3" or unset → Use new document-renderer system (DEFAULT since Phase 4 completion)
//   - "v2"          → Force legacy string templates (pdfHelpers.js, guaranteeHelpers.js)
//   - "v3-shadow"   → Use v2 for output but run v3 in parallel for comparison
//
// Migration status (Phase 4 — COMPLETE):
//   1. Guarantee → v3    ✅
//   2. BON DE VENTE → v3  ✅
//   3. FACTURE (with TVA) → v3 ✅
//   4. COMPANY invoices → v3   ✅
// =================================================================

/**
 * Get the active document renderer version
 * @returns {"v2" | "v3" | "v3-shadow"} Active version
 */
export function getDocumentRendererVersion() {
  const flag = process.env.DOCUMENT_RENDERER_VERSION;
  if (flag === "v2") {
    return "v2";
  }
  if (flag === "v3-shadow") {
    return "v3-shadow";
  }
  return "v3";
}

/**
 * Check if the new document renderer (v3) should be used for output
 * @returns {boolean} True if v3 should produce the final output
 */
export function shouldUseNewDocumentRenderer() {
  return getDocumentRendererVersion() === "v3";
}

/**
 * Check if shadow comparison mode is enabled
 * In shadow mode, v2 produces the output but v3 runs in parallel for comparison.
 * @returns {boolean} True if shadow comparison is active
 */
export function isDocumentRendererShadowMode() {
  return getDocumentRendererVersion() === "v3-shadow";
}
