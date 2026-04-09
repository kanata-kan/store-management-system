/**
 * PhoneNumbersField Component
 *
 * Reusable component for managing multiple phone number inputs.
 * Allows adding and removing phone numbers dynamically.
 */

"use client";

import { useState, useEffect } from "react";
import styled from "styled-components";
import { Input, Button, AppIcon } from "@/components/ui";

const PhoneNumbersContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${(props) => props.theme.spacing.sm};
`;

const PhoneInputRow = styled.div`
  display: flex;
  gap: ${(props) => props.theme.spacing.sm};
  align-items: flex-start;
`;

const AddButton = styled(Button)`
  align-self: flex-start;
  margin-top: ${(props) => props.theme.spacing.xs};
`;

/**
 * PhoneNumbersField Component
 * @param {Object} props
 * @param {Array<string>} props.value - Array of phone numbers
 * @param {Function} props.onChange - Change handler (receives array of phone numbers)
 * @param {string} [props.error] - Error message
 * @param {boolean} [props.disabled] - Whether field is disabled
 */
export default function PhoneNumbersField({
  value = [],
  onChange,
  error,
  disabled = false,
}) {
  // Internal state: always keep at least one empty input if value is empty
  const [phones, setPhones] = useState(() => {
    return value && value.length > 0 ? value : [""];
  });

  // Sync with external value prop
  useEffect(() => {
    if (value && value.length > 0) {
      setPhones(value);
    } else if (value && value.length === 0) {
      setPhones([""]);
    }
  }, [value]);

  const handlePhoneChange = (index, newValue) => {
    const newPhones = [...phones];
    newPhones[index] = newValue;
    setPhones(newPhones);
    
    // Filter out empty phones and notify parent
    const filteredPhones = newPhones.filter(p => p && p.trim() !== "");
    onChange(filteredPhones);
  };

  const handleAddPhone = () => {
    const newPhones = [...phones, ""];
    setPhones(newPhones);
    // Don't call onChange here - wait for user to type in the new field
    // onChange will be called when user types in handlePhoneChange
  };

  const handleRemovePhone = (index) => {
    if (phones.length <= 1) {
      // Keep at least one input (empty)
      setPhones([""]);
      onChange([]);
      return;
    }
    
    const newPhones = phones.filter((_, i) => i !== index);
    setPhones(newPhones);
    
    // Filter out empty phones and notify parent
    const filteredPhones = newPhones.filter(p => p && p.trim() !== "");
    onChange(filteredPhones);
  };

  return (
    <PhoneNumbersContainer>
      {phones.map((phone, index) => (
        <PhoneInputRow key={index}>
          <Input
            type="text"
            value={phone}
            onChange={(e) => handlePhoneChange(index, e.target.value)}
            placeholder="Ex: +212 6 12 34 56 78"
            disabled={disabled}
            hasError={!!error}
            maxLength={20}
            style={{ flex: 1 }}
          />
          {phones.length > 1 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => handleRemovePhone(index)}
              disabled={disabled}
              title="Supprimer ce numéro"
            >
              <AppIcon name="delete" size="sm" />
            </Button>
          )}
        </PhoneInputRow>
      ))}
      <AddButton
        type="button"
        variant="secondary"
        size="sm"
        onClick={handleAddPhone}
        disabled={disabled}
      >
        <AppIcon name="add" size="sm" />
        Ajouter un numéro
      </AddButton>
      {error && (
        <div style={{ 
          fontSize: "0.875rem", 
          color: "var(--error, #ef4444)",
          marginTop: "4px"
        }}>
          {error}
        </div>
      )}
    </PhoneNumbersContainer>
  );
}

