/**
 * TableActionButtons Component
 *
 * Unified, professional action buttons component for tables.
 * Provides consistent styling and layout across all tables.
 * Supports multiple button types: edit, delete, suspend, cancel, return, etc.
 */

"use client";

import Link from "next/link";
import styled from "styled-components";
import { AppIcon } from "@/components/ui/icon";
import { ActionButton } from "@/components/ui/action-button";
import { Tooltip } from "@/components/ui/tooltip";
import { smoothTransition } from "@/components/motion";

const ActionsContainer = styled.div`
  display: flex;
  gap: ${(props) => props.theme.spacing.xs};
  align-items: center;
  justify-content: ${(props) => props.$align || "center"};
  flex-wrap: nowrap; /* Prevent wrapping to keep buttons on same line */
  min-width: fit-content;
  width: 100%;
  max-width: 100%;
`;

const StyledActionButton = styled.button`
  padding: ${(props) => props.theme.spacing.xs} ${(props) => props.theme.spacing.sm};
  border: none;
  border-radius: ${(props) => props.theme.borderRadius.md};
  font-size: ${(props) => props.theme.typography.fontSize.xs};
  font-weight: ${(props) => props.theme.typography.fontWeight.medium};
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.xs};
  box-shadow: ${(props) => props.theme.shadows.sm};
  ${smoothTransition("all")}
  white-space: nowrap;
  min-width: fit-content;
  flex-shrink: 0; /* Prevent buttons from shrinking */
  background-color: ${(props) => props.theme.colors.surface};
  color: ${(props) => props.theme.colors.foreground};
  border: 1px solid ${(props) => props.theme.colors.border};
  
  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
    transform: none;
  }
  
  &:not(:disabled):hover {
    background-color: ${(props) => props.theme.colors.surfaceHover};
    border-color: ${(props) => props.theme.colors.primary};
    transform: translateY(-1px);
    box-shadow: ${(props) => props.theme.shadows.md};
  }
  
  &:not(:disabled):active {
    transform: translateY(0);
    box-shadow: ${(props) => props.theme.shadows.sm};
  }
`;

const EditButton = styled(StyledActionButton)`
  background-color: ${(props) => props.theme.colors.primary};
  color: ${(props) => props.theme.colors.surface};
  
  &:not(:disabled):hover {
    background-color: ${(props) => props.theme.colors.primaryHover};
  }
`;

const EditLink = styled(Link)`
  padding: ${(props) => props.theme.spacing.xs} ${(props) => props.theme.spacing.sm};
  border: none;
  border-radius: ${(props) => props.theme.borderRadius.md};
  font-size: ${(props) => props.theme.typography.fontSize.xs};
  font-weight: ${(props) => props.theme.typography.fontWeight.medium};
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.xs};
  box-shadow: ${(props) => props.theme.shadows.sm};
  ${smoothTransition("all")}
  white-space: nowrap;
  min-width: fit-content;
  flex-shrink: 0; /* Prevent link from shrinking */
  text-decoration: none;
  background-color: ${(props) => props.theme.colors.primary};
  color: ${(props) => props.theme.colors.surface};
  
  &:hover {
    background-color: ${(props) => props.theme.colors.primaryHover};
    transform: translateY(-1px);
    box-shadow: ${(props) => props.theme.shadows.md};
  }
  
  &:active {
    transform: translateY(0);
    box-shadow: ${(props) => props.theme.shadows.sm};
  }
`;

const DeleteButton = styled(StyledActionButton)`
  background-color: ${(props) => props.theme.colors.error};
  color: ${(props) => props.theme.colors.surface};
  
  &:not(:disabled):hover {
    background-color: ${(props) => props.theme.colors.error};
    opacity: 0.9;
  }
`;

const SuspendButton = styled(StyledActionButton)`
  background-color: ${(props) => props.theme.colors.warning};
  color: ${(props) => props.theme.colors.surface};
  
  &:not(:disabled):hover {
    background-color: ${(props) => props.theme.colors.warning};
    opacity: 0.9;
  }
`;

const CancelButton = styled(StyledActionButton)`
  background-color: ${(props) => props.theme.colors.error};
  color: ${(props) => props.theme.colors.surface};
  
  &:not(:disabled):hover {
    background-color: ${(props) => props.theme.colors.error};
    opacity: 0.9;
  }
`;

const ReturnButton = styled(StyledActionButton)`
  background-color: ${(props) => props.theme.colors.warning};
  color: ${(props) => props.theme.colors.surface};
  
  &:not(:disabled):hover {
    background-color: ${(props) => props.theme.colors.warning};
    opacity: 0.9;
  }
`;

const IconOnlyButton = styled(StyledActionButton)`
  padding: ${(props) => props.theme.spacing.xs};
  min-width: ${(props) => props.theme.spacing.xxl};
  justify-content: center;
`;

/**
 * TableActionButtons Component
 * 
 * Unified action buttons with icon-only design and tooltips by default.
 * 
 * @param {Object} props
 * @param {Function|string} [props.onEdit] - Edit handler (function) or edit URL (string)
 * @param {Function} [props.onDelete] - Delete handler
 * @param {Function} [props.onSuspend] - Suspend handler (receives isSuspended boolean)
 * @param {Function} [props.onCancel] - Cancel handler
 * @param {Function} [props.onReturn] - Return handler
 * @param {boolean} [props.isSuspended] - Whether item is suspended
 * @param {string} [props.status] - Status for conditional rendering (active, cancelled, returned)
 * @param {string} [props.align] - Alignment (left, center, right)
 * @param {boolean} [props.iconOnly=true] - Show icons only (default: true, set to false for text labels)
 * @param {Object} [props.customButtons] - Array of custom button configs: { label, icon, onClick, variant, disabled }
 */
export default function TableActionButtons({
  onEdit,
  onDelete,
  onSuspend,
  onCancel,
  onReturn,
  isSuspended,
  status = "active",
  align = "center",
  iconOnly = true, // Default to icon-only with tooltips
  customButtons = [],
}) {
  const isActive = status === "active";
  const editIsLink = typeof onEdit === "string";

  // If iconOnly is false, use legacy styled buttons for backward compatibility
  if (!iconOnly) {
    const ButtonComponent = IconOnlyButton;
    return (
      <ActionsContainer $align={align}>
        {onEdit && (
          editIsLink ? (
            <EditLink
              href={onEdit}
              title="Modifier"
              aria-label="Modifier"
            >
              <AppIcon name="edit" size="xs" color="surface" />
              Modifier
            </EditLink>
          ) : (
            <EditButton
              type="button"
              onClick={onEdit}
              title="Modifier"
              aria-label="Modifier"
            >
              <AppIcon name="edit" size="xs" color="surface" />
              Modifier
            </EditButton>
          )
        )}

        {onSuspend && (
          <SuspendButton
            type="button"
            onClick={() => onSuspend(!isSuspended)}
            title={isSuspended ? "Réactiver" : "Suspendre"}
            aria-label={isSuspended ? "Réactiver" : "Suspendre"}
          >
            <AppIcon name={isSuspended ? "success" : "close"} size="xs" color="surface" />
            {isSuspended ? "Réactiver" : "Suspendre"}
          </SuspendButton>
        )}

        {onCancel && isActive && (
          <CancelButton
            type="button"
            onClick={onCancel}
            title="Annuler"
            aria-label="Annuler"
          >
            <AppIcon name="close" size="xs" color="surface" />
            Annuler
          </CancelButton>
        )}

        {onReturn && isActive && (
          <ReturnButton
            type="button"
            onClick={onReturn}
            title="Retourner"
            aria-label="Retourner"
          >
            <AppIcon name="package" size="xs" color="surface" />
            Retourner
          </ReturnButton>
        )}

        {onDelete && (
          <DeleteButton
            type="button"
            onClick={onDelete}
            title="Supprimer"
            aria-label="Supprimer"
          >
            <AppIcon name="delete" size="xs" color="surface" />
            Supprimer
          </DeleteButton>
        )}

        {customButtons.map((button, index) => {
          const VariantButton = button.variant === "error" ? DeleteButton :
                               button.variant === "warning" ? SuspendButton :
                               button.variant === "primary" ? EditButton :
                               StyledActionButton;

          return (
            <VariantButton
              key={index}
              type="button"
              onClick={button.onClick}
              disabled={button.disabled}
              title={button.title || button.label}
              aria-label={button.ariaLabel || button.label}
            >
              {button.icon && (
                <AppIcon 
                  name={button.icon} 
                  size="xs" 
                  color="foreground" 
                  spinning={button.icon === "loader"}
                />
              )}
              {button.label}
            </VariantButton>
          );
        })}
      </ActionsContainer>
    );
  }

  // Icon-only mode with ActionButton (new unified system)
  return (
    <ActionsContainer $align={align}>
      {onEdit && (
        editIsLink ? (
          <Tooltip label="Modifier" icon="edit" position="top">
            <EditLink
              href={onEdit}
              aria-label="Modifier"
              style={{
                width: "32px",
                height: "32px",
                padding: "8px",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <AppIcon name="edit" size="xs" color="surface" />
            </EditLink>
          </Tooltip>
        ) : (
          <ActionButton
            icon="edit"
            label="Modifier"
            onClick={onEdit}
            variant="primary"
          />
        )
      )}

      {onSuspend && (
        <ActionButton
          icon={isSuspended ? "success" : "power"}
          label={isSuspended ? "Réactiver" : "Suspendre"}
          onClick={() => onSuspend(!isSuspended)}
          variant="warning"
        />
      )}

      {onCancel && isActive && (
        <ActionButton
          icon="close"
          label="Annuler"
          onClick={onCancel}
          variant="error"
        />
      )}

      {onReturn && isActive && (
        <ActionButton
          icon="package"
          label="Retourner"
          onClick={onReturn}
          variant="warning"
        />
      )}

      {onDelete && (
        <ActionButton
          icon="delete"
          label="Supprimer"
          onClick={onDelete}
          variant="error"
        />
      )}

      {customButtons.map((button, index) => {
        const variant = button.variant || "default";
        return (
          <ActionButton
            key={index}
            icon={button.icon}
            label={button.label || button.title}
            onClick={button.onClick}
            variant={variant}
            disabled={button.disabled}
            tooltipPosition={button.tooltipPosition || "top"}
          />
        );
      })}
    </ActionsContainer>
  );
}

