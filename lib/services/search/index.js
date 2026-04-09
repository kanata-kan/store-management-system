/**
 * Search Services Module
 * Core search architecture for POS/Cashier system
 */

export { default as SearchNormalizationService } from "./SearchNormalizationService.js";
export { default as BrandCacheService } from "./BrandCacheService.js";
export { default as SearchModeDetectionService } from "./SearchModeDetectionService.js";
export { default as SearchQueryStrategyService } from "./SearchQueryStrategyService.js";
export { default as UnifiedSearchService } from "./UnifiedSearchService.js";

// Default export UnifiedSearchService as the main interface
export { default } from "./UnifiedSearchService.js";
