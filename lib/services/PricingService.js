/**
 * PricingService
 *
 * 🔒 PRICING LIFECYCLE - Single Source of Truth for Product Pricing
 *
 * This service manages product pricing as a SEPARATE lifecycle from product creation.
 * Products are created without pricing, and pricing is configured separately.
 *
 * Why separate?
 * - Product = identity (brand, specs, reference)
 * - Pricing = business rules (can change over time)
 * - Different roles may manage each (inventory vs commercial)
 *
 * Rules:
 * - priceRange can ONLY be set/updated via this service
 * - ProductService.createProduct() cannot set priceRange
 * - ProductService.updateProduct() cannot modify priceRange
 */

import Product from "../models/Product.js";
import { createError } from "../utils/errorFactory.js";
import { validateProduct } from "../utils/validators.js";

class PricingService {
  /**
   * Set or update product price range
   *
   * @param {string} productId - Product ID
   * @param {Object} priceRange - Price range { min, max }
   * @param {number} priceRange.min - Minimum selling price
   * @param {number} priceRange.max - Maximum selling price
   * @param {string} [userId] - User making the change (for audit)
   * @returns {Promise<Object>} Updated product
   * @throws {Error} If validation fails
   */
  static async setProductPrice(productId, priceRange, _userId = null) {
    // Validate product exists
    const product = await validateProduct(productId);

    // Validate priceRange structure
    if (!priceRange || typeof priceRange !== "object") {
      throw createError(
        "La fourchette de prix est requise",
        "INVALID_PRICE_RANGE",
        400
      );
    }

    const { min, max } = priceRange;

    // Validate min and max are provided
    if (
      min === undefined ||
      min === null ||
      max === undefined ||
      max === null
    ) {
      throw createError(
        "Les prix minimum et maximum sont requis",
        "INVALID_PRICE_RANGE",
        400
      );
    }

    // Validate min and max are positive numbers
    if (
      typeof min !== "number" ||
      typeof max !== "number" ||
      min <= 0 ||
      max <= 0
    ) {
      throw createError(
        "Les prix doivent être des nombres positifs",
        "INVALID_PRICE_RANGE",
        400
      );
    }

    // Validate max >= min
    if (max < min) {
      throw createError(
        "Le prix maximum doit être supérieur ou égal au prix minimum",
        "INVALID_PRICE_RANGE",
        400
      );
    }

    // Update priceRange
    product.priceRange = {
      min: Math.round(min), // Ensure integer (MAD centimes)
      max: Math.round(max),
    };

    await product.save();

    // Return updated product
    return {
      product: {
        id: product._id,
        name: product.name,
        priceRange: product.priceRange,
      },
      message: "Prix mis à jour avec succès",
    };
  }

  /**
   * Remove product price range
   *
   * This makes the product "non-priced" - it cannot be sold until priced again.
   *
   * @param {string} productId - Product ID
   * @param {string} [userId] - User making the change (for audit)
   * @returns {Promise<Object>} Updated product
   */
  static async removeProductPrice(productId, _userId = null) {
    const product = await validateProduct(productId);

    // Remove priceRange
    product.priceRange = undefined;
    await product.save();

    return {
      product: {
        id: product._id,
        name: product.name,
        priceRange: null,
      },
      message: "Prix supprimé. Le produit ne peut plus être vendu.",
    };
  }

  /**
   * Get product pricing info
   *
   * @param {string} productId - Product ID
   * @returns {Promise<Object>} Pricing information
   */
  static async getProductPricing(productId) {
    const product = await validateProduct(productId);

    const hasPricing = !!(product.priceRange?.min && product.priceRange?.max);
    const suggested = hasPricing
      ? Math.round((product.priceRange.min + product.priceRange.max) / 2)
      : null;

    return {
      productId: product._id,
      productName: product.name,
      hasPricing,
      priceRange: hasPricing ? product.priceRange : null,
      suggestedPrice: suggested,
      canBeSold: hasPricing,
    };
  }

  /**
   * Check if a product can be sold (has valid pricing)
   *
   * @param {string} productId - Product ID
   * @returns {Promise<boolean>} True if product can be sold
   */
  static async canProductBeSold(productId) {
    const product = await Product.findById(productId)
      .select("priceRange")
      .lean();

    if (!product) {
      return false;
    }

    return !!(product.priceRange?.min && product.priceRange?.max);
  }

  /**
   * Get all products without pricing (non-priced inventory)
   *
   * Useful for dashboard alerts - "Products needing pricing"
   *
   * @param {Object} options - Query options
   * @param {number} options.page - Page number
   * @param {number} options.limit - Items per page
   * @returns {Promise<Object>} List of non-priced products
   */
  static async getNonPricedProducts(options = {}) {
    const { page = 1, limit = 20 } = options;
    const skip = (page - 1) * limit;

    const query = {
      $or: [
        { priceRange: { $exists: false } },
        { "priceRange.min": { $exists: false } },
        { "priceRange.max": { $exists: false } },
        { "priceRange.min": null },
        { "priceRange.max": null },
      ],
    };

    const [products, total] = await Promise.all([
      Product.find(query)
        .populate("brand", "name")
        .populate("subCategory", "name")
        .select("name brand subCategory stock createdAt")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Product.countDocuments(query),
    ]);

    return {
      products,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Bulk set pricing for multiple products
   *
   * @param {Array} items - Array of { productId, priceRange }
   * @param {string} [userId] - User making the change
   * @returns {Promise<Object>} Results
   */
  static async bulkSetPricing(items, userId = null) {
    const results = {
      success: [],
      failed: [],
    };

    for (const item of items) {
      try {
        await this.setProductPrice(item.productId, item.priceRange, userId);
        results.success.push(item.productId);
      } catch (error) {
        results.failed.push({
          productId: item.productId,
          error: error.message,
        });
      }
    }

    return results;
  }
}

export default PricingService;
