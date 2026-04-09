/**
 * OrderClient Component
 *
 * Main container component for order creation.
 * Manages order state, API calls, and coordinates child components.
 */

"use client";

import { useState, useEffect } from "react";
import styled from "styled-components";
import ProductSearchSection from "@/components/domain/order/ProductSearchSection";
import OrderItemsList from "@/components/domain/order/OrderItemsList";
import OrderSummary from "@/components/domain/order/OrderSummary";
import OrderMessages from "@/components/domain/order/OrderMessages";
import { SaleSuccessMessage } from "@/components/domain/sale";
import { Switch } from "@/components/ui/switch";
import OrderListClient from "./OrderListClient.js";
import { CustomerSection } from "@/components/customer";
import { requestInvoicePrint } from "@/lib/services/PrintService"; // Phase 3: Customer components

// POS Full-Screen Wrapper: Adapts to both cashier and dashboard layouts
// Uses 100% width to respect parent container (works with sidebar)
const POSFullScreenWrapper = styled.div`
  position: relative;
  width: 100%;
  min-height: calc(
    100vh - var(--env-banner-height, 0px) - 64px - 48px
  ); /* Full height minus header & nav */
  overflow: hidden;
  background: ${(props) => props.theme.colors.background};

  /* CTA now inside summary panel - no footer needed */
  padding-bottom: 0;

  display: flex;
  flex-direction: column;

  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    padding-bottom: 64px; /* Bottom nav only */
    min-height: calc(
      100vh - var(--env-banner-height, 0px) - 64px - 48px - 64px
    );
  }
`;

// POS-optimized container: full-width with controlled padding
// Exception to default max-width due to content density
const OrderContainer = styled.div`
  width: 100%;
  max-width: 100%; /* Full-width for POS efficiency */
  margin: 0 auto;
  padding: ${(props) => props.theme.spacing.xs}
    ${(props) => props.theme.spacing.lg};
  display: flex;
  flex-direction: column;
  gap: ${(props) => props.theme.spacing.xs};
  min-height: 0;
  flex: 1; /* Take remaining space in wrapper */
  overflow: hidden;
  box-sizing: border-box;

  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    padding: ${(props) => props.theme.spacing.xs}
      ${(props) => props.theme.spacing.sm};
  }
`;

// POS: Slim operational header - 48-56px height target
const OrderHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: ${(props) => props.theme.spacing.sm};
  padding: ${(props) => props.theme.spacing.xs} 0;
  flex-shrink: 0;
  min-height: 48px;
  max-height: 56px;

  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    flex-direction: row;
    align-items: center;
    gap: ${(props) => props.theme.spacing.xs};
  }
`;

const OrderTitle = styled.h1`
  font-size: ${(props) => props.theme.typography.fontSize.base};
  font-weight: ${(props) => props.theme.typography.fontWeight.semibold};
  color: ${(props) => props.theme.colors.foreground};
  margin: 0;

  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    font-size: ${(props) => props.theme.typography.fontSize.sm};
  }
`;

const OrderStatus = styled.div`
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  font-weight: ${(props) => props.theme.typography.fontWeight.medium};
  color: ${(props) => props.theme.colors.foregroundSecondary};

  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    font-size: ${(props) => props.theme.typography.fontSize.xs};
  }
`;

// POS: Compact section title
const SectionTitle = styled.h2`
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  font-weight: ${(props) => props.theme.typography.fontWeight.semibold};
  color: ${(props) => props.theme.colors.foreground};
  margin: 0 0 ${(props) => props.theme.spacing.xs} 0;
  text-transform: uppercase;
  letter-spacing: 0.05em;
`;

// POS: Compact sticky search - 48-56px height, optimized for fast typing
const SearchSection = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0;
  padding: ${(props) => props.theme.spacing.xs} 0;
  background: ${(props) => props.theme.colors.surface};
  border-bottom: 1px solid ${(props) => props.theme.colors.border};
  flex-shrink: 0;
  z-index: 10;
  min-height: 48px;
  max-height: 56px;
`;

// POS: Two-column layout - Cart (left, scrollable) + Summary (right, sticky)
// Takes remaining space after header and search
const CartAndSummaryLayout = styled.div`
  display: grid;
  grid-template-columns: 1.6fr 1fr;
  gap: ${(props) => props.theme.spacing.md};
  align-items: start;
  min-width: 0;
  width: 100%;
  flex: 1;
  min-height: 0;
  overflow: hidden;

  @media (max-width: ${(props) => props.theme.breakpoints.lg}) {
    grid-template-columns: 1.4fr 1fr;
    gap: ${(props) => props.theme.spacing.sm};
  }

  @media (max-width: ${(props) => props.theme.breakpoints.md}) {
    grid-template-columns: 1fr;
    gap: ${(props) => props.theme.spacing.md};
  }

  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    gap: ${(props) => props.theme.spacing.sm};
  }
`;

// POS: Scrollable cart section - internal scroll only, takes remaining height
const CartSection = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${(props) => props.theme.spacing.xs};
  min-width: 0;
  min-height: 0;
  height: 100%;
  overflow-y: auto;
  overflow-x: hidden;
  padding-right: ${(props) => props.theme.spacing.xs};

  &::-webkit-scrollbar {
    width: 6px;
  }

  &::-webkit-scrollbar-track {
    background: ${(props) => props.theme.colors.elevation2};
    border-radius: ${(props) => props.theme.borderRadius.sm};
  }

  &::-webkit-scrollbar-thumb {
    background: ${(props) => props.theme.colors.mutedLight};
    border-radius: ${(props) => props.theme.borderRadius.sm};

    &:hover {
      background: ${(props) => props.theme.colors.muted};
    }
  }
`;

// POS: Summary column - scrollable if needed (for customer info)
const SummaryColumn = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${(props) => props.theme.spacing.sm};
  min-width: 0;
  width: 100%;
  min-height: 0;
  height: 100%;
  overflow-y: auto;
  overflow-x: hidden;

  &::-webkit-scrollbar {
    width: 6px;
  }

  &::-webkit-scrollbar-track {
    background: ${(props) => props.theme.colors.elevation2};
    border-radius: ${(props) => props.theme.borderRadius.sm};
  }

  &::-webkit-scrollbar-thumb {
    background: ${(props) => props.theme.colors.mutedLight};
    border-radius: ${(props) => props.theme.borderRadius.sm};
  }
`;

// Summary box - contains all totals, integrated with options
const SummaryBox = styled.div`
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: ${(props) => props.theme.spacing.sm};
`;

// Options section - integrated within summary, no separate card
const OptionsSection = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${(props) => props.theme.spacing.xs};
  padding-top: ${(props) => props.theme.spacing.sm};
  border-top: 1px solid ${(props) => props.theme.colors.border};
  min-width: 0;
  width: 100%;
`;

const OptionsSectionTitle = styled.h3`
  font-size: ${(props) => props.theme.typography.fontSize.xs};
  font-weight: ${(props) => props.theme.typography.fontWeight.semibold};
  color: ${(props) => props.theme.colors.foregroundSecondary};
  margin: 0 0 ${(props) => props.theme.spacing.xs} 0;
  text-transform: uppercase;
  letter-spacing: 0.05em;
`;

// Customer info wrapper - shown only when TVA enabled, visually grouped in summary
const CustomerInfoWrapper = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${(props) => props.theme.spacing.xs};
  margin-top: ${(props) => props.theme.spacing.xs};
  padding-top: ${(props) => props.theme.spacing.xs};
  border-top: 1px solid ${(props) => props.theme.colors.border};
  min-width: 0;
  width: 100%;
`;

const TvaToggleSection = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: ${(props) => props.theme.spacing.sm};
  padding: ${(props) => props.theme.spacing.sm};
  background: ${(props) => props.theme.colors.elevation2};
  border: 1px solid ${(props) => props.theme.colors.border};
  border-radius: ${(props) => props.theme.borderRadius.sm};

  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    padding: ${(props) => props.theme.spacing.xs};
  }
`;

const TvaToggleLabel = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${(props) => props.theme.spacing.xs};
  flex: 1;
`;

const TvaToggleTitle = styled.span`
  font-weight: ${(props) => props.theme.typography.fontWeight.medium};
  color: ${(props) => props.theme.colors.foreground};
  font-size: ${(props) => props.theme.typography.fontSize.xs};
`;

const TvaToggleDescription = styled.span`
  font-size: 10px;
  color: ${(props) => props.theme.colors.foregroundSecondary};
  line-height: 1.3;
`;

// POS: Primary CTA section - inside sticky summary panel
const CTASection = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${(props) => props.theme.spacing.xs};
  padding-top: ${(props) => props.theme.spacing.sm};
  border-top: 2px solid ${(props) => props.theme.colors.border};
  margin-top: ${(props) => props.theme.spacing.sm};
`;

const PrimaryCTAButton = styled.button`
  width: 100%;
  padding: ${(props) => props.theme.spacing.sm}
    ${(props) => props.theme.spacing.md};
  background: ${(props) => props.theme.colors.primary};
  color: ${(props) => props.theme.colors.primaryForeground};
  border: none;
  border-radius: ${(props) => props.theme.borderRadius.md};
  font-size: ${(props) => props.theme.typography.fontSize.base};
  font-weight: ${(props) => props.theme.typography.fontWeight.semibold};
  cursor: pointer;
  transition: all 0.2s ease;
  min-height: 48px;

  &:hover:not(:disabled) {
    background: ${(props) => props.theme.colors.primaryHover};
    transform: translateY(-1px);
    box-shadow: ${(props) => props.theme.shadows.md};
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;

const SecondaryCTAButton = styled.button`
  width: 100%;
  padding: ${(props) => props.theme.spacing.xs}
    ${(props) => props.theme.spacing.md};
  background: transparent;
  color: ${(props) => props.theme.colors.foregroundSecondary};
  border: 1px solid ${(props) => props.theme.colors.border};
  border-radius: ${(props) => props.theme.borderRadius.sm};
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  font-weight: ${(props) => props.theme.typography.fontWeight.medium};
  cursor: pointer;
  transition: all 0.2s ease;
  min-height: 36px;

  &:hover:not(:disabled) {
    background: ${(props) => props.theme.colors.elevation2};
    border-color: ${(props) => props.theme.colors.foregroundSecondary};
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;

const PriceOverrideSection = styled.div`
  display: flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.md};
  padding: ${(props) => props.theme.spacing.md}
    ${(props) => props.theme.spacing.lg};
  min-height: 52px;
  background-color: ${(props) => props.theme.colors.warningLight};
  border: 1px solid ${(props) => props.theme.colors.warning};
  border-radius: ${(props) => props.theme.borderRadius.md};
`;

const PriceOverrideCheckbox = styled.input`
  width: 18px;
  height: 18px;
  cursor: pointer;
`;

const PriceOverrideLabel = styled.label`
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  color: ${(props) => props.theme.colors.foreground};
  cursor: pointer;
`;

// POS: Compact tabs - minimal space for operational mode
const TabContainer = styled.div`
  display: flex;
  gap: ${(props) => props.theme.spacing.xs};
  margin-bottom: ${(props) => props.theme.spacing.xs};
  padding: ${(props) => props.theme.spacing.xs};
  background: ${(props) => props.theme.colors.elevation2};
  border-radius: ${(props) => props.theme.borderRadius.sm};
  border: 1px solid ${(props) => props.theme.colors.border};
  flex-shrink: 0;

  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    gap: ${(props) => props.theme.spacing.xs};
    padding: ${(props) => props.theme.spacing.xs};
  }
`;

const Tab = styled.button`
  flex: 1;
  padding: ${(props) => props.theme.spacing.xs}
    ${(props) => props.theme.spacing.sm};
  background: ${(props) =>
    props.$active ? props.theme.colors.primary : "transparent"};
  border: none;
  border-radius: ${(props) => props.theme.borderRadius.sm};
  color: ${(props) =>
    props.$active
      ? props.theme.colors.surface
      : props.theme.colors.foregroundSecondary};
  font-size: ${(props) => props.theme.typography.fontSize.xs};
  font-weight: ${(props) => props.theme.typography.fontWeight.medium};
  cursor: pointer;
  transition: all ${(props) => props.theme.motion.duration.normal}
    ${(props) => props.theme.motion.easing.easeInOut};
  text-transform: uppercase;
  letter-spacing: 0.05em;

  &:hover {
    color: ${(props) =>
      props.$active ? props.theme.colors.surface : props.theme.colors.primary};
    background: ${(props) =>
      props.$active
        ? `linear-gradient(135deg, ${props.theme.colors.primaryHover} 0%, ${props.theme.colors.primary} 100%)`
        : props.theme.colors.primaryLight + "30"};
    transform: translateY(-2px);
    box-shadow: ${(props) => props.theme.shadows.md};
  }

  &:active {
    transform: translateY(0);
  }

  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    padding: ${(props) => props.theme.spacing.md}
      ${(props) => props.theme.spacing.lg};
    font-size: ${(props) => props.theme.typography.fontSize.sm};
  }
`;

/**
 * OrderClient Component
 * Main container for order creation UI (Phase 5.1: Added order viewing capability)
 */
export default function OrderClient() {
  // View mode: "create" | "list"
  const [viewMode, setViewMode] = useState("create");

  // UI State: "EMPTY" | "IN_PROGRESS" | "SUBMITTING" | "CONFIRMED" | "ERROR"
  const [uiState, setUiState] = useState("EMPTY");

  // Cart items: { productId, product, quantity, priceHT, tvaRate }
  const [cartItems, setCartItems] = useState([]);

  // Phase 3: Customer info (support PERSON and COMPANY)
  const [customerType, setCustomerType] = useState("PERSON");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [legalIdentifier, setLegalIdentifier] = useState("");
  const [companyAddress, setCompanyAddress] = useState({
    street: "",
    city: "",
    postalCode: "",
    country: "",
  });
  const [contactPerson, setContactPerson] = useState({
    name: "",
    phone: "",
    email: "",
  });

  // TVA System: Single toggle for entire order (like Vente rapide)
  const [withTva, setWithTva] = useState(false);

  // Load cart from localStorage on mount
  // Note: We only restore customer info and TVA setting
  // Cart items are not restored because we need full product data from API
  useEffect(() => {
    try {
      const savedCustomerName = localStorage.getItem("orderCustomerName");
      const savedCustomerPhone = localStorage.getItem("orderCustomerPhone");
      const savedWithTva = localStorage.getItem("orderWithTva");
      // Phase 3: Load new customer fields
      const savedCustomerType = localStorage.getItem("orderCustomerType");
      const savedCompanyName = localStorage.getItem("orderCompanyName");
      const savedLegalIdentifier = localStorage.getItem("orderLegalIdentifier");

      if (savedCustomerName) {
        setCustomerName(savedCustomerName);
      }

      if (savedCustomerPhone) {
        setCustomerPhone(savedCustomerPhone);
      }

      if (savedWithTva === "true") {
        setWithTva(true);
      }

      // Phase 3: Restore customer type and company fields
      if (savedCustomerType === "COMPANY" || savedCustomerType === "PERSON") {
        setCustomerType(savedCustomerType);
      }
      if (savedCompanyName) {
        setCompanyName(savedCompanyName);
      }
      if (savedLegalIdentifier) {
        setLegalIdentifier(savedLegalIdentifier);
      }
    } catch (error) {
      console.error("Failed to load from localStorage:", error);
    }
  }, []);

  // Note: We don't save cart items to localStorage because:
  // 1. Product data is complex and large
  // 2. Products might change (price, stock, etc.)
  // 3. Better UX: user starts fresh but keeps customer info

  // Save customer info to localStorage
  useEffect(() => {
    try {
      if (customerName) {
        localStorage.setItem("orderCustomerName", customerName);
      } else {
        localStorage.removeItem("orderCustomerName");
      }
    } catch (error) {
      console.error("Failed to save customer name:", error);
    }
  }, [customerName]);

  useEffect(() => {
    try {
      if (customerPhone) {
        localStorage.setItem("orderCustomerPhone", customerPhone);
      } else {
        localStorage.removeItem("orderCustomerPhone");
      }
    } catch (error) {
      console.error("Failed to save customer phone:", error);
    }
  }, [customerPhone]);

  useEffect(() => {
    try {
      localStorage.setItem("orderWithTva", withTva ? "true" : "false");
    } catch (error) {
      console.error("Failed to save TVA setting:", error);
    }
  }, [withTva]);

  // Phase 3: Save customer type to localStorage
  useEffect(() => {
    try {
      if (customerType === "COMPANY" || customerType === "PERSON") {
        localStorage.setItem("orderCustomerType", customerType);
      } else {
        localStorage.removeItem("orderCustomerType");
      }
    } catch (error) {
      console.error("Failed to save customer type:", error);
    }
  }, [customerType]);

  // Phase 3: Save company name to localStorage
  useEffect(() => {
    try {
      if (companyName) {
        localStorage.setItem("orderCompanyName", companyName);
      } else {
        localStorage.removeItem("orderCompanyName");
      }
    } catch (error) {
      console.error("Failed to save company name:", error);
    }
  }, [companyName]);

  // Phase 3: Save legal identifier to localStorage
  useEffect(() => {
    try {
      if (legalIdentifier) {
        localStorage.setItem("orderLegalIdentifier", legalIdentifier);
      } else {
        localStorage.removeItem("orderLegalIdentifier");
      }
    } catch (error) {
      console.error("Failed to save legal identifier:", error);
    }
  }, [legalIdentifier]);

  // Price override (manager only)
  const [allowPriceOverride, setAllowPriceOverride] = useState(false);

  // User role
  const [userRole, setUserRole] = useState("cashier");

  // Error and success messages
  const [errorMessage, setErrorMessage] = useState(null);
  const [errorDetails, setErrorDetails] = useState(null);
  const [successData, setSuccessData] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);

  // Load user session on mount
  useEffect(() => {
    const loadUserSession = async () => {
      try {
        const response = await fetch("/api/auth/session", {
          method: "GET",
          credentials: "include",
        });

        const result = await response.json();

        if (response.ok && result.status === "success") {
          setUserRole(result.data?.role || "cashier");
        }
      } catch (error) {
        console.error("Failed to load user session:", error);
      }
    };

    loadUserSession();
  }, []);

  // Handle product selection (improved UX: one-click add)
  const handleProductSelect = (product) => {
    const productId = product._id || product.id;
    if (!productId) {
      return;
    }

    // 🔒 FIFO GUARD: Check if product has FIFO stock before allowing selection
    if (!product.isSellable || product.availableFifoStock <= 0) {
      setErrorMessage(
        `${product.displayName || product.name}: Pas de stock FIFO disponible (${product.availableFifoStock || 0} unités). Ajoutez du stock d'abord.`
      );
      return;
    }

    // Check if product already in cart
    const existingItemIndex = cartItems.findIndex(
      (item) => (item.product?._id || item.product?.id) === productId
    );

    if (existingItemIndex >= 0) {
      // Increment quantity if product already in cart
      // 🔒 FIFO GUARD: Check if we have enough FIFO stock for increment
      const currentQty = cartItems[existingItemIndex].quantity;
      if (currentQty + 1 > product.availableFifoStock) {
        setErrorMessage(
          `${product.displayName || product.name}: Stock FIFO insuffisant. Maximum: ${product.availableFifoStock} unités.`
        );
        return;
      }
      const updatedItems = [...cartItems];
      updatedItems[existingItemIndex].quantity += 1;
      setCartItems(updatedItems);
    } else {
      // Add new product to cart
      // 🔒 FIFO LOCKDOWN: Use priceRange only, NOT purchasePrice
      // purchasePrice is deprecated - cost comes from FIFO batches
      let suggestedPrice = 0;
      if (product.priceRange?.min && product.priceRange?.max) {
        suggestedPrice = Math.round(
          (product.priceRange.min + product.priceRange.max) / 2
        );
      } else {
        // Fallback: if no priceRange, set to 1 (minimum valid price)
        // User must enter price manually
        suggestedPrice = 1;
      }

      const newItem = {
        productId: productId,
        product: product,
        quantity: 1,
        priceHT: suggestedPrice,
        tvaRate: withTva ? 0.2 : 0, // Use global TVA toggle
      };

      setCartItems([...cartItems, newItem]);
    }

    // Update UI state
    if (uiState === "EMPTY") {
      setUiState("IN_PROGRESS");
    }

    // Clear any previous errors
    setErrorMessage(null);
    setErrorDetails(null);
  };

  // Handle quantity change
  const handleQuantityChange = (itemIndex, quantity) => {
    if (quantity < 1) {
      return;
    }

    const updatedItems = [...cartItems];
    updatedItems[itemIndex].quantity = quantity;
    setCartItems(updatedItems);
  };

  // Handle price change
  const handlePriceChange = (itemIndex, price) => {
    if (price < 0) {
      return;
    }

    const updatedItems = [...cartItems];
    updatedItems[itemIndex].priceHT = price;
    setCartItems(updatedItems);
  };

  // Handle TVA toggle change (applies to all items)
  const handleTvaToggleChange = (checked) => {
    setWithTva(checked);
    // Apply TVA to all items
    const updatedItems = cartItems.map((item) => ({
      ...item,
      tvaRate: checked ? 0.2 : 0,
    }));
    setCartItems(updatedItems);
  };

  // Handle serial number change (for warranty products)
  const handleSerialNumberChange = (itemIndex, serialNumber) => {
    const updatedItems = [...cartItems];
    updatedItems[itemIndex].serialNumber = serialNumber;
    setCartItems(updatedItems);
  };

  // Handle remove item
  const handleRemoveItem = (itemIndex) => {
    const updatedItems = cartItems.filter((_, index) => index !== itemIndex);
    setCartItems(updatedItems);

    if (updatedItems.length === 0) {
      setUiState("EMPTY");
    }
  };

  // Handle clear cart
  const handleClearCart = () => {
    setCartItems([]);
    // Phase 3: Reset all customer fields
    setCustomerType("PERSON");
    setCustomerName("");
    setCustomerPhone("");
    setCompanyName("");
    setLegalIdentifier("");
    setCompanyAddress({ street: "", city: "", postalCode: "", country: "" });
    setContactPerson({ name: "", phone: "", email: "" });
    setWithTva(false);
    setAllowPriceOverride(false);
    setErrorMessage(null);
    setErrorDetails(null);
    setSuccessData(null);
    setUiState("EMPTY");

    // Clear localStorage
    try {
      localStorage.removeItem("orderCustomerName");
      localStorage.removeItem("orderCustomerPhone");
      localStorage.removeItem("orderWithTva");
      // Phase 3: Clear new customer fields
      localStorage.removeItem("orderCustomerType");
      localStorage.removeItem("orderCompanyName");
      localStorage.removeItem("orderLegalIdentifier");
      localStorage.removeItem("orderCompanyAddress");
      localStorage.removeItem("orderContactPerson");
    } catch (error) {
      console.error("Failed to clear localStorage:", error);
    }
  };

  // Handle new order (from success modal)
  const handleNewOrder = () => {
    setSuccessMessage(null);
    setSuccessData(null);
    handleClearCart();
  };

  // Handle dismiss success message
  const handleDismissSuccess = () => {
    setSuccessMessage(null);
    setSuccessData(null);
    handleClearCart();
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

  // Handle confirm order
  const handleConfirmOrder = async () => {
    if (cartItems.length === 0) {
      setErrorMessage("Le panier est vide.");
      setUiState("ERROR");
      return;
    }

    // Phase 3: Validate customer info if TVA is enabled OR warranty exists
    // Check if any product has warranty
    const hasWarrantyInCart = cartItems.some(
      (item) => item.product?.warranty?.enabled === true
    );

    // Validation will be handled by CustomerSection component, but we need to check here too
    if (withTva) {
      if (customerType === "PERSON") {
        if (!customerName?.trim()) {
          setErrorMessage(
            "Le nom du client est requis pour une facture avec TVA."
          );
          setUiState("ERROR");
          return;
        }
      } else if (customerType === "COMPANY") {
        if (
          !companyName?.trim() ||
          !legalIdentifier?.trim() ||
          !companyAddress.street?.trim() ||
          !companyAddress.city?.trim() ||
          !companyAddress.country?.trim()
        ) {
          setErrorMessage(
            "Toutes les informations de l'entreprise sont requises pour une facture avec TVA."
          );
          setUiState("ERROR");
          return;
        }
      }
    } else if (hasWarrantyInCart) {
      // Note: Warranty validation is handled by backend
      // UI doesn't show customer form for warranty-only orders (POS UX simplification)
      // If customer info is entered manually for warranty, we still validate it
      if (customerName?.trim() && !customerPhone?.trim()) {
        setErrorMessage(
          "Le téléphone du client est requis pour les produits avec garantie."
        );
        setUiState("ERROR");
        return;
      }
    }

    setUiState("SUBMITTING");
    setErrorMessage(null);
    setErrorDetails(null);
    setSuccessData(null);

    try {
      // Validate cart items before sending
      for (let i = 0; i < cartItems.length; i++) {
        const item = cartItems[i];
        if (!item.productId) {
          setErrorMessage(
            `L'élément ${i + 1} n'a pas d'identifiant de produit.`
          );
          setUiState("ERROR");
          return;
        }
        if (!item.quantity || item.quantity < 1) {
          setErrorMessage(`L'élément ${i + 1} a une quantité invalide.`);
          setUiState("ERROR");
          return;
        }
        if (!item.priceHT || item.priceHT <= 0) {
          setErrorMessage(`L'élément ${i + 1} a un prix invalide.`);
          setUiState("ERROR");
          return;
        }
      }

      // Prepare request body
      // TVA System: Auto-determine document type based on TVA (like Vente rapide)
      const saleDocumentType = withTva ? "INVOICE" : "RECEIPT";

      // Build customer object - required for TVA invoices
      let customerData = null;
      const isCustomerInfoRequired = withTva; // Customer info required only for TVA invoices in UI

      if (isCustomerInfoRequired) {
        // Full customer data for TVA invoices
        customerData = { type: customerType };
        if (customerType === "PERSON") {
          customerData.name = customerName.trim();
          customerData.phone = customerPhone.trim();
        } else if (customerType === "COMPANY") {
          customerData.companyName = companyName.trim();
          customerData.legalIdentifier = legalIdentifier.trim();
          customerData.companyAddress = {
            street: companyAddress.street.trim(),
            city: companyAddress.city.trim(),
            postalCode: companyAddress.postalCode.trim(),
            country: companyAddress.country.trim(),
          };
          customerData.contactPerson = {
            name: contactPerson.name.trim(),
            phone: contactPerson.phone.trim(),
            email: contactPerson.email.trim(),
          };
        }
      } else if (
        hasWarrantyInCart &&
        (customerName?.trim() || customerPhone?.trim())
      ) {
        // Warranty: collect customer info if provided (backend will validate)
        customerData = {
          type: "PERSON",
          name: customerName.trim() || null,
          phone: customerPhone.trim() || null,
        };
      } else if (customerName?.trim() || customerPhone?.trim()) {
        // Optional customer info for non-VAT orders
        customerData = {
          type: "PERSON",
          name: customerName.trim(),
          phone: customerPhone.trim(),
        };
      }

      const requestBody = {
        items: cartItems.map((item) => ({
          productId: item.productId,
          quantity: Math.floor(Number(item.quantity) || 1),
          sellingPriceHT: Math.round(Number(item.priceHT) || 0),
          tvaRate: withTva ? 0.2 : 0, // Use global TVA toggle
          ...(item.serialNumber
            ? { serialNumber: item.serialNumber.trim() }
            : {}),
        })),
        saleDocumentType: saleDocumentType,
        ...(customerData ? { customer: customerData } : {}),
        ...(userRole === "manager" && allowPriceOverride
          ? { allowPriceOverride: true }
          : {}),
      };

      // Debug: Log request body in development (use warn for eslint compliance)
      if (process.env.NODE_ENV === "development") {
        console.warn("[DEBUG] Order request body:", requestBody);
      }

      const response = await fetch("/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(requestBody),
      });

      const result = await response.json();

      // Debug: Log error response in development
      if (!response.ok && process.env.NODE_ENV === "development") {
        console.error("Order creation error:", result);
      }

      if (response.ok && result.status === "success") {
        // Success - prepare success message and data (like Vente rapide)
        // Build success message: list all items (e.g., "1 x Product A, 2 x Product B")
        const itemsSummary = cartItems
          .map(
            (item) => `${item.quantity} × ${item.product?.name || "Produit"}`
          )
          .join(", ");

        setSuccessMessage(itemsSummary);
        setSuccessData({
          orderId: result.data.orderId,
          orderNumber: result.data.orderNumber,
          invoiceNumber: result.data.invoiceNumber,
          invoiceId: result.data.invoiceId,
          totalAmount:
            result.data.totals?.totalAmountTTC ||
            result.data.totals?.subtotalHT ||
            0,
          totals: result.data.totals,
        });
        setUiState("CONFIRMED");
        // Clear cart and localStorage after success
        try {
          localStorage.removeItem("orderCustomerName");
          localStorage.removeItem("orderCustomerPhone");
          localStorage.removeItem("orderWithTva");
          // Phase 3: Clear new customer fields
          localStorage.removeItem("orderCustomerType");
          localStorage.removeItem("orderCompanyName");
          localStorage.removeItem("orderLegalIdentifier");
          localStorage.removeItem("orderCompanyAddress");
          localStorage.removeItem("orderContactPerson");
        } catch (error) {
          console.error("Failed to clear localStorage:", error);
        }
      } else {
        // Error
        setErrorMessage(
          result.error?.message || "Erreur lors de la création de la commande."
        );

        // Extract error details
        const details = {};
        if (result.error?.details) {
          if (result.error.details.stockErrors) {
            details.stockErrors = result.error.details.stockErrors.map(
              (err) => ({
                productId: err.productId,
                productName: err.productName || "Produit inconnu",
                availableStock: err.availableStock || 0,
                requestedQuantity: err.requestedQuantity || 0,
              })
            );
          }
          if (result.error.details.priceErrors) {
            details.priceErrors = result.error.details.priceErrors.map(
              (err) => ({
                productId: err.productId,
                productName: err.productName || "Produit inconnu",
                error: err.error || "Prix invalide",
              })
            );
          }
        }

        setErrorDetails(Object.keys(details).length > 0 ? details : null);
        setUiState("ERROR");
      }
    } catch (error) {
      console.error("Order creation error:", error);
      setErrorMessage("Erreur de connexion. Veuillez réessayer.");
      setUiState("ERROR");
    }
  };

  // Check if any product in cart has warranty
  const hasWarranty = cartItems.some(
    (item) => item.product?.warranty?.enabled === true
  );

  // Track customer validation from CustomerSection
  const [isCustomerSectionValid, setIsCustomerSectionValid] = useState(true);

  // POS UX: Customer info is required only if TVA is enabled (not for warranty alone in UI)
  // Note: Backend validation still checks warranty requirements, but UI only shows customer form for TVA
  const isCustomerInfoValid = !withTva || isCustomerSectionValid;

  const canSubmit =
    cartItems.length > 0 &&
    cartItems.every(
      (item) =>
        item.quantity > 0 && item.priceHT > 0 && item.productId && item.product
    ) &&
    isCustomerInfoValid &&
    uiState !== "SUBMITTING" &&
    uiState !== "CONFIRMED";

  // If viewing orders list, show OrderListClient
  if (viewMode === "list") {
    return (
      <OrderContainer>
        <TabContainer>
          <Tab
            $active={viewMode === "create"}
            onClick={() => setViewMode("create")}
          >
            Créer une commande
          </Tab>
          <Tab
            $active={viewMode === "list"}
            onClick={() => setViewMode("list")}
          >
            Mes commandes
          </Tab>
        </TabContainer>
        <OrderListClient />
      </OrderContainer>
    );
  }

  // POS Full-Screen Layout Exception: Single focused flow, no tabs
  return (
    <POSFullScreenWrapper>
      <OrderContainer>
        <OrderHeader>
          <OrderTitle>Nouvelle commande</OrderTitle>
          {cartItems.length > 0 && (
            <OrderStatus>
              {cartItems.length}{" "}
              {cartItems.length === 1 ? "article" : "articles"}
            </OrderStatus>
          )}
        </OrderHeader>

        {/* Show error messages only if no success modal */}
        {!successMessage && (
          <OrderMessages
            errorMessage={errorMessage}
            errorDetails={errorDetails}
            successData={null}
          />
        )}

        {/* Show success modal (like Vente rapide) */}
        {successMessage && successData && (
          <SaleSuccessMessage
            message={successMessage}
            onDismiss={handleDismissSuccess}
            invoiceNumber={successData.invoiceNumber}
            totalAmount={successData.totalAmount}
            invoiceId={successData.invoiceId}
            onPrintInvoice={handlePrintInvoice}
            onNewSale={handleNewOrder}
          />
        )}

        {/* Enhanced Search Section (like FastSellingClient) */}
        <SearchSection>
          <ProductSearchSection onProductSelect={handleProductSelect} />
        </SearchSection>

        {cartItems.length > 0 && (
          <>
            {/* Cart and Summary Layout (Side-by-side on Desktop) */}
            <CartAndSummaryLayout>
              <CartSection>
                <SectionTitle>
                  Panier ({cartItems.length}{" "}
                  {cartItems.length === 1 ? "article" : "articles"})
                </SectionTitle>
                <OrderItemsList
                  items={cartItems}
                  onQuantityChange={handleQuantityChange}
                  onPriceChange={handlePriceChange}
                  onSerialNumberChange={handleSerialNumberChange}
                  onRemove={handleRemoveItem}
                  userRole={userRole}
                  allowPriceOverride={allowPriceOverride}
                  errorDetails={errorDetails}
                />
              </CartSection>

              <SummaryColumn>
                {/* Integrated Summary Box - Contains totals, TVA toggle, customer info, and options */}
                <SummaryBox>
                  {/* Order Totals */}
                  <OrderSummary items={cartItems} />

                  {/* TVA Toggle - Integrated within summary */}
                  <OptionsSection>
                    <TvaToggleSection>
                      <TvaToggleLabel>
                        <TvaToggleTitle>Facture avec TVA</TvaToggleTitle>
                        <TvaToggleDescription>TVA 20%</TvaToggleDescription>
                      </TvaToggleLabel>
                      <Switch
                        id="withTva"
                        checked={withTva}
                        onChange={handleTvaToggleChange}
                        disabled={uiState === "SUBMITTING"}
                      />
                    </TvaToggleSection>

                    {/* Progressive Disclosure: Customer Info - shown when TVA enabled OR warranty products in cart */}
                    {(withTva || hasWarranty) && (
                      <CustomerInfoWrapper>
                        <OptionsSectionTitle
                          style={{
                            marginTop: "0",
                            marginBottom: "8px",
                            fontSize: "0.75rem",
                          }}
                        >
                          Informations client *
                        </OptionsSectionTitle>
                        <CustomerSection
                          customer={{
                            type: customerType,
                            name: customerName,
                            phone: customerPhone,
                            companyName: companyName,
                            legalIdentifier: legalIdentifier,
                            companyAddress: companyAddress,
                            contactPerson: contactPerson,
                          }}
                          onChange={(updatedCustomer) => {
                            setCustomerType(updatedCustomer.type || "PERSON");
                            setCustomerName(updatedCustomer.name || "");
                            setCustomerPhone(updatedCustomer.phone || "");
                            setCompanyName(updatedCustomer.companyName || "");
                            setLegalIdentifier(
                              updatedCustomer.legalIdentifier || ""
                            );
                            setCompanyAddress(
                              updatedCustomer.companyAddress || {
                                street: "",
                                city: "",
                                postalCode: "",
                                country: "",
                              }
                            );
                            setContactPerson(
                              updatedCustomer.contactPerson || {
                                name: "",
                                phone: "",
                                email: "",
                              }
                            );
                          }}
                          withTva={withTva}
                          documentType={withTva ? "INVOICE" : "RECEIPT"}
                          hasWarranty={hasWarranty}
                          disabled={uiState === "SUBMITTING"}
                          onValidationChange={setIsCustomerSectionValid}
                        />
                      </CustomerInfoWrapper>
                    )}

                    {/* Price Override (Manager only) */}
                    {userRole === "manager" && (
                      <PriceOverrideSection>
                        <PriceOverrideCheckbox
                          type="checkbox"
                          id="price-override"
                          checked={allowPriceOverride}
                          onChange={(e) =>
                            setAllowPriceOverride(e.target.checked)
                          }
                        />
                        <PriceOverrideLabel htmlFor="price-override">
                          Autoriser le dépassement des limites de prix
                        </PriceOverrideLabel>
                      </PriceOverrideSection>
                    )}
                  </OptionsSection>

                  {/* Primary CTA - Inside sticky summary panel */}
                  <CTASection>
                    <PrimaryCTAButton
                      onClick={handleConfirmOrder}
                      disabled={!canSubmit || uiState === "SUBMITTING"}
                    >
                      {uiState === "SUBMITTING"
                        ? "Traitement..."
                        : "Confirmer la commande"}
                    </PrimaryCTAButton>
                    <SecondaryCTAButton
                      onClick={handleClearCart}
                      disabled={uiState === "SUBMITTING"}
                    >
                      Vider le panier
                    </SecondaryCTAButton>
                  </CTASection>
                </SummaryBox>
              </SummaryColumn>
            </CartAndSummaryLayout>
          </>
        )}
      </OrderContainer>
    </POSFullScreenWrapper>
  );
}
