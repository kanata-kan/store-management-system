/**
 * SupplierPurchasesPageClient
 *
 * Client component for supplier purchases page.
 * Handles interactions, modals, and data fetching.
 */

"use client";

import { useState, useEffect, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { navigate } from "@/lib/navigation";
import Link from "next/link";
import styled from "styled-components";
import { Button, AppIcon, FormField, Input, Select } from "@/components/ui";
import SupplierPurchaseSummary from "@/components/domain/supplierPurchase/SupplierPurchaseSummary.js";
import SupplierPurchaseTable from "@/components/domain/supplierPurchase/SupplierPurchaseTable.js";
import DeleteConfirmationModal from "@/components/ui/delete-confirmation-modal";
import { Pagination } from "@/components/ui";
import DatePicker from "@/components/ui/datepicker/DatePicker.js";
import { startOfDay, endOfDay, format } from "date-fns";

const PageContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${(props) => props.theme.spacing.xl};
`;

const PageHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: ${(props) => props.theme.spacing.md};
`;

const PageTitle = styled.h1`
  font-size: ${(props) => props.theme.typography.fontSize["3xl"]};
  font-weight: ${(props) =>
    props.theme.typography.variants.pageTitle.fontWeight};
  color: ${(props) => props.theme.colors.foreground};
  margin: 0;
`;

const FiltersSection = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${(props) => props.theme.spacing.md};
  padding: ${(props) => props.theme.spacing.lg};
  background: ${(props) => props.theme.colors.surface};
  border: 1px solid ${(props) => props.theme.colors.border};
  border-radius: ${(props) => props.theme.borderRadius.lg};
`;

const FiltersRow = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: ${(props) => props.theme.spacing.md};
`;

const ModalOverlay = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: ${(props) => props.theme.spacing.lg};
`;

const ModalContent = styled.div`
  background: ${(props) => props.theme.colors.surface};
  border-radius: ${(props) => props.theme.borderRadius.lg};
  padding: ${(props) => props.theme.spacing.xl};
  max-width: 600px;
  width: 100%;
  max-height: 90vh;
  overflow-y: auto;
`;

const ModalHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: ${(props) => props.theme.spacing.lg};
`;

const ModalTitle = styled.h2`
  font-size: ${(props) => props.theme.typography.fontSize["2xl"]};
  font-weight: ${(props) => props.theme.typography.fontWeight.bold};
  color: ${(props) => props.theme.colors.foreground};
  margin: 0;
`;

export default function SupplierPurchasesPageClient({
  initialPurchases = [],
  initialSummary = null,
  initialPagination = null,
  suppliers: initialSuppliers = [],
  currentFilters = {},
}) {
  const searchParams = useSearchParams();
  const [purchases, setPurchases] = useState(initialPurchases);
  const [summary, setSummary] = useState(initialSummary);
  const [pagination, setPagination] = useState(initialPagination);
  const [suppliers, setSuppliers] = useState(initialSuppliers);
  const [isLoading, setIsLoading] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedPurchase, setSelectedPurchase] = useState(null);
  const [deleteModal, setDeleteModal] = useState(null);
  const [filters, setFilters] = useState({
    supplier: currentFilters.supplier || "",
    startDate: currentFilters.startDate || "",
    endDate: currentFilters.endDate || "",
    minAmount: currentFilters.minAmount || "",
    maxAmount: currentFilters.maxAmount || "",
    search: currentFilters.search || "",
  });

  // Fetch suppliers if not provided or empty - same method as /dashboard/suppliers
  useEffect(() => {
    // Set initial suppliers
    if (initialSuppliers.length > 0) {
      setSuppliers(initialSuppliers);
    }

    const fetchSuppliers = async () => {
      // Only fetch if suppliers list is empty (both state and initial)
      if (suppliers.length === 0 && initialSuppliers.length === 0) {
        try {
          // Use EXACT same API endpoint as /dashboard/suppliers with pagination
          const suppliersApiUrl =
            "/api/suppliers?page=1&limit=1000&sortBy=name&sortOrder=asc";
          const response = await fetch(suppliersApiUrl, {
            credentials: "include",
          });

          if (response.ok) {
            const data = await response.json();

            if (data.status === "success") {
              // Handle both array and object responses (same as /dashboard/suppliers)
              let suppliersList = [];
              if (Array.isArray(data.data)) {
                suppliersList = data.data;
              } else if (typeof data.data === "object" && data.data !== null) {
                suppliersList = [data.data];
              }

              setSuppliers(suppliersList);
            }
          }
        } catch (error) {
          // Silent error - suppliers will remain empty
        }
      }
    };

    fetchSuppliers();
  }, []); // Only run once on mount

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (filters.supplier) params.set("supplier", filters.supplier);
      if (filters.startDate) params.set("startDate", filters.startDate);
      if (filters.endDate) params.set("endDate", filters.endDate);
      if (filters.minAmount) params.set("minAmount", filters.minAmount);
      if (filters.maxAmount) params.set("maxAmount", filters.maxAmount);
      if (filters.search) params.set("search", filters.search);
      params.set("page", searchParams.get("page") || "1");
      params.set("limit", searchParams.get("limit") || "20");
      params.set("sortBy", searchParams.get("sortBy") || "purchaseDate");
      params.set("sortOrder", searchParams.get("sortOrder") || "desc");

      const [purchasesRes, summaryRes] = await Promise.all([
        fetch(`/api/finance/purchases?${params.toString()}`, {
          credentials: "include", // Include cookies for authentication
        }),
        fetch(`/api/finance/purchases/summary?${params.toString()}`, {
          credentials: "include", // Include cookies for authentication
        }),
      ]);

      // Check if responses are ok
      if (!purchasesRes.ok) {
        console.error(
          "Purchases API error:",
          purchasesRes.status,
          purchasesRes.statusText
        );
        setPurchases([]);
        setPagination(null);
      } else {
        const purchasesData = await purchasesRes.json();
        if (purchasesData.status === "success") {
          setPurchases(purchasesData.data || []);
          setPagination(purchasesData.meta?.pagination || null);
        } else {
          console.error("Purchases API returned error:", purchasesData.error);
          setPurchases([]);
          setPagination(null);
        }
      }

      if (!summaryRes.ok) {
        console.error(
          "Summary API error:",
          summaryRes.status,
          summaryRes.statusText
        );
        setSummary(null);
      } else {
        const summaryData = await summaryRes.json();
        if (summaryData.status === "success") {
          setSummary(summaryData.data || null);
        } else {
          console.error("Summary API returned error:", summaryData.error);
          setSummary(null);
        }
      }
    } catch (error) {
      console.error("Error fetching data:", error);
      setPurchases([]);
      setSummary(null);
      setPagination(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [searchParams, filters]);

  const handleFilterChange = (field, value) => {
    setFilters((prev) => ({ ...prev, [field]: value }));
  };

  const handleApplyFilters = () => {
    navigate.updateParams({
      ...Object.fromEntries(
        Object.entries(filters).map(([k, v]) => [k, v || null])
      ),
      page: "1",
    });
  };

  const handleResetFilters = () => {
    setFilters({
      supplier: "",
      startDate: "",
      endDate: "",
      minAmount: "",
      maxAmount: "",
      search: "",
    });
    navigate.to("/dashboard/finance/purchases");
  };

  const handleEdit = (purchase) => {
    // Navigate to edit page (to be implemented)
    navigate.to(
      `/dashboard/finance/purchases/${purchase.id || purchase._id}/edit`
    );
  };

  const handleView = (purchase) => {
    setSelectedPurchase(purchase);
    setShowViewModal(true);
  };

  const handleDelete = (purchase) => {
    setDeleteModal({
      id: purchase.id || purchase._id,
      name: `Achat du ${format(new Date(purchase.purchaseDate), "dd/MM/yyyy")} - ${purchase.supplierName || "N/A"}`,
    });
  };

  const handleFormSubmit = async (data) => {
    try {
      const url = selectedPurchase
        ? `/api/finance/purchases/${selectedPurchase.id || selectedPurchase._id}`
        : "/api/finance/purchases";
      const method = selectedPurchase ? "PUT" : "POST";

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include", // Include cookies for authentication
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(
          errorData.error?.message ||
            `HTTP ${response.status}: ${response.statusText}`
        );
      }

      const result = await response.json();

      if (result.status === "success") {
        setShowFormModal(false);
        setSelectedPurchase(null);
        fetchData();
        navigate.refresh();
      } else {
        alert(result.error?.message || "Une erreur est survenue");
      }
    } catch (error) {
      console.error("Error submitting form:", error);
      alert(
        error.message || "Une erreur est survenue lors de l'enregistrement"
      );
    }
  };

  const handleDeleteSuccess = () => {
    setDeleteModal(null);
    fetchData();
    navigate.refresh();
  };

  const currentSortBy = searchParams.get("sortBy") || "purchaseDate";
  const currentSortOrder = searchParams.get("sortOrder") || "desc";

  return (
    <PageContainer>
      <PageHeader>
        <PageTitle>Achats Fournisseurs</PageTitle>
        <Button
          variant="primary"
          size="md"
          as={Link}
          href="/dashboard/finance/purchases/new"
        >
          <AppIcon name="add" size="sm" color="surface" />
          Nouvel Achat
        </Button>
      </PageHeader>

      <SupplierPurchaseSummary summary={summary} isLoading={isLoading} />

      <FiltersSection>
        <FiltersRow>
          <FormField label="Fournisseur">
            <Select
              value={filters.supplier}
              onChange={(e) => handleFilterChange("supplier", e.target.value)}
              disabled={suppliers.length === 0}
              options={suppliers.map((supplier) => ({
                value: supplier.id || supplier._id?.toString() || supplier._id,
                label: supplier.name || "Sans nom",
              }))}
              placeholder={
                suppliers.length === 0
                  ? "Chargement des fournisseurs..."
                  : "Tous les fournisseurs"
              }
            />
          </FormField>

          <FormField label="Date de début">
            <DatePicker
              id="startDate"
              value={filters.startDate || ""}
              onChange={(e) => handleFilterChange("startDate", e.target.value)}
              placeholder="Date de début"
            />
          </FormField>

          <FormField label="Date de fin">
            <DatePicker
              id="endDate"
              value={filters.endDate || ""}
              onChange={(e) => handleFilterChange("endDate", e.target.value)}
              placeholder="Date de fin"
            />
          </FormField>

          <FormField label="Montant min">
            <Input
              type="number"
              step="0.01"
              value={filters.minAmount}
              onChange={(e) => handleFilterChange("minAmount", e.target.value)}
              placeholder="Min"
            />
          </FormField>

          <FormField label="Montant max">
            <Input
              type="number"
              step="0.01"
              value={filters.maxAmount}
              onChange={(e) => handleFilterChange("maxAmount", e.target.value)}
              placeholder="Max"
            />
          </FormField>

          <FormField label="Recherche">
            <Input
              type="text"
              value={filters.search}
              onChange={(e) => handleFilterChange("search", e.target.value)}
              placeholder="Rechercher dans les notes..."
            />
          </FormField>
        </FiltersRow>

        <div style={{ display: "flex", gap: "1rem" }}>
          <Button variant="primary" onClick={handleApplyFilters}>
            Appliquer les filtres
          </Button>
          <Button variant="secondary" onClick={handleResetFilters}>
            Réinitialiser
          </Button>
        </div>
      </FiltersSection>

      <SupplierPurchaseTable
        purchases={purchases}
        currentSortBy={currentSortBy}
        currentSortOrder={currentSortOrder}
        onEdit={handleEdit}
        onDelete={handleDelete}
        onView={handleView}
      />

      {pagination && pagination.totalPages > 1 && (
        <Pagination
          currentPage={pagination.page}
          totalPages={pagination.totalPages}
          baseUrl="/dashboard/finance/purchases"
          searchParams={Object.fromEntries(searchParams.entries())}
        />
      )}

      {showViewModal && selectedPurchase && (
        <ModalOverlay onClick={() => setShowViewModal(false)}>
          <ModalContent onClick={(e) => e.stopPropagation()}>
            <ModalHeader>
              <ModalTitle>Détails de l'achat</ModalTitle>
              <Button variant="ghost" onClick={() => setShowViewModal(false)}>
                <AppIcon name="close" size="sm" />
              </Button>
            </ModalHeader>
            <div>
              <p>
                <strong>Fournisseur:</strong>{" "}
                {selectedPurchase.supplierName || "N/A"}
              </p>
              <p>
                <strong>Montant:</strong>{" "}
                {new Intl.NumberFormat("fr-FR", {
                  style: "currency",
                  currency: "MAD",
                }).format(selectedPurchase.totalAmount || 0)}
              </p>
              <p>
                <strong>Produits:</strong>{" "}
                {selectedPurchase.productCount !== null
                  ? selectedPurchase.productCount
                  : "—"}
              </p>
              <p>
                <strong>Date:</strong>{" "}
                {format(new Date(selectedPurchase.purchaseDate), "dd/MM/yyyy")}
              </p>
              {selectedPurchase.notes && (
                <p>
                  <strong>Notes:</strong> {selectedPurchase.notes}
                </p>
              )}
            </div>
          </ModalContent>
        </ModalOverlay>
      )}

      {deleteModal && (
        <DeleteConfirmationModal
          entityId={deleteModal.id}
          entityName={deleteModal.name}
          entityType="achat"
          onSuccess={handleDeleteSuccess}
          onCancel={() => setDeleteModal(null)}
          deleteUrl={`/api/finance/purchases/${deleteModal.id}`}
        />
      )}
    </PageContainer>
  );
}
