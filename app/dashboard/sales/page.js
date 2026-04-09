/**
 * Sales Records Page
 *
 * Server Component that fetches sales with filters, sorting, and pagination.
 * Mirrors other management pages (Products, Inventory, Suppliers).
 *
 * ⚠️ IMPORTANT - STI Compliance:
 * =============================
 * This page displays Sale records as WORKFLOW DOCUMENTS ONLY.
 * Sale is NOT used for statistics or financial calculations.
 *
 * ✅ Sale's role here:
 *   - Display workflow history
 *   - Show individual sale records
 *   - Filter and search sales
 *
 * ❌ Sale is NOT used for:
 *   - Statistics calculations
 *   - Financial reporting
 *   - Revenue calculations
 *   - Analytics
 *
 * ✅ Statistics source:
 *   - SalesTransactionItem (STI) is the single source of truth
 *   - All statistics come from STI via StatisticsService
 */

// Force dynamic rendering since we use cookies for authentication
export const dynamic = "force-dynamic";

import { SalesPage, SalesTable } from "@/components/domain/sale";
import {
  PageContainer,
  TableSection,
} from "@/components/domain/sale/SalesPage";
import SalesPageClient from "./SalesPageClient";
import { Pagination } from "@/components/ui";
import fetchWithCookies from "@/lib/utils/fetchWithCookies.js";
import buildApiQuery from "@/lib/utils/buildApiQuery.js";

/**
 * Build API query string from searchParams for transactions
 */
function buildTransactionsQuery(searchParams) {
  return buildApiQuery(searchParams, {
    defaultSortBy: "transactionDate",
    defaultSortOrder: "desc",
    defaultLimit: 20,
    filterFields: [
      "sourceType",
      "productId",
      "cashierId",
      "startDate",
      "endDate",
      "status",
    ],
  });
}

export default async function SalesRecordsPage({ searchParams = {} }) {
  const transactionsQuery = buildTransactionsQuery(searchParams || {});

  const [transactionsData, productsData, cashiersData] = await Promise.all([
    fetchWithCookies(`/api/transactions?${transactionsQuery}`),
    fetchWithCookies("/api/products?limit=1000"),
    fetchWithCookies("/api/users?role=cashier"),
  ]);

  const transactions = Array.isArray(transactionsData?.data)
    ? transactionsData.data
    : [];

  const pagination = transactionsData?.meta?.pagination ||
    transactionsData?.pagination || {
      page: 1,
      limit: 20,
      total: 0,
      totalPages: 1,
    };

  const stats = transactionsData?.meta?.stats || {
    total: 0,
    active: 0,
    cancelled: 0,
    returned: 0,
    byType: { sales: 0, orders: 0 },
  };

  const products = Array.isArray(productsData?.data) ? productsData.data : [];
  const cashiers = Array.isArray(cashiersData?.data) ? cashiersData.data : [];

  const currentSortBy = searchParams?.sortBy || "transactionDate";
  const currentSortOrder = searchParams?.sortOrder || "desc";
  const currentPage = parseInt(searchParams?.page || "1", 10);

  // Get sourceType for dynamic page title
  const sourceType = searchParams?.sourceType || "all";

  const currentFilters = {
    sourceType: sourceType,
    status: searchParams?.status || "all",
    productId: searchParams?.productId || "",
    cashierId: searchParams?.cashierId || "",
    startDate: searchParams?.startDate || "",
    endDate: searchParams?.endDate || "",
  };

  return (
    <SalesPage>
      <PageContainer>
        <SalesPageClient
          transactions={transactions}
          products={products}
          cashiers={cashiers}
          stats={stats}
          totalCount={pagination.total}
          currentSortBy={currentSortBy}
          currentSortOrder={currentSortOrder}
          currentFilters={currentFilters}
        />

        <TableSection>
          <SalesTable
            transactions={transactions}
            currentSortBy={currentSortBy}
            currentSortOrder={currentSortOrder}
            sourceType={sourceType}
          />
        </TableSection>

        {pagination.totalPages > 1 && (
          <Pagination
            currentPage={currentPage}
            totalPages={pagination.totalPages}
            baseUrl="/dashboard/sales"
            searchParams={searchParams}
          />
        )}
      </PageContainer>
    </SalesPage>
  );
}
