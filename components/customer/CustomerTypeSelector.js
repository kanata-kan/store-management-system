/**
 * CustomerTypeSelector Component
 * 
 * Phase 3: Radio button selector for customer type (PERSON/COMPANY)
 * Only shown when TVA is enabled and documentType is INVOICE
 */

"use client";

import styled from "styled-components";
import { FormField } from "@/components/ui";

const RadioGroup = styled.div`
  display: flex;
  gap: ${(props) => props.theme.spacing.lg};
  flex-wrap: wrap;
`;

const RadioOption = styled.label`
  display: flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.sm};
  cursor: pointer;
  padding: ${(props) => props.theme.spacing.sm} ${(props) => props.theme.spacing.md};
  border: 2px solid ${(props) => 
    props.selected 
      ? props.theme.colors.primary 
      : props.theme.colors.border};
  border-radius: ${(props) => props.theme.borderRadius.md};
  background: ${(props) => 
    props.selected 
      ? `${props.theme.colors.primary}08` 
      : props.theme.colors.surface};
  transition: all 0.2s ease;
  flex: 1;
  min-width: 150px;
  
  &:hover {
    border-color: ${(props) => props.theme.colors.primary};
    background: ${(props) => `${props.theme.colors.primary}05`};
  }
`;

const RadioInput = styled.input`
  margin: 0;
  cursor: pointer;
  width: 18px;
  height: 18px;
  accent-color: ${(props) => props.theme.colors.primary};
`;

const RadioLabel = styled.span`
  font-size: ${(props) => props.theme.typography.fontSize.base};
  font-weight: ${(props) => props.theme.typography.fontWeight.medium};
  color: ${(props) => props.theme.colors.foreground};
  user-select: none;
`;

/**
 * CustomerTypeSelector
 * @param {Object} props
 * @param {string} props.value - Current value: "PERSON" | "COMPANY"
 * @param {Function} props.onChange - Change handler: (value: "PERSON" | "COMPANY") => void
 * @param {boolean} props.disabled - Whether selector is disabled
 */
export default function CustomerTypeSelector({ value, onChange, disabled = false }) {
  return (
    <FormField label="Type de client" required>
      <RadioGroup>
        <RadioOption 
          selected={value === "PERSON"}
          onClick={() => !disabled && onChange && onChange("PERSON")}
        >
          <RadioInput
            type="radio"
            name="customerType"
            value="PERSON"
            checked={value === "PERSON"}
            onChange={() => !disabled && onChange && onChange("PERSON")}
            disabled={disabled}
          />
          <RadioLabel>Particulier</RadioLabel>
        </RadioOption>
        
        <RadioOption 
          selected={value === "COMPANY"}
          onClick={() => !disabled && onChange && onChange("COMPANY")}
        >
          <RadioInput
            type="radio"
            name="customerType"
            value="COMPANY"
            checked={value === "COMPANY"}
            onChange={() => !disabled && onChange && onChange("COMPANY")}
            disabled={disabled}
          />
          <RadioLabel>Société</RadioLabel>
        </RadioOption>
      </RadioGroup>
    </FormField>
  );
}

