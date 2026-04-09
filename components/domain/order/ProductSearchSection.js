/**
 * ProductSearchSection Component
 *
 * Client Component for product search in order creation.
 * Handles product search with debouncing and displays results.
 */

"use client";

import { useState, useEffect, useRef } from "react";
import styled from "styled-components";
import EnhancedSearchInput from "@/components/ui/search/EnhancedSearchInput";
import { ProductSearchResults } from "@/components/domain/sale";

// POS: Compact search container
const SearchContainer = styled.div`
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: ${(props) => props.theme.spacing.xs};
`;

const SearchLabel = styled.label`
  display: none; /* Hide label - placeholder in input is enough */
`;

// POS: Compact search input - 48-56px height, optimized for fast typing
const SearchInputWrapper = styled.div`
  width: 100%;

  input {
    min-height: 48px;
    max-height: 56px;
    font-size: ${(props) => props.theme.typography.fontSize.base};
    border-radius: ${(props) => props.theme.borderRadius.md};
    transition: all 0.2s ease;

    &:focus {
      box-shadow: ${(props) => props.theme.shadows.md};
      border-color: ${(props) => props.theme.colors.primary};
    }
  }

  /* Mobile-first: Touch-friendly */
  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    input {
      min-height: 52px;
      font-size: 1rem; /* Prevent iOS zoom */
    }
  }
`;

const ResultsWrapper = styled.div`
  margin-top: ${(props) => props.theme.spacing.xs};
`;

/**
 * ProductSearchSection Component
 * @param {Object} props
 * @param {Function} props.onProductSelect - Called when product is selected: (product) => void
 */
export default function ProductSearchSection({ onProductSelect }) {
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);

  const debounceTimerRef = useRef(null);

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
    if (onProductSelect) {
      onProductSelect(product);
    }
    // Clear search after selection
    setSearchQuery("");
    setSearchResults([]);
  };

  return (
    <SearchContainer>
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
      {searchQuery && (
        <ResultsWrapper>
          <ProductSearchResults
            products={searchResults}
            onSelect={handleProductSelect}
            isLoading={isSearching}
            query={debouncedQuery}
          />
        </ResultsWrapper>
      )}
    </SearchContainer>
  );
}
