/**
 * Dashboard POS - Mes Garanties
 *
 * Wrapper page that reuses CashierGuaranteesClient.
 * Maintains SSOT - Single Source of Truth principle.
 */

// Force dynamic rendering since we use cookies for authentication
export const dynamic = "force-dynamic";

import CashierGuaranteesClient from "@/app/cashier/guarantees/CashierGuaranteesClient";
import { Pagination } from "@/components/ui";
import fetchWithCookies from "@/lib/utils/fetchWithCookies.js";
import buildApiQuery from "@/lib/utils/buildApiQuery.js";

/**
 * Build API query string from searchParams for guarantees
 */
function buildGuaranteesQuery(searchParams) {
  return buildApiQuery(searchParams, {
    defaultSortBy: "createdAt",
    defaultSortOrder: "desc",
    defaultLimit: 15,
    filterFields: [
      "q",
      "searchType",
      "guaranteeNumber",
      "status",
      "startDate",
      "endDate",
    ],
  });
}

export const metadata = {
  title: "Mes garanties | Dashboard",
  description: "Garanties du point de vente",
};

export default async function DashboardGuaranteesPage({ searchParams = {} }) {
  const guaranteesQuery = buildGuaranteesQuery(searchParams || {});

  const guaranteesData = await fetchWithCookies(
    `/api/guarantees/my-guarantees?${guaranteesQuery}`
  );

  if (!guaranteesData) {
    console.error("[DashboardGuaranteesPage] Failed to fetch guarantees");
  }

  const guarantees = Array.isArray(guaranteesData?.data)
    ? guaranteesData.data
    : [];

  const pagination = guaranteesData?.meta?.pagination || {
    page: 1,
    limit: 15,
    total: 0,
    totalPages: 1,
  };

  const stats = guaranteesData?.meta?.stats || {
    total: 0,
    active: 0,
    expiring: 0,
    expired: 0,
  };

  const currentPage = parseInt(searchParams?.page || "1", 10);

  const currentFilters = {
    q: searchParams?.q || "",
    searchType: searchParams?.searchType || "all",
    status: searchParams?.status || "all",
  };

  return (
    <div style={{ padding: "1.5rem" }}>
      <CashierGuaranteesClient
        guarantees={guarantees}
        currentFilters={currentFilters}
        stats={stats}
      />

      {pagination.totalPages > 1 && (
        <Pagination
          currentPage={currentPage}
          totalPages={pagination.totalPages}
          baseUrl="/dashboard/pos/guarantees"
          searchParams={searchParams}
        />
      )}
    </div>
  );
}
