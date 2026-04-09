/**
 * Guarantee Detail Client Component
 *
 * Enterprise-grade detail view for a single guarantee document.
 * Shows complete warranty information with professional styling.
 */

"use client";

import { navigate } from "@/lib/navigation";
import styled from "styled-components";
import { fadeIn, smoothTransition } from "@/components/motion";
import { requestGuaranteePrint } from "@/lib/services/PrintService";
import {
  Shield,
  ArrowLeft,
  Printer,
  Calendar,
  Clock,
  User,
  Package,
  CheckCircle,
  AlertTriangle,
  XCircle,
  FileText,
} from "lucide-react";

// =============================================================================
// STYLED COMPONENTS
// =============================================================================

const PageContainer = styled.div`
  ${fadeIn}
  max-width: 900px;
  margin: 0 auto;
`;

const BackButton = styled.button`
  display: inline-flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.xs};
  padding: ${(props) => props.theme.spacing.sm}
    ${(props) => props.theme.spacing.md};
  background: none;
  border: 1px solid ${(props) => props.theme.colors.border};
  border-radius: ${(props) => props.theme.borderRadius.md};
  color: ${(props) => props.theme.colors.textMuted};
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  cursor: pointer;
  margin-bottom: ${(props) => props.theme.spacing.lg};
  ${smoothTransition("all")}

  &:hover {
    background-color: ${(props) => props.theme.colors.elevation2};
    color: ${(props) => props.theme.colors.foreground};
  }
`;

const HeaderCard = styled.div`
  background: linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%);
  border-radius: ${(props) => props.theme.borderRadius.xl};
  padding: ${(props) => props.theme.spacing.xl};
  color: white;
  margin-bottom: ${(props) => props.theme.spacing.xl};
  position: relative;
  overflow: hidden;

  &::before {
    content: "";
    position: absolute;
    top: -50%;
    right: -20%;
    width: 300px;
    height: 300px;
    background: rgba(255, 255, 255, 0.1);
    border-radius: 50%;
  }
`;

const HeaderTop = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: ${(props) => props.theme.spacing.lg};
  position: relative;
  z-index: 1;
`;

const HeaderInfo = styled.div``;

const GuaranteeNumber = styled.h1`
  font-size: ${(props) => props.theme.typography.fontSize["2xl"]};
  font-weight: ${(props) => props.theme.typography.fontWeight.bold};
  margin: 0 0 ${(props) => props.theme.spacing.xs};
  display: flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.sm};
`;

const CreatedDate = styled.p`
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  opacity: 0.8;
  margin: 0;
  display: flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.xs};
`;

const PrintButton = styled.button`
  display: flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.sm};
  padding: ${(props) => props.theme.spacing.md}
    ${(props) => props.theme.spacing.lg};
  background-color: white;
  color: #1e3a8a;
  border: none;
  border-radius: ${(props) => props.theme.borderRadius.md};
  font-size: ${(props) => props.theme.typography.fontSize.base};
  font-weight: ${(props) => props.theme.typography.fontWeight.semibold};
  cursor: pointer;
  ${smoothTransition("all")}

  &:hover {
    transform: scale(1.02);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
  }
`;

const StatusRow = styled.div`
  display: flex;
  gap: ${(props) => props.theme.spacing.md};
  position: relative;
  z-index: 1;
`;

const StatusBadge = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  border-radius: ${(props) => props.theme.borderRadius.full};
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  font-weight: ${(props) => props.theme.typography.fontWeight.semibold};
  background-color: rgba(255, 255, 255, 0.2);
  backdrop-filter: blur(10px);
`;

// Info Sections
const SectionCard = styled.div`
  background-color: ${(props) => props.theme.colors.surface};
  border: 1px solid ${(props) => props.theme.colors.border};
  border-radius: ${(props) => props.theme.borderRadius.lg};
  margin-bottom: ${(props) => props.theme.spacing.lg};
  overflow: hidden;
`;

const SectionHeader = styled.div`
  display: flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.sm};
  padding: ${(props) => props.theme.spacing.lg};
  background-color: ${(props) => props.theme.colors.elevation2};
  border-bottom: 1px solid ${(props) => props.theme.colors.border};
`;

const SectionIcon = styled.div`
  width: 36px;
  height: 36px;
  border-radius: ${(props) => props.theme.borderRadius.md};
  background: linear-gradient(135deg, #2563eb 0%, #1e40af 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
`;

const SectionTitle = styled.h2`
  font-size: ${(props) => props.theme.typography.fontSize.lg};
  font-weight: ${(props) => props.theme.typography.fontWeight.semibold};
  color: ${(props) => props.theme.colors.foreground};
  margin: 0;
`;

const SectionBody = styled.div`
  padding: ${(props) => props.theme.spacing.lg};
`;

// Customer Info Grid
const InfoGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: ${(props) => props.theme.spacing.lg};
`;

const InfoItem = styled.div``;

const InfoLabel = styled.div`
  font-size: ${(props) => props.theme.typography.fontSize.xs};
  color: ${(props) => props.theme.colors.textMuted};
  text-transform: uppercase;
  letter-spacing: 0.05em;
  margin-bottom: ${(props) => props.theme.spacing.xs};
`;

const InfoValue = styled.div`
  font-size: ${(props) => props.theme.typography.fontSize.base};
  font-weight: ${(props) => props.theme.typography.fontWeight.medium};
  color: ${(props) => props.theme.colors.foreground};
`;

// Products Table
const ProductsTable = styled.table`
  width: 100%;
  border-collapse: collapse;
`;

const Th = styled.th`
  text-align: left;
  padding: ${(props) => props.theme.spacing.md};
  font-size: ${(props) => props.theme.typography.fontSize.xs};
  font-weight: ${(props) => props.theme.typography.fontWeight.semibold};
  color: ${(props) => props.theme.colors.textMuted};
  text-transform: uppercase;
  letter-spacing: 0.05em;
  background-color: ${(props) => props.theme.colors.elevation2};
  border-bottom: 1px solid ${(props) => props.theme.colors.border};
`;

const Tr = styled.tr`
  &:not(:last-child) {
    border-bottom: 1px solid ${(props) => props.theme.colors.borderLight};
  }
`;

const Td = styled.td`
  padding: ${(props) => props.theme.spacing.md};
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  color: ${(props) => props.theme.colors.foreground};
`;

const ProductRef = styled.span`
  font-family: "Consolas", "Courier New", monospace;
  background-color: ${(props) => props.theme.colors.primary}15;
  color: ${(props) => props.theme.colors.primary};
  padding: 2px 8px;
  border-radius: 4px;
  font-size: ${(props) => props.theme.typography.fontSize.xs};
`;

const SerialBadge = styled.span`
  font-family: "Consolas", "Courier New", monospace;
  background-color: ${(props) => props.theme.colors.info}15;
  color: ${(props) => props.theme.colors.info};
  padding: 4px 10px;
  border-radius: ${(props) => props.theme.borderRadius.md};
  font-size: ${(props) => props.theme.typography.fontSize.xs};
`;

const WarrantyStatusBadge = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 10px;
  border-radius: ${(props) => props.theme.borderRadius.full};
  font-size: ${(props) => props.theme.typography.fontSize.xs};
  font-weight: ${(props) => props.theme.typography.fontWeight.semibold};

  ${(props) => {
    switch (props.$status) {
      case "active":
        return `
          background-color: #22c55e15;
          color: #22c55e;
        `;
      case "expiring":
        return `
          background-color: #f59e0b15;
          color: #f59e0b;
        `;
      case "expired":
        return `
          background-color: #ef444415;
          color: #ef4444;
        `;
      case "cancelled":
        return `
          background-color: #6b728015;
          color: #6b7280;
        `;
      case "claimed":
        return `
          background-color: #8b5cf615;
          color: #8b5cf6;
        `;
      default:
        return `
          background-color: #6b728015;
          color: #6b7280;
        `;
    }
  }}
`;

// =============================================================================
// HELPER FUNCTIONS
// =============================================================================

function formatDate(dateString) {
  if (!dateString) return "-";
  return new Date(dateString).toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

/**
 * Compute EFFECTIVE status for a warranty item
 *
 * BUSINESS RULE:
 * - If parent guarantee.status is "cancelled" or "claimed" → use it directly
 * - Otherwise derive from expiration date
 *
 * @param {Date} expirationDate - Item expiration date
 * @param {string} guaranteeStatus - Parent guarantee status
 * @returns {Object} Status info with status, label, icon
 */
function getItemStatus(expirationDate, guaranteeStatus = "active") {
  // PRIMARY STATUS: cancelled or claimed takes precedence
  if (guaranteeStatus === "cancelled") {
    return { status: "cancelled", label: "Annulé", icon: XCircle };
  }
  if (guaranteeStatus === "claimed") {
    return { status: "claimed", label: "Réclamé", icon: Clock };
  }

  // DERIVED STATUS: Calculate from expiration date
  if (!expirationDate) {
    return { status: "unknown", label: "Inconnu", icon: Clock };
  }

  const now = new Date();
  const expiry = new Date(expirationDate);
  const diffDays = Math.ceil((expiry - now) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return { status: "expired", label: "Expiré", icon: XCircle };
  } else if (diffDays <= 30) {
    return {
      status: "expiring",
      label: `${diffDays}j restants`,
      icon: AlertTriangle,
    };
  } else {
    return { status: "active", label: "Actif", icon: CheckCircle };
  }
}

// =============================================================================
// MAIN COMPONENT
// =============================================================================

export default function GuaranteeDetailClient({ guarantee }) {
  if (!guarantee) return null;

  const handleBack = () => {
    navigate.to("/dashboard/guarantees");
  };

  const handlePrint = async () => {
    const result = await requestGuaranteePrint(guarantee._id);
    if (!result.success) {
      console.error("[Guarantee Print] Error:", result.error);
      alert(result.error || "Erreur lors de l'impression");
    }
  };

  const customer = guarantee.customerSnapshot;
  const isCompany = customer?.type === "COMPANY";

  return (
    <PageContainer>
      <BackButton onClick={handleBack}>
        <ArrowLeft size={16} />
        Retour aux garanties
      </BackButton>

      {/* Header Card */}
      <HeaderCard>
        <HeaderTop>
          <HeaderInfo>
            <GuaranteeNumber>
              <Shield size={28} />
              {guarantee.guaranteeNumber}
            </GuaranteeNumber>
            <CreatedDate>
              <Calendar size={14} />
              Créé le {formatDate(guarantee.createdAt)}
            </CreatedDate>
          </HeaderInfo>
          <PrintButton onClick={handlePrint}>
            <Printer size={18} />
            Imprimer le bon
          </PrintButton>
        </HeaderTop>
        <StatusRow>
          <StatusBadge>
            <FileText size={14} />
            Facture: {guarantee.invoiceNumber || "-"}
          </StatusBadge>
          <StatusBadge>
            <Package size={14} />
            {guarantee.items?.length || 0} produit(s)
          </StatusBadge>
        </StatusRow>
      </HeaderCard>

      {/* Customer Info */}
      {customer && (
        <SectionCard>
          <SectionHeader>
            <SectionIcon>
              <User size={18} />
            </SectionIcon>
            <SectionTitle>Informations Client</SectionTitle>
          </SectionHeader>
          <SectionBody>
            <InfoGrid>
              {isCompany ? (
                <>
                  <InfoItem>
                    <InfoLabel>Raison Sociale</InfoLabel>
                    <InfoValue>{customer.company?.name || "-"}</InfoValue>
                  </InfoItem>
                  <InfoItem>
                    <InfoLabel>Forme Juridique</InfoLabel>
                    <InfoValue>{customer.company?.legalForm || "-"}</InfoValue>
                  </InfoItem>
                  <InfoItem>
                    <InfoLabel>NIF</InfoLabel>
                    <InfoValue>{customer.company?.nif || "-"}</InfoValue>
                  </InfoItem>
                  <InfoItem>
                    <InfoLabel>RC</InfoLabel>
                    <InfoValue>{customer.company?.rc || "-"}</InfoValue>
                  </InfoItem>
                  <InfoItem>
                    <InfoLabel>Adresse</InfoLabel>
                    <InfoValue>{customer.company?.address || "-"}</InfoValue>
                  </InfoItem>
                </>
              ) : (
                <>
                  <InfoItem>
                    <InfoLabel>Nom Complet</InfoLabel>
                    <InfoValue>
                      {customer.person?.firstName} {customer.person?.lastName}
                    </InfoValue>
                  </InfoItem>
                  <InfoItem>
                    <InfoLabel>Téléphone</InfoLabel>
                    <InfoValue>{customer.person?.phone || "-"}</InfoValue>
                  </InfoItem>
                  <InfoItem>
                    <InfoLabel>Email</InfoLabel>
                    <InfoValue>{customer.person?.email || "-"}</InfoValue>
                  </InfoItem>
                  <InfoItem>
                    <InfoLabel>Adresse</InfoLabel>
                    <InfoValue>{customer.person?.address || "-"}</InfoValue>
                  </InfoItem>
                </>
              )}
            </InfoGrid>
          </SectionBody>
        </SectionCard>
      )}

      {/* Products with Warranty */}
      <SectionCard>
        <SectionHeader>
          <SectionIcon>
            <Shield size={18} />
          </SectionIcon>
          <SectionTitle>Produits sous Garantie</SectionTitle>
        </SectionHeader>
        <ProductsTable>
          <thead>
            <tr>
              <Th>Référence</Th>
              <Th>Désignation</Th>
              <Th>N° Série</Th>
              <Th>Durée</Th>
              <Th>Début</Th>
              <Th>Expiration</Th>
              <Th>Statut</Th>
            </tr>
          </thead>
          <tbody>
            {guarantee.items?.map((item, idx) => {
              // Pass parent guarantee status to respect cancelled/claimed
              const statusInfo = getItemStatus(
                item.warranty?.expirationDate,
                guarantee.status
              );
              const StatusIcon = statusInfo.icon;

              return (
                <Tr key={idx}>
                  <Td>
                    <ProductRef>
                      {item.productSnapshot?.reference || "-"}
                    </ProductRef>
                  </Td>
                  <Td>
                    {item.productSnapshot?.designation ||
                      item.productSnapshot?.name ||
                      "-"}
                  </Td>
                  <Td>
                    {item.warranty?.serialNumber ? (
                      <SerialBadge>{item.warranty.serialNumber}</SerialBadge>
                    ) : (
                      <span style={{ color: "#9ca3af" }}>-</span>
                    )}
                  </Td>
                  <Td>{item.warranty?.durationMonths || 0} mois</Td>
                  <Td>{formatDate(item.warranty?.startDate)}</Td>
                  <Td>{formatDate(item.warranty?.expirationDate)}</Td>
                  <Td>
                    <WarrantyStatusBadge $status={statusInfo.status}>
                      <StatusIcon size={12} />
                      {statusInfo.label}
                    </WarrantyStatusBadge>
                  </Td>
                </Tr>
              );
            })}
          </tbody>
        </ProductsTable>
      </SectionCard>
    </PageContainer>
  );
}
