/**
 * Guarantees Page Client Component
 *
 * Enterprise-grade UI for warranty/guarantee management.
 * Features professional stats cards, filters, and data table.
 */

"use client";

import { useState, useCallback } from "react";
import { navigate } from "@/lib/navigation";
import styled from "styled-components";
import { fadeIn, smoothTransition } from "@/components/motion";
import { requestGuaranteePrint } from "@/lib/services/PrintService";
import {
  Shield,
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
  Ban,
} from "lucide-react";

// =============================================================================
// STYLED COMPONENTS - Enterprise Grade Design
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

const TableHeader = styled.div`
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

const GuaranteeNumber = styled.span`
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
      case "expiring":
        return `
          background-color: ${props.theme.colors.warning}15;
          color: ${props.theme.colors.warning};
        `;
      case "expired":
        return `
          background-color: ${props.theme.colors.error}15;
          color: ${props.theme.colors.error};
        `;
      default:
        return `
          background-color: ${props.theme.colors.textMuted}15;
          color: ${props.theme.colors.textMuted};
        `;
    }
  }}
`;

const ProductInfo = styled.div`
  max-width: 300px;
`;

const ProductReference = styled.span`
  display: block;
  font-family: "Consolas", "Courier New", monospace;
  font-size: ${(props) => props.theme.typography.fontSize.xs};
  color: ${(props) => props.theme.colors.textMuted};
  background-color: ${(props) => props.theme.colors.border};
  padding: 2px 6px;
  border-radius: 4px;
  display: inline-block;
  margin-bottom: 4px;
`;

const ProductName = styled.span`
  display: block;
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  color: ${(props) => props.theme.colors.foreground};
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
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

function getStatusInfo(status) {
  const statusMap = {
    active: { label: "Actif", icon: CheckCircle },
    expiring: { label: "Expire bientôt", icon: AlertTriangle },
    expired: { label: "Expiré", icon: XCircle },
    claimed: { label: "Réclamé", icon: Clock },
    cancelled: { label: "Annulé", icon: Ban },
  };
  return statusMap[status] || { label: status, icon: Shield };
}

/**
 * Compute EFFECTIVE guarantee status
 *
 * BUSINESS RULE:
 * - If guarantee.status is "cancelled" or "claimed" → use it directly (PRIMARY)
 * - If guarantee.status is "active" → derive from expiration date (DERIVED)
 *
 * This ensures cancelled/returned sales NEVER show active warranties.
 *
 * @param {Object} guarantee - Guarantee document
 * @returns {string} Effective status for display
 */
function getEffectiveStatus(guarantee) {
  // PRIMARY STATUS: cancelled or claimed takes precedence
  if (guarantee.status === "cancelled") {
    return "cancelled";
  }
  if (guarantee.status === "claimed") {
    return "claimed";
  }

  // DERIVED STATUS: Calculate from expiration date only if status is "active"
  const firstItem = guarantee.items?.[0];
  const daysRemaining = getDaysRemaining(firstItem?.warranty?.expirationDate);

  if (daysRemaining === null) {
    return guarantee.status || "active";
  }

  if (daysRemaining < 0) {
    return "expired";
  }
  if (daysRemaining <= 30) {
    return "expiring";
  }
  return "active";
}

function getDaysRemaining(expirationDate) {
  if (!expirationDate) return null;
  const now = new Date();
  const expiry = new Date(expirationDate);
  const diffTime = expiry - now;
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays;
}

// =============================================================================
// MAIN COMPONENT
// =============================================================================

export default function GuaranteesPageClient({
  guarantees = [],
  stats = {},
  currentFilters = {},
  totalCount = 0,
}) {
  const [filtersExpanded, setFiltersExpanded] = useState(false);
  const [filters, setFilters] = useState(currentFilters);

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

  const handlePrint = async (guarantee) => {
    const result = await requestGuaranteePrint(guarantee._id);
    if (!result.success) {
      console.error("[Guarantee Print] Error:", result.error);
      alert(result.error || "Erreur lors de l'impression");
    }
  };

  const handleView = (guarantee) => {
    window.open(`/dashboard/guarantees/${guarantee._id}`, "_blank");
  };

  return (
    <PageContainer>
      <PageHeader>
        <TitleSection>
          <PageTitle>
            <Shield size={28} />
            Gestion des Garanties
          </PageTitle>
          <PageSubtitle>
            Suivi et gestion des bons de garantie émis
          </PageSubtitle>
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
            <Shield size={24} />
          </StatIcon>
          <StatValue>{stats.total || 0}</StatValue>
          <StatLabel>Total Garanties</StatLabel>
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
          <StatValue $color="#f59e0b">{stats.expiringSoon || 0}</StatValue>
          <StatLabel>Expirent bientôt</StatLabel>
        </StatCard>

        <StatCard $borderColor="#ef444430">
          <StatIcon $bg="linear-gradient(135deg, #ef4444 0%, #dc2626 100%)">
            <XCircle size={24} />
          </StatIcon>
          <StatValue $color="#ef4444">{stats.expired || 0}</StatValue>
          <StatLabel>Expirées</StatLabel>
        </StatCard>

        <StatCard $borderColor="#6b728030">
          <StatIcon $bg="linear-gradient(135deg, #6b7280 0%, #4b5563 100%)">
            <Ban size={24} />
          </StatIcon>
          <StatValue $color="#6b7280">{stats.cancelled || 0}</StatValue>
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
              <option value="guarantee">N° Garantie</option>
              <option value="product">Produit</option>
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
                    : filters.searchType === "guarantee"
                      ? "GAR-2025-..."
                      : filters.searchType === "product"
                        ? "Référence ou nom..."
                        : "N° garantie, produit, client..."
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
              <option value="active">Actif</option>
              <option value="expiring">Expire bientôt</option>
              <option value="expired">Expiré</option>
              <option value="claimed">Réclamé</option>
              <option value="cancelled">Annulé</option>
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
        <TableHeader>
          <TableTitle>
            <Shield size={20} />
            Bons de Garantie
            <ResultCount>({totalCount} résultats)</ResultCount>
          </TableTitle>
        </TableHeader>

        {guarantees.length === 0 ? (
          <EmptyState>
            <EmptyIcon>
              <Shield size={40} />
            </EmptyIcon>
            <EmptyTitle>Aucune garantie trouvée</EmptyTitle>
            <EmptyDescription>
              Les bons de garantie apparaîtront ici lorsque des produits avec
              garantie seront vendus.
            </EmptyDescription>
          </EmptyState>
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>N° Garantie</Th>
                <Th>Produit</Th>
                <Th>Durée</Th>
                <Th>Date Début</Th>
                <Th>Expiration</Th>
                <Th>Statut</Th>
                <Th>Actions</Th>
              </tr>
            </thead>
            <tbody>
              {guarantees.map((guarantee) => {
                const firstItem = guarantee.items?.[0];
                const daysRemaining = getDaysRemaining(
                  firstItem?.warranty?.expirationDate
                );
                // Use EFFECTIVE status (respects cancelled/claimed from DB)
                const status = getEffectiveStatus(guarantee);
                const StatusIcon = getStatusInfo(status).icon;

                return (
                  <Tr key={guarantee._id}>
                    <Td>
                      <GuaranteeNumber>
                        {guarantee.guaranteeNumber}
                      </GuaranteeNumber>
                    </Td>
                    <Td>
                      <ProductInfo>
                        {firstItem?.productSnapshot?.reference && (
                          <ProductReference>
                            {firstItem.productSnapshot.reference}
                          </ProductReference>
                        )}
                        <ProductName>
                          {firstItem?.productSnapshot?.designation ||
                            firstItem?.productSnapshot?.name ||
                            "-"}
                        </ProductName>
                        {guarantee.items?.length > 1 && (
                          <small style={{ color: "#6b7280" }}>
                            +{guarantee.items.length - 1} autres produits
                          </small>
                        )}
                      </ProductInfo>
                    </Td>
                    <Td>{firstItem?.warranty?.durationMonths || "-"} mois</Td>
                    <Td>
                      <DateInfo>
                        {formatDate(firstItem?.warranty?.startDate)}
                      </DateInfo>
                    </Td>
                    <Td>
                      <DateInfo>
                        {formatDate(firstItem?.warranty?.expirationDate)}
                        {daysRemaining !== null && (
                          <small>
                            {daysRemaining > 0
                              ? `${daysRemaining} jours restants`
                              : daysRemaining === 0
                                ? "Expire aujourd'hui"
                                : `Expiré il y a ${Math.abs(daysRemaining)} jours`}
                          </small>
                        )}
                      </DateInfo>
                    </Td>
                    <Td>
                      <StatusBadge $status={status}>
                        <StatusIcon size={14} />
                        {getStatusInfo(status).label}
                      </StatusBadge>
                    </Td>
                    <Td>
                      <ActionButtons>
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
    </PageContainer>
  );
}
