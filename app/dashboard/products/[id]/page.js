/**
 * Product Detail Page
 *
 * Unified product management page with tabs:
 * - Identité: Product info (view/edit)
 * - Prix de Vente: Inline pricing management
 * - Stock & FIFO: Stock management
 * - Historique: Sales history
 *
 * This replaces the fragmented workflow of separate pages.
 */

// Force dynamic rendering since we use cookies for authentication
export const dynamic = "force-dynamic";

import fetchWithCookies from "@/lib/utils/fetchWithCookies.js";
import { ProductDetailClient } from "@/components/domain/product/ProductDetailPage";

/**
 * Product Detail Page Component
 */
export default async function ProductDetailPage({ params, searchParams }) {
  const productId = params.id;
  const activeTab = searchParams?.tab || "identity";

  // Fetch all required data in parallel
  const [
    productData,
    brandsData,
    categoriesData,
    subCategoriesData,
    suppliersData,
    inventoryLogsData,
    salesData,
  ] = await Promise.all([
    fetchWithCookies(`/api/products/${productId}`),
    fetchWithCookies("/api/brands"),
    fetchWithCookies("/api/categories"),
    fetchWithCookies("/api/subcategories"),
    fetchWithCookies("/api/suppliers"),
    fetchWithCookies(
      `/api/inventory-in?productId=${productId}&limit=10&sortBy=createdAt&sortOrder=desc`
    ).catch(() => ({ data: [] })),
    fetchWithCookies(
      `/api/sales?productId=${productId}&limit=10&sortBy=createdAt&sortOrder=desc`
    ).catch(() => ({ data: [] })),
  ]);

  // Handle product not found
  if (!productData?.data) {
    return (
      <div style={{ padding: "2rem", textAlign: "center" }}>
        <h1>Produit non trouvé</h1>
        <p>Le produit demandé n'existe pas ou a été supprimé.</p>
      </div>
    );
  }

  // Extract data
  const product = productData.data;
  const brands = Array.isArray(brandsData?.data) ? brandsData.data : [];
  const categories = Array.isArray(categoriesData?.data)
    ? categoriesData.data
    : [];
  const subCategories = Array.isArray(subCategoriesData?.data)
    ? subCategoriesData.data
    : [];
  const suppliers = Array.isArray(suppliersData?.data)
    ? suppliersData.data
    : [];
  const inventoryLogs = Array.isArray(inventoryLogsData?.data)
    ? inventoryLogsData.data
    : [];
  const sales = Array.isArray(salesData?.data) ? salesData.data : [];

  return (
    <ProductDetailClient
      product={product}
      brands={brands}
      categories={categories}
      subCategories={subCategories}
      suppliers={suppliers}
      inventoryLogs={inventoryLogs}
      sales={sales}
      activeTab={activeTab}
    />
  );
}
