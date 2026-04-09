/**
 * FormField Component
 *
 * Wrapper for form inputs with label, error, and proper accessibility.
 * Uses theme tokens and follows design system.
 */

"use client";

import styled from "styled-components";
import FormError from "./FormError.js";

const FieldContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${(props) => props.theme.spacing.xs};
  width: 100%;

  /* Reserve space for error message area to maintain alignment in grid layouts */
  /* This ensures consistent height even when no error is present */
  min-height: fit-content;

  /* Error/Helper text area: always reserve space */
  > div:last-of-type {
    min-height: ${(props) =>
      props.theme.spacing.xs}; /* Reserve minimum space */
    display: flex; /* Ensure it takes space */
    align-items: flex-start;
  }
`;

const Label = styled.label`
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  font-weight: ${(props) => props.theme.typography.fontWeight.semibold};
  color: ${(props) => props.theme.colors.foreground};
  font-family: ${(props) => props.theme.typography.fontFamily.sans};
  display: flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.xs};
  margin-bottom: ${(props) => props.theme.spacing.xs};
  text-transform: capitalize;
  letter-spacing: 0.01em;

  ${(props) =>
    props.$required &&
    `
    &::after {
      content: "*";
      color: ${props.theme.colors.error};
      font-weight: ${props.theme.typography.fontWeight.bold};
      font-size: ${props.theme.typography.fontSize.base};
      margin-left: ${props.theme.spacing.xs};
    }
  `}

  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    font-size: ${(props) => props.theme.typography.fontSize.xs};
  }
`;

const InputWrapper = styled.div`
  position: relative;
  width: 100%;
  transition: all ${(props) => props.theme.motion?.duration?.normal || "200ms"}
    ease;
`;

const HelperText = styled.span`
  font-size: ${(props) => props.theme.typography.fontSize.xs};
  color: ${(props) => props.theme.colors.foregroundSecondary};
  font-family: ${(props) => props.theme.typography.fontFamily.sans};
  margin-top: ${(props) => props.theme.spacing.xs};
  font-weight: ${(props) => props.theme.typography.fontWeight.normal};
  line-height: 1.4;

  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    font-size: ${(props) => props.theme.typography.fontSize.xs};
  }
`;

// Error message area: always rendered to maintain consistent layout in grid forms
// This ensures alignment even when some fields have errors and others don't
const ErrorMessageArea = styled.div`
  min-height: 20px; /* Reserve space for error message (one line + icon) */
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  width: 100%;

  /* Ensure it takes space even when empty */
  &:empty {
    min-height: 0;
  }
`;

/**
 * FormField Component
 * @param {Object} props
 * @param {string} props.label - Field label (French)
 * @param {string} props.id - Input ID (for accessibility)
 * @param {boolean} [props.required] - Whether field is required
 * @param {string} [props.error] - Error message (French)
 * @param {string} [props.helperText] - Helper text (French)
 * @param {React.ReactNode} props.children - Input element
 */
export default function FormField({
  label,
  id,
  required = false,
  error,
  helperText,
  children,
}) {
  return (
    <FieldContainer>
      {label && (
        <Label htmlFor={id} $required={required}>
          {label}
        </Label>
      )}
      <InputWrapper>{children}</InputWrapper>
      {/* Always render error/helper area wrapper to maintain consistent layout in grids */}
      <ErrorMessageArea>
        {error && <FormError message={error} />}
        {helperText && !error && <HelperText>{helperText}</HelperText>}
      </ErrorMessageArea>
    </FieldContainer>
  );
}
