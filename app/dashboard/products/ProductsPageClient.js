/**
 * ProductsPageClient - Professional Manager Dashboard
 *
 * Enterprise-grade UI for product management.
 * Features professional stats cards, smart filters, and clear actions.
 */

"use client";

import { useState, useCallback } from "react";
import { navigate } from "@/lib/navigation";
import Link from "next/link";
import styled from "styled-components";
import { fadeIn, smoothTransition } from "@/components/motion";
import {
  Package,
  Filter,
  CheckCircle,
  AlertTriangle,
  XCircle,
  RefreshCw,
  Plus,
  Search,
  ChevronDown,
  ChevronUp,
  Tag,
  Layers,
  DollarSign,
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
    color: #8b5cf6;
  }
`;

const PageSubtitle = styled.p`
  font-size: 0.9rem;
  color: #64748b;
  margin: 0;
`;

const HeaderActions = styled.div`
  display: flex;
  gap: 0.75rem;
`;

const ActionButton = styled.button`
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.625rem 1rem;
  border-radius: 0.5rem;
  font-size: 0.875rem;
  font-weight: 500;
  cursor: pointer;
  ${smoothTransition("all")}

  ${(props) =>
    props.$primary
      ? `
    background: linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%);
    border: none;
    color: white;
    box-shadow: 0 2px 8px rgba(139, 92, 246, 0.3);

    &:hover {
      background: linear-gradient(135deg, #7c3aed 0%, #6d28d9 100%);
      box-shadow: 0 4px 12px rgba(139, 92, 246, 0.4);
    }
  `
      : `
    background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
    border: 1px solid #e2e8f0;
    color: #475569;

    &:hover {
      background: linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 100%);
      border-color: #cbd5e1;
      color: #1e293b;
    }
  `}

  &:active {
    transform: scale(0.98);
  }
`;

// Stats Grid
const StatsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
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
    border-color: ${props.$activeColor || "#8b5cf6"};
    box-shadow: 0 0 0 2px ${props.$activeColor || "#8b5cf6"}20;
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
  width: 44px;
  height: 44px;
  border-radius: 12px;
  background: ${(props) =>
    props.$bg || "linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)"};
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  box-shadow: 0 4px 12px
    ${(props) => props.$shadow || "rgba(139, 92, 246, 0.3)"};
`;

const StatValue = styled.div`
  font-size: 1.5rem;
  font-weight: 700;
  color: ${(props) => props.$color || "#1e293b"};
  line-height: 1;
`;

const StatLabel = styled.div`
  font-size: 0.75rem;
  color: #64748b;
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: 0.025em;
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
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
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
  display: flex;
  align-items: center;
  gap: 0.25rem;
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
    border-color: #8b5cf6;
    box-shadow: 0 0 0 3px rgba(139, 92, 246, 0.1);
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
    border-color: #8b5cf6;
    box-shadow: 0 0 0 3px rgba(139, 92, 246, 0.1);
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
    background: linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%);
    border: none;
    color: white;
    box-shadow: 0 2px 8px rgba(139, 92, 246, 0.3);

    &:hover {
      background: linear-gradient(135deg, #7c3aed 0%, #6d28d9 100%);
      box-shadow: 0 4px 12px rgba(139, 92, 246, 0.4);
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

// Quick Filters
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

// Search Bar
const SearchContainer = styled.div`
  position: relative;
  margin-bottom: 1.5rem;
`;

const SearchInput = styled.input`
  width: 100%;
  padding: 0.875rem 1rem 0.875rem 3rem;
  border: 1px solid #e2e8f0;
  border-radius: 0.75rem;
  font-size: 0.9rem;
  color: #1e293b;
  background: white;
  ${smoothTransition("all")}

  &::placeholder {
    color: #94a3b8;
  }

  &:hover {
    border-color: #cbd5e1;
  }

  &:focus {
    outline: none;
    border-color: #8b5cf6;
    box-shadow: 0 0 0 3px rgba(139, 92, 246, 0.1);
  }
`;

const SearchIcon = styled.div`
  position: absolute;
  left: 1rem;
  top: 50%;
  transform: translateY(-50%);
  color: #94a3b8;
`;

// =============================================================================
// COMPONENT
// =============================================================================

export default function ProductsPageClient({
  products: _products, // Used by parent for ProductTable
  brands,
  categories,
  subCategories,
  stats = {
    total: 0,
    inStock: 0,
    lowStock: 0,
    outOfStock: 0,
    needsAttention: 0,
  },
  totalCount = 0,
  currentFilters,
}) {
  // State
  const [filtersExpanded, setFiltersExpanded] = useState(false);
  const [stockLevel, setStockLevel] = useState(
    currentFilters?.stockLevel || ""
  );
  const [brandId, setBrandId] = useState(currentFilters?.brandId || "");
  const [categoryId, setCategoryId] = useState(
    currentFilters?.categoryId || ""
  );
  const [subCategoryId, setSubCategoryId] = useState(
    currentFilters?.subCategoryId || ""
  );
  const [searchName, setSearchName] = useState(currentFilters?.name || "");
  const [minPrice, setMinPrice] = useState(currentFilters?.minPrice || "");
  const [maxPrice, setMaxPrice] = useState(currentFilters?.maxPrice || "");

  // Filter subcategories by selected category
  const availableSubCategories = categoryId
    ? subCategories.filter(
        (sc) =>
          sc.category?.id === categoryId ||
          sc.category?._id?.toString() === categoryId
      )
    : [];

  // Update URL with filters
  const updateFilters = useCallback((newFilters) => {
    navigate.updateParams({
      ...newFilters,
      page: "1",
    });
  }, []);

  // Handle stock level change (quick filter)
  const handleStockLevelChange = (newStockLevel) => {
    const level = stockLevel === newStockLevel ? "" : newStockLevel;
    setStockLevel(level);
    updateFilters({
      stockLevel: level,
      brandId,
      categoryId,
      subCategoryId,
      name: searchName,
      minPrice,
      maxPrice,
    });
  };

  // Handle category change - clear subcategory
  const handleCategoryChange = (newCategoryId) => {
    setCategoryId(newCategoryId);
    setSubCategoryId("");
  };

  // Handle filter form submit
  const handleFilterSubmit = (event) => {
    event.preventDefault();
    updateFilters({
      stockLevel,
      brandId,
      categoryId,
      subCategoryId,
      name: searchName,
      minPrice,
      maxPrice,
    });
  };

  // Handle reset filters
  const handleResetFilters = () => {
    setStockLevel("");
    setBrandId("");
    setCategoryId("");
    setSubCategoryId("");
    setSearchName("");
    setMinPrice("");
    setMaxPrice("");

    navigate.to("/dashboard/products");
  };

  // Handle refresh
  const handleRefresh = () => {
    navigate.refresh();
  };

  // Handle search submit
  const handleSearchSubmit = (event) => {
    event.preventDefault();
    updateFilters({
      stockLevel,
      brandId,
      categoryId,
      subCategoryId,
      name: searchName,
      minPrice,
      maxPrice,
    });
  };

  // Prepare options
  const brandOptions = [
    { value: "", label: "Toutes les marques" },
    ...brands.map((brand) => ({
      value: brand.id || brand._id,
      label: brand.name,
    })),
  ];

  const categoryOptions = [
    { value: "", label: "Toutes les catégories" },
    ...categories.map((cat) => ({
      value: cat.id || cat._id,
      label: cat.name,
    })),
  ];

  const subCategoryOptions = [
    { value: "", label: "Toutes les sous-catégories" },
    ...availableSubCategories.map((sc) => ({
      value: sc.id || sc._id,
      label: sc.name,
    })),
  ];

  return (
    <PageContainer>
      {/* Header */}
      <PageHeader>
        <TitleSection>
          <PageTitle>
            <Package size={28} />
            Gestion des Produits
          </PageTitle>
          <PageSubtitle>Catalogue et inventaire - Vue Manager</PageSubtitle>
        </TitleSection>
        <HeaderActions>
          <ActionButton onClick={handleRefresh}>
            <RefreshCw size={16} />
            Actualiser
          </ActionButton>
          <ActionButton as={Link} href="/dashboard/products/new" $primary>
            <Plus size={16} />
            Nouveau produit
          </ActionButton>
        </HeaderActions>
      </PageHeader>

      {/* Stats Cards */}
      <StatsGrid>
        <StatCard $accentColor="#8b5cf6">
          <StatIcon $bg="linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)">
            <Package size={22} />
          </StatIcon>
          <StatValue>{stats.total || totalCount || 0}</StatValue>
          <StatLabel>Total Produits</StatLabel>
        </StatCard>

        <StatCard
          $borderColor="#22c55e30"
          $accentColor="#22c55e"
          $clickable
          $active={stockLevel === "inStock"}
          $activeColor="#22c55e"
          onClick={() => handleStockLevelChange("inStock")}
        >
          <StatIcon
            $bg="linear-gradient(135deg, #22c55e 0%, #16a34a 100%)"
            $shadow="rgba(34, 197, 94, 0.3)"
          >
            <CheckCircle size={22} />
          </StatIcon>
          <StatValue $color="#22c55e">{stats.inStock || 0}</StatValue>
          <StatLabel>En Stock</StatLabel>
        </StatCard>

        <StatCard
          $borderColor="#f59e0b30"
          $accentColor="#f59e0b"
          $clickable
          $active={stockLevel === "lowStock"}
          $activeColor="#f59e0b"
          onClick={() => handleStockLevelChange("lowStock")}
        >
          <StatIcon
            $bg="linear-gradient(135deg, #f59e0b 0%, #d97706 100%)"
            $shadow="rgba(245, 158, 11, 0.3)"
          >
            <AlertTriangle size={22} />
          </StatIcon>
          <StatValue $color="#f59e0b">{stats.lowStock || 0}</StatValue>
          <StatLabel>Stock Faible</StatLabel>
        </StatCard>

        <StatCard
          $borderColor="#ef444430"
          $accentColor="#ef4444"
          $clickable
          $active={stockLevel === "outOfStock"}
          $activeColor="#ef4444"
          onClick={() => handleStockLevelChange("outOfStock")}
        >
          <StatIcon
            $bg="linear-gradient(135deg, #ef4444 0%, #dc2626 100%)"
            $shadow="rgba(239, 68, 68, 0.3)"
          >
            <XCircle size={22} />
          </StatIcon>
          <StatValue $color="#ef4444">{stats.outOfStock || 0}</StatValue>
          <StatLabel>Rupture</StatLabel>
        </StatCard>
      </StatsGrid>

      {/* Search Bar */}
      <SearchContainer>
        <form onSubmit={handleSearchSubmit}>
          <SearchIcon>
            <Search size={18} />
          </SearchIcon>
          <SearchInput
            type="text"
            placeholder="Rechercher un produit par nom, référence ou modèle..."
            value={searchName}
            onChange={(e) => setSearchName(e.target.value)}
          />
        </form>
      </SearchContainer>

      {/* Quick Filters */}
      <QuickFilters>
        <QuickFilterButton
          $active={!stockLevel}
          $activeColor="#8b5cf6"
          onClick={() => handleStockLevelChange("")}
        >
          Tous ({stats.total || 0})
        </QuickFilterButton>
        <QuickFilterButton
          $active={stockLevel === "inStock"}
          $activeColor="#22c55e"
          onClick={() => handleStockLevelChange("inStock")}
        >
          <CheckCircle />
          En stock ({stats.inStock || 0})
        </QuickFilterButton>
        <QuickFilterButton
          $active={stockLevel === "lowStock"}
          $activeColor="#f59e0b"
          onClick={() => handleStockLevelChange("lowStock")}
        >
          <AlertTriangle />
          Stock faible ({stats.lowStock || 0})
        </QuickFilterButton>
        <QuickFilterButton
          $active={stockLevel === "outOfStock"}
          $activeColor="#ef4444"
          onClick={() => handleStockLevelChange("outOfStock")}
        >
          <XCircle />
          Rupture ({stats.outOfStock || 0})
        </QuickFilterButton>
      </QuickFilters>

      {/* Advanced Filters */}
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
                <Tag size={12} />
                Marque
              </FilterLabel>
              <FilterSelect
                value={brandId}
                onChange={(e) => setBrandId(e.target.value)}
              >
                {brandOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </FilterSelect>
            </FilterGroup>

            <FilterGroup>
              <FilterLabel>
                <Layers size={12} />
                Catégorie
              </FilterLabel>
              <FilterSelect
                value={categoryId}
                onChange={(e) => handleCategoryChange(e.target.value)}
              >
                {categoryOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </FilterSelect>
            </FilterGroup>

            <FilterGroup>
              <FilterLabel>
                <Layers size={12} />
                Sous-catégorie
              </FilterLabel>
              <FilterSelect
                value={subCategoryId}
                onChange={(e) => setSubCategoryId(e.target.value)}
                disabled={!categoryId}
              >
                {subCategoryOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </FilterSelect>
            </FilterGroup>

            <FilterGroup>
              <FilterLabel>
                <DollarSign size={12} />
                Prix min
              </FilterLabel>
              <FilterInput
                type="number"
                placeholder="0"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                min="0"
              />
            </FilterGroup>

            <FilterGroup>
              <FilterLabel>
                <DollarSign size={12} />
                Prix max
              </FilterLabel>
              <FilterInput
                type="number"
                placeholder="∞"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                min={minPrice || "0"}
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
    </PageContainer>
  );
}
