/**
 * Cashier Guarantees Client Component
 *
 * Professional mobile-first UI for cashiers to view and print guarantees.
 * Clean, modern design optimized for quick access during sales.
 */

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import styled from "styled-components";
import { requestGuaranteePrint } from "@/lib/services/PrintService";
import { fadeIn, smoothTransition } from "@/components/motion";
import {
  Shield,
  Search,
  Printer,
  CheckCircle,
  AlertTriangle,
  XCircle,
  Clock,
  ChevronRight,
  Package,
} from "lucide-react";

// =============================================================================
// STYLED COMPONENTS - Mobile-First Professional Design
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

// Guarantee Cards List
const CardsList = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${(props) => props.theme.spacing.md};
`;

const GuaranteeCard = styled.div`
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

const GuaranteeNumber = styled.div`
  display: flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.sm};
`;

const ShieldBadge = styled.div`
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
      case "expiring":
        return `
          background-color: #f59e0b20;
          color: #f59e0b;
        `;
      case "expired":
        return `
          background-color: #ef444420;
          color: #ef4444;
        `;
      case "cancelled":
        return `
          background-color: #6b728020;
          color: #6b7280;
        `;
      case "claimed":
        return `
          background-color: #8b5cf620;
          color: #8b5cf6;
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

const ProductRow = styled.div`
  display: flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.sm};
  margin-bottom: ${(props) => props.theme.spacing.sm};

  &:last-child {
    margin-bottom: 0;
  }
`;

const ProductIcon = styled.div`
  width: 32px;
  height: 32px;
  border-radius: ${(props) => props.theme.borderRadius.md};
  background-color: ${(props) => props.theme.colors.elevation2};
  display: flex;
  align-items: center;
  justify-content: center;
  color: ${(props) => props.theme.colors.textMuted};
  flex-shrink: 0;
`;

const ProductInfo = styled.div`
  flex: 1;
  min-width: 0;
`;

const ProductRef = styled.span`
  display: block;
  font-family: "Consolas", "Courier New", monospace;
  font-size: ${(props) => props.theme.typography.fontSize.xs};
  color: ${(props) => props.theme.colors.primary};
`;

const ProductName = styled.span`
  display: block;
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  color: ${(props) => props.theme.colors.foreground};
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const WarrantyDuration = styled.span`
  font-size: ${(props) => props.theme.typography.fontSize.xs};
  color: ${(props) => props.theme.colors.textMuted};
  background-color: ${(props) => props.theme.colors.elevation2};
  padding: 2px 8px;
  border-radius: ${(props) => props.theme.borderRadius.full};
`;

const CardFooter = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: ${(props) => props.theme.spacing.md};
  background-color: ${(props) => props.theme.colors.elevation2};
  border-top: 1px solid ${(props) => props.theme.colors.borderLight};
`;

const DateInfo = styled.div`
  font-size: ${(props) => props.theme.typography.fontSize.xs};
  color: ${(props) => props.theme.colors.textMuted};

  strong {
    color: ${(props) => props.theme.colors.foreground};
  }
`;

const PrintButton = styled.button`
  display: flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.xs};
  padding: ${(props) => props.theme.spacing.sm}
    ${(props) => props.theme.spacing.md};
  background: linear-gradient(135deg, #2563eb 0%, #1e40af 100%);
  color: white;
  border: none;
  border-radius: ${(props) => props.theme.borderRadius.md};
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  font-weight: ${(props) => props.theme.typography.fontWeight.medium};
  cursor: pointer;
  ${smoothTransition("all")}

  &:hover {
    transform: scale(1.02);
    box-shadow: 0 4px 12px rgba(37, 99, 235, 0.3);
  }

  &:active {
    transform: scale(0.98);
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
 * @returns {Object} Status info with status, label, icon
 */
function getEffectiveStatusInfo(guarantee) {
  // PRIMARY STATUS: cancelled or claimed takes precedence
  if (guarantee.status === "cancelled") {
    return { status: "cancelled", label: "Annulé", icon: XCircle };
  }
  if (guarantee.status === "claimed") {
    return { status: "claimed", label: "Réclamé", icon: Clock };
  }

  // DERIVED STATUS: Calculate from expiration date only if status is "active"
  const firstItem = guarantee.items?.[0];
  const expirationDate = firstItem?.warranty?.expirationDate;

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
// MAIN COMPONENT
// =============================================================================

// Search type options
const SEARCH_TYPES = [
  { value: "all", label: "Tout", placeholder: "Rechercher..." },
  { value: "phone", label: "Téléphone", placeholder: "Ex: 0612345678" },
  { value: "name", label: "Nom client", placeholder: "Nom du client..." },
  { value: "guarantee", label: "N° Garantie", placeholder: "GAR-2025-..." },
  { value: "product", label: "Produit", placeholder: "Référence ou nom..." },
];

export default function CashierGuaranteesClient({
  guarantees = [],
  currentFilters = {},
  stats = { total: 0, active: 0, expiring: 0, expired: 0, cancelled: 0 },
}) {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState(currentFilters.q || "");
  const [searchType, setSearchType] = useState(
    currentFilters.searchType || "all"
  );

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
    router.push(`/cashier/guarantees?${params.toString()}`);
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
    // Re-apply search with new type if there's a query
    if (searchQuery) {
      applyFilters(searchQuery, newType, statusFilter);
    }
  };

  const handleStatusFilter = (status) => {
    applyFilters(searchQuery, searchType, status);
  };

  const handlePrint = async (guarantee) => {
    const result = await requestGuaranteePrint(guarantee._id);
    if (!result.success) {
      console.error("[Guarantee Print] Error:", result.error);
      alert(result.error || "Erreur lors de l'impression");
    }
  };

  return (
    <PageContainer>
      <PageHeader>
        <PageTitle>
          <Shield size={24} />
          Mes Garanties
        </PageTitle>
        <PageSubtitle>{stats.total} bons de garantie</PageSubtitle>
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
          aria-label={`Total: ${stats.total} garanties`}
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
          aria-label={`Actives: ${stats.active} garanties`}
        >
          <StatNumber $color="#22c55e">{stats.active}</StatNumber>
          <StatLabel>Actives</StatLabel>
        </QuickStatCard>
        <QuickStatCard
          $active={statusFilter === "expiring"}
          $activeColor="#f59e0b"
          $activeBg="#f59e0b10"
          onClick={() => handleStatusFilter("expiring")}
          onKeyDown={(e) => e.key === "Enter" && handleStatusFilter("expiring")}
          tabIndex={0}
          role="button"
          aria-pressed={statusFilter === "expiring"}
          aria-label={`Bientôt expirées: ${stats.expiring} garanties`}
        >
          <StatNumber $color="#f59e0b">{stats.expiring}</StatNumber>
          <StatLabel>Bientôt</StatLabel>
        </QuickStatCard>
        <QuickStatCard
          $active={statusFilter === "cancelled"}
          $activeColor="#6b7280"
          $activeBg="#6b728010"
          onClick={() => handleStatusFilter("cancelled")}
          onKeyDown={(e) =>
            e.key === "Enter" && handleStatusFilter("cancelled")
          }
          tabIndex={0}
          role="button"
          aria-pressed={statusFilter === "cancelled"}
          aria-label={`Annulées: ${stats.cancelled} garanties`}
        >
          <StatNumber $color="#6b7280">{stats.cancelled || 0}</StatNumber>
          <StatLabel>Annulées</StatLabel>
        </QuickStatCard>
      </QuickStats>

      {/* Guarantees List */}
      {guarantees.length === 0 ? (
        <EmptyState>
          <EmptyIcon>
            <Shield size={40} />
          </EmptyIcon>
          <EmptyTitle>Aucune garantie</EmptyTitle>
          <EmptyDescription>
            Les bons de garantie de vos ventes apparaîtront ici.
          </EmptyDescription>
        </EmptyState>
      ) : (
        <CardsList>
          {guarantees.map((guarantee) => {
            const firstItem = guarantee.items?.[0];
            // Use EFFECTIVE status (respects cancelled/claimed from DB)
            const statusInfo = getEffectiveStatusInfo(guarantee);
            const StatusIcon = statusInfo.icon;

            return (
              <GuaranteeCard key={guarantee._id}>
                <CardHeader>
                  <GuaranteeNumber>
                    <ShieldBadge>
                      <Shield size={18} />
                    </ShieldBadge>
                    <NumberText>{guarantee.guaranteeNumber}</NumberText>
                  </GuaranteeNumber>
                  <StatusBadge $status={statusInfo.status}>
                    <StatusIcon size={12} />
                    {statusInfo.label}
                  </StatusBadge>
                </CardHeader>

                <CardBody>
                  {guarantee.items?.slice(0, 2).map((item, idx) => (
                    <ProductRow key={idx}>
                      <ProductIcon>
                        <Package size={16} />
                      </ProductIcon>
                      <ProductInfo>
                        <ProductRef>
                          {item.productSnapshot?.reference || "-"}
                        </ProductRef>
                        <ProductName>
                          {item.productSnapshot?.designation ||
                            item.productSnapshot?.name ||
                            "Produit"}
                        </ProductName>
                      </ProductInfo>
                      <WarrantyDuration>
                        {item.warranty?.durationMonths || 0}m
                      </WarrantyDuration>
                    </ProductRow>
                  ))}
                  {guarantee.items?.length > 2 && (
                    <ProductRow>
                      <ChevronRight size={14} style={{ marginLeft: 8 }} />
                      <span style={{ fontSize: 12, color: "#6b7280" }}>
                        +{guarantee.items.length - 2} autres produits
                      </span>
                    </ProductRow>
                  )}
                </CardBody>

                <CardFooter>
                  <DateInfo>
                    <strong>Expire:</strong>{" "}
                    {formatDate(firstItem?.warranty?.expirationDate)}
                  </DateInfo>
                  <PrintButton onClick={() => handlePrint(guarantee)}>
                    <Printer size={16} />
                    Imprimer
                  </PrintButton>
                </CardFooter>
              </GuaranteeCard>
            );
          })}
        </CardsList>
      )}
    </PageContainer>
  );
}
