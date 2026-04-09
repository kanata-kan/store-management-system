/**
 * Guarantees Management Page
 *
 * Server Component that fetches guarantees with filters, sorting, and pagination.
 * Professional enterprise-grade UI for warranty management.
 */

// Force dynamic rendering since we use cookies for authentication
export const dynamic = "force-dynamic";

import GuaranteesPageClient from "./GuaranteesPageClient";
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
    defaultLimit: 20,
    filterFields: [
      "q",
      "searchType",
      "guaranteeNumber",
      "status",
      "startDate",
      "endDate",
      "expiringSoon",
    ],
  });
}

export default async function GuaranteesPage({ searchParams = {} }) {
  const guaranteesQuery = buildGuaranteesQuery(searchParams || {});

  // Fetch guarantees and stats
  const [guaranteesData, statsData] = await Promise.all([
    fetchWithCookies(`/api/guarantees?${guaranteesQuery}`),
    fetchWithCookies("/api/guarantees/stats"),
  ]);

  if (!guaranteesData) {
    console.error("[GuaranteesPage] Failed to fetch guarantees from API");
  }

  const guarantees = Array.isArray(guaranteesData?.data)
    ? guaranteesData.data
    : [];

  const pagination = guaranteesData?.meta?.pagination || {
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  };

  const stats = statsData?.data || {
    total: 0,
    active: 0,
    expiringSoon: 0,
    expired: 0,
  };

  const currentSortBy = searchParams?.sortBy || "createdAt";
  const currentSortOrder = searchParams?.sortOrder || "desc";
  const currentPage = parseInt(searchParams?.page || "1", 10);

  const currentFilters = {
    q: searchParams?.q || "",
    searchType: searchParams?.searchType || "all",
    guaranteeNumber: searchParams?.guaranteeNumber || "",
    status: searchParams?.status || "all",
    startDate: searchParams?.startDate || "",
    endDate: searchParams?.endDate || "",
    expiringSoon: searchParams?.expiringSoon || "",
  };

  return (
    <div style={{ padding: "2rem" }}>
      <GuaranteesPageClient
        guarantees={guarantees}
        stats={stats}
        currentSortBy={currentSortBy}
        currentSortOrder={currentSortOrder}
        currentFilters={currentFilters}
        totalCount={pagination.total}
      />

      {pagination.totalPages > 1 && (
        <Pagination
          currentPage={currentPage}
          totalPages={pagination.totalPages}
          baseUrl="/dashboard/guarantees"
          searchParams={searchParams}
        />
      )}
    </div>
  );
}
