/**
 * Fast Selling Client Component
 *
 * Client Component for the cashier fast selling page.
 * Handles product search, selection, and sale submission.
 */

"use client";

import { useState, useEffect, useRef } from "react";
import styled from "styled-components";
import EnhancedSearchInput from "@/components/ui/search/EnhancedSearchInput";
import {
  ProductSearchResults,
  SaleForm,
  SaleSuccessMessage,
} from "@/components/domain/sale";
import { requestInvoicePrint } from "@/lib/services/PrintService";

const PageContainer = styled.div`
  width: 100%;
  max-width: 900px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: ${(props) => props.theme.spacing.md};
  padding: ${(props) => props.theme.spacing.md};
  animation: fadeIn 0.2s ease-in-out;

  @keyframes fadeIn {
    from {
      opacity: 0;
    }
    to {
      opacity: 1;
    }
  }

  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    gap: ${(props) => props.theme.spacing.sm};
    padding: ${(props) => props.theme.spacing.sm};
    max-width: 100%;
  }
`;

const PageHeader = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${(props) => props.theme.spacing.xs};
  margin-bottom: ${(props) => props.theme.spacing.xs};

  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    margin-bottom: ${(props) => props.theme.spacing.xs};
  }
`;

const PageTitle = styled.h1`
  font-size: ${(props) => props.theme.typography.fontSize.xl};
  font-weight: ${(props) => props.theme.typography.fontWeight.bold};
  color: ${(props) => props.theme.colors.foreground};
  margin: 0;

  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    font-size: ${(props) => props.theme.typography.fontSize.lg};
  }
`;

const SearchSection = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${(props) => props.theme.spacing.sm};
  padding: 0;
  margin: 0;

  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    gap: ${(props) => props.theme.spacing.xs};
  }
`;

const ResultsSection = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${(props) => props.theme.spacing.xs};
  animation: fadeIn 0.15s ease-out;

  @keyframes fadeIn {
    from {
      opacity: 0;
    }
    to {
      opacity: 1;
    }
  }
`;

const FormSection = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0;
  padding: 0;
  margin: 0;
  animation: fadeIn 0.2s ease-out;

  @keyframes fadeIn {
    from {
      opacity: 0;
    }
    to {
      opacity: 1;
    }
  }
`;

/**
 * FastSellingClient Component
 */
export default function FastSellingClient() {
  // Search state
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);

  // Selected product state
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [sellingPrice, setSellingPrice] = useState(null);

  // Customer information (Phase 3: Support both PERSON and COMPANY)
  const [customer, setCustomer] = useState(null);

  // Legacy support (for backward compatibility)
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");

  // User role and manager override
  const [userRole, setUserRole] = useState("cashier");
  const [allowPriceOverride, setAllowPriceOverride] = useState(false);

  // TVA System: State for TVA toggle
  const [withTva, setWithTva] = useState(false);

  // Serial number for warranty products
  const [serialNumber, setSerialNumber] = useState("");

  // Submission state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);
  const [successData, setSuccessData] = useState(null); // invoiceId, invoiceNumber, totalAmount

  // Debounce timer ref
  const debounceTimerRef = useRef(null);

  // Fetch user role from session
  useEffect(() => {
    const fetchUserRole = async () => {
      try {
        const response = await fetch("/api/auth/session", {
          credentials: "include",
        });
        if (response.ok) {
          const result = await response.json();
          if (result.status === "success" && result.data?.role) {
            setUserRole(result.data.role);
          }
        }
      } catch (error) {
        console.error("Error fetching user role:", error);
        // Default to cashier on error
        setUserRole("cashier");
      }
    };
    fetchUserRole();
  }, []);

  // Optimized debounce for cashier workflow (150ms instead of 300ms)
  useEffect(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(() => {
      setDebouncedQuery(searchQuery);
    }, 150); // Faster response for cashier workflow

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [searchQuery]);

  // Search products when debounced query changes
  useEffect(() => {
    if (!debouncedQuery.trim()) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    const performSearch = async () => {
      setIsSearching(true);
      setErrorMessage(null);

      try {
        const response = await fetch(
          `/api/products/search?q=${encodeURIComponent(debouncedQuery.trim())}&limit=10`,
          {
            method: "GET",
            credentials: "include",
          }
        );

        const result = await response.json();

        if (response.ok && result.status === "success") {
          setSearchResults(result.data || []);
        } else {
          setSearchResults([]);
          // Don't show error for search - just clear results
        }
      } catch (error) {
        console.error("Search error:", error);
        setSearchResults([]);
      } finally {
        setIsSearching(false);
      }
    };

    performSearch();
  }, [debouncedQuery]);

  // Handle product selection
  const handleProductSelect = (product) => {
    // 🔒 FIFO GUARD: Check if product has FIFO stock before allowing selection
    if (!product.isSellable || product.availableFifoStock <= 0) {
      setErrorMessage(
        `Ce produit n'a pas de stock FIFO disponible (${product.availableFifoStock || 0} unités). Veuillez d'abord ajouter du stock.`
      );
      return;
    }

    setSelectedProduct(product);
    setQuantity(1);
    // 🔒 FIFO LOCKDOWN: Use priceRange only, NOT purchasePrice
    // purchasePrice is deprecated - cost comes from FIFO batches
    const suggestedPrice =
      product.priceRange?.min && product.priceRange?.max
        ? Math.round((product.priceRange.min + product.priceRange.max) / 2)
        : null;
    setSellingPrice(suggestedPrice);
    setAllowPriceOverride(false); // Reset override when selecting new product
    setWithTva(false); // Reset TVA toggle when selecting new product
    setSerialNumber(""); // Reset serial number when selecting new product
    setErrorMessage(null);
    setSuccessMessage(null);
    // Keep customer info when selecting new product (for faster workflow)
    // Keep search query and results visible to allow quick product switching
    // Only clear if user explicitly starts a new sale
  };

  // Handle sale submission
  const handleSubmit = async () => {
    if (!selectedProduct || isSubmitting) {
      return;
    }

    const productId = selectedProduct.id || selectedProduct._id;
    if (!productId) {
      setErrorMessage("Identifiant du produit manquant.");
      return;
    }

    // Validate productId format (should be MongoDB ObjectId)
    const objectIdRegex = /^[0-9a-fA-F]{24}$/;
    if (!objectIdRegex.test(productId)) {
      setErrorMessage("Identifiant du produit invalide.");
      return;
    }

    // Ensure quantity is an integer
    const quantityInt = Math.floor(Number(quantity));
    if (quantityInt !== Number(quantity) || quantityInt < 1) {
      setErrorMessage("La quantité doit être un nombre entier supérieur à 0.");
      return;
    }

    // Validate selling price
    const price = Number(sellingPrice);
    if (!price || price <= 0) {
      setErrorMessage("Le prix de vente doit être supérieur à 0.");
      return;
    }

    // Customer information is optional - invoice will be created even without customer data

    setIsSubmitting(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      // TVA System: Calculate tvaRate based on withTva toggle
      // OFF → tvaRate = 0, ON → tvaRate = 0.20 (default store TVA)
      const tvaRate = withTva ? 0.2 : 0;

      // Document System: Determine saleDocumentType based on TVA
      // Always create a document (RECEIPT or INVOICE) - customer info is optional
      // If TVA enabled → INVOICE (legal invoice with TVA)
      // If TVA disabled → RECEIPT (receipt without TVA)
      const saleDocumentType = tvaRate > 0 ? "INVOICE" : "RECEIPT";

      // Phase 3: Build customer object (prefer new customer object, fallback to legacy fields)
      let customerData = null;
      if (customer && Object.keys(customer).length > 0) {
        // Use new customer object (Phase 3)
        customerData = {
          type: customer.type || "PERSON",
          ...(customer.type === "PERSON"
            ? {
                name: customer.name?.trim() || null,
                phone: customer.phone?.trim() || null,
                email: customer.email?.trim() || null,
              }
            : {}),
          ...(customer.type === "COMPANY"
            ? {
                companyName: customer.companyName?.trim() || null,
                legalIdentifier: customer.legalIdentifier?.trim() || null,
                companyAddress: customer.companyAddress
                  ? {
                      street: customer.companyAddress.street?.trim() || null,
                      city: customer.companyAddress.city?.trim() || null,
                      postalCode:
                        customer.companyAddress.postalCode?.trim() || null,
                      country: customer.companyAddress.country?.trim() || null,
                    }
                  : null,
                contactPerson: customer.contactPerson
                  ? {
                      name: customer.contactPerson.name?.trim() || null,
                      phone: customer.contactPerson.phone?.trim() || null,
                      email: customer.contactPerson.email?.trim() || null,
                    }
                  : null,
              }
            : {}),
        };
        // Remove null/undefined values
        Object.keys(customerData).forEach((key) => {
          if (customerData[key] === null || customerData[key] === undefined) {
            delete customerData[key];
          }
        });
        if (customerData.companyAddress) {
          Object.keys(customerData.companyAddress).forEach((key) => {
            if (
              customerData.companyAddress[key] === null ||
              customerData.companyAddress[key] === undefined
            ) {
              delete customerData.companyAddress[key];
            }
          });
          if (Object.keys(customerData.companyAddress).length === 0) {
            delete customerData.companyAddress;
          }
        }
        if (customerData.contactPerson) {
          Object.keys(customerData.contactPerson).forEach((key) => {
            if (
              customerData.contactPerson[key] === null ||
              customerData.contactPerson[key] === undefined
            ) {
              delete customerData.contactPerson[key];
            }
          });
          if (Object.keys(customerData.contactPerson).length === 0) {
            delete customerData.contactPerson;
          }
        }
      } else if (customerName?.trim() && customerPhone?.trim()) {
        // Fallback to legacy fields (backward compatibility)
        customerData = {
          type: "PERSON",
          name: customerName.trim(),
          phone: customerPhone.trim(),
        };
      }

      const requestBody = {
        productId: productId,
        quantity: quantityInt,
        sellingPrice: price, // HT price (user input)
        tvaRate: tvaRate, // TVA rate: 0 or 0.20
        saleDocumentType: saleDocumentType, // Document creation decision (always RECEIPT or INVOICE)
        ...(customerData ? { customer: customerData } : {}),
        // Include allowPriceOverride only if user is manager and override is enabled
        ...(userRole === "manager" && allowPriceOverride
          ? { allowPriceOverride: true }
          : {}),
        // Include serial number for warranty products
        ...(serialNumber?.trim() ? { serialNumber: serialNumber.trim() } : {}),
      };

      // Debug logging in development (use warn for eslint compliance)
      if (process.env.NODE_ENV === "development") {
        console.warn("[DEBUG] Submitting sale:", requestBody);
      }

      const response = await fetch("/api/sales", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(requestBody),
      });

      const result = await response.json();

      if (response.ok && result.status === "success") {
        // Success - save invoice data for success message
        const productName = selectedProduct.name || "Produit";
        const successMsg = `${quantityInt} × ${productName}`;

        // Check if stock is low after sale
        const newStock = result.data?.newStock || null;
        const isLowStock = result.data?.isLowStock || false;
        let successMsgWithStock = successMsg;
        if (newStock !== null && isLowStock) {
          successMsgWithStock += ` (⚠️ Stock faible: ${newStock} unité${newStock !== 1 ? "s" : ""} restante${newStock !== 1 ? "s" : ""})`;
        }

        setSuccessMessage(successMsgWithStock);
        setSuccessData({
          invoiceId: result.data?.invoiceId || null,
          invoiceNumber: result.data?.invoiceNumber || null,
          totalAmount: result.data?.totalAmount || quantityInt * price,
          newStock: newStock,
          isLowStock: isLowStock,
        });

        // Clear form (but keep it for "new sale" button to reset)
        // Don't clear selectedProduct yet - wait for user to click "new sale"
      } else {
        // Error from API - improved error handling
        let errorMsg =
          "Une erreur est survenue lors de l'enregistrement de la vente.";

        if (result.error) {
          // Try to get specific error message
          if (result.error.message) {
            errorMsg = result.error.message;
          } else if (
            result.error.code === "VALIDATION_ERROR" &&
            result.error.details &&
            Array.isArray(result.error.details)
          ) {
            // Format validation errors
            const details = result.error.details
              .map((d) => d.message || d.path?.join("."))
              .filter(Boolean)
              .join(", ");
            errorMsg = `Erreur de validation: ${details}`;
          } else if (result.error.code) {
            errorMsg = `Erreur: ${result.error.code}`;
          }
        }

        // Debug logging in development
        if (process.env.NODE_ENV === "development") {
          console.error("Sale submission error:", {
            status: response.status,
            error: result.error,
          });
        }

        setErrorMessage(errorMsg);
      }
    } catch (error) {
      console.error("Sale submission error:", error);
      setErrorMessage("Erreur réseau. Veuillez réessayer.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle success message dismiss
  const handleDismissSuccess = () => {
    setSuccessMessage(null);
    setSuccessData(null);
    // Clear form when dismissing
    setSelectedProduct(null);
    setQuantity(1);
    setSellingPrice(null);
    setAllowPriceOverride(false);
    setWithTva(false); // Reset TVA toggle
    setSerialNumber(""); // Reset serial number
    setCustomerName("");
    setCustomerPhone("");
    setCustomer(null); // Phase 3: Clear customer object
    setSearchQuery("");
    setDebouncedQuery("");
    setSearchResults([]);
  };

  // Handle new sale (from success message)
  const handleNewSale = () => {
    setSuccessMessage(null);
    setSuccessData(null);
    // Clear form
    setSelectedProduct(null);
    setQuantity(1);
    setSellingPrice(null);
    setAllowPriceOverride(false);
    setWithTva(false); // Reset TVA toggle
    setSerialNumber(""); // Reset serial number
    setCustomerName("");
    setCustomerPhone("");
    setCustomer(null); // Phase 3: Clear customer object
    setSearchQuery("");
    setDebouncedQuery("");
    setSearchResults([]);
    // Focus search input (will be handled by autoFocus)
  };

  // Handle print invoice
  const handlePrintInvoice = async (invoiceId) => {
    if (!invoiceId) return;

    try {
      const result = await requestInvoicePrint(invoiceId);
      if (!result.success) {
        alert(`❌ ${result.error}`);
      }
    } catch (error) {
      console.error("Error printing:", error);
      alert("❌ Erreur lors de l'impression. Veuillez réessayer.");
    }
  };

  return (
    <PageContainer>
      <PageHeader>
        <PageTitle>Vente rapide</PageTitle>
      </PageHeader>

      <SearchSection>
        <EnhancedSearchInput
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          isLoading={isSearching}
          onClear={() => {
            setSearchQuery("");
            setDebouncedQuery("");
            setSearchResults([]);
          }}
          placeholder="Rechercher un produit par nom ou marque..."
          label="Recherche de produit"
          autoFocus
        />
      </SearchSection>

      {searchQuery && !selectedProduct && (
        <ResultsSection>
          <ProductSearchResults
            products={searchResults}
            onSelect={handleProductSelect}
            isLoading={isSearching}
            query={searchQuery}
          />
        </ResultsSection>
      )}

      {selectedProduct && (
        <FormSection>
          <SaleForm
            product={selectedProduct}
            quantity={quantity}
            sellingPrice={sellingPrice}
            onQuantityChange={setQuantity}
            onPriceChange={setSellingPrice}
            customerName={customerName}
            onCustomerNameChange={setCustomerName}
            customerPhone={customerPhone}
            onCustomerPhoneChange={setCustomerPhone}
            customer={customer}
            onCustomerChange={setCustomer}
            onSubmit={handleSubmit}
            isLoading={isSubmitting}
            error={errorMessage}
            userRole={userRole}
            allowPriceOverride={allowPriceOverride}
            onAllowPriceOverrideChange={setAllowPriceOverride}
            withTva={withTva}
            onWithTvaChange={setWithTva}
            serialNumber={serialNumber}
            onSerialNumberChange={setSerialNumber}
          />
        </FormSection>
      )}

      {successMessage && successData && (
        <SaleSuccessMessage
          message={successMessage}
          onDismiss={handleDismissSuccess}
          invoiceNumber={successData.invoiceNumber}
          totalAmount={successData.totalAmount}
          invoiceId={successData.invoiceId}
          onPrintInvoice={handlePrintInvoice}
          onNewSale={handleNewSale}
        />
      )}
    </PageContainer>
  );
}
