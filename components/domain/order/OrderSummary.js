/**
 * OrderSummary Component
 *
 * Client Component for displaying order totals.
 * Calculates and displays subtotal HT, total TVA, and total TTC.
 */

"use client";

import styled from "styled-components";
import { formatCurrencyValue, getCurrencySymbol } from "@/lib/utils/currencyConfig.js";

// POS: Compact summary container - all totals in one place
const SummaryContainer = styled.div`
  width: 100%;
  background: ${(props) => props.theme.colors.surface};
  border: 2px solid ${(props) => props.theme.colors.primary};
  border-radius: ${(props) => props.theme.borderRadius.md};
  padding: ${(props) => props.theme.spacing.md};
  display: flex;
  flex-direction: column;
  gap: ${(props) => props.theme.spacing.sm};
  
  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    padding: ${(props) => props.theme.spacing.sm};
  }
`;

const SummaryTitle = styled.h3`
  font-size: ${(props) => props.theme.typography.fontSize.base};
  font-weight: ${(props) => props.theme.typography.fontWeight.bold};
  color: ${(props) => props.theme.colors.foreground};
  margin: 0 0 ${(props) => props.theme.spacing.xs} 0;
  padding-bottom: ${(props) => props.theme.spacing.xs};
  border-bottom: 1px solid ${(props) => props.theme.colors.border};
`;

const SummaryRow = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: ${(props) => props.theme.spacing.xs} 0;
  font-variant-numeric: tabular-nums;
`;

const SummaryLabel = styled.span`
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  font-weight: ${(props) => props.theme.typography.fontWeight.medium};
  color: ${(props) => props.theme.colors.foregroundSecondary};
`;

const SummaryValue = styled.span`
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  font-weight: ${(props) => props.theme.typography.fontWeight.semibold};
  color: ${(props) => props.theme.colors.foreground};
`;

const TotalRow = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: ${(props) => props.theme.spacing.sm} 0;
  margin-top: ${(props) => props.theme.spacing.xs};
  padding-top: ${(props) => props.theme.spacing.sm};
  border-top: 2px solid ${(props) => props.theme.colors.primary};
`;

const TotalLabel = styled.span`
  font-size: ${(props) => props.theme.typography.fontSize.base};
  font-weight: ${(props) => props.theme.typography.fontWeight.bold};
  color: ${(props) => props.theme.colors.foreground};
`;

const TotalValue = styled.span`
  font-size: ${(props) => props.theme.typography.fontSize.xl};
  font-weight: ${(props) => props.theme.typography.fontWeight.bold};
  color: ${(props) => props.theme.colors.primary};
  font-variant-numeric: tabular-nums;
  
  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    font-size: ${(props) => props.theme.typography.fontSize.lg};
  }
`;

/**
 * OrderSummary Component
 * @param {Object} props
 * @param {Array} props.items - Array of cart items: { quantity, priceHT, tvaRate }
 */
export default function OrderSummary({ items = [] }) {
  // Calculate totals
  const subtotalHT = items.reduce((sum, item) => {
    return sum + (item.quantity || 0) * (item.priceHT || 0);
  }, 0);

  const totalTvaAmount = items.reduce((sum, item) => {
    return sum + (item.quantity || 0) * (item.priceHT || 0) * (item.tvaRate || 0);
  }, 0);

  const totalTTC = subtotalHT + totalTvaAmount;

  return (
    <SummaryContainer>
      <SummaryTitle>Résumé</SummaryTitle>

      <SummaryRow>
        <SummaryLabel>Sous-total HT</SummaryLabel>
        <SummaryValue>
          {formatCurrencyValue(subtotalHT)} {getCurrencySymbol()}
        </SummaryValue>
      </SummaryRow>

      {totalTvaAmount > 0 && (
        <SummaryRow>
          <SummaryLabel>TVA (20%)</SummaryLabel>
          <SummaryValue>
            {formatCurrencyValue(totalTvaAmount)} {getCurrencySymbol()}
          </SummaryValue>
        </SummaryRow>
      )}

      <TotalRow>
        <TotalLabel>Total {totalTvaAmount > 0 ? 'TTC' : 'HT'}</TotalLabel>
        <TotalValue>
          {formatCurrencyValue(totalTTC)} {getCurrencySymbol()}
        </TotalValue>
      </TotalRow>
    </SummaryContainer>
  );
}

