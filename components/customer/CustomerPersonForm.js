/**
 * CustomerPersonForm Component
 * 
 * Phase 3: Form fields for PERSON customer type
 */

"use client";

import styled from "styled-components";
import { FormField, Input } from "@/components/ui";

const FormSection = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${(props) => props.theme.spacing.md};
`;

/**
 * CustomerPersonForm
 * @param {Object} props
 * @param {Object} props.customer - Customer data object
 * @param {string} props.customer.name - Customer name
 * @param {string} props.customer.phone - Customer phone (optional)
 * @param {string} props.customer.email - Customer email (optional)
 * @param {Function} props.onChange - Change handler: (field: string, value: string) => void
 * @param {Object} props.errors - Validation errors object
 * @param {boolean} props.required - Whether fields are required (for VAT invoices)
 * @param {boolean} props.disabled - Whether form is disabled
 */
export default function CustomerPersonForm({ 
  customer = {}, 
  onChange, 
  errors = {},
  required = false,
  disabled = false 
}) {
  const handleChange = (field, value) => {
    if (onChange) {
      onChange(field, value);
    }
  };

  return (
    <FormSection>
      <FormField 
        label="Nom" 
        id="customerName"
        required={required}
        error={errors.name}
      >
        <Input
          id="customerName"
          type="text"
          value={customer.name || ""}
          onChange={(e) => handleChange("name", e.target.value)}
          placeholder="Nom du client"
          disabled={disabled}
          hasError={!!errors.name}
          maxLength={100}
        />
      </FormField>

      <FormField 
        label="Téléphone" 
        id="customerPhone"
        required={required}
        error={errors.phone}
        helperText={required && !errors.phone ? "Requis pour la garantie ou la facture avec TVA" : undefined}
      >
        <Input
          id="customerPhone"
          type="tel"
          value={customer.phone || ""}
          onChange={(e) => handleChange("phone", e.target.value)}
          placeholder={required ? "Numéro de téléphone" : "Téléphone (optionnel)"}
          disabled={disabled}
          hasError={!!errors.phone}
          maxLength={20}
        />
      </FormField>

      <FormField 
        label="Email" 
        id="customerEmail"
        error={errors.email}
      >
        <Input
          id="customerEmail"
          type="email"
          value={customer.email || ""}
          onChange={(e) => handleChange("email", e.target.value)}
          placeholder="Email (optionnel)"
          disabled={disabled}
          hasError={!!errors.email}
          maxLength={100}
        />
      </FormField>
    </FormSection>
  );
}

