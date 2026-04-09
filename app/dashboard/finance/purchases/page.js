/**
 * Supplier Purchases Page
 *
 * Server Component that fetches initial data and renders Supplier Purchases page.
 */

export const dynamic = "force-dynamic";

import SupplierPurchasesPageClient from "./SupplierPurchasesPageClient.js";
import fetchWithCookies from "@/lib/utils/fetchWithCookies.js";
import buildApiQuery from "@/lib/utils/buildApiQuery.js";

function buildPurchasesQuery(searchParams) {
  return buildApiQuery(searchParams, {
    defaultSortBy: "purchaseDate",
    defaultSortOrder: "desc",
    defaultLimit: 20,
    filterFields: ["supplier", "startDate", "endDate", "minAmount", "maxAmount", "search", "status"],
  });
}

export default async function SupplierPurchasesPage({ searchParams = {} }) {
  // Fetch suppliers for dropdown - EXACT same method as /dashboard/suppliers
  // Use same API call with pagination to get all suppliers (limit: 1000)
  const suppliersApiUrl = "/api/suppliers?page=1&limit=1000&sortBy=name&sortOrder=asc";
  const suppliersData = await fetchWithCookies(suppliersApiUrl);

  let suppliers = [];
  if (suppliersData?.data) {
    if (Array.isArray(suppliersData.data)) {
      suppliers = suppliersData.data;
    } else if (
      typeof suppliersData.data === "object" &&
      suppliersData.data !== null
    ) {
      suppliers = [suppliersData.data];
    }
  }


  // Build query for purchases
  const purchasesQuery = buildPurchasesQuery(searchParams || {});
  const purchasesUrl = `/api/finance/purchases?${purchasesQuery}`;
  const summaryUrl = `/api/finance/purchases/summary?${purchasesQuery}`;

  // Fetch purchases and summary
  const [purchasesRes, summaryRes] = await Promise.all([
    fetchWithCookies(purchasesUrl),
    fetchWithCookies(summaryUrl),
  ]);

  const purchases = purchasesRes?.data || [];
  const summary = summaryRes?.data || null;
  const pagination = purchasesRes?.meta?.pagination || null;

  const currentFilters = {
    supplier: searchParams?.supplier || "",
    startDate: searchParams?.startDate || "",
    endDate: searchParams?.endDate || "",
    minAmount: searchParams?.minAmount || "",
    maxAmount: searchParams?.maxAmount || "",
    search: searchParams?.search || "",
  };

  return (
    <SupplierPurchasesPageClient
      initialPurchases={purchases}
      initialSummary={summary}
      initialPagination={pagination}
      suppliers={suppliers}
      currentFilters={currentFilters}
    />
  );
}

