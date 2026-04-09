/**
 * OrderItemsList Component
 *
 * Client Component for displaying and editing order items in cart.
 * Allows editing quantity, price, and TVA per item.
 */

"use client";

import styled from "styled-components";
import Input from "@/components/ui/input/Input.js";
import Button from "@/components/ui/button/Button.js";
import { AppIcon } from "@/components/ui/icon";
import {
  formatCurrencyValue,
  getCurrencySymbol,
} from "@/lib/utils/currencyConfig.js";

const ItemsContainer = styled.div`
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: ${(props) => props.theme.spacing.md};
`;

const ItemsList = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${(props) => props.theme.spacing.md};

  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    gap: ${(props) => props.theme.spacing.sm};
  }
`;

// Card-based design (like modern e-commerce)
// POS: Compact item card
const ItemCard = styled.div`
  background-color: ${(props) => props.theme.colors.surface};
  border: 1px solid ${(props) => props.theme.colors.border};
  border-radius: ${(props) => props.theme.borderRadius.md};
  padding: ${(props) => props.theme.spacing.sm};
  box-shadow: ${(props) => props.theme.shadows.sm};
  transition: all 0.15s ease;

  ${(props) =>
    props.$hasError &&
    `
    border-color: ${props.theme.colors.error};
    background-color: ${props.theme.colors.errorLight}20;
  `}

  &:hover {
    box-shadow: ${(props) => props.theme.shadows.md};
    border-color: ${(props) => props.theme.colors.primaryLight};
  }

  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    padding: ${(props) => props.theme.spacing.sm};
    border-radius: ${(props) => props.theme.borderRadius.sm};
  }
`;

const CardHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: ${(props) => props.theme.spacing.sm};
  padding-bottom: ${(props) => props.theme.spacing.sm};
  border-bottom: 1px solid ${(props) => props.theme.colors.border};
`;

// POS: Perfect horizontal alignment - Quantity, Price HT, TVA in same row
const CardBody = styled.div`
  display: grid;
  grid-template-columns: 110px 1fr 85px;
  gap: ${(props) => props.theme.spacing.sm};
  align-items: start;

  /* Prevent wrapping on desktop */
  grid-template-rows: auto;

  /* Ensure all grid items have same structure for perfect alignment */
  > * {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }

  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    grid-template-columns: 1fr;
    gap: ${(props) => props.theme.spacing.xs};

    input {
      min-height: 44px;
      font-size: 1rem;
    }
  }
`;

const PriceHintRow = styled.div`
  display: grid;
  grid-template-columns: 110px 1fr 85px;
  gap: ${(props) => props.theme.spacing.sm};
  margin-top: 4px;

  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    grid-template-columns: 1fr;
    gap: ${(props) => props.theme.spacing.xs};
  }
`;

const CardFooter = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: ${(props) => props.theme.spacing.sm};
  padding-top: ${(props) => props.theme.spacing.sm};
  border-top: 1px solid ${(props) => props.theme.colors.border};
`;

const RemoveButtonWrapper = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
`;

const ProductInfo = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${(props) => props.theme.spacing.xs};
  min-width: 0;
`;

const ProductName = styled.div`
  font-size: ${(props) => props.theme.typography.fontSize.base};
  font-weight: ${(props) => props.theme.typography.fontWeight.semibold};
  color: ${(props) => props.theme.colors.foreground};
`;

const ProductMeta = styled.div`
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  color: ${(props) => props.theme.colors.foregroundSecondary};
`;

const StockInfo = styled.span`
  font-size: ${(props) => props.theme.typography.fontSize.xs};
  color: ${(props) => props.theme.colors.foregroundSecondary};
`;

// Field group - matches FormField structure for perfect alignment
const FieldGroup = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${(props) => props.theme.spacing.xs};
  height: 100%;

  /* Reserve space for helper text to maintain alignment */
  > div:last-of-type {
    min-height: ${(props) => props.theme.spacing.xs};
  }
`;

const FieldLabel = styled.label`
  font-size: ${(props) => props.theme.typography.fontSize.xs};
  font-weight: ${(props) => props.theme.typography.fontWeight.semibold};
  color: ${(props) => props.theme.colors.foreground};
  margin-bottom: 0;
  line-height: 1.2;
  font-family: ${(props) => props.theme.typography.fontFamily.sans};
  display: flex;
  align-items: center;
  min-height: ${(props) => props.theme.spacing.sm};
`;

// TVA Display - matches Input height exactly (48px on desktop)
const TvaDisplay = styled.div`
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
  min-height: 48px;
  height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  box-shadow: ${(props) => props.theme.shadows.sm};
  margin-bottom: ${(props) => props.theme.spacing.xs};

  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    min-height: 56px;
    height: 56px;
  }
`;

// POS: Visual interactive price range helper with color feedback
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

const PriceRangeHint = styled.div`
  font-size: ${(props) => props.theme.typography.fontSize.xs};
  color: ${(props) => props.theme.colors.muted};
  margin-top: ${(props) => props.theme.spacing.xs};
`;

const LineTotal = styled.div`
  font-size: ${(props) => props.theme.typography.fontSize.base};
  font-weight: ${(props) => props.theme.typography.fontWeight.semibold};
  color: ${(props) => props.theme.colors.foreground};
  text-align: right;
`;

const RemoveButton = styled(Button)`
  min-width: auto;
  padding: ${(props) => props.theme.spacing.xs};
`;

const EmptyCart = styled.div`
  padding: ${(props) => props.theme.spacing.xl};
  text-align: center;
  color: ${(props) => props.theme.colors.muted};
  font-size: ${(props) => props.theme.typography.fontSize.base};
`;

// Warranty badge for products with warranty
const WarrantyBadge = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px;
  font-size: ${(props) => props.theme.typography.fontSize.xs};
  font-weight: ${(props) => props.theme.typography.fontWeight.medium};
  background: ${(props) => props.theme.colors.successLight}30;
  color: ${(props) => props.theme.colors.success};
  border-radius: ${(props) => props.theme.borderRadius.full};
  border: 1px solid ${(props) => props.theme.colors.success}40;
`;

// Serial number input row for warranty products
const SerialNumberRow = styled.div`
  margin-top: ${(props) => props.theme.spacing.sm};
  padding-top: ${(props) => props.theme.spacing.sm};
  border-top: 1px dashed ${(props) => props.theme.colors.border};
`;

const SerialNumberLabel = styled.label`
  display: flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.xs};
  font-size: ${(props) => props.theme.typography.fontSize.xs};
  font-weight: ${(props) => props.theme.typography.fontWeight.semibold};
  color: ${(props) => props.theme.colors.success};
  margin-bottom: ${(props) => props.theme.spacing.xs};
`;

/**
 * OrderItemsList Component
 * @param {Object} props
 * @param {Array} props.items - Array of cart items: { productId, product, quantity, priceHT, tvaRate, serialNumber }
 * @param {Function} props.onQuantityChange - (itemIndex, quantity) => void
 * @param {Function} props.onPriceChange - (itemIndex, price) => void
 * @param {Function} props.onSerialNumberChange - (itemIndex, serialNumber) => void
 * @param {Function} props.onRemove - (itemIndex) => void
 * @param {string} props.userRole - "cashier" | "manager"
 * @param {boolean} props.allowPriceOverride - Whether price override is allowed
 * @param {Object} props.errorDetails - Error details from API: { stockErrors, priceErrors }
 */
export default function OrderItemsList({
  items = [],
  onQuantityChange,
  onPriceChange,
  onSerialNumberChange,
  onRemove,
  userRole = "cashier",
  allowPriceOverride = false,
  errorDetails = null,
}) {
  if (items.length === 0) {
    return (
      <ItemsContainer>
        <EmptyCart>Panier vide. Recherchez et ajoutez des produits.</EmptyCart>
      </ItemsContainer>
    );
  }

  // Create error maps for quick lookup
  const stockErrorMap = new Map();
  const priceErrorMap = new Map();

  if (errorDetails?.stockErrors) {
    errorDetails.stockErrors.forEach((error) => {
      stockErrorMap.set(error.productId?.toString(), error);
    });
  }

  if (errorDetails?.priceErrors) {
    errorDetails.priceErrors.forEach((error) => {
      priceErrorMap.set(error.productId?.toString(), error);
    });
  }

  return (
    <ItemsContainer>
      <ItemsList>
        {items.map((item, index) => {
          const product = item.product;
          const productId = product?._id || product?.id;
          const stockError = stockErrorMap.get(productId?.toString());
          const priceError = priceErrorMap.get(productId?.toString());
          const hasError = stockError || priceError;

          // Calculate line totals
          const lineTotalHT = item.quantity * item.priceHT;
          const lineTvaAmount = item.quantity * item.priceHT * item.tvaRate;
          const lineTotalTTC = lineTotalHT + lineTvaAmount;

          // Calculate price range status and visual feedback
          const priceRange = product?.priceRange;
          let priceStatus = null;
          let priceProgressWidth = "0%";
          let priceRangeText = null;

          if (priceRange?.min && priceRange?.max) {
            const currentPrice = item.priceHT;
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
          }

          const priceRangeHint =
            priceRange?.min && priceRange?.max
              ? `Range: ${formatCurrencyValue(priceRange.min)} - ${formatCurrencyValue(priceRange.max)} ${getCurrencySymbol()}`
              : null;

          return (
            <ItemCard key={index} $hasError={hasError}>
              <CardHeader>
                <ProductInfo>
                  <ProductName>
                    {product?.name || "Produit inconnu"}
                    {product?.warranty?.enabled && (
                      <WarrantyBadge style={{ marginLeft: "8px" }}>
                        <AppIcon name="shield" size="xs" />
                        {product.warranty.durationMonths} mois
                      </WarrantyBadge>
                    )}
                  </ProductName>
                  <ProductMeta>
                    {product?.brand?.name && (
                      <span>{product.brand.name} • </span>
                    )}
                    <StockInfo>
                      Stock: {product?.stock ?? 0}
                      {stockError && (
                        <span
                          style={{ color: "var(--error)", marginLeft: "8px" }}
                        >
                          (Disponible: {stockError.availableStock})
                        </span>
                      )}
                    </StockInfo>
                  </ProductMeta>
                </ProductInfo>
                <RemoveButtonWrapper>
                  <RemoveButton
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      if (onRemove) {
                        onRemove(index);
                      }
                    }}
                    title="Retirer du panier"
                  >
                    <AppIcon name="close" size="sm" />
                  </RemoveButton>
                </RemoveButtonWrapper>
              </CardHeader>

              <CardBody>
                <FieldGroup>
                  <FieldLabel>Quantité</FieldLabel>
                  <Input
                    type="number"
                    value={item.quantity || 1}
                    onChange={(e) => {
                      const qty = parseInt(e.target.value, 10) || 1;
                      if (onQuantityChange) {
                        onQuantityChange(index, qty);
                      }
                    }}
                    min={1}
                    max={product?.stock || 999}
                    hasError={!!stockError}
                  />
                </FieldGroup>

                <FieldGroup>
                  <FieldLabel>Prix HT</FieldLabel>
                  <Input
                    type="number"
                    value={item.priceHT || ""}
                    onChange={(e) => {
                      const price = parseFloat(e.target.value) || 0;
                      if (onPriceChange) {
                        onPriceChange(index, price);
                      }
                    }}
                    min={0}
                    step={1}
                    hasError={!!priceError}
                  />
                </FieldGroup>

                <FieldGroup>
                  <FieldLabel>TVA</FieldLabel>
                  <TvaDisplay>
                    {item.tvaRate > 0
                      ? `${(item.tvaRate * 100).toFixed(0)}%`
                      : "0%"}
                  </TvaDisplay>
                  {/* Reserve space for helper text to match FormField structure */}
                  <div></div>
                </FieldGroup>
              </CardBody>

              {/* Visual Interactive Price Range Helper - Color feedback for confidence */}
              {(priceRangeText || priceError) && (
                <PriceHintRow>
                  <div></div> {/* Empty cell for Quantité column */}
                  <div>
                    {" "}
                    {/* Prix HT column */}
                    {priceRangeText && !priceError && (
                      <PriceRangeHelper $status={priceStatus}>
                        <PriceRangeBar>
                          <PriceRangeProgress
                            $width={priceProgressWidth}
                            $status={priceStatus}
                          />
                        </PriceRangeBar>
                        <PriceRangeText $status={priceStatus}>
                          {priceRangeText}
                        </PriceRangeText>
                      </PriceRangeHelper>
                    )}
                    {priceError && (
                      <PriceRangeHint style={{ color: "var(--error)" }}>
                        {priceError.error}
                      </PriceRangeHint>
                    )}
                  </div>
                  <div></div> {/* Empty cell for TVA column */}
                </PriceHintRow>
              )}

              <CardFooter>
                <div>
                  <div
                    style={{
                      fontSize: "0.75rem",
                      color: "var(--foreground-secondary)",
                      marginBottom: "4px",
                    }}
                  >
                    Total HT
                  </div>
                  <LineTotal style={{ textAlign: "left" }}>
                    {formatCurrencyValue(lineTotalHT)} {getCurrencySymbol()}
                  </LineTotal>
                </div>
                <div>
                  <div
                    style={{
                      fontSize: "0.75rem",
                      color: "var(--foreground-secondary)",
                      marginBottom: "4px",
                    }}
                  >
                    Total TTC
                  </div>
                  <LineTotal
                    style={{
                      fontSize: "1.1rem",
                      fontWeight: "bold",
                      color: "var(--primary)",
                    }}
                  >
                    {formatCurrencyValue(lineTotalTTC)} {getCurrencySymbol()}
                  </LineTotal>
                </div>
              </CardFooter>

              {/* Serial Number Input for Warranty Products */}
              {product?.warranty?.enabled && (
                <SerialNumberRow>
                  <SerialNumberLabel>
                    <AppIcon name="shield" size="xs" />
                    N° de série (pour garantie)
                  </SerialNumberLabel>
                  <Input
                    type="text"
                    value={item.serialNumber || ""}
                    onChange={(e) => {
                      if (onSerialNumberChange) {
                        onSerialNumberChange(index, e.target.value);
                      }
                    }}
                    placeholder="Entrez le numéro de série"
                    style={{ maxWidth: "300px" }}
                  />
                </SerialNumberRow>
              )}
            </ItemCard>
          );
        })}
      </ItemsList>
    </ItemsContainer>
  );
}
