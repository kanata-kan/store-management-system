/**
 * Cashier Daily Summary Page
 *
 * Server Component for displaying a simple daily sales summary.
 * Shows a clear list of today's sales and total amount for cashier.
 */

import fetchWithCookies from "@/lib/utils/fetchWithCookies.js";
import DailySummaryClient from "./DailySummaryClient.js";

/**
 * Cashier Daily Summary Page
 */
export default async function DailySummaryPage() {
  // Get today's date in YYYY-MM-DD format
  const today = new Date();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

  // Fetch today's transactions (Phase 5.1: STI-based, includes Sale + Order)
  const transactionsQuery = new URLSearchParams({
    page: "1",
    limit: "1000", // Get all transactions for today
    startDate: todayStr,
    endDate: todayStr,
    status: "active", // Only active transactions
    sortBy: "transactionDate",
    sortOrder: "desc",
  });

  const statisticsQuery = new URLSearchParams({
    startDate: todayStr,
    endDate: todayStr,
  });

  // Fetch transactions and statistics in parallel
  const [transactionsResult, statisticsResult] = await Promise.all([
    fetchWithCookies(`/api/transactions/my-transactions?${transactionsQuery.toString()}`, {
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
  // Note: transactionsResult.data is already an array (result.items from API)
  const transactions = Array.isArray(transactionsResult?.data) ? transactionsResult.data : [];
  const statistics = statisticsResult?.data || null;

  return (
    <DailySummaryClient transactions={transactions} statistics={statistics} date={todayStr} />
  );
}

