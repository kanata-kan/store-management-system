/**
 * SaleSuccessMessage Component
 *
 * Client Component for displaying success message after sale with quick actions.
 * Displays as a modal overlay in the center of the screen for maximum visibility.
 * Pure UI component - no business logic, no API calls.
 */

"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import styled from "styled-components";
import { Button, AppIcon } from "@/components/ui";
import {
  formatCurrencyValue,
  getCurrencySymbol,
} from "@/lib/utils/currencyConfig.js";
import { fadeIn, slideUp } from "@/components/motion";
import { requestInvoicePrint } from "@/lib/services/PrintService";

const ModalOverlay = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: ${(props) => props.theme.colors.overlay};
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: ${(props) => props.theme.spacing.md};
  ${fadeIn}
`;

const MessageContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${(props) => props.theme.spacing.lg};
  padding: ${(props) => props.theme.spacing.xl};
  background: linear-gradient(
    135deg,
    ${(props) => props.theme.colors.successLight}20 0%,
    ${(props) => props.theme.colors.surface} 100%
  );
  border: 2px solid ${(props) => props.theme.colors.success};
  border-radius: ${(props) => props.theme.borderRadius.lg};
  box-shadow: ${(props) =>
    props.theme.shadows.modal || props.theme.shadows.card};
  max-width: 500px;
  width: 100%;
  max-height: 90vh;
  overflow-y: auto;
  position: relative;
  ${slideUp}

  &::before {
    content: "";
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 3px;
    background: linear-gradient(
      to right,
      ${(props) => props.theme.colors.success},
      ${(props) => props.theme.colors.primary}
    );
    border-radius: ${(props) => props.theme.borderRadius.lg}
      ${(props) => props.theme.borderRadius.lg} 0 0;
  }

  /* Mobile-first: Adjust padding and width */
  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    padding: ${(props) => props.theme.spacing.lg};
    max-width: 100%;
    max-height: 85vh;
  }
`;

const MessageHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: ${(props) => props.theme.spacing.md};
`;

const MessageContent = styled.div`
  display: flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.md};
  flex: 1;
`;

const MessageText = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${(props) => props.theme.spacing.xs};
`;

const MessageTitle = styled.span`
  font-size: ${(props) => props.theme.typography.fontSize.lg};
  font-weight: ${(props) => props.theme.typography.fontWeight.semibold};
  color: ${(props) => props.theme.colors.foreground};
`;

const MessageDetails = styled.div`
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  color: ${(props) => props.theme.colors.foregroundSecondary};
`;

const InvoiceInfo = styled.div`
  padding: ${(props) => props.theme.spacing.md};
  background-color: ${(props) => props.theme.colors.primaryLight};
  border-radius: ${(props) => props.theme.borderRadius.md};
  font-size: ${(props) => props.theme.typography.fontSize.sm};
`;

const InvoiceNumber = styled.div`
  font-weight: ${(props) => props.theme.typography.fontWeight.semibold};
  color: ${(props) => props.theme.colors.primary};
  margin-bottom: ${(props) => props.theme.spacing.xs};
`;

const TotalAmount = styled.div`
  font-size: ${(props) => props.theme.typography.fontSize.base};
  color: ${(props) => props.theme.colors.foreground};
`;

const ActionsContainer = styled.div`
  display: flex;
  gap: ${(props) => props.theme.spacing.md};
  flex-wrap: wrap;

  /* Mobile-first: Stack buttons vertically */
  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    flex-direction: column;
    gap: ${(props) => props.theme.spacing.sm};
  }
`;

const PrimaryAction = styled(Button)`
  flex: 1;
  min-width: 200px;
  min-height: 48px; /* Touch-friendly */

  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    width: 100%;
    min-width: auto;
    min-height: 52px; /* Extra large for mobile */
  }
`;

const SecondaryAction = styled(Button)`
  flex: 1;
  min-width: 200px;
  min-height: 48px; /* Touch-friendly */

  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    width: 100%;
    min-width: auto;
    min-height: 52px; /* Extra large for mobile */
  }
`;

const DismissButton = styled(Button)`
  flex-shrink: 0;
  min-width: auto;
  padding: ${(props) => props.theme.spacing.xs};
`;

/**
 * SaleSuccessMessage Component
 * @param {Object} props
 * @param {string} props.message - Success message to display (French)
 * @param {Function} props.onDismiss - Dismiss handler: () => void
 * @param {string} props.invoiceNumber - Invoice number (optional)
 * @param {number} props.totalAmount - Total amount (optional)
 * @param {string} props.invoiceId - Invoice ID for printing (optional)
 * @param {Function} props.onPrintInvoice - Print invoice handler: (invoiceId) => void (optional)
 * @param {Function} props.onNewSale - New sale handler: () => void (optional)
 */
export default function SaleSuccessMessage({
  message,
  onDismiss,
  invoiceNumber = null,
  totalAmount = null,
  invoiceId = null,
  onPrintInvoice = null,
  onNewSale = null,
}) {
  // Prevent body scroll when modal is open
  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "unset";
    };
  }, []);

  const handlePrintInvoice = async () => {
    if (invoiceId && onPrintInvoice) {
      onPrintInvoice(invoiceId);
    } else if (invoiceId) {
      // Use PrintService (handles both Electron and Browser)
      const result = await requestInvoicePrint(invoiceId);
      if (!result.success) {
        console.error("Print error:", result.error);
      }
    }
  };

  const handleNewSale = () => {
    if (onNewSale) {
      onNewSale();
    }
    if (onDismiss) {
      onDismiss();
    }
  };

  const handleOverlayClick = (e) => {
    // Close modal only if clicking the overlay itself, not the content
    if (e.target === e.currentTarget) {
      onDismiss?.();
    }
  };

  const modalContent = (
    <ModalOverlay onClick={handleOverlayClick}>
      <MessageContainer role="alert" onClick={(e) => e.stopPropagation()}>
        <MessageHeader>
          <MessageContent>
            <AppIcon name="success" size="lg" color="success" />
            <MessageText>
              <MessageTitle>✅ Vente enregistrée avec succès!</MessageTitle>
              <MessageDetails>{message}</MessageDetails>
            </MessageText>
          </MessageContent>
          <DismissButton
            variant="ghost"
            size="sm"
            onClick={onDismiss}
            type="button"
            aria-label="Fermer"
          >
            <AppIcon name="close" size="sm" color="foreground" />
          </DismissButton>
        </MessageHeader>

        {invoiceNumber && (
          <InvoiceInfo>
            <InvoiceNumber>Facture: {invoiceNumber}</InvoiceNumber>
            {totalAmount && (
              <TotalAmount>
                Montant total: {formatCurrencyValue(totalAmount)}{" "}
                {getCurrencySymbol()}
              </TotalAmount>
            )}
          </InvoiceInfo>
        )}

        <ActionsContainer>
          {invoiceId && (
            <PrimaryAction
              variant="primary"
              size="lg"
              onClick={handlePrintInvoice}
              type="button"
            >
              <AppIcon name="printer" size="sm" color="surface" />
              Imprimer la facture
            </PrimaryAction>
          )}
          <SecondaryAction
            variant="secondary"
            size="lg"
            onClick={handleNewSale}
            type="button"
          >
            <AppIcon name="plus" size="sm" color="foreground" />
            Nouvelle vente
          </SecondaryAction>
        </ActionsContainer>
      </MessageContainer>
    </ModalOverlay>
  );

  // Use createPortal to render modal at document.body level for proper z-index stacking
  if (typeof window !== "undefined") {
    return createPortal(modalContent, document.body);
  }

  return null;
}
