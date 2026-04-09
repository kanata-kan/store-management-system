/**
 * Recent Sales List Component
 *
 * Client Component for displaying cashier's sales with pagination and sorting.
 * Pure presentational component - receives data as props.
 */

"use client";

import { useRouter, useSearchParams } from "next/navigation";
import styled from "styled-components";
import { formatDate } from "@/lib/utils/dateFormatters.js";
import { EmptyState } from "@/components/ui/empty-state";
import { AppIcon } from "@/components/ui/icon";
import { Pagination } from "@/components/ui";
import { formatCurrencyValue, getCurrencySymbol } from "@/lib/utils/currencyConfig.js";

const PageContainer = styled.div`
  width: 100%;
  max-width: 1000px;
  margin: 0 auto;
`;

const SalesList = styled.div`
  background: linear-gradient(
    135deg,
    ${(props) => props.theme.colors.primary}08 0%,
    ${(props) => props.theme.colors.surface} 100%
  );
  border: 1px solid ${(props) => props.theme.colors.primaryLight};
  border-left: 4px solid ${(props) => props.theme.colors.primary};
  border-radius: ${(props) => props.theme.borderRadius.lg};
  overflow: hidden;
  box-shadow: ${(props) => props.theme.shadows.card};
  position: relative;

  &::before {
    content: '';
    position: absolute;
    top: 0;
    right: 0;
    width: 80px;
    height: 80px;
    background: ${(props) => props.theme.colors.primary}08;
    border-radius: 50%;
    transform: translate(30%, -30%);
    pointer-events: none;
    z-index: 0;
  }

  /* Mobile-first: Remove border-left, adjust padding */
  @media (max-width: ${(props) => props.theme.breakpoints.md}) {
    border-left: none;
    border-radius: ${(props) => props.theme.borderRadius.md};
    padding: ${(props) => props.theme.spacing.sm};
    overflow: visible; /* Allow cards to show shadows */
  }
`;

const SaleRow = styled.div`
  padding: ${(props) => props.theme.spacing.md};
  border-bottom: 1px solid ${(props) => props.theme.colors.borderLight};
  display: grid;
  grid-template-columns: 1.5fr 2fr 1fr 1fr 1.5fr 1.5fr 1fr;
  gap: ${(props) => props.theme.spacing.md};
  
  ${(props) => props.$status !== "active" && `
    opacity: 0.7;
  `}
  align-items: center;
  min-height: 44px; /* Touch-friendly */
  background-color: ${(props) => props.theme.colors.surface};
  position: relative;
  z-index: 1;
  transition: all ${(props) => props.theme.motion?.duration?.normal || "200ms"} ${(props) => props.theme.motion?.easing?.easeInOut || "ease-in-out"};

  &:hover {
    background-color: ${(props) => props.theme.colors.surfaceHover};
    box-shadow: inset 0 0 0 2px ${(props) => props.theme.colors.primary}40;
  }

  &:last-child {
    border-bottom: none;
  }

  /* Mobile-first: Convert to card layout */
  @media (max-width: ${(props) => props.theme.breakpoints.md}) {
    grid-template-columns: 1fr;
    gap: ${(props) => props.theme.spacing.sm};
    padding: ${(props) => props.theme.spacing.md};
    border: 1px solid ${(props) => props.theme.colors.border};
    border-radius: ${(props) => props.theme.borderRadius.md};
    margin-bottom: ${(props) => props.theme.spacing.sm};
    box-shadow: ${(props) => props.theme.shadows.sm};
    border-bottom: 1px solid ${(props) => props.theme.colors.border};
  }
`;

const SaleHeader = styled.div`
  padding: ${(props) => props.theme.spacing.md};
  border-bottom: 2px solid ${(props) => props.theme.colors.borderLight};
  display: grid;
  grid-template-columns: 1.5fr 2fr 1fr 1fr 1.5fr 1.5fr 1fr;
  gap: ${(props) => props.theme.spacing.md};
  
  ${(props) => props.$status !== "active" && `
    opacity: 0.7;
  `}
  background-color: ${(props) => props.theme.colors.elevation2};
  font-weight: ${(props) => props.theme.typography.fontWeight.semibold};
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  color: ${(props) => props.theme.colors.foregroundSecondary};
  position: relative;
  z-index: 1;
  text-transform: uppercase;
  letter-spacing: 0.05em;

  @media (max-width: ${(props) => props.theme.breakpoints.md}) {
    display: none;
  }
`;

const HeaderCell = styled.div`
  cursor: pointer;
  user-select: none;
  display: flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.xs};
  transition: color 0.2s ease;

  &:hover {
    color: ${(props) => props.theme.colors.primary};
  }
`;

const SortIcon = styled.span`
  display: inline-flex;
  align-items: center;
  opacity: ${(props) => (props.$active ? 1 : 0.3)};
  transition: opacity 0.2s ease;
`;

const ProductName = styled.div`
  font-weight: ${(props) => props.theme.typography.fontWeight.medium};
  color: ${(props) => props.theme.colors.foreground};
  font-size: ${(props) => props.theme.typography.fontSize.base};
  
  /* Mobile-first: Larger, more prominent product name */
  @media (max-width: ${(props) => props.theme.breakpoints.md}) {
    font-size: ${(props) => props.theme.typography.fontSize.lg};
    font-weight: ${(props) => props.theme.typography.fontWeight.semibold};
    margin-bottom: ${(props) => props.theme.spacing.sm};
    padding-bottom: ${(props) => props.theme.spacing.sm};
    border-bottom: 2px solid ${(props) => props.theme.colors.border};
  }
`;

const SaleDetail = styled.div`
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  color: ${(props) => props.theme.colors.foreground};
  display: flex;
  flex-direction: column;
  gap: ${(props) => props.theme.spacing.xs};

  /* Mobile-first: Card layout - label/value pairs */
  @media (max-width: ${(props) => props.theme.breakpoints.md}) {
    flex-direction: row;
    justify-content: space-between;
    align-items: center;
    padding: ${(props) => props.theme.spacing.xs} 0;
    border-bottom: 1px solid ${(props) => props.theme.colors.borderLight};
    
    &:last-of-type {
      border-bottom: none;
    }
  }
`;

const DetailLabel = styled.span`
  font-weight: ${(props) => props.theme.typography.fontWeight.medium};
  color: ${(props) => props.theme.colors.foregroundSecondary};
  font-size: ${(props) => props.theme.typography.fontSize.sm}; /* Larger on mobile for readability */

  /* Desktop: Hide labels (shown in header) */
  @media (min-width: ${(props) => props.theme.breakpoints.md}) {
    display: none;
  }
  
  /* Mobile: Always show labels */
  @media (max-width: ${(props) => props.theme.breakpoints.md}) {
    display: inline;
    min-width: 120px; /* Ensure consistent alignment */
  }
`;

const DetailValue = styled.span`
  color: ${(props) => props.theme.colors.foreground};
`;

const TotalAmount = styled.span`
  font-weight: ${(props) => props.theme.typography.fontWeight.semibold};
  color: ${(props) => props.theme.colors.success};
  font-size: ${(props) => props.theme.typography.fontSize.base};
`;

const StatusBadge = styled.span`
  display: inline-block;
  padding: ${(props) => props.theme.spacing.xs} ${(props) => props.theme.spacing.sm};
  border-radius: ${(props) => props.theme.borderRadius.full};
  font-size: ${(props) => props.theme.typography.fontSize.xs};
  font-weight: ${(props) => props.theme.typography.fontWeight.medium};
  box-shadow: ${(props) => props.theme.shadows.sm};
  
  ${(props) => props.$status === "active" && `
    background-color: ${props.theme.colors.success};
    color: ${props.theme.colors.surface};
  `}
  
  ${(props) => props.$status === "cancelled" && `
    background-color: ${props.theme.colors.error};
    color: ${props.theme.colors.surface};
  `}
  
  ${(props) => props.$status === "returned" && `
    background-color: ${props.theme.colors.warning};
    color: ${props.theme.colors.surface};
  `}
`;


/**
 * Recent Sales List Component
 * Phase 5.1: Now displays transactions (STI-based) instead of sales only
 * @param {Object} props
 * @param {Array} props.transactions - Array of transaction data from STI (includes Sale + Order)
 * @param {Object} props.pagination - Pagination metadata
 * @param {string} props.currentSortBy - Current sort field
 * @param {string} props.currentSortOrder - Current sort order
 */
export default function RecentSalesList({
  transactions = [],
  pagination,
  currentSortBy = "transactionDate",
  currentSortOrder = "desc",
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Map display sort fields to API sort fields
  const getApiSortField = (displayField) => {
    const sortMap = {
      "product.name": "productName",
      "sellingPrice": "unitPriceHT",
      "totalAmount": "totalAmountHT",
      "createdAt": "transactionDate",
      "quantity": "quantity",
      "transactionDate": "transactionDate",
      "productName": "productName",
      "unitPriceHT": "unitPriceHT",
      "totalAmountHT": "totalAmountHT",
    };
    return sortMap[displayField] || displayField;
  };

  const handleSort = (sortBy) => {
    const params = new URLSearchParams(searchParams.toString());
    const newSortOrder =
      currentSortBy === sortBy && currentSortOrder === "desc" ? "asc" : "desc";
    // Map to API field
    const apiSortBy = getApiSortField(sortBy);
    params.set("sortBy", apiSortBy);
    params.set("sortOrder", newSortOrder);
    params.set("page", "1");
    router.push(`/cashier/sales?${params.toString()}`);
    router.refresh();
  };

  // Empty state
  if (!transactions || transactions.length === 0) {
    return (
      <PageContainer>
        <SalesList>
          <EmptyState title="Aucune transaction trouvée" />
        </SalesList>
      </PageContainer>
    );
  }

  // Success state - render sales list
  return (
    <PageContainer>
      <SalesList>
        <SaleHeader>
          <HeaderCell>
            Type
          </HeaderCell>
          <HeaderCell onClick={() => handleSort("productName")}>
            Produit
            <SortIcon $active={currentSortBy === "productName"}>
              <AppIcon
                name={
                  currentSortBy === "productName" && currentSortOrder === "asc"
                    ? "chevronUp"
                    : "chevronDown"
                }
                size="xs"
                color="muted"
              />
            </SortIcon>
          </HeaderCell>
          <HeaderCell onClick={() => handleSort("quantity")}>
            Quantité
            <SortIcon $active={currentSortBy === "quantity"}>
              <AppIcon
                name={
                  currentSortBy === "quantity" && currentSortOrder === "asc"
                    ? "chevronUp"
                    : "chevronDown"
                }
                size="xs"
                color="muted"
              />
            </SortIcon>
          </HeaderCell>
          <HeaderCell onClick={() => handleSort("unitPriceHT")}>
            Prix unitaire HT
            <SortIcon $active={currentSortBy === "unitPriceHT"}>
              <AppIcon
                name={
                  currentSortBy === "unitPriceHT" && currentSortOrder === "asc"
                    ? "chevronUp"
                    : "chevronDown"
                }
                size="xs"
                color="muted"
              />
            </SortIcon>
          </HeaderCell>
          <HeaderCell onClick={() => handleSort("totalAmountTTC")}>
            Montant TTC
            <SortIcon $active={currentSortBy === "totalAmountTTC"}>
              <AppIcon
                name={
                  currentSortBy === "totalAmountTTC" && currentSortOrder === "asc"
                    ? "chevronUp"
                    : "chevronDown"
                }
                size="xs"
                color="muted"
              />
            </SortIcon>
          </HeaderCell>
          <HeaderCell onClick={() => handleSort("transactionDate")}>
            Date
            <SortIcon $active={currentSortBy === "transactionDate"}>
              <AppIcon
                name={
                  currentSortBy === "transactionDate" && currentSortOrder === "asc"
                    ? "chevronUp"
                    : "chevronDown"
                }
                size="xs"
                color="muted"
              />
            </SortIcon>
          </HeaderCell>
          <HeaderCell>Statut</HeaderCell>
        </SaleHeader>
        {transactions.map((transaction) => {
          const productName = transaction.productName || "Produit inconnu";
          const quantity = transaction.quantity || 0;
          const unitPriceHT = transaction.unitPriceHT || 0;
          const totalAmountTTC = transaction.totalAmountTTC || 0;
          const transactionDate = transaction.transactionDate ? formatDate(transaction.transactionDate) : "-";
          const transactionStatus = transaction.status || "active";
          const transactionType = transaction.type || (transaction.sourceType === "SALE" ? "Vente rapide" : "Commande");

          const getStatusLabel = (status) => {
            switch (status) {
              case "active":
                return "Actif";
              case "cancelled":
                return "Annulé";
              case "returned":
                return "Retourné";
              default:
                return "Actif";
            }
          };

          return (
            <SaleRow key={transaction.id || transaction.transactionItemId} $status={transactionStatus}>
              {/* Type Column */}
              <div>
                <span
                  title={transaction.sourceType === "SALE" ? "Transaction de vente rapide (un seul produit)" : "Transaction de commande (plusieurs produits)"}
                  style={{
                    display: "inline-block",
                    padding: "4px 8px",
                    borderRadius: "4px",
                    fontSize: "12px",
                    fontWeight: "600",
                    backgroundColor: transaction.sourceType === "SALE" ? "#e3f2fd" : "#f3e5f5",
                    color: transaction.sourceType === "SALE" ? "#1976d2" : "#7b1fa2",
                  }}
                >
                  {transactionType}
                </span>
              </div>
              {/* Product Column */}
              <div>
                <ProductName>{productName}</ProductName>
              </div>
              {/* Quantity Column */}
              <SaleDetail>
                <DetailLabel>Quantité:</DetailLabel>
                <DetailValue>{quantity}</DetailValue>
              </SaleDetail>
              {/* Unit Price Column */}
              <SaleDetail>
                <DetailLabel>Prix unitaire HT:</DetailLabel>
                <DetailValue>{formatCurrencyValue(unitPriceHT)} {getCurrencySymbol()}</DetailValue>
              </SaleDetail>
              {/* Total Amount Column */}
              <SaleDetail>
                <DetailLabel>Montant TTC:</DetailLabel>
                <TotalAmount>{formatCurrencyValue(totalAmountTTC)} {getCurrencySymbol()}</TotalAmount>
              </SaleDetail>
              {/* Date Column */}
              <SaleDetail>
                <DetailLabel>Date:</DetailLabel>
                <DetailValue>{transactionDate}</DetailValue>
              </SaleDetail>
              {/* Status Column */}
              <SaleDetail>
                <DetailLabel>Statut:</DetailLabel>
                <StatusBadge $status={transactionStatus}>
                  {getStatusLabel(transactionStatus)}
                </StatusBadge>
              </SaleDetail>
            </SaleRow>
          );
        })}
      </SalesList>
      {pagination && pagination.totalPages > 1 && (
        <Pagination
          currentPage={pagination.page}
          totalPages={pagination.totalPages}
          totalItems={pagination.total}
          itemsPerPage={pagination.limit}
        />
      )}
    </PageContainer>
  );
}

