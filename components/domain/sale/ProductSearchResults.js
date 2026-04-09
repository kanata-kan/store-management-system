/**
 * ProductSearchResults Component
 *
 * Client Component for displaying product search results.
 * Pure UI component - no business logic, no API calls.
 */

"use client";

import styled from "styled-components";
import { AppIcon } from "@/components/ui/icon";
import { EmptyState } from "@/components/ui/empty-state";

const ResultsContainer = styled.div`
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: ${(props) => props.theme.spacing.xs};
`;

const LoadingContainer = styled.div`
  padding: ${(props) => props.theme.spacing.xxl};
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: ${(props) => props.theme.spacing.md};
  color: ${(props) => props.theme.colors.muted};
`;

const LoadingText = styled.span`
  font-size: ${(props) => props.theme.typography.fontSize.base};
  color: ${(props) => props.theme.colors.muted};
`;

const ProductList = styled.ul`
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: ${(props) => props.theme.spacing.xs};
`;

const ProductItem = styled.li`
  background: ${(props) => props.theme.colors.surface};
  border: 1px solid ${(props) => props.theme.colors.border};
  border-left: 3px solid ${(props) => props.theme.colors.primary};
  border-radius: ${(props) => props.theme.borderRadius.md};
  padding: ${(props) => props.theme.spacing.sm};
  cursor: pointer;
  transition: all ${(props) => props.theme.motion?.duration?.fast || "150ms"}
    ease;
  min-height: 50px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: ${(props) => props.theme.spacing.sm};
  position: relative;

  &:hover {
    background: ${(props) => props.theme.colors.elevation2};
    border-left-color: ${(props) => props.theme.colors.primary};
    border-left-width: 4px;
  }

  &:active {
    background: ${(props) => props.theme.colors.elevation2};
  }

  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    flex-direction: column;
    align-items: flex-start;
    min-height: 60px;
    gap: ${(props) => props.theme.spacing.xs};
  }

  ${(props) =>
    props.$outOfStock &&
    `
    opacity: 0.7;
    background: ${props.theme.colors.errorLight};
    border-left-color: ${props.theme.colors.error};
  `}

  ${(props) =>
    props.$lowStock &&
    `
    background: ${props.theme.colors.warningLight};
    border-left-color: ${props.theme.colors.warning};
  `}
`;

const ProductInfo = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: ${(props) => props.theme.spacing.sm};
  min-width: 0;
  z-index: 1;
`;

// 🔒 REFERENCE-FIRST: Reference is THE PRIMARY identifier - FIRST LINE, LARGEST, STRONGEST
// NON-NEGOTIABLE: Cashiers identify products by reference at a glance
const ProductReference = styled.div`
  font-family: "Consolas", "Monaco", monospace;
  font-size: ${(props) => props.theme.typography.fontSize.lg};
  font-weight: ${(props) => props.theme.typography.fontWeight.bold};
  color: ${(props) => props.theme.colors.primary};
  background: ${(props) => props.theme.colors.primaryLight};
  padding: 4px 10px;
  border-radius: ${(props) => props.theme.borderRadius.sm};
  border: 2px solid ${(props) => props.theme.colors.primary};
  letter-spacing: 0.5px;
  white-space: nowrap;
  display: inline-block;
  margin-bottom: ${(props) => props.theme.spacing.xs};

  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    font-size: ${(props) => props.theme.typography.fontSize.base};
  }
`;

// 🔒 REFERENCE-FIRST: Container for product identity (reference + designation)
const ProductIdentity = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${(props) => props.theme.spacing.xs};
`;

// 🔒 REFERENCE-FIRST: Designation is SECONDARY - smaller, below reference
const ProductDesignation = styled.div`
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  font-weight: ${(props) => props.theme.typography.fontWeight.medium};
  color: ${(props) => props.theme.colors.foreground};
  line-height: 1.3;

  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    font-size: ${(props) => props.theme.typography.fontSize.xs};
  }
`;

const ProductMeta = styled.div`
  display: flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.xs};
  font-size: ${(props) => props.theme.typography.fontSize.xs};
  color: ${(props) => props.theme.colors.foregroundSecondary};
  flex-wrap: wrap;
`;

const BrandName = styled.span`
  font-weight: ${(props) => props.theme.typography.fontWeight.normal};
  color: ${(props) => props.theme.colors.foregroundSecondary};
  font-size: ${(props) => props.theme.typography.fontSize.xs};
`;

const ProductDetails = styled.div`
  display: flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.sm};
  flex-shrink: 0;

  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    flex-direction: row;
    align-items: center;
    width: 100%;
    gap: ${(props) => props.theme.spacing.xs};
  }
`;

const StockBadge = styled.span`
  padding: 2px ${(props) => props.theme.spacing.xs};
  border-radius: ${(props) => props.theme.borderRadius.sm};
  font-size: ${(props) => props.theme.typography.fontSize.xs};
  font-weight: ${(props) => props.theme.typography.fontWeight.semibold};
  border: 1px solid transparent;
  transition: all ${(props) => props.theme.motion?.duration?.fast || "150ms"}
    ease;
  min-width: 50px;
  text-align: center;

  ${(props) =>
    props.$outOfStock &&
    `
    background: ${props.theme.colors.error};
    color: ${props.theme.colors.surface};
    border-color: ${props.theme.colors.error};
  `}

  ${(props) =>
    props.$lowStock &&
    `
    background: ${props.theme.colors.warning};
    color: ${props.theme.colors.surface};
    border-color: ${props.theme.colors.warning};
  `}

  ${(props) =>
    props.$inStock &&
    `
    background: ${props.theme.colors.success};
    color: ${props.theme.colors.surface};
    border-color: ${props.theme.colors.success};
  `}
`;

const PriceText = styled.span`
  font-size: ${(props) => props.theme.typography.fontSize.xs};
  font-weight: ${(props) => props.theme.typography.fontWeight.normal};
  color: ${(props) => props.theme.colors.foregroundSecondary};
  white-space: nowrap;

  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    font-size: ${(props) => props.theme.typography.fontSize.xs};
  }
`;

const WarrantyBadge = styled.span`
  padding: 2px ${(props) => props.theme.spacing.xs};
  border-radius: ${(props) => props.theme.borderRadius.sm};
  font-size: 10px;
  font-weight: ${(props) => props.theme.typography.fontWeight.medium};
  background: ${(props) => props.theme.colors.successLight};
  color: ${(props) => props.theme.colors.success};
  border: 1px solid ${(props) => props.theme.colors.success};
  display: inline-flex;
  align-items: center;
  gap: 2px;
`;

import {
  formatCurrencyValue,
  getCurrencySymbol,
} from "@/lib/utils/currencyConfig.js";

/**
 * Get stock badge props (uses backend stockStatus if available)
 * @param {Object} product - Product object with stockStatus from backend
 * @returns {Object} Badge props for styling
 */
/**
 * Get stock badge props - SIMPLIFIED 3-LEVEL MODEL
 * lowStockThreshold is defined by manager per product
 */
function getStockBadgeProps(product) {
  // ✅ Use stockStatus from backend (business logic in backend)
  if (product.stockStatus) {
    const { stockStatus } = product;
    if (stockStatus.isOutOfStock) {
      return { $outOfStock: true, label: stockStatus.label };
    }
    if (stockStatus.isLowStock) {
      return { $lowStock: true, label: stockStatus.label };
    }
    return { $inStock: true, label: (product.stock || 0).toString() };
  }

  // ⚠️ Fallback for backward compatibility - SIMPLIFIED 3-LEVEL MODEL
  const stock = product.stock || 0;
  if (stock === 0) {
    return { $outOfStock: true, label: "Rupture" };
  }
  // Use lowStockThreshold from product (defined by manager)
  const lowStockThreshold = product.lowStockThreshold || 3;
  if (stock > 0 && stock <= lowStockThreshold) {
    return { $lowStock: true, label: stock.toString() };
  }
  return { $inStock: true, label: stock.toString() };
}

/**
 * ProductSearchResults Component
 * @param {Object} props
 * @param {Array} props.products - Array of product objects
 * @param {Function} props.onSelect - Called when product is clicked: (product) => void
 * @param {boolean} props.isLoading - Loading state
 * @param {string} props.query - Current search query
 */
export default function ProductSearchResults({
  products = [],
  onSelect,
  isLoading = false,
  query = "",
}) {
  // Loading state
  if (isLoading) {
    return (
      <ResultsContainer>
        <LoadingContainer>
          <AppIcon name="loader" size="lg" color="muted" spinning />
          <LoadingText>Recherche en cours...</LoadingText>
        </LoadingContainer>
      </ResultsContainer>
    );
  }

  // Empty state (only show if query is not empty)
  if (query && products.length === 0) {
    return (
      <ResultsContainer>
        <EmptyState
          title="Aucun produit trouvé"
          description={`Aucun résultat pour "${query}". Essayez une autre recherche.`}
        />
      </ResultsContainer>
    );
  }

  // No query state (initial state)
  if (!query) {
    return null;
  }

  // Render product list
  return (
    <ResultsContainer>
      <ProductList>
        {products.map((product) => {
          const stock = product.stock || 0;
          // ✅ Use stockStatus from backend if available - SIMPLIFIED 3-LEVEL MODEL
          const isOutOfStock = product.stockStatus?.isOutOfStock || stock === 0;
          const isLowStock =
            product.stockStatus?.isLowStock ||
            (stock > 0 && stock <= (product.lowStockThreshold || 3));
          const brandName = product.brand?.name || "Marque inconnue";

          // Check if product has warranty
          const hasWarranty = product.warranty?.enabled === true;
          const warrantyDurationMonths =
            product.warranty?.durationMonths || null;

          return (
            <ProductItem
              key={product.id || product._id}
              onClick={() => onSelect && onSelect(product)}
              $outOfStock={isOutOfStock}
              $lowStock={isLowStock}
            >
              <ProductInfo>
                {/* 🔒 REFERENCE-FIRST: Visual hierarchy - Reference is THE identifier */}
                <ProductIdentity>
                  {/* LINE 1: Reference - LARGEST, STRONGEST, FIRST */}
                  <ProductReference>
                    {product.reference || "NO-REF"}
                  </ProductReference>
                  {/* LINE 2: Designation - Secondary commercial name */}
                  <ProductDesignation>
                    {product.specs?.designation || product.displayName}
                  </ProductDesignation>
                </ProductIdentity>
                {/* LINE 3: Tertiary info - Brand, Warranty */}
                <ProductMeta>
                  <BrandName>{brandName}</BrandName>
                  {hasWarranty && warrantyDurationMonths && (
                    <WarrantyBadge>
                      <AppIcon name="shield" size="xs" color="success" />
                      Garantie: {warrantyDurationMonths} mois
                    </WarrantyBadge>
                  )}
                </ProductMeta>
              </ProductInfo>
              <ProductDetails>
                <StockBadge {...getStockBadgeProps(product)}>
                  {getStockBadgeProps(product).label}
                </StockBadge>
                <PriceText>
                  Prix (réf.): {formatCurrencyValue(product.purchasePrice || 0)}{" "}
                  {getCurrencySymbol()}
                </PriceText>
              </ProductDetails>
            </ProductItem>
          );
        })}
      </ProductList>
    </ResultsContainer>
  );
}
