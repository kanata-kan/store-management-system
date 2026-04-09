/**
 * OrderActions Component
 *
 * Client Component for order action buttons.
 * Handles confirm, clear cart, and new order actions.
 */

"use client";

import styled from "styled-components";
import Button from "@/components/ui/button/Button.js";

// POS: Thin sticky footer - minimal padding, always visible without covering content
const ActionsContainer = styled.div`
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  width: 100%;
  display: flex;
  gap: ${(props) => props.theme.spacing.xs};
  padding: ${(props) => props.theme.spacing.xs} ${(props) => props.theme.spacing.md};
  background-color: ${(props) => props.theme.colors.surface};
  border-top: 1px solid ${(props) => props.theme.colors.border};
  box-shadow: 0 -1px 4px rgba(0, 0, 0, 0.08);
  z-index: 100;
  flex-shrink: 0;
  
  /* Account for bottom navigation on mobile */
  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    bottom: 64px; /* Above bottom nav */
    padding: ${(props) => props.theme.spacing.xs} ${(props) => props.theme.spacing.sm};
    padding-bottom: calc(${(props) => props.theme.spacing.xs} + env(safe-area-inset-bottom, 0px));
  }
`;

const ActionButton = styled(Button)`
  flex: 1;
  min-width: 120px;
  height: 40px; /* Compact height for thin footer */
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  
  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    min-height: 44px; /* Touch-friendly but still compact */
    font-size: ${(props) => props.theme.typography.fontSize.base};
  }
`;

/**
 * OrderActions Component
 * @param {Object} props
 * @param {Function} props.onConfirm - Called when "Confirm Order" is clicked
 * @param {Function} props.onClearCart - Called when "Clear Cart" is clicked
 * @param {Function} props.onNewOrder - Called when "New Order" is clicked
 * @param {boolean} props.isSubmitting - Whether order is being submitted
 * @param {boolean} props.canSubmit - Whether order can be submitted
 * @param {string} props.uiState - Current UI state: "EMPTY" | "IN_PROGRESS" | "SUBMITTING" | "CONFIRMED" | "ERROR"
 */
export default function OrderActions({
  onConfirm,
  onClearCart,
  onNewOrder,
  isSubmitting = false,
  canSubmit = false,
  uiState = "EMPTY",
}) {
  const showNewOrder = uiState === "CONFIRMED";
  const showClearCart = uiState === "IN_PROGRESS" || uiState === "ERROR";
  const showConfirm = uiState === "IN_PROGRESS" || uiState === "ERROR";

  return (
    <ActionsContainer>
      {showConfirm && (
        <ActionButton
          variant="primary"
          size="lg"
          onClick={onConfirm}
          disabled={!canSubmit || isSubmitting}
          loading={isSubmitting}
        >
          {isSubmitting ? "Traitement..." : "Confirmer la commande"}
        </ActionButton>
      )}

      {showClearCart && (
        <ActionButton
          variant="secondary"
          size="lg"
          onClick={onClearCart}
          disabled={isSubmitting}
        >
          Vider le panier
        </ActionButton>
      )}

      {showNewOrder && (
        <ActionButton
          variant="primary"
          size="lg"
          onClick={onNewOrder}
        >
          Nouvelle commande
        </ActionButton>
      )}
    </ActionsContainer>
  );
}

