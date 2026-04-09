/**
 * List Skeleton Component
 * 
 * Loading placeholder for lists.
 */

"use client";

import styled from "styled-components";
import Skeleton from "./Skeleton.js";

const ListContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${(props) => props.theme.spacing.md};
`;

const ListItem = styled.div`
  display: flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.md};
  padding: ${(props) => props.theme.spacing.md};
  background-color: ${(props) => props.theme.colors.surface};
  border: 1px solid ${(props) => props.theme.colors.border};
  border-radius: ${(props) => props.theme.borderRadius.md};
`;

/**
 * ListSkeleton Component
 * @param {Object} props
 * @param {number} [props.items=5] - Number of list items
 * @param {boolean} [props.showAvatar] - Show avatar placeholder
 */
export default function ListSkeleton({ items = 5, showAvatar = false }) {
  return (
    <ListContainer>
      {Array.from({ length: items }).map((_, i) => (
        <ListItem key={i}>
          {showAvatar && <Skeleton variant="circle" size="2.5rem" />}
          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "0.5rem" }}>
            <Skeleton width="60%" height="1rem" />
            <Skeleton width="40%" height="0.875rem" />
          </div>
        </ListItem>
      ))}
    </ListContainer>
  );
}
