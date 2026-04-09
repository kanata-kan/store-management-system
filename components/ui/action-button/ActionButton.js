/**
 * ActionButton Component
 *
 * Unified action button with icon-only design and tooltip support.
 * Professional, consistent styling across the entire project.
 */

"use client";

import styled from "styled-components";
import { AppIcon } from "@/components/ui/icon";
import { Tooltip } from "@/components/ui/tooltip";
import { smoothTransition } from "@/components/motion";

const ButtonWrapper = styled.button`
  width: 32px;
  height: 32px;
  padding: 8px;
  border: none;
  border-radius: ${(props) => props.theme.borderRadius.md};
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  box-shadow: ${(props) => props.theme.shadows.sm};
  ${smoothTransition("all")}
  flex-shrink: 0;
  position: relative;
  
  /* Variant-based styling */
  ${(props) => {
    switch (props.$variant) {
      case "primary":
        return `
          background-color: ${props.theme.colors.primary};
          color: ${props.theme.colors.surface};
          
          &:not(:disabled):hover {
            background-color: ${props.theme.colors.primaryHover};
            transform: scale(1.05);
            box-shadow: ${props.theme.shadows.md};
          }
        `;
      case "error":
        return `
          background-color: ${props.theme.colors.error};
          color: ${props.theme.colors.surface};
          
          &:not(:disabled):hover {
            background-color: ${props.theme.colors.error};
            opacity: 0.9;
            transform: scale(1.05);
            box-shadow: ${props.theme.shadows.md};
          }
        `;
      case "warning":
        return `
          background-color: ${props.theme.colors.warning};
          color: ${props.theme.colors.surface};
          
          &:not(:disabled):hover {
            background-color: ${props.theme.colors.warning};
            opacity: 0.9;
            transform: scale(1.05);
            box-shadow: ${props.theme.shadows.md};
          }
        `;
      case "info":
        return `
          background-color: ${props.theme.colors.info};
          color: ${props.theme.colors.surface};
          
          &:not(:disabled):hover {
            background-color: ${props.theme.colors.info};
            opacity: 0.9;
            transform: scale(1.05);
            box-shadow: ${props.theme.shadows.md};
          }
        `;
      default:
        return `
          background-color: ${props.theme.colors.surface};
          color: ${props.theme.colors.foreground};
          border: 1px solid ${props.theme.colors.border};
          
          &:not(:disabled):hover {
            background-color: ${props.theme.colors.surfaceHover};
            border-color: ${props.theme.colors.primary};
            transform: scale(1.05);
            box-shadow: ${props.theme.shadows.md};
          }
        `;
    }
  }}
  
  &:not(:disabled):active {
    transform: scale(0.98);
  }
  
  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
    transform: none;
    box-shadow: none;
  }
  
  &:focus-visible {
    outline: 2px solid ${(props) => props.theme.colors.primary};
    outline-offset: 2px;
  }
`;

/**
 * ActionButton Component
 * 
 * @param {Object} props
 * @param {string} props.icon - Icon name from AppIcon system
 * @param {string} props.label - Tooltip label (required for accessibility)
 * @param {Function} props.onClick - Click handler
 * @param {string} [props.variant="default"] - Button variant: "primary" | "error" | "warning" | "info" | "default"
 * @param {boolean} [props.disabled=false] - Whether button is disabled
 * @param {string} [props.tooltipPosition="top"] - Tooltip position
 * @param {string} [props.type="button"] - Button type
 * @param {string} [props.ariaLabel] - ARIA label (defaults to label)
 */
export default function ActionButton({
  icon,
  label,
  onClick,
  variant = "default",
  disabled = false,
  tooltipPosition = "top",
  type = "button",
  ariaLabel,
  ...rest
}) {
  if (!icon || !label) {
    console.warn("ActionButton requires both icon and label props");
    return null;
  }

  // Determine icon color based on variant
  const iconColor =
    variant === "primary" || variant === "error" || variant === "warning" || variant === "info"
      ? "surface"
      : "foreground";

  const button = (
    <ButtonWrapper
      $variant={variant}
      onClick={onClick}
      disabled={disabled}
      type={type}
      aria-label={ariaLabel || label}
      {...rest}
    >
      <AppIcon name={icon} size="xs" color={iconColor} />
    </ButtonWrapper>
  );

  // Wrap with tooltip if not disabled
  if (disabled) {
    return button;
  }

  return (
    <Tooltip label={label} icon={icon} position={tooltipPosition}>
      {button}
    </Tooltip>
  );
}

