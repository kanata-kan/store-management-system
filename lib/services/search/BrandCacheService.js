/**
 * BrandCacheService
 * Responsibility: Fetch and cache brands with normalized names
 * - Store in-memory cache with TTL
 * - Add normalized_name using SearchNormalizationService
 * - No business logic beyond caching
 */

import Brand from "../../models/Brand.js";
import SearchNormalizationService from "./SearchNormalizationService.js";

class BrandCacheService {
  constructor() {
    this.cache = null;
    this.cacheTimestamp = null;
    this.ttl = 5 * 60 * 1000; // 5 minutes TTL
  }

  /**
   * Check if cache is valid
   * @returns {boolean} - True if cache is valid
   */
  isCacheValid() {
    return (
      this.cache &&
      this.cacheTimestamp &&
      Date.now() - this.cacheTimestamp < this.ttl
    );
  }

  /**
   * Fetch all brands from database
   * @returns {Promise<Array>} - Array of brands with normalized names
   */
  async fetchBrands() {
    const brands = await Brand.find({}).lean();

    return brands.map((brand) => ({
      ...brand,
      id: brand._id.toString(),
      normalized_name: SearchNormalizationService.normalize(brand.name),
    }));
  }

  /**
   * Get cached brands or fetch if cache is invalid
   * @returns {Promise<Array>} - Array of cached brands
   */
  async getBrands() {
    if (this.isCacheValid()) {
      return this.cache;
    }

    this.cache = await this.fetchBrands();
    this.cacheTimestamp = Date.now();

    return this.cache;
  }

  /**
   * Force refresh the cache
   * @returns {Promise<Array>} - Fresh array of brands
   */
  async refreshCache() {
    this.cache = null;
    this.cacheTimestamp = null;
    return await this.getBrands();
  }

  /**
   * Clear the cache
   */
  clearCache() {
    this.cache = null;
    this.cacheTimestamp = null;
  }

  /**
   * Get brand by normalized name from cache
   * @param {string} normalizedBrandName - Normalized brand name
   * @returns {Promise<Object|null>} - Brand object or null
   */
  async getBrandByNormalizedName(normalizedBrandName) {
    const brands = await this.getBrands();
    return (
      brands.find((brand) => brand.normalized_name === normalizedBrandName) ||
      null
    );
  }

  /**
   * Get all normalized brand names from cache
   * @returns {Promise<Array>} - Array of normalized brand names
   */
  async getNormalizedBrandNames() {
    const brands = await this.getBrands();
    return brands.map((brand) => brand.normalized_name);
  }
}

// Singleton instance
const brandCacheService = new BrandCacheService();

export default brandCacheService;
