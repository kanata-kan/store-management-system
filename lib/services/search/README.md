# Search Architecture - Phase 1

## Overview

This is the core search architecture for the POS/Cashier system. Phase 1 focuses on building the foundation services in isolation.

## Services

### 1. SearchNormalizationService

**Responsibility**: Normalize input strings

- Convert to lowercase
- Trim whitespace
- Collapse multiple spaces to single space
- No additional logic

### 2. BrandCacheService

**Responsibility**: Fetch and cache brands with normalized names

- Store in-memory cache with TTL (5 minutes)
- Add normalized_name using SearchNormalizationService
- Singleton pattern for consistent caching
- No business logic beyond caching

### 3. SearchModeDetectionService

**Responsibility**: Decide between BRAND or PRODUCT search mode

- Exact brand match only (normalized equality)
- No fuzzy matching, no partial matching, no regex
- Returns 'BRAND' or 'PRODUCT' mode

### 4. SearchQueryStrategyService

**Responsibility**: Build MongoDB query objects ONLY

- One method for BRAND mode
- One method for PRODUCT mode
- Multiple query strategies for different use cases
- Does NOT execute queries

### 5. UnifiedSearchService

**Responsibility**: Orchestrate search workflow

- normalize → detect mode → build query
- No database execution yet
- Clear structure and readable flow
- Main interface for the search system

## Usage

```javascript
import UnifiedSearchService from "./lib/services/search/index.js";

// Process a search request
const result = await UnifiedSearchService.processSearch("Coca Cola");
console.log(result.query); // MongoDB query object
console.log(result.metadata); // Search metadata

// Get only the query
const query = await UnifiedSearchService.getSearchQuery("Coca Cola");

// Get search statistics
const stats = await UnifiedSearchService.getSearchStats("Coca Cola");
```

## Architecture Flow

1. **Input**: Raw search term
2. **Normalization**: Clean and standardize the input
3. **Mode Detection**: Determine if it's a brand or product search
4. **Query Building**: Construct appropriate MongoDB query
5. **Output**: Query object with metadata

## Rules for Phase 1

- ✅ No API changes
- ✅ No UI changes
- ✅ No ProductService refactor
- ✅ No performance optimizations
- ✅ No feature additions
- ✅ Clean, readable, well-separated services
- ✅ Single responsibility per file
- ✅ Boring, explicit, and stable code

## Next Phase

Phase 2 will integrate these services with the existing system and add database execution capabilities.
