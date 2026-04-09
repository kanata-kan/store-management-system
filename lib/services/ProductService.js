/**
 * ProductService
 *
 * Handles all business logic related to products.
 * This service encapsulates product operations, validation, and business rules.
 */

import Product from "../models/Product.js";
import Brand from "../models/Brand.js";
import SubCategory from "../models/SubCategory.js";
import Sale from "../models/Sale.js";
import { createError } from "../utils/errorFactory.js";
import { productPopulateConfig } from "../utils/populateConfigs.js";
import { formatPagination, calculateSkip } from "../utils/pagination.js";
import {
  validateBrand,
  validateSubCategory,
  validateSupplier,
  validateProduct,
} from "../utils/validators.js";
import { preventDestructiveOperationInProduction } from "../utils/safetyGuards.js";
import mongoose from "mongoose";
import UnifiedSearchService from "./search/UnifiedSearchService.js";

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
 *
 * @param {Object} product - Product with stock and lowStockThreshold
 * @returns {Object} Stock status info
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

class ProductService {
  /**
   * Create a new product
   *
   * FIFO Architecture Update:
   * - supplierId: OPTIONAL (now per InventoryLog batch)
   * - purchasePrice: OPTIONAL (now per InventoryLog batch)
   * - stock: OPTIONAL, defaults to 0 (managed via inventory-in operations)
   *
   * @param {Object} data - Product data
   * @param {string} data.reference - Product reference (manufacturer reference - unique identifier)
   * @param {string} data.brandId - Brand ObjectId
   * @param {string} data.subCategoryId - SubCategory ObjectId
   * @param {string} [data.supplierId] - Supplier ObjectId (DEPRECATED - now per batch)
   * @param {number} [data.purchasePrice] - Purchase price (DEPRECATED - now per batch)
   * @param {number} [data.stock] - Initial stock (defaults to 0)
   * @param {number} data.lowStockThreshold - Low stock threshold
   * @param {Object} data.specs - Product specifications
   * @returns {Promise<Object>} Created product with populated references
   * @throws {Error} If validation fails or references don't exist
   */
  static async createProduct(data) {
    // 🔒 REFERENCE-FIRST ENFORCEMENT: Validate ALL mandatory fields
    // NON-NEGOTIABLE: No product may exist without reference AND designation
    if (!data.reference || !data.brandId || !data.subCategoryId) {
      throw createError(
        "Champs requis manquants: reference, brandId, subCategoryId",
        "VALIDATION_ERROR"
      );
    }

    // 🔒 NON-NEGOTIABLE: designation is mandatory for all products
    if (!data.specs?.designation || data.specs.designation.trim().length < 3) {
      throw createError(
        "La désignation du produit est obligatoire (minimum 3 caractères). C'est le nom commercial officiel.",
        "VALIDATION_ERROR"
      );
    }

    // Check reference uniqueness (global constraint: unique + required)
    const existingProduct = await Product.findOne({
      reference: data.reference.trim(),
    });
    if (existingProduct) {
      throw createError(
        `Un produit avec la référence "${data.reference.trim()}" existe déjà. Chaque référence doit être unique dans tout le système.`,
        "DUPLICATE_REFERENCE",
        409
      );
    }

    // Validate references exist
    const validationPromises = [
      validateBrand(data.brandId),
      validateSubCategory(data.subCategoryId),
    ];

    // Only validate supplier if provided (FIFO: supplier is optional)
    if (data.supplierId) {
      validationPromises.push(validateSupplier(data.supplierId));
    }

    await Promise.all(validationPromises);

    // 🔒 PRICING LIFECYCLE: priceRange is NOT allowed during product creation
    // Products are created without pricing - use PricingService.setProductPrice() after creation
    // This enforces separation of Product lifecycle vs Pricing lifecycle
    if (data.priceRange) {
      throw createError(
        "Le prix ne peut pas être défini lors de la création. Utilisez l'interface de tarification après création.",
        "PRICING_LIFECYCLE_VIOLATION",
        400
      );
    }

    // Create product (FIFO: supplier and purchasePrice are optional)
    // 🔒 PRODUCT IDENTITY: Auto-generate name from brand + specs (same as displayName virtual)
    const brand = await Brand.findById(data.brandId);
    const generatedName = ProductService.generateProductName(
      brand?.name,
      data.specs
    );

    const productData = {
      reference: data.reference,
      name: generatedName, // Auto-generated from brand + specs for tables/invoices
      brand: data.brandId,
      subCategory: data.subCategoryId,
      stock: 0, // 🔒 STOCK GUARD: Always starts at 0, managed via InventoryService
      lowStockThreshold: data.lowStockThreshold || 3,
      specs: data.specs || {},
      warranty: data.warranty
        ? {
            enabled: data.warranty.enabled === true,
            durationMonths:
              data.warranty.enabled === true
                ? data.warranty.durationMonths
                : null,
          }
        : { enabled: false, durationMonths: null },
    };

    // 🔒 FROZEN FIELDS - Not set during creation:
    // - supplierId: Now per InventoryLog batch (FIFO)
    // - purchasePrice: Now per InventoryLog batch (FIFO)
    // - priceRange: Separate Pricing lifecycle
    // - stock: Managed via InventoryService only

    const product = new Product(productData);
    await product.save();

    // Populate and return
    const populated = await Product.findById(product._id).populate(
      productPopulateConfig
    );

    return populated;
  }

  /**
   * Update an existing product
   * @param {string} id - Product ID
   * @param {Object} data - Update data (all fields optional)
   * @returns {Promise<Object>} Updated product with populated references
   * @throws {Error} If product not found or validation fails
   */
  static async updateProduct(id, data) {
    const product = await validateProduct(id);

    // 🔒 REFERENCE-FIRST ENFORCEMENT: Prevent clearing designation
    // NON-NEGOTIABLE: designation cannot be removed or made empty
    if (data.specs?.designation !== undefined) {
      if (!data.specs.designation || data.specs.designation.trim().length < 3) {
        throw createError(
          "La désignation ne peut pas être supprimée ou vide (minimum 3 caractères)",
          "VALIDATION_ERROR"
        );
      }
    }

    // Validate references if provided
    if (data.brandId) {
      await validateBrand(data.brandId);
      product.brand = data.brandId;
    }

    if (data.subCategoryId) {
      await validateSubCategory(data.subCategoryId);
      product.subCategory = data.subCategoryId;
    }

    if (data.supplierId) {
      await validateSupplier(data.supplierId);
      product.supplier = data.supplierId;
    }

    // ✅ REFERENCE UPDATE: reference can be changed with uniqueness check
    if (data.reference !== undefined && data.reference !== product.reference) {
      const trimmedRef = data.reference.trim();
      if (!trimmedRef || trimmedRef.length < 1) {
        throw createError(
          "La référence ne peut pas être vide",
          "VALIDATION_ERROR"
        );
      }
      // Check uniqueness (exclude current product)
      const existingProduct = await Product.findOne({
        reference: trimmedRef,
        _id: { $ne: product._id },
      });
      if (existingProduct) {
        throw createError(
          `Un produit avec la référence "${trimmedRef}" existe déjà. Chaque référence doit être unique dans tout le système.`,
          "DUPLICATE_REFERENCE",
          409
        );
      }
      product.reference = trimmedRef;
    }
    // if (data.name !== undefined) product.name = data.name; // ❌ BLOCKED (deprecated)

    // 🔒 FIFO LOCKDOWN: purchasePrice is NO LONGER updatable via Product
    // Cost is now ONLY stored in InventoryLog batches (FIFO architecture)
    // if (data.purchasePrice !== undefined) product.purchasePrice = data.purchasePrice;

    // 🔒 STOCK GUARD: stock is NEVER updatable via updateProduct
    // Stock is a CACHED field - only adjustStock() and syncStockFromFIFO() can modify it
    // if (data.stock !== undefined) product.stock = data.stock; // ❌ BLOCKED
    if (data.lowStockThreshold !== undefined)
      product.lowStockThreshold = data.lowStockThreshold;
    if (data.specs !== undefined) {
      product.specs = { ...product.specs, ...data.specs };
    }

    // 🔒 PRODUCT IDENTITY: Regenerate name when brand or specs change
    if (data.brandId || data.specs) {
      const brandId = data.brandId || product.brand;
      const brand = await Brand.findById(brandId);
      product.name = ProductService.generateProductName(
        brand?.name,
        product.specs
      );
    }
    // Update warranty if provided
    if (data.warranty !== undefined) {
      if (data.warranty.enabled === true) {
        product.warranty = {
          enabled: true,
          durationMonths: data.warranty.durationMonths || null,
        };
      } else {
        // If disabled, set to default
        product.warranty = {
          enabled: false,
          durationMonths: null,
        };
      }
    }

    // 🔒 PRICING LIFECYCLE: priceRange is NO LONGER updatable via updateProduct
    // Use PricingService.setProductPrice() instead
    // This enforces separation of Product lifecycle vs Pricing lifecycle
    if (data.priceRange !== undefined) {
      throw createError(
        "La modification du prix doit se faire via l'interface de tarification",
        "PRICING_LIFECYCLE_VIOLATION",
        400
      );
    }

    await product.save();

    // Populate and return
    const populated = await Product.findById(product._id).populate(
      productPopulateConfig
    );

    return populated;
  }

  /**
   * Adjust stock atomically
   *
   * 🔒 SSOT: This is the ONLY method that should modify Product.stock
   * Product.stock is a CACHE of Σ(InventoryLog.remainingQty)
   *
   * Used by:
   * - InventoryService.addInventoryEntry() → +quantity
   * - SaleService (via FIFO consumption) → -quantity
   *
   * @param {string} id - Product ID
   * @param {number} quantity - Quantity to add (positive) or subtract (negative)
   * @param {Object} session - Optional MongoDB session for transactions
   * @returns {Promise<Object>} Updated product
   * @throws {Error} If product not found or stock would become negative
   */
  static async adjustStock(id, quantity, session = null) {
    if (typeof quantity !== "number") {
      throw createError("La quantité doit être un nombre", "INVALID_QUANTITY");
    }

    const query = Product.findById(id);
    if (session) {
      query.session(session);
    }
    const product = await query;

    if (!product) {
      throw createError("Le produit est introuvable", "PRODUCT_NOT_FOUND", 404);
    }

    // Atomic stock update
    const newStock = product.stock + quantity;
    if (newStock < 0) {
      throw createError("Stock insuffisant", "INSUFFICIENT_STOCK");
    }

    product.stock = newStock;
    if (session) {
      await product.save({ session });
    } else {
      await product.save();
    }

    return product;
  }

  /**
   * Sync Product.stock from FIFO batches (InventoryLog)
   *
   * 🔒 SSOT: Recalculates stock from the true source (InventoryLog.remainingQty)
   * Use this to fix any stock discrepancies detected by reconcileStock()
   *
   * @param {string} productId - Product ID to sync
   * @returns {Promise<Object>} Updated product with synced stock
   */
  static async syncStockFromFIFO(productId) {
    const InventoryLog = (await import("../models/InventoryLog.js")).default;

    // Calculate true stock from FIFO batches
    const result = await InventoryLog.aggregate([
      {
        $match: {
          product: new (await import("mongoose")).default.Types.ObjectId(
            productId
          ),
          remainingQty: { $gt: 0 },
        },
      },
      {
        $group: {
          _id: null,
          totalStock: { $sum: "$remainingQty" },
        },
      },
    ]);

    const fifoStock = result[0]?.totalStock || 0;

    // Update Product.stock to match FIFO
    const product = await Product.findByIdAndUpdate(
      productId,
      { stock: fifoStock },
      { new: true }
    );

    if (!product) {
      throw createError("Le produit est introuvable", "PRODUCT_NOT_FOUND", 404);
    }

    return {
      product,
      fifoStock,
      synced: true,
    };
  }

  /**
   * Get products with filters, sorting, and pagination
   * @param {Object} filters - Filter options
   * @param {string} filters.brandId - Filter by brand
   * @param {string} filters.subCategoryId - Filter by subcategory
   * @param {string} filters.stockLevel - Filter by stock level ('lowStock', 'inStock', 'outOfStock')
   * @param {number} filters.minPrice - Minimum purchase price
   * @param {number} filters.maxPrice - Maximum purchase price
   * @param {string} filters.sortBy - Sort field (default: 'createdAt')
   * @param {string} filters.sortOrder - Sort order ('asc' or 'desc', default: 'desc')
   * @param {number} filters.page - Page number (default: 1)
   * @param {number} filters.limit - Items per page (default: 20)
   * @returns {Promise<Object>} Products array and pagination metadata
   */
  static async getProducts(filters = {}) {
    const {
      name,
      brandId,
      categoryId,
      subCategoryId,
      stockLevel,
      minPrice,
      maxPrice,
      sortBy = "createdAt",
      sortOrder = "desc",
      page = 1,
      limit = 20,
    } = filters;

    // Build query
    const query = {};

    if (name) {
      query.name = { $regex: name, $options: "i" };
    }

    if (brandId) {
      query.brand = brandId;
    }

    // Handle category filtering
    // TEMPORARY ARCHITECTURAL DECISION (Phase 7):
    // The Product model does not have a direct categoryId field (only subCategoryId).
    // To filter by category, we fetch all subcategories for that category and use $in operator.
    // This is a practical solution for Phase 7, but may have performance implications with
    // large numbers of subcategories. Future optimization: consider denormalizing categoryId
    // directly in Product model if this becomes a performance bottleneck.
    // See: docs/design/ARCHITECTURAL_DECISIONS.md for details.
    if (categoryId) {
      const subCategories = await SubCategory.find({ category: categoryId })
        .select("_id")
        .lean();
      const subCategoryIds = subCategories.map((sc) => sc._id);

      if (subCategoryIds.length > 0) {
        // Filter by subcategories using $in operator
        query.subCategory = { $in: subCategoryIds };
      } else {
        // If category has no subcategories, return no products
        query.subCategory = { $in: [] };
      }
    } else if (subCategoryId) {
      // If only subCategoryId is provided (no categoryId), use it directly
      query.subCategory = subCategoryId;
    }

    // Handle alertLevel filtering (for Alerts page)
    // SIMPLIFIED MODEL: Only lowStock and outOfStock alerts
    const alertLevel = filters.alertLevel;

    if (alertLevel) {
      // alertLevel takes precedence over stockLevel
      if (alertLevel === "outOfStock") {
        // Stock is exactly 0
        query.stock = 0;
      } else if (alertLevel === "low" || alertLevel === "lowStock") {
        // Low stock: 0 < stock <= lowStockThreshold (defined by manager)
        query.$expr = {
          $and: [
            { $gt: ["$stock", 0] },
            { $lte: ["$stock", "$lowStockThreshold"] },
          ],
        };
      }
    } else if (stockLevel === "lowStock") {
      // Products where stock <= lowStockThreshold (when no alertLevel specified)
      query.$expr = {
        $lte: ["$stock", "$lowStockThreshold"],
      };
    } else if (stockLevel === "outOfStock") {
      query.stock = 0;
    } else if (stockLevel === "inStock") {
      query.stock = { $gt: 0 };
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      query.purchasePrice = {};
      if (minPrice !== undefined) {
        query.purchasePrice.$gte = minPrice;
      }
      if (maxPrice !== undefined) {
        query.purchasePrice.$lte = maxPrice;
      }
    }

    // Build sort
    const sort = {};
    sort[sortBy] = sortOrder === "asc" ? 1 : -1;

    // Calculate pagination
    const skip = calculateSkip(page, limit);

    // Execute query
    const [products, total] = await Promise.all([
      Product.find(query)
        .populate(productPopulateConfig)
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      Product.countDocuments(query),
    ]);

    // Add stockStatus to each product (business logic in backend)
    const productsWithStatus = products.map((product) => ({
      ...product,
      stockStatus: calculateStockStatus(product),
    }));

    return {
      items: productsWithStatus,
      pagination: formatPagination(page, limit, total),
    };
  }

  /**
   * Get product by ID
   * @param {string} id - Product ID
   * @returns {Promise<Object>} Product with populated references
   * @throws {Error} If product not found
   */
  static async getProductById(id) {
    const product = await Product.findById(id)
      .populate(productPopulateConfig)
      .lean();

    if (!product) {
      throw createError("Le produit est introuvable", "PRODUCT_NOT_FOUND", 404);
    }

    // Add stockStatus (business logic in backend)
    return {
      ...product,
      stockStatus: calculateStockStatus(product),
    };
  }

  /**
   * Search products using the new UnifiedSearchService (Phase 2)
   * This method delegates entirely to UnifiedSearchService
   * @param {string} query - Search query
   * @param {Object} options - Search options
   * @param {number} options.page - Page number (default: 1)
   * @param {number} options.limit - Items per page (default: 20)
   * @param {string} options.sortBy - Sort field (default: 'createdAt')
   * @param {string} options.sortOrder - Sort order ('asc' or 'desc', default: 'desc')
   * @returns {Promise<Object>} Search results with data, pagination, and search metadata
   */
  static async searchProductsV2(query, options = {}) {
    if (!query || typeof query !== "string" || query.trim().length === 0) {
      // Return empty result with proper structure for empty queries
      return {
        data: [],
        pagination: formatPagination(1, 20, 0),
        search: {
          original_term: query,
          normalized_term: "",
          mode: UnifiedSearchService.MODES.PRODUCT,
          matching_brand: null,
          total_results: 0,
          processed_at: new Date().toISOString(),
          query_executed_at: new Date().toISOString(),
        },
      };
    }

    // Delegate entirely to UnifiedSearchService
    return await UnifiedSearchService.executeSearch(query, options);
  }

  /**
   * Search products with text search (LEGACY - DEPRECATED)
   * Searches in name and brand name
   * @param {string} query - Search query
   * @param {Object} filters - Additional filters
   * @returns {Promise<Object>} Products array and pagination metadata
   * @deprecated Use searchProductsV2() instead
   */
  static async searchProducts(query, filters = {}) {
    if (!query || typeof query !== "string" || query.trim().length === 0) {
      return this.getProducts(filters);
    }

    const {
      brandId,
      subCategoryId,
      minPrice,
      maxPrice,
      sortBy = "name",
      sortOrder = "asc",
      page = 1,
      limit = 20,
    } = filters;

    // Normalize input for brand detection
    const normalizedQuery = query.trim().toLowerCase().replace(/\s+/g, " ");

    // STEP 1: Check for EXACT brand match first
    const Brand = mongoose.model("Brand");
    const exactBrand = await Brand.findOne({
      name: {
        $regex: `^${normalizedQuery}$`,
        $options: "i",
      },
    }).lean();

    let finalQuery;
    let isBrandMode = false;

    if (exactBrand) {
      // BRAND MODE: Exact brand match found - return ONLY this brand's products
      isBrandMode = true;
      finalQuery = { brand: exactBrand._id };

      console.warn(
        `BRAND MODE: Found exact brand "${exactBrand.name}" - searching only this brand`
      );
    } else {
      // PRODUCT MODE: No exact brand match - flexible product name search
      isBrandMode = false;

      const searchTerms = normalizedQuery
        .split(/\s+/)
        .filter((term) => term.length > 0);

      if (searchTerms.length === 0) {
        return this.getProducts(filters);
      }

      // Build flexible product name search conditions
      const searchConditions = [];

      // Exact name match (highest priority)
      searchConditions.push({
        name: { $regex: `^${normalizedQuery}$`, $options: "i" },
      });

      // Starts with query
      searchConditions.push({
        name: { $regex: `^${normalizedQuery}`, $options: "i" },
      });

      // Contains query
      searchConditions.push({
        name: { $regex: normalizedQuery, $options: "i" },
      });

      // Multi-word search - all terms must appear in name
      if (searchTerms.length > 1) {
        const termConditions = searchTerms.map((term) => ({
          name: { $regex: term, $options: "i" },
        }));
        searchConditions.push({ $and: termConditions });
      }

      // Single word partial matching
      searchTerms.forEach((term) => {
        searchConditions.push({
          name: { $regex: term, $options: "i" },
        });
      });

      finalQuery = { $or: searchConditions };

      console.warn(
        `PRODUCT MODE: Flexible search for "${normalizedQuery}" with ${searchTerms.length} terms`
      );
    }

    // Apply additional filters to both modes
    if (brandId) {
      if (isBrandMode) {
        // In brand mode, brandId must match the detected brand
        if (brandId !== exactBrand._id.toString()) {
          // Conflicting brand filter - return empty
          return {
            items: [],
            pagination: formatPagination(page, limit, 0),
          };
        }
      } else {
        finalQuery.brand = brandId;
      }
    }

    if (subCategoryId) {
      finalQuery.subCategory = subCategoryId;
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      finalQuery.purchasePrice = {};
      if (minPrice !== undefined) finalQuery.purchasePrice.$gte = minPrice;
      if (maxPrice !== undefined) finalQuery.purchasePrice.$lte = maxPrice;
    }

    // Build sort
    let sort = {};
    if (isBrandMode) {
      // Brand mode: Sort by name for consistency
      sort[sortBy] = sortOrder === "asc" ? 1 : -1;
    } else {
      // Product mode: Simple relevance-based sort
      if (sortBy === "relevance") {
        sort = { name: 1 }; // Will be refined in JavaScript
      } else {
        sort[sortBy] = sortOrder === "asc" ? 1 : -1;
      }
    }

    // Calculate pagination
    const skip = calculateSkip(page, limit);

    // Execute query
    const [products] = await Promise.all([
      Product.find(finalQuery)
        .populate(productPopulateConfig)
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      Product.countDocuments(finalQuery),
    ]);

    let finalProducts;

    if (isBrandMode) {
      // BRAND MODE: No additional scoring needed - all results are from exact brand
      finalProducts = products;
    } else {
      // PRODUCT MODE: Apply simple relevance scoring
      const scoredProducts = products.map((product) => {
        const productName = product.name?.toLowerCase() || "";
        let score = 0;

        // Exact name match
        if (productName === normalizedQuery) score += 100;
        // Starts with
        else if (productName.startsWith(normalizedQuery)) score += 80;
        // Contains
        else if (productName.includes(normalizedQuery)) score += 60;
        // Partial word matches
        else {
          const searchTerms = normalizedQuery.split(/\s+/);
          searchTerms.forEach((term) => {
            if (productName.includes(term)) score += 30;
          });
        }

        return {
          ...product,
          _relevanceScore: score,
        };
      });

      // Sort by relevance score, then by name
      scoredProducts.sort((a, b) => {
        if (b._relevanceScore !== a._relevanceScore) {
          return b._relevanceScore - a._relevanceScore;
        }
        return a.name.localeCompare(b.name);
      });

      finalProducts = scoredProducts;
    }

    // Add stockStatus to each product
    const productsWithStatus = finalProducts.map((product) => ({
      ...product,
      stockStatus: calculateStockStatus(product),
    }));

    return {
      items: productsWithStatus,
      pagination: formatPagination(page, limit, products.length),
    };
  }

  /**
   * Get low stock products
   * Products where stock <= lowStockThreshold
   * @returns {Promise<Array>} Array of low stock products with stockStatus
   */
  static async getLowStockProducts() {
    const products = await Product.find({
      $expr: {
        $lte: ["$stock", "$lowStockThreshold"],
      },
    })
      .populate(productPopulateConfig)
      .sort({ stock: 1, name: 1 })
      .lean();

    // Add stockStatus to each product (business logic in backend)
    return products.map((product) => ({
      ...product,
      stockStatus: calculateStockStatus(product),
    }));
  }

  /**
   * Delete a product
   *
   * ⚠️ DANGEROUS OPERATION - PHASE 5 GOVERNANCE:
   * =============================================
   * Deleting a product with sales history breaks:
   * - Historical records (product snapshots in STI)
   * - Audit trail (what was sold)
   * - Financial reports (product sales)
   * - Referential integrity (STI references)
   *
   * ⚠️ DO NOT DELETE:
   * - Products with sales history (blocked by validation)
   * - Products referenced in STI
   * - Products with invoices
   *
   * If product must be removed:
   * - Mark as discontinued instead
   * - Keep product record for audit trail
   * - Only delete if product has NO sales history
   *
   * Checks for sales history before deletion
   * @param {string} id - Product ID
   * @returns {Promise<Object>} Success message
   * @throws {Error} If product not found or has sales history
   */
  static async deleteProduct(id) {
    // Safety guard: Prevent deletion in production
    preventDestructiveOperationInProduction(
      "deleteProduct",
      "Deleting products can break historical records and audit trails"
    );

    const product = await validateProduct(id);

    // Check for sales history (hook will also check, but we check here for better error message)
    // Snapshot-Only: Use productSnapshot.productId for consistency
    const saleCount = await Sale.countDocuments({
      "productSnapshot.productId": id,
    });
    if (saleCount > 0) {
      throw createError(
        "Ce produit ne peut pas être supprimé car il a un historique de ventes",
        "PRODUCT_IN_USE",
        409
      );
    }

    // Delete product (hook will also validate)
    await product.deleteOne();

    return { message: "Product deleted successfully" };
  }

  /**
   * Generate product name from brand and specs
   * Uses the same logic as displayName virtual field
   * @param {string} brandName - Brand name
   * @param {Object} specs - Product specifications
   * @returns {string} Generated product name
   */
  static generateProductName(brandName, specs) {
    const parts = [];

    // 1. Brand name
    if (brandName) {
      parts.push(brandName);
    }

    // 2. Model (if exists)
    if (specs?.model) {
      parts.push(specs.model);
    }

    // 3. Capacity or Size (if exists)
    if (specs?.capacity) {
      parts.push(specs.capacity);
    } else if (specs?.size) {
      parts.push(specs.size);
    }

    // 4. Color (if exists) - with separator
    if (specs?.color) {
      parts.push(`- ${specs.color}`);
    }

    return parts.length > 0 ? parts.join(" ") : "Produit sans nom";
  }

  /**
   * Get product statistics for manager dashboard
   * Returns counts by stock level and category
   *
   * @param {Object} filters - Optional filters (brandId, categoryId, subCategoryId)
   * @returns {Promise<Object>} Product statistics
   */
  static async getProductStats(filters = {}) {
    const { brandId, categoryId, subCategoryId } = filters;

    // Build base query
    const baseQuery = {};

    if (brandId && mongoose.Types.ObjectId.isValid(brandId)) {
      baseQuery.brand = new mongoose.Types.ObjectId(brandId);
    }

    if (subCategoryId && mongoose.Types.ObjectId.isValid(subCategoryId)) {
      baseQuery.subCategory = new mongoose.Types.ObjectId(subCategoryId);
    } else if (categoryId && mongoose.Types.ObjectId.isValid(categoryId)) {
      // Find subcategories for this category
      const subCats = await SubCategory.find({ category: categoryId })
        .select("_id")
        .lean();
      if (subCats.length > 0) {
        baseQuery.subCategory = { $in: subCats.map((sc) => sc._id) };
      }
    }

    // Get counts in parallel - SIMPLIFIED 3-LEVEL MODEL
    // lowStockThreshold is defined by manager per product
    const [total, inStock, lowStock, outOfStock] = await Promise.all([
      Product.countDocuments(baseQuery),
      // In stock: stock > lowStockThreshold
      Product.countDocuments({
        ...baseQuery,
        $expr: { $gt: ["$stock", "$lowStockThreshold"] },
      }),
      // Low stock: 0 < stock <= lowStockThreshold (threshold defined by manager)
      Product.countDocuments({
        ...baseQuery,
        $expr: {
          $and: [
            { $gt: ["$stock", 0] },
            { $lte: ["$stock", "$lowStockThreshold"] },
          ],
        },
      }),
      // Out of stock: stock === 0
      Product.countDocuments({
        ...baseQuery,
        stock: 0,
      }),
    ]);

    // Get brand distribution (top 5)
    const brandStats = await Product.aggregate([
      { $match: baseQuery },
      { $group: { _id: "$brand", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 5 },
      {
        $lookup: {
          from: "brands",
          localField: "_id",
          foreignField: "_id",
          as: "brandInfo",
        },
      },
      { $unwind: { path: "$brandInfo", preserveNullAndEmptyArrays: true } },
      {
        $project: {
          brandId: "$_id",
          brandName: { $ifNull: ["$brandInfo.name", "Unknown"] },
          count: 1,
        },
      },
    ]);

    return {
      total,
      inStock,
      lowStock,
      outOfStock,
      needsAttention: lowStock + outOfStock,
      brandDistribution: brandStats,
    };
  }
}

export default ProductService;
