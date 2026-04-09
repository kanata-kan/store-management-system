/**
 * Cashier Invoices Client Component
 *
 * Professional mobile-first UI for cashiers to view and print invoices.
 * Clean, modern design optimized for quick access during sales.
 * Design unified with CashierGuaranteesClient.
 */

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import styled from "styled-components";
import { fadeIn, smoothTransition } from "@/components/motion";
import {
  FileText,
  Search,
  Printer,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Eye,
} from "lucide-react";
import InvoiceDetailModal from "../../dashboard/invoices/InvoiceDetailModal";
import { requestInvoicePrint } from "@/lib/services/PrintService";

// =============================================================================
// STYLED COMPONENTS - Mobile-First Professional Design (unified with Guarantees)
// =============================================================================

const PageContainer = styled.div`
  ${fadeIn}
`;

const PageHeader = styled.div`
  margin-bottom: ${(props) => props.theme.spacing.lg};
`;

const PageTitle = styled.h1`
  font-size: ${(props) => props.theme.typography.fontSize.xl};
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

// Search Bar
const SearchContainer = styled.div`
  display: flex;
  gap: ${(props) => props.theme.spacing.sm};
  margin-bottom: ${(props) => props.theme.spacing.lg};

  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    flex-direction: column;
  }
`;

const SearchTypeSelect = styled.select`
  padding: ${(props) => props.theme.spacing.md};
  border: 2px solid ${(props) => props.theme.colors.border};
  border-radius: ${(props) => props.theme.borderRadius.lg};
  background-color: ${(props) => props.theme.colors.surface};
  color: ${(props) => props.theme.colors.foreground};
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  min-width: 140px;
  cursor: pointer;
  ${smoothTransition("border-color")}

  &:focus {
    outline: none;
    border-color: ${(props) => props.theme.colors.primary};
  }

  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    min-width: 100%;
  }
`;

const SearchInputWrapper = styled.div`
  position: relative;
  flex: 1;
`;

const SearchInput = styled.input`
  width: 100%;
  padding: ${(props) => props.theme.spacing.md};
  padding-left: 44px;
  border: 2px solid ${(props) => props.theme.colors.border};
  border-radius: ${(props) => props.theme.borderRadius.lg};
  background-color: ${(props) => props.theme.colors.surface};
  color: ${(props) => props.theme.colors.foreground};
  font-size: ${(props) => props.theme.typography.fontSize.base};
  ${smoothTransition("border-color, box-shadow")}

  &:focus {
    outline: none;
    border-color: ${(props) => props.theme.colors.primary};
    box-shadow: 0 0 0 3px ${(props) => props.theme.colors.primary}20;
  }

  &::placeholder {
    color: ${(props) => props.theme.colors.textMuted};
  }
`;

const SearchIcon = styled.div`
  position: absolute;
  left: 14px;
  top: 50%;
  transform: translateY(-50%);
  color: ${(props) => props.theme.colors.textMuted};
`;

// Quick Stats
const QuickStats = styled.div`
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: ${(props) => props.theme.spacing.sm};
  margin-bottom: ${(props) => props.theme.spacing.lg};

  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    grid-template-columns: repeat(3, 1fr);
  }
`;

const QuickStatCard = styled.button`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: ${(props) => props.theme.spacing.md};
  background-color: ${(props) =>
    props.$active ? props.$activeBg : props.theme.colors.surface};
  border: 2px solid
    ${(props) =>
      props.$active ? props.$activeColor : props.theme.colors.border};
  border-radius: ${(props) => props.theme.borderRadius.lg};
  cursor: pointer;
  ${smoothTransition("all")}

  &:hover {
    border-color: ${(props) =>
      props.$activeColor || props.theme.colors.primary};
    transform: translateY(-2px);
  }
`;

const StatNumber = styled.span`
  font-size: ${(props) => props.theme.typography.fontSize.xl};
  font-weight: ${(props) => props.theme.typography.fontWeight.bold};
  color: ${(props) => props.$color || props.theme.colors.foreground};
`;

const StatLabel = styled.span`
  font-size: ${(props) => props.theme.typography.fontSize.xs};
  color: ${(props) => props.theme.colors.textMuted};
  margin-top: 2px;
`;

// Invoice Cards List
const CardsList = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${(props) => props.theme.spacing.md};
`;

const InvoiceCard = styled.div`
  background-color: ${(props) => props.theme.colors.surface};
  border: 1px solid ${(props) => props.theme.colors.border};
  border-radius: ${(props) => props.theme.borderRadius.lg};
  overflow: hidden;
  ${smoothTransition("all")}

  &:hover {
    border-color: ${(props) => props.theme.colors.primary};
    box-shadow: ${(props) => props.theme.shadows.card};
  }
`;

const CardHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: ${(props) => props.theme.spacing.md};
  background: linear-gradient(
    135deg,
    ${(props) => props.theme.colors.primary}10 0%,
    transparent 100%
  );
  border-bottom: 1px solid ${(props) => props.theme.colors.borderLight};
`;

const InvoiceNumber = styled.div`
  display: flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.sm};
`;

const InvoiceBadge = styled.div`
  width: 36px;
  height: 36px;
  border-radius: ${(props) => props.theme.borderRadius.md};
  background: linear-gradient(135deg, #2563eb 0%, #1e40af 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
`;

const NumberText = styled.span`
  font-family: "Consolas", "Courier New", monospace;
  font-weight: ${(props) => props.theme.typography.fontWeight.bold};
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  color: ${(props) => props.theme.colors.foreground};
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
          background-color: #22c55e20;
          color: #22c55e;
        `;
      case "cancelled":
        return `
          background-color: #ef444420;
          color: #ef4444;
        `;
      case "returned":
        return `
          background-color: #f59e0b20;
          color: #f59e0b;
        `;
      default:
        return `
          background-color: #6b728020;
          color: #6b7280;
        `;
    }
  }}
`;

const CardBody = styled.div`
  padding: ${(props) => props.theme.spacing.md};
`;

const InfoRow = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: ${(props) => props.theme.spacing.sm};

  &:last-child {
    margin-bottom: 0;
  }
`;

const InfoLabel = styled.span`
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  color: ${(props) => props.theme.colors.textMuted};
`;

const InfoValue = styled.span`
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  font-weight: ${(props) => props.theme.typography.fontWeight.medium};
  color: ${(props) => props.theme.colors.foreground};
`;

const AmountValue = styled.span`
  font-size: ${(props) => props.theme.typography.fontSize.lg};
  font-weight: ${(props) => props.theme.typography.fontWeight.bold};
  color: ${(props) => props.theme.colors.primary};
`;

const CardFooter = styled.div`
  display: flex;
  gap: ${(props) => props.theme.spacing.sm};
  padding: ${(props) => props.theme.spacing.md};
  background-color: ${(props) => props.theme.colors.elevation2};
  border-top: 1px solid ${(props) => props.theme.colors.borderLight};
`;

const ActionButton = styled.button`
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: ${(props) => props.theme.spacing.xs};
  padding: ${(props) => props.theme.spacing.sm}
    ${(props) => props.theme.spacing.md};
  background: ${(props) =>
    props.$primary
      ? "linear-gradient(135deg, #2563eb 0%, #1e40af 100%)"
      : props.theme.colors.surface};
  color: ${(props) =>
    props.$primary ? "white" : props.theme.colors.foreground};
  border: ${(props) =>
    props.$primary ? "none" : `1px solid ${props.theme.colors.border}`};
  border-radius: ${(props) => props.theme.borderRadius.md};
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  font-weight: ${(props) => props.theme.typography.fontWeight.medium};
  cursor: pointer;
  ${smoothTransition("all")}

  &:hover {
    transform: scale(1.02);
    box-shadow: ${(props) =>
      props.$primary ? "0 4px 12px rgba(37, 99, 235, 0.3)" : "none"};
  }

  &:active {
    transform: scale(0.98);
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
    transform: none;
  }
`;

// Empty State
const EmptyState = styled.div`
  text-align: center;
  padding: ${(props) => props.theme.spacing.xxl};
  background-color: ${(props) => props.theme.colors.surface};
  border: 2px dashed ${(props) => props.theme.colors.border};
  border-radius: ${(props) => props.theme.borderRadius.lg};
`;

const EmptyIcon = styled.div`
  width: 80px;
  height: 80px;
  border-radius: 50%;
  background: linear-gradient(135deg, #2563eb15 0%, #1e40af15 100%);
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
  };
  return statusMap[status] || { label: status, icon: FileText };
}

// Search type options
const SEARCH_TYPES = [
  { value: "all", label: "Tout", placeholder: "Rechercher..." },
  { value: "phone", label: "Téléphone", placeholder: "Ex: 0612345678" },
  { value: "name", label: "Nom client", placeholder: "Nom du client..." },
  { value: "invoice", label: "N° Facture", placeholder: "INV-2025-..." },
];

export default function CashierInvoicesPageClient({
  invoices = [],
  currentFilters = {},
  stats = { total: 0, active: 0, cancelled: 0 },
}) {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState(currentFilters.q || "");
  const [searchType, setSearchType] = useState(
    currentFilters.searchType || "all"
  );
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [printingInvoiceId, setPrintingInvoiceId] = useState(null);

  // Status filter derived from URL (single source of truth)
  const statusFilter = currentFilters.status || "all";

  // Get current search type config
  const currentSearchType =
    SEARCH_TYPES.find((t) => t.value === searchType) || SEARCH_TYPES[0];

  const applyFilters = (newQuery, newSearchType, newStatus) => {
    const params = new URLSearchParams();
    if (newQuery) params.set("q", newQuery);
    if (newSearchType && newSearchType !== "all")
      params.set("searchType", newSearchType);
    if (newStatus && newStatus !== "all") params.set("status", newStatus);
    router.push(`/cashier/invoices?${params.toString()}`);
  };

  const handleSearch = (e) => {
    const value = e.target.value;
    setSearchQuery(value);

    // Debounced search
    clearTimeout(window.searchTimeout);
    window.searchTimeout = setTimeout(() => {
      applyFilters(value, searchType, statusFilter);
    }, 400);
  };

  const handleSearchTypeChange = (e) => {
    const newType = e.target.value;
    setSearchType(newType);
    if (searchQuery) {
      applyFilters(searchQuery, newType, statusFilter);
    }
  };

  const handleStatusFilter = (status) => {
    applyFilters(searchQuery, searchType, status);
  };

  const handlePrint = async (invoice) => {
    if (printingInvoiceId) return;
    setPrintingInvoiceId(invoice._id);
    try {
      const result = await requestInvoicePrint(invoice._id);
      if (!result.success) {
        alert(`❌ ${result.error}`);
      }
    } catch (error) {
      console.error("Error printing:", error);
      alert("❌ Erreur lors de l'impression. Veuillez réessayer.");
    } finally {
      setPrintingInvoiceId(null);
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
        <PageTitle>
          <FileText size={24} />
          Mes Factures
        </PageTitle>
        <PageSubtitle>{stats.total} factures</PageSubtitle>
      </PageHeader>

      {/* Search with Type Select */}
      <SearchContainer>
        <SearchTypeSelect value={searchType} onChange={handleSearchTypeChange}>
          {SEARCH_TYPES.map((type) => (
            <option key={type.value} value={type.value}>
              {type.label}
            </option>
          ))}
        </SearchTypeSelect>
        <SearchInputWrapper>
          <SearchIcon>
            <Search size={20} />
          </SearchIcon>
          <SearchInput
            type="text"
            placeholder={currentSearchType.placeholder}
            value={searchQuery}
            onChange={handleSearch}
          />
        </SearchInputWrapper>
      </SearchContainer>

      {/* Quick Stats / Filter - Clickable filter cards */}
      <QuickStats role="group" aria-label="Filtrer par statut">
        <QuickStatCard
          $active={statusFilter === "all"}
          $activeColor="#2563eb"
          $activeBg="#2563eb10"
          onClick={() => handleStatusFilter("all")}
          onKeyDown={(e) => e.key === "Enter" && handleStatusFilter("all")}
          tabIndex={0}
          role="button"
          aria-pressed={statusFilter === "all"}
          aria-label={`Total: ${stats.total} factures`}
        >
          <StatNumber $color="#2563eb">{stats.total}</StatNumber>
          <StatLabel>Total</StatLabel>
        </QuickStatCard>
        <QuickStatCard
          $active={statusFilter === "active"}
          $activeColor="#22c55e"
          $activeBg="#22c55e10"
          onClick={() => handleStatusFilter("active")}
          onKeyDown={(e) => e.key === "Enter" && handleStatusFilter("active")}
          tabIndex={0}
          role="button"
          aria-pressed={statusFilter === "active"}
          aria-label={`Actives: ${stats.active} factures`}
        >
          <StatNumber $color="#22c55e">{stats.active}</StatNumber>
          <StatLabel>Actives</StatLabel>
        </QuickStatCard>
        <QuickStatCard
          $active={statusFilter === "cancelled"}
          $activeColor="#ef4444"
          $activeBg="#ef444410"
          onClick={() => handleStatusFilter("cancelled")}
          onKeyDown={(e) =>
            e.key === "Enter" && handleStatusFilter("cancelled")
          }
          tabIndex={0}
          role="button"
          aria-pressed={statusFilter === "cancelled"}
          aria-label={`Annulées: ${stats.cancelled} factures`}
        >
          <StatNumber $color="#ef4444">{stats.cancelled}</StatNumber>
          <StatLabel>Annulées</StatLabel>
        </QuickStatCard>
      </QuickStats>

      {/* Invoices List */}
      {invoices.length === 0 ? (
        <EmptyState>
          <EmptyIcon>
            <FileText size={40} />
          </EmptyIcon>
          <EmptyTitle>Aucune facture</EmptyTitle>
          <EmptyDescription>
            Les factures de vos ventes apparaîtront ici.
          </EmptyDescription>
        </EmptyState>
      ) : (
        <CardsList>
          {invoices.map((invoice) => {
            const statusInfo = getStatusInfo(invoice.status);
            const StatusIcon = statusInfo.icon;

            return (
              <InvoiceCard key={invoice._id}>
                <CardHeader>
                  <InvoiceNumber>
                    <InvoiceBadge>
                      <FileText size={18} />
                    </InvoiceBadge>
                    <NumberText>{invoice.invoiceNumber}</NumberText>
                  </InvoiceNumber>
                  <StatusBadge $status={invoice.status}>
                    <StatusIcon size={12} />
                    {statusInfo.label}
                  </StatusBadge>
                </CardHeader>

                <CardBody>
                  <InfoRow>
                    <InfoLabel>Client</InfoLabel>
                    <InfoValue>
                      {invoice.customer?.name ||
                        invoice.customer?.companyName ||
                        "Client"}
                    </InfoValue>
                  </InfoRow>
                  <InfoRow>
                    <InfoLabel>Date</InfoLabel>
                    <InfoValue>{formatDate(invoice.createdAt)}</InfoValue>
                  </InfoRow>
                  <InfoRow>
                    <InfoLabel>Montant</InfoLabel>
                    <AmountValue>
                      {formatCurrency(invoice.totalAmount)}
                    </AmountValue>
                  </InfoRow>
                </CardBody>

                <CardFooter>
                  <ActionButton onClick={() => handleView(invoice)}>
                    <Eye size={16} />
                    Voir
                  </ActionButton>
                  <ActionButton
                    $primary
                    onClick={() => handlePrint(invoice)}
                    disabled={printingInvoiceId === invoice._id}
                  >
                    <Printer size={16} />
                    {printingInvoiceId === invoice._id
                      ? "Impression..."
                      : "Imprimer"}
                  </ActionButton>
                </CardFooter>
              </InvoiceCard>
            );
          })}
        </CardsList>
      )}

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
