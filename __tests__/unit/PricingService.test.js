/**
 * Unit Tests - PricingService
 *
 * 🔒 PRICING LIFECYCLE - Tests for separate pricing management
 *
 * These tests ensure:
 * - priceRange can only be set via PricingService
 * - Products without pricing cannot be sold
 * - Pricing validation works correctly
 */

import PricingService from "@/lib/services/PricingService.js";
import ProductService from "@/lib/services/ProductService.js";
import Product from "@/lib/models/Product.js";
import {
  connectTestDB,
  disconnectTestDB,
  clearTestDB,
  createTestBrand,
  createTestCategory,
  createTestSubCategory,
  createTestProduct,
} from "../helpers/index.js";

// Connect to test database before all tests
beforeAll(async () => {
  await connectTestDB();
});

// Disconnect after all tests
afterAll(async () => {
  await disconnectTestDB();
});

// Clear database before each test
beforeEach(async () => {
  await clearTestDB();
});

describe("PricingService", () => {
  describe("setProductPrice", () => {
    it("should set price range for a product", async () => {
      // Arrange - Create product without priceRange
      const product = await createTestProduct({
        priceRange: undefined, // Explicitly no pricing
      });

      // Act
      const result = await PricingService.setProductPrice(
        product._id.toString(),
        { min: 600, max: 900 }
      );

      // Assert
      expect(result.product.priceRange.min).toBe(600);
      expect(result.product.priceRange.max).toBe(900);

      // Verify in database
      const updatedProduct = await Product.findById(product._id);
      expect(updatedProduct.priceRange.min).toBe(600);
      expect(updatedProduct.priceRange.max).toBe(900);
    });

    it("should update existing price range", async () => {
      // Arrange - Create product with priceRange
      const product = await createTestProduct({
        priceRange: { min: 500, max: 700 },
      });

      // Act
      const result = await PricingService.setProductPrice(
        product._id.toString(),
        { min: 600, max: 900 }
      );

      // Assert
      expect(result.product.priceRange.min).toBe(600);
      expect(result.product.priceRange.max).toBe(900);
    });

    it("should throw error if max < min", async () => {
      // Arrange
      const product = await createTestProduct();

      // Act & Assert
      await expect(
        PricingService.setProductPrice(product._id.toString(), {
          min: 1000,
          max: 500, // Invalid: max < min
        })
      ).rejects.toThrow(
        "Le prix maximum doit être supérieur ou égal au prix minimum"
      );
    });

    it("should throw error if prices are not positive", async () => {
      // Arrange
      const product = await createTestProduct();

      // Act & Assert
      await expect(
        PricingService.setProductPrice(product._id.toString(), {
          min: -100,
          max: 500,
        })
      ).rejects.toThrow("Les prix doivent être des nombres positifs");
    });

    it("should throw error if product does not exist", async () => {
      // Arrange
      const fakeId = "507f1f77bcf86cd799439011";

      // Act & Assert
      await expect(
        PricingService.setProductPrice(fakeId, { min: 500, max: 700 })
      ).rejects.toThrow();
    });
  });

  describe("removeProductPrice", () => {
    it("should remove price range from product", async () => {
      // Arrange
      const product = await createTestProduct({
        priceRange: { min: 500, max: 700 },
      });

      // Act
      const result = await PricingService.removeProductPrice(
        product._id.toString()
      );

      // Assert
      expect(result.product.priceRange).toBeNull();

      // Verify in database
      const updatedProduct = await Product.findById(product._id);
      expect(updatedProduct.priceRange).toBeUndefined();
    });
  });

  describe("getProductPricing", () => {
    it("should return pricing info for product with pricing", async () => {
      // Arrange
      const product = await createTestProduct({
        priceRange: { min: 600, max: 800 },
      });

      // Act
      const pricing = await PricingService.getProductPricing(
        product._id.toString()
      );

      // Assert
      expect(pricing.hasPricing).toBe(true);
      expect(pricing.canBeSold).toBe(true);
      expect(pricing.priceRange.min).toBe(600);
      expect(pricing.priceRange.max).toBe(800);
      expect(pricing.suggestedPrice).toBe(700); // (600 + 800) / 2
    });

    it("should return no pricing info for product without pricing", async () => {
      // Arrange
      const product = await createTestProduct({
        priceRange: undefined,
      });

      // Act
      const pricing = await PricingService.getProductPricing(
        product._id.toString()
      );

      // Assert
      expect(pricing.hasPricing).toBe(false);
      expect(pricing.canBeSold).toBe(false);
      expect(pricing.priceRange).toBeNull();
      expect(pricing.suggestedPrice).toBeNull();
    });
  });

  describe("canProductBeSold", () => {
    it("should return true for product with valid pricing", async () => {
      // Arrange
      const product = await createTestProduct({
        priceRange: { min: 600, max: 800 },
      });

      // Act
      const canBeSold = await PricingService.canProductBeSold(
        product._id.toString()
      );

      // Assert
      expect(canBeSold).toBe(true);
    });

    it("should return false for product without pricing", async () => {
      // Arrange
      const product = await createTestProduct({
        priceRange: undefined,
      });

      // Act
      const canBeSold = await PricingService.canProductBeSold(
        product._id.toString()
      );

      // Assert
      expect(canBeSold).toBe(false);
    });
  });

  describe("getNonPricedProducts", () => {
    it("should return products without pricing", async () => {
      // Arrange
      await createTestProduct({
        name: "With Pricing",
        priceRange: { min: 500, max: 700 },
      });
      await createTestProduct({ name: "No Pricing 1", priceRange: undefined });
      await createTestProduct({ name: "No Pricing 2", priceRange: undefined });

      // Act
      const result = await PricingService.getNonPricedProducts();

      // Assert
      expect(result.products).toHaveLength(2);
      expect(result.pagination.total).toBe(2);
    });
  });
});

describe("ProductService - Pricing Lifecycle Enforcement", () => {
  describe("createProduct", () => {
    it("should reject priceRange during product creation", async () => {
      // Arrange
      const brand = await createTestBrand();
      const category = await createTestCategory();
      const subCategory = await createTestSubCategory(category._id);

      const productData = {
        name: "Test Product",
        brandId: brand._id.toString(),
        subCategoryId: subCategory._id.toString(),
        priceRange: { min: 600, max: 800 }, // ❌ Not allowed
      };

      // Act & Assert
      await expect(ProductService.createProduct(productData)).rejects.toThrow(
        "PRICING_LIFECYCLE_VIOLATION"
      );
    });

    it("should create product without priceRange (stock = 0)", async () => {
      // Arrange
      const brand = await createTestBrand();
      const category = await createTestCategory();
      const subCategory = await createTestSubCategory(category._id);

      const productData = {
        name: "Test Product",
        brandId: brand._id.toString(),
        subCategoryId: subCategory._id.toString(),
      };

      // Act
      const product = await ProductService.createProduct(productData);

      // Assert
      expect(product).toBeDefined();
      expect(product.priceRange).toBeUndefined();
      expect(product.stock).toBe(0); // Always starts at 0
    });
  });

  describe("updateProduct", () => {
    it("should reject priceRange modification via updateProduct", async () => {
      // Arrange
      const product = await createTestProduct();

      // Act & Assert
      await expect(
        ProductService.updateProduct(product._id.toString(), {
          priceRange: { min: 700, max: 900 }, // ❌ Not allowed
        })
      ).rejects.toThrow("PRICING_LIFECYCLE_VIOLATION");
    });
  });
});
