/**
 * Guarantee Card Component
 *
 * Displays a single guarantee document with warranty information.
 * Used in guarantee lists and invoice details.
 */

"use client";

import styled from "styled-components";
import { fadeIn, smoothTransition } from "@/components/motion";
import { Shield, Calendar, Printer, ExternalLink } from "lucide-react";

const Card = styled.div`
  background-color: ${(props) => props.theme.colors.surface};
  border: 1px solid ${(props) => props.theme.colors.border};
  border-radius: ${(props) => props.theme.borderRadius.lg};
  padding: ${(props) => props.theme.spacing.lg};
  box-shadow: ${(props) => props.theme.shadows.card};
  ${fadeIn}
  ${smoothTransition("all")}
  
  &:hover {
    box-shadow: ${(props) => props.theme.shadows.cardHover};
    border-color: ${(props) => props.theme.colors.primary};
  }
`;

const CardHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: ${(props) => props.theme.spacing.md};
  padding-bottom: ${(props) => props.theme.spacing.md};
  border-bottom: 1px solid ${(props) => props.theme.colors.borderLight};
`;

const GuaranteeInfo = styled.div`
  display: flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.sm};
`;

const ShieldIcon = styled.div`
  width: 40px;
  height: 40px;
  border-radius: ${(props) => props.theme.borderRadius.md};
  background: linear-gradient(135deg, #2563eb 0%, #1e40af 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
`;

const GuaranteeNumber = styled.div`
  font-size: ${(props) => props.theme.typography.fontSize.lg};
  font-weight: ${(props) => props.theme.typography.fontWeight.bold};
  color: ${(props) => props.theme.colors.foreground};
`;

const GuaranteeDate = styled.div`
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  color: ${(props) => props.theme.colors.textMuted};
`;

const StatusBadge = styled.span`
  padding: ${(props) => props.theme.spacing.xs} ${(props) => props.theme.spacing.sm};
  border-radius: ${(props) => props.theme.borderRadius.full};
  font-size: ${(props) => props.theme.typography.fontSize.xs};
  font-weight: ${(props) => props.theme.typography.fontWeight.semibold};
  text-transform: uppercase;
  
  ${(props) => {
    switch (props.$status) {
      case "active":
        return `
          background-color: ${props.theme.colors.success}20;
          color: ${props.theme.colors.success};
        `;
      case "claimed":
        return `
          background-color: ${props.theme.colors.warning}20;
          color: ${props.theme.colors.warning};
        `;
      case "expired":
        return `
          background-color: ${props.theme.colors.error}20;
          color: ${props.theme.colors.error};
        `;
      default:
        return `
          background-color: ${props.theme.colors.textMuted}20;
          color: ${props.theme.colors.textMuted};
        `;
    }
  }}
`;

const ItemsList = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${(props) => props.theme.spacing.sm};
  margin-bottom: ${(props) => props.theme.spacing.md};
`;

const ItemCard = styled.div`
  padding: ${(props) => props.theme.spacing.md};
  background-color: ${(props) => props.theme.colors.elevation2};
  border-radius: ${(props) => props.theme.borderRadius.md};
  border-left: 3px solid ${(props) => props.theme.colors.primary};
`;

const ItemHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: ${(props) => props.theme.spacing.xs};
`;

const ProductReference = styled.span`
  font-family: 'Consolas', 'Courier New', monospace;
  font-weight: ${(props) => props.theme.typography.fontWeight.bold};
  color: ${(props) => props.theme.colors.foreground};
  background-color: ${(props) => props.theme.colors.border};
  padding: 2px 8px;
  border-radius: ${(props) => props.theme.borderRadius.sm};
  font-size: ${(props) => props.theme.typography.fontSize.sm};
`;

const ProductName = styled.div`
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  color: ${(props) => props.theme.colors.textMuted};
  margin-top: ${(props) => props.theme.spacing.xs};
`;

const WarrantyDetails = styled.div`
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: ${(props) => props.theme.spacing.sm};
  margin-top: ${(props) => props.theme.spacing.sm};
`;

const DetailItem = styled.div`
  font-size: ${(props) => props.theme.typography.fontSize.xs};
  color: ${(props) => props.theme.colors.textMuted};
  
  strong {
    color: ${(props) => props.theme.colors.foreground};
    display: block;
    margin-bottom: 2px;
  }
`;

const SerialNumber = styled.span`
  font-family: 'Consolas', 'Courier New', monospace;
  background-color: ${(props) => props.theme.colors.info}20;
  color: ${(props) => props.theme.colors.info};
  padding: 2px 6px;
  border-radius: ${(props) => props.theme.borderRadius.sm};
`;

const CardActions = styled.div`
  display: flex;
  gap: ${(props) => props.theme.spacing.sm};
  padding-top: ${(props) => props.theme.spacing.md};
  border-top: 1px solid ${(props) => props.theme.colors.borderLight};
`;

const ActionButton = styled.button`
  display: flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.xs};
  padding: ${(props) => props.theme.spacing.sm} ${(props) => props.theme.spacing.md};
  border-radius: ${(props) => props.theme.borderRadius.md};
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  font-weight: ${(props) => props.theme.typography.fontWeight.medium};
  cursor: pointer;
  ${smoothTransition("all")}
  
  ${(props) =>
    props.$primary
      ? `
    background-color: ${props.theme.colors.primary};
    color: white;
    border: none;
    
    &:hover {
      background-color: ${props.theme.colors.primaryHover};
    }
  `
      : `
    background-color: transparent;
    color: ${props.theme.colors.textMuted};
    border: 1px solid ${props.theme.colors.border};
    
    &:hover {
      background-color: ${props.theme.colors.elevation2};
      color: ${props.theme.colors.foreground};
    }
  `}
`;

function formatDate(dateString) {
  if (!dateString) return "-";
  return new Date(dateString).toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function getStatusLabel(status) {
  const labels = {
    active: "Actif",
    claimed: "Réclamé",
    expired: "Expiré",
    cancelled: "Annulé",
  };
  return labels[status] || status;
}

export default function GuaranteeCard({ guarantee, onPrint, onView }) {
  if (!guarantee) return null;

  const handlePrint = () => {
    if (onPrint) {
      onPrint(guarantee);
    } else {
      window.open(`/guarantee/${guarantee._id}/print`, "_blank");
    }
  };

  const handleView = () => {
    if (onView) {
      onView(guarantee);
    }
  };

  return (
    <Card>
      <CardHeader>
        <GuaranteeInfo>
          <ShieldIcon>
            <Shield size={20} />
          </ShieldIcon>
          <div>
            <GuaranteeNumber>{guarantee.guaranteeNumber}</GuaranteeNumber>
            <GuaranteeDate>
              <Calendar size={12} style={{ marginRight: 4, verticalAlign: "middle" }} />
              {formatDate(guarantee.createdAt)}
            </GuaranteeDate>
          </div>
        </GuaranteeInfo>
        <StatusBadge $status={guarantee.status}>
          {getStatusLabel(guarantee.status)}
        </StatusBadge>
      </CardHeader>

      <ItemsList>
        {guarantee.items?.map((item, index) => (
          <ItemCard key={index}>
            <ItemHeader>
              {item.productSnapshot?.reference && (
                <ProductReference>{item.productSnapshot.reference}</ProductReference>
              )}
              <span style={{ fontSize: "12px", color: "#6b7280" }}>
                Qté: {item.quantity}
              </span>
            </ItemHeader>
            <ProductName>
              {item.productSnapshot?.designation || item.productSnapshot?.name}
            </ProductName>
            <WarrantyDetails>
              <DetailItem>
                <strong>Durée</strong>
                {item.warranty?.durationMonths} mois
              </DetailItem>
              <DetailItem>
                <strong>Début</strong>
                {formatDate(item.warranty?.startDate)}
              </DetailItem>
              <DetailItem>
                <strong>Expiration</strong>
                {formatDate(item.warranty?.expirationDate)}
              </DetailItem>
              {item.warranty?.serialNumber && (
                <DetailItem>
                  <strong>N° Série</strong>
                  <SerialNumber>{item.warranty.serialNumber}</SerialNumber>
                </DetailItem>
              )}
            </WarrantyDetails>
          </ItemCard>
        ))}
      </ItemsList>

      <CardActions>
        <ActionButton $primary onClick={handlePrint}>
          <Printer size={16} />
          Imprimer
        </ActionButton>
        {onView && (
          <ActionButton onClick={handleView}>
            <ExternalLink size={16} />
            Détails
          </ActionButton>
        )}
      </CardActions>
    </Card>
  );
}
