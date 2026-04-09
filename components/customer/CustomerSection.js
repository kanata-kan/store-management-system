/**
 * CustomerSection Component
 * 
 * Phase 3: Main customer section that shows/hides based on TVA and documentType
 * Dynamically displays PERSON or COMPANY form based on customer type
 */

"use client";

import { useState, useEffect } from "react";
import styled from "styled-components";
import CustomerTypeSelector from "./CustomerTypeSelector";
import CustomerPersonForm from "./CustomerPersonForm";
import CustomerCompanyForm from "./CustomerCompanyForm";

// Customer section: POS-friendly, no overlapping, clear spacing
const Section = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${(props) => props.theme.spacing.lg};
  padding: ${(props) => props.theme.spacing.lg};
  background: ${(props) => props.theme.colors.surface};
  border: 1px solid ${(props) => props.theme.colors.border};
  border-radius: ${(props) => props.theme.borderRadius.lg};
  
  /* Prevent overflow and ensure proper containment */
  min-width: 0; /* Allow flex shrinking */
  width: 100%;
  overflow: visible; /* Let errors show, but prevent horizontal scroll */
  
  /* Ensure proper spacing from adjacent elements */
  margin: 0;
  
  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    padding: ${(props) => props.theme.spacing.md};
    gap: ${(props) => props.theme.spacing.md};
  }
`;

const SectionTitle = styled.h3`
  font-size: ${(props) => props.theme.typography.fontSize.lg};
  font-weight: ${(props) => props.theme.typography.fontWeight.semibold};
  color: ${(props) => props.theme.colors.foreground};
  margin: 0;
`;

const SectionDescription = styled.p`
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  color: ${(props) => props.theme.colors.foregroundSecondary};
  margin: 0;
`;

/**
 * Validate customer data for VAT invoices or warranty (client-side)
 * @param {Object} customer - Customer data
 * @param {string} customerType - Customer type: "PERSON" | "COMPANY"
 * @param {boolean} required - Whether validation is required
 * @param {boolean} isWarrantyOnly - Whether validation is only for warranty (Name + Phone only)
 * @returns {Object} Errors object
 */
function validateCustomer(customer, customerType, required, isWarrantyOnly = false) {
  const errors = {};

  if (!required) {
    return errors; // No validation if not required
  }

  // Warranty-only validation: Only Name and Phone are required (always PERSON type)
  if (isWarrantyOnly) {
    if (!customer.name || customer.name.trim().length === 0) {
      errors.name = "Le nom est requis pour la garantie";
    }
    if (!customer.phone || customer.phone.trim().length === 0) {
      errors.phone = "Le téléphone est requis pour la garantie";
    }
    return errors;
  }

  // Full VAT invoice validation
  if (customerType === "COMPANY") {
    if (!customer.companyName || customer.companyName.trim().length === 0) {
      errors.companyName = "La raison sociale est requise";
    }
    if (!customer.legalIdentifier || customer.legalIdentifier.trim().length === 0) {
      errors.legalIdentifier = "L'identifiant fiscal est requis";
    }
    if (!customer.companyAddress) {
      errors.companyAddress = {};
    } else {
      if (!customer.companyAddress.street || customer.companyAddress.street.trim().length === 0) {
        errors.companyAddress = { ...errors.companyAddress, street: "La rue est requise" };
      }
      if (!customer.companyAddress.city || customer.companyAddress.city.trim().length === 0) {
        errors.companyAddress = { ...errors.companyAddress, city: "La ville est requise" };
      }
      if (!customer.companyAddress.country || customer.companyAddress.country.trim().length === 0) {
        errors.companyAddress = { ...errors.companyAddress, country: "Le pays est requis" };
      }
    }
  } else if (customerType === "PERSON") {
    if (!customer.name || customer.name.trim().length === 0) {
      errors.name = "Le nom est requis";
    }
  }

  return errors;
}

/**
 * CustomerSection
 * @param {Object} props
 * @param {Object} props.customer - Customer data object
 * @param {Function} props.onChange - Change handler: (customer: Object) => void
 * @param {boolean} props.withTva - Whether TVA is enabled
 * @param {string} props.documentType - Document type: "RECEIPT" | "INVOICE"
 * @param {boolean} props.hasWarranty - Whether product(s) have warranty (requires Name + Phone)
 * @param {boolean} props.disabled - Whether form is disabled
 * @param {Function} props.onValidationChange - Validation change handler: (isValid: boolean) => void
 */
export default function CustomerSection({
  customer = {},
  onChange,
  withTva = false,
  documentType = "RECEIPT",
  hasWarranty = false,
  disabled = false,
  onValidationChange,
}) {
  // Determine if customer section should be shown
  // Show if: TVA enabled for invoice OR product has warranty
  const shouldShow = (withTva && documentType === "INVOICE") || hasWarranty;
  
  // Determine if customer data is required (always true if shouldShow)
  const isRequired = shouldShow;
  
  // Determine if this is warranty-only (not TVA)
  const isWarrantyOnly = hasWarranty && !(withTva && documentType === "INVOICE");
  
  // Customer type state (default to PERSON)
  const [customerType, setCustomerType] = useState(customer?.type || "PERSON");
  
  // Local customer state
  const [localCustomer, setLocalCustomer] = useState({
    type: customer?.type || "PERSON",
    ...customer,
  });

  // Validation errors
  const [errors, setErrors] = useState({});

  // Update customer type when prop changes
  useEffect(() => {
    if (customer?.type && customer.type !== customerType) {
      setCustomerType(customer.type);
      setLocalCustomer(prev => ({ ...prev, ...customer, type: customer.type }));
    } else if (!customer?.type && customerType !== "PERSON") {
      // Reset to PERSON if customer.type is removed
      setCustomerType("PERSON");
      setLocalCustomer(prev => ({ ...prev, type: "PERSON" }));
    } else if (customer) {
      // Update local customer when customer prop changes
      setLocalCustomer(prev => ({ ...prev, ...customer }));
    }
  }, [customer, customerType]);

  // Validate and notify parent
  useEffect(() => {
    if (isRequired) {
      const validationErrors = validateCustomer(localCustomer, customerType, isRequired, isWarrantyOnly);
      setErrors(validationErrors);
      const isValid = Object.keys(validationErrors).length === 0;
      if (onValidationChange) {
        onValidationChange(isValid);
      }
    } else {
      setErrors({});
      if (onValidationChange) {
        onValidationChange(true); // Always valid if not required
      }
    }
  }, [localCustomer, customerType, isRequired, isWarrantyOnly, onValidationChange]);

  // Handle customer type change
  const handleTypeChange = (newType) => {
    setCustomerType(newType);
    const updatedCustomer = {
      ...localCustomer,
      type: newType,
      // Clear company-specific fields when switching to PERSON
      ...(newType === "PERSON" ? {
        companyName: undefined,
        legalIdentifier: undefined,
        companyAddress: undefined,
        contactPerson: undefined,
      } : {}),
      // Clear person-specific fields when switching to COMPANY
      ...(newType === "COMPANY" ? {
        name: undefined,
        phone: undefined,
        email: undefined,
      } : {}),
    };
    setLocalCustomer(updatedCustomer);
    if (onChange) {
      onChange(updatedCustomer);
    }
  };

  // Handle field change
  const handleFieldChange = (field, value) => {
    const updatedCustomer = {
      ...localCustomer,
      [field]: value,
    };
    setLocalCustomer(updatedCustomer);
    if (onChange) {
      onChange(updatedCustomer);
    }
  };

  // Always render if TVA is enabled and documentType is INVOICE OR if warranty is required
  // Don't render if TVA disabled, no warranty, and no customer data exists
  if (!shouldShow && !customer?.name && !customer?.companyName && !customer?.phone && !customer?.email) {
    return null;
  }

  // For warranty-only: force PERSON type (warranty doesn't support COMPANY)
  useEffect(() => {
    if (isWarrantyOnly && customerType !== "PERSON") {
      setCustomerType("PERSON");
      const updatedCustomer = {
        ...localCustomer,
        type: "PERSON",
        // Clear company-specific fields
        companyName: undefined,
        legalIdentifier: undefined,
        companyAddress: undefined,
        contactPerson: undefined,
      };
      setLocalCustomer(updatedCustomer);
      if (onChange) {
        onChange(updatedCustomer);
      }
    }
  }, [isWarrantyOnly, customerType, localCustomer, onChange]);

  return (
    <Section>
      <div>
        <SectionTitle>Informations client</SectionTitle>
        {shouldShow && (
          <SectionDescription>
            {isWarrantyOnly
              ? "Les informations client sont requises pour la garantie"
              : withTva && documentType === "INVOICE"
              ? "Les informations client sont requises pour les factures avec TVA"
              : "Les informations client sont requises"}
          </SectionDescription>
        )}
      </div>

      {/* Customer Type Selector (only for VAT invoices, not for warranty-only) */}
      {shouldShow && !isWarrantyOnly && (
        <CustomerTypeSelector
          value={customerType}
          onChange={handleTypeChange}
          disabled={disabled}
        />
      )}

      {/* Person Form - Always shown for warranty-only, or when type is PERSON for TVA */}
      {(isWarrantyOnly || (!shouldShow && (localCustomer?.name || localCustomer?.phone || localCustomer?.email)) || customerType === "PERSON") && (
        <CustomerPersonForm
          customer={localCustomer}
          onChange={handleFieldChange}
          errors={errors}
          required={isRequired && (isWarrantyOnly || customerType === "PERSON")}
          disabled={disabled}
        />
      )}

      {/* Company Form - Only for VAT invoices with COMPANY type */}
      {shouldShow && !isWarrantyOnly && customerType === "COMPANY" && (
        <CustomerCompanyForm
          customer={localCustomer}
          onChange={handleFieldChange}
          errors={errors}
          disabled={disabled}
        />
      )}
    </Section>
  );
}

