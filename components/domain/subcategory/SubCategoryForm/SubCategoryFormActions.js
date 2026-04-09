/**
 * SubCategoryFormActions Component
 *
 * Renders form action buttons (Submit, Cancel).
 * Handles loading states and navigation.
 */

"use client";

import { navigate } from "@/lib/navigation";
import styled from "styled-components";
import { Button } from "@/components/ui";
import { smoothTransition } from "@/components/motion";

const ActionsContainer = styled.div`
  display: flex;
  gap: ${(props) => props.theme.spacing.md};
  justify-content: flex-end;
  margin-top: ${(props) => props.theme.spacing.xl};
  padding-top: ${(props) => props.theme.spacing.lg};
  border-top: 1px solid ${(props) => props.theme.colors.border};

  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    flex-direction: column-reverse;
  }
`;

/**
 * SubCategoryFormActions Component
 * @param {Object} props
 * @param {string} props.mode - Form mode ("create" | "edit")
 * @param {boolean} props.isLoading - Whether form is submitting
 */
export default function SubCategoryFormActions({
  mode = "create",
  isLoading = false,
}) {
  const handleCancel = () => {
    navigate.to("/dashboard/subcategories");
  };

  return (
    <ActionsContainer>
      <Button
        variant="secondary"
        type="button"
        onClick={handleCancel}
        disabled={isLoading}
      >
        Annuler
      </Button>
      <Button variant="primary" type="submit" loading={isLoading}>
        {mode === "create"
          ? "Créer la sous-catégorie"
          : "Enregistrer les modifications"}
      </Button>
    </ActionsContainer>
  );
}
