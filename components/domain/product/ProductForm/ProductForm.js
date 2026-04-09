/**
 * ProductForm Component
 *
 * Reusable product form for Create and Edit modes.
 * Handles form state, validation, and submit UX only.
 * NO API calls, NO business logic.
 */

"use client";

import { useState, useEffect } from "react";
import styled from "styled-components";
import { fadeIn, slideUp } from "@/components/motion";
import { AppIcon } from "@/components/ui/icon";
import ProductFormFields from "./ProductFormFields.js";
import ProductFormActions from "./ProductFormActions.js";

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
 * ProductForm Component
 * @param {Object} props
 * @param {string} props.mode - Form mode ("create" | "edit")
 * @param {Object} props.initialValues - Initial form values
 * @param {Function} props.onSubmit - Submit handler (values: object) => Promise<void>
 * @param {boolean} props.isLoading - Whether form is submitting
 * @param {Object} [props.serverErrors] - Server-side errors { [field]: string }
 * @param {Array} props.brands - Brands array [{ id, name }]
 * @param {Array} props.categories - Categories array [{ id, name }]
 * @param {Array} props.subCategories - All subcategories array [{ id, name, category: { id } }]
 *
 * NOTE: suppliers prop removed - supplier is now set per InventoryLog batch (FIFO)
 */
export default function ProductForm({
  mode = "create",
  initialValues = {},
  onSubmit,
  isLoading = false,
  serverErrors = {},
  brands = [],
  categories = [],
  subCategories = [],
}) {
  // Form state - FIFO architecture: purchasePrice, supplierId, stock removed
  // These are now managed via InventoryLog (per batch)
  // 🔒 PRICING LIFECYCLE: priceRange removed from product creation
  // Pricing is managed separately via PricingService after product creation
  // 🔒 PRODUCT IDENTITY: name removed - displayName is derived from brand + specs
  const [values, setValues] = useState({
    reference: "", // SKU - unique product identifier
    brandId: null,
    categoryId: null,
    subCategoryId: null,
    lowStockThreshold: null,
    // 🔒 PRODUCT IDENTITY: specs for displayName generation
    specs: {
      designation: "", // 🔒 REQUIRED: Commercial name for invoices
      model: "",
      color: "",
      capacity: "",
      size: "",
    },
    // name: Removed - displayName is derived (brand + specs)
    // priceRange: Removed - Use PricingService after creation
    warranty: { enabled: false, durationMonths: null },
    ...initialValues,
  });

  // Field-level errors (client-side UX validation)
  const [errors, setErrors] = useState({});

  // Global error (server-side)
  const [globalError, setGlobalError] = useState(null);

  // Update form values when initialValues change (for edit mode)
  useEffect(() => {
    if (mode === "edit" && initialValues) {
      // Handle both nested and flattened data structures
      // FIFO architecture: purchasePrice, supplierId, stock removed from form
      setValues({
        reference: initialValues.reference || "",
        brandId:
          initialValues.brandId ||
          initialValues.brand?.id ||
          initialValues.brand?._id ||
          null,
        categoryId:
          initialValues.categoryId ||
          initialValues.subCategory?.category?.id ||
          initialValues.subCategory?.category?._id ||
          null,
        subCategoryId:
          initialValues.subCategoryId ||
          initialValues.subCategory?.id ||
          initialValues.subCategory?._id ||
          null,
        lowStockThreshold:
          initialValues.lowStockThreshold !== undefined
            ? initialValues.lowStockThreshold
            : null,
        // 🔒 PRODUCT IDENTITY: specs for displayName generation
        specs: {
          designation: initialValues.specs?.designation || "", // 🔒 REQUIRED
          model: initialValues.specs?.model || "",
          color: initialValues.specs?.color || "",
          capacity: initialValues.specs?.capacity || "",
          size: initialValues.specs?.size || "",
        },
        // 🔒 PRICING LIFECYCLE: priceRange not editable via product form
        // Use PUT /api/products/[id]/pricing instead
        warranty: initialValues.warranty || {
          enabled: false,
          durationMonths: null,
        },
      });
    }
  }, [mode, initialValues]);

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

    // 🔒 PRODUCT IDENTITY: reference validation (manufacturer reference) - flexible, only required
    if (!values.reference || values.reference.trim().length === 0) {
      newErrors.reference = "La référence est requise";
    }

    if (!values.brandId) {
      newErrors.brandId = "La marque est requise";
    }

    if (!values.subCategoryId) {
      newErrors.subCategoryId = "La sous-catégorie est requise";
    }

    // NOTE: supplierId, purchasePrice, stock validation removed (FIFO architecture)

    // Warranty validation
    if (values.warranty?.enabled === true) {
      if (
        !values.warranty.durationMonths ||
        values.warranty.durationMonths < 1
      ) {
        newErrors["warranty.durationMonths"] =
          "La durée de garantie doit être d'au moins 1 mois";
      }
    }

    // 🔒 PRICING LIFECYCLE: priceRange validation removed
    // Pricing is managed separately via PricingService after product creation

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
      // Prepare form data for API - FIFO architecture
      // NOTE: supplierId, purchasePrice, stock removed - managed via InventoryLog
      // 🔒 PRODUCT IDENTITY: reference is the primary identifier (not name)
      // 🔒 PRICING LIFECYCLE: priceRange removed - use PricingService after creation
      const formData = {
        reference: values.reference.trim().toUpperCase(),
        brandId: values.brandId,
        subCategoryId: values.subCategoryId,
      };

      // Optional fields - only include if they have values
      if (
        values.lowStockThreshold !== null &&
        values.lowStockThreshold !== undefined &&
        values.lowStockThreshold !== ""
      ) {
        formData.lowStockThreshold = Number(values.lowStockThreshold);
      }

      // 🔒 PRODUCT IDENTITY: Add specs - designation is REQUIRED
      const specs = {
        // 🔒 REQUIRED: Commercial name for invoices
        designation: values.specs?.designation?.trim() || "",
      };
      if (values.specs?.model?.trim()) {
        specs.model = values.specs.model.trim();
      }
      if (values.specs?.color?.trim()) {
        specs.color = values.specs.color.trim();
      }
      if (values.specs?.capacity?.trim()) {
        specs.capacity = values.specs.capacity.trim();
      }
      if (values.specs?.size?.trim()) {
        specs.size = values.specs.size.trim();
      }
      formData.specs = specs;

      // Add warranty
      if (values.warranty?.enabled === true) {
        formData.warranty = {
          enabled: true,
          durationMonths: Number(values.warranty.durationMonths),
        };
      } else {
        // Explicitly set to disabled
        formData.warranty = {
          enabled: false,
          durationMonths: null,
        };
      }

      // Call parent's onSubmit handler (no API calls here)
      await onSubmit(formData);
    } catch (err) {
      // Error handling is done by parent component
      console.error("Form submit error:", err);
    }
  };

  return (
    <FormContainer onSubmit={handleSubmit}>
      <FormSection>
        <SectionTitle>
          {mode === "create" ? "Nouveau produit" : "Modifier le produit"}
        </SectionTitle>

        {globalError && (
          <GlobalError role="alert">
            <AppIcon name="warning" size="sm" color="error" />
            <span>{globalError}</span>
          </GlobalError>
        )}

        <ProductFormFields
          mode={mode}
          values={values}
          onChange={handleFieldChange}
          errors={errors}
          brands={brands}
          categories={categories}
          subCategories={subCategories}
          disabled={isLoading}
        />

        <ProductFormActions mode={mode} isLoading={isLoading} />
      </FormSection>
    </FormContainer>
  );
}
