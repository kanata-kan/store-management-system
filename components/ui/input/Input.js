/**
 * Input Component
 *
 * Reusable text input with proper styling and accessibility.
 * Uses theme tokens exclusively.
 */

"use client";

import styled from "styled-components";
import { smoothTransition } from "@/components/motion";

const StyledInput = styled.input`
  width: 100%;
  padding: ${(props) => props.theme.spacing.lg} ${(props) => props.theme.spacing.md};
  border: 2px solid
    ${(props) => (props.$hasError ? props.theme.colors.error : props.theme.colors.border)};
  border-radius: ${(props) => props.theme.borderRadius.lg};
  background: linear-gradient(
    to bottom,
    ${(props) => props.theme.colors.surface} 0%,
    ${(props) => props.theme.colors.elevation2} 100%
  );
  color: ${(props) => props.theme.colors.foreground};
  font-size: ${(props) => props.theme.typography.fontSize.base};
  font-family: ${(props) => props.theme.typography.fontFamily.sans};
  font-weight: ${(props) => props.theme.typography.fontWeight.medium};
  min-height: 48px;
  box-shadow: ${(props) => props.theme.shadows.sm};
  ${smoothTransition("all")}
  
  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    padding: ${(props) => props.theme.spacing.lg};
    min-height: 56px;
    font-size: ${(props) => props.theme.typography.fontSize.base || "1rem"};
    border-radius: ${(props) => props.theme.borderRadius.md};
  }

  &:hover:not(:disabled) {
    border-color: ${(props) => props.$hasError ? props.theme.colors.error : props.theme.colors.primary};
    background: ${(props) => props.theme.colors.surface};
    box-shadow: ${(props) => props.theme.shadows.md};
    transform: translateY(-1px);
  }

  &:focus-visible {
    outline: none;
    border-color: ${(props) => props.$hasError ? props.theme.colors.error : props.theme.colors.primary};
    background: ${(props) => props.theme.colors.surface};
    box-shadow: 0 0 0 4px ${(props) => (props.$hasError ? props.theme.colors.error : props.theme.colors.primary)}20,
                ${(props) => props.theme.shadows.lg};
    transform: translateY(-2px);
  }
  
  &:focus:not(:focus-visible) {
    outline: none;
    border-color: ${(props) => props.$hasError ? props.theme.colors.error : props.theme.colors.primary};
    background: ${(props) => props.theme.colors.surface};
    box-shadow: ${(props) => props.theme.shadows.md};
  }

  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
    background: ${(props) => props.theme.colors.elevation2};
    border-color: ${(props) => props.theme.colors.border};
    transform: none;
  }

  &::placeholder {
    color: ${(props) => props.theme.colors.muted};
    font-weight: ${(props) => props.theme.typography.fontWeight.normal};
  }

  &[type="number"] {
    -moz-appearance: textfield;
    &::-webkit-inner-spin-button,
    &::-webkit-outer-spin-button {
      -webkit-appearance: none;
      margin: 0;
    }
  }

  &[type="date"] {
    position: relative;
    cursor: pointer;
    padding-right: ${(props) => `calc(${props.theme.spacing.xl} + 24px)`};
    min-height: 44px;

    &::-webkit-calendar-picker-indicator {
      position: absolute;
      right: ${(props) => props.theme.spacing.sm};
      top: 50%;
      transform: translateY(-50%);
      cursor: pointer;
      opacity: 0.6;
      width: 20px;
      height: 20px;
      ${smoothTransition("opacity, transform")}

      &:hover {
        opacity: 1;
        transform: translateY(-50%) scale(1.1);
      }
    }

    &::-webkit-inner-spin-button,
    &::-webkit-clear-button {
      display: none;
    }

    /* Firefox */
    &::-moz-calendar-picker-indicator {
      cursor: pointer;
      opacity: 0.6;
      width: 20px;
      height: 20px;
      ${smoothTransition("opacity")}

      &:hover {
        opacity: 1;
      }
    }

    /* Improve date display */
    &::-webkit-datetime-edit {
      padding: 0;
    }

    &::-webkit-datetime-edit-fields-wrapper {
      padding: 0;
    }

    &::-webkit-datetime-edit-text {
      color: ${(props) => props.theme.colors.muted};
      padding: 0 ${(props) => props.theme.spacing.xs};
    }

    &::-webkit-datetime-edit-month-field,
    &::-webkit-datetime-edit-day-field,
    &::-webkit-datetime-edit-year-field {
      color: ${(props) => props.theme.colors.foreground};
      padding: 0 ${(props) => props.theme.spacing.xs};
    }
  }
`;

/**
 * Input Component
 * @param {Object} props
 * @param {string} props.id - Input ID
 * @param {string} props.type - Input type (text, number, email, etc.)
 * @param {string} props.value - Current value
 * @param {Function} props.onChange - Change handler
 * @param {string} [props.placeholder] - Placeholder text (French)
 * @param {boolean} [props.required] - Whether input is required
 * @param {boolean} [props.disabled] - Whether input is disabled
 * @param {boolean} [props.hasError] - Whether input has error
 * @param {number} [props.min] - Min value (for number type)
 * @param {number} [props.max] - Max value (for number type)
 * @param {number} [props.step] - Step value (for number type)
 */
export default function Input({
  id,
  type = "text",
  value,
  onChange,
  placeholder,
  required = false,
  disabled = false,
  hasError = false,
  min,
  max,
  step,
  ...rest
}) {
  return (
    <StyledInput
      id={id}
      type={type}
      value={value || ""}
      onChange={onChange}
      placeholder={placeholder}
      required={required}
      disabled={disabled}
      $hasError={hasError}
      min={min}
      max={max}
      step={step}
      {...rest}
    />
  );
}

