/**
 * UnifiedSearchService
 * Responsibility: Orchestrate search workflow
 * - normalize → detect mode → build query
 * - Database execution capabilities (Phase 2)
 * - Clear structure and readable flow
 */

import SearchNormalizationService from "./SearchNormalizationService.js";
import SearchModeDetectionService from "./SearchModeDetectionService.js";
import SearchQueryStrategyService from "./SearchQueryStrategyService.js";
import Product from "../../models/Product.js";
import InventoryLog from "../../models/InventoryLog.js";
import { productPopulateConfig } from "../../utils/populateConfigs.js";
import { formatPagination, calculateSkip } from "../../utils/pagination.js";

/**
 * Calculate stock status (business logic in backend)
 * This function encapsulates all stock status calculation logic
 * @param {Object} product - Product object with stock and lowStockThreshold
 * @returns {Object} Stock status object with type, level, label, and flags
 */
/**
 * Calculate stock status based on SIMPLIFIED 3-level model
 *
 * BUSINESS RULE:
 * - lowStockThreshold is defined by manager when creating/editing product
 * - This threshold determines when stock is considered "low"
 *
 * STATUS MODEL:
 * - inStock:    stock > lowStockThreshold
 * - lowStock:   0 < stock ≤ lowStockThreshold
 * - outOfStock: stock === 0
 */
function calculateStockStatus(product) {
  const { stock, lowStockThreshold } = product;

  // Rupture de stock (stock === 0)
  if (stock === 0) {
    return {
      type: "outOfStock",
      level: "outOfStock",
      label: "Rupture",
      isLowStock: true,
      isOutOfStock: true,
    };
  }

  // Stock faible (0 < stock <= threshold défini par le manager)
  if (stock > 0 && stock <= lowStockThreshold) {
    return {
      type: "lowStock",
      level: "low",
      label: "Stock faible",
      isLowStock: true,
      isOutOfStock: false,
    };
  }

  // En stock (stock > threshold)
  return {
    type: "inStock",
    level: "inStock",
    label: stock.toString(),
    isLowStock: false,
    isOutOfStock: false,
  };
}

class UnifiedSearchService {
  /**
   * Search modes (re-export for convenience)
   */
  static MODES = SearchModeDetectionService.MODES;

  /**
   * Process search request and return query
   * @param {string} searchTerm - Raw search term
   * @returns {Promise<Object>} - Search result with query and metadata
   */
  static async processSearch(searchTerm) {
    // Step 1: Normalize input
    const normalizedTerm = SearchNormalizationService.normalize(searchTerm);

    // Step 2: Detect search mode
    const mode = await SearchModeDetectionService.detectMode(searchTerm);

    // Step 3: Build query based on mode
    let query;
    let matchingBrand = null;

    if (mode === this.MODES.BRAND) {
      matchingBrand =
        await SearchModeDetectionService.getMatchingBrand(searchTerm);
      if (matchingBrand) {
        query = SearchQueryStrategyService.buildBrandQuery(
          searchTerm,
          matchingBrand
        );
      } else {
        // Fallback to product search if brand not found (should not happen)
        query = SearchQueryStrategyService.buildProductQuery(searchTerm);
      }
    } else {
      query = SearchQueryStrategyService.buildProductQuery(searchTerm);
    }

    return {
      query,
      metadata: {
        original_term: searchTerm,
        normalized_term: normalizedTerm,
        mode,
        matching_brand: matchingBrand,
        processed_at: new Date().toISOString(),
      },
    };
  }

  /**
   * Execute search with database results
   * @param {string} searchTerm - Raw search term
   * @param {Object} options - Search options
   * @param {number} options.page - Page number (default: 1)
   * @param {number} options.limit - Items per page (default: 20)
   * @param {string} options.sortBy - Sort field (default: 'createdAt')
   * @param {string} options.sortOrder - Sort order ('asc' or 'desc', default: 'desc')
   * @returns {Promise<Object>} - Search results with data, pagination, and metadata
   */
  static async executeSearch(searchTerm, options = {}) {
    const {
      page = 1,
      limit = 20,
      sortBy = "createdAt",
      sortOrder = "desc",
    } = options;

    // Process search to get query and metadata
    const searchResult = await this.processSearch(searchTerm);
    const { query, metadata } = searchResult;

    // Remove search metadata from query for database execution
    const dbQuery = { ...query };
    delete dbQuery._search_metadata;

    // Build sort object
    const sort = {};
    sort[sortBy] = sortOrder === "asc" ? 1 : -1;

    // Calculate pagination
    const skip = calculateSkip(page, limit);

    // Execute database query
    const [products, total] = await Promise.all([
      Product.find(dbQuery)
        .populate(productPopulateConfig)
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      Product.countDocuments(dbQuery),
    ]);

    // 🔒 FIFO LOCKDOWN: Get available FIFO stock for each product
    const productIds = products.map((p) => p._id);
    const fifoStockByProduct = await InventoryLog.aggregate([
      {
        $match: {
          product: { $in: productIds },
          remainingQty: { $gt: 0 },
        },
      },
      {
        $group: {
          _id: "$product",
          availableFifoStock: { $sum: "$remainingQty" },
          batchCount: { $sum: 1 },
        },
      },
    ]);

    // Create a map for quick lookup
    const fifoMap = new Map();
    fifoStockByProduct.forEach((item) => {
      fifoMap.set(item._id.toString(), {
        availableFifoStock: item.availableFifoStock,
        batchCount: item.batchCount,
      });
    });

    // Add stock status and FIFO info to each product
    const productsWithStatus = products.map((product) => {
      const fifoData = fifoMap.get(product._id.toString()) || {
        availableFifoStock: 0,
        batchCount: 0,
      };
      return {
        ...product,
        stockStatus: calculateStockStatus(product),
        // 🔒 FIFO fields for UI
        availableFifoStock: fifoData.availableFifoStock,
        fifoBatchCount: fifoData.batchCount,
        isSellable: fifoData.availableFifoStock > 0, // Can only sell if FIFO batches exist
      };
    });

    // 🔒 REFERENCE-FIRST: Sort results to prioritize reference matches
    // Products matching by reference MUST appear first, always
    const normalizedSearch = searchTerm.toUpperCase().trim();
    const sortedProducts = productsWithStatus.sort((a, b) => {
      const aRefMatch = a.reference?.toUpperCase().includes(normalizedSearch);
      const bRefMatch = b.reference?.toUpperCase().includes(normalizedSearch);
      const aExactRef = a.reference?.toUpperCase() === normalizedSearch;
      const bExactRef = b.reference?.toUpperCase() === normalizedSearch;

      // Exact reference matches first
      if (aExactRef && !bExactRef) return -1;
      if (!aExactRef && bExactRef) return 1;

      // Partial reference matches second
      if (aRefMatch && !bRefMatch) return -1;
      if (!aRefMatch && bRefMatch) return 1;

      // Keep original order for non-reference matches
      return 0;
    });

    return {
      data: sortedProducts,
      pagination: formatPagination(page, limit, total),
      search: {
        ...metadata,
        total_results: total,
        query_executed_at: new Date().toISOString(),
      },
    };
  }

  /**
   * Process multiple search terms
   * @param {string[]} searchTerms - Array of search terms
   * @returns {Promise<Object>} - Search result with query and metadata
   */
  static async processMultipleSearch(searchTerms) {
    // Step 1: Normalize inputs
    const normalizedTerms =
      SearchNormalizationService.normalizeMany(searchTerms);

    // Step 2: Detect mode for multiple terms
    const { mode, matchingBrands } =
      await SearchModeDetectionService.detectModeForMultiple(searchTerms);

    // Step 3: Build query based on mode
    let query;

    if (mode === this.MODES.BRAND && matchingBrands.length > 0) {
      if (matchingBrands.length === 1) {
        query = SearchQueryStrategyService.buildBrandQuery(
          searchTerms[0],
          matchingBrands[0]
        );
      } else {
        query =
          SearchQueryStrategyService.buildMultipleBrandQuery(matchingBrands);
      }
    } else {
      // Combine all search terms for product search
      const combinedSearch = searchTerms.join(" ");
      query = SearchQueryStrategyService.buildProductQuery(combinedSearch);
    }

    return {
      query,
      metadata: {
        original_terms: searchTerms,
        normalized_terms: normalizedTerms,
        mode,
        matching_brands: matchingBrands,
        processed_at: new Date().toISOString(),
      },
    };
  }

  /**
   * Get search query only (no metadata)
   * @param {string} searchTerm - Raw search term
   * @returns {Promise<Object>} - MongoDB query object
   */
  static async getSearchQuery(searchTerm) {
    const result = await this.processSearch(searchTerm);
    return result.query;
  }

  /**
   * Get search mode only
   * @param {string} searchTerm - Raw search term
   * @returns {Promise<string>} - Search mode
   */
  static async getSearchMode(searchTerm) {
    return await SearchModeDetectionService.detectMode(searchTerm);
  }

  /**
   * Validate search term
   * @param {string} searchTerm - Raw search term
   * @returns {Object} - Validation result
   */
  static validateSearchTerm(searchTerm) {
    const normalizedTerm = SearchNormalizationService.normalize(searchTerm);

    return {
      is_valid: normalizedTerm.length > 0,
      original_term: searchTerm,
      normalized_term: normalizedTerm,
      is_empty: normalizedTerm.length === 0,
    };
  }

  /**
   * Get search statistics (for debugging/monitoring)
   * @param {string} searchTerm - Raw search term
   * @returns {Promise<Object>} - Search statistics
   */
  static async getSearchStats(searchTerm) {
    const normalizedTerm = SearchNormalizationService.normalize(searchTerm);
    const mode = await SearchModeDetectionService.detectMode(searchTerm);
    const matchingBrand =
      await SearchModeDetectionService.getMatchingBrand(searchTerm);

    return {
      original_term: searchTerm,
      normalized_term: normalizedTerm,
      detected_mode: mode,
      has_brand_match: matchingBrand !== null,
      matching_brand: matchingBrand
        ? {
            id: matchingBrand.id,
            name: matchingBrand.name,
            normalized_name: matchingBrand.normalized_name,
          }
        : null,
      processed_at: new Date().toISOString(),
    };
  }
}

export default UnifiedSearchService;
