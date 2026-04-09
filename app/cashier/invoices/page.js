/**
 * Cashier Invoices Page
 *
 * Server Component for displaying cashier's invoices with filters and pagination.
 * Fetches invoice data server-side based on URL query parameters.
 */

import fetchWithCookies from "@/lib/utils/fetchWithCookies.js";
import CashierInvoicesPageClient from "./CashierInvoicesPageClient.js";

/**
 * Build API query string from searchParams for cashier invoices
 */
function buildCashierInvoicesQuery(searchParams) {
  const params = new URLSearchParams();

  // Pagination
  const page = searchParams?.page || "1";
  const limit = searchParams?.limit || "20";
  params.set("page", page);
  params.set("limit", limit);

  // Sorting
  const sortBy = searchParams?.sortBy || "createdAt";
  const sortOrder = searchParams?.sortOrder || "desc";
  params.set("sortBy", sortBy);
  params.set("sortOrder", sortOrder);

  // Filters
  if (searchParams?.q) {
    params.set("q", searchParams.q);
  }
  if (searchParams?.searchType) {
    params.set("searchType", searchParams.searchType);
  }
  if (searchParams?.status) {
    params.set("status", searchParams.status);
  }

  return params.toString();
}

/**
 * Cashier Invoices Page
 */
export default async function CashierInvoicesPage({ searchParams = {} }) {
  // Build query string
  const invoicesQuery = buildCashierInvoicesQuery(searchParams);

  // Fetch invoices
  const invoicesResult = await fetchWithCookies(
    `/api/invoices/my-invoices?${invoicesQuery}`,
    {
      enableDebugLogging: process.env.NODE_ENV === "development",
    }
  );

  // Extract data
  // API returns: { status: "success", data: { invoices: [...], pagination: {...}, stats: {...} } }
  const invoicesData = invoicesResult?.data || {};
  const invoices = Array.isArray(invoicesData?.invoices)
    ? invoicesData.invoices
    : [];
  const stats = invoicesData?.stats || {
    total: 0,
    active: 0,
    cancelled: 0,
  };

  // Current filters and sorting
  const currentFilters = {
    q: searchParams?.q || "",
    searchType: searchParams?.searchType || "all",
    status: searchParams?.status || "all",
  };

  return (
    <CashierInvoicesPageClient
      invoices={invoices}
      currentFilters={currentFilters}
      stats={stats}
    />
  );
}
