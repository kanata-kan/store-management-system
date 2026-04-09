/**
 * Guarantee List Component
 *
 * Displays a list of guarantee documents with filtering and actions.
 */

"use client";

import styled from "styled-components";
import { fadeIn } from "@/components/motion";
import GuaranteeCard from "./GuaranteeCard";
import { Shield, AlertCircle } from "lucide-react";

const Container = styled.div`
  ${fadeIn}
`;

const Header = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: ${(props) => props.theme.spacing.lg};
`;

const Title = styled.h2`
  font-size: ${(props) => props.theme.typography.fontSize.xl};
  font-weight: ${(props) => props.theme.typography.fontWeight.semibold};
  color: ${(props) => props.theme.colors.foreground};
  display: flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.sm};
  margin: 0;
`;

const Count = styled.span`
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  color: ${(props) => props.theme.colors.textMuted};
  font-weight: ${(props) => props.theme.typography.fontWeight.normal};
`;

const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(380px, 1fr));
  gap: ${(props) => props.theme.spacing.lg};
`;

const EmptyState = styled.div`
  text-align: center;
  padding: ${(props) => props.theme.spacing.xxl};
  background-color: ${(props) => props.theme.colors.surface};
  border: 1px dashed ${(props) => props.theme.colors.border};
  border-radius: ${(props) => props.theme.borderRadius.lg};
`;

const EmptyIcon = styled.div`
  width: 64px;
  height: 64px;
  border-radius: 50%;
  background-color: ${(props) => props.theme.colors.elevation2};
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto ${(props) => props.theme.spacing.md};
  color: ${(props) => props.theme.colors.textMuted};
`;

const EmptyTitle = styled.h3`
  font-size: ${(props) => props.theme.typography.fontSize.lg};
  font-weight: ${(props) => props.theme.typography.fontWeight.semibold};
  color: ${(props) => props.theme.colors.foreground};
  margin: 0 0 ${(props) => props.theme.spacing.sm};
`;

const EmptyDescription = styled.p`
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  color: ${(props) => props.theme.colors.textMuted};
  margin: 0;
`;

const LoadingState = styled.div`
  text-align: center;
  padding: ${(props) => props.theme.spacing.xxl};
  color: ${(props) => props.theme.colors.textMuted};
`;

const ErrorState = styled.div`
  text-align: center;
  padding: ${(props) => props.theme.spacing.xl};
  background-color: ${(props) => props.theme.colors.error}10;
  border: 1px solid ${(props) => props.theme.colors.error}30;
  border-radius: ${(props) => props.theme.borderRadius.lg};
  color: ${(props) => props.theme.colors.error};
  display: flex;
  align-items: center;
  justify-content: center;
  gap: ${(props) => props.theme.spacing.sm};
`;

export default function GuaranteeList({
  guarantees = [],
  loading = false,
  error = null,
  title = "Bons de Garantie",
  showHeader = true,
  onPrint,
  onView,
}) {
  if (loading) {
    return (
      <Container>
        <LoadingState>Chargement des garanties...</LoadingState>
      </Container>
    );
  }

  if (error) {
    return (
      <Container>
        <ErrorState>
          <AlertCircle size={20} />
          {error}
        </ErrorState>
      </Container>
    );
  }

  return (
    <Container>
      {showHeader && (
        <Header>
          <Title>
            <Shield size={24} />
            {title}
            <Count>({guarantees.length})</Count>
          </Title>
        </Header>
      )}

      {guarantees.length === 0 ? (
        <EmptyState>
          <EmptyIcon>
            <Shield size={32} />
          </EmptyIcon>
          <EmptyTitle>Aucun bon de garantie</EmptyTitle>
          <EmptyDescription>
            Les bons de garantie apparaîtront ici lorsque des produits avec
            garantie seront vendus.
          </EmptyDescription>
        </EmptyState>
      ) : (
        <Grid>
          {guarantees.map((guarantee) => (
            <GuaranteeCard
              key={guarantee._id}
              guarantee={guarantee}
              onPrint={onPrint}
              onView={onView}
            />
          ))}
        </Grid>
      )}
    </Container>
  );
}
