/**
 * Phase 3: Validation & Hardening - Live Testing
 * Senior QA Engineer & Software Architect
 */

import SearchNormalizationService from "./SearchNormalizationService.js";
import SearchModeDetectionService from "./SearchModeDetectionService.js";
import SearchQueryStrategyService from "./SearchQueryStrategyService.js";
import UnifiedSearchService from "./UnifiedSearchService.js";
import BrandCacheService from "./BrandCacheService.js";

class Phase3Validator {
  constructor() {
    this.testResults = {
      functional: [],
      edgeCases: [],
      performance: [],
      integration: [],
      stability: [],
    };
    this.startTime = Date.now();
  }

  addResult(category, testName, status, details = "", duration = 0) {
    this.testResults[category].push({
      test: testName,
      status,
      details,
      duration,
      timestamp: new Date().toISOString(),
    });
  }

  async testFunctionalBrandMode() {
    console.log("🔍 Testing BRAND Mode Functionality...");

    // Test 1: Exact brand match logic
    try {
      const start = Date.now();
      const normalized = SearchNormalizationService.normalize("Coca Cola");
      this.addResult(
        "functional",
        "BRAND - Normalization",
        "PASS",
        `Input: "Coca Cola" → Output: "${normalized}"`,
        Date.now() - start
      );
    } catch (error) {
      this.addResult(
        "functional",
        "BRAND - Normalization",
        "FAIL",
        error.message
      );
    }

    // Test 2: Case variations
    try {
      const start = Date.now();
      const upper = SearchNormalizationService.normalize("COCA COLA");
      const lower = SearchNormalizationService.normalize("coca cola");
      const mixed = SearchNormalizationService.normalize("cOcA cOlA");
      const consistent = upper === lower && lower === mixed;
      this.addResult(
        "functional",
        "BRAND - Case variations",
        consistent ? "PASS" : "FAIL",
        `Upper: "${upper}", Lower: "${lower}", Mixed: "${mixed}"`,
        Date.now() - start
      );
    } catch (error) {
      this.addResult(
        "functional",
        "BRAND - Case variations",
        "FAIL",
        error.message
      );
    }

    // Test 3: Leading/trailing spaces
    try {
      const start = Date.now();
      const spaced = SearchNormalizationService.normalize("  Coca Cola  ");
      const clean = SearchNormalizationService.normalize("Coca Cola");
      const trimmedCorrectly = spaced === clean;
      this.addResult(
        "functional",
        "BRAND - Leading/trailing spaces",
        trimmedCorrectly ? "PASS" : "FAIL",
        `Spaced: "${spaced}", Clean: "${clean}"`,
        Date.now() - start
      );
    } catch (error) {
      this.addResult(
        "functional",
        "BRAND - Leading/trailing spaces",
        "FAIL",
        error.message
      );
    }

    // Test 4: Multiple space collapse
    try {
      const start = Date.now();
      const multiple = SearchNormalizationService.normalize("Coca    Cola");
      const single = SearchNormalizationService.normalize("Coca Cola");
      const collapsedCorrectly = multiple === single;
      this.addResult(
        "functional",
        "BRAND - Multiple space collapse",
        collapsedCorrectly ? "PASS" : "FAIL",
        `Multiple: "${multiple}", Single: "${single}"`,
        Date.now() - start
      );
    } catch (error) {
      this.addResult(
        "functional",
        "BRAND - Multiple space collapse",
        "FAIL",
        error.message
      );
    }

    // Test 5: Mode detection structure
    try {
      const start = Date.now();
      const hasModes =
        SearchModeDetectionService.MODES &&
        SearchModeDetectionService.MODES.BRAND &&
        SearchModeDetectionService.MODES.PRODUCT;
      this.addResult(
        "functional",
        "BRAND - Mode constants",
        hasModes ? "PASS" : "FAIL",
        `MODES object exists: ${hasModes}`,
        Date.now() - start
      );
    } catch (error) {
      this.addResult(
        "functional",
        "BRAND - Mode constants",
        "FAIL",
        error.message
      );
    }
  }

  async testFunctionalProductMode() {
    console.log("🔍 Testing PRODUCT Mode Functionality...");

    // Test 1: Multi-word query normalization
    try {
      const start = Date.now();
      const multiWord = SearchNormalizationService.normalize(
        "Samsung Galaxy S21 Ultra"
      );
      const expected = "samsung galaxy s21 ultra";
      const correct = multiWord === expected;
      this.addResult(
        "functional",
        "PRODUCT - Multi-word normalization",
        correct ? "PASS" : "FAIL",
        `Result: "${multiWord}", Expected: "${expected}"`,
        Date.now() - start
      );
    } catch (error) {
      this.addResult(
        "functional",
        "PRODUCT - Multi-word normalization",
        "FAIL",
        error.message
      );
    }

    // Test 2: Technical names
    try {
      const start = Date.now();
      const technical = SearchNormalizationService.normalize("TV 85Q6500H");
      const expected = "tv 85q6500h";
      const correct = technical === expected;
      this.addResult(
        "functional",
        "PRODUCT - Technical names",
        correct ? "PASS" : "FAIL",
        `Result: "${technical}", Expected: "${expected}"`,
        Date.now() - start
      );
    } catch (error) {
      this.addResult(
        "functional",
        "PRODUCT - Technical names",
        "FAIL",
        error.message
      );
    }

    // Test 3: Query strategy structure
    try {
      const start = Date.now();
      const hasBrandStrategy =
        typeof SearchQueryStrategyService.buildBrandQuery === "function";
      const hasProductStrategy =
        typeof SearchQueryStrategyService.buildProductQuery === "function";
      const strategiesExist = hasBrandStrategy && hasProductStrategy;
      this.addResult(
        "functional",
        "PRODUCT - Query strategies",
        strategiesExist ? "PASS" : "FAIL",
        `Brand strategy: ${hasBrandStrategy}, Product strategy: ${hasProductStrategy}`,
        Date.now() - start
      );
    } catch (error) {
      this.addResult(
        "functional",
        "PRODUCT - Query strategies",
        "FAIL",
        error.message
      );
    }

    // Test 4: Query building for product mode
    try {
      const start = Date.now();
      const query =
        SearchQueryStrategyService.buildProductQuery("Test Product");
      const hasQuery = query && typeof query === "object" && query.$or;
      this.addResult(
        "functional",
        "PRODUCT - Query building",
        hasQuery ? "PASS" : "FAIL",
        `Query has $or: ${!!query?.$or}`,
        Date.now() - start
      );
    } catch (error) {
      this.addResult(
        "functional",
        "PRODUCT - Query building",
        "FAIL",
        error.message
      );
    }
  }

  async testEdgeCases() {
    console.log("🔍 Testing Edge Cases...");

    // Test 1: Empty string
    try {
      const start = Date.now();
      const empty = SearchNormalizationService.normalize("");
      const correct = empty === "";
      this.addResult(
        "edgeCases",
        "Empty string",
        correct ? "PASS" : "FAIL",
        `Result: "${empty}"`,
        Date.now() - start
      );
    } catch (error) {
      this.addResult("edgeCases", "Empty string", "FAIL", error.message);
    }

    // Test 2: Null input
    try {
      const start = Date.now();
      const nullInput = SearchNormalizationService.normalize(null);
      const correct = nullInput === "";
      this.addResult(
        "edgeCases",
        "Null input",
        correct ? "PASS" : "FAIL",
        `Result: "${nullInput}"`,
        Date.now() - start
      );
    } catch (error) {
      this.addResult("edgeCases", "Null input", "FAIL", error.message);
    }

    // Test 3: Undefined input
    try {
      const start = Date.now();
      const undefinedInput = SearchNormalizationService.normalize(undefined);
      const correct = undefinedInput === "";
      this.addResult(
        "edgeCases",
        "Undefined input",
        correct ? "PASS" : "FAIL",
        `Result: "${undefinedInput}"`,
        Date.now() - start
      );
    } catch (error) {
      this.addResult("edgeCases", "Undefined input", "FAIL", error.message);
    }

    // Test 4: Spaces only
    try {
      const start = Date.now();
      const spaces = SearchNormalizationService.normalize("   ");
      const correct = spaces === "";
      this.addResult(
        "edgeCases",
        "Spaces only",
        correct ? "PASS" : "FAIL",
        `Result: "${spaces}"`,
        Date.now() - start
      );
    } catch (error) {
      this.addResult("edgeCases", "Spaces only", "FAIL", error.message);
    }

    // Test 5: Very short query
    try {
      const start = Date.now();
      const single = SearchNormalizationService.normalize("A");
      const correct = single === "a";
      this.addResult(
        "edgeCases",
        "Very short query",
        correct ? "PASS" : "FAIL",
        `Result: "${single}"`,
        Date.now() - start
      );
    } catch (error) {
      this.addResult("edgeCases", "Very short query", "FAIL", error.message);
    }

    // Test 6: Special characters
    try {
      const start = Date.now();
      const special = SearchNormalizationService.normalize("Product@#$%^&*()");
      const expected = "product@#$%^&*()";
      const correct = special === expected;
      this.addResult(
        "edgeCases",
        "Special characters",
        correct ? "PASS" : "FAIL",
        `Result: "${special}"`,
        Date.now() - start
      );
    } catch (error) {
      this.addResult("edgeCases", "Special characters", "FAIL", error.message);
    }
  }

  async testPerformance() {
    console.log("🔍 Testing Performance...");

    // Test 1: Normalization performance
    try {
      const start = performance.now();
      for (let i = 0; i < 1000; i++) {
        SearchNormalizationService.normalize("Test Product Name");
      }
      const end = performance.now();
      const avgTime = (end - start) / 1000;
      const acceptable = avgTime < 1; // Less than 1ms per normalization
      this.addResult(
        "performance",
        "Normalization performance",
        acceptable ? "PASS" : "FAIL",
        `Avg time: ${avgTime.toFixed(3)}ms per operation`,
        end - start
      );
    } catch (error) {
      this.addResult(
        "performance",
        "Normalization performance",
        "FAIL",
        error.message
      );
    }

    // Test 2: Query building performance
    try {
      const start = performance.now();
      for (let i = 0; i < 100; i++) {
        SearchQueryStrategyService.buildProductQuery("Test Product");
      }
      const end = performance.now();
      const avgTime = (end - start) / 100;
      const acceptable = avgTime < 5; // Less than 5ms per query build
      this.addResult(
        "performance",
        "Query building performance",
        acceptable ? "PASS" : "FAIL",
        `Avg time: ${avgTime.toFixed(3)}ms per operation`,
        end - start
      );
    } catch (error) {
      this.addResult(
        "performance",
        "Query building performance",
        "FAIL",
        error.message
      );
    }

    // Test 3: Memory usage check
    try {
      const start = performance.now();
      const memBefore = process.memoryUsage();

      // Perform operations
      for (let i = 0; i < 100; i++) {
        SearchNormalizationService.normalize(`Test Product ${i}`);
        SearchQueryStrategyService.buildProductQuery(`Test Product ${i}`);
      }

      const memAfter = process.memoryUsage();
      const memDiff = memAfter.heapUsed - memBefore.heapUsed;
      const acceptable = memDiff < 1024 * 1024; // Less than 1MB
      this.addResult(
        "performance",
        "Memory usage",
        acceptable ? "PASS" : "FAIL",
        `Memory increase: ${(memDiff / 1024 / 1024).toFixed(2)}MB`,
        performance.now() - start
      );
    } catch (error) {
      this.addResult("performance", "Memory usage", "FAIL", error.message);
    }

    // Test 4: Cache structure validation
    try {
      const start = performance.now();
      const cacheExists =
        BrandCacheService && typeof BrandCacheService.getBrands === "function";
      const hasTtl = BrandCacheService.ttl > 0;
      const cacheValid = cacheExists && hasTtl;
      this.addResult(
        "performance",
        "Cache structure",
        cacheValid ? "PASS" : "FAIL",
        `Cache exists: ${cacheExists}, TTL: ${BrandCacheService.ttl}ms`,
        performance.now() - start
      );
    } catch (error) {
      this.addResult("performance", "Cache structure", "FAIL", error.message);
    }
  }

  async testIntegrationSafety() {
    console.log("🔍 Testing Integration Safety...");

    // Test 1: Service availability
    try {
      const start = Date.now();
      const services = {
        normalization:
          typeof SearchNormalizationService.normalize === "function",
        modeDetection:
          typeof SearchModeDetectionService.detectMode === "function",
        queryStrategy:
          typeof SearchQueryStrategyService.buildProductQuery === "function",
        unified: typeof UnifiedSearchService.processSearch === "function",
      };
      const allAvailable = Object.values(services).every(Boolean);
      this.addResult(
        "integration",
        "Service availability",
        allAvailable ? "PASS" : "FAIL",
        `Services: ${JSON.stringify(services)}`,
        Date.now() - start
      );
    } catch (error) {
      this.addResult(
        "integration",
        "Service availability",
        "FAIL",
        error.message
      );
    }

    // Test 2: Unified service structure
    try {
      const start = Date.now();
      const hasModes = UnifiedSearchService.MODES;
      const hasProcessSearch =
        typeof UnifiedSearchService.processSearch === "function";
      const hasExecuteSearch =
        typeof UnifiedSearchService.executeSearch === "function";
      const structureValid = hasModes && hasProcessSearch && hasExecuteSearch;
      this.addResult(
        "integration",
        "Unified service structure",
        structureValid ? "PASS" : "FAIL",
        `Modes: ${!!hasModes}, ProcessSearch: ${hasProcessSearch}, ExecuteSearch: ${hasExecuteSearch}`,
        Date.now() - start
      );
    } catch (error) {
      this.addResult(
        "integration",
        "Unified service structure",
        "FAIL",
        error.message
      );
    }

    // Test 3: Response format validation
    try {
      const start = Date.now();
      const validation = UnifiedSearchService.validateSearchTerm("Test");
      const hasRequiredFields =
        validation &&
        typeof validation.is_valid === "boolean" &&
        typeof validation.original_term === "string" &&
        typeof validation.normalized_term === "string";
      this.addResult(
        "integration",
        "Response format validation",
        hasRequiredFields ? "PASS" : "FAIL",
        `Has required fields: ${hasRequiredFields}`,
        Date.now() - start
      );
    } catch (error) {
      this.addResult(
        "integration",
        "Response format validation",
        "FAIL",
        error.message
      );
    }

    // Test 4: Error handling structure
    try {
      const start = Date.now();
      // Test that services handle invalid inputs gracefully
      const nullValidation = UnifiedSearchService.validateSearchTerm(null);
      const handlesNull =
        nullValidation && typeof nullValidation.is_valid === "boolean";
      this.addResult(
        "integration",
        "Error handling structure",
        handlesNull ? "PASS" : "FAIL",
        `Handles null input: ${handlesNull}`,
        Date.now() - start
      );
    } catch (error) {
      this.addResult(
        "integration",
        "Error handling structure",
        "FAIL",
        error.message
      );
    }
  }

  async testStabilityChecks() {
    console.log("🔍 Testing Stability Checks...");

    // Test 1: Concurrent operations
    try {
      const start = performance.now();
      const promises = [];
      for (let i = 0; i < 50; i++) {
        promises.push(
          Promise.resolve(SearchNormalizationService.normalize(`Test ${i}`))
        );
      }
      const results = await Promise.all(promises);
      const allSuccessful = results.every((r) => typeof r === "string");
      this.addResult(
        "stability",
        "Concurrent operations",
        allSuccessful ? "PASS" : "FAIL",
        `All ${results.length} concurrent operations successful`,
        performance.now() - start
      );
    } catch (error) {
      this.addResult(
        "stability",
        "Concurrent operations",
        "FAIL",
        error.message
      );
    }

    // Test 2: Cache behavior under load
    try {
      const start = performance.now();
      // Clear cache first
      BrandCacheService.clearCache();

      // Simulate concurrent cache access
      const cachePromises = [];
      for (let i = 0; i < 10; i++) {
        cachePromises.push(Promise.resolve(BrandCacheService.getBrands()));
      }
      const cacheResults = await Promise.all(cachePromises);
      const consistent = cacheResults.every((r) => Array.isArray(r));
      this.addResult(
        "stability",
        "Cache behavior under load",
        consistent ? "PASS" : "FAIL",
        `Cache consistent under ${cacheResults.length} concurrent requests`,
        performance.now() - start
      );
    } catch (error) {
      this.addResult(
        "stability",
        "Cache behavior under load",
        "FAIL",
        error.message
      );
    }

    // Test 3: Memory leak detection
    try {
      const start = performance.now();
      const initialMem = process.memoryUsage();

      // Perform many operations
      for (let i = 0; i < 1000; i++) {
        SearchNormalizationService.normalize(`Test Product ${i}`);
        SearchQueryStrategyService.buildProductQuery(`Test Product ${i}`);
      }

      // Force garbage collection if available
      if (global.gc) {
        global.gc();
      }

      const finalMem = process.memoryUsage();
      const memGrowth = finalMem.heapUsed - initialMem.heapUsed;
      const acceptable = memGrowth < 5 * 1024 * 1024; // Less than 5MB growth
      this.addResult(
        "stability",
        "Memory leak detection",
        acceptable ? "PASS" : "FAIL",
        `Memory growth: ${(memGrowth / 1024 / 1024).toFixed(2)}MB`,
        performance.now() - start
      );
    } catch (error) {
      this.addResult(
        "stability",
        "Memory leak detection",
        "FAIL",
        error.message
      );
    }

    // Test 4: Silent failure detection
    try {
      const start = Date.now();
      const stats = UnifiedSearchService.getSearchStats("");
      const hasValidStructure =
        stats &&
        typeof stats.original_term === "string" &&
        typeof stats.detected_mode === "string";
      this.addResult(
        "stability",
        "Silent failure detection",
        hasValidStructure ? "PASS" : "FAIL",
        `Valid structure returned for empty query: ${hasValidStructure}`,
        Date.now() - start
      );
    } catch (error) {
      this.addResult(
        "stability",
        "Silent failure detection",
        "FAIL",
        error.message
      );
    }
  }

  async runFullValidation() {
    console.log("🚀 Starting Phase 3 Validation & Hardening...\n");

    await this.testFunctionalBrandMode();
    await this.testFunctionalProductMode();
    await this.testEdgeCases();
    await this.testPerformance();
    await this.testIntegrationSafety();
    await this.testStabilityChecks();

    return this.generateReport();
  }

  generateReport() {
    const totalTests = Object.values(this.testResults).reduce(
      (sum, cat) => sum + cat.length,
      0
    );
    const totalPassed = Object.values(this.testResults).reduce(
      (sum, cat) => sum + cat.filter((t) => t.status === "PASS").length,
      0
    );
    const totalFailed = totalTests - totalPassed;
    const successRate =
      totalTests > 0 ? ((totalPassed / totalTests) * 100).toFixed(1) : "0";

    const risks = [];
    Object.entries(this.testResults).forEach(([category, tests]) => {
      const failed = tests.filter((t) => t.status === "FAIL");
      if (failed.length > 0) {
        risks.push({
          category,
          level: "HIGH",
          count: failed.length,
          details: failed.map((t) => `${t.test}: ${t.details}`),
        });
      }
    });

    return {
      summary: {
        totalTests,
        totalPassed,
        totalFailed,
        successRate: `${successRate}%`,
        duration: `${Date.now() - this.startTime}ms`,
        recommendation: totalFailed === 0 ? "READY" : "NOT_READY",
      },
      categories: this.testResults,
      risks,
      timestamp: new Date().toISOString(),
    };
  }
}

// Export for use
export { Phase3Validator };

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  const validator = new Phase3Validator();
  const report = await validator.runFullValidation();

  console.log("\n📊 PHASE 3 VALIDATION REPORT");
  console.log("============================");
  console.log(`Total Tests: ${report.summary.totalTests}`);
  console.log(`Passed: ${report.summary.totalPassed}`);
  console.log(`Failed: ${report.summary.totalFailed}`);
  console.log(`Success Rate: ${report.summary.successRate}`);
  console.log(`Duration: ${report.summary.duration}`);
  console.log(`Recommendation: ${report.summary.recommendation}`);

  if (report.risks.length > 0) {
    console.log("\n⚠️  RISKS IDENTIFIED:");
    report.risks.forEach((risk) => {
      console.log(
        `\n[${risk.level}] ${risk.category} - ${risk.count} failures`
      );
      risk.details.forEach((detail) => console.log(`  - ${detail}`));
    });
  }

  console.log("\n🎯 Phase 3 Validation Complete!");
}
