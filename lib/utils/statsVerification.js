/**
 * Statistics Verification Helper
 *
 * Compares results from SalesTransactionItem (new) and Sale (legacy)
 * to ensure data consistency during Phase 3 migration.
 *
 * This is a non-blocking verification system that logs discrepancies
 * but does not throw errors, allowing gradual rollout.
 */

/**
 * Compare two financial totals with tolerance for rounding
 *
 * @param {number} stiTotal - Total from SalesTransactionItem
 * @param {number} saleTotal - Total from Sale
 * @param {number} tolerance - Allowed difference (default: 1 DZD)
 * @returns {Object} Comparison result
 */
export function compareFinancialTotals(stiTotal, saleTotal, tolerance = 1) {
  const difference = Math.abs(stiTotal - saleTotal);
  const match = difference <= tolerance;
  const percentageDiff =
    saleTotal > 0 ? ((difference / saleTotal) * 100).toFixed(2) : 0;

  return {
    match,
    difference,
    percentageDiff: parseFloat(percentageDiff),
    stiTotal,
    saleTotal,
    tolerance,
  };
}

/**
 * Verify statistics results between STI and Sale sources
 *
 * Logs discrepancies but does not throw errors (non-blocking).
 * Used in "verify" mode to compare results during migration.
 *
 * @param {Object} stiResult - Result from SalesTransactionItem query
 * @param {Object} saleResult - Result from Sale query
 * @param {string} context - Context for logging (e.g., "getSalesToday")
 * @returns {Object} Verification report
 */
export function verifyStatsResults(stiResult, saleResult, context) {
  const report = {
    context,
    timestamp: new Date().toISOString(),
    matches: {},
    discrepancies: [],
    warnings: [],
  };

  // Compare counts
  if (stiResult.count !== undefined && saleResult.count !== undefined) {
    const countMatch = stiResult.count === saleResult.count;
    report.matches.count = countMatch;
    if (!countMatch) {
      report.discrepancies.push({
        field: "count",
        sti: stiResult.count,
        sale: saleResult.count,
        difference: Math.abs(stiResult.count - saleResult.count),
      });
    }
  }

  // Compare financial totals
  const financialFields = [
    "revenueHT",
    "revenueTTC",
    "tvaCollected",
    "costHT",
    "profit",
    "totalAmount", // Backward compatibility field
  ];

  financialFields.forEach((field) => {
    if (
      stiResult[field] !== undefined &&
      saleResult[field] !== undefined
    ) {
      const comparison = compareFinancialTotals(
        stiResult[field] || 0,
        saleResult[field] || 0
      );
      report.matches[field] = comparison.match;
      if (!comparison.match) {
        report.discrepancies.push({
          field,
          sti: stiResult[field],
          sale: saleResult[field],
          difference: comparison.difference,
          percentageDiff: comparison.percentageDiff,
        });
      }
    }
  });

  // Compare trend (if exists)
  if (stiResult.trend !== undefined && saleResult.trend !== undefined) {
    const trendMatch = Math.abs(stiResult.trend - saleResult.trend) <= 1;
    report.matches.trend = trendMatch;
    if (!trendMatch) {
      report.discrepancies.push({
        field: "trend",
        sti: stiResult.trend,
        sale: saleResult.trend,
        difference: Math.abs(stiResult.trend - saleResult.trend),
      });
    }
  }

  // Log results
  const hasDiscrepancies = report.discrepancies.length > 0;

  if (hasDiscrepancies) {
    console.warn(
      `[Stats Verification] ${context}: Found ${report.discrepancies.length} discrepancy(ies)`
    );
    report.discrepancies.forEach((disc) => {
      console.warn(
        `  - ${disc.field}: STI=${disc.sti}, Sale=${disc.sale}, Diff=${disc.difference}${disc.percentageDiff ? ` (${disc.percentageDiff}%)` : ""}`
      );
    });
  } else {
    console.log(`[Stats Verification] ${context}: All checks passed ✅`);
  }

  return report;
}

/**
 * Verify aggregation results (for arrays)
 *
 * Used for methods that return arrays (e.g., getTopSellingProducts)
 *
 * @param {Array} stiResult - Result array from STI query
 * @param {Array} saleResult - Result array from Sale query
 * @param {string} context - Context for logging
 * @param {string} keyField - Field to use for matching items (e.g., "_id", "name")
 * @returns {Object} Verification report
 */
export function verifyAggregationResults(
  stiResult,
  saleResult,
  context,
  keyField = "_id"
) {
  const report = {
    context,
    timestamp: new Date().toISOString(),
    matches: {},
    discrepancies: [],
  };

  // Compare array lengths
  const lengthMatch = stiResult.length === saleResult.length;
  report.matches.length = lengthMatch;

  if (!lengthMatch) {
    report.discrepancies.push({
      field: "arrayLength",
      sti: stiResult.length,
      sale: saleResult.length,
      difference: Math.abs(stiResult.length - saleResult.length),
    });
  }

  // Create maps for comparison
  const stiMap = new Map(
    stiResult.map((item) => [item[keyField]?.toString(), item])
  );
  const saleMap = new Map(
    saleResult.map((item) => [item[keyField]?.toString(), item])
  );

  // Compare items
  const allKeys = new Set([
    ...stiMap.keys(),
    ...saleMap.keys(),
  ]);

  allKeys.forEach((key) => {
    const stiItem = stiMap.get(key);
    const saleItem = saleMap.get(key);

    if (!stiItem || !saleItem) {
      report.discrepancies.push({
        field: "missingItem",
        key,
        sti: !!stiItem,
        sale: !!saleItem,
      });
      return;
    }

    // Compare financial fields
    const financialFields = [
      "totalRevenueHT",
      "totalRevenueTTC",
      "totalTvaCollected",
      "totalQuantity",
      "totalRevenue", // Backward compatibility
    ];

    financialFields.forEach((field) => {
      if (
        stiItem[field] !== undefined &&
        saleItem[field] !== undefined
      ) {
        const comparison = compareFinancialTotals(
          stiItem[field] || 0,
          saleItem[field] || 0
        );
        if (!comparison.match) {
          report.discrepancies.push({
            field: `${key}.${field}`,
            sti: stiItem[field],
            sale: saleItem[field],
            difference: comparison.difference,
            percentageDiff: comparison.percentageDiff,
          });
        }
      }
    });
  });

  // Log results
  const hasDiscrepancies = report.discrepancies.length > 0;

  if (hasDiscrepancies) {
    console.warn(
      `[Stats Verification] ${context}: Found ${report.discrepancies.length} discrepancy(ies)`
    );
    report.discrepancies.slice(0, 5).forEach((disc) => {
      console.warn(
        `  - ${disc.field}: STI=${disc.sti}, Sale=${disc.sale}, Diff=${disc.difference || "N/A"}`
      );
    });
    if (report.discrepancies.length > 5) {
      console.warn(
        `  ... and ${report.discrepancies.length - 5} more discrepancies`
      );
    }
  } else {
    console.log(`[Stats Verification] ${context}: All checks passed ✅`);
  }

  return report;
}

