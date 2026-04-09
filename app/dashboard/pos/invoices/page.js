/**
 * Dashboard POS - Mes Factures
 *
 * Wrapper page that reuses CashierInvoicesPageClient.
 * Maintains SSOT - Single Source of Truth principle.
 */

// Force dynamic rendering since we use cookies for authentication
export const dynamic = "force-dynamic";

import fetchWithCookies from "@/lib/utils/fetchWithCookies.js";
import CashierInvoicesPageClient from "@/app/cashier/invoices/CashierInvoicesPageClient.js";

/**
 * Build API query string from searchParams for cashier invoices
 */
function buildCashierInvoicesQuery(searchParams) {
  const params = new URLSearchParams();

  const page = searchParams?.page || "1";
  const limit = searchParams?.limit || "20";
  params.set("page", page);
  params.set("limit", limit);

  const sortBy = searchParams?.sortBy || "createdAt";
  const sortOrder = searchParams?.sortOrder || "desc";
  params.set("sortBy", sortBy);
  params.set("sortOrder", sortOrder);

  if (searchParams?.q) {
    params.set("q", searchParams.q);
  }

  return params.toString();
}

export const metadata = {
  title: "Mes factures | Dashboard",
  description: "Factures du point de vente",
};

export default async function DashboardInvoicesPage({ searchParams = {} }) {
  const invoicesQuery = buildCashierInvoicesQuery(searchParams);

  const invoicesResult = await fetchWithCookies(
    `/api/invoices/my-invoices?${invoicesQuery}`,
    {
      enableDebugLogging: process.env.NODE_ENV === "development",
    }
  );

  const invoicesData = invoicesResult?.data || {};
  const invoices = Array.isArray(invoicesData?.invoices)
    ? invoicesData.invoices
    : [];
  const pagination = invoicesData?.pagination || {
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  };

  const currentSortBy = searchParams?.sortBy || "createdAt";
  const currentSortOrder = searchParams?.sortOrder || "desc";
  const currentFilters = {
    q: searchParams?.q || "",
  };

  return (
    <CashierInvoicesPageClient
      invoices={invoices}
      pagination={pagination}
      currentSortBy={currentSortBy}
      currentSortOrder={currentSortOrder}
      currentFilters={currentFilters}
    />
  );
}
