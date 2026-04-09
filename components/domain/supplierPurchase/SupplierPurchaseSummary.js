/**
 * SupplierPurchaseSummary Component
 *
 * Displays summary cards (KPIs) for supplier purchases.
 * Shows total expenses, number of purchases, and average amount.
 */

"use client";

import styled from "styled-components";
import KPICard from "@/components/dashboard/KPICard.js";

const SummaryGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: ${(props) => props.theme.spacing.lg};
  margin-bottom: ${(props) => props.theme.spacing.xl};
`;

export default function SupplierPurchaseSummary({ summary, isLoading = false }) {
  if (isLoading) {
    return (
      <SummaryGrid>
        <KPICard title="Chargement..." value="0" variant="default" />
        <KPICard title="Chargement..." value="0" variant="default" />
        <KPICard title="Chargement..." value="0" variant="default" />
      </SummaryGrid>
    );
  }

  if (!summary) {
    return null;
  }

  return (
    <SummaryGrid>
      <KPICard
        title="Total des Dépenses"
        value={summary.totalAmount || 0}
        unit="MAD"
        variant="primary"
        icon="receipt"
      />
      <KPICard
        title="Nombre d'Achats"
        value={summary.totalPurchases || 0}
        variant="info"
        icon="shopping-cart"
      />
      <KPICard
        title="Moyenne par Achat"
        value={summary.averageAmount || 0}
        unit="MAD"
        variant="success"
        icon="trending-up"
      />
    </SummaryGrid>
  );
}

