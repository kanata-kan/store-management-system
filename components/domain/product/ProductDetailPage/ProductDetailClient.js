"use client";

/**
 * ProductDetailClient
 *
 * Unified product management interface with tabs:
 * - Identité: Product identity info
 * - Prix de Vente: Inline pricing management
 * - Stock & FIFO: Stock management
 * - Historique: Sales history
 */

import { useState } from "react";
import { navigate } from "@/lib/navigation";
import styled from "styled-components";
import Link from "next/link";
import { AppIcon, Button } from "@/components/ui";
import {
  formatCurrencyValue,
  getCurrencySymbol,
} from "@/lib/utils/currencyConfig.js";

// ============================================
// STYLED COMPONENTS
// ============================================

const PageContainer = styled.div`
  max-width: 1200px;
  margin: 0 auto;
  padding: ${(props) => props.theme.spacing.xl};
`;

const PageHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: ${(props) => props.theme.spacing.xl};
  gap: ${(props) => props.theme.spacing.lg};

  @media (max-width: 768px) {
    flex-direction: column;
  }
`;

const ProductInfo = styled.div`
  flex: 1;
`;

const ProductName = styled.h1`
  font-size: ${(props) => props.theme.typography.fontSize["2xl"]};
  font-weight: ${(props) => props.theme.typography.fontWeight.bold};
  color: ${(props) => props.theme.colors.foreground};
  margin: 0 0 ${(props) => props.theme.spacing.xs} 0;
`;

const ProductReference = styled.div`
  font-family: monospace;
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  color: ${(props) => props.theme.colors.foregroundSecondary};
  background: ${(props) => props.theme.colors.surfaceHover};
  padding: ${(props) => props.theme.spacing.xs}
    ${(props) => props.theme.spacing.sm};
  border-radius: ${(props) => props.theme.borderRadius.sm};
  display: inline-block;
`;

const HeaderActions = styled.div`
  display: flex;
  gap: ${(props) => props.theme.spacing.sm};
`;

// Status Cards
const StatusCardsContainer = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: ${(props) => props.theme.spacing.md};
  margin-bottom: ${(props) => props.theme.spacing.xl};
`;

const StatusCard = styled.div`
  background: ${(props) => props.theme.colors.surface};
  border: 1px solid ${(props) => props.theme.colors.border};
  border-radius: ${(props) => props.theme.borderRadius.lg};
  padding: ${(props) => props.theme.spacing.lg};
  display: flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.md};
  transition: all 0.2s ease-in-out;

  &:hover {
    box-shadow: ${(props) => props.theme.shadows.md};
    border-color: ${(props) => props.theme.colors.borderLight};
  }

  ${(props) =>
    props.$status === "success" &&
    `
    border-left: 4px solid ${props.theme.colors.success};
  `}

  ${(props) =>
    props.$status === "warning" &&
    `
    border-left: 4px solid ${props.theme.colors.warning};
  `}

  ${(props) =>
    props.$status === "error" &&
    `
    border-left: 4px solid ${props.theme.colors.error};
  `}

  ${(props) =>
    props.$status === "info" &&
    `
    border-left: 4px solid ${props.theme.colors.primary};
  `}
`;

const StatusIconWrapper = styled.div`
  width: 48px;
  height: 48px;
  border-radius: ${(props) => props.theme.borderRadius.full};
  display: flex;
  align-items: center;
  justify-content: center;

  ${(props) =>
    props.$status === "success" &&
    `
    background: ${props.theme.colors.successLight};
    color: ${props.theme.colors.success};
  `}

  ${(props) =>
    props.$status === "warning" &&
    `
    background: ${props.theme.colors.warningLight};
    color: ${props.theme.colors.warning};
  `}

  ${(props) =>
    props.$status === "error" &&
    `
    background: ${props.theme.colors.errorLight};
    color: ${props.theme.colors.error};
  `}

  ${(props) =>
    props.$status === "info" &&
    `
    background: ${props.theme.colors.primaryLight};
    color: ${props.theme.colors.primary};
  `}
`;

const StatusContent = styled.div`
  flex: 1;
`;

const StatusLabel = styled.div`
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  color: ${(props) => props.theme.colors.foregroundSecondary};
  margin-bottom: ${(props) => props.theme.spacing.xs};
`;

const StatusValue = styled.div`
  font-size: ${(props) => props.theme.typography.fontSize.lg};
  font-weight: ${(props) => props.theme.typography.fontWeight.semibold};
  color: ${(props) => props.theme.colors.foreground};
`;

// Tabs
const TabsContainer = styled.div`
  background: ${(props) => props.theme.colors.surface};
  border: 1px solid ${(props) => props.theme.colors.border};
  border-radius: ${(props) => props.theme.borderRadius.lg};
  overflow: hidden;
`;

const TabsHeader = styled.div`
  display: flex;
  border-bottom: 1px solid ${(props) => props.theme.colors.border};
  background: ${(props) => props.theme.colors.surfaceHover};
  overflow-x: auto;
`;

const Tab = styled.button`
  flex: 1;
  min-width: 150px;
  padding: ${(props) => props.theme.spacing.md}
    ${(props) => props.theme.spacing.lg};
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  font-weight: ${(props) => props.theme.typography.fontWeight.medium};
  color: ${(props) =>
    props.$active
      ? props.theme.colors.primary
      : props.theme.colors.foregroundSecondary};
  background: ${(props) =>
    props.$active ? props.theme.colors.surface : "transparent"};
  border: none;
  border-bottom: 2px solid
    ${(props) => (props.$active ? props.theme.colors.primary : "transparent")};
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: ${(props) => props.theme.spacing.sm};
  transition: all 0.2s ease-in-out;

  &:hover {
    color: ${(props) => props.theme.colors.primary};
    background: ${(props) => props.theme.colors.surface};
  }
`;

const TabBadge = styled.span`
  padding: 2px 8px;
  border-radius: ${(props) => props.theme.borderRadius.full};
  font-size: ${(props) => props.theme.typography.fontSize.xs};
  font-weight: ${(props) => props.theme.typography.fontWeight.medium};

  ${(props) =>
    props.$variant === "warning" &&
    `
    background: ${props.theme.colors.warningLight};
    color: ${props.theme.colors.warning};
  `}

  ${(props) =>
    props.$variant === "error" &&
    `
    background: ${props.theme.colors.errorLight};
    color: ${props.theme.colors.error};
  `}

  ${(props) =>
    props.$variant === "success" &&
    `
    background: ${props.theme.colors.successLight};
    color: ${props.theme.colors.success};
  `}
`;

const TabContent = styled.div`
  padding: ${(props) => props.theme.spacing.xl};
`;

// Tab Panel Components
const SectionTitle = styled.h3`
  font-size: ${(props) => props.theme.typography.fontSize.lg};
  font-weight: ${(props) => props.theme.typography.fontWeight.semibold};
  color: ${(props) => props.theme.colors.foreground};
  margin: 0 0 ${(props) => props.theme.spacing.lg} 0;
  display: flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.sm};
`;

const InfoGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: ${(props) => props.theme.spacing.lg};
`;

const InfoItem = styled.div`
  padding: ${(props) => props.theme.spacing.md};
  background: ${(props) => props.theme.colors.surfaceHover};
  border-radius: ${(props) => props.theme.borderRadius.md};
`;

const InfoLabel = styled.div`
  font-size: ${(props) => props.theme.typography.fontSize.xs};
  color: ${(props) => props.theme.colors.foregroundSecondary};
  text-transform: uppercase;
  letter-spacing: 0.5px;
  margin-bottom: ${(props) => props.theme.spacing.xs};
`;

const InfoValue = styled.div`
  font-size: ${(props) => props.theme.typography.fontSize.md};
  font-weight: ${(props) => props.theme.typography.fontWeight.medium};
  color: ${(props) => props.theme.colors.foreground};
`;

// Pricing Section
const PricingForm = styled.div`
  max-width: 600px;
`;

const PricingRow = styled.div`
  display: flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.md};
  margin-bottom: ${(props) => props.theme.spacing.lg};
`;

const PriceInput = styled.div`
  flex: 1;
`;

const PriceLabel = styled.label`
  display: block;
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  font-weight: ${(props) => props.theme.typography.fontWeight.medium};
  color: ${(props) => props.theme.colors.foreground};
  margin-bottom: ${(props) => props.theme.spacing.xs};
`;

const PriceInputField = styled.input`
  width: 100%;
  padding: ${(props) => props.theme.spacing.md};
  font-size: ${(props) => props.theme.typography.fontSize.lg};
  border: 1px solid ${(props) => props.theme.colors.border};
  border-radius: ${(props) => props.theme.borderRadius.md};
  background: ${(props) => props.theme.colors.surface};
  color: ${(props) => props.theme.colors.foreground};
  transition: all 0.2s ease-in-out;

  &:focus {
    outline: none;
    border-color: ${(props) => props.theme.colors.primary};
    box-shadow: 0 0 0 3px ${(props) => props.theme.colors.primaryLight};
  }
`;

const PriceArrow = styled.div`
  color: ${(props) => props.theme.colors.foregroundSecondary};
  font-size: 24px;
  margin-top: 24px;
`;

const PricingHelp = styled.p`
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  color: ${(props) => props.theme.colors.foregroundSecondary};
  margin: 0 0 ${(props) => props.theme.spacing.lg} 0;
  padding: ${(props) => props.theme.spacing.md};
  background: ${(props) => props.theme.colors.primaryLight}30;
  border-radius: ${(props) => props.theme.borderRadius.md};
  display: flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.sm};
`;

const ActionButtons = styled.div`
  display: flex;
  gap: ${(props) => props.theme.spacing.sm};
  margin-top: ${(props) => props.theme.spacing.lg};
`;

// Stock Section
const StockInfo = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: ${(props) => props.theme.spacing.md};
  margin-bottom: ${(props) => props.theme.spacing.xl};
`;

const QuickStockForm = styled.div`
  max-width: 500px;
  padding: ${(props) => props.theme.spacing.lg};
  background: ${(props) => props.theme.colors.surfaceHover};
  border-radius: ${(props) => props.theme.borderRadius.lg};
  margin-top: ${(props) => props.theme.spacing.lg};
`;

const FormRow = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: ${(props) => props.theme.spacing.md};
  margin-bottom: ${(props) => props.theme.spacing.md};
`;

const FormGroup = styled.div`
  margin-bottom: ${(props) => props.theme.spacing.md};
`;

const FormLabel = styled.label`
  display: block;
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  font-weight: ${(props) => props.theme.typography.fontWeight.medium};
  color: ${(props) => props.theme.colors.foreground};
  margin-bottom: ${(props) => props.theme.spacing.xs};
`;

const FormInput = styled.input`
  width: 100%;
  padding: ${(props) => props.theme.spacing.sm}
    ${(props) => props.theme.spacing.md};
  font-size: ${(props) => props.theme.typography.fontSize.md};
  border: 1px solid ${(props) => props.theme.colors.border};
  border-radius: ${(props) => props.theme.borderRadius.md};
  background: ${(props) => props.theme.colors.surface};
  color: ${(props) => props.theme.colors.foreground};
  transition: all 0.2s ease-in-out;

  &:focus {
    outline: none;
    border-color: ${(props) => props.theme.colors.primary};
    box-shadow: 0 0 0 3px ${(props) => props.theme.colors.primaryLight};
  }
`;

const FormSelect = styled.select`
  width: 100%;
  padding: ${(props) => props.theme.spacing.sm}
    ${(props) => props.theme.spacing.md};
  font-size: ${(props) => props.theme.typography.fontSize.md};
  border: 1px solid ${(props) => props.theme.colors.border};
  border-radius: ${(props) => props.theme.borderRadius.md};
  background: ${(props) => props.theme.colors.surface};
  color: ${(props) => props.theme.colors.foreground};
  transition: all 0.2s ease-in-out;

  &:focus {
    outline: none;
    border-color: ${(props) => props.theme.colors.primary};
    box-shadow: 0 0 0 3px ${(props) => props.theme.colors.primaryLight};
  }
`;

// History Section
const HistoryList = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${(props) => props.theme.spacing.sm};
`;

const HistoryItem = styled.div`
  display: flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.md};
  padding: ${(props) => props.theme.spacing.md};
  background: ${(props) => props.theme.colors.surfaceHover};
  border-radius: ${(props) => props.theme.borderRadius.md};
`;

const HistoryIcon = styled.div`
  width: 40px;
  height: 40px;
  border-radius: ${(props) => props.theme.borderRadius.full};
  display: flex;
  align-items: center;
  justify-content: center;

  ${(props) =>
    props.$type === "sale" &&
    `
    background: ${props.theme.colors.successLight};
    color: ${props.theme.colors.success};
  `}

  ${(props) =>
    props.$type === "stock" &&
    `
    background: ${props.theme.colors.primaryLight};
    color: ${props.theme.colors.primary};
  `}
`;

const HistoryContent = styled.div`
  flex: 1;
`;

const HistoryTitle = styled.div`
  font-weight: ${(props) => props.theme.typography.fontWeight.medium};
  color: ${(props) => props.theme.colors.foreground};
`;

const HistoryMeta = styled.div`
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  color: ${(props) => props.theme.colors.foregroundSecondary};
`;

const HistoryAmount = styled.div`
  font-weight: ${(props) => props.theme.typography.fontWeight.semibold};
  color: ${(props) => props.theme.colors.foreground};
`;

const EmptyHistory = styled.div`
  text-align: center;
  padding: ${(props) => props.theme.spacing.xl};
  color: ${(props) => props.theme.colors.foregroundSecondary};
`;

// ============================================
// BATCH CARD - PRO UI for Inventory Logs
// ============================================
const BatchCard = styled.div`
  background: ${(props) => props.theme.colors.surface};
  border: 1px solid ${(props) => props.theme.colors.border};
  border-radius: ${(props) => props.theme.borderRadius.lg};
  padding: ${(props) => props.theme.spacing.lg};
  margin-bottom: ${(props) => props.theme.spacing.md};
  transition: all 0.2s ease;

  &:hover {
    border-color: ${(props) => props.theme.colors.primary};
    box-shadow: ${(props) => props.theme.shadows.md};
  }

  ${(props) =>
    props.$isOpeningStock &&
    `
    border-left: 4px solid ${props.theme.colors.warning};
  `}
`;

const BatchHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: ${(props) => props.theme.spacing.md};
  padding-bottom: ${(props) => props.theme.spacing.md};
  border-bottom: 1px solid ${(props) => props.theme.colors.border};
`;

const BatchId = styled.div`
  display: flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.sm};
`;

const BatchBadge = styled.span`
  font-family: monospace;
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  font-weight: ${(props) => props.theme.typography.fontWeight.bold};
  color: ${(props) => props.theme.colors.primary};
  background: ${(props) => props.theme.colors.primaryLight};
  padding: ${(props) => props.theme.spacing.xs}
    ${(props) => props.theme.spacing.sm};
  border-radius: ${(props) => props.theme.borderRadius.sm};
`;

const BatchTag = styled.span`
  font-size: ${(props) => props.theme.typography.fontSize.xs};
  font-weight: ${(props) => props.theme.typography.fontWeight.medium};
  padding: ${(props) => props.theme.spacing.xs}
    ${(props) => props.theme.spacing.sm};
  border-radius: ${(props) => props.theme.borderRadius.full};

  ${(props) =>
    props.$variant === "warning" &&
    `
    background: ${props.theme.colors.warningLight};
    color: ${props.theme.colors.warning};
  `}

  ${(props) =>
    props.$variant === "success" &&
    `
    background: ${props.theme.colors.successLight};
    color: ${props.theme.colors.success};
  `}
`;

const BatchDate = styled.div`
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  color: ${(props) => props.theme.colors.foregroundSecondary};
  display: flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.xs};
`;

const BatchBody = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  gap: ${(props) => props.theme.spacing.md};
`;

const BatchStat = styled.div`
  padding: ${(props) => props.theme.spacing.sm};
  background: ${(props) => props.theme.colors.surfaceHover};
  border-radius: ${(props) => props.theme.borderRadius.md};
`;

const BatchStatLabel = styled.div`
  font-size: ${(props) => props.theme.typography.fontSize.xs};
  color: ${(props) => props.theme.colors.foregroundSecondary};
  text-transform: uppercase;
  letter-spacing: 0.5px;
  margin-bottom: ${(props) => props.theme.spacing.xs};
`;

const BatchStatValue = styled.div`
  font-size: ${(props) => props.theme.typography.fontSize.md};
  font-weight: ${(props) => props.theme.typography.fontWeight.semibold};
  color: ${(props) => props.theme.colors.foreground};

  ${(props) =>
    props.$highlight &&
    `
    color: ${props.theme.colors.primary};
  `}
`;

const BatchNote = styled.div`
  margin-top: ${(props) => props.theme.spacing.md};
  padding: ${(props) => props.theme.spacing.sm}
    ${(props) => props.theme.spacing.md};
  background: ${(props) => props.theme.colors.surfaceHover};
  border-radius: ${(props) => props.theme.borderRadius.md};
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  color: ${(props) => props.theme.colors.foregroundSecondary};
  font-style: italic;
  display: flex;
  align-items: flex-start;
  gap: ${(props) => props.theme.spacing.sm};
`;

const SuccessMessage = styled.div`
  padding: ${(props) => props.theme.spacing.md};
  background: ${(props) => props.theme.colors.successLight};
  color: ${(props) => props.theme.colors.success};
  border-radius: ${(props) => props.theme.borderRadius.md};
  margin-bottom: ${(props) => props.theme.spacing.lg};
  display: flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.sm};
`;

const ErrorMessage = styled.div`
  padding: ${(props) => props.theme.spacing.md};
  background: ${(props) => props.theme.colors.errorLight};
  color: ${(props) => props.theme.colors.error};
  border-radius: ${(props) => props.theme.borderRadius.md};
  margin-bottom: ${(props) => props.theme.spacing.lg};
  display: flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.sm};
`;

// ============================================
// MAIN COMPONENT
// ============================================

export default function ProductDetailClient({
  product,
  brands: _brands,
  categories: _categories,
  subCategories: _subCategories,
  suppliers = [],
  inventoryLogs,
  sales,
  activeTab: initialTab,
}) {
  const [activeTab, setActiveTab] = useState(initialTab || "identity");

  // Pricing state
  const [priceMin, setPriceMin] = useState(product.priceRange?.min || "");
  const [priceMax, setPriceMax] = useState(product.priceRange?.max || "");
  const [pricingLoading, setPricingLoading] = useState(false);
  const [pricingSuccess, setPricingSuccess] = useState("");
  const [pricingError, setPricingError] = useState("");

  // Stock state
  const [stockQuantity, setStockQuantity] = useState("");
  const [stockUnitCost, setStockUnitCost] = useState("");
  const [stockSupplierId, setStockSupplierId] = useState("");
  const [stockLoading, setStockLoading] = useState(false);
  const [stockSuccess, setStockSuccess] = useState("");
  const [stockError, setStockError] = useState("");

  // Determine status for cards - SIMPLIFIED 3-LEVEL MODEL
  const hasPricing = product.priceRange?.min && product.priceRange?.max;
  const hasStock = product.stock > 0;
  const isLowStock =
    product.stockStatus?.type === "lowStock" ||
    product.stockStatus?.type === "outOfStock";

  // Handle tab change with URL update
  const handleTabChange = (tab) => {
    setActiveTab(tab);
    navigate.to(`/dashboard/products/${product._id || product.id}?tab=${tab}`, {
      scroll: false,
    });
  };

  // Handle pricing save
  const handleSavePricing = async () => {
    setPricingLoading(true);
    setPricingError("");
    setPricingSuccess("");

    try {
      const response = await fetch(
        `/api/products/${product._id || product.id}/pricing`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            priceRange: {
              min: parseFloat(priceMin),
              max: parseFloat(priceMax),
            },
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error?.message || "Erreur lors de la sauvegarde"
        );
      }

      setPricingSuccess("Prix mis à jour avec succès !");
      navigate.refresh();
    } catch (error) {
      setPricingError(error.message);
    } finally {
      setPricingLoading(false);
    }
  };

  // Handle stock addition
  const handleAddStock = async () => {
    setStockLoading(true);
    setStockError("");
    setStockSuccess("");

    try {
      const response = await fetch("/api/inventory-in", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product._id || product.id,
          quantityAdded: parseInt(stockQuantity),
          purchasePrice: parseFloat(stockUnitCost),
          supplierId: stockSupplierId || undefined,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error?.message || "Erreur lors de l'ajout du stock"
        );
      }

      setStockSuccess(`${stockQuantity} unités ajoutées avec succès !`);
      setStockQuantity("");
      setStockUnitCost("");
      setStockSupplierId("");
      navigate.refresh();
    } catch (error) {
      setStockError(error.message);
    } finally {
      setStockLoading(false);
    }
  };

  // Format date
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("fr-FR", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <PageContainer>
      {/* Header */}
      <PageHeader>
        <ProductInfo>
          <ProductName>{product.displayName || product.name}</ProductName>
          <ProductReference>Référence: {product.reference}</ProductReference>
        </ProductInfo>
        <HeaderActions>
          <Button variant="outline" as={Link} href="/dashboard/products">
            <AppIcon name="back" size="sm" />
            Retour
          </Button>
          <Button
            variant="outline"
            as={Link}
            href={`/dashboard/products/${product._id || product.id}/edit`}
          >
            <AppIcon name="edit" size="sm" />
            Modifier
          </Button>
        </HeaderActions>
      </PageHeader>

      {/* Status Cards */}
      <StatusCardsContainer>
        <StatusCard $status="info">
          <StatusIconWrapper $status="info">
            <AppIcon name="tag" size="md" />
          </StatusIconWrapper>
          <StatusContent>
            <StatusLabel>Identité</StatusLabel>
            <StatusValue>✅ Configuré</StatusValue>
          </StatusContent>
        </StatusCard>

        <StatusCard $status={hasPricing ? "success" : "warning"}>
          <StatusIconWrapper $status={hasPricing ? "success" : "warning"}>
            <AppIcon name="money" size="md" />
          </StatusIconWrapper>
          <StatusContent>
            <StatusLabel>Prix de Vente</StatusLabel>
            <StatusValue>
              {hasPricing
                ? `${formatCurrencyValue(product.priceRange.min)} - ${formatCurrencyValue(
                    product.priceRange.max
                  )} ${getCurrencySymbol()}`
                : "⚠️ Non configuré"}
            </StatusValue>
          </StatusContent>
        </StatusCard>

        <StatusCard
          $status={hasStock ? (isLowStock ? "warning" : "success") : "error"}
        >
          <StatusIconWrapper
            $status={hasStock ? (isLowStock ? "warning" : "success") : "error"}
          >
            <AppIcon name="inventory" size="md" />
          </StatusIconWrapper>
          <StatusContent>
            <StatusLabel>Stock</StatusLabel>
            <StatusValue>
              {product.stockStatus?.label || product.stock} unités
            </StatusValue>
          </StatusContent>
        </StatusCard>

        <StatusCard $status="info">
          <StatusIconWrapper $status="info">
            <AppIcon name="shield" size="md" />
          </StatusIconWrapper>
          <StatusContent>
            <StatusLabel>Garantie</StatusLabel>
            <StatusValue>
              {product.warranty?.enabled
                ? `${product.warranty.durationMonths} mois`
                : "Non activée"}
            </StatusValue>
          </StatusContent>
        </StatusCard>
      </StatusCardsContainer>

      {/* Tabs */}
      <TabsContainer>
        <TabsHeader>
          <Tab
            $active={activeTab === "identity"}
            onClick={() => handleTabChange("identity")}
          >
            <AppIcon name="tag" size="sm" />
            Identité
          </Tab>
          <Tab
            $active={activeTab === "pricing"}
            onClick={() => handleTabChange("pricing")}
          >
            <AppIcon name="money" size="sm" />
            Prix de Vente
            {!hasPricing && <TabBadge $variant="warning">!</TabBadge>}
          </Tab>
          <Tab
            $active={activeTab === "stock"}
            onClick={() => handleTabChange("stock")}
          >
            <AppIcon name="inventory" size="sm" />
            Stock & FIFO
            {!hasStock && <TabBadge $variant="error">0</TabBadge>}
          </Tab>
          <Tab
            $active={activeTab === "history"}
            onClick={() => handleTabChange("history")}
          >
            <AppIcon name="history" size="sm" />
            Historique
          </Tab>
        </TabsHeader>

        <TabContent>
          {/* Identity Tab */}
          {activeTab === "identity" && (
            <div>
              <SectionTitle>
                <AppIcon name="tag" size="sm" />
                Informations du Produit
              </SectionTitle>
              <InfoGrid>
                <InfoItem>
                  <InfoLabel>Référence (fabricant)</InfoLabel>
                  <InfoValue>{product.reference}</InfoValue>
                </InfoItem>
                <InfoItem>
                  <InfoLabel>Marque</InfoLabel>
                  <InfoValue>{product.brand?.name || "—"}</InfoValue>
                </InfoItem>
                <InfoItem>
                  <InfoLabel>Catégorie</InfoLabel>
                  <InfoValue>
                    {product.subCategory?.category?.name || "—"}
                  </InfoValue>
                </InfoItem>
                <InfoItem>
                  <InfoLabel>Sous-catégorie</InfoLabel>
                  <InfoValue>{product.subCategory?.name || "—"}</InfoValue>
                </InfoItem>
                {product.specs?.model && (
                  <InfoItem>
                    <InfoLabel>Modèle</InfoLabel>
                    <InfoValue>{product.specs.model}</InfoValue>
                  </InfoItem>
                )}
                {product.specs?.color && (
                  <InfoItem>
                    <InfoLabel>Couleur</InfoLabel>
                    <InfoValue>{product.specs.color}</InfoValue>
                  </InfoItem>
                )}
                {product.specs?.capacity && (
                  <InfoItem>
                    <InfoLabel>Capacité</InfoLabel>
                    <InfoValue>{product.specs.capacity}</InfoValue>
                  </InfoItem>
                )}
                {product.specs?.size && (
                  <InfoItem>
                    <InfoLabel>Taille</InfoLabel>
                    <InfoValue>{product.specs.size}</InfoValue>
                  </InfoItem>
                )}
                <InfoItem>
                  <InfoLabel>Seuil d'alerte stock</InfoLabel>
                  <InfoValue>{product.lowStockThreshold} unités</InfoValue>
                </InfoItem>
                <InfoItem>
                  <InfoLabel>Date de création</InfoLabel>
                  <InfoValue>{formatDate(product.createdAt)}</InfoValue>
                </InfoItem>
              </InfoGrid>
            </div>
          )}

          {/* Pricing Tab */}
          {activeTab === "pricing" && (
            <div>
              <SectionTitle>
                <AppIcon name="money" size="sm" />
                Configuration du Prix de Vente
              </SectionTitle>

              {pricingSuccess && (
                <SuccessMessage>
                  <AppIcon name="check" size="sm" />
                  {pricingSuccess}
                </SuccessMessage>
              )}

              {pricingError && (
                <ErrorMessage>
                  <AppIcon name="alert" size="sm" />
                  {pricingError}
                </ErrorMessage>
              )}

              <PricingHelp>
                <AppIcon name="info" size="sm" />
                Définissez une fourchette de prix. Le caissier pourra vendre
                entre ces deux valeurs.
              </PricingHelp>

              <PricingForm>
                <PricingRow>
                  <PriceInput>
                    <PriceLabel>
                      Prix Minimum ({getCurrencySymbol()})
                    </PriceLabel>
                    <PriceInputField
                      type="number"
                      value={priceMin}
                      onChange={(e) => setPriceMin(e.target.value)}
                      placeholder="Ex: 1000"
                      min="0"
                      step="0.01"
                    />
                  </PriceInput>
                  <PriceArrow>→</PriceArrow>
                  <PriceInput>
                    <PriceLabel>
                      Prix Maximum ({getCurrencySymbol()})
                    </PriceLabel>
                    <PriceInputField
                      type="number"
                      value={priceMax}
                      onChange={(e) => setPriceMax(e.target.value)}
                      placeholder="Ex: 1500"
                      min="0"
                      step="0.01"
                    />
                  </PriceInput>
                </PricingRow>

                <ActionButtons>
                  <Button
                    variant="primary"
                    onClick={handleSavePricing}
                    disabled={pricingLoading || !priceMin || !priceMax}
                  >
                    {pricingLoading
                      ? "Enregistrement..."
                      : "Enregistrer le prix"}
                  </Button>
                </ActionButtons>
              </PricingForm>
            </div>
          )}

          {/* Stock Tab */}
          {activeTab === "stock" && (
            <div>
              <SectionTitle>
                <AppIcon name="inventory" size="sm" />
                Gestion du Stock (FIFO)
              </SectionTitle>

              {stockSuccess && (
                <SuccessMessage>
                  <AppIcon name="check" size="sm" />
                  {stockSuccess}
                </SuccessMessage>
              )}

              {stockError && (
                <ErrorMessage>
                  <AppIcon name="alert" size="sm" />
                  {stockError}
                </ErrorMessage>
              )}

              <StockInfo>
                <StatusCard $status={hasStock ? "success" : "error"}>
                  <StatusIconWrapper $status={hasStock ? "success" : "error"}>
                    <AppIcon name="inventory" size="md" />
                  </StatusIconWrapper>
                  <StatusContent>
                    <StatusLabel>Stock Actuel</StatusLabel>
                    <StatusValue>{product.stock} unités</StatusValue>
                  </StatusContent>
                </StatusCard>

                <StatusCard $status="info">
                  <StatusIconWrapper $status="info">
                    <AppIcon name="alert" size="md" />
                  </StatusIconWrapper>
                  <StatusContent>
                    <StatusLabel>Seuil d'alerte</StatusLabel>
                    <StatusValue>
                      {product.lowStockThreshold} unités
                    </StatusValue>
                  </StatusContent>
                </StatusCard>

                <StatusCard
                  $status={product.fifoInitialized ? "success" : "warning"}
                >
                  <StatusIconWrapper
                    $status={product.fifoInitialized ? "success" : "warning"}
                  >
                    <AppIcon name="layers" size="md" />
                  </StatusIconWrapper>
                  <StatusContent>
                    <StatusLabel>FIFO</StatusLabel>
                    <StatusValue>
                      {product.fifoInitialized
                        ? "Initialisé"
                        : "Non initialisé"}
                    </StatusValue>
                  </StatusContent>
                </StatusCard>
              </StockInfo>

              <SectionTitle>
                <AppIcon name="add" size="sm" />
                Ajouter du Stock
              </SectionTitle>

              <QuickStockForm>
                <FormRow>
                  <FormGroup>
                    <FormLabel>Quantité *</FormLabel>
                    <FormInput
                      type="number"
                      value={stockQuantity}
                      onChange={(e) => setStockQuantity(e.target.value)}
                      placeholder="Ex: 10"
                      min="1"
                    />
                  </FormGroup>
                  <FormGroup>
                    <FormLabel>
                      Coût unitaire HT ({getCurrencySymbol()}) *
                    </FormLabel>
                    <FormInput
                      type="number"
                      value={stockUnitCost}
                      onChange={(e) => setStockUnitCost(e.target.value)}
                      placeholder="Ex: 800"
                      min="0"
                      step="0.01"
                    />
                  </FormGroup>
                </FormRow>

                <FormGroup>
                  <FormLabel>Fournisseur (optionnel)</FormLabel>
                  <FormSelect
                    value={stockSupplierId}
                    onChange={(e) => setStockSupplierId(e.target.value)}
                  >
                    <option value="">Sélectionner un fournisseur</option>
                    {suppliers.map((supplier) => (
                      <option
                        key={supplier._id || supplier.id}
                        value={supplier._id || supplier.id}
                      >
                        {supplier.name}
                      </option>
                    ))}
                  </FormSelect>
                </FormGroup>

                <ActionButtons>
                  <Button
                    variant="primary"
                    onClick={handleAddStock}
                    disabled={stockLoading || !stockQuantity || !stockUnitCost}
                  >
                    {stockLoading ? "Ajout en cours..." : "Ajouter au stock"}
                  </Button>
                </ActionButtons>
              </QuickStockForm>

              {/* Recent inventory logs - PRO UI */}
              {inventoryLogs.length > 0 && (
                <>
                  <SectionTitle style={{ marginTop: "2rem" }}>
                    <AppIcon name="layers" size="sm" />
                    Historique des Lots (FIFO)
                  </SectionTitle>
                  <div>
                    {inventoryLogs.slice(0, 10).map((log) => (
                      <BatchCard
                        key={log._id || log.id}
                        $isOpeningStock={log.isOpeningStock}
                      >
                        <BatchHeader>
                          <BatchId>
                            <BatchBadge>
                              LOT #
                              {(log._id || log.id)
                                .toString()
                                .slice(-6)
                                .toUpperCase()}
                            </BatchBadge>
                            {log.isOpeningStock && (
                              <BatchTag $variant="warning">
                                Stock Initial
                              </BatchTag>
                            )}
                          </BatchId>
                          <BatchDate>
                            <AppIcon name="calendar" size="xs" />
                            {formatDate(log.createdAt)}
                          </BatchDate>
                        </BatchHeader>

                        <BatchBody>
                          <BatchStat>
                            <BatchStatLabel>Quantité</BatchStatLabel>
                            <BatchStatValue $highlight>
                              +{log.quantityAdded || log.quantity} unités
                            </BatchStatValue>
                          </BatchStat>

                          <BatchStat>
                            <BatchStatLabel>Coût Unitaire HT</BatchStatLabel>
                            <BatchStatValue>
                              {formatCurrencyValue(log.purchasePrice)}{" "}
                              {getCurrencySymbol()}
                            </BatchStatValue>
                          </BatchStat>

                          <BatchStat>
                            <BatchStatLabel>Coût Total HT</BatchStatLabel>
                            <BatchStatValue>
                              {formatCurrencyValue(
                                (log.quantityAdded || log.quantity) *
                                  log.purchasePrice
                              )}{" "}
                              {getCurrencySymbol()}
                            </BatchStatValue>
                          </BatchStat>

                          <BatchStat>
                            <BatchStatLabel>Fournisseur</BatchStatLabel>
                            <BatchStatValue>
                              {log.supplier?.name || "—"}
                            </BatchStatValue>
                          </BatchStat>

                          <BatchStat>
                            <BatchStatLabel>Ajouté par</BatchStatLabel>
                            <BatchStatValue>
                              {log.manager?.name || "—"}
                            </BatchStatValue>
                          </BatchStat>

                          {log.remainingQty !== null &&
                            log.remainingQty !== undefined && (
                              <BatchStat>
                                <BatchStatLabel>
                                  Quantité Restante
                                </BatchStatLabel>
                                <BatchStatValue
                                  $highlight={log.remainingQty > 0}
                                >
                                  {log.remainingQty} unités
                                </BatchStatValue>
                              </BatchStat>
                            )}
                        </BatchBody>

                        {log.note && (
                          <BatchNote>
                            <AppIcon name="info" size="xs" />
                            {log.note}
                          </BatchNote>
                        )}
                      </BatchCard>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

          {/* History Tab */}
          {activeTab === "history" && (
            <div>
              <SectionTitle>
                <AppIcon name="history" size="sm" />
                Historique des Ventes
              </SectionTitle>

              {sales.length > 0 ? (
                <HistoryList>
                  {sales.map((sale) => (
                    <HistoryItem key={sale._id || sale.id}>
                      <HistoryIcon $type="sale">
                        <AppIcon name="cart" size="sm" />
                      </HistoryIcon>
                      <HistoryContent>
                        <HistoryTitle>
                          Vente #{(sale._id || sale.id).slice(-6).toUpperCase()}
                        </HistoryTitle>
                        <HistoryMeta>
                          {formatDate(sale.createdAt)} • {sale.quantity || 1}{" "}
                          unité(s)
                        </HistoryMeta>
                      </HistoryContent>
                      <HistoryAmount>
                        {formatCurrencyValue(
                          sale.totalAmountTTC ||
                            sale.quantity * sale.sellingPriceTTC ||
                            sale.quantity * sale.sellingPriceHT ||
                            sale.totalTTC ||
                            sale.total ||
                            0
                        )}{" "}
                        {getCurrencySymbol()}
                      </HistoryAmount>
                    </HistoryItem>
                  ))}
                </HistoryList>
              ) : (
                <EmptyHistory>
                  <AppIcon name="cart" size="lg" />
                  <p>Aucune vente enregistrée pour ce produit</p>
                </EmptyHistory>
              )}
            </div>
          )}
        </TabContent>
      </TabsContainer>
    </PageContainer>
  );
}
