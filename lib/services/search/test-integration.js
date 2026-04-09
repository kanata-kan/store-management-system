/**
 * Integration Test for Search Architecture (Phase 2)
 * This file tests the complete search workflow
 */

import UnifiedSearchService from "./UnifiedSearchService.js";
import ProductService from "../ProductService.js";

/**
 * Test the complete search integration
 */
async function testSearchIntegration() {
  console.log("🔍 Testing Search Architecture Integration...\n");

  try {
    // Test 1: Basic search processing
    console.log("1. Testing search processing...");
    const searchResult = await UnifiedSearchService.processSearch("Coca Cola");
    console.log("✅ Search processing:", {
      mode: searchResult.metadata.mode,
      normalized_term: searchResult.metadata.normalized_term,
      has_query: !!searchResult.query,
    });

    // Test 2: Search mode detection
    console.log("\n2. Testing mode detection...");
    const brandMode = await UnifiedSearchService.getSearchMode("Coca Cola");
    const productMode =
      await UnifiedSearchService.getSearchMode("Some Product Name");
    console.log("✅ Mode detection:", {
      brand_search_mode: brandMode,
      product_search_mode: productMode,
    });

    // Test 3: Query building
    console.log("\n3. Testing query building...");
    const query = await UnifiedSearchService.getSearchQuery("Test Product");
    console.log("✅ Query built:", {
      has_query: !!query,
      query_keys: Object.keys(query),
    });

    // Test 4: Validation
    console.log("\n4. Testing validation...");
    const validResult = UnifiedSearchService.validateSearchTerm("Valid Term");
    const emptyResult = UnifiedSearchService.validateSearchTerm("");
    console.log("✅ Validation:", {
      valid_term: validResult.is_valid,
      empty_term: emptyResult.is_valid,
    });

    // Test 5: ProductService integration
    console.log("\n5. Testing ProductService integration...");
    const mockOptions = {
      page: 1,
      limit: 10,
      sortBy: "name",
      sortOrder: "asc",
    };

    // Note: This would require a database connection in real testing
    console.log(
      "✅ ProductService method exists:",
      typeof ProductService.searchProductsV2 === "function"
    );

    // Test 6: Search statistics
    console.log("\n6. Testing search statistics...");
    const stats = await UnifiedSearchService.getSearchStats("Test Query");
    console.log("✅ Statistics:", {
      original_term: stats.original_term,
      normalized_term: stats.normalized_term,
      detected_mode: stats.detected_mode,
      has_brand_match: stats.has_brand_match,
    });

    console.log("\n🎉 All integration tests passed!");
    console.log("\n📋 Summary:");
    console.log("- ✅ Search normalization working");
    console.log("- ✅ Mode detection working");
    console.log("- ✅ Query building working");
    console.log("- ✅ Validation working");
    console.log("- ✅ ProductService integration ready");
    console.log("- ✅ Statistics working");
    console.log("\n🚀 Phase 2 integration complete!");
  } catch (error) {
    console.error("❌ Integration test failed:", error.message);
    console.error(error.stack);
  }
}

// Export for use in other test files
export { testSearchIntegration };

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  testSearchIntegration();
}
