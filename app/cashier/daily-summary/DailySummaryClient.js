/**
 * DailySummaryClient Component
 *
 * Client Component for displaying a simple daily sales summary.
 * Shows a clear, easy-to-read list of today's sales and total amount.
 */

"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import styled from "styled-components";
import { formatDateOnly } from "@/lib/utils/dateFormatters.js";
import {
  formatCurrencyValue,
  getCurrencySymbol,
} from "@/lib/utils/currencyConfig.js";
import { AppIcon } from "@/components/ui/icon";
import { requestDailySummaryPrint } from "@/lib/services/PrintService";

const PageContainer = styled.div`
  max-width: 800px;
  margin: 0 auto;
  padding: ${(props) => props.theme.spacing.xl};
  width: 100%;

  /* Mobile-first: App-like spacing */
  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    padding: ${(props) => props.theme.spacing.md}
      ${(props) => props.theme.spacing.sm};
    max-width: 100%;
    margin: 0;
  }
`;

const Header = styled.div`
  margin-bottom: ${(props) => props.theme.spacing.xl};
  text-align: center;

  /* Mobile-first: Reduce header prominence */
  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    margin-bottom: ${(props) => props.theme.spacing.lg};
  }
`;

const HeaderTopRow = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: ${(props) => props.theme.spacing.md};

  /* Mobile-first: Better spacing */
  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    margin-bottom: ${(props) => props.theme.spacing.sm};
  }
`;

const Title = styled.h1`
  font-size: ${(props) => props.theme.typography.fontSize["2xl"]};
  font-weight: ${(props) => props.theme.typography.fontWeight.bold};
  color: ${(props) => props.theme.colors.foreground};
  margin: 0 0 ${(props) => props.theme.spacing.sm} 0;

  /* Mobile-first: Reduce title size to emphasize amount card */
  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    font-size: ${(props) => props.theme.typography.fontSize.xl};
    margin-bottom: ${(props) => props.theme.spacing.xs};
  }
`;

const DateText = styled.p`
  font-size: ${(props) => props.theme.typography.fontSize.lg};
  color: ${(props) => props.theme.colors.foregroundSecondary};
  margin: 0;

  /* Mobile-first: Smaller date text */
  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    font-size: ${(props) => props.theme.typography.fontSize.sm};
    color: ${(props) => props.theme.colors.muted};
  }
`;

const SummaryCard = styled.div`
  background: ${(props) => props.theme.colors.surface};
  border: 2px solid ${(props) => props.theme.colors.primary};
  border-radius: ${(props) => props.theme.borderRadius.lg};
  padding: ${(props) => props.theme.spacing.xl};
  margin-bottom: ${(props) => props.theme.spacing.xl};
  text-align: center;
  box-shadow: ${(props) => props.theme.shadows.card};

  /* Mobile-first: Enhanced visual emphasis for total amount */
  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    padding: ${(props) => props.theme.spacing.xl}
      ${(props) => props.theme.spacing.lg};
    margin-bottom: ${(props) => props.theme.spacing.lg};
    /* Subtle gradient background to draw attention */
    background: linear-gradient(
      135deg,
      ${(props) => props.theme.colors.primaryLight}20 0%,
      ${(props) => props.theme.colors.surface} 100%
    );
    border-width: 3px;
    /* Enhanced shadow for depth */
    box-shadow: ${(props) => props.theme.shadows.md};
  }
`;

const SummaryLabel = styled.div`
  font-size: ${(props) => props.theme.typography.fontSize.lg};
  font-weight: ${(props) => props.theme.typography.fontWeight.medium};
  color: ${(props) => props.theme.colors.foregroundSecondary};
  margin-bottom: ${(props) => props.theme.spacing.sm};

  /* Mobile-first: Slightly reduce label size to emphasize amount */
  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    font-size: ${(props) => props.theme.typography.fontSize.base};
    margin-bottom: ${(props) => props.theme.spacing.md};
  }
`;

const SummaryAmount = styled.div`
  font-size: ${(props) => props.theme.typography.fontSize["4xl"]};
  font-weight: ${(props) => props.theme.typography.fontWeight.bold};
  color: ${(props) => props.theme.colors.primary};
  font-variant-numeric: tabular-nums;

  /* Mobile-first: Increase visual emphasis - make it the FIRST thing noticed */
  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    font-size: ${(props) =>
      props.theme.typography.fontSize["5xl"] || "3rem"}; /* Larger on mobile */
    font-weight: ${(props) => props.theme.typography.fontWeight.bold};
    line-height: 1.1; /* Tighter line height for better impact */
    margin: ${(props) => props.theme.spacing.md} 0;
    letter-spacing: -0.02em; /* Slightly tighter for large numbers */
  }
`;

const SummaryUnit = styled.span`
  font-size: ${(props) => props.theme.typography.fontSize.xl};
  font-weight: ${(props) => props.theme.typography.fontWeight.normal};
  color: ${(props) => props.theme.colors.muted};
  margin-left: ${(props) => props.theme.spacing.xs};

  /* Mobile-first: Slightly larger unit for better readability */
  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    font-size: ${(props) => props.theme.typography.fontSize["2xl"] || "1.5rem"};
    font-weight: ${(props) => props.theme.typography.fontWeight.medium};
    margin-left: ${(props) => props.theme.spacing.sm};
  }
`;

const SummaryNote = styled.div`
  margin-top: ${(props) => props.theme.spacing.md};
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  color: ${(props) => props.theme.colors.foregroundSecondary};
  font-style: italic;

  /* Mobile-first: Reduce cognitive load - shorter, lighter text */
  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    font-size: ${(props) => props.theme.typography.fontSize.xs};
    color: ${(props) => props.theme.colors.muted};
    margin-top: ${(props) => props.theme.spacing.sm};
    opacity: 0.8;
    line-height: 1.4;
  }
`;

/* Mobile and desktop text variants */
const MobileNote = styled.span`
  display: block;

  @media (min-width: ${(props) => props.theme.breakpoints.sm}) {
    display: none;
  }
`;

const DesktopNote = styled.span`
  display: none;

  @media (min-width: ${(props) => props.theme.breakpoints.sm}) {
    display: block;
  }
`;

const PrintButtonContainer = styled.div`
  margin-top: ${(props) => props.theme.spacing.xl};

  /* Mobile-first: Reduce spacing to bring focus to amount */
  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    margin-top: ${(props) => props.theme.spacing.md};
  }
`;

const RefreshButton = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: ${(props) => props.theme.spacing.sm};
  background-color: transparent;
  border: none;
  border-radius: ${(props) => props.theme.borderRadius.md};
  cursor: pointer;
  transition: all ${(props) => props.theme.motion?.duration?.fast || "200ms"}
    ${(props) => props.theme.motion?.easing?.easeOut || "ease-out"};
  min-height: 44px; /* Touch-friendly - minimum for accessibility */
  min-width: 44px; /* Ensure square touch target */
  color: ${(props) => props.theme.colors.foregroundSecondary};

  &:hover:not(:disabled) {
    background-color: ${(props) => props.theme.colors.surfaceHover};
    color: ${(props) => props.theme.colors.primary};
  }

  &:active:not(:disabled) {
    background-color: ${(props) => props.theme.colors.primaryLight};
    transform: scale(0.95);
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  /* Mobile-first: Icon-only, app-like style */
  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    min-height: 40px;
    min-width: 40px;
    padding: ${(props) => props.theme.spacing.xs};
  }
`;

const PrintButton = styled.button`
  display: inline-flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.sm};
  padding: ${(props) => props.theme.spacing.md}
    ${(props) => props.theme.spacing.lg};
  background-color: ${(props) => props.theme.colors.primary};
  border: 1px solid ${(props) => props.theme.colors.primary};
  border-radius: ${(props) => props.theme.borderRadius.md};
  color: ${(props) => props.theme.colors.surface};
  font-size: ${(props) => props.theme.typography.fontSize.base};
  font-weight: ${(props) => props.theme.typography.fontWeight.medium};
  cursor: pointer;
  transition: all ${(props) => props.theme.motion?.duration?.fast || "200ms"};
  min-height: 44px; /* Touch-friendly */

  &:hover {
    background-color: ${(props) => props.theme.colors.primaryDark};
    border-color: ${(props) => props.theme.colors.primaryDark};
  }

  /* Mobile-first: Reduce visual priority - secondary/outline style */
  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    padding: ${(props) => props.theme.spacing.sm}
      ${(props) => props.theme.spacing.md};
    font-size: ${(props) => props.theme.typography.fontSize.sm};
    /* Change to outline style - less prominent */
    background-color: transparent;
    border: 1px solid ${(props) => props.theme.colors.border};
    color: ${(props) => props.theme.colors.foregroundSecondary};
    min-height: 44px;
    width: 100%; /* Full width on mobile for easier tapping */

    &:hover {
      background-color: ${(props) => props.theme.colors.surfaceHover};
      border-color: ${(props) => props.theme.colors.primary};
      color: ${(props) => props.theme.colors.primary};
    }
  }
`;

const InvoiceLink = styled.button`
  background: none;
  border: none;
  color: ${(props) => props.theme.colors.primary};
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  font-weight: ${(props) => props.theme.typography.fontWeight.medium};
  cursor: pointer;
  text-decoration: underline;
  padding: 0;
  margin: 0;

  &:hover {
    color: ${(props) => props.theme.colors.primaryDark};
  }
`;

const SalesList = styled.div`
  background: ${(props) => props.theme.colors.surface};
  border: 1px solid ${(props) => props.theme.colors.border};
  border-radius: ${(props) => props.theme.borderRadius.lg};
  padding: ${(props) => props.theme.spacing.lg};
  box-shadow: ${(props) => props.theme.shadows.card};
`;

const SalesListHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-bottom: ${(props) => props.theme.spacing.md};
  margin-bottom: ${(props) => props.theme.spacing.md};
  border-bottom: 2px solid ${(props) => props.theme.colors.border};
`;

const SalesListTitle = styled.h2`
  font-size: ${(props) => props.theme.typography.fontSize.xl};
  font-weight: ${(props) => props.theme.typography.fontWeight.semibold};
  color: ${(props) => props.theme.colors.foreground};
  margin: 0;
`;

const SalesCount = styled.span`
  font-size: ${(props) => props.theme.typography.fontSize.base};
  color: ${(props) => props.theme.colors.foregroundSecondary};
`;

const SalesTable = styled.table`
  width: 100%;
  border-collapse: collapse;

  /* Mobile-first: Hide table on small screens, show cards instead */
  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    display: none;
  }
`;

const TableHeader = styled.thead`
  background-color: ${(props) => props.theme.colors.elevation2};
`;

const TableHeaderRow = styled.tr``;

const TableHeaderCell = styled.th`
  padding: ${(props) => props.theme.spacing.md};
  text-align: left;
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  font-weight: ${(props) => props.theme.typography.fontWeight.semibold};
  color: ${(props) => props.theme.colors.foregroundSecondary};
  border-bottom: 1px solid ${(props) => props.theme.colors.border};

  &:last-child {
    text-align: right;
  }
`;

const TableBody = styled.tbody``;

const TableRow = styled.tr`
  border-bottom: 1px solid ${(props) => props.theme.colors.border};

  &:last-child {
    border-bottom: none;
  }

  &:hover {
    background-color: ${(props) => props.theme.colors.elevation2};
  }
`;

const TableCell = styled.td`
  padding: ${(props) => props.theme.spacing.md};
  font-size: ${(props) => props.theme.typography.fontSize.base};
  color: ${(props) => props.theme.colors.foreground};

  &:last-child {
    text-align: right;
    font-weight: ${(props) => props.theme.typography.fontWeight.semibold};
  }
`;

const ProductName = styled.div`
  font-weight: ${(props) => props.theme.typography.fontWeight.medium};
  color: ${(props) => props.theme.colors.foreground};
`;

const EmptyState = styled.div`
  text-align: center;
  padding: ${(props) => props.theme.spacing.xxl};
  color: ${(props) => props.theme.colors.muted};
  font-size: ${(props) => props.theme.typography.fontSize.base};
`;

const EmptyIcon = styled.div`
  margin-bottom: ${(props) => props.theme.spacing.md};
  opacity: 0.5;
`;

/* Mobile-first: Card layout for sales */
const SalesCardList = styled.div`
  display: none;

  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    display: flex;
    flex-direction: column;
    gap: ${(props) => props.theme.spacing.md};
  }
`;

const SalesCard = styled.div`
  background-color: ${(props) => props.theme.colors.surface};
  border: 1px solid ${(props) => props.theme.colors.border};
  border-radius: ${(props) => props.theme.borderRadius.md};
  padding: ${(props) => props.theme.spacing.md};
  box-shadow: ${(props) => props.theme.shadows.sm};
`;

const SalesCardRow = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: ${(props) => props.theme.spacing.xs} 0;
  border-bottom: 1px solid ${(props) => props.theme.colors.borderLight};

  &:last-child {
    border-bottom: none;
  }
`;

const SalesCardLabel = styled.span`
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  font-weight: ${(props) => props.theme.typography.fontWeight.medium};
  color: ${(props) => props.theme.colors.foregroundSecondary};
  min-width: 100px;
`;

const SalesCardValue = styled.span`
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  color: ${(props) => props.theme.colors.foreground};
  text-align: right;
  flex: 1;
`;

/**
 * Get day name in French
 */
function getDayName(date) {
  const days = [
    "Dimanche",
    "Lundi",
    "Mardi",
    "Mercredi",
    "Jeudi",
    "Vendredi",
    "Samedi",
  ];
  return days[date.getDay()];
}

/**
 * Format time as HH:MM
 */
function formatTime(date) {
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
}

export default function DailySummaryClient({
  transactions = [],
  statistics,
  date,
}) {
  const router = useRouter();
  const totalActive = statistics?.totalActive || {
    count: 0,
    amount: 0,
    amountHT: 0,
    amountTTC: 0,
  };

  // Use amountTTC (with TVA) as the total to remit, fallback to amountHT if TTC not available
  const totalAmountToRemit = totalActive.amountTTC || totalActive.amount || 0;

  // Format date
  const dateObj = date ? new Date(date + "T00:00:00") : new Date();
  const formattedDate = date
    ? formatDateOnly(dateObj)
    : formatDateOnly(new Date());
  const dayName = getDayName(dateObj);

  // Current time state (updates every minute)
  const [currentTime, setCurrentTime] = useState(() => formatTime(new Date()));

  // Handle refresh
  const handleRefresh = () => {
    router.refresh();
  };

  // Handle print summary
  const handlePrintSummary = async () => {
    try {
      const summaryData = {
        date: formattedDate,
        dayName: dayName,
        currentTime: currentTime,
        totalAmount: totalAmountToRemit,
        transactions: transactions.map((t) => ({
          type: t.type,
          productName: t.productName,
          quantity: t.quantity,
          unitPriceHT: t.unitPriceHT,
          totalAmountHT: t.totalAmountHT,
        })),
        currencySymbol: getCurrencySymbol(),
      };

      const result = await requestDailySummaryPrint(summaryData);
      if (!result.success) {
        alert(`❌ ${result.error}`);
      }
    } catch (error) {
      console.error("Error printing summary:", error);
      alert("Erreur lors de l'impression du résumé.");
    }
  };

  // Handle view invoice - redirect to invoices page
  // Since we don't have invoice ID directly, we'll just redirect to invoices page
  // User can search for the invoice using the sale date/time or product name
  const handleViewInvoice = () => {
    router.push("/cashier/invoices");
  };

  // Update time every minute
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(formatTime(new Date()));
    }, 60000); // Update every minute

    return () => clearInterval(interval);
  }, []);

  return (
    <PageContainer>
      <Header>
        <HeaderTopRow>
          <Title>Résumé quotidien</Title>
          <RefreshButton
            onClick={handleRefresh}
            aria-label="Actualiser les données"
            title="Actualiser les données"
          >
            <AppIcon name="refresh" size="md" color="foregroundSecondary" />
          </RefreshButton>
        </HeaderTopRow>
        <DateText>
          {dayName}, {formattedDate} - {currentTime}
        </DateText>
      </Header>

      <SummaryCard>
        <SummaryLabel title="Montant total de toutes les transactions réussies aujourd'hui (Vente rapide + Commandes). Exclut les transactions annulées et retournées.">
          Montant total à remettre aujourd'hui
        </SummaryLabel>
        <SummaryAmount>
          {formatCurrencyValue(totalAmountToRemit)}
          <SummaryUnit>{getCurrencySymbol()}</SummaryUnit>
        </SummaryAmount>
        <SummaryNote>
          {/* Mobile: Shorter text, Desktop: Full text */}
          <MobileNote>Ventes réussies uniquement</MobileNote>
          <DesktopNote>
            (Opérations réussies uniquement - exclut les ventes annulées et
            retournées)
          </DesktopNote>
        </SummaryNote>
        <PrintButtonContainer>
          <PrintButton onClick={handlePrintSummary}>
            <AppIcon name="printer" size="sm" color="inherit" />
            Imprimer le résumé
          </PrintButton>
        </PrintButtonContainer>
      </SummaryCard>

      <SalesList>
        <SalesListHeader>
          <SalesListTitle title="Liste complète de toutes vos transactions aujourd'hui (Vente rapide + Commandes). Chaque transaction représente un produit vendu.">
            Liste des transactions
          </SalesListTitle>
          <SalesCount
            title={`Total: ${transactions.length} transaction${transactions.length !== 1 ? "s" : ""} (inclut Vente rapide + Commandes)`}
          >
            {transactions.length} transaction
            {transactions.length !== 1 ? "s" : ""}
          </SalesCount>
        </SalesListHeader>

        {transactions.length === 0 ? (
          <EmptyState>
            <EmptyIcon>
              <AppIcon name="sale" size="xl" color="muted" />
            </EmptyIcon>
            <div>Aucune transaction aujourd'hui</div>
          </EmptyState>
        ) : (
          <>
            {/* Desktop Table View */}
            <SalesTable>
              <TableHeader>
                <TableHeaderRow>
                  <TableHeaderCell>Type</TableHeaderCell>
                  <TableHeaderCell>Produit</TableHeaderCell>
                  <TableHeaderCell>Quantité</TableHeaderCell>
                  <TableHeaderCell>Prix unitaire</TableHeaderCell>
                  <TableHeaderCell>Montant</TableHeaderCell>
                  <TableHeaderCell style={{ textAlign: "center" }}>
                    Actions
                  </TableHeaderCell>
                </TableHeaderRow>
              </TableHeader>
              <TableBody>
                {transactions.map((transaction) => {
                  const unitPrice = transaction.unitPriceHT || 0;
                  const totalAmount = transaction.totalAmountHT || 0;

                  return (
                    <TableRow
                      key={transaction.id || transaction.transactionItemId}
                    >
                      <TableCell>
                        <span
                          style={{
                            display: "inline-block",
                            padding: "4px 8px",
                            borderRadius: "4px",
                            fontSize: "12px",
                            fontWeight: "600",
                            backgroundColor:
                              transaction.sourceType === "SALE"
                                ? "#e3f2fd"
                                : "#f3e5f5",
                            color:
                              transaction.sourceType === "SALE"
                                ? "#1976d2"
                                : "#7b1fa2",
                            cursor: "help",
                          }}
                          title={
                            transaction.sourceType === "SALE"
                              ? "Vente rapide - Transaction d'un seul produit"
                              : "Commande - Transaction de plusieurs produits"
                          }
                        >
                          {transaction.type || "N/A"}
                        </span>
                      </TableCell>
                      <TableCell>
                        <ProductName>
                          {transaction.productName || "Produit inconnu"}
                        </ProductName>
                      </TableCell>
                      <TableCell>{transaction.quantity}</TableCell>
                      <TableCell>
                        {formatCurrencyValue(unitPrice)} {getCurrencySymbol()}
                      </TableCell>
                      <TableCell>
                        {formatCurrencyValue(totalAmount)} {getCurrencySymbol()}
                      </TableCell>
                      <TableCell style={{ textAlign: "center" }}>
                        <InvoiceLink
                          onClick={handleViewInvoice}
                          title="Aller à la page des factures"
                        >
                          Voir facture
                        </InvoiceLink>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </SalesTable>

            {/* Mobile Card View */}
            <SalesCardList>
              {transactions.map((transaction) => {
                const unitPrice = transaction.unitPriceHT || 0;
                const totalAmount = transaction.totalAmountHT || 0;

                return (
                  <SalesCard
                    key={transaction.id || transaction.transactionItemId}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: "12px",
                        paddingBottom: "12px",
                        borderBottom: "2px solid #e5e7eb",
                      }}
                    >
                      <ProductName style={{ margin: 0 }}>
                        {transaction.productName || "Produit inconnu"}
                      </ProductName>
                      <span
                        style={{
                          display: "inline-block",
                          padding: "4px 8px",
                          borderRadius: "4px",
                          fontSize: "11px",
                          fontWeight: "600",
                          backgroundColor:
                            transaction.sourceType === "SALE"
                              ? "#e3f2fd"
                              : "#f3e5f5",
                          color:
                            transaction.sourceType === "SALE"
                              ? "#1976d2"
                              : "#7b1fa2",
                          cursor: "help",
                        }}
                        title={
                          transaction.sourceType === "SALE"
                            ? "Vente rapide - Transaction d'un seul produit"
                            : "Commande - Transaction de plusieurs produits"
                        }
                      >
                        {transaction.type || "N/A"}
                      </span>
                    </div>
                    <SalesCardRow>
                      <SalesCardLabel>Quantité:</SalesCardLabel>
                      <SalesCardValue>{transaction.quantity}</SalesCardValue>
                    </SalesCardRow>
                    <SalesCardRow>
                      <SalesCardLabel>Prix unitaire:</SalesCardLabel>
                      <SalesCardValue>
                        {formatCurrencyValue(unitPrice)} {getCurrencySymbol()}
                      </SalesCardValue>
                    </SalesCardRow>
                    <SalesCardRow>
                      <SalesCardLabel>Montant:</SalesCardLabel>
                      <SalesCardValue
                        style={{ fontWeight: "600", fontSize: "1rem" }}
                      >
                        {formatCurrencyValue(totalAmount)} {getCurrencySymbol()}
                      </SalesCardValue>
                    </SalesCardRow>
                    <SalesCardRow>
                      <SalesCardLabel></SalesCardLabel>
                      <SalesCardValue>
                        <InvoiceLink
                          onClick={handleViewInvoice}
                          title="Aller à la page des factures"
                        >
                          Voir facture →
                        </InvoiceLink>
                      </SalesCardValue>
                    </SalesCardRow>
                  </SalesCard>
                );
              })}
            </SalesCardList>
          </>
        )}
      </SalesList>
    </PageContainer>
  );
}
