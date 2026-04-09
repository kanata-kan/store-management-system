/**
 * Button Component
 *
 * Reusable button with variants, sizes, and proper accessibility.
 * Uses theme tokens exclusively.
 */

"use client";

import styled from "styled-components";
import { smoothTransition } from "@/components/motion";
import { AppIcon } from "@/components/ui/icon";

const StyledButton = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: ${(props) => props.theme.spacing.md};
  padding: ${(props) => {
    switch (props.$size) {
      case "sm":
        return `${props.theme.spacing.md} ${props.theme.spacing.lg}`;
      case "lg":
        return `${props.theme.spacing.lg} ${props.theme.spacing.xxl || "32px"}`;
      default:
        return `${props.theme.spacing.md} ${props.theme.spacing.xl}`;
    }
  }};
  border: none;
  border-radius: ${(props) => props.theme.borderRadius.lg};
  font-size: ${(props) => {
    switch (props.$size) {
      case "sm":
        return props.theme.typography.fontSize.sm;
      case "lg":
        return props.theme.typography.fontSize.lg;
      default:
        return props.theme.typography.fontSize.base;
    }
  }};
  font-weight: ${(props) => props.theme.typography.fontWeight.bold};
  font-family: ${(props) => props.theme.typography.fontFamily.sans};
  cursor: ${(props) => (props.disabled ? "not-allowed" : "pointer")};
  text-transform: uppercase;
  letter-spacing: 0.05em;
  min-height: ${(props) => {
    switch (props.$size) {
      case "sm":
        return "40px";
      case "lg":
        return "56px";
      default:
        return "48px";
    }
  }};
  position: relative;
  overflow: hidden;
  ${smoothTransition("all")}
  
  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: -100%;
    width: 100%;
    height: 100%;
    background: linear-gradient(
      90deg,
      transparent,
      rgba(255, 255, 255, 0.3),
      transparent
    );
    transition: left ${(props) => props.theme.motion?.duration?.slow || "300ms"} ease;
  }
  
  &:hover:not(:disabled)::before {
    left: 100%;
  }

  ${(props) => {
    switch (props.$variant) {
      case "primary":
        return `
          background: linear-gradient(135deg, ${props.theme.colors.primary} 0%, ${props.theme.colors.primaryHover} 100%);
          color: ${props.theme.colors.surface};
          box-shadow: ${props.theme.shadows.lg};
          border: 2px solid transparent;
          
          &:hover:not(:disabled) {
            background: linear-gradient(135deg, ${props.theme.colors.primaryHover} 0%, ${props.theme.colors.primary} 100%);
            transform: translateY(-3px);
            box-shadow: ${props.theme.shadows.xl};
          }
          &:active:not(:disabled) {
            transform: translateY(-1px);
            box-shadow: ${props.theme.shadows.lg};
          }
          &:focus-visible {
            outline: 3px solid ${props.theme.colors.primary}50;
            outline-offset: 3px;
            box-shadow: ${props.theme.shadows.xl};
          }
        `;
      case "secondary":
        return `
          background: linear-gradient(135deg, ${props.theme.colors.surface} 0%, ${props.theme.colors.elevation2} 100%);
          color: ${props.theme.colors.foreground};
          border: 2px solid ${props.theme.colors.border};
          box-shadow: ${props.theme.shadows.md};
          
          &:hover:not(:disabled) {
            background: linear-gradient(135deg, ${props.theme.colors.elevation2} 0%, ${props.theme.colors.surface} 100%);
            border-color: ${props.theme.colors.primary};
            transform: translateY(-3px);
            box-shadow: ${props.theme.shadows.lg};
          }
          &:active:not(:disabled) {
            transform: translateY(-1px);
            box-shadow: ${props.theme.shadows.md};
          }
          &:focus-visible {
            outline: 3px solid ${props.theme.colors.primary}50;
            outline-offset: 3px;
          }
        `;
      case "danger":
        return `
          background: linear-gradient(135deg, ${props.theme.colors.error} 0%, #dc2626 100%);
          color: ${props.theme.colors.surface};
          box-shadow: ${props.theme.shadows.lg};
          border: 2px solid transparent;
          
          &:hover:not(:disabled) {
            background: linear-gradient(135deg, #dc2626 0%, ${props.theme.colors.error} 100%);
            transform: translateY(-3px);
            box-shadow: ${props.theme.shadows.xl};
          }
          &:active:not(:disabled) {
            transform: translateY(-1px);
            box-shadow: ${props.theme.shadows.lg};
          }
          &:focus-visible {
            outline: 3px solid ${props.theme.colors.error}50;
            outline-offset: 3px;
          }
        `;
      case "ghost":
        return `
          background-color: transparent;
          color: ${props.theme.colors.foreground};
          border: none;
          &:hover:not(:disabled) {
            background-color: ${props.theme.colors.surfaceHover};
            transform: translateY(-1px);
          }
          &:active:not(:disabled) {
            transform: translateY(0);
          }
          &:focus-visible {
            outline: 2px solid ${props.theme.colors.primary};
            outline-offset: 2px;
            background-color: ${props.theme.colors.surfaceHover};
          }
        `;
      default:
        return `
          background-color: ${props.theme.colors.surface};
          color: ${props.theme.colors.foreground};
          border: 1px solid ${props.theme.colors.border};
          box-shadow: ${props.theme.shadows.sm};
          &:hover:not(:disabled) {
            background-color: ${props.theme.colors.surfaceHover};
            border-color: ${props.theme.colors.primary};
            transform: translateY(-1px);
            box-shadow: ${props.theme.shadows.md};
          }
          &:active:not(:disabled) {
            transform: translateY(0);
            box-shadow: ${props.theme.shadows.sm};
          }
          &:focus-visible {
            outline: 2px solid ${props.theme.colors.primary};
            outline-offset: 2px;
          }
        `;
    }
  }}

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
    transform: none;
    box-shadow: none;
  }

  ${(props) =>
    props.$loading &&
    `
    cursor: wait;
    position: relative;
  `}
`;

/**
 * Button Component
 * @param {Object} props
 * @param {string} [props.variant="default"] - Button variant (primary, secondary, danger, ghost, default)
 * @param {string} [props.size="md"] - Button size (sm, md, lg)
 * @param {boolean} [props.disabled] - Whether button is disabled
 * @param {boolean} [props.loading] - Whether button is in loading state (shows spinner and disables)
 * @param {Function} [props.onClick] - Click handler (will be disabled if loading)
 * @param {string} [props.type="button"] - Button type (button, submit, reset)
 * @param {React.ReactNode} props.children - Button content
 */
export default function Button({
  variant = "default",
  size = "md",
  disabled = false,
  loading = false,
  onClick,
  type = "button",
  children,
  ...rest
}) {
  const isDisabled = disabled || loading;

  const handleClick = (e) => {
    if (loading || disabled) {
      e.preventDefault();
      return;
    }
    if (onClick) {
      onClick(e);
    }
  };

  // Determine icon color based on variant
  const iconColor =
    variant === "primary" || variant === "danger"
      ? "surface"
      : variant === "secondary"
      ? "foreground"
      : "foreground";

  return (
    <StyledButton
      $variant={variant}
      $size={size}
      $loading={loading}
      disabled={isDisabled}
      onClick={handleClick}
      type={type}
      {...rest}
    >
      {loading && (
        <AppIcon name="loader" size="sm" color={iconColor} spinning />
      )}
      {children}
    </StyledButton>
  );
}

