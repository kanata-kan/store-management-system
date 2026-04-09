/**
 * Table Skeleton Component
 * 
 * Loading placeholder for tables.
 */

"use client";

import styled from "styled-components";
import Skeleton from "./Skeleton.js";

const Container = styled.div`
  width: 100%;
  border: 1px solid ${(props) => props.theme.colors.border};
  border-radius: ${(props) => props.theme.borderRadius.lg};
  background-color: ${(props) => props.theme.colors.surface};
  box-shadow: ${(props) => props.theme.shadows.card};
  overflow: hidden;
`;

const HeaderRow = styled.div`
  display: flex;
  gap: ${(props) => props.theme.spacing.md};
  padding: ${(props) => props.theme.spacing.md};
  background-color: ${(props) => props.theme.colors.borderLight};
  border-bottom: 1px solid ${(props) => props.theme.colors.border};
`;

const BodyRow = styled.div`
  display: flex;
  gap: ${(props) => props.theme.spacing.md};
  padding: ${(props) => props.theme.spacing.md};
  border-bottom: 1px solid ${(props) => props.theme.colors.borderLight};

  &:last-child {
    border-bottom: none;
  }
`;

/**
 * TableSkeleton Component
 * @param {Object} props
 * @param {number} [props.rows=5] - Number of rows to show
 * @param {number} [props.columns=5] - Number of columns
 */
export default function TableSkeleton({ rows = 5, columns = 5 }) {
  return (
    <Container>
      {/* Header */}
      <HeaderRow>
        {Array.from({ length: columns }).map((_, i) => (
          <Skeleton key={`header-${i}`} width="100%" height="1.25rem" />
        ))}
      </HeaderRow>

      {/* Body rows */}
      {Array.from({ length: rows }).map((_, rowIndex) => (
        <BodyRow key={`row-${rowIndex}`}>
          {Array.from({ length: columns }).map((_, colIndex) => (
            <Skeleton
              key={`cell-${rowIndex}-${colIndex}`}
              width="100%"
              height="1rem"
            />
          ))}
        </BodyRow>
      ))}
    </Container>
  );
}
