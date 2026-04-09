/**
 * Invoices Page Client Component
 *
 * Enterprise-grade UI for invoice management.
 * Features professional stats cards, filters, and data table.
 * Design unified with Guarantees page.
 */

"use client";

import { useState, useCallback } from "react";
import { navigate } from "@/lib/navigation";
import styled from "styled-components";
import { fadeIn, smoothTransition } from "@/components/motion";
import {
  FileText,
  Filter,
  Clock,
  CheckCircle,
  AlertTriangle,
  XCircle,
  Printer,
  Eye,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  Download,
} from "lucide-react";
import InvoiceDetailModal from "./InvoiceDetailModal";
import { requestInvoicePrint } from "@/lib/services/PrintService";

// =============================================================================
// STYLED COMPONENTS - Enterprise Grade Design (unified with Guarantees)
// =============================================================================

const PageContainer = styled.div`
  ${fadeIn}
`;

const PageHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: ${(props) => props.theme.spacing.xl};
  flex-wrap: wrap;
  gap: ${(props) => props.theme.spacing.lg};
`;

const TitleSection = styled.div``;

const PageTitle = styled.h1`
  font-size: ${(props) => props.theme.typography.fontSize["2xl"]};
  font-weight: ${(props) => props.theme.typography.fontWeight.bold};
  color: ${(props) => props.theme.colors.foreground};
  margin: 0 0 ${(props) => props.theme.spacing.xs};
  display: flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.sm};
`;

const PageSubtitle = styled.p`
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  color: ${(props) => props.theme.colors.textMuted};
  margin: 0;
`;

const RefreshButton = styled.button`
  display: flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.xs};
  padding: ${(props) => props.theme.spacing.sm}
    ${(props) => props.theme.spacing.md};
  background-color: ${(props) => props.theme.colors.surface};
  border: 1px solid ${(props) => props.theme.colors.border};
  border-radius: ${(props) => props.theme.borderRadius.md};
  color: ${(props) => props.theme.colors.textMuted};
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  cursor: pointer;
  ${smoothTransition("all")}

  &:hover {
    background-color: ${(props) => props.theme.colors.elevation2};
    color: ${(props) => props.theme.colors.foreground};
  }
`;

// Stats Cards
const StatsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: ${(props) => props.theme.spacing.lg};
  margin-bottom: ${(props) => props.theme.spacing.xl};
`;

const StatCard = styled.div`
  background: ${(props) => props.$gradient || props.theme.colors.surface};
  border: 1px solid
    ${(props) => props.$borderColor || props.theme.colors.border};
  border-radius: ${(props) => props.theme.borderRadius.lg};
  padding: ${(props) => props.theme.spacing.lg};
  position: relative;
  overflow: hidden;
  ${smoothTransition("all")}

  &:hover {
    transform: translateY(-2px);
    box-shadow: ${(props) => props.theme.shadows.cardHover};
  }

  &::before {
    content: "";
    position: absolute;
    top: 0;
    right: 0;
    width: 80px;
    height: 80px;
    background: ${(props) => props.$iconBg || "rgba(255,255,255,0.1)"};
    border-radius: 50%;
    transform: translate(30%, -30%);
  }
`;

const StatIcon = styled.div`
  width: 48px;
  height: 48px;
  border-radius: ${(props) => props.theme.borderRadius.lg};
  background: ${(props) => props.$bg || props.theme.colors.primary};
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  margin-bottom: ${(props) => props.theme.spacing.md};
`;

const StatValue = styled.div`
  font-size: ${(props) => props.theme.typography.fontSize["3xl"]};
  font-weight: ${(props) => props.theme.typography.fontWeight.bold};
  color: ${(props) => props.$color || props.theme.colors.foreground};
  line-height: 1;
  margin-bottom: ${(props) => props.theme.spacing.xs};
`;

const StatLabel = styled.div`
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  color: ${(props) => props.theme.colors.textMuted};
`;

// Filters Section
const FiltersCard = styled.div`
  background-color: ${(props) => props.theme.colors.surface};
  border: 1px solid ${(props) => props.theme.colors.border};
  border-radius: ${(props) => props.theme.borderRadius.lg};
  margin-bottom: ${(props) => props.theme.spacing.xl};
  overflow: hidden;
`;

const FiltersHeader = styled.button`
  width: 100%;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: ${(props) => props.theme.spacing.lg};
  background: none;
  border: none;
  cursor: pointer;
  ${smoothTransition("background-color")}

  &:hover {
    background-color: ${(props) => props.theme.colors.elevation2};
  }
`;

const FiltersTitle = styled.span`
  display: flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.sm};
  font-size: ${(props) => props.theme.typography.fontSize.base};
  font-weight: ${(props) => props.theme.typography.fontWeight.semibold};
  color: ${(props) => props.theme.colors.foreground};
`;

const FiltersContent = styled.div`
  padding: 0 ${(props) => props.theme.spacing.lg}
    ${(props) => props.theme.spacing.lg};
  display: ${(props) => (props.$expanded ? "grid" : "none")};
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: ${(props) => props.theme.spacing.md};
`;

const FilterGroup = styled.div``;

const FilterLabel = styled.label`
  display: block;
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  font-weight: ${(props) => props.theme.typography.fontWeight.medium};
  color: ${(props) => props.theme.colors.textMuted};
  margin-bottom: ${(props) => props.theme.spacing.xs};
`;

const FilterInput = styled.input`
  width: 100%;
  padding: ${(props) => props.theme.spacing.sm}
    ${(props) => props.theme.spacing.md};
  border: 1px solid ${(props) => props.theme.colors.border};
  border-radius: ${(props) => props.theme.borderRadius.md};
  background-color: ${(props) => props.theme.colors.background};
  color: ${(props) => props.theme.colors.foreground};
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  ${smoothTransition("border-color")}

  &:focus {
    outline: none;
    border-color: ${(props) => props.theme.colors.primary};
  }
`;

const FilterSelect = styled.select`
  width: 100%;
  padding: ${(props) => props.theme.spacing.sm}
    ${(props) => props.theme.spacing.md};
  border: 1px solid ${(props) => props.theme.colors.border};
  border-radius: ${(props) => props.theme.borderRadius.md};
  background-color: ${(props) => props.theme.colors.background};
  color: ${(props) => props.theme.colors.foreground};
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  cursor: pointer;
  ${smoothTransition("border-color")}

  &:focus {
    outline: none;
    border-color: ${(props) => props.theme.colors.primary};
  }
`;

// Data Table
const TableCard = styled.div`
  background-color: ${(props) => props.theme.colors.surface};
  border: 1px solid ${(props) => props.theme.colors.border};
  border-radius: ${(props) => props.theme.borderRadius.lg};
  overflow: hidden;
`;

const TableHeaderStyled = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: ${(props) => props.theme.spacing.lg};
  border-bottom: 1px solid ${(props) => props.theme.colors.border};
`;

const TableTitle = styled.h2`
  font-size: ${(props) => props.theme.typography.fontSize.lg};
  font-weight: ${(props) => props.theme.typography.fontWeight.semibold};
  color: ${(props) => props.theme.colors.foreground};
  margin: 0;
  display: flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.sm};
`;

const ResultCount = styled.span`
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  color: ${(props) => props.theme.colors.textMuted};
  font-weight: ${(props) => props.theme.typography.fontWeight.normal};
`;

const Table = styled.table`
  width: 100%;
  border-collapse: collapse;
`;

const Th = styled.th`
  text-align: left;
  padding: ${(props) => props.theme.spacing.md}
    ${(props) => props.theme.spacing.lg};
  font-size: ${(props) => props.theme.typography.fontSize.xs};
  font-weight: ${(props) => props.theme.typography.fontWeight.semibold};
  color: ${(props) => props.theme.colors.textMuted};
  text-transform: uppercase;
  letter-spacing: 0.05em;
  background-color: ${(props) => props.theme.colors.elevation2};
  border-bottom: 1px solid ${(props) => props.theme.colors.border};
`;

const Tr = styled.tr`
  ${smoothTransition("background-color")}

  &:hover {
    background-color: ${(props) => props.theme.colors.elevation2};
  }

  &:not(:last-child) {
    border-bottom: 1px solid ${(props) => props.theme.colors.borderLight};
  }
`;

const Td = styled.td`
  padding: ${(props) => props.theme.spacing.md}
    ${(props) => props.theme.spacing.lg};
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  color: ${(props) => props.theme.colors.foreground};
  vertical-align: middle;
`;

const InvoiceNumber = styled.span`
  font-family: "Consolas", "Courier New", monospace;
  font-weight: ${(props) => props.theme.typography.fontWeight.bold};
  color: ${(props) => props.theme.colors.primary};
`;

const StatusBadge = styled.span`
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
          background-color: ${props.theme.colors.success}15;
          color: ${props.theme.colors.success};
        `;
      case "cancelled":
        return `
          background-color: ${props.theme.colors.error}15;
          color: ${props.theme.colors.error};
        `;
      case "returned":
        return `
          background-color: ${props.theme.colors.warning}15;
          color: ${props.theme.colors.warning};
        `;
      default:
        return `
          background-color: ${props.theme.colors.textMuted}15;
          color: ${props.theme.colors.textMuted};
        `;
    }
  }}
`;

const CustomerInfo = styled.div`
  max-width: 200px;
`;

const CustomerName = styled.span`
  display: block;
  font-weight: ${(props) => props.theme.typography.fontWeight.medium};
  color: ${(props) => props.theme.colors.foreground};
`;

const CustomerPhone = styled.span`
  display: block;
  font-size: ${(props) => props.theme.typography.fontSize.xs};
  color: ${(props) => props.theme.colors.textMuted};
`;

const AmountCell = styled.span`
  font-weight: ${(props) => props.theme.typography.fontWeight.bold};
  color: ${(props) => props.theme.colors.foreground};
`;

const DateInfo = styled.div`
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  color: ${(props) => props.theme.colors.foreground};

  small {
    display: block;
    font-size: ${(props) => props.theme.typography.fontSize.xs};
    color: ${(props) => props.theme.colors.textMuted};
  }
`;

const ActionButtons = styled.div`
  display: flex;
  gap: ${(props) => props.theme.spacing.xs};
`;

const ActionBtn = styled.button`
  width: 36px;
  height: 36px;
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

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;

const EmptyState = styled.div`
  text-align: center;
  padding: ${(props) => props.theme.spacing.xxl};
`;

const EmptyIcon = styled.div`
  width: 80px;
  height: 80px;
  border-radius: 50%;
  background: linear-gradient(135deg, #2563eb20 0%, #1e40af20 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto ${(props) => props.theme.spacing.lg};
  color: ${(props) => props.theme.colors.primary};
`;

const EmptyTitle = styled.h3`
  font-size: ${(props) => props.theme.typography.fontSize.lg};
  font-weight: ${(props) => props.theme.typography.fontWeight.semibold};
  color: ${(props) => props.theme.colors.foreground};
  margin: 0 0 ${(props) => props.theme.spacing.sm};
`;

const EmptyDescription = styled.p`
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  color: ${(props) => props.theme.colors.textMuted};
  margin: 0;
`;

// =============================================================================
// HELPER FUNCTIONS
// =============================================================================

function formatDate(dateString) {
  if (!dateString) return "-";
  return new Date(dateString).toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function formatCurrency(amount) {
  return new Intl.NumberFormat("fr-MA", {
    style: "currency",
    currency: "MAD",
    minimumFractionDigits: 2,
  }).format(amount || 0);
}

function getStatusInfo(status) {
  const statusMap = {
    active: { label: "Active", icon: CheckCircle },
    cancelled: { label: "Annulée", icon: XCircle },
    returned: { label: "Retournée", icon: AlertTriangle },
    paid: { label: "Payée", icon: CheckCircle },
  };
  return statusMap[status] || { label: status, icon: Clock };
}

// =============================================================================
// MAIN COMPONENT
// =============================================================================

export default function InvoicesPageClient({
  invoices = [],
  stats = {},
  currentFilters = {},
  totalCount = 0,
}) {
  const [filtersExpanded, setFiltersExpanded] = useState(false);
  const [filters, setFilters] = useState(currentFilters);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const updateFilters = useCallback((newFilters) => {
    const cleanFilters = {};
    Object.entries(newFilters).forEach(([key, value]) => {
      cleanFilters[key] = value && value !== "all" ? value : null;
    });
    navigate.updateParams({
      ...cleanFilters,
      page: "1",
    });
  }, []);

  const handleFilterChange = (key, value) => {
    const newFilters = { ...filters, [key]: value };
    setFilters(newFilters);
    updateFilters(newFilters);
  };

  const handleRefresh = () => {
    navigate.refresh();
  };

  const handlePrint = async (invoice) => {
    try {
      const result = await requestInvoicePrint(invoice._id);
      if (!result.success) {
        alert(`❌ ${result.error}`);
      }
    } catch (error) {
      console.error("Error printing:", error);
      alert("❌ Erreur lors de l'impression. Veuillez réessayer.");
    }
  };

  const handleView = (invoice) => {
    setSelectedInvoice(invoice);
    setIsModalOpen(true);
  };

  const handleDownloadPDF = async (invoiceId) => {
    try {
      const response = await fetch(`/api/invoices/${invoiceId}/pdf`, {
        credentials: "include",
      });
      if (!response.ok) {
        let msg = "Téléchargement échoué";
        try {
          const errData = await response.json();
          msg = errData?.error?.message || msg;
        } catch (_e) {
          /* non-JSON response */
        }
        throw new Error(msg);
      }
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `facture-${invoiceId}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error("Error downloading PDF:", error);
      alert(
        `❌ Erreur lors du téléchargement.\n${error.message}\nVeuillez réessayer.`
      );
    }
  };

  return (
    <PageContainer>
      <PageHeader>
        <TitleSection>
          <PageTitle>
            <FileText size={28} />
            Gestion des Factures
          </PageTitle>
          <PageSubtitle>Suivi et gestion des factures émises</PageSubtitle>
        </TitleSection>
        <RefreshButton onClick={handleRefresh}>
          <RefreshCw size={16} />
          Actualiser
        </RefreshButton>
      </PageHeader>

      {/* Stats Cards */}
      <StatsGrid>
        <StatCard>
          <StatIcon $bg="linear-gradient(135deg, #2563eb 0%, #1e40af 100%)">
            <FileText size={24} />
          </StatIcon>
          <StatValue>{stats.total || totalCount || 0}</StatValue>
          <StatLabel>Total Factures</StatLabel>
        </StatCard>

        <StatCard $borderColor="#22c55e30">
          <StatIcon $bg="linear-gradient(135deg, #22c55e 0%, #16a34a 100%)">
            <CheckCircle size={24} />
          </StatIcon>
          <StatValue $color="#22c55e">{stats.active || 0}</StatValue>
          <StatLabel>Actives</StatLabel>
        </StatCard>

        <StatCard $borderColor="#f59e0b30">
          <StatIcon $bg="linear-gradient(135deg, #f59e0b 0%, #d97706 100%)">
            <AlertTriangle size={24} />
          </StatIcon>
          <StatValue $color="#f59e0b">{stats.returned || 0}</StatValue>
          <StatLabel>Retournées</StatLabel>
        </StatCard>

        <StatCard $borderColor="#ef444430">
          <StatIcon $bg="linear-gradient(135deg, #ef4444 0%, #dc2626 100%)">
            <XCircle size={24} />
          </StatIcon>
          <StatValue $color="#ef4444">{stats.cancelled || 0}</StatValue>
          <StatLabel>Annulées</StatLabel>
        </StatCard>
      </StatsGrid>

      {/* Filters */}
      <FiltersCard>
        <FiltersHeader onClick={() => setFiltersExpanded(!filtersExpanded)}>
          <FiltersTitle>
            <Filter size={18} />
            Filtres de recherche
          </FiltersTitle>
          {filtersExpanded ? (
            <ChevronUp size={20} />
          ) : (
            <ChevronDown size={20} />
          )}
        </FiltersHeader>
        <FiltersContent $expanded={filtersExpanded}>
          <FilterGroup>
            <FilterLabel>Type de recherche</FilterLabel>
            <FilterSelect
              value={filters.searchType || "all"}
              onChange={(e) => handleFilterChange("searchType", e.target.value)}
            >
              <option value="all">Tout</option>
              <option value="phone">Téléphone</option>
              <option value="name">Nom client</option>
              <option value="invoice">N° Facture</option>
            </FilterSelect>
          </FilterGroup>
          <FilterGroup>
            <FilterLabel>Recherche</FilterLabel>
            <FilterInput
              type="text"
              placeholder={
                filters.searchType === "phone"
                  ? "Ex: 0612345678"
                  : filters.searchType === "name"
                    ? "Nom du client..."
                    : filters.searchType === "invoice"
                      ? "INV-2025-..."
                      : "N° facture, client..."
              }
              value={filters.q || ""}
              onChange={(e) => handleFilterChange("q", e.target.value)}
            />
          </FilterGroup>
          <FilterGroup>
            <FilterLabel>Statut</FilterLabel>
            <FilterSelect
              value={filters.status || "all"}
              onChange={(e) => handleFilterChange("status", e.target.value)}
            >
              <option value="all">Tous les statuts</option>
              <option value="active">Active</option>
              <option value="cancelled">Annulée</option>
              <option value="returned">Retournée</option>
            </FilterSelect>
          </FilterGroup>
          <FilterGroup>
            <FilterLabel>Date début</FilterLabel>
            <FilterInput
              type="date"
              value={filters.startDate || ""}
              onChange={(e) => handleFilterChange("startDate", e.target.value)}
            />
          </FilterGroup>
          <FilterGroup>
            <FilterLabel>Date fin</FilterLabel>
            <FilterInput
              type="date"
              value={filters.endDate || ""}
              onChange={(e) => handleFilterChange("endDate", e.target.value)}
            />
          </FilterGroup>
        </FiltersContent>
      </FiltersCard>

      {/* Data Table */}
      <TableCard>
        <TableHeaderStyled>
          <TableTitle>
            <FileText size={20} />
            Factures
            <ResultCount>({totalCount} résultats)</ResultCount>
          </TableTitle>
        </TableHeaderStyled>

        {invoices.length === 0 ? (
          <EmptyState>
            <EmptyIcon>
              <FileText size={40} />
            </EmptyIcon>
            <EmptyTitle>Aucune facture trouvée</EmptyTitle>
            <EmptyDescription>
              Les factures apparaîtront ici lorsque des ventes seront
              effectuées.
            </EmptyDescription>
          </EmptyState>
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>N° Facture</Th>
                <Th>Client</Th>
                <Th>Montant</Th>
                <Th>Date</Th>
                <Th>Statut</Th>
                <Th>Actions</Th>
              </tr>
            </thead>
            <tbody>
              {invoices.map((invoice) => {
                const StatusIcon = getStatusInfo(invoice.status).icon;
                return (
                  <Tr key={invoice._id}>
                    <Td>
                      <InvoiceNumber>{invoice.invoiceNumber}</InvoiceNumber>
                    </Td>
                    <Td>
                      <CustomerInfo>
                        <CustomerName>
                          {invoice.customer?.name ||
                            invoice.customer?.companyName ||
                            "Client"}
                        </CustomerName>
                        {invoice.customer?.phone && (
                          <CustomerPhone>
                            {invoice.customer.phone}
                          </CustomerPhone>
                        )}
                      </CustomerInfo>
                    </Td>
                    <Td>
                      <AmountCell>
                        {formatCurrency(invoice.totalAmount)}
                      </AmountCell>
                    </Td>
                    <Td>
                      <DateInfo>{formatDate(invoice.createdAt)}</DateInfo>
                    </Td>
                    <Td>
                      <StatusBadge $status={invoice.status}>
                        <StatusIcon size={14} />
                        {getStatusInfo(invoice.status).label}
                      </StatusBadge>
                    </Td>
                    <Td>
                      <ActionButtons>
                        <ActionBtn
                          onClick={() => handlePrint(invoice)}
                          title="Imprimer"
                        >
                          <Printer size={16} />
                        </ActionBtn>
                        <ActionBtn
                          onClick={() => handleDownloadPDF(invoice._id)}
                          title="Télécharger PDF"
                        >
                          <Download size={16} />
                        </ActionBtn>
                        <ActionBtn
                          onClick={() => handleView(invoice)}
                          title="Voir détails"
                        >
                          <Eye size={16} />
                        </ActionBtn>
                      </ActionButtons>
                    </Td>
                  </Tr>
                );
              })}
            </tbody>
          </Table>
        )}
      </TableCard>

      {isModalOpen && selectedInvoice && (
        <InvoiceDetailModal
          invoice={selectedInvoice}
          isOpen={isModalOpen}
          onClose={() => {
            setIsModalOpen(false);
            setSelectedInvoice(null);
          }}
          onDownloadPDF={handleDownloadPDF}
          onPrintInvoice={(id) => handlePrint({ _id: id })}
        />
      )}
    </PageContainer>
  );
}
