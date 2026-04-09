/**
 * SearchQueryStrategyService
 * Responsibility: Build MongoDB query objects ONLY
 * - One method for BRAND mode
 * - One method for PRODUCT mode
 * - Do NOT execute queries
 */

import SearchNormalizationService from "./SearchNormalizationService.js";

class SearchQueryStrategyService {
  /**
   * Build query for BRAND search mode
   * @param {string} searchTerm - Raw search term
   * @param {Object} brand - Matching brand object
   * @returns {Object} - MongoDB query object
   */
  static buildBrandQuery(searchTerm, brand) {
    const normalizedTerm = SearchNormalizationService.normalize(searchTerm);

    return {
      brand: brand.id,
      // Include normalized search term for potential future use
      _search_metadata: {
        mode: "BRAND",
        original_term: searchTerm,
        normalized_term: normalizedTerm,
        brand_id: brand.id,
        brand_name: brand.name,
      },
    };
  }

  /**
   * Build query for PRODUCT search mode
   * 🔒 REFERENCE-FIRST ARCHITECTURE:
   * - reference is the PRIMARY searchable field (POS/cashier priority)
   * - name, specs.designation are SECONDARY descriptors
   * @param {string} searchTerm - Raw search term
   * @returns {Object} - MongoDB query object
   */
  static buildProductQuery(searchTerm) {
    const normalizedTerm = SearchNormalizationService.normalize(searchTerm);

    return {
      $or: [
        // 🔒 PRIMARY: Reference (Manufacturer Reference) - most important for POS
        { reference: { $regex: searchTerm, $options: "i" } },
        // SECONDARY: Product identifiers
        { name: { $regex: searchTerm, $options: "i" } },
        { "specs.designation": { $regex: searchTerm, $options: "i" } },
        { "specs.model": { $regex: searchTerm, $options: "i" } },
        { barcode: { $regex: searchTerm, $options: "i" } },
      ],
      _search_metadata: {
        mode: "PRODUCT",
        original_term: searchTerm,
        normalized_term: normalizedTerm,
      },
    };
  }

  /**
   * Build query for PRODUCT search mode with exact match on normalized fields
   * 🔒 REFERENCE-FIRST: reference is checked first
   * @param {string} searchTerm - Raw search term
   * @returns {Object} - MongoDB query object
   */
  static buildProductExactQuery(searchTerm) {
    const normalizedTerm = SearchNormalizationService.normalize(searchTerm);

    return {
      $or: [
        // 🔒 PRIMARY: Reference (exact match)
        { reference: normalizedTerm.toUpperCase() },
        { name: normalizedTerm },
        { sku: normalizedTerm },
        { barcode: normalizedTerm },
      ],
      _search_metadata: {
        mode: "PRODUCT_EXACT",
        original_term: searchTerm,
        normalized_term: normalizedTerm,
      },
    };
  }

  /**
   * Build query for multiple brand search
   * @param {Array} brands - Array of brand objects
   * @returns {Object} - MongoDB query object
   */
  static buildMultipleBrandQuery(brands) {
    const brandIds = brands.map((brand) => brand.id);

    return {
      brand: { $in: brandIds },
      _search_metadata: {
        mode: "MULTIPLE_BRAND",
        brand_count: brands.length,
        brand_ids: brandIds,
        brand_names: brands.map((brand) => brand.name),
      },
    };
  }

  /**
   * Build query for combined brand and product search
   * 🔒 REFERENCE-FIRST: reference is searched first within brand
   * @param {string} searchTerm - Raw search term
   * @param {Object} brand - Matching brand object
   * @returns {Object} - MongoDB query object
   */
  static buildBrandProductQuery(searchTerm, brand) {
    const normalizedTerm = SearchNormalizationService.normalize(searchTerm);

    return {
      brand: brand.id,
      $or: [
        // 🔒 PRIMARY: Reference (SKU)
        { reference: { $regex: searchTerm, $options: "i" } },
        { name: { $regex: searchTerm, $options: "i" } },
        { "specs.designation": { $regex: searchTerm, $options: "i" } },
        { sku: { $regex: searchTerm, $options: "i" } },
      ],
      _search_metadata: {
        mode: "BRAND_PRODUCT",
        original_term: searchTerm,
        normalized_term: normalizedTerm,
        brand_id: brand.id,
        brand_name: brand.name,
      },
    };
  }

  /**
   * Build empty query (no search criteria)
   * @returns {Object} - MongoDB query object
   */
  static buildEmptyQuery() {
    return {
      _search_metadata: {
        mode: "EMPTY",
        timestamp: new Date().toISOString(),
      },
    };
  }
}

export default SearchQueryStrategyService;
