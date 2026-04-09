/**
 * Add Inventory Entry Page
 *
 * Server Component that fetches required data and renders the inventory form.
 * Follows the same pattern as other "new" pages (products, brands, etc.).
 */

// Force dynamic rendering since we use cookies for authentication
export const dynamic = "force-dynamic";

import { headers, cookies } from "next/headers";
import InventoryAddPage from "@/components/domain/inventory/InventoryAddPage";

/**
 * Helper function to fetch data from API with cookies
 */
async function fetchWithCookies(url) {
  const cookieStore = cookies();

  const SKIP_AUTH = process.env.SKIP_AUTH === "true";

  let cookieHeader = cookieStore
    .getAll()
    .map((c) => `${c.name}=${c.value}`)
    .join("; ");

  if (SKIP_AUTH && !cookieHeader.includes("session_token")) {
    cookieHeader = cookieHeader
      ? `${cookieHeader}; session_token=dev-token`
      : "session_token=dev-token";
  }

  let baseUrl = process.env.NEXT_PUBLIC_API_URL;

  if (!baseUrl) {
    const headersList = headers();
    const host = headersList.get("host");
    const protocol = headersList.get("x-forwarded-proto") || "http";

    if (host) {
      baseUrl = `${protocol}://${host}`;
    } else {
      baseUrl = "http://127.0.0.1:3000";
    }
  }

  const apiUrl = url.startsWith("http") ? url : `${baseUrl}${url}`;

  const response = await fetch(apiUrl, {
    headers: {
      Cookie: cookieHeader,
    },
    cache: "no-store",
  });

  if (!response.ok) {
    console.error(
      `API Error: ${response.status} ${response.statusText} for ${apiUrl}`
    );
    return null;
  }

  const result = await response.json();
  return result.status === "success" ? result : null;
}

/**
 * Add Inventory Entry Page Component
 */
export default async function AddInventoryPage({ searchParams = {} }) {
  // Fetch all products for dropdown
  const productsData = await fetchWithCookies(
    "/api/products?limit=10000&sortBy=name&sortOrder=asc"
  );

  // WHY: Fetch suppliers for FIFO batch-level supplier selection
  const suppliersData = await fetchWithCookies(
    "/api/suppliers?limit=10000&sortBy=name&sortOrder=asc"
  );

  // Extract products from API response
  const products = Array.isArray(productsData?.data) ? productsData.data : [];

  // Extract suppliers from API response
  const suppliers = Array.isArray(suppliersData?.data)
    ? suppliersData.data
    : [];

  // WHY: Now all products are valid - purchasePrice is no longer required on Product (FIFO architecture)
  // Products without legacy purchasePrice can still receive inventory with batch-specific cost
  const validProducts = products;

  // Debug: Log products and suppliers count
  if (process.env.NODE_ENV === "development") {
    console.log(
      `[Add Inventory Page] Fetched ${products.length} products, ${suppliers.length} suppliers`
    );
  }

  // Get initial productId from URL query parameter (optional)
  const initialProductId = searchParams?.productId || null;

  return (
    <InventoryAddPage
      products={validProducts}
      suppliers={suppliers}
      initialProductId={initialProductId}
    />
  );
}
