/**
 * Card Skeleton Component
 * 
 * Loading placeholder for cards.
 */

"use client";

import styled from "styled-components";
import Skeleton from "./Skeleton.js";

const CardContainer = styled.div`
  background-color: ${(props) => props.theme.colors.surface};
  border: 1px solid ${(props) => props.theme.colors.border};
  border-radius: ${(props) => props.theme.borderRadius.lg};
  padding: ${(props) => props.theme.spacing.xl};
  box-shadow: ${(props) => props.theme.shadows.card};
  display: flex;
  flex-direction: column;
  gap: ${(props) => props.theme.spacing.md};
`;

/**
 * CardSkeleton Component
 * @param {Object} props
 * @param {number} [props.lines=3] - Number of content lines
 */
export default function CardSkeleton({ lines = 3 }) {
  return (
    <CardContainer>
      <Skeleton width="60%" height="1.5rem" />
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton
          key={i}
          width={i === lines - 1 ? "80%" : "100%"}
          height="1rem"
        />
      ))}
    </CardContainer>
  );
}
