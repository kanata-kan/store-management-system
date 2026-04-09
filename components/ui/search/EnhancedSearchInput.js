/**
 * Enhanced Search Input Component
 *
 * Professional search input with icon, improved UX, and accessibility
 * Replaces emoji with professional icons from the icon system
 */

"use client";

import { useState, forwardRef } from "react";
import styled from "styled-components";
import { AppIcon } from "../icon";

const SearchContainer = styled.div`
  position: relative;
  width: 100%;

  /* Subtle glow effect on focus-within */
  &:focus-within {
    &::before {
      opacity: 1;
    }
  }

  &::before {
    content: "";
    position: absolute;
    inset: -4px;
    border-radius: calc(${(props) => props.theme.borderRadius.xl} + 4px);
    background: linear-gradient(
      135deg,
      ${(props) => props.theme.colors.primary}15,
      ${(props) => props.theme.colors.primary}05
    );
    opacity: 0;
    transition: opacity 0.3s ease;
    pointer-events: none;
    z-index: 0;
  }
`;

const SearchInput = styled.input`
  position: relative;
  z-index: 1;
  width: 100%;
  height: 56px;
  padding: 0 52px 0 56px;
  border: 2px solid ${(props) => props.theme.colors.border};
  border-radius: ${(props) => props.theme.borderRadius.xl};
  background: linear-gradient(
    to bottom,
    ${(props) => props.theme.colors.background},
    ${(props) => props.theme.colors.surface}
  );
  color: ${(props) => props.theme.colors.foreground};
  font-size: ${(props) => props.theme.typography.fontSize.lg};
  font-weight: 500;
  transition: all 0.25s ease;
  outline: none;
  box-shadow:
    0 2px 8px rgba(0, 0, 0, 0.04),
    0 1px 2px rgba(0, 0, 0, 0.06);

  &::placeholder {
    color: ${(props) => props.theme.colors.muted};
    font-weight: 400;
    font-size: ${(props) => props.theme.typography.fontSize.base};
  }

  &:focus {
    border-color: ${(props) => props.theme.colors.primary};
    box-shadow:
      0 0 0 4px ${(props) => props.theme.colors.primary}15,
      0 4px 16px rgba(0, 0, 0, 0.08);
    background: ${(props) => props.theme.colors.background};
  }

  &:hover:not(:focus) {
    border-color: ${(props) => props.theme.colors.primary}60;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.06);
  }

  /* Mobile optimizations */
  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    height: 60px;
    padding: 0 52px 0 56px;
    font-size: 1rem; /* Prevent iOS zoom */
    border-radius: ${(props) => props.theme.borderRadius.lg};
  }
`;

const SearchIconWrapper = styled.div`
  position: absolute;
  left: 18px;
  top: 50%;
  transform: translateY(-50%);
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: none;
  z-index: 2;
  width: 24px;
  height: 24px;

  /* Mobile adjustments */
  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    left: 16px;
  }
`;

const SearchIcon = styled(AppIcon)`
  color: ${(props) => props.theme.colors.muted};
  transition: color 0.2s ease;

  ${SearchInput}:focus + & {
    color: ${(props) => props.theme.colors.primary};
  }
`;

const ClearButton = styled.button`
  position: absolute;
  right: 14px;
  top: 50%;
  transform: translateY(-50%);
  background: ${(props) => props.theme.colors.muted}15;
  border: none;
  padding: 8px;
  border-radius: ${(props) => props.theme.borderRadius.full};
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  visibility: hidden;
  transition: all 0.2s ease;
  pointer-events: none;
  z-index: 2;

  &:hover {
    background: ${(props) => props.theme.colors.error}15;
  }

  &:active {
    transform: translateY(-50%) scale(0.9);
  }

  /* Show clear button when there's text */
  ${SearchInput}:not(:placeholder-shown) ~ & {
    opacity: 1;
    visibility: visible;
    pointer-events: all;
  }
`;

const ClearIcon = styled(AppIcon)`
  color: ${(props) => props.theme.colors.muted};
  font-size: 14px;

  &:hover {
    color: ${(props) => props.theme.colors.error};
  }
`;

const SearchLabel = styled.label`
  /* Hidden - using aria-label for accessibility instead */
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
`;

const LoadingSpinner = styled.div`
  position: absolute;
  right: 12px;
  top: 50%;
  transform: translateY(-50%);
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  visibility: hidden;
  transition: all 0.2s ease;

  ${(props) =>
    props.$isLoading &&
    `
    opacity: 1;
    visibility: visible;
  `}
`;

const LoadingIcon = styled(AppIcon)`
  color: ${(props) => props.theme.colors.primary};
`;

/**
 * Enhanced Search Input Component
 *
 * @param {string} value - Input value
 * @param {function} onChange - Change handler
 * @param {string} placeholder - Placeholder text
 * @param {boolean} isLoading - Show loading state
 * @param {function} onClear - Clear button handler
 * @param {string} label - Accessibility label
 * @param {boolean} autoFocus - Auto focus input
 * @param {boolean} disabled - Disable input
 * @param {object} rest - Additional input props
 */
const EnhancedSearchInput = forwardRef(
  (
    {
      value = "",
      onChange,
      placeholder = "Rechercher un produit par nom ou marque...",
      isLoading = false,
      onClear,
      label = "Recherche de produit",
      autoFocus = false,
      disabled = false,
      ...rest
    },
    ref
  ) => {
    const [isFocused, setIsFocused] = useState(false);

    const handleClear = () => {
      if (onClear) {
        onClear();
      }
      // Trigger onChange with empty value if no onClear provided
      if (onChange) {
        onChange({ target: { value: "" } });
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        handleClear();
      }
    };

    return (
      <SearchContainer>
        <SearchIconWrapper>
          <SearchIcon
            name="search"
            size="22px"
            color={isFocused ? "primary" : "muted"}
          />
        </SearchIconWrapper>

        <SearchInput
          ref={ref}
          type="text"
          value={value}
          onChange={onChange}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          disabled={disabled}
          autoFocus={autoFocus}
          aria-label={label}
          autoComplete="off"
          spellCheck="false"
          {...rest}
        />

        <SearchLabel>{label}</SearchLabel>

        {isLoading ? (
          <LoadingSpinner $isLoading={isLoading}>
            <LoadingIcon name="loader" size="16px" spinning />
          </LoadingSpinner>
        ) : (
          <ClearButton
            type="button"
            onClick={handleClear}
            aria-label="Effacer la recherche"
            title="Effacer la recherche"
          >
            <ClearIcon name="close" size="16px" />
          </ClearButton>
        )}
      </SearchContainer>
    );
  }
);

EnhancedSearchInput.displayName = "EnhancedSearchInput";

export default EnhancedSearchInput;
