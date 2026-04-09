/**
 * SupplierPurchaseCreatePage Component
 *
 * Thin wrapper for SupplierPurchaseForm in create mode.
 * Handles API calls and data fetching.
 */

"use client";

import { useState } from "react";
import { navigate } from "@/lib/navigation";
import styled from "styled-components";
import { useToast } from "@/components/ui/toast";
import SupplierPurchaseForm from "./SupplierPurchaseForm.js";

const PageContainer = styled.div`
  width: 100%;
  max-width: 1200px;
  margin: 0 auto;
`;

/**
 * SupplierPurchaseCreatePage Component
 * @param {Object} props
 * @param {Array} props.suppliers - Suppliers array [{ id, name }]
 */
export default function SupplierPurchaseCreatePage({ suppliers = [] }) {
  const { addToast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [serverErrors, setServerErrors] = useState({});

  const handleSubmit = async (formData) => {
    setIsLoading(true);
    setServerErrors({});

    try {
      const response = await fetch("/api/finance/purchases", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(formData),
      });

      const result = await response.json();

      if (response.ok && result.status === "success") {
        // Success: show toast and redirect
        addToast({
          variant: "success",
          title: "Achat enregistré",
          message: "L'achat fournisseur a été enregistré avec succès",
        });
        navigate.to("/dashboard/finance/purchases");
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
            // detail has { field, message } format from errorFormatter
            const field = detail.field || "global";
            fieldErrors[field] = detail.message;
          });
          setServerErrors(fieldErrors);
        } else {
          // Global error
          const errorMessage =
            result.error?.message ||
            "Une erreur est survenue lors de l'enregistrement de l'achat.";
          setServerErrors({ global: errorMessage });
          addToast({
            variant: "error",
            title: "Erreur",
            message: errorMessage,
          });
        }
      }
    } catch (err) {
      console.error("Create supplier purchase error:", err);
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
      <SupplierPurchaseForm
        mode="create"
        onSubmit={handleSubmit}
        isLoading={isLoading}
        serverErrors={serverErrors}
        suppliers={suppliers}
      />
    </PageContainer>
  );
}
