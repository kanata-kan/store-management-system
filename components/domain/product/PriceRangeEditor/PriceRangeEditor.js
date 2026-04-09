/**
 * PriceRangeEditor Component
 *
 * Quick editor for product selling price range (min/max).
 * Allows managers to update prices without full product edit.
 */

"use client";

import { useState } from "react";
import styled from "styled-components";
import { FormField, Input, Button } from "@/components/ui";
import { AppIcon } from "@/components/ui/icon";

const EditorContainer = styled.div`
  background: ${(props) => props.theme.colors.surface};
  border: 1px solid ${(props) => props.theme.colors.border};
  border-radius: ${(props) => props.theme.borderRadius.lg};
  padding: ${(props) => props.theme.spacing.lg};
  box-shadow: ${(props) => props.theme.shadows.card};
`;

const EditorHeader = styled.div`
  display: flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.md};
  margin-bottom: ${(props) => props.theme.spacing.lg};
  padding-bottom: ${(props) => props.theme.spacing.md};
  border-bottom: 1px solid ${(props) => props.theme.colors.borderLight};
`;

const ProductInfo = styled.div`
  flex: 1;
`;

const ProductName = styled.h3`
  font-size: ${(props) => props.theme.typography.fontSize.lg};
  font-weight: ${(props) => props.theme.typography.fontWeight.semibold};
  color: ${(props) => props.theme.colors.foreground};
  margin: 0;
`;

const ProductReference = styled.span`
  font-size: ${(props) => props.theme.typography.fontSize.xs};
  color: ${(props) => props.theme.colors.foregroundSecondary};
  font-family: monospace;
`;

const NoPriceWarning = styled.div`
  display: flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.xs};
  font-size: ${(props) => props.theme.typography.fontSize.xs};
  color: ${(props) => props.theme.colors.warning};
  margin-top: ${(props) => props.theme.spacing.xs};
`;

const PriceInputs = styled.div`
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  gap: ${(props) => props.theme.spacing.md};
  align-items: end;
  margin-bottom: ${(props) => props.theme.spacing.lg};

  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    grid-template-columns: 1fr;
  }
`;

const Separator = styled.span`
  font-size: ${(props) => props.theme.typography.fontSize.xl};
  color: ${(props) => props.theme.colors.primary};
  padding-bottom: ${(props) => props.theme.spacing.md};

  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    display: none;
  }
`;

const Actions = styled.div`
  display: flex;
  gap: ${(props) => props.theme.spacing.md};
  justify-content: flex-end;
`;

const SuccessMessage = styled.div`
  display: flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.sm};
  padding: ${(props) => props.theme.spacing.md};
  background: ${(props) => props.theme.colors.successLight};
  border: 1px solid ${(props) => props.theme.colors.success};
  border-radius: ${(props) => props.theme.borderRadius.md};
  color: ${(props) => props.theme.colors.success};
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  margin-bottom: ${(props) => props.theme.spacing.md};
`;

const ErrorMessage = styled.div`
  display: flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.sm};
  padding: ${(props) => props.theme.spacing.md};
  background: ${(props) => props.theme.colors.errorLight};
  border: 1px solid ${(props) => props.theme.colors.error};
  border-radius: ${(props) => props.theme.borderRadius.md};
  color: ${(props) => props.theme.colors.error};
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  margin-bottom: ${(props) => props.theme.spacing.md};
`;

/**
 * PriceRangeEditor Component
 * @param {Object} props
 * @param {Object} props.product - Product object { id, name, priceRange }
 * @param {Function} props.onSave - Save handler (productId, priceRange) => Promise<void>
 * @param {Function} [props.onCancel] - Cancel handler
 */
export default function PriceRangeEditor({ product, onSave, onCancel }) {
  const [minPrice, setMinPrice] = useState(product?.priceRange?.min || "");
  const [maxPrice, setMaxPrice] = useState(product?.priceRange?.max || "");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    // Validate
    const min = parseFloat(minPrice);
    const max = parseFloat(maxPrice);

    if (!min || min <= 0) {
      setError("Le prix minimum doit être supérieur à 0");
      return;
    }

    if (!max || max <= 0) {
      setError("Le prix maximum doit être supérieur à 0");
      return;
    }

    if (max < min) {
      setError("Le prix maximum doit être supérieur ou égal au prix minimum");
      return;
    }

    setIsLoading(true);

    try {
      await onSave(product.id || product._id, { min, max });
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      setError(err.message || "Erreur lors de la mise à jour");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <EditorContainer>
      <EditorHeader>
        <AppIcon name="tag" size="md" color="primary" />
        <ProductInfo>
          <ProductName>
            {product?.displayName || product?.name || "Produit"}
          </ProductName>
          {product?.reference && (
            <ProductReference>REF: {product.reference}</ProductReference>
          )}
          {!product?.priceRange?.min && !product?.priceRange?.max && (
            <NoPriceWarning>
              <AppIcon name="warning" size="xs" color="warning" />
              Non tarifé - Ce produit ne peut pas être vendu
            </NoPriceWarning>
          )}
        </ProductInfo>
      </EditorHeader>

      <form onSubmit={handleSubmit}>
        {success && (
          <SuccessMessage>
            <AppIcon name="check" size="sm" color="success" />
            Prix mis à jour avec succès!
          </SuccessMessage>
        )}

        {error && (
          <ErrorMessage>
            <AppIcon name="warning" size="sm" color="error" />
            {error}
          </ErrorMessage>
        )}

        <PriceInputs>
          <FormField label="Prix minimum (MAD)" id="minPrice" required>
            <Input
              id="minPrice"
              type="number"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              placeholder="Ex: 1200"
              min="0.01"
              step="0.01"
              disabled={isLoading}
            />
          </FormField>

          <Separator>→</Separator>

          <FormField label="Prix maximum (MAD)" id="maxPrice" required>
            <Input
              id="maxPrice"
              type="number"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              placeholder="Ex: 1500"
              min={minPrice || "0.01"}
              step="0.01"
              disabled={isLoading}
            />
          </FormField>
        </PriceInputs>

        <Actions>
          {onCancel && (
            <Button
              type="button"
              variant="secondary"
              onClick={onCancel}
              disabled={isLoading}
            >
              Annuler
            </Button>
          )}
          <Button type="submit" variant="primary" disabled={isLoading}>
            {isLoading ? "Enregistrement..." : "Enregistrer"}
          </Button>
        </Actions>
      </form>
    </EditorContainer>
  );
}
