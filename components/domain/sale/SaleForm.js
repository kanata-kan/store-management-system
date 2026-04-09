/**
 * SaleForm Component
 *
 * Client Component for displaying selected product and sale form.
 * Pure UI component - no business logic, no API calls.
 */

"use client";

import { useState } from "react";
import styled from "styled-components";
import { Button, Input, FormField } from "@/components/ui";
import { AppIcon } from "@/components/ui/icon";
import { fadeIn, smoothTransition } from "@/components/motion";
import { CustomerSection } from "@/components/customer";

const FormContainer = styled.div`
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: ${(props) => props.theme.spacing.sm};

  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    padding-bottom: calc(52px + ${(props) => props.theme.spacing.md} * 2);
  }
`;

// Compact product summary - Secondary information
const ProductInfoCard = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${(props) => props.theme.spacing.xs};
  padding: ${(props) => props.theme.spacing.sm};
  background: ${(props) => props.theme.colors.elevation2};
  border-radius: ${(props) => props.theme.borderRadius.md};
  border: 1px solid ${(props) => props.theme.colors.border};
`;

const ProductInfoHeader = styled.div`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: ${(props) => props.theme.spacing.md};
`;

const ProductInfoDetails = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: ${(props) => props.theme.spacing.xs};
`;

const ProductName = styled.h3`
  font-size: ${(props) => props.theme.typography.fontSize.base};
  font-weight: ${(props) => props.theme.typography.fontWeight.semibold};
  color: ${(props) => props.theme.colors.foreground};
  margin: 0;
  line-height: 1.4;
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
  font-weight: ${(props) => props.theme.typography.fontWeight.medium};
  color: ${(props) => props.theme.colors.foregroundSecondary};
  font-size: ${(props) => props.theme.typography.fontSize.xs};
`;

const StockInfo = styled.div`
  display: flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.xs};
  flex-wrap: wrap;
`;

const StockBadge = styled.span`
  padding: 2px ${(props) => props.theme.spacing.xs};
  border-radius: ${(props) => props.theme.borderRadius.sm};
  font-size: ${(props) => props.theme.typography.fontSize.xs};
  font-weight: ${(props) => props.theme.typography.fontWeight.semibold};
  border: 1px solid transparent;
  transition: all ${(props) => props.theme.motion?.duration?.fast || "150ms"}
    ease;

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

const PurchasePrice = styled.div`
  font-size: ${(props) => props.theme.typography.fontSize.xs};
  font-weight: ${(props) => props.theme.typography.fontWeight.normal};
  color: ${(props) => props.theme.colors.foregroundSecondary};
`;

// Hero Zone: Sale Zone - Primary focus area
const SaleZone = styled.div`
  padding: ${(props) => props.theme.spacing.md};
  background: ${(props) => props.theme.colors.surface};
  border: 2px solid ${(props) => props.theme.colors.primary};
  border-radius: ${(props) => props.theme.borderRadius.lg};
  margin: ${(props) => props.theme.spacing.sm} 0;
`;

const TotalAmountDisplay = styled.div`
  padding: ${(props) => props.theme.spacing.md};
  background: ${(props) => props.theme.colors.elevation2};
  border: 2px solid ${(props) => props.theme.colors.primary};
  border-radius: ${(props) => props.theme.borderRadius.md};
  text-align: center;
  margin-top: ${(props) => props.theme.spacing.sm};
`;

const TotalAmountLabel = styled.div`
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  font-weight: ${(props) => props.theme.typography.fontWeight.semibold};
  color: ${(props) => props.theme.colors.foreground};
  margin-bottom: ${(props) => props.theme.spacing.xs};
`;

const TotalAmountValue = styled.div`
  font-size: ${(props) => props.theme.typography.fontSize["2xl"]};
  font-weight: ${(props) => props.theme.typography.fontWeight.bold};
  color: ${(props) => props.theme.colors.primary};
  font-variant-numeric: tabular-nums;

  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    font-size: ${(props) => props.theme.typography.fontSize.xl};
  }
`;

const WarningMessage = styled.div`
  display: flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.xs};
  padding: ${(props) => props.theme.spacing.xs}
    ${(props) => props.theme.spacing.sm};
  background: ${(props) => props.theme.colors.warningLight};
  border: 1px solid ${(props) => props.theme.colors.warning};
  border-radius: ${(props) => props.theme.borderRadius.sm};
  color: ${(props) => props.theme.colors.foreground};
  font-size: ${(props) => props.theme.typography.fontSize.xs};
  font-weight: ${(props) => props.theme.typography.fontWeight.normal};
  margin-top: ${(props) => props.theme.spacing.xs};
`;

const ErrorMessage = styled.div`
  display: flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.xs};
  padding: ${(props) => props.theme.spacing.xs}
    ${(props) => props.theme.spacing.sm};
  background: ${(props) => props.theme.colors.errorLight};
  border: 1px solid ${(props) => props.theme.colors.error};
  border-radius: ${(props) => props.theme.borderRadius.sm};
  color: ${(props) => props.theme.colors.error};
  font-size: ${(props) => props.theme.typography.fontSize.xs};
  font-weight: ${(props) => props.theme.typography.fontWeight.normal};
  margin-top: ${(props) => props.theme.spacing.xs};
`;

const FormFields = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${(props) => props.theme.spacing.sm};
`;

// Grid layout for Quantity, Price HT, and TVA fields to align them horizontally
// POS requirement: Perfect horizontal alignment, same height, no wrapping on desktop
const PriceFieldsGrid = styled.div`
  display: grid;
  grid-template-columns: 110px 1fr 85px;
  gap: ${(props) => props.theme.spacing.sm};
  align-items: start;

  /* Prevent wrapping on desktop - critical for POS */
  grid-template-rows: auto;

  /* Ensure all grid items have same structure for perfect alignment */
  > * {
    display: flex;
    flex-direction: column;
    min-width: 0; /* Prevent overflow */
  }

  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    grid-template-columns: 1fr;
    gap: ${(props) => props.theme.spacing.sm};
    align-items: stretch;
  }
`;

// TVA Display - Compact badge style, matches FormField structure exactly
const TvaDisplaySection = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${(props) => props.theme.spacing.xs};
  width: 100%;

  /* Match FormField structure: label + input + helper text area */
  /* Reserve space for helper text to maintain perfect alignment */
  > div:last-of-type {
    min-height: ${(props) => props.theme.spacing.xs};
    display: flex;
    align-items: flex-start;
  }

  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    width: 100%;
  }
`;

const TvaLabel = styled.label`
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  font-weight: ${(props) => props.theme.typography.fontWeight.semibold};
  color: ${(props) => props.theme.colors.foreground};
  margin-bottom: ${(props) => props.theme.spacing.xs};
  line-height: 1.2;
  text-transform: capitalize;
  letter-spacing: 0.01em;
  /* Match FormField label styling exactly */
  font-family: ${(props) => props.theme.typography.fontFamily.sans};
  display: flex;
  align-items: center;
  min-height: auto;

  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    font-size: ${(props) => props.theme.typography.fontSize.xs};
  }
`;

// TVA Value - Compact badge that matches input height exactly (48px on desktop)
const TvaValue = styled.div`
  font-size: ${(props) => props.theme.typography.fontSize.base};
  font-weight: ${(props) => props.theme.typography.fontWeight.semibold};
  color: ${(props) => props.theme.colors.primary};
  padding: 0 ${(props) => props.theme.spacing.sm};
  background: linear-gradient(
    to bottom,
    ${(props) => props.theme.colors.surface} 0%,
    ${(props) => props.theme.colors.elevation2} 100%
  );
  border: 2px solid ${(props) => props.theme.colors.border};
  border-radius: ${(props) => props.theme.borderRadius.lg};
  text-align: center;
  /* Match Input component min-height exactly - 48px on desktop */
  min-height: 48px;
  height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  box-shadow: ${(props) => props.theme.shadows.sm};

  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    min-height: 56px;
    height: 56px;
  }
`;

const FormActions = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: ${(props) => props.theme.spacing.md};

  /* Mobile-first: Full-width button, bottom-fixed for easy access */
  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    position: fixed;
    bottom: calc(
      64px + env(safe-area-inset-bottom, 0px)
    ); /* Account for bottom navigation (64px) + safe area */
    left: 0;
    right: 0;
    background-color: ${(props) => props.theme.colors.surface};
    padding: ${(props) => props.theme.spacing.md};
    margin: 0;
    border-top: 1px solid ${(props) => props.theme.colors.border};
    box-shadow: 0 -2px 8px rgba(0, 0, 0, 0.1);
    justify-content: stretch;
    z-index: 999; /* Below navigation (1000) but above content */
    /* Add safe area support */
    padding-bottom: calc(
      ${(props) => props.theme.spacing.md} + env(safe-area-inset-bottom, 0px)
    );
  }
`;

// Tertiary: Collapsible warranty info - only shown when relevant
const WarrantyBlock = styled.div`
  padding: ${(props) => props.theme.spacing.xs}
    ${(props) => props.theme.spacing.sm};
  background: ${(props) => props.theme.colors.successLight};
  border: 1px solid ${(props) => props.theme.colors.success};
  border-radius: ${(props) => props.theme.borderRadius.sm};
  display: flex;
  flex-direction: column;
  gap: ${(props) => props.theme.spacing.xs};
  margin-top: ${(props) => props.theme.spacing.xs};
  font-size: ${(props) => props.theme.typography.fontSize.xs};
`;

const WarrantyHeader = styled.div`
  display: flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.xs};
  font-weight: ${(props) => props.theme.typography.fontWeight.semibold};
  color: ${(props) => props.theme.colors.foreground};
  font-size: ${(props) => props.theme.typography.fontSize.xs};
`;

const WarrantyDetails = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-size: ${(props) => props.theme.typography.fontSize.xs};
  color: ${(props) => props.theme.colors.foregroundSecondary};
  margin-left: ${(props) => props.theme.spacing.sm};
`;

const WarrantyDetailRow = styled.div`
  display: flex;
  gap: ${(props) => props.theme.spacing.xs};
`;

const WarrantyLabel = styled.span`
  font-weight: ${(props) => props.theme.typography.fontWeight.normal};
  color: ${(props) => props.theme.colors.foregroundSecondary};
`;

// POS: Visual interactive price range helper with color feedback (same as OrderItemsList)
const PriceRangeHelper = styled.div`
  display: flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.xs};
  margin-top: ${(props) => props.theme.spacing.xs};
  padding: ${(props) => props.theme.spacing.xs};
  border-radius: ${(props) => props.theme.borderRadius.sm};
  background: ${(props) => {
    if (props.$status === "below")
      return `${props.theme.colors.warningLight}40`;
    if (props.$status === "above")
      return `${props.theme.colors.warningLight}40`;
    if (props.$status === "valid")
      return `${props.theme.colors.successLight}40`;
    return `${props.theme.colors.elevation2}`;
  }};
  border: 1px solid
    ${(props) => {
      if (props.$status === "below") return props.theme.colors.warning;
      if (props.$status === "above") return props.theme.colors.warning;
      if (props.$status === "valid") return props.theme.colors.success;
      return props.theme.colors.border;
    }};
`;

const PriceRangeBar = styled.div`
  flex: 1;
  height: 4px;
  background: ${(props) => props.theme.colors.elevation3};
  border-radius: ${(props) => props.theme.borderRadius.xs};
  position: relative;
  overflow: hidden;
`;

const PriceRangeProgress = styled.div`
  position: absolute;
  left: 0;
  top: 0;
  height: 100%;
  width: ${(props) => props.$width || "0%"};
  background: ${(props) => {
    if (props.$status === "below") return props.theme.colors.warning;
    if (props.$status === "above") return props.theme.colors.warning;
    if (props.$status === "valid") return props.theme.colors.success;
    return props.theme.colors.primary;
  }};
  transition: all 0.3s ease;
`;

const PriceRangeText = styled.div`
  font-size: ${(props) => props.theme.typography.fontSize.xs};
  color: ${(props) => {
    if (props.$status === "below") return props.theme.colors.warning;
    if (props.$status === "above") return props.theme.colors.warning;
    if (props.$status === "valid") return props.theme.colors.success;
    return props.theme.colors.foregroundSecondary;
  }};
  font-weight: ${(props) => props.theme.typography.fontWeight.medium};
  white-space: nowrap;
`;

// Legacy components for backward compatibility (if needed elsewhere)
const PriceRangeBlock = styled.div`
  padding: ${(props) => props.theme.spacing.xs}
    ${(props) => props.theme.spacing.sm};
  background: ${(props) => props.theme.colors.elevation2};
  border: 1px solid ${(props) => props.theme.colors.border};
  border-radius: ${(props) => props.theme.borderRadius.sm};
  display: flex;
  flex-direction: column;
  gap: ${(props) => props.theme.spacing.xs};
  margin-top: ${(props) => props.theme.spacing.xs};
  font-size: ${(props) => props.theme.typography.fontSize.xs};
`;

const PriceRangeHeader = styled.div`
  display: flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.xs};
  font-weight: ${(props) => props.theme.typography.fontWeight.medium};
  color: ${(props) => props.theme.colors.foreground};
  font-size: ${(props) => props.theme.typography.fontSize.xs};
`;

const PriceRangeDetails = styled.div`
  display: flex;
  gap: ${(props) => props.theme.spacing.sm};
  font-size: ${(props) => props.theme.typography.fontSize.xs};
  flex-wrap: wrap;
`;

const PriceRangeDetailItem = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;
`;

const PriceRangeLabel = styled.span`
  font-weight: ${(props) => props.theme.typography.fontWeight.normal};
  color: ${(props) => props.theme.colors.foregroundSecondary};
  font-size: ${(props) => props.theme.typography.fontSize.xs};
`;

const PriceRangeValue = styled.span`
  font-weight: ${(props) => props.theme.typography.fontWeight.semibold};
  color: ${(props) =>
    props.$highlight
      ? props.theme.colors.primary
      : props.theme.colors.foreground};
  font-size: ${(props) => props.theme.typography.fontSize.xs};
`;

const ManagerOverrideSection = styled.div`
  padding: ${(props) => props.theme.spacing.xs}
    ${(props) => props.theme.spacing.sm};
  background: ${(props) => props.theme.colors.elevation2};
  border: 1px solid ${(props) => props.theme.colors.border};
  border-radius: ${(props) => props.theme.borderRadius.sm};
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: ${(props) => props.theme.spacing.sm};
  margin-top: ${(props) => props.theme.spacing.xs};

  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    flex-direction: column;
    align-items: flex-start;
    gap: ${(props) => props.theme.spacing.xs};
  }
`;

const ManagerOverrideLabel = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;
  flex: 1;
`;

const ManagerOverrideTitle = styled.span`
  font-weight: ${(props) => props.theme.typography.fontWeight.medium};
  color: ${(props) => props.theme.colors.foreground};
  font-size: ${(props) => props.theme.typography.fontSize.xs};
`;

const ManagerOverrideDescription = styled.span`
  font-size: 10px;
  color: ${(props) => props.theme.colors.foregroundSecondary};
  line-height: 1.3;
`;

const PriceOutOfRangeWarning = styled.div`
  display: flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.xs};
  padding: ${(props) => props.theme.spacing.xs}
    ${(props) => props.theme.spacing.sm};
  background-color: ${(props) => props.theme.colors.errorLight};
  border: 1px solid ${(props) => props.theme.colors.error};
  border-radius: ${(props) => props.theme.borderRadius.sm};
  color: ${(props) => props.theme.colors.error};
  font-size: ${(props) => props.theme.typography.fontSize.xs};
  margin-top: ${(props) => props.theme.spacing.xs};
`;

import {
  formatCurrencyValue,
  getCurrencySymbol,
} from "@/lib/utils/currencyConfig.js";
import { Switch } from "@/components/ui";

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
    return { $inStock: true, label: `Stock: ${product.stock || 0}` };
  }

  // ⚠️ Fallback for backward compatibility - SIMPLIFIED 3-LEVEL MODEL
  const stock = product.stock || 0;
  if (stock === 0) {
    return { $outOfStock: true, label: "Rupture" };
  }
  // Use lowStockThreshold from product (defined by manager)
  const lowStockThreshold = product.lowStockThreshold || 3;
  if (stock > 0 && stock <= lowStockThreshold) {
    return { $lowStock: true, label: `Stock: ${stock}` };
  }
  return { $inStock: true, label: `Stock: ${stock}` };
}

/**
 * SaleForm Component
 * @param {Object} props
 * @param {Object} props.product - Selected product object
 * @param {number} props.quantity - Current quantity value
 * @param {number|null} props.sellingPrice - Current selling price value
 * @param {Function} props.onQuantityChange - Quantity change handler: (value) => void
 * @param {Function} props.onPriceChange - Price change handler: (value) => void
 * @param {Function} props.onSubmit - Submit handler: () => void
 * @param {boolean} props.isLoading - Loading state
 * @param {string|null} props.error - Error message
 * @param {string} props.customerName - Customer name (for invoice) - DEPRECATED: Use customer prop
 * @param {Function} props.onCustomerNameChange - Customer name change handler: (value) => void - DEPRECATED: Use onCustomerChange
 * @param {string} props.customerPhone - Customer phone (for invoice) - DEPRECATED: Use customer prop
 * @param {Function} props.onCustomerPhoneChange - Customer phone change handler: (value) => void - DEPRECATED: Use onCustomerChange
 * @param {Object} props.customer - Customer data object (Phase 3)
 * @param {Function} props.onCustomerChange - Customer change handler: (customer: Object) => void (Phase 3)
 * @param {string} props.userRole - User role ("manager" | "cashier")
 * @param {boolean} props.allowPriceOverride - Whether manager override is enabled
 * @param {Function} props.onAllowPriceOverrideChange - Override change handler: (value) => void
 * @param {boolean} props.withTva - Whether sale includes TVA (invoice)
 * @param {Function} props.onWithTvaChange - TVA toggle change handler: (value) => void
 * @param {string} props.serialNumber - Serial number for warranty products
 * @param {Function} props.onSerialNumberChange - Serial number change handler: (value) => void
 */
export default function SaleForm({
  product,
  quantity = 1,
  sellingPrice = null,
  onQuantityChange,
  onPriceChange,
  onSubmit,
  isLoading = false,
  error = null,
  customerName = "",
  onCustomerNameChange,
  customerPhone = "",
  onCustomerPhoneChange,
  customer = null,
  onCustomerChange = null,
  userRole = "cashier",
  allowPriceOverride = false,
  onAllowPriceOverrideChange,
  withTva = false,
  onWithTvaChange,
  serialNumber = "",
  onSerialNumberChange,
}) {
  if (!product) {
    return null;
  }

  const stock = product.stock || 0;
  const stockBadgeProps = getStockBadgeProps(product); // ✅ Pass product instead of stock
  const brandName = product.brand?.name || "Marque inconnue";
  const purchasePrice = product.purchasePrice || 0;

  // Determine if form should be disabled
  // ✅ Use stockStatus from backend if available
  const isOutOfStock = product.stockStatus?.isOutOfStock || stock === 0;
  const isQuantityInvalid = quantity > stock || quantity < 1;
  const isPriceInvalid = sellingPrice === null || sellingPrice <= 0;

  // ✅ Use stockStatus from backend if available, fallback to lowStockThreshold
  const isLowStock =
    product.stockStatus?.isLowStock ||
    (stock > 0 && stock <= (product.lowStockThreshold || 3));

  // Check if product has warranty
  const hasWarranty = product.warranty?.enabled === true;
  const warrantyDurationMonths = product.warranty?.durationMonths || null;

  // Customer fields are required only if TVA is enabled OR product has warranty
  const isCustomerInfoRequired = withTva || hasWarranty;

  // Track customer validation from CustomerSection (when using customer object)
  const [isCustomerValid, setIsCustomerValid] = useState(true);

  // Validate legacy customer fields (when not using CustomerSection)
  const isCustomerNameInvalid =
    isCustomerInfoRequired &&
    onCustomerChange === null &&
    (!customerName || !customerName.trim());
  const isCustomerPhoneInvalid =
    isCustomerInfoRequired &&
    onCustomerChange === null &&
    (!customerPhone || !customerPhone.trim());

  // Determine if customer info is invalid
  // If using CustomerSection (onCustomerChange exists), use isCustomerValid from CustomerSection
  // Otherwise, validate legacy fields
  const isCustomerInfoInvalid =
    isCustomerInfoRequired &&
    (onCustomerChange !== null
      ? !isCustomerValid // Use validation from CustomerSection
      : isCustomerNameInvalid || isCustomerPhoneInvalid); // Use legacy validation

  const isFormDisabled =
    isLoading ||
    isOutOfStock ||
    isQuantityInvalid ||
    isPriceInvalid ||
    isCustomerInfoInvalid;

  // Calculate warranty expiration date (if warranty exists)
  const calculateWarrantyExpiration = (durationMonths) => {
    if (!durationMonths) return null;
    const expirationDate = new Date();
    expirationDate.setMonth(expirationDate.getMonth() + durationMonths);
    return expirationDate;
  };

  const warrantyExpirationDate =
    hasWarranty && warrantyDurationMonths
      ? calculateWarrantyExpiration(warrantyDurationMonths)
      : null;

  const formatWarrantyDate = (date) => {
    if (!date) return null;
    return new Date(date).toLocaleDateString("fr-FR", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  // TVA System: Calculate financial amounts
  // Default TVA rate for Morocco (can be made configurable later)
  const DEFAULT_TVA_RATE = 0.2; // 20%

  // sellingPrice is always HT (Hors Taxe)
  const sellingPriceHT = sellingPrice || 0;

  // Calculate TVA amounts based on withTva toggle
  const tvaRate = withTva ? DEFAULT_TVA_RATE : 0;
  const tvaAmountPerUnit = sellingPriceHT * tvaRate;
  const sellingPriceTTCPerUnit = sellingPriceHT * (1 + tvaRate);

  // Total amounts
  const totalAmountHT =
    quantity && sellingPriceHT > 0 ? quantity * sellingPriceHT : 0;
  const totalTvaAmount =
    quantity && sellingPriceHT > 0 ? quantity * tvaAmountPerUnit : 0;
  const totalAmountTTC =
    quantity && sellingPriceHT > 0 ? quantity * sellingPriceTTCPerUnit : 0;

  // For backward compatibility, use TTC when TVA is enabled, HT otherwise
  const calculatedTotal = withTva ? totalAmountTTC : totalAmountHT;

  // Check if selling price is less than purchase price
  const isSellingPriceBelowPurchase =
    sellingPrice !== null &&
    sellingPrice > 0 &&
    purchasePrice > 0 &&
    sellingPrice < purchasePrice;

  // Price Range info
  const priceRange = product.priceRange;
  const hasPriceRange =
    priceRange?.min !== undefined && priceRange?.max !== undefined;
  const suggestedPrice = hasPriceRange
    ? Math.round((priceRange.min + priceRange.max) / 2)
    : null;

  // Check if selling price is outside price range
  const isPriceOutOfRange =
    hasPriceRange &&
    sellingPrice !== null &&
    sellingPrice > 0 &&
    (sellingPrice < priceRange.min || sellingPrice > priceRange.max);

  // Calculate price range status and visual feedback (same as OrderItemsList)
  let priceStatus = null;
  let priceProgressWidth = "0%";
  let priceRangeText = null;

  if (hasPriceRange && sellingPrice !== null && sellingPrice > 0) {
    const currentPrice = sellingPrice;
    const min = priceRange.min;
    const max = priceRange.max;

    // Determine status
    if (currentPrice < min) {
      priceStatus = "below";
      priceProgressWidth = "0%";
    } else if (currentPrice > max) {
      priceStatus = "above";
      priceProgressWidth = "100%";
    } else {
      priceStatus = "valid";
      // Calculate position within range
      const percentage = ((currentPrice - min) / (max - min)) * 100;
      priceProgressWidth = `${Math.min(100, Math.max(0, percentage))}%`;
    }

    priceRangeText = `${formatCurrencyValue(min)} - ${formatCurrencyValue(max)} ${getCurrencySymbol()}`;
  } else if (hasPriceRange) {
    // Show range even if price not set yet
    priceRangeText = `${formatCurrencyValue(priceRange.min)} - ${formatCurrencyValue(priceRange.max)} ${getCurrencySymbol()}`;
  }

  // Check if user is manager
  const isManager = userRole === "manager";

  return (
    <FormContainer>
      {/* Secondary: Compact Product Summary */}
      <ProductInfoCard>
        <ProductInfoHeader>
          <ProductInfoDetails>
            <ProductName>{product.displayName || product.name}</ProductName>
            <ProductMeta>
              <BrandName>{brandName}</BrandName>
              <StockInfo>
                <StockBadge {...stockBadgeProps}>
                  {stockBadgeProps.label}
                </StockBadge>
                {isManager && (
                  <PurchasePrice>
                    {formatCurrencyValue(purchasePrice)} {getCurrencySymbol()}
                  </PurchasePrice>
                )}
              </StockInfo>
            </ProductMeta>
          </ProductInfoDetails>
        </ProductInfoHeader>

        {isLowStock && !isOutOfStock && (
          <WarningMessage>
            <AppIcon name="warning" size="xs" color="warning" />
            <span>
              Stock faible: {stock} unité{stock !== 1 ? "s" : ""}
            </span>
          </WarningMessage>
        )}

        {isOutOfStock && (
          <WarningMessage>
            <AppIcon name="warning" size="xs" color="error" />
            <span>Rupture de stock</span>
          </WarningMessage>
        )}
      </ProductInfoCard>

      {error && (
        <ErrorMessage role="alert">
          <AppIcon name="warning" size="xs" color="error" />
          <span>{error}</span>
        </ErrorMessage>
      )}

      {/* Primary: Sale Zone - Hero Zone */}
      <SaleZone>
        <FormFields>
          {/* Grid layout for Quantity, Price HT, and TVA fields */}
          <PriceFieldsGrid>
            {/* Quantity Field */}
            <FormField label="Quantité" id="quantity" required>
              <Input
                id="quantity"
                type="number"
                min={1}
                max={stock}
                value={quantity}
                onChange={(e) => {
                  const newQuantity = Number(e.target.value);
                  if (newQuantity > stock) {
                    onQuantityChange && onQuantityChange(stock);
                  } else if (newQuantity >= 1) {
                    onQuantityChange && onQuantityChange(newQuantity);
                  } else if (newQuantity === 0 || isNaN(newQuantity)) {
                    onQuantityChange && onQuantityChange(1);
                  }
                }}
                disabled={isLoading || isOutOfStock}
                hasError={isQuantityInvalid && !isOutOfStock}
                placeholder="Qty"
                title={
                  isQuantityInvalid && quantity > stock
                    ? `Maximum: ${stock}`
                    : `Stock disponible: ${stock}`
                }
              />
            </FormField>

            {/* Price HT Field */}
            <FormField
              label={`Prix HT (${getCurrencySymbol()})`}
              id="sellingPrice"
              required
            >
              <Input
                id="sellingPrice"
                type="number"
                step="0.01"
                min="0.01"
                value={sellingPrice === null ? "" : sellingPrice}
                onChange={(e) =>
                  onPriceChange &&
                  onPriceChange(e.target.value ? Number(e.target.value) : null)
                }
                disabled={isLoading}
                hasError={isPriceInvalid && !isLoading}
                placeholder="Prix"
              />
            </FormField>

            {/* TVA Display - matches FormField structure for perfect alignment */}
            <TvaDisplaySection>
              <TvaLabel>TVA</TvaLabel>
              <TvaValue>{withTva ? "20%" : "0%"}</TvaValue>
              {/* Reserve space for helper text area to match FormField */}
              <div></div>
            </TvaDisplaySection>
          </PriceFieldsGrid>

          {/* TVA Toggle */}
          <ManagerOverrideSection>
            <ManagerOverrideLabel>
              <ManagerOverrideTitle>Facture avec TVA</ManagerOverrideTitle>
              <ManagerOverrideDescription>
                Inclure la TVA (20%)
              </ManagerOverrideDescription>
            </ManagerOverrideLabel>
            <Switch
              id="withTva"
              checked={withTva}
              onChange={(checked) =>
                onWithTvaChange && onWithTvaChange(checked)
              }
              disabled={isLoading}
            />
          </ManagerOverrideSection>

          {/* Total Amount Display - Primary Focus */}
          {totalAmountHT > 0 && (
            <TotalAmountDisplay>
              <TotalAmountLabel>
                {withTva ? "Total TTC" : "Total HT"}
              </TotalAmountLabel>

              {withTva ? (
                <>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: "0.75rem",
                      marginBottom: "4px",
                      color: "inherit",
                    }}
                  >
                    <span>HT:</span>
                    <span>
                      {formatCurrencyValue(totalAmountHT)} {getCurrencySymbol()}
                    </span>
                  </div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: "0.75rem",
                      marginBottom: "4px",
                    }}
                  >
                    <span>TVA (20%):</span>
                    <span>
                      {formatCurrencyValue(totalTvaAmount)}{" "}
                      {getCurrencySymbol()}
                    </span>
                  </div>
                  <TotalAmountValue>
                    {formatCurrencyValue(totalAmountTTC)} {getCurrencySymbol()}
                  </TotalAmountValue>
                </>
              ) : (
                <TotalAmountValue>
                  {formatCurrencyValue(totalAmountHT)} {getCurrencySymbol()}
                </TotalAmountValue>
              )}
            </TotalAmountDisplay>
          )}

          {/* Warnings - only show critical ones */}
          {isSellingPriceBelowPurchase && isManager && (
            <WarningMessage>
              <AppIcon name="warning" size="xs" color="warning" />
              <span>
                Prix &lt; prix d'achat ({formatCurrencyValue(purchasePrice)}{" "}
                {getCurrencySymbol()})
              </span>
            </WarningMessage>
          )}

          {hasPriceRange &&
            isPriceOutOfRange &&
            !isManager &&
            !allowPriceOverride && (
              <PriceOutOfRangeWarning role="alert">
                <AppIcon name="warning" size="xs" color="error" />
                <span>
                  {sellingPrice < priceRange.min
                    ? `Min: ${formatCurrencyValue(priceRange.min)} ${getCurrencySymbol()}`
                    : `Max: ${formatCurrencyValue(priceRange.max)} ${getCurrencySymbol()}`}
                </span>
              </PriceOutOfRangeWarning>
            )}

          {/* Manager Override - only when needed */}
          {hasPriceRange &&
            isManager &&
            isPriceOutOfRange &&
            !allowPriceOverride && (
              <ManagerOverrideSection>
                <ManagerOverrideLabel>
                  <ManagerOverrideTitle>
                    Autoriser prix hors fourchette
                  </ManagerOverrideTitle>
                </ManagerOverrideLabel>
                <Switch
                  id="allowPriceOverride"
                  checked={allowPriceOverride}
                  onChange={(checked) =>
                    onAllowPriceOverrideChange &&
                    onAllowPriceOverrideChange(checked)
                  }
                  disabled={isLoading}
                />
              </ManagerOverrideSection>
            )}
        </FormFields>
      </SaleZone>

      {/* POS: Visual Interactive Price Range Helper - Color feedback for confidence */}
      {hasPriceRange && priceRangeText && (
        <PriceRangeHelper $status={priceStatus || null}>
          <PriceRangeBar>
            {sellingPrice !== null && sellingPrice > 0 && (
              <PriceRangeProgress
                $width={priceProgressWidth}
                $status={priceStatus}
              />
            )}
          </PriceRangeBar>
          <PriceRangeText $status={priceStatus || null}>
            {priceRangeText}
          </PriceRangeText>
        </PriceRangeHelper>
      )}

      {/* Tertiary: Warranty - shown only if relevant */}
      {hasWarranty && warrantyDurationMonths && (
        <WarrantyBlock>
          <WarrantyHeader>
            <AppIcon name="shield" size="xs" color="success" />
            <span>Garantie: {warrantyDurationMonths} mois</span>
          </WarrantyHeader>
          {warrantyExpirationDate && (
            <WarrantyDetails>
              <WarrantyDetailRow>
                <WarrantyLabel>Expire le:</WarrantyLabel>
                <span>{formatWarrantyDate(warrantyExpirationDate)}</span>
              </WarrantyDetailRow>
            </WarrantyDetails>
          )}
          {/* Serial Number Input for Warranty */}
          <FormField label="N° de série (pour garantie)" id="serialNumber">
            <Input
              id="serialNumber"
              type="text"
              value={serialNumber}
              onChange={(e) =>
                onSerialNumberChange && onSerialNumberChange(e.target.value)
              }
              disabled={isLoading}
              placeholder="Entrez le numéro de série"
            />
          </FormField>
        </WarrantyBlock>
      )}

      {/* Customer Information - only when needed */}
      {(withTva || hasWarranty) && onCustomerChange ? (
        <CustomerSection
          customer={customer || {}}
          onChange={onCustomerChange}
          withTva={withTva}
          documentType={withTva ? "INVOICE" : "RECEIPT"}
          hasWarranty={hasWarranty}
          disabled={isLoading}
          onValidationChange={(isValid) => {
            setIsCustomerValid(isValid);
          }}
        />
      ) : isCustomerInfoRequired ? (
        <>
          <FormField label="Nom du client *" id="customerName" required>
            <Input
              id="customerName"
              type="text"
              value={customerName}
              onChange={(e) =>
                onCustomerNameChange && onCustomerNameChange(e.target.value)
              }
              disabled={isLoading}
              hasError={isCustomerNameInvalid && !isLoading}
              placeholder="Nom"
            />
          </FormField>
          <FormField label="Téléphone *" id="customerPhone" required>
            <Input
              id="customerPhone"
              type="tel"
              value={customerPhone}
              onChange={(e) =>
                onCustomerPhoneChange && onCustomerPhoneChange(e.target.value)
              }
              disabled={isLoading}
              hasError={isCustomerPhoneInvalid && !isLoading}
              placeholder="Téléphone"
            />
          </FormField>
        </>
      ) : null}

      <FormActions>
        <Button
          variant="primary"
          size="lg"
          onClick={onSubmit}
          disabled={isFormDisabled || isLoading}
          type="button"
          style={{
            width: "100%",
            minHeight: "52px",
            fontSize: "1rem",
          }}
        >
          {isLoading ? (
            <>
              <AppIcon name="loader" size="sm" color="surface" spinning />
              Enregistrement...
            </>
          ) : (
            <>
              <AppIcon name="sale" size="sm" color="surface" />
              Enregistrer la vente
            </>
          )}
        </Button>
      </FormActions>
    </FormContainer>
  );
}
