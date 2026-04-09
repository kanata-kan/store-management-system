/**
 * ProductFormFields Component
 *
 * Renders all product form fields.
 * No business logic, only UI rendering.
 */

"use client";

import { useMemo } from "react";
import { FormField, Input, Select, Switch } from "@/components/ui";
import styled from "styled-components";

const FieldsContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${(props) => props.theme.spacing.lg};
`;

const SectionTitle = styled.h3`
  font-size: ${(props) => props.theme.typography.fontSize.md};
  font-weight: ${(props) => props.theme.typography.fontWeight.semibold};
  color: ${(props) => props.theme.colors.foreground};
  margin: ${(props) => props.theme.spacing.md} 0
    ${(props) => props.theme.spacing.sm};
  padding-bottom: ${(props) => props.theme.spacing.xs};
  border-bottom: 1px solid ${(props) => props.theme.colors.border};
`;

const HelperNote = styled.p`
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  color: ${(props) => props.theme.colors.foregroundSecondary};
  margin: 0 0 ${(props) => props.theme.spacing.md};
  font-style: italic;
`;

const FieldsRow = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: ${(props) => props.theme.spacing.lg};

  @media (max-width: ${(props) => props.theme.breakpoints.md}) {
    grid-template-columns: 1fr;
  }
`;

// 🔒 REFERENCE-FIRST: Highlighted section for key fields (Désignation, Color)
// These are NEW features that managers need to see clearly
const HighlightedSection = styled.div`
  background: linear-gradient(
    135deg,
    ${(props) => props.theme.colors.primaryLight}15,
    ${(props) => props.theme.colors.successLight}10
  );
  border: 2px solid ${(props) => props.theme.colors.primary}40;
  border-radius: ${(props) => props.theme.borderRadius.lg};
  padding: ${(props) => props.theme.spacing.lg};
  margin: ${(props) => props.theme.spacing.md} 0;
`;

const HighlightedTitle = styled.div`
  display: flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.sm};
  margin-bottom: ${(props) => props.theme.spacing.md};

  h4 {
    font-size: ${(props) => props.theme.typography.fontSize.md};
    font-weight: ${(props) => props.theme.typography.fontWeight.bold};
    color: ${(props) => props.theme.colors.primary};
    margin: 0;
  }
`;

const NewBadge = styled.span`
  background: ${(props) => props.theme.colors.success};
  color: white;
  font-size: ${(props) => props.theme.typography.fontSize.xs};
  font-weight: ${(props) => props.theme.typography.fontWeight.bold};
  padding: 2px 8px;
  border-radius: ${(props) => props.theme.borderRadius.full};
  text-transform: uppercase;
  letter-spacing: 0.5px;
`;

const HighlightedHelper = styled.p`
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  color: ${(props) => props.theme.colors.foregroundSecondary};
  margin: 0 0 ${(props) => props.theme.spacing.md};
  padding: ${(props) => props.theme.spacing.sm};
  background: ${(props) => props.theme.colors.surface};
  border-radius: ${(props) => props.theme.borderRadius.md};
  border-left: 3px solid ${(props) => props.theme.colors.primary};
`;

// 🔒 PRICING LIFECYCLE: PriceRange styled components removed
// Pricing is now managed separately via PricingService

/**
 * ProductFormFields Component
 * @param {Object} props
 * @param {Object} props.values - Form values
 * @param {Function} props.onChange - Change handler (field: string, value: any) => void
 * @param {Object} props.errors - Field errors { [field]: string }
 * @param {Array} props.brands - Brands array [{ id, name }]
 * @param {Array} props.categories - Categories array [{ id, name }]
 * @param {Array} props.subCategories - All subcategories array [{ id, name, category: { id } }]
 * @param {boolean} props.disabled - Whether fields are disabled
 *
 * NOTE: purchasePrice, supplierId, and stock fields have been REMOVED.
 * These are now managed via InventoryLog for FIFO architecture.
 * - purchasePrice → Set when adding inventory (per batch)
 * - supplierId → Set when adding inventory (per batch)
 * - stock → Managed via inventory-in operations
 */
export default function ProductFormFields({
  mode: _mode = "create", // Reserved for future use (edit mode may show pricing info)
  values,
  onChange,
  errors = {},
  brands = [],
  categories = [],
  subCategories = [],
  disabled = false,
}) {
  // Category cascade: filter subcategories based on selected category
  const filteredSubCategories = useMemo(() => {
    if (!values.categoryId) {
      return [];
    }
    return subCategories.filter((sub) => {
      const categoryId = sub.category?.id || sub.category?._id;
      const categoryIdStr = categoryId?.toString();
      const valuesCategoryIdStr = values.categoryId?.toString();
      return categoryIdStr === valuesCategoryIdStr;
    });
  }, [values.categoryId, subCategories]);

  const handleFieldChange = (field) => (value) => {
    onChange(field, value);
  };

  const handleSelectChange = (field) => (e) => {
    const value = e.target.value || null;
    onChange(field, value);
  };

  const handleCategoryChange = (e) => {
    const categoryId = e.target.value || null;
    onChange("categoryId", categoryId);
    // Reset subcategory when category changes
    onChange("subCategoryId", null);
  };

  // Convert arrays to select options
  const brandOptions = brands.map((b) => ({
    value: b.id || b._id,
    label: b.name,
  }));

  const categoryOptions = categories.map((c) => ({
    value: c.id || c._id,
    label: c.name,
  }));

  const subCategoryOptions = filteredSubCategories.map((sc) => ({
    value: sc.id || sc._id,
    label: sc.name,
  }));

  return (
    <FieldsContainer>
      {/* 🔒 PRODUCT IDENTITY - Reference is the unique identifier */}
      <SectionTitle>Identité du Produit</SectionTitle>
      <HelperNote>
        Le nom affiché sera généré automatiquement à partir de la marque et des
        spécifications.
      </HelperNote>

      {/* Reference (Manufacturer Reference) */}
      <FormField
        label="Référence (fabricant)"
        id="reference"
        required
        error={errors.reference}
        helperText="Référence fabricant unique (ex: SAM-TV32-4K, LG-REF-001)"
      >
        <Input
          id="reference"
          type="text"
          value={values.reference || ""}
          onChange={(e) =>
            handleFieldChange("reference")(e.target.value.toUpperCase())
          }
          placeholder="Ex: SAM-TV32-4K"
          required
          disabled={disabled}
          hasError={!!errors.reference}
          style={{ fontFamily: "monospace", textTransform: "uppercase" }}
        />
      </FormField>

      {/* Brand and Category Row */}
      <FieldsRow>
        {/* Brand */}
        <FormField label="Marque" id="brandId" required error={errors.brandId}>
          <Select
            id="brandId"
            value={values.brandId || ""}
            onChange={handleSelectChange("brandId")}
            options={brandOptions}
            placeholder="Sélectionner une marque"
            required
            disabled={disabled}
            hasError={!!errors.brandId}
          />
        </FormField>

        {/* Category (UI cascade only) */}
        <FormField
          label="Catégorie"
          id="categoryId"
          error={errors.categoryId}
          helperText="Sélectionner pour filtrer les sous-catégories"
        >
          <Select
            id="categoryId"
            value={values.categoryId || ""}
            onChange={handleCategoryChange}
            options={categoryOptions}
            placeholder="Sélectionner une catégorie (optionnel)"
            disabled={disabled}
            hasError={!!errors.categoryId}
          />
        </FormField>
      </FieldsRow>

      {/* SubCategory */}
      <FormField
        label="Sous-catégorie"
        id="subCategoryId"
        required
        error={errors.subCategoryId}
        helperText={
          values.categoryId
            ? `${filteredSubCategories.length} sous-catégorie(s) disponible(s)`
            : "Sélectionner d'abord une catégorie"
        }
      >
        <Select
          id="subCategoryId"
          value={values.subCategoryId || ""}
          onChange={handleSelectChange("subCategoryId")}
          options={subCategoryOptions}
          placeholder={
            values.categoryId
              ? "Sélectionner une sous-catégorie"
              : "Sélectionner d'abord une catégorie"
          }
          required
          disabled={disabled || !values.categoryId}
          hasError={!!errors.subCategoryId}
        />
      </FormField>

      {/* Low Stock Threshold */}
      <FormField
        label="Seuil de stock faible"
        id="lowStockThreshold"
        error={errors.lowStockThreshold}
        helperText="Nombre minimum avant alerte (optionnel, défaut: 3)"
      >
        <Input
          id="lowStockThreshold"
          type="number"
          value={
            values.lowStockThreshold !== undefined &&
            values.lowStockThreshold !== null
              ? values.lowStockThreshold
              : ""
          }
          onChange={(e) =>
            handleFieldChange("lowStockThreshold")(
              e.target.value ? parseInt(e.target.value, 10) : null
            )
          }
          placeholder="3"
          disabled={disabled}
          hasError={!!errors.lowStockThreshold}
          min="0"
          step="1"
        />
      </FormField>

      {/* 🔒 REFERENCE-FIRST: Key product identity fields - Highlighted for managers */}
      <HighlightedSection>
        <HighlightedTitle>
          <h4>🏷️ Identité Produit</h4>
          <NewBadge>Important</NewBadge>
        </HighlightedTitle>
        <HighlightedHelper>
          Ces champs définissent comment le produit apparaîtra sur les factures
          et dans le système. La <strong>Désignation</strong> est le nom
          commercial officiel du produit.
        </HighlightedHelper>

        {/* 🔒 DESIGNATION: Primary product description - REQUIRED */}
        <FormField
          label="Désignation *"
          id="specsDesignation"
          required
          error={errors["specs.designation"]}
          helperText="Nom commercial complet (obligatoire). Ex: Galaxy S24 Ultra 256GB, Smart TV 55 pouces 4K"
        >
          <Input
            id="specsDesignation"
            type="text"
            value={values.specs?.designation || ""}
            onChange={(e) =>
              onChange("specs", {
                ...values.specs,
                designation: e.target.value,
              })
            }
            placeholder="Ex: Galaxy S24 Ultra 256GB"
            disabled={disabled}
            hasError={!!errors["specs.designation"]}
            style={{
              fontSize: "1.05em",
              fontWeight: 500,
              borderWidth: "2px",
            }}
          />
        </FormField>

        {/* Color - Highlighted as optional but useful */}
        <FormField
          label="Couleur"
          id="specsColor"
          error={errors["specs.color"]}
          helperText="Optionnel. Si renseigné, sera ajouté à l'affichage. Ex: Noir, Blanc, Argent"
        >
          <Input
            id="specsColor"
            type="text"
            value={values.specs?.color || ""}
            onChange={(e) =>
              onChange("specs", { ...values.specs, color: e.target.value })
            }
            placeholder="Ex: Noir"
            disabled={disabled}
            hasError={!!errors["specs.color"]}
          />
        </FormField>
      </HighlightedSection>

      {/* Additional specs - Less prominent */}
      <SectionTitle>Spécifications supplémentaires</SectionTitle>
      <HelperNote>
        Ces champs sont optionnels et servent à enrichir les informations
        produit.
      </HelperNote>

      <FieldsRow>
        {/* Capacity */}
        <FormField
          label="Capacité"
          id="specsCapacity"
          error={errors["specs.capacity"]}
          helperText="Ex: 256GB, 1TB, 500L"
        >
          <Input
            id="specsCapacity"
            type="text"
            value={values.specs?.capacity || ""}
            onChange={(e) =>
              onChange("specs", { ...values.specs, capacity: e.target.value })
            }
            placeholder="Ex: 256GB"
            disabled={disabled}
            hasError={!!errors["specs.capacity"]}
          />
        </FormField>

        {/* Size */}
        <FormField
          label="Taille"
          id="specsSize"
          error={errors["specs.size"]}
          helperText="Ex: 55 pouces, XL, 42mm"
        >
          <Input
            id="specsSize"
            type="text"
            value={values.specs?.size || ""}
            onChange={(e) =>
              onChange("specs", { ...values.specs, size: e.target.value })
            }
            placeholder="Ex: 55 pouces"
            disabled={disabled}
            hasError={!!errors["specs.size"]}
          />
        </FormField>
      </FieldsRow>

      {/* 🔒 PRICING LIFECYCLE: Price Range removed from product creation
       * Pricing is now managed separately via PricingService
       * After product creation, use: PUT /api/products/[id]/pricing
       */}

      {/* Warranty Section */}
      <FormField
        label="Garantie"
        id="warrantyEnabled"
        helperText="Activer la garantie pour ce produit"
      >
        <Switch
          id="warrantyEnabled"
          checked={values.warranty?.enabled || false}
          onChange={(checked) => {
            onChange("warranty", {
              enabled: checked,
              durationMonths: checked
                ? values.warranty?.durationMonths || 1
                : null,
            });
          }}
          disabled={disabled}
        />
      </FormField>

      {values.warranty?.enabled && (
        <FormField
          label="Durée de garantie (mois)"
          id="warrantyDurationMonths"
          required
          error={
            errors["warranty.durationMonths"] || errors.warranty?.durationMonths
          }
          helperText="Nombre de mois de garantie (minimum 1 mois)"
        >
          <Input
            id="warrantyDurationMonths"
            type="number"
            value={
              values.warranty?.durationMonths !== undefined &&
              values.warranty?.durationMonths !== null
                ? values.warranty.durationMonths
                : ""
            }
            onChange={(e) => {
              const duration = e.target.value
                ? parseInt(e.target.value, 10)
                : null;
              onChange("warranty", {
                enabled: true,
                durationMonths: duration,
              });
            }}
            placeholder="Ex: 12"
            required
            disabled={disabled}
            hasError={
              !!(
                errors["warranty.durationMonths"] ||
                errors.warranty?.durationMonths
              )
            }
            min="1"
            step="1"
          />
        </FormField>
      )}
    </FieldsContainer>
  );
}
