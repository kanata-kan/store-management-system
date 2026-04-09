/**
 * CustomerCompanyForm Component
 *
 * Phase 3: Form fields for COMPANY customer type
 */

"use client";

import styled from "styled-components";
import { FormField, Input } from "@/components/ui";

const FormSection = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${(props) => props.theme.spacing.md};
  width: 100%;

  /* Compact spacing on large screens */
  @media (min-width: ${(props) => props.theme.breakpoints.lg}) {
    gap: ${(props) => props.theme.spacing.lg};
  }
`;

// Company info fields container for better organization
const CompanyInfoFields = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${(props) => props.theme.spacing.md};
  width: 100%;

  /* Large screens: side-by-side layout for main company fields */
  @media (min-width: ${(props) => props.theme.breakpoints.lg}) {
    display: grid;
    grid-template-columns: 1.5fr 1fr;
    gap: ${(props) => props.theme.spacing.lg};
    align-items: start;
  }
`;

// Address container: visual grouping for legal address fields
// Optimized spacing for better space utilization on large screens
const AddressContainer = styled.div`
  background: linear-gradient(
    135deg,
    ${(props) => props.theme.colors.elevation2 || "#f9fafb"} 0%,
    ${(props) => props.theme.colors.surface} 100%
  );
  border: 1.5px solid ${(props) => props.theme.colors.border};
  border-left: 4px solid ${(props) => props.theme.colors.primary};
  border-radius: ${(props) => props.theme.borderRadius.md};
  padding: ${(props) => props.theme.spacing.lg};
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: ${(props) => props.theme.spacing.md};
  box-shadow: ${(props) => props.theme.shadows.xs};

  /* Prevent overflow and ensure proper spacing for errors */
  min-height: 0;
  overflow: visible;
  width: 100%;

  /* Compact spacing on medium screens */
  @media (min-width: ${(props) => props.theme.breakpoints.md}) {
    padding: ${(props) => props.theme.spacing.lg};
    gap: ${(props) => props.theme.spacing.lg};
  }

  /* Optimized padding on large screens - more compact */
  @media (min-width: ${(props) => props.theme.breakpoints.lg}) {
    padding: ${(props) => props.theme.spacing.xl}
      ${(props) => props.theme.spacing.lg};
    gap: ${(props) => props.theme.spacing.lg};
  }
`;

const Fieldset = styled.fieldset`
  background: linear-gradient(
    135deg,
    ${(props) => props.theme.colors.elevation2 || "#f9fafb"} 0%,
    ${(props) => props.theme.colors.surface} 100%
  );
  border: 1.5px solid ${(props) => props.theme.colors.border};
  border-radius: ${(props) => props.theme.borderRadius.md};
  padding: ${(props) => props.theme.spacing.lg};
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: ${(props) => props.theme.spacing.md};
  box-shadow: ${(props) => props.theme.shadows.xs};

  /* Compact spacing on medium screens */
  @media (min-width: ${(props) => props.theme.breakpoints.md}) {
    padding: ${(props) => props.theme.spacing.lg};
    gap: ${(props) => props.theme.spacing.lg};
  }

  /* Optimized padding on large screens - more compact */
  @media (min-width: ${(props) => props.theme.breakpoints.lg}) {
    padding: ${(props) => props.theme.spacing.xl}
      ${(props) => props.theme.spacing.lg};
    gap: ${(props) => props.theme.spacing.lg};
  }
`;

// Legend for AddressContainer (not using fieldset, so styled as h4)
// Clear visual hierarchy with compact spacing
const AddressLegend = styled.h4`
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  font-weight: ${(props) => props.theme.typography.fontWeight.bold};
  color: ${(props) => props.theme.colors.primary};
  margin: 0 0 ${(props) => props.theme.spacing.sm} 0;
  padding-bottom: ${(props) => props.theme.spacing.xs};
  border-bottom: 2px solid ${(props) => props.theme.colors.primary}40;
  text-transform: uppercase;
  letter-spacing: 0.03em;

  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    font-size: ${(props) => props.theme.typography.fontSize.xs};
  }
`;

const Legend = styled.legend`
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  font-weight: ${(props) => props.theme.typography.fontWeight.bold};
  color: ${(props) => props.theme.colors.foreground};
  padding: 0 ${(props) => props.theme.spacing.xs};
  text-transform: uppercase;
  letter-spacing: 0.02em;

  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    font-size: ${(props) => props.theme.typography.fontSize.xs};
  }
`;

// Address fields grid: Ville, Code postal, Pays
// Compact grid layout for better space utilization
const AddressFields = styled.div`
  display: grid;
  grid-template-columns: 1fr;
  gap: ${(props) => props.theme.spacing.md};

  /* Medium screens: 2-column layout with compact spacing */
  @media (min-width: ${(props) => props.theme.breakpoints.md}) {
    grid-template-columns: 1fr 1fr;
    gap: ${(props) => props.theme.spacing.md};
    align-items: start;
    width: 100%;
    min-width: 0;

    /* Place Pays field below in a full-width row */
    > div:nth-child(3) {
      grid-column: 1 / -1;
    }
  }

  /* Large screens: compact 2-column layout */
  @media (min-width: ${(props) => props.theme.breakpoints.lg}) {
    grid-template-columns: 1fr 1fr;
    gap: ${(props) => props.theme.spacing.lg};

    /* Pays field below */
    > div:nth-child(3) {
      grid-column: 1 / -1;
      max-width: 50%;
    }
  }

  /* Extra large screens: maintain compact spacing */
  @media (min-width: ${(props) => props.theme.breakpoints.xl || "1400px"}) {
    gap: ${(props) => props.theme.spacing.lg};

    > div:nth-child(3) {
      max-width: 50%;
    }
  }

  /* Single column on smaller screens */
  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    grid-template-columns: 1fr;
    gap: ${(props) => props.theme.spacing.md};
  }

  /* Ensure consistent FormField structure */
  > div {
    display: flex;
    flex-direction: column;
    min-width: 0;
    width: 100%;
    min-height: fit-content;

    /* Labels: consistent styling */
    > label {
      min-height: 22px;
      display: block;
      line-height: 1.4;
      margin-bottom: ${(props) => props.theme.spacing.sm};
      flex-shrink: 0;
    }

    /* InputWrapper: consistent height */
    > div:first-of-type {
      position: relative;
      flex-shrink: 0;
      min-height: 44px;
    }

    /* Inputs: full width, consistent height */
    input {
      width: 100%;
      min-width: 0;
      min-height: 44px;
    }

    /* Errors: consistent spacing */
    > div:last-of-type {
      margin-top: ${(props) => props.theme.spacing.xs};
      flex-shrink: 0;
      min-height: 20px;
      display: flex;
      align-items: flex-start;
      overflow-wrap: break-word;
      word-wrap: break-word;
    }
  }
`;

const ContactFields = styled.div`
  display: grid;
  grid-template-columns: 1fr;
  gap: ${(props) => props.theme.spacing.md};

  /* Medium screens: 2-column layout with compact spacing */
  @media (min-width: ${(props) => props.theme.breakpoints.md}) {
    grid-template-columns: 1fr 1fr;
    gap: ${(props) => props.theme.spacing.md};

    /* Email field spans full width */
    > div:nth-child(3) {
      grid-column: 1 / -1;
      max-width: 50%;
    }
  }

  /* Large screens: compact 2-column layout */
  @media (min-width: ${(props) => props.theme.breakpoints.lg}) {
    grid-template-columns: 1fr 1fr;
    gap: ${(props) => props.theme.spacing.lg};

    /* Email below in its own row */
    > div:nth-child(3) {
      grid-column: 1 / -1;
      max-width: 50%;
    }
  }

  /* Extra large screens: maintain compact spacing */
  @media (min-width: ${(props) => props.theme.breakpoints.xl || "1400px"}) {
    gap: ${(props) => props.theme.spacing.lg};
  }

  /* Single column on smaller screens */
  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    gap: ${(props) => props.theme.spacing.md};
  }
`;

/**
 * CustomerCompanyForm
 * @param {Object} props
 * @param {Object} props.customer - Customer data object
 * @param {Function} props.onChange - Change handler: (field: string, value: any) => void
 * @param {Object} props.errors - Validation errors object
 * @param {boolean} props.disabled - Whether form is disabled
 */
export default function CustomerCompanyForm({
  customer = {},
  onChange,
  errors = {},
  disabled = false,
}) {
  const handleChange = (field, value) => {
    if (onChange) {
      onChange(field, value);
    }
  };

  const handleAddressChange = (field, value) => {
    const currentAddress = customer.companyAddress || {};
    handleChange("companyAddress", {
      ...currentAddress,
      [field]: value,
    });
  };

  const handleContactPersonChange = (field, value) => {
    const currentContact = customer.contactPerson || {};
    handleChange("contactPerson", {
      ...currentContact,
      [field]: value,
    });
  };

  return (
    <FormSection>
      {/* Company Information - Better organized on large screens */}
      <CompanyInfoFields>
        <FormField
          label="Raison sociale"
          id="companyName"
          required
          error={errors.companyName}
        >
          <Input
            id="companyName"
            type="text"
            value={customer.companyName || ""}
            onChange={(e) => handleChange("companyName", e.target.value)}
            placeholder="Nom de l'entreprise"
            disabled={disabled}
            hasError={!!errors.companyName}
            maxLength={200}
          />
        </FormField>

        <FormField
          label="Identifiant fiscal / ICE"
          id="legalIdentifier"
          required
          error={errors.legalIdentifier}
          helperText="ICE, VAT ID, RC, etc."
        >
          <Input
            id="legalIdentifier"
            type="text"
            value={customer.legalIdentifier || ""}
            onChange={(e) => handleChange("legalIdentifier", e.target.value)}
            placeholder="Identifiant fiscal"
            disabled={disabled}
            hasError={!!errors.legalIdentifier}
            maxLength={50}
          />
        </FormField>
      </CompanyInfoFields>

      {/* Company Address - Visual container for legal requirements */}
      <AddressContainer>
        <AddressLegend>Adresse de l'entreprise</AddressLegend>
        <FormField
          label="Rue"
          id="companyAddressStreet"
          required
          error={errors.companyAddress?.street}
        >
          <Input
            id="companyAddressStreet"
            type="text"
            value={customer.companyAddress?.street || ""}
            onChange={(e) => handleAddressChange("street", e.target.value)}
            placeholder="Rue et numéro"
            disabled={disabled}
            hasError={!!errors.companyAddress?.street}
            maxLength={200}
          />
        </FormField>

        <AddressFields>
          <FormField
            label="Ville"
            id="companyAddressCity"
            required
            error={errors.companyAddress?.city}
          >
            <Input
              id="companyAddressCity"
              type="text"
              value={customer.companyAddress?.city || ""}
              onChange={(e) => handleAddressChange("city", e.target.value)}
              placeholder="Ville"
              disabled={disabled}
              hasError={!!errors.companyAddress?.city}
              maxLength={100}
            />
          </FormField>

          <FormField
            label="Code postal"
            id="companyAddressPostalCode"
            error={errors.companyAddress?.postalCode}
          >
            <Input
              id="companyAddressPostalCode"
              type="text"
              value={customer.companyAddress?.postalCode || ""}
              onChange={(e) =>
                handleAddressChange("postalCode", e.target.value)
              }
              placeholder="Code postal"
              disabled={disabled}
              hasError={!!errors.companyAddress?.postalCode}
              maxLength={20}
            />
          </FormField>

          <FormField
            label="Pays"
            id="companyAddressCountry"
            required
            error={errors.companyAddress?.country}
          >
            <Input
              id="companyAddressCountry"
              type="text"
              value={customer.companyAddress?.country || ""}
              onChange={(e) => handleAddressChange("country", e.target.value)}
              placeholder="Pays"
              disabled={disabled}
              hasError={!!errors.companyAddress?.country}
              maxLength={100}
            />
          </FormField>
        </AddressFields>
      </AddressContainer>

      {/* Contact Person (Optional) */}
      <Fieldset>
        <Legend>Personne de contact (optionnel)</Legend>
        <ContactFields>
          <FormField
            label="Nom"
            id="contactPersonName"
            error={errors.contactPerson?.name}
          >
            <Input
              id="contactPersonName"
              type="text"
              value={customer.contactPerson?.name || ""}
              onChange={(e) =>
                handleContactPersonChange("name", e.target.value)
              }
              placeholder="Nom du contact"
              disabled={disabled}
              hasError={!!errors.contactPerson?.name}
              maxLength={100}
            />
          </FormField>

          <FormField
            label="Téléphone"
            id="contactPersonPhone"
            error={errors.contactPerson?.phone}
          >
            <Input
              id="contactPersonPhone"
              type="tel"
              value={customer.contactPerson?.phone || ""}
              onChange={(e) =>
                handleContactPersonChange("phone", e.target.value)
              }
              placeholder="Téléphone"
              disabled={disabled}
              hasError={!!errors.contactPerson?.phone}
              maxLength={20}
            />
          </FormField>

          <FormField
            label="Email"
            id="contactPersonEmail"
            error={errors.contactPerson?.email}
          >
            <Input
              id="contactPersonEmail"
              type="email"
              value={customer.contactPerson?.email || ""}
              onChange={(e) =>
                handleContactPersonChange("email", e.target.value)
              }
              placeholder="Email"
              disabled={disabled}
              hasError={!!errors.contactPerson?.email}
              maxLength={100}
            />
          </FormField>
        </ContactFields>
      </Fieldset>
    </FormSection>
  );
}
