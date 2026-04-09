/**
 * SupplierFormActions Component
 *
 * Mirrors BrandFormActions but for suppliers.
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

export default function SupplierFormActions({ mode, isLoading }) {
  const handleCancel = () => {
    navigate.to("/dashboard/suppliers");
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
          ? "Créer le fournisseur"
          : "Enregistrer les modifications"}
      </Button>
    </ActionsContainer>
  );
}
