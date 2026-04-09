/**
 * Opening Stock Initialization Page
 *
 * Dashboard page for initializing opening stock (FIFO migration).
 */

"use client";

import { OpeningStockInitializer } from "@/components/domain/inventory/OpeningStockInitializer";
import styled from "styled-components";
import Link from "next/link";
import { Button, AppIcon } from "@/components/ui";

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
`;

export default function OpeningStockPage() {
  return (
    <PageContainer>
      <PageHeader>
        <PageTitle>Initialisation FIFO</PageTitle>
        <Button
          variant="secondary"
          size="md"
          as={Link}
          href="/dashboard/inventory"
        >
          <AppIcon name="chevronLeft" size="sm" color="foreground" />
          Retour
        </Button>
      </PageHeader>

      <OpeningStockInitializer />
    </PageContainer>
  );
}
