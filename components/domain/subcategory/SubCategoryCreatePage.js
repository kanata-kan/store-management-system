/**
 * SubCategoryCreatePage Component
 *
 * Thin wrapper for SubCategoryForm in create mode.
 * Handles API calls and data fetching.
 */

"use client";

import { useState, useEffect } from "react";
import { navigate } from "@/lib/navigation";
import { SubCategoryForm } from "./SubCategoryForm";
import { useToast } from "@/components/ui/toast";
import styled from "styled-components";

const PageContainer = styled.div`
  width: 100%;
  max-width: 1200px;
  margin: 0 auto;
`;

/**
 * SubCategoryCreatePage Component
 */
export default function SubCategoryCreatePage({ categories = [] }) {
  const { addToast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [serverErrors, setServerErrors] = useState({});

  const handleSubmit = async (formData) => {
    setIsLoading(true);
    setServerErrors({});

    try {
      const response = await fetch("/api/subcategories", {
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
          title: "Sous-catégorie créée",
          message: "La sous-catégorie a été créée avec succès",
        });
        navigate.to("/dashboard/subcategories");
      } else {
        // Error: show field-level or global error
        if (
          result.error?.code === "VALIDATION_ERROR" &&
          result.error?.details &&
          Array.isArray(result.error.details)
        ) {
          // Field-level errors from Zod
          const fieldErrors = {};
          result.error.details.forEach((detail) => {
            const field = detail.field || "global";
            fieldErrors[field] = detail.message;
          });
          setServerErrors(fieldErrors);
        } else {
          // Global error
          const errorMessage =
            result.error?.message ||
            "Une erreur est survenue lors de la création de la sous-catégorie.";
          setServerErrors({ global: errorMessage });
          addToast({
            variant: "error",
            title: "Erreur",
            message: errorMessage,
          });
        }
      }
    } catch (err) {
      console.error("Create subcategory error:", err);
      const networkError =
        "Une erreur réseau est survenue. Veuillez réessayer.";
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
      <SubCategoryForm
        mode="create"
        onSubmit={handleSubmit}
        isLoading={isLoading}
        serverErrors={serverErrors}
        categories={categories}
      />
    </PageContainer>
  );
}
