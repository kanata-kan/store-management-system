/**
 * SearchModeDetectionService
 * Responsibility: Decide between BRAND or PRODUCT search mode
 * - Exact brand match only (normalized equality)
 * - No fuzzy, no partial, no regex
 */

import BrandCacheService from "./BrandCacheService.js";
import SearchNormalizationService from "./SearchNormalizationService.js";

class SearchModeDetectionService {
  /**
   * Search modes
   */
  static MODES = {
    BRAND: "BRAND",
    PRODUCT: "PRODUCT",
  };

  /**
   * Detect search mode based on input
   * @param {string} searchTerm - Raw search term
   * @returns {Promise<string>} - Search mode (BRAND or PRODUCT)
   */
  static async detectMode(searchTerm) {
    const normalizedTerm = SearchNormalizationService.normalize(searchTerm);

    if (!normalizedTerm) {
      return this.MODES.PRODUCT;
    }

    const isBrandMatch = await this.isExactBrandMatch(normalizedTerm);

    return isBrandMatch ? this.MODES.BRAND : this.MODES.PRODUCT;
  }

  /**
   * Check if normalized term matches any brand exactly
   * @param {string} normalizedTerm - Normalized search term
   * @returns {Promise<boolean>} - True if exact brand match found
   */
  static async isExactBrandMatch(normalizedTerm) {
    const brand =
      await BrandCacheService.getBrandByNormalizedName(normalizedTerm);
    return brand !== null;
  }

  /**
   * Get matching brand if exact match exists
   * @param {string} searchTerm - Raw search term
   * @returns {Promise<Object|null>} - Brand object or null
   */
  static async getMatchingBrand(searchTerm) {
    const normalizedTerm = SearchNormalizationService.normalize(searchTerm);

    if (!normalizedTerm) {
      return null;
    }

    return await BrandCacheService.getBrandByNormalizedName(normalizedTerm);
  }

  /**
   * Check if multiple search terms could be brand names
   * @param {string[]} searchTerms - Array of search terms
   * @returns {Promise<Object>} - Object with mode and matching brands
   */
  static async detectModeForMultiple(searchTerms) {
    if (!Array.isArray(searchTerms) || searchTerms.length === 0) {
      return { mode: this.MODES.PRODUCT, matchingBrands: [] };
    }

    const normalizedTerms =
      SearchNormalizationService.normalizeMany(searchTerms);
    const matchingBrands = [];

    for (const normalizedTerm of normalizedTerms) {
      const brand =
        await BrandCacheService.getBrandByNormalizedName(normalizedTerm);
      if (brand) {
        matchingBrands.push(brand);
      }
    }

    const mode =
      matchingBrands.length > 0 ? this.MODES.BRAND : this.MODES.PRODUCT;

    return { mode, matchingBrands };
  }
}

export default SearchModeDetectionService;
