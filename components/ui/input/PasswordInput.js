/**
 * PasswordInput Component
 *
 * Reusable password input with show/hide toggle functionality.
 * Uses Input component as base and adds visibility toggle button.
 */

"use client";

import { useState } from "react";
import styled from "styled-components";
import { smoothTransition } from "@/components/motion";
import { AppIcon } from "@/components/ui/icon";
import Input from "./Input.js";

const PasswordContainer = styled.div`
  position: relative;
  width: 100%;
`;

const StyledPasswordInput = styled(Input)`
  padding-right: calc(${(props) => props.theme.spacing.xl} + 32px);
`;

const ToggleButton = styled.button`
  position: absolute;
  right: ${(props) => props.theme.spacing.md};
  top: 50%;
  transform: translateY(-50%);
  background: none;
  border: none;
  cursor: pointer;
  padding: ${(props) => props.theme.spacing.xs};
  display: flex;
  align-items: center;
  justify-content: center;
  color: ${(props) => props.theme.colors.muted};
  ${smoothTransition("color, transform")}
  min-width: 32px;
  min-height: 32px;
  border-radius: ${(props) => props.theme.borderRadius.sm};
  -webkit-tap-highlight-color: transparent;

  &:hover:not(:disabled) {
    color: ${(props) => props.theme.colors.foreground};
    background-color: ${(props) => props.theme.colors.surfaceHover};
    transform: translateY(-50%) scale(1.05);
  }

  &:active:not(:disabled) {
    transform: translateY(-50%) scale(0.95);
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  &:focus-visible {
    outline: 2px solid ${(props) => props.theme.colors.primary};
    outline-offset: 2px;
  }
`;

/**
 * PasswordInput Component
 * @param {Object} props
 * @param {string} props.id - Input ID
 * @param {string} props.value - Current value
 * @param {Function} props.onChange - Change handler
 * @param {string} [props.placeholder] - Placeholder text (French)
 * @param {boolean} [props.required] - Whether input is required
 * @param {boolean} [props.disabled] - Whether input is disabled
 * @param {boolean} [props.hasError] - Whether input has error
 * @param {number} [props.minLength] - Minimum length
 * @param {string} [props.ariaLabel] - ARIA label for toggle button
 */
export default function PasswordInput({
  id,
  value,
  onChange,
  placeholder,
  required = false,
  disabled = false,
  hasError = false,
  minLength,
  ariaLabel = "Afficher ou masquer le mot de passe",
  ...rest
}) {
  const [showPassword, setShowPassword] = useState(false);

  const handleToggle = () => {
    if (!disabled) {
      setShowPassword(!showPassword);
    }
  };

  return (
    <PasswordContainer>
      <StyledPasswordInput
        id={id}
        type={showPassword ? "text" : "password"}
        value={value || ""}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        disabled={disabled}
        hasError={hasError}
        minLength={minLength}
        {...rest}
      />
      <ToggleButton
        type="button"
        onClick={handleToggle}
        disabled={disabled}
        aria-label={ariaLabel}
        aria-pressed={showPassword}
        title={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
      >
        <AppIcon
          name={showPassword ? "eye-off" : "eye"}
          size="md"
          color={showPassword ? "foreground" : "muted"}
        />
      </ToggleButton>
    </PasswordContainer>
  );
}

