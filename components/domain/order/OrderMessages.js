/**
 * OrderMessages Component
 *
 * Client Component for displaying success and error messages.
 * Shows order confirmation details or validation errors.
 */

"use client";

import styled from "styled-components";
import { AppIcon } from "@/components/ui/icon";

// POS: Compact messages container
const MessagesContainer = styled.div`
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: ${(props) => props.theme.spacing.xs};
  flex-shrink: 0;
`;

const MessageBanner = styled.div`
  padding: ${(props) => props.theme.spacing.xs} ${(props) => props.theme.spacing.sm};
  border-radius: ${(props) => props.theme.borderRadius.sm};
  display: flex;
  align-items: flex-start;
  gap: ${(props) => props.theme.spacing.xs};
  border: 1px solid
    ${(props) =>
      props.$type === "error"
        ? props.theme.colors.error
        : props.theme.colors.success};
  background-color: ${(props) =>
    props.$type === "error"
      ? props.theme.colors.errorLight
      : props.theme.colors.successLight};
`;

const MessageContent = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: ${(props) => props.theme.spacing.xs};
`;

const MessageTitle = styled.div`
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  font-weight: ${(props) => props.theme.typography.fontWeight.semibold};
  color: ${(props) =>
    props.$type === "error"
      ? props.theme.colors.error
      : props.theme.colors.success};
`;

const MessageText = styled.div`
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  color: ${(props) => props.theme.colors.foreground};
`;

const ErrorDetails = styled.div`
  margin-top: ${(props) => props.theme.spacing.sm};
  padding: ${(props) => props.theme.spacing.sm};
  background-color: ${(props) => props.theme.colors.surface};
  border-radius: ${(props) => props.theme.borderRadius.sm};
  font-size: ${(props) => props.theme.typography.fontSize.xs};
  color: ${(props) => props.theme.colors.foregroundSecondary};
`;

const SuccessDetails = styled.div`
  margin-top: ${(props) => props.theme.spacing.sm};
  display: flex;
  flex-direction: column;
  gap: ${(props) => props.theme.spacing.xs};
  font-size: ${(props) => props.theme.typography.fontSize.sm};
`;

const DetailRow = styled.div`
  display: flex;
  justify-content: space-between;
  padding: ${(props) => props.theme.spacing.xs} 0;
  border-bottom: 1px solid ${(props) => props.theme.colors.border};

  &:last-child {
    border-bottom: none;
  }
`;

const DetailLabel = styled.span`
  color: ${(props) => props.theme.colors.foregroundSecondary};
`;

const DetailValue = styled.span`
  font-weight: ${(props) => props.theme.typography.fontWeight.medium};
  color: ${(props) => props.theme.colors.foreground};
`;

/**
 * OrderMessages Component
 * @param {Object} props
 * @param {string} props.errorMessage - Error message to display
 * @param {Object} props.errorDetails - Error details: { stockErrors, priceErrors }
 * @param {Object} props.successData - Success data: { orderId, orderNumber, invoiceNumber, totals }
 */
export default function OrderMessages({
  errorMessage = null,
  errorDetails = null,
  successData = null,
}) {
  return (
    <MessagesContainer>
      {errorMessage && (
        <MessageBanner $type="error">
          <AppIcon name="alert-circle" size="md" color="error" />
          <MessageContent>
            <MessageTitle $type="error">Erreur</MessageTitle>
            <MessageText>{errorMessage}</MessageText>
            {errorDetails && (
              <ErrorDetails>
                {errorDetails.stockErrors && errorDetails.stockErrors.length > 0 && (
                  <div>
                    <strong>Problèmes de stock:</strong>
                    <ul style={{ marginTop: "4px", paddingLeft: "20px" }}>
                      {errorDetails.stockErrors.map((error, idx) => (
                        <li key={idx}>
                          {error.productName}: Stock disponible: {error.availableStock}, Demandé: {error.requestedQuantity}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {errorDetails.priceErrors && errorDetails.priceErrors.length > 0 && (
                  <div style={{ marginTop: "8px" }}>
                    <strong>Problèmes de prix:</strong>
                    <ul style={{ marginTop: "4px", paddingLeft: "20px" }}>
                      {errorDetails.priceErrors.map((error, idx) => (
                        <li key={idx}>
                          {error.productName}: {error.error}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </ErrorDetails>
            )}
          </MessageContent>
        </MessageBanner>
      )}

      {successData && (
        <MessageBanner $type="success">
          <AppIcon name="success" size="md" color="success" />
          <MessageContent>
            <MessageTitle $type="success">Commande créée avec succès</MessageTitle>
            <SuccessDetails>
              {successData.orderNumber && (
                <DetailRow>
                  <DetailLabel>Numéro de commande:</DetailLabel>
                  <DetailValue>{successData.orderNumber}</DetailValue>
                </DetailRow>
              )}
              {successData.invoiceNumber && (
                <DetailRow>
                  <DetailLabel>Numéro de facture:</DetailLabel>
                  <DetailValue>{successData.invoiceNumber}</DetailValue>
                </DetailRow>
              )}
              {successData.totals && (
                <>
                  <DetailRow>
                    <DetailLabel>Total HT:</DetailLabel>
                    <DetailValue>
                      {successData.totals.subtotalHT?.toLocaleString() || 0} MAD
                    </DetailValue>
                  </DetailRow>
                  <DetailRow>
                    <DetailLabel>Total TVA:</DetailLabel>
                    <DetailValue>
                      {successData.totals.totalTvaAmount?.toLocaleString() || 0} MAD
                    </DetailValue>
                  </DetailRow>
                  <DetailRow>
                    <DetailLabel>Total TTC:</DetailLabel>
                    <DetailValue>
                      {successData.totals.totalAmountTTC?.toLocaleString() || 0} MAD
                    </DetailValue>
                  </DetailRow>
                </>
              )}
            </SuccessDetails>
          </MessageContent>
        </MessageBanner>
      )}
    </MessagesContainer>
  );
}

