/**
 * SupplierPurchaseFormActions Component
 *
 * Renders form action buttons (Submit, Cancel).
 * No business logic, only UI rendering.
 */

"use client";

import { Button } from "@/components/ui";
import styled from "styled-components";
import { navigate } from "@/lib/navigation";

const ActionsContainer = styled.div`
  display: flex;
  gap: ${(props) => props.theme.spacing.md};
  justify-content: flex-end;
  padding-top: ${(props) => props.theme.spacing.lg};
  border-top: 1px solid ${(props) => props.theme.colors.border};

  @media (max-width: ${(props) => props.theme.breakpoints.md}) {
    flex-direction: column-reverse;
    width: 100%;

    button {
      width: 100%;
    }
  }
`;

/**
 * SupplierPurchaseFormActions Component
 * @param {Object} props
 * @param {string} props.mode - Form mode ("create" | "edit")
 * @param {boolean} props.isLoading - Whether form is submitting
 */
export default function SupplierPurchaseFormActions({ mode, isLoading }) {
  const handleCancel = () => {
    navigate.to("/dashboard/finance/purchases");
  };

  return (
    <ActionsContainer>
      <Button
        type="button"
        variant="secondary"
        onClick={handleCancel}
        disabled={isLoading}
      >
        Annuler
      </Button>
      <Button type="submit" variant="primary" loading={isLoading}>
        {mode === "create"
          ? "Enregistrer l'achat"
          : "Enregistrer les modifications"}
      </Button>
    </ActionsContainer>
  );
}
