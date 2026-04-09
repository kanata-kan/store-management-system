/**
 * Cashier Guarantees Page
 *
 * Server Component for cashier to view their issued guarantees.
 * Uses /api/guarantees/my-guarantees endpoint which filters by current cashier.
 */

import CashierGuaranteesClient from "./CashierGuaranteesClient";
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

export default async function CashierGuaranteesPage({ searchParams = {} }) {
  const guaranteesQuery = buildGuaranteesQuery(searchParams || {});

  // Fetch cashier's guarantees using my-guarantees endpoint
  const guaranteesData = await fetchWithCookies(
    `/api/guarantees/my-guarantees?${guaranteesQuery}`
  );

  if (!guaranteesData) {
    console.error("[CashierGuaranteesPage] Failed to fetch guarantees");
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
    cancelled: 0,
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
          baseUrl="/cashier/guarantees"
          searchParams={searchParams}
        />
      )}
    </div>
  );
}
