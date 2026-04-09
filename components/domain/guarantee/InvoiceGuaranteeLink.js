/**
 * Invoice Guarantee Link Component
 *
 * A compact component to show linked guarantees on invoice details.
 * Provides quick access to print guarantee documents.
 */

"use client";

import { useState, useEffect } from "react";
import styled from "styled-components";
import { smoothTransition } from "@/components/motion";
import {
  Shield,
  Printer,
  ExternalLink,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

const Container = styled.div`
  background-color: ${(props) => props.theme.colors.info}10;
  border: 1px solid ${(props) => props.theme.colors.info}30;
  border-radius: ${(props) => props.theme.borderRadius.lg};
  overflow: hidden;
`;

const Header = styled.button`
  width: 100%;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: ${(props) => props.theme.spacing.md};
  background: none;
  border: none;
  cursor: pointer;
  ${smoothTransition("background-color")}

  &:hover {
    background-color: ${(props) => props.theme.colors.info}15;
  }
`;

const HeaderLeft = styled.div`
  display: flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.sm};
`;

const ShieldIcon = styled.div`
  width: 32px;
  height: 32px;
  border-radius: ${(props) => props.theme.borderRadius.md};
  background: linear-gradient(135deg, #2563eb 0%, #1e40af 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
`;

const HeaderTitle = styled.span`
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  font-weight: ${(props) => props.theme.typography.fontWeight.semibold};
  color: ${(props) => props.theme.colors.foreground};
`;

const Badge = styled.span`
  background-color: ${(props) => props.theme.colors.primary};
  color: white;
  font-size: ${(props) => props.theme.typography.fontSize.xs};
  font-weight: ${(props) => props.theme.typography.fontWeight.bold};
  padding: 2px 8px;
  border-radius: ${(props) => props.theme.borderRadius.full};
`;

const Content = styled.div`
  padding: 0 ${(props) => props.theme.spacing.md}
    ${(props) => props.theme.spacing.md};
  display: ${(props) => (props.$expanded ? "block" : "none")};
`;

const GuaranteeItem = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: ${(props) => props.theme.spacing.sm};
  background-color: ${(props) => props.theme.colors.surface};
  border-radius: ${(props) => props.theme.borderRadius.md};
  margin-bottom: ${(props) => props.theme.spacing.xs};

  &:last-child {
    margin-bottom: 0;
  }
`;

const GuaranteeInfo = styled.div`
  display: flex;
  flex-direction: column;
`;

const GuaranteeNumber = styled.span`
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  font-weight: ${(props) => props.theme.typography.fontWeight.semibold};
  color: ${(props) => props.theme.colors.foreground};
`;

const GuaranteeStatus = styled.span`
  font-size: ${(props) => props.theme.typography.fontSize.xs};
  color: ${(props) => {
    switch (props.$status) {
      case "active":
        return props.theme.colors.success;
      case "expired":
        return props.theme.colors.error;
      case "claimed":
        return props.theme.colors.warning;
      default:
        return props.theme.colors.textMuted;
    }
  }};
`;

const Actions = styled.div`
  display: flex;
  gap: ${(props) => props.theme.spacing.xs};
`;

const ActionBtn = styled.button`
  width: 32px;
  height: 32px;
  border-radius: ${(props) => props.theme.borderRadius.md};
  border: 1px solid ${(props) => props.theme.colors.border};
  background-color: ${(props) => props.theme.colors.surface};
  color: ${(props) => props.theme.colors.textMuted};
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  ${smoothTransition("all")}

  &:hover {
    background-color: ${(props) => props.theme.colors.primary};
    border-color: ${(props) => props.theme.colors.primary};
    color: white;
  }
`;

function getStatusLabel(status) {
  const labels = {
    active: "Actif",
    claimed: "Réclamé",
    expired: "Expiré",
    cancelled: "Annulé",
  };
  return labels[status] || status;
}

export default function InvoiceGuaranteeLink({ invoiceId }) {
  const [guarantees, setGuarantees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    async function fetchGuarantees() {
      if (!invoiceId) return;

      try {
        const response = await fetch(`/api/guarantees/by-invoice/${invoiceId}`);
        if (response.ok) {
          const data = await response.json();
          setGuarantees(data.data || []);
        }
      } catch (err) {
        console.error("Failed to fetch guarantees:", err);
      } finally {
        setLoading(false);
      }
    }

    fetchGuarantees();
  }, [invoiceId]);

  if (loading) {
    return null;
  }

  if (guarantees.length === 0) {
    return null;
  }

  const handlePrint = (guarantee) => {
    window.open(`/api/guarantees/${guarantee._id}/html`, "_blank");
  };

  const handleView = (guarantee) => {
    window.open(`/dashboard/guarantees/${guarantee._id}`, "_blank");
  };

  return (
    <Container>
      <Header onClick={() => setExpanded(!expanded)}>
        <HeaderLeft>
          <ShieldIcon>
            <Shield size={16} />
          </ShieldIcon>
          <HeaderTitle>Bons de Garantie</HeaderTitle>
          <Badge>{guarantees.length}</Badge>
        </HeaderLeft>
        {expanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
      </Header>

      <Content $expanded={expanded}>
        {guarantees.map((guarantee) => (
          <GuaranteeItem key={guarantee._id}>
            <GuaranteeInfo>
              <GuaranteeNumber>{guarantee.guaranteeNumber}</GuaranteeNumber>
              <GuaranteeStatus $status={guarantee.status}>
                {getStatusLabel(guarantee.status)}
              </GuaranteeStatus>
            </GuaranteeInfo>
            <Actions>
              <ActionBtn
                onClick={() => handlePrint(guarantee)}
                title="Imprimer"
              >
                <Printer size={16} />
              </ActionBtn>
              <ActionBtn
                onClick={() => handleView(guarantee)}
                title="Voir détails"
              >
                <ExternalLink size={16} />
              </ActionBtn>
            </Actions>
          </GuaranteeItem>
        ))}
      </Content>
    </Container>
  );
}
