/**
 * Delete Confirmation Modal Component
 *
 * Reusable modal for confirming entity deletion.
 * Handles all modal UI, state management, error handling, and loading states.
 *
 * This component is fully self-contained and manages its own:
 * - Delete operation loading state
 * - Error message display
 * - API call execution
 * - Success/error handling
 *
 * @param {Object} props
 * @param {boolean} props.isOpen - Whether modal is open
 * @param {Function} props.onClose - Callback when modal is closed (cancel or after success)
 * @param {string} props.entityId - Entity ID to delete
 * @param {string} props.entityName - Entity display name
 * @param {string} props.apiEndpoint - API endpoint (e.g., "/api/brands/{id}")
 * @param {string} props.entityType - Entity type in French (e.g., "la marque", "la catégorie")
 * @param {string} props.successMessage - Success message (will have entityName inserted if {entityName} placeholder exists)
 * @param {string} props.errorFallbackMessage - Fallback error message if API doesn't provide one
 * @param {string} props.warningMessage - Additional warning message in modal body
 * @param {Function} props.onSuccess - Callback after successful delete: (entityId, entityName) => void
 * @param {Function} [props.customErrorHandler] - Optional custom error handler: (result) => string
 * @param {string} [props.deleteButtonVariant="primary"] - Button variant for delete button
 */

"use client";

import { useState, useEffect } from "react";
import styled from "styled-components";
import { Button, AppIcon, useToast } from "@/components/ui";
import { fadeIn } from "@/components/motion";

const ModalOverlay = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: ${(props) => props.theme.colors.overlay};
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: ${(props) => props.theme.spacing.md};
  ${fadeIn}
`;

const ModalContent = styled.div`
  background: linear-gradient(
    135deg,
    ${(props) => props.theme.colors.surface} 0%,
    ${(props) => props.theme.colors.elevation2} 100%
  );
  border: 1px solid ${(props) => props.theme.colors.border};
  border-radius: ${(props) => props.theme.borderRadius.lg};
  padding: ${(props) => props.theme.spacing.xl};
  max-width: 500px;
  width: 90%;
  max-height: 90vh;
  overflow-y: auto;
  box-shadow: ${(props) => props.theme.shadows.modal || props.theme.shadows.card};
  position: relative;
  ${fadeIn}
  
  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 3px;
    background: linear-gradient(
      to right,
      ${(props) => props.theme.colors.error},
      ${(props) => props.theme.colors.warning}
    );
    opacity: 0.8;
    border-radius: ${(props) => props.theme.borderRadius.lg} ${(props) => props.theme.borderRadius.lg} 0 0;
  }
`;

const ModalTitle = styled.h3`
  font-size: ${(props) => props.theme.typography.fontSize.xl};
  font-weight: ${(props) => props.theme.typography.fontWeight.semibold};
  color: ${(props) => props.theme.colors.foreground};
  margin: 0 0 ${(props) => props.theme.spacing.md} 0;
  padding-bottom: ${(props) => props.theme.spacing.md};
  border-bottom: 2px solid ${(props) => props.theme.colors.borderLight};
  font-family: ${(props) => props.theme.typography.fontFamily.sans};
  display: flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.sm};
  position: relative;
  z-index: 1;
`;

const ModalMessage = styled.p`
  font-size: ${(props) => props.theme.typography.fontSize.base};
  color: ${(props) => props.theme.colors.foregroundSecondary};
  margin: 0 0 ${(props) => props.theme.spacing.xl} 0;
  font-family: ${(props) => props.theme.typography.fontFamily.sans};
  line-height: 1.6;
  position: relative;
  z-index: 1;
`;

const ModalActions = styled.div`
  display: flex;
  gap: ${(props) => props.theme.spacing.md};
  justify-content: flex-end;
  margin-top: ${(props) => props.theme.spacing.lg};
  padding-top: ${(props) => props.theme.spacing.md};
  border-top: 1px solid ${(props) => props.theme.colors.borderLight};
  position: relative;
  z-index: 1;
`;

const ErrorMessage = styled.div`
  padding: ${(props) => props.theme.spacing.md};
  margin-bottom: ${(props) => props.theme.spacing.md};
  background-color: ${(props) => props.theme.colors.errorLight};
  border: 1px solid ${(props) => props.theme.colors.error};
  border-radius: ${(props) => props.theme.borderRadius.md};
  color: ${(props) => props.theme.colors.error};
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  font-weight: ${(props) => props.theme.typography.fontWeight.medium};
  font-family: ${(props) => props.theme.typography.fontFamily.sans};
  display: flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.sm};
  position: relative;
  z-index: 1;
`;

export default function DeleteConfirmationModal({
  isOpen,
  onClose,
  entityId,
  entityName,
  apiEndpoint,
  entityType,
  successMessage,
  errorFallbackMessage,
  warningMessage,
  onSuccess,
  customErrorHandler,
  deleteButtonVariant = "primary",
}) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(null);
  const { addToast } = useToast();

  // Clear error when modal opens
  useEffect(() => {
    if (isOpen) {
      setDeleteError(null);
    }
  }, [isOpen]);

  // Handle cancel
  const handleCancel = () => {
    if (isDeleting) return; // Prevent cancel during deletion
    setDeleteError(null);
    onClose();
  };

  // Handle confirm delete
  const handleConfirm = async () => {
    if (!entityId || isDeleting) return;

    setIsDeleting(true);
    setDeleteError(null);

    try {
      // Replace {id} placeholder in API endpoint
      const actualEndpoint = apiEndpoint.replace("{id}", entityId);
      const response = await fetch(actualEndpoint, {
        method: "DELETE",
        credentials: "include",
      });

      const result = await response.json();

      if (response.ok && result.status === "success") {
        // Show success toast notification
        const processedMessage = successMessage
          ? successMessage.replace("{entityName}", entityName)
          : `${entityType} "${entityName}" a été supprimé avec succès`;
        
        addToast({
          variant: "success",
          title: "Suppression réussie",
          message: processedMessage,
        });

        // Call onSuccess callback (parent handles redirect)
        if (onSuccess) {
          onSuccess(entityId, entityName, processedMessage);
        }

        // Close modal
        onClose();
      } else {
        // Handle error
        let errorMessage = null;

        // Use custom error handler if provided
        if (customErrorHandler) {
          errorMessage = customErrorHandler(result);
        } else {
          // Default error handling
          errorMessage = result.error?.message || errorFallbackMessage;
        }

        setDeleteError(errorMessage);
      }
    } catch (err) {
      console.error("Delete error:", err);
      const networkError = "Une erreur réseau est survenue. Veuillez réessayer.";
      setDeleteError(networkError);
    } finally {
      setIsDeleting(false);
    }
  };

  if (!isOpen) {
    return null;
  }

  return (
    <ModalOverlay onClick={handleCancel}>
      <ModalContent onClick={(e) => e.stopPropagation()}>
        <ModalTitle>
          <AppIcon name="alert" size="md" color="error" />
          Confirmer la suppression
        </ModalTitle>

        {deleteError && (
          <ErrorMessage role="alert">
            <AppIcon name="warning" size="sm" color="error" />
            <span>{deleteError}</span>
          </ErrorMessage>
        )}

        <ModalMessage>
          Êtes-vous sûr de vouloir supprimer {entityType}{" "}
          <strong>"{entityName}"</strong> ?
          {warningMessage && (
            <>
              <br />
              <br />
              {warningMessage}
            </>
          )}
        </ModalMessage>

        <ModalActions>
          <Button
            variant="secondary"
            onClick={handleCancel}
            disabled={isDeleting}
          >
            Annuler
          </Button>
          <Button
            variant={deleteButtonVariant}
            onClick={handleConfirm}
            loading={isDeleting}
          >
            {!isDeleting && <AppIcon name="delete" size="sm" color="surface" />}
            {isDeleting ? "Suppression..." : "Supprimer"}
          </Button>
        </ModalActions>
      </ModalContent>
    </ModalOverlay>
  );
}

