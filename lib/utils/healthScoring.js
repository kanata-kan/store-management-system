/**
 * Health Scoring Utility
 *
 * Calculates system health scores and status based on validation results.
 * Phase 4: Health report engine for system observability.
 */

/**
 * Calculate health score from validation results
 * @param {Object} results - Validation results with severity counts
 * @param {number} results.critical - Number of critical issues
 * @param {number} results.warning - Number of warning issues
 * @param {number} results.info - Number of info issues
 * @returns {number} Health score (0-100)
 */
export function calculateHealthScore(results) {
  const { critical = 0, warning = 0, info = 0 } = results;

  let baseScore = 100;

  // Critical issues: -10 points each
  const criticalPenalty = critical * 10;

  // Warning issues: -2 points each
  const warningPenalty = warning * 2;

  // Info issues: -0.5 points each (minimal impact)
  const infoPenalty = info * 0.5;

  const score = Math.max(0, baseScore - criticalPenalty - warningPenalty - infoPenalty);

  return Math.round(score * 100) / 100; // Round to 2 decimals
}

/**
 * Determine system status from validation results
 * @param {Object} results - Validation results with severity counts
 * @param {number} results.critical - Number of critical issues
 * @param {number} results.warning - Number of warning issues
 * @returns {string} System status: "HEALTHY" | "WARNING" | "CRITICAL"
 */
export function determineSystemStatus(results) {
  const { critical = 0, warning = 0 } = results;

  // ≥1 CRITICAL → system = CRITICAL
  if (critical > 0) {
    return "CRITICAL";
  }

  // ≥5 WARNINGS → system = WARNING
  if (warning >= 5) {
    return "WARNING";
  }

  return "HEALTHY";
}

/**
 * Classify issue severity
 * @param {string} checkName - Name of the validation check
 * @param {number} count - Number of issues found
 * @returns {string} Severity: "INFO" | "WARNING" | "CRITICAL"
 */
export function classifySeverity(checkName, count) {
  if (count === 0) {
    return "INFO"; // No issues
  }

  // Critical checks (break financial truth)
  const criticalChecks = [
    "missingSTI",
    "statusMismatch",
    "orphanedSTI",
    "quantityMismatch",
    "amountMismatch",
    "itemCountMismatch",
    "invoiceSTIMismatch",
    "tvaDrift",
    "revenueDrift",
    "missingProductSnapshot",
    "orphanSTI",
  ];

  // Warning checks (need attention)
  const warningChecks = [
    "missingInvoice",
    "invoiceStatusMismatch",
    "profitDrift",
    "deletedCashier",
  ];

  if (criticalChecks.includes(checkName)) {
    return "CRITICAL";
  }

  if (warningChecks.includes(checkName)) {
    return "WARNING";
  }

  // Default to INFO for cosmetic issues
  return "INFO";
}

/**
 * Format health report summary
 * @param {Object} results - Validation results
 * @param {number} totalSTI - Total STI count
 * @returns {Object} Formatted summary
 */
export function formatHealthSummary(results, totalSTI) {
  const critical = results.critical || 0;
  const warning = results.warning || 0;
  const info = results.info || 0;

  const anomalies = critical + warning + info;

  return {
    totalSTI,
    anomalies,
    criticalIssues: critical,
    warningIssues: warning,
    infoIssues: info,
  };
}

