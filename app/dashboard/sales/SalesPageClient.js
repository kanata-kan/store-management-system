/**
 * SalesPageClient - Professional Manager Dashboard
 *
 * Enterprise-grade UI for transaction management.
 * Features professional stats cards, smart filters, and clear actions.
 */

"use client";

import { useState, useCallback } from "react";
import { navigate } from "@/lib/navigation";
import styled from "styled-components";
import { fadeIn, smoothTransition } from "@/components/motion";
import {
  TrendingUp,
  Filter,
  CheckCircle,
  XCircle,
  RotateCcw,
  RefreshCw,
  ShoppingCart,
  Package,
  Calendar,
  User,
  ChevronDown,
  ChevronUp,
  Search,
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
  margin-bottom: 2rem;
  gap: 1rem;
  flex-wrap: wrap;

  @media (max-width: 768px) {
    flex-direction: column;
  }
`;

const TitleSection = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
`;

const PageTitle = styled.h1`
  font-size: 1.75rem;
  font-weight: 700;
  color: #1e293b;
  margin: 0;
  display: flex;
  align-items: center;
  gap: 0.75rem;

  svg {
    color: #2563eb;
  }
`;

const PageSubtitle = styled.p`
  font-size: 0.9rem;
  color: #64748b;
  margin: 0;
`;

const RefreshButton = styled.button`
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.625rem 1rem;
  background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
  border: 1px solid #e2e8f0;
  border-radius: 0.5rem;
  color: #475569;
  font-size: 0.875rem;
  font-weight: 500;
  cursor: pointer;
  ${smoothTransition("all")}

  &:hover {
    background: linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 100%);
    border-color: #cbd5e1;
    color: #1e293b;
  }

  &:active {
    transform: scale(0.98);
  }
`;

// Stats Grid
const StatsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 1rem;
  margin-bottom: 1.5rem;
`;

const StatCard = styled.div`
  background: linear-gradient(135deg, #ffffff 0%, #f8fafc 100%);
  border: 1px solid ${(props) => props.$borderColor || "#e2e8f0"};
  border-radius: 1rem;
  padding: 1.25rem;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  position: relative;
  overflow: hidden;
  ${smoothTransition("all")}
  cursor: ${(props) => (props.$clickable ? "pointer" : "default")};

  ${(props) =>
    props.$active &&
    `
    border-color: ${props.$activeColor || "#2563eb"};
    box-shadow: 0 0 0 2px ${props.$activeColor || "#2563eb"}20;
  `}

  &:hover {
    transform: ${(props) => (props.$clickable ? "translateY(-2px)" : "none")};
    box-shadow: ${(props) =>
      props.$clickable ? "0 4px 12px rgba(0, 0, 0, 0.08)" : "none"};
  }

  &::before {
    content: "";
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 3px;
    background: ${(props) => props.$accentColor || "transparent"};
    opacity: 0.8;
  }
`;

const StatIcon = styled.div`
  width: 48px;
  height: 48px;
  border-radius: 12px;
  background: ${(props) =>
    props.$bg || "linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)"};
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  box-shadow: 0 4px 12px ${(props) => props.$shadow || "rgba(37, 99, 235, 0.3)"};
`;

const StatValue = styled.div`
  font-size: 1.75rem;
  font-weight: 700;
  color: ${(props) => props.$color || "#1e293b"};
  line-height: 1;
`;

const StatLabel = styled.div`
  font-size: 0.8rem;
  color: #64748b;
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: 0.025em;
`;

// Type Stats Row
const TypeStatsRow = styled.div`
  display: flex;
  gap: 1rem;
  margin-bottom: 1.5rem;
`;

const TypeStatCard = styled.div`
  flex: 1;
  background: ${(props) => props.$bg || "#f8fafc"};
  border: 2px solid
    ${(props) => (props.$active ? props.$borderColor : "transparent")};
  border-radius: 0.75rem;
  padding: 1rem 1.25rem;
  display: flex;
  align-items: center;
  gap: 1rem;
  cursor: pointer;
  ${smoothTransition("all")}

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.06);
  }
`;

const TypeIcon = styled.div`
  width: 40px;
  height: 40px;
  border-radius: 10px;
  background: ${(props) => props.$bg};
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
`;

const TypeInfo = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
`;

const TypeValue = styled.div`
  font-size: 1.25rem;
  font-weight: 700;
  color: ${(props) => props.$color || "#1e293b"};
`;

const TypeLabel = styled.div`
  font-size: 0.75rem;
  color: #64748b;
  font-weight: 500;
`;

// Filters Section
const FiltersContainer = styled.div`
  background: linear-gradient(135deg, #ffffff 0%, #f8fafc 100%);
  border: 1px solid #e2e8f0;
  border-radius: 1rem;
  padding: 1.5rem;
  margin-bottom: 1.5rem;
`;

const FiltersHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
  cursor: pointer;
`;

const FiltersTitle = styled.div`
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-weight: 600;
  color: #1e293b;

  svg {
    color: #64748b;
  }
`;

const FiltersToggle = styled.div`
  display: flex;
  align-items: center;
  gap: 0.25rem;
  color: #64748b;
  font-size: 0.875rem;
`;

const FiltersContent = styled.div`
  display: ${(props) => (props.$expanded ? "block" : "none")};
`;

const FiltersForm = styled.form`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 1rem;
  align-items: end;
`;

const FilterGroup = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
`;

const FilterLabel = styled.label`
  font-size: 0.8rem;
  font-weight: 600;
  color: #475569;
  text-transform: uppercase;
  letter-spacing: 0.025em;
`;

const FilterSelect = styled.select`
  width: 100%;
  padding: 0.625rem 0.875rem;
  border: 1px solid #e2e8f0;
  border-radius: 0.5rem;
  font-size: 0.875rem;
  color: #1e293b;
  background: white;
  cursor: pointer;
  ${smoothTransition("all")}

  &:hover {
    border-color: #cbd5e1;
  }

  &:focus {
    outline: none;
    border-color: #2563eb;
    box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1);
  }
`;

const FilterInput = styled.input`
  width: 100%;
  padding: 0.625rem 0.875rem;
  border: 1px solid #e2e8f0;
  border-radius: 0.5rem;
  font-size: 0.875rem;
  color: #1e293b;
  background: white;
  ${smoothTransition("all")}

  &:hover {
    border-color: #cbd5e1;
  }

  &:focus {
    outline: none;
    border-color: #2563eb;
    box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1);
  }
`;

const FilterActions = styled.div`
  display: flex;
  gap: 0.75rem;
  padding-top: 0.25rem;
`;

const FilterButton = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  padding: 0.625rem 1.25rem;
  border-radius: 0.5rem;
  font-size: 0.875rem;
  font-weight: 500;
  cursor: pointer;
  ${smoothTransition("all")}

  ${(props) =>
    props.$primary
      ? `
    background: linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%);
    border: none;
    color: white;
    box-shadow: 0 2px 8px rgba(37, 99, 235, 0.3);

    &:hover {
      background: linear-gradient(135deg, #1d4ed8 0%, #1e40af 100%);
      box-shadow: 0 4px 12px rgba(37, 99, 235, 0.4);
    }
  `
      : `
    background: white;
    border: 1px solid #e2e8f0;
    color: #475569;

    &:hover {
      background: #f8fafc;
      border-color: #cbd5e1;
      color: #1e293b;
    }
  `}

  &:active {
    transform: scale(0.98);
  }
`;

// Quick Status Filters
const QuickFilters = styled.div`
  display: flex;
  gap: 0.75rem;
  margin-bottom: 1.5rem;
  flex-wrap: wrap;
`;

const QuickFilterButton = styled.button`
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 1rem;
  border-radius: 2rem;
  font-size: 0.8rem;
  font-weight: 500;
  cursor: pointer;
  ${smoothTransition("all")}
  border: 1px solid ${(props) =>
    props.$active ? props.$activeColor : "#e2e8f0"};
  background: ${(props) =>
    props.$active ? `${props.$activeColor}10` : "white"};
  color: ${(props) => (props.$active ? props.$activeColor : "#64748b")};

  &:hover {
    border-color: ${(props) => props.$activeColor || "#cbd5e1"};
    background: ${(props) => `${props.$activeColor || "#f1f5f9"}10`};
  }

  svg {
    width: 14px;
    height: 14px;
  }
`;

// =============================================================================
// COMPONENT
// =============================================================================

export default function SalesPageClient({
  transactions,
  products,
  cashiers,
  stats = {
    total: 0,
    active: 0,
    cancelled: 0,
    returned: 0,
    byType: { sales: 0, orders: 0 },
  },
  totalCount = 0,
  currentSortBy,
  currentSortOrder,
  currentFilters,
}) {
  // State
  const [filtersExpanded, setFiltersExpanded] = useState(true);
  const [sourceType, setSourceType] = useState(
    currentFilters.sourceType || "all"
  );
  const [status, setStatus] = useState(currentFilters.status || "all");
  const [productId, setProductId] = useState(currentFilters.productId || "");
  const [cashierId, setCashierId] = useState(currentFilters.cashierId || "");
  const [startDate, setStartDate] = useState(currentFilters.startDate || "");
  const [endDate, setEndDate] = useState(currentFilters.endDate || "");

  // Update URL with filters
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

  // Handle source type change (quick filter)
  const handleSourceTypeChange = (newSourceType) => {
    setSourceType(newSourceType);
    updateFilters({
      sourceType: newSourceType,
      status,
      productId,
      cashierId,
      startDate,
      endDate,
    });
  };

  // Handle status change (quick filter)
  const handleStatusChange = (newStatus) => {
    setStatus(newStatus);
    updateFilters({
      sourceType,
      status: newStatus,
      productId,
      cashierId,
      startDate,
      endDate,
    });
  };

  // Handle filter form submit
  const handleFilterSubmit = (event) => {
    event.preventDefault();
    updateFilters({
      sourceType,
      status,
      productId,
      cashierId,
      startDate,
      endDate,
    });
  };

  // Handle reset filters
  const handleResetFilters = () => {
    setSourceType("all");
    setStatus("all");
    setProductId("");
    setCashierId("");
    setStartDate("");
    setEndDate("");

    navigate.to("/dashboard/sales");
  };

  // Handle refresh
  const handleRefresh = () => {
    navigate.refresh();
  };

  // Get page title based on filters
  const getPageTitle = () => {
    if (sourceType === "SALE") return "Ventes Rapides";
    if (sourceType === "ORDER") return "Commandes";
    return "Historique des Transactions";
  };

  // Product options
  const productOptions = [
    { value: "", label: "Tous les produits" },
    ...products.map((product) => ({
      value: product.id || product._id,
      label: product.name,
    })),
  ];

  // Cashier options
  const cashierOptions = [
    { value: "", label: "Tous les caissiers" },
    ...cashiers.map((user) => ({
      value: user.id || user._id,
      label: user.name || user.email,
    })),
  ];

  return (
    <PageContainer>
      {/* Header */}
      <PageHeader>
        <TitleSection>
          <PageTitle>
            <TrendingUp size={28} />
            {getPageTitle()}
          </PageTitle>
          <PageSubtitle>
            Suivi et gestion des transactions - Vue Manager
          </PageSubtitle>
        </TitleSection>
        <RefreshButton onClick={handleRefresh}>
          <RefreshCw size={16} />
          Actualiser
        </RefreshButton>
      </PageHeader>

      {/* Stats Cards */}
      <StatsGrid>
        <StatCard $accentColor="#2563eb">
          <StatIcon $bg="linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)">
            <TrendingUp size={24} />
          </StatIcon>
          <StatValue>{stats.total || totalCount || 0}</StatValue>
          <StatLabel>Total Transactions</StatLabel>
        </StatCard>

        <StatCard
          $borderColor="#22c55e30"
          $accentColor="#22c55e"
          $clickable
          $active={status === "active"}
          $activeColor="#22c55e"
          onClick={() =>
            handleStatusChange(status === "active" ? "all" : "active")
          }
        >
          <StatIcon
            $bg="linear-gradient(135deg, #22c55e 0%, #16a34a 100%)"
            $shadow="rgba(34, 197, 94, 0.3)"
          >
            <CheckCircle size={24} />
          </StatIcon>
          <StatValue $color="#22c55e">{stats.active || 0}</StatValue>
          <StatLabel>Actives</StatLabel>
        </StatCard>

        <StatCard
          $borderColor="#f59e0b30"
          $accentColor="#f59e0b"
          $clickable
          $active={status === "returned"}
          $activeColor="#f59e0b"
          onClick={() =>
            handleStatusChange(status === "returned" ? "all" : "returned")
          }
        >
          <StatIcon
            $bg="linear-gradient(135deg, #f59e0b 0%, #d97706 100%)"
            $shadow="rgba(245, 158, 11, 0.3)"
          >
            <RotateCcw size={24} />
          </StatIcon>
          <StatValue $color="#f59e0b">{stats.returned || 0}</StatValue>
          <StatLabel>Retournées</StatLabel>
        </StatCard>

        <StatCard
          $borderColor="#ef444430"
          $accentColor="#ef4444"
          $clickable
          $active={status === "cancelled"}
          $activeColor="#ef4444"
          onClick={() =>
            handleStatusChange(status === "cancelled" ? "all" : "cancelled")
          }
        >
          <StatIcon
            $bg="linear-gradient(135deg, #ef4444 0%, #dc2626 100%)"
            $shadow="rgba(239, 68, 68, 0.3)"
          >
            <XCircle size={24} />
          </StatIcon>
          <StatValue $color="#ef4444">{stats.cancelled || 0}</StatValue>
          <StatLabel>Annulées</StatLabel>
        </StatCard>
      </StatsGrid>

      {/* Type Stats */}
      <TypeStatsRow>
        <TypeStatCard
          $bg="#e3f2fd10"
          $borderColor="#1976d2"
          $active={sourceType === "SALE"}
          onClick={() =>
            handleSourceTypeChange(sourceType === "SALE" ? "all" : "SALE")
          }
        >
          <TypeIcon $bg="linear-gradient(135deg, #1976d2 0%, #1565c0 100%)">
            <ShoppingCart size={20} />
          </TypeIcon>
          <TypeInfo>
            <TypeValue $color="#1976d2">{stats.byType?.sales || 0}</TypeValue>
            <TypeLabel>Ventes Rapides</TypeLabel>
          </TypeInfo>
        </TypeStatCard>

        <TypeStatCard
          $bg="#f3e5f510"
          $borderColor="#7b1fa2"
          $active={sourceType === "ORDER"}
          onClick={() =>
            handleSourceTypeChange(sourceType === "ORDER" ? "all" : "ORDER")
          }
        >
          <TypeIcon $bg="linear-gradient(135deg, #7b1fa2 0%, #6a1b9a 100%)">
            <Package size={20} />
          </TypeIcon>
          <TypeInfo>
            <TypeValue $color="#7b1fa2">{stats.byType?.orders || 0}</TypeValue>
            <TypeLabel>Commandes</TypeLabel>
          </TypeInfo>
        </TypeStatCard>
      </TypeStatsRow>

      {/* Filters */}
      <FiltersContainer>
        <FiltersHeader onClick={() => setFiltersExpanded(!filtersExpanded)}>
          <FiltersTitle>
            <Filter size={18} />
            Filtres avancés
          </FiltersTitle>
          <FiltersToggle>
            {filtersExpanded ? "Masquer" : "Afficher"}
            {filtersExpanded ? (
              <ChevronUp size={16} />
            ) : (
              <ChevronDown size={16} />
            )}
          </FiltersToggle>
        </FiltersHeader>

        <FiltersContent $expanded={filtersExpanded}>
          <FiltersForm onSubmit={handleFilterSubmit}>
            <FilterGroup>
              <FilterLabel>
                <User
                  size={12}
                  style={{ marginRight: "4px", verticalAlign: "middle" }}
                />
                Caissier
              </FilterLabel>
              <FilterSelect
                value={cashierId}
                onChange={(e) => setCashierId(e.target.value)}
              >
                {cashierOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </FilterSelect>
            </FilterGroup>

            <FilterGroup>
              <FilterLabel>
                <Package
                  size={12}
                  style={{ marginRight: "4px", verticalAlign: "middle" }}
                />
                Produit
              </FilterLabel>
              <FilterSelect
                value={productId}
                onChange={(e) => setProductId(e.target.value)}
              >
                {productOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </FilterSelect>
            </FilterGroup>

            <FilterGroup>
              <FilterLabel>
                <Calendar
                  size={12}
                  style={{ marginRight: "4px", verticalAlign: "middle" }}
                />
                Date début
              </FilterLabel>
              <FilterInput
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </FilterGroup>

            <FilterGroup>
              <FilterLabel>
                <Calendar
                  size={12}
                  style={{ marginRight: "4px", verticalAlign: "middle" }}
                />
                Date fin
              </FilterLabel>
              <FilterInput
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                min={startDate || undefined}
              />
            </FilterGroup>

            <FilterActions>
              <FilterButton type="submit" $primary>
                <Search size={14} />
                Rechercher
              </FilterButton>
              <FilterButton type="button" onClick={handleResetFilters}>
                Réinitialiser
              </FilterButton>
            </FilterActions>
          </FiltersForm>
        </FiltersContent>
      </FiltersContainer>

      {/* Quick Status Filters */}
      <QuickFilters>
        <QuickFilterButton
          $active={status === "all"}
          $activeColor="#2563eb"
          onClick={() => handleStatusChange("all")}
        >
          Tous ({stats.total || 0})
        </QuickFilterButton>
        <QuickFilterButton
          $active={status === "active"}
          $activeColor="#22c55e"
          onClick={() => handleStatusChange("active")}
        >
          <CheckCircle />
          Actives ({stats.active || 0})
        </QuickFilterButton>
        <QuickFilterButton
          $active={status === "returned"}
          $activeColor="#f59e0b"
          onClick={() => handleStatusChange("returned")}
        >
          <RotateCcw />
          Retournées ({stats.returned || 0})
        </QuickFilterButton>
        <QuickFilterButton
          $active={status === "cancelled"}
          $activeColor="#ef4444"
          onClick={() => handleStatusChange("cancelled")}
        >
          <XCircle />
          Annulées ({stats.cancelled || 0})
        </QuickFilterButton>
      </QuickFilters>
    </PageContainer>
  );
}
