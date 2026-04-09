/**
 * Create Supplier Purchase Page
 *
 * Server Component that fetches required data and renders SupplierPurchaseCreatePage.
 */

// Force dynamic rendering since we use cookies for authentication
export const dynamic = "force-dynamic";

import { headers, cookies } from "next/headers";
import SupplierPurchaseCreatePage from "@/components/domain/supplierPurchase/SupplierPurchaseCreatePage.js";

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
      baseUrl = "http://localhost:3000";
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
 * Create Supplier Purchase Page Component
 */
export default async function CreateSupplierPurchasePage() {
  // Fetch suppliers data
  const suppliersData = await fetchWithCookies(
    "/api/suppliers?page=1&limit=1000&sortBy=name&sortOrder=asc"
  );

  // Extract data from API responses
  const suppliers = Array.isArray(suppliersData?.data)
    ? suppliersData.data
    : [];

  return <SupplierPurchaseCreatePage suppliers={suppliers} />;
}
