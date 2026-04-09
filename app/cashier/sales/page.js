/**
 * Cashier Sales Page (Transactions View)
 *
 * Server Component for displaying cashier's transactions with filters, statistics, and pagination.
 * Phase 5.1: Now uses STI-based transactions API to include both Sale and Order transactions.
 * Fetches transaction data and statistics server-side based on URL query parameters.
 */

import fetchWithCookies from "@/lib/utils/fetchWithCookies.js";
import CashierSalesPageClient from "./CashierSalesPageClient.js";

/**
 * Build API query string from searchParams for cashier transactions (STI-based)
 * Phase 5.1: Uses transactions API to include both Sale and Order transactions
 */
function buildCashierTransactionsQuery(searchParams) {
  const params = new URLSearchParams();

  // Pagination
  const page = searchParams?.page || "1";
  const limit = searchParams?.limit || "20";
  params.set("page", page);
  params.set("limit", limit);

  // Sorting - map Sale fields to Transaction fields
  const sortBy = searchParams?.sortBy || "transactionDate";
  // Map legacy Sale sort fields to Transaction fields
  const sortByMap = {
    "createdAt": "transactionDate",
    "product.name": "productName",
    "sellingPrice": "unitPriceHT",
    "totalAmount": "totalAmountHT",
    "quantity": "quantity",
  };
  const mappedSortBy = sortByMap[sortBy] || sortBy;
  const sortOrder = searchParams?.sortOrder || "desc";
  params.set("sortBy", mappedSortBy);
  params.set("sortOrder", sortOrder);

  // Filters
  if (searchParams?.startDate) {
    params.set("startDate", searchParams.startDate);
  }
  if (searchParams?.endDate) {
    params.set("endDate", searchParams.endDate);
  }
  if (searchParams?.status && searchParams.status !== "all") {
    params.set("status", searchParams.status);
  }

  return params.toString();
}

/**
 * Cashier Sales Page
 */
export default async function CashierSalesPage({ searchParams = {} }) {
  // Build query strings
  // Phase 5.1: Use transactions API to include both Sale and Order transactions
  const transactionsQuery = buildCashierTransactionsQuery(searchParams);
  const statisticsQuery = new URLSearchParams();
  if (searchParams?.startDate) {
    statisticsQuery.set("startDate", searchParams.startDate);
  }
  if (searchParams?.endDate) {
    statisticsQuery.set("endDate", searchParams.endDate);
  }

  // Fetch transactions and statistics in parallel
  // Transactions API returns STI-based data (includes Sale + Order)
  const [transactionsResult, statisticsResult] = await Promise.all([
    fetchWithCookies(`/api/transactions/my-transactions?${transactionsQuery}`, {
      enableDebugLogging: process.env.NODE_ENV === "development",
    }),
    fetchWithCookies(
      `/api/sales/my-sales/statistics?${statisticsQuery.toString()}`,
      {
        enableDebugLogging: process.env.NODE_ENV === "development",
      }
    ),
  ]);

  // Extract data
  // Transactions API returns: { status: "success", data: [...], pagination: {...} }
  const transactions = Array.isArray(transactionsResult?.data) ? transactionsResult.data : [];
  const pagination = transactionsResult?.pagination || {
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  };

  const statistics = statisticsResult?.data || null;

  // Current filters and sorting
  // Map transaction sort fields back to display format
  const currentSortBy = searchParams?.sortBy || "transactionDate";
  const currentSortOrder = searchParams?.sortOrder || "desc";
  const currentFilters = {
    startDate: searchParams?.startDate || "",
    endDate: searchParams?.endDate || "",
    status: searchParams?.status || "all",
  };

  return (
    <CashierSalesPageClient
      transactions={transactions}
      statistics={statistics}
      pagination={pagination}
      currentSortBy={currentSortBy}
      currentSortOrder={currentSortOrder}
      currentFilters={currentFilters}
    />
  );
}

