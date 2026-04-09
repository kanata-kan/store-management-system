/**
 * Product Pricing Page
 *
 * Quick access to edit product selling prices (min/max).
 * Allows managers to update prices without full product edit.
 */

"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import styled from "styled-components";
import { Button, Input } from "@/components/ui";
import { AppIcon } from "@/components/ui/icon";
import { PriceRangeEditor } from "@/components/domain/product/PriceRangeEditor";

const PageContainer = styled.div`
  max-width: ${(props) => props.theme.container.page};
  margin: 0 auto;
  padding: ${(props) => props.theme.spacing.xl} 0;
`;

const PageHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: ${(props) => props.theme.spacing.xl};

  @media (max-width: ${(props) => props.theme.breakpoints.md}) {
    flex-direction: column;
    align-items: flex-start;
    gap: ${(props) => props.theme.spacing.md};
  }
`;

const PageTitle = styled.h1`
  font-size: ${(props) => props.theme.typography.fontSize["2xl"]};
  font-weight: ${(props) => props.theme.typography.fontWeight.bold};
  color: ${(props) => props.theme.colors.foreground};
  margin: 0;
  display: flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.md};
`;

const SearchContainer = styled.div`
  display: flex;
  gap: ${(props) => props.theme.spacing.md};
  margin-bottom: ${(props) => props.theme.spacing.xl};
  flex-wrap: wrap;
`;

const SearchInput = styled.div`
  flex: 1;
  min-width: 300px;
`;

const ProductsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(400px, 1fr));
  gap: ${(props) => props.theme.spacing.lg};

  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    grid-template-columns: 1fr;
  }
`;

const LoadingContainer = styled.div`
  display: flex;
  justify-content: center;
  align-items: center;
  padding: ${(props) => props.theme.spacing["2xl"]};
  color: ${(props) => props.theme.colors.foregroundSecondary};
`;

const EmptyState = styled.div`
  text-align: center;
  padding: ${(props) => props.theme.spacing["2xl"]};
  color: ${(props) => props.theme.colors.foregroundSecondary};
`;

const ErrorMessage = styled.div`
  display: flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.sm};
  padding: ${(props) => props.theme.spacing.lg};
  background: ${(props) => props.theme.colors.errorLight};
  border: 1px solid ${(props) => props.theme.colors.error};
  border-radius: ${(props) => props.theme.borderRadius.md};
  color: ${(props) => props.theme.colors.error};
  margin-bottom: ${(props) => props.theme.spacing.lg};
`;

const StatsBar = styled.div`
  display: flex;
  gap: ${(props) => props.theme.spacing.lg};
  margin-bottom: ${(props) => props.theme.spacing.xl};
  padding: ${(props) => props.theme.spacing.md};
  background: ${(props) => props.theme.colors.elevation1};
  border-radius: ${(props) => props.theme.borderRadius.md};
  flex-wrap: wrap;
`;

const StatItem = styled.div`
  display: flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.sm};
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  color: ${(props) => props.theme.colors.foregroundSecondary};
`;

const StatValue = styled.span`
  font-weight: ${(props) => props.theme.typography.fontWeight.semibold};
  color: ${(props) => props.theme.colors.foreground};
`;

export default function ProductPricingPage() {
  const [products, setProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");

  // Fetch products
  useEffect(() => {
    const fetchProducts = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const response = await fetch("/api/products?limit=100", {
          credentials: "include",
        });
        const data = await response.json();
        if (data.status === "success") {
          setProducts(data.data || []);
        } else {
          setError(data.error?.message || "Erreur lors du chargement");
        }
      } catch (err) {
        setError("Erreur réseau");
      } finally {
        setIsLoading(false);
      }
    };

    fetchProducts();
  }, []);

  // Handle price update - 🔒 Using PricingService API
  const handlePriceSave = async (productId, priceRange) => {
    const response = await fetch(`/api/products/${productId}/pricing`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ priceRange }),
      credentials: "include",
    });

    const data = await response.json();

    if (data.status !== "success") {
      throw new Error(data.message || "Erreur lors de la mise à jour");
    }

    // Update local state
    setProducts((prev) =>
      prev.map((p) =>
        (p.id || p._id) === productId ? { ...p, priceRange } : p
      )
    );
  };

  // Filter products by search
  const filteredProducts = products.filter((product) =>
    product.name?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Stats
  const totalProducts = products.length;
  const productsWithPricing = products.filter(
    (p) => p.priceRange?.min && p.priceRange?.max
  ).length;
  const productsWithoutPricing = totalProducts - productsWithPricing;

  return (
    <PageContainer>
      <PageHeader>
        <PageTitle>
          <AppIcon name="tag" size="lg" color="primary" />
          Gestion des Prix de Vente
        </PageTitle>
        <Button
          variant="secondary"
          size="md"
          as={Link}
          href="/dashboard/products"
        >
          <AppIcon name="chevronLeft" size="sm" color="foreground" />
          Retour aux Produits
        </Button>
      </PageHeader>

      <StatsBar>
        <StatItem>
          <AppIcon name="package" size="sm" color="foregroundSecondary" />
          Total: <StatValue>{totalProducts}</StatValue>
        </StatItem>
        <StatItem>
          <AppIcon name="check" size="sm" color="success" />
          Avec prix: <StatValue>{productsWithPricing}</StatValue>
        </StatItem>
        <StatItem>
          <AppIcon name="warning" size="sm" color="warning" />
          Sans prix: <StatValue>{productsWithoutPricing}</StatValue>
        </StatItem>
      </StatsBar>

      <SearchContainer>
        <SearchInput>
          <Input
            type="text"
            placeholder="Rechercher un produit..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            icon="search"
          />
        </SearchInput>
      </SearchContainer>

      {error && (
        <ErrorMessage>
          <AppIcon name="warning" size="sm" color="error" />
          {error}
        </ErrorMessage>
      )}

      {isLoading ? (
        <LoadingContainer>
          <AppIcon name="loader" size="lg" color="primary" />
          Chargement des produits...
        </LoadingContainer>
      ) : filteredProducts.length === 0 ? (
        <EmptyState>
          {searchQuery
            ? "Aucun produit trouvé pour cette recherche."
            : "Aucun produit disponible."}
        </EmptyState>
      ) : (
        <ProductsGrid>
          {filteredProducts.map((product) => (
            <PriceRangeEditor
              key={product.id || product._id}
              product={product}
              onSave={handlePriceSave}
            />
          ))}
        </ProductsGrid>
      )}
    </PageContainer>
  );
}
