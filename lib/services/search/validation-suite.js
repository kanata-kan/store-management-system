/**
 * Phase 3: Validation & Hardening Suite
 * Comprehensive testing for POS search system
 */

import UnifiedSearchService from "./UnifiedSearchService.js";
import ProductService from "../ProductService.js";
import BrandCacheService from "./BrandCacheService.js";

class ValidationSuite {
  constructor() {
    this.results = {
      functional: { passed: 0, failed: 0, tests: [] },
      edgeCases: { passed: 0, failed: 0, tests: [] },
      performance: { passed: 0, failed: 0, tests: [] },
      integration: { passed: 0, failed: 0, tests: [] },
      stability: { passed: 0, failed: 0, tests: [] },
    };
    this.startTime = Date.now();
  }

  log(category, test, status, details = "") {
    const result = {
      test,
      status,
      details,
      timestamp: new Date().toISOString(),
    };

    this.results[category].tests.push(result);

    if (status === "PASS") {
      this.results[category].passed++;
    } else {
      this.results[category].failed++;
    }
  }

  async testFunctionalBrandMode() {
    console.log("🔍 Testing BRAND Mode Functionality...");

    try {
      // Test 1: Exact brand match
      const brandResult = await UnifiedSearchService.processSearch("Coca Cola");
      this.log(
        "functional",
        "BRAND - Exact match",
        brandResult.metadata.mode === "BRAND" ? "PASS" : "FAIL",
        `Mode: ${brandResult.metadata.mode}, Normalized: ${brandResult.metadata.normalized_term}`
      );

      // Test 2: Case variations
      const upperCase = await UnifiedSearchService.processSearch("COCA COLA");
      const mixedCase = await UnifiedSearchService.processSearch("cOcA cOlA");
      this.log(
        "functional",
        "BRAND - Case variations",
        upperCase.metadata.mode === "BRAND" &&
          mixedCase.metadata.mode === "BRAND"
          ? "PASS"
          : "FAIL",
        `Upper: ${upperCase.metadata.mode}, Mixed: ${mixedCase.metadata.mode}`
      );

      // Test 3: Leading/trailing spaces
      const spacedQuery =
        await UnifiedSearchService.processSearch("  Coca Cola  ");
      this.log(
        "functional",
        "BRAND - Leading/trailing spaces",
        spacedQuery.metadata.normalized_term === "coca cola" ? "PASS" : "FAIL",
        `Normalized: "${spacedQuery.metadata.normalized_term}"`
      );

      // Test 4: Brand cache behavior
      await BrandCacheService.refreshCache();
      const beforeCache = await BrandCacheService.getBrands();
      const afterCache = await BrandCacheService.getBrands();
      this.log(
        "functional",
        "BRAND - Cache consistency",
        beforeCache.length === afterCache.length ? "PASS" : "FAIL",
        `Before: ${beforeCache.length}, After: ${afterCache.length}`
      );
    } catch (error) {
      this.log("functional", "BRAND - General error", "FAIL", error.message);
    }
  }

  async testFunctionalProductMode() {
    console.log("🔍 Testing PRODUCT Mode Functionality...");

    try {
      // Test 1: Non-brand query
      const productResult =
        await UnifiedSearchService.processSearch("Laptop Computer");
      this.log(
        "functional",
        "PRODUCT - Non-brand query",
        productResult.metadata.mode === "PRODUCT" ? "PASS" : "FAIL",
        `Mode: ${productResult.metadata.mode}`
      );

      // Test 2: Multi-word queries
      const multiWord =
        await UnifiedSearchService.processSearch("Samsung Galaxy S21");
      this.log(
        "functional",
        "PRODUCT - Multi-word query",
        multiWord.metadata.mode === "PRODUCT" ? "PASS" : "FAIL",
        `Normalized: "${multiWord.metadata.normalized_term}"`
      );

      // Test 3: Technical names
      const technical = await UnifiedSearchService.processSearch("TV 85Q6500H");
      this.log(
        "functional",
        "PRODUCT - Technical names",
        technical.metadata.mode === "PRODUCT" ? "PASS" : "FAIL",
        `Normalized: "${technical.metadata.normalized_term}"`
      );

      // Test 4: Query building
      const query = await UnifiedSearchService.getSearchQuery("Test Product");
      const hasQuery = query && typeof query === "object";
      this.log(
        "functional",
        "PRODUCT - Query building",
        hasQuery ? "PASS" : "FAIL",
        `Query type: ${typeof query}`
      );
    } catch (error) {
      this.log("functional", "PRODUCT - General error", "FAIL", error.message);
    }
  }

  async testEdgeCases() {
    console.log("🔍 Testing Edge Cases...");

    try {
      // Test 1: Empty query
      const emptyValidation = UnifiedSearchService.validateSearchTerm("");
      this.log(
        "edgeCases",
        "Empty query validation",
        !emptyValidation.is_valid && emptyValidation.is_empty ? "PASS" : "FAIL",
        `Valid: ${emptyValidation.is_valid}, Empty: ${emptyValidation.is_empty}`
      );

      // Test 2: Query with only spaces
      const spacesValidation = UnifiedSearchService.validateSearchTerm("   ");
      this.log(
        "edgeCases",
        "Spaces-only query",
        !spacesValidation.is_valid && spacesValidation.normalized_term === ""
          ? "PASS"
          : "FAIL",
        `Normalized: "${spacesValidation.normalized_term}"`
      );

      // Test 3: Very short queries
      const shortQuery = await UnifiedSearchService.processSearch("A");
      this.log(
        "edgeCases",
        "Very short query",
        shortQuery.metadata.normalized_term === "a" ? "PASS" : "FAIL",
        `Normalized: "${shortQuery.metadata.normalized_term}"`
      );

      // Test 4: Non-existing brands
      const nonExisting = await UnifiedSearchService.processSearch(
        "BrandThatDoesNotExist12345"
      );
      this.log(
        "edgeCases",
        "Non-existing brand",
        nonExisting.metadata.mode === "PRODUCT" ? "PASS" : "FAIL",
        `Mode: ${nonExisting.metadata.mode}`
      );

      // Test 5: Special characters
      const specialChars =
        await UnifiedSearchService.processSearch("Product@#$%^&*()");
      this.log(
        "edgeCases",
        "Special characters",
        specialChars.metadata.normalized_term === "product@#$%^&*()"
          ? "PASS"
          : "FAIL",
        `Normalized: "${specialChars.metadata.normalized_term}"`
      );
    } catch (error) {
      this.log(
        "edgeCases",
        "Edge cases - General error",
        "FAIL",
        error.message
      );
    }
  }

  async testPerformance() {
    console.log("🔍 Testing Performance...");

    try {
      // Test 1: Response time measurement
      const start = performance.now();
      await UnifiedSearchService.processSearch("Test Query");
      const end = performance.now();
      const responseTime = end - start;

      this.log(
        "performance",
        "Response time",
        responseTime < 100 ? "PASS" : "FAIL", // Should be under 100ms for processing only
        `Time: ${responseTime.toFixed(2)}ms`
      );

      // Test 2: Database execution time (mock test)
      const dbStart = performance.now();
      // Note: This would require actual DB connection in real testing
      const dbTime = performance.now() - dbStart;
      this.log(
        "performance",
        "Database execution structure",
        typeof UnifiedSearchService.executeSearch === "function"
          ? "PASS"
          : "FAIL",
        "executeSearch method exists"
      );

      // Test 3: Cache performance
      const cacheStart = performance.now();
      await BrandCacheService.getBrands();
      const cacheTime = performance.now() - cacheStart;

      this.log(
        "performance",
        "Cache performance",
        cacheTime < 50 ? "PASS" : "FAIL", // Should be very fast with cache
        `Cache time: ${cacheTime.toFixed(2)}ms`
      );

      // Test 4: Memory usage check
      const memBefore = process.memoryUsage();
      await UnifiedSearchService.processSearch("Memory Test Query");
      await UnifiedSearchService.processSearch("Another Query");
      const memAfter = process.memoryUsage();
      const memDiff = memAfter.heapUsed - memBefore.heapUsed;

      this.log(
        "performance",
        "Memory usage",
        memDiff < 1024 * 1024 ? "PASS" : "FAIL", // Less than 1MB increase
        `Memory diff: ${(memDiff / 1024 / 1024).toFixed(2)}MB`
      );
    } catch (error) {
      this.log(
        "performance",
        "Performance - General error",
        "FAIL",
        error.message
      );
    }
  }

  async testIntegrationSafety() {
    console.log("🔍 Testing Integration Safety...");

    try {
      // Test 1: Deprecated method still exists
      const deprecatedExists =
        typeof ProductService.searchProducts === "function";
      this.log(
        "integration",
        "Deprecated method exists",
        deprecatedExists ? "PASS" : "FAIL",
        "searchProducts method available"
      );

      // Test 2: New method exists
      const newMethodExists =
        typeof ProductService.searchProductsV2 === "function";
      this.log(
        "integration",
        "New method exists",
        newMethodExists ? "PASS" : "FAIL",
        "searchProductsV2 method available"
      );

      // Test 3: Response format consistency
      const mockOptions = { page: 1, limit: 10 };
      const validation = UnifiedSearchService.validateSearchTerm("Test");
      const hasConsistentFormat =
        validation &&
        typeof validation.is_valid === "boolean" &&
        typeof validation.original_term === "string" &&
        typeof validation.normalized_term === "string";

      this.log(
        "integration",
        "Response format consistency",
        hasConsistentFormat ? "PASS" : "FAIL",
        "All expected fields present"
      );

      // Test 4: Pagination structure
      const paginationTest = await UnifiedSearchService.processSearch("Test");
      const hasMetadata =
        paginationTest.metadata &&
        typeof paginationTest.metadata.mode === "string" &&
        typeof paginationTest.metadata.normalized_term === "string";

      this.log(
        "integration",
        "Metadata structure",
        hasMetadata ? "PASS" : "FAIL",
        "Metadata fields present"
      );
    } catch (error) {
      this.log(
        "integration",
        "Integration - General error",
        "FAIL",
        error.message
      );
    }
  }

  async testStabilityChecks() {
    console.log("🔍 Testing Stability Checks...");

    try {
      // Test 1: Race condition prevention
      const promises = [];
      for (let i = 0; i < 10; i++) {
        promises.push(UnifiedSearchService.processSearch(`Query ${i}`));
      }
      const results = await Promise.all(promises);
      const allSuccessful = results.every((r) => r && r.metadata);

      this.log(
        "stability",
        "Race condition handling",
        allSuccessful ? "PASS" : "FAIL",
        `All ${results.length} concurrent requests successful`
      );

      // Test 2: Brand cache behavior under load
      await BrandCacheService.clearCache();
      const cachePromises = [];
      for (let i = 0; i < 5; i++) {
        cachePromises.push(BrandCacheService.getBrands());
      }
      const cacheResults = await Promise.all(cachePromises);
      const cacheConsistent = cacheResults.every((r) => Array.isArray(r));

      this.log(
        "stability",
        "Cache behavior under load",
        cacheConsistent ? "PASS" : "FAIL",
        `Cache consistent under ${cacheResults.length} concurrent requests`
      );

      // Test 3: Error handling
      try {
        await UnifiedSearchService.processSearch(null);
        this.log(
          "stability",
          "Null input handling",
          "FAIL",
          "Should handle null gracefully"
        );
      } catch (error) {
        this.log(
          "stability",
          "Null input handling",
          "PASS",
          "Properly throws error for null"
        );
      }

      // Test 4: Silent failure detection
      const silentTest = await UnifiedSearchService.getSearchStats("");
      const hasValidStructure =
        silentTest &&
        typeof silentTest.original_term === "string" &&
        typeof silentTest.detected_mode === "string";

      this.log(
        "stability",
        "No silent failures",
        hasValidStructure ? "PASS" : "FAIL",
        "All methods return valid structure"
      );
    } catch (error) {
      this.log("stability", "Stability - General error", "FAIL", error.message);
    }
  }

  async runFullValidation() {
    console.log("🚀 Starting Phase 3 Validation Suite...\n");

    await this.testFunctionalBrandMode();
    await this.testFunctionalProductMode();
    await this.testEdgeCases();
    await this.testPerformance();
    await this.testIntegrationSafety();
    await this.testStabilityChecks();

    return this.generateReport();
  }

  generateReport() {
    const totalTests = Object.values(this.results).reduce(
      (sum, cat) => sum + cat.passed + cat.failed,
      0
    );
    const totalPassed = Object.values(this.results).reduce(
      (sum, cat) => sum + cat.passed,
      0
    );
    const totalFailed = Object.values(this.results).reduce(
      (sum, cat) => sum + cat.failed,
      0
    );
    const successRate = ((totalPassed / totalTests) * 100).toFixed(1);

    const report = {
      summary: {
        totalTests,
        totalPassed,
        totalFailed,
        successRate: `${successRate}%`,
        duration: `${Date.now() - this.startTime}ms`,
        recommendation: totalFailed === 0 ? "READY" : "NOT_READY",
      },
      categories: this.results,
      risks: this.identifyRisks(),
      timestamp: new Date().toISOString(),
    };

    return report;
  }

  identifyRisks() {
    const risks = [];

    // Check for any failed tests
    Object.entries(this.results).forEach(([category, results]) => {
      if (results.failed > 0) {
        const failedTests = results.tests.filter((t) => t.status === "FAIL");
        risks.push({
          category,
          level: "HIGH",
          description: `${results.failed} tests failed in ${category}`,
          details: failedTests.map((t) => `${t.test}: ${t.details}`),
        });
      }
    });

    // Check for performance issues
    const perfTests = this.results.performance.tests.filter(
      (t) => t.status === "FAIL"
    );
    if (perfTests.length > 0) {
      risks.push({
        category: "Performance",
        level: "MEDIUM",
        description: "Performance issues detected",
        details: perfTests.map((t) => t.details),
      });
    }

    return risks;
  }
}

// Export for use
export { ValidationSuite };

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  const suite = new ValidationSuite();
  const report = await suite.runFullValidation();

  console.log("\n📊 VALIDATION REPORT");
  console.log("==================");
  console.log(`Total Tests: ${report.summary.totalTests}`);
  console.log(`Passed: ${report.summary.totalPassed}`);
  console.log(`Failed: ${report.summary.totalFailed}`);
  console.log(`Success Rate: ${report.summary.successRate}`);
  console.log(`Duration: ${report.summary.duration}`);
  console.log(`Recommendation: ${report.summary.recommendation}`);

  if (report.risks.length > 0) {
    console.log("\n⚠️  RISKS IDENTIFIED:");
    report.risks.forEach((risk) => {
      console.log(`\n[${risk.level}] ${risk.description}`);
      risk.details.forEach((detail) => console.log(`  - ${detail}`));
    });
  }

  console.log("\n🎯 Phase 3 Validation Complete!");
}
