/**
 * Dashboard POS - Résumé Journalier
 *
 * Wrapper page that reuses DailySummaryClient.
 * Maintains SSOT - Single Source of Truth principle.
 */

// Force dynamic rendering since we use cookies for authentication
export const dynamic = "force-dynamic";

import fetchWithCookies from "@/lib/utils/fetchWithCookies.js";
import DailySummaryClient from "@/app/cashier/daily-summary/DailySummaryClient.js";

export const metadata = {
  title: "Résumé journalier | Dashboard",
  description: "Résumé des ventes du jour",
};

export default async function DashboardDailySummaryPage() {
  const today = new Date();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

  const transactionsQuery = new URLSearchParams({
    page: "1",
    limit: "1000",
    startDate: todayStr,
    endDate: todayStr,
    status: "active",
    sortBy: "transactionDate",
    sortOrder: "desc",
  });

  const statisticsQuery = new URLSearchParams({
    startDate: todayStr,
    endDate: todayStr,
  });

  const [transactionsResult, statisticsResult] = await Promise.all([
    fetchWithCookies(
      `/api/transactions/my-transactions?${transactionsQuery.toString()}`,
      {
        enableDebugLogging: process.env.NODE_ENV === "development",
      }
    ),
    fetchWithCookies(
      `/api/sales/my-sales/statistics?${statisticsQuery.toString()}`,
      {
        enableDebugLogging: process.env.NODE_ENV === "development",
      }
    ),
  ]);

  const transactions = Array.isArray(transactionsResult?.data)
    ? transactionsResult.data
    : [];
  const statistics = statisticsResult?.data || null;

  return (
    <DailySummaryClient
      transactions={transactions}
      statistics={statistics}
      date={todayStr}
    />
  );
}
