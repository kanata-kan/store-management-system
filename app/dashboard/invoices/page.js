/**
 * Invoices Management Page
 *
 * Server Component that fetches invoices with filters, sorting, and pagination.
 * Manager only access.
 */

// Force dynamic rendering since we use cookies for authentication
export const dynamic = "force-dynamic";

import InvoicesPageClient from "./InvoicesPageClient";
import { Pagination } from "@/components/ui";
import fetchWithCookies from "@/lib/utils/fetchWithCookies.js";
import buildApiQuery from "@/lib/utils/buildApiQuery.js";

/**
 * Build API query string from searchParams for invoices
 */
function buildInvoicesQuery(searchParams) {
  return buildApiQuery(searchParams, {
    defaultSortBy: "createdAt",
    defaultSortOrder: "desc",
    defaultLimit: 20,
    filterFields: [
      "q",
      "invoiceNumber",
      "warrantyStatus",
      "hasWarranty",
      "startDate",
      "endDate",
      "expiringSoon",
      "status",
      "cashierId",
      // Phase 3: Customer and VAT filters
      "customerType",
      "hasVat",
      "companyName",
      "legalIdentifier",
    ],
  });
}

export default async function InvoicesPage({ searchParams = {} }) {
  const invoicesQuery = buildInvoicesQuery(searchParams || {});

  // Fetch invoices and cashiers (for filter dropdown)
  const [invoicesData, cashiersData] = await Promise.all([
    fetchWithCookies(`/api/invoices?${invoicesQuery}`),
    fetchWithCookies("/api/users?role=cashier"),
  ]);

  // Handle API errors - if invoicesData is null, it means API call failed
  // This could be due to authentication, validation, or server errors
  if (!invoicesData) {
    // In production, you might want to log this or show a user-friendly error
    console.error("[InvoicesPage] Failed to fetch invoices from API");
  }

  const invoices = Array.isArray(invoicesData?.data) ? invoicesData.data : [];

  const pagination = invoicesData?.meta?.pagination || {
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  };

  const stats = invoicesData?.meta?.stats || {
    total: 0,
    active: 0,
    cancelled: 0,
    returned: 0,
  };

  const cashiers = Array.isArray(cashiersData?.data) ? cashiersData.data : [];

  const currentSortBy = searchParams?.sortBy || "createdAt";
  const currentSortOrder = searchParams?.sortOrder || "desc";
  const currentPage = parseInt(searchParams?.page || "1", 10);

  const currentFilters = {
    q: searchParams?.q || "",
    invoiceNumber: searchParams?.invoiceNumber || "",
    warrantyStatus: searchParams?.warrantyStatus || "all",
    hasWarranty: searchParams?.hasWarranty || "",
    startDate: searchParams?.startDate || "",
    endDate: searchParams?.endDate || "",
    expiringSoon: searchParams?.expiringSoon || "",
    status: searchParams?.status || "all",
    cashierId: searchParams?.cashierId || "",
    // Phase 3: Customer and VAT filters
    customerType: searchParams?.customerType || "all",
    hasVat: searchParams?.hasVat || "all",
    companyName: searchParams?.companyName || "",
    legalIdentifier: searchParams?.legalIdentifier || "",
  };

  return (
    <div style={{ padding: "2rem" }}>
      <h1
        style={{ marginBottom: "2rem", fontSize: "1.5rem", fontWeight: "bold" }}
      >
        Factures
      </h1>

      <InvoicesPageClient
        invoices={invoices}
        cashiers={cashiers}
        stats={stats}
        currentSortBy={currentSortBy}
        currentSortOrder={currentSortOrder}
        currentFilters={currentFilters}
      />

      {pagination.totalPages > 1 && (
        <Pagination
          currentPage={currentPage}
          totalPages={pagination.totalPages}
          baseUrl="/dashboard/invoices"
          searchParams={searchParams}
        />
      )}
    </div>
  );
}
