/**
 * SupplierCreatePage
 *
 * Thin client wrapper that renders SupplierForm in create mode
 * and calls the suppliers API.
 */

"use client";

import { useState } from "react";
import { navigate } from "@/lib/navigation";
import styled from "styled-components";
import { SupplierForm } from "./SupplierForm";
import { useToast } from "@/components/ui/toast";

const PageContainer = styled.div`
  width: 100%;
  max-width: 1200px;
  margin: 0 auto;
`;

export default function SupplierCreatePage() {
  const { addToast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [serverErrors, setServerErrors] = useState({});

  const handleSubmit = async (formData) => {
    setIsLoading(true);
    setServerErrors({});

    try {
      const response = await fetch("/api/suppliers", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
        credentials: "include",
      });

      const result = await response.json();

      if (response.ok && result.status === "success") {
        addToast({
          variant: "success",
          title: "Fournisseur créé",
          message: "Le fournisseur a été créé avec succès",
        });
        navigate.to("/dashboard/suppliers");
      } else {
        if (
          result.error?.code === "VALIDATION_ERROR" &&
          Array.isArray(result.error?.details)
        ) {
          const fieldErrors = {};
          result.error.details.forEach((detail) => {
            const field = detail.field || "global";
            fieldErrors[field] = detail.message;
          });
          setServerErrors(fieldErrors);
        } else {
          const errorMessage =
            result.error?.message ||
            "Une erreur est survenue lors de la création du fournisseur.";
          setServerErrors({ global: errorMessage });
          addToast({
            variant: "error",
            title: "Erreur",
            message: errorMessage,
          });
        }
      }
    } catch (error) {
      console.error("Create supplier error:", error);
      const networkError =
        "Une erreur réseau est survenue. Veuillez réessayer plus tard.";
      setServerErrors({ global: networkError });
      addToast({
        variant: "error",
        title: "Erreur réseau",
        message: networkError,
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <PageContainer>
      <SupplierForm
        mode="create"
        onSubmit={handleSubmit}
        isLoading={isLoading}
        serverErrors={serverErrors}
      />
    </PageContainer>
  );
}
