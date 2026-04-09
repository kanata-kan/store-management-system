/**
 * InventoryStockInForm Component
 *
 * Reusable stock-in form for adding inventory.
 * Handles form state, validation, and submit UX only.
 * NO API calls, NO business logic.
 */

"use client";

import { useState, useEffect } from "react";
import styled from "styled-components";
import { fadeIn, slideUp } from "@/components/motion";
import { AppIcon } from "@/components/ui/icon";
import InventoryStockInFields from "./InventoryStockInFields.js";
import InventoryStockInActions from "./InventoryStockInActions.js";

const FormContainer = styled.form`
  ${fadeIn}
  width: 100%;
  max-width: ${(props) => props.theme.container.form};
`;

const FormSection = styled.div`
  background: linear-gradient(
    135deg,
    ${(props) => props.theme.colors.surface} 0%,
    ${(props) => props.theme.colors.elevation2} 100%
  );
  border: 1px solid ${(props) => props.theme.colors.border};
  border-radius: ${(props) => props.theme.borderRadius.lg};
  padding: ${(props) => props.theme.spacing.xl};
  box-shadow: ${(props) => props.theme.shadows.card};
  position: relative;
  overflow: hidden;
  ${slideUp}

  &::before {
    content: "";
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 3px;
    background: linear-gradient(
      to right,
      ${(props) => props.theme.colors.primary},
      ${(props) => props.theme.colors.secondary}
    );
    opacity: 0.6;
  }
`;

const SectionTitle = styled.h2`
  font-size: ${(props) =>
    props.theme.typography.variants.sectionTitle.fontSize};
  font-weight: ${(props) =>
    props.theme.typography.variants.sectionTitle.fontWeight};
  color: ${(props) => props.theme.colors.foreground};
  margin-bottom: ${(props) => props.theme.spacing.lg};
  padding-bottom: ${(props) => props.theme.spacing.md};
  border-bottom: 2px solid ${(props) => props.theme.colors.borderLight};
  font-family: ${(props) => props.theme.typography.fontFamily.sans};
  position: relative;
  z-index: 1;
`;

const GlobalError = styled.div`
  padding: ${(props) => props.theme.spacing.md};
  background-color: ${(props) => props.theme.colors.errorLight};
  border: 1px solid ${(props) => props.theme.colors.error};
  border-radius: ${(props) => props.theme.borderRadius.md};
  color: ${(props) => props.theme.colors.error};
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  font-family: ${(props) => props.theme.typography.fontFamily.sans};
  font-weight: ${(props) => props.theme.typography.fontWeight.medium};
  margin-bottom: ${(props) => props.theme.spacing.lg};
  display: flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.sm};
  position: relative;
  z-index: 1;
`;

/**
 * InventoryStockInForm Component
 * @param {Object} props
 * @param {Function} props.onSubmit - Submit handler (values: object) => Promise<void>
 * @param {boolean} props.isLoading - Whether form is submitting
 * @param {Object} [props.serverErrors] - Server-side errors { [field]: string }
 * @param {Array} props.products - Products array [{ id, name }]
 * @param {Array} props.suppliers - Suppliers array [{ id, name }]
 * @param {Function} [props.onCancel] - Cancel handler (optional)
 * @param {Object} [props.initialValues] - Initial form values { productId, quantity, purchasePrice, supplierId, note }
 */
export default function InventoryStockInForm({
  onSubmit,
  isLoading = false,
  serverErrors = {},
  products = [],
  suppliers = [],
  onCancel,
  initialValues = {},
}) {
  // Form state - initialize with initialValues if provided
  const [values, setValues] = useState({
    productId: initialValues.productId || null,
    quantity: initialValues.quantity || null,
    purchasePrice: initialValues.purchasePrice || null, // WHY: FIFO requires batch-specific cost
    supplierId: initialValues.supplierId || null, // WHY: FIFO requires supplier per batch
    note: initialValues.note || "",
  });

  // Update values when initialValues change (e.g., from URL query param)
  useEffect(() => {
    if (initialValues.productId) {
      setValues((prev) => ({
        ...prev,
        productId: initialValues.productId,
      }));
    }
  }, [initialValues.productId]);

  // Field-level errors (client-side UX validation)
  const [errors, setErrors] = useState({});

  // Global error (server-side)
  const [globalError, setGlobalError] = useState(null);

  // Update errors when serverErrors change
  useEffect(() => {
    if (serverErrors) {
      setErrors(serverErrors);
      // Set global error if no field-specific errors
      const hasFieldErrors = Object.keys(serverErrors).some(
        (key) => key !== "global" && serverErrors[key]
      );
      setGlobalError(
        serverErrors.global || (!hasFieldErrors && serverErrors.message)
      );
    }
  }, [serverErrors]);

  // Handle field changes
  const handleFieldChange = (field, value) => {
    // WHY: When product changes, default purchasePrice to product's current price for convenience
    if (field === "productId" && value) {
      const selectedProduct = products.find(
        (p) => (p.id || p._id)?.toString() === value?.toString()
      );
      if (selectedProduct?.purchasePrice) {
        setValues((prev) => ({
          ...prev,
          productId: value,
          purchasePrice: selectedProduct.purchasePrice,
        }));
        // Clear errors for both fields
        if (errors.productId || errors.purchasePrice) {
          setErrors((prev) => ({
            ...prev,
            productId: undefined,
            purchasePrice: undefined,
          }));
        }
        if (globalError) {
          setGlobalError(null);
        }
        return;
      }
    }

    setValues((prev) => ({
      ...prev,
      [field]: value,
    }));
    // Clear error for this field
    if (errors[field]) {
      setErrors((prev) => ({
        ...prev,
        [field]: undefined,
      }));
    }
    // Clear global error on any change
    if (globalError) {
      setGlobalError(null);
    }
  };

  // Client-side UX validation (basic checks only)
  const validateForm = () => {
    const newErrors = {};

    if (!values.productId) {
      newErrors.productId = "Le produit est requis";
    }

    if (!values.quantity || values.quantity < 1) {
      newErrors.quantity = "La quantité doit être supérieure ou égale à 1";
    }

    if (!values.purchasePrice || values.purchasePrice < 0.01) {
      newErrors.purchasePrice = "Le prix d'achat doit être supérieur à 0";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Handle form submit
  const handleSubmit = async (e) => {
    e.preventDefault();

    // Clear previous errors
    setErrors({});
    setGlobalError(null);

    // Client-side UX validation
    if (!validateForm()) {
      return;
    }

    try {
      // Prepare form data for API
      // Ensure productId is a string
      const productId = values.productId ? values.productId.toString() : null;
      const quantity = Number(values.quantity);

      if (!productId) {
        setErrors({ productId: "Le produit est requis" });
        return;
      }

      if (!quantity || quantity < 1 || !Number.isInteger(quantity)) {
        setErrors({
          quantity:
            "La quantité doit être un nombre entier supérieur ou égal à 1",
        });
        return;
      }

      const purchasePrice = Number(values.purchasePrice);

      if (!purchasePrice || purchasePrice < 0.01) {
        setErrors({ purchasePrice: "Le prix d'achat doit être supérieur à 0" });
        return;
      }

      const formData = {
        productId: productId,
        quantityAdded: quantity,
        purchasePrice: purchasePrice, // WHY: FIFO batch cost from user input
      };

      // WHY: Include supplierId if selected (FIFO batch supplier)
      if (values.supplierId) {
        formData.supplierId = values.supplierId.toString();
      }

      // Optional note
      if (values.note && values.note.trim()) {
        formData.note = values.note.trim();
      }

      // Call parent's onSubmit handler (no API calls here)
      await onSubmit(formData);

      // Reset form on success
      setValues({
        productId: null,
        quantity: null,
        purchasePrice: null,
        supplierId: null,
        note: "",
      });
    } catch (err) {
      // Error handling is done by parent component
      console.error("Form submit error:", err);
    }
  };

  return (
    <FormContainer onSubmit={handleSubmit}>
      <FormSection>
        <SectionTitle>Ajouter au stock</SectionTitle>

        {globalError && (
          <GlobalError role="alert">
            <AppIcon name="warning" size="sm" color="error" />
            <span>{globalError}</span>
          </GlobalError>
        )}

        <InventoryStockInFields
          values={values}
          onChange={handleFieldChange}
          errors={errors}
          products={products}
          suppliers={suppliers}
          disabled={isLoading}
        />

        <InventoryStockInActions isLoading={isLoading} onCancel={onCancel} />
      </FormSection>
    </FormContainer>
  );
}
