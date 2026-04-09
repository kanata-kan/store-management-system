/**
 * SupplierPurchaseForm Component
 *
 * Reusable form for creating and editing supplier purchases.
 * Handles form state, validation, and submit UX only.
 * NO API calls, NO business logic.
 */

"use client";

import { useState, useEffect } from "react";
import styled from "styled-components";
import { format } from "date-fns";
import { FormField, Input, Textarea, Select, AppIcon } from "@/components/ui";
import { fadeIn, slideUp } from "@/components/motion";
import DatePicker from "@/components/ui/datepicker/DatePicker.js";
import SupplierPurchaseFormActions from "./SupplierPurchaseFormActions.js";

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
    content: '';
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
  font-size: ${(props) => props.theme.typography.variants.sectionTitle.fontSize};
  font-weight: ${(props) => props.theme.typography.variants.sectionTitle.fontWeight};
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

const FieldsContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${(props) => props.theme.spacing.lg};
`;

export default function SupplierPurchaseForm({
  mode = "create",
  initialValues = {},
  suppliers: initialSuppliers = [],
  onSubmit,
  isLoading = false,
  serverErrors = {},
}) {
  const [values, setValues] = useState({
    supplier: "",
    totalAmount: "",
    productCount: "",
    purchaseDate: new Date(),
    notes: "",
  });

  const [errors, setErrors] = useState({});
  const [globalError, setGlobalError] = useState(null);
  const suppliers = initialSuppliers || [];

  useEffect(() => {
    if (initialValues && Object.keys(initialValues).length > 0) {
      const purchaseDate = initialValues.purchaseDate
        ? new Date(initialValues.purchaseDate)
        : new Date();
      setValues({
        supplier: initialValues.supplier?._id || initialValues.supplier || "",
        totalAmount: initialValues.totalAmount || "",
        productCount: initialValues.productCount !== null && initialValues.productCount !== undefined
          ? initialValues.productCount.toString()
          : "",
        purchaseDate: purchaseDate,
        notes: initialValues.notes || "",
      });
    }
  }, [initialValues]);

  useEffect(() => {
    if (serverErrors && Object.keys(serverErrors).length > 0) {
      if (serverErrors.global) {
        setGlobalError(serverErrors.global);
        // Remove global from field errors
        const { global, ...fieldErrors } = serverErrors;
        setErrors(fieldErrors);
      } else {
        setErrors(serverErrors);
        setGlobalError(null);
      }
    } else {
      setErrors({});
      setGlobalError(null);
    }
  }, [serverErrors]);

  const handleFieldChange = (field) => (value) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    // Client-side validation
    const newErrors = {};

    if (!values.supplier) {
      newErrors.supplier = "Le fournisseur est requis";
    }

    if (!values.totalAmount || parseFloat(values.totalAmount) <= 0) {
      newErrors.totalAmount = "Le montant total doit être supérieur à 0";
    }

    if (values.productCount && (isNaN(values.productCount) || parseInt(values.productCount) < 0)) {
      newErrors.productCount = "Le nombre de produits doit être un entier positif ou zéro";
    }

    setErrors(newErrors);

    if (Object.keys(newErrors).length === 0) {
      const submitData = {
        supplier: values.supplier,
        totalAmount: parseFloat(values.totalAmount),
        productCount: values.productCount
          ? parseInt(values.productCount)
          : null,
        purchaseDate: values.purchaseDate,
        notes: values.notes || null,
      };

      onSubmit(submitData);
    }
  };

  return (
    <FormContainer onSubmit={handleSubmit}>
      <FormSection>
        <SectionTitle>
          {mode === "create" ? "Nouvel achat fournisseur" : "Modifier l'achat fournisseur"}
        </SectionTitle>

        {globalError && (
          <GlobalError>
            <AppIcon name="alert-circle" size="sm" color="error" />
            {globalError}
          </GlobalError>
        )}

        <FieldsContainer>
          <FormField
            label="Fournisseur"
            id="supplier"
            required
            error={errors.supplier}
          >
            <Select
              id="supplier"
              value={values.supplier}
              onChange={(e) => handleFieldChange("supplier")(e.target.value)}
              disabled={isLoading || suppliers.length === 0}
              hasError={!!errors.supplier}
              options={suppliers.map((supplier) => ({
                value: supplier.id || supplier._id?.toString() || supplier._id,
                label: supplier.name || "Sans nom"
              }))}
              placeholder={suppliers.length === 0 
                ? "Chargement des fournisseurs..." 
                : "Sélectionner un fournisseur"}
            />
          </FormField>

          <FormField
            label="Montant Total"
            id="totalAmount"
            required
            error={errors.totalAmount}
            helperText="Montant total de l'achat en MAD"
          >
            <Input
              id="totalAmount"
              type="number"
              step="0.01"
              min="0.01"
              value={values.totalAmount}
              onChange={(e) => handleFieldChange("totalAmount")(e.target.value)}
              placeholder="0.00"
              required
              disabled={isLoading}
              hasError={!!errors.totalAmount}
            />
          </FormField>

          <FormField
            label="Nombre de Produits"
            id="productCount"
            error={errors.productCount}
            helperText="Nombre de produits achetés (optionnel)"
          >
            <Input
              id="productCount"
              type="number"
              min="0"
              step="1"
              value={values.productCount}
              onChange={(e) => handleFieldChange("productCount")(e.target.value)}
              placeholder="Optionnel"
              disabled={isLoading}
              hasError={!!errors.productCount}
            />
          </FormField>

          <FormField
            label="Date d'Achat"
            id="purchaseDate"
            required
            error={errors.purchaseDate}
          >
            <DatePicker
              id="purchaseDate"
              value={values.purchaseDate ? format(values.purchaseDate, "yyyy-MM-dd") : format(new Date(), "yyyy-MM-dd")}
              onChange={(e) => {
                const dateString = e.target.value;
                const date = dateString ? new Date(dateString) : new Date();
                handleFieldChange("purchaseDate")(date);
              }}
              disabled={isLoading}
            />
          </FormField>

          <FormField
            label="Notes"
            id="notes"
            error={errors.notes}
            helperText="Notes optionnelles sur cet achat"
          >
            <Textarea
              id="notes"
              value={values.notes}
              onChange={(e) => handleFieldChange("notes")(e.target.value)}
              placeholder="Notes optionnelles..."
              rows={4}
              disabled={isLoading}
              hasError={!!errors.notes}
              maxLength={1000}
            />
          </FormField>
        </FieldsContainer>

        <SupplierPurchaseFormActions mode={mode} isLoading={isLoading} />
      </FormSection>
    </FormContainer>
  );
}

