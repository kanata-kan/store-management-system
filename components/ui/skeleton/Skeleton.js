/**
 * Skeleton Component
 * 
 * Loading placeholder with shimmer effect.
 * Used for content that is loading.
 */

"use client";

import styled, { keyframes } from "styled-components";

const shimmer = keyframes`
  0% {
    background-position: -1000px 0;
  }
  100% {
    background-position: 1000px 0;
  }
`;

const SkeletonBase = styled.div`
  background: linear-gradient(
    90deg,
    ${(props) => props.theme.colors.borderLight} 0%,
    ${(props) => props.theme.colors.border} 50%,
    ${(props) => props.theme.colors.borderLight} 100%
  );
  background-size: 1000px 100%;
  animation: ${shimmer} 2s infinite;
  border-radius: ${(props) => props.theme.borderRadius.md};
`;

const SkeletonBox = styled(SkeletonBase)`
  width: ${(props) => props.$width || "100%"};
  height: ${(props) => props.$height || "1rem"};
  ${(props) => props.$round && `border-radius: ${props.theme.borderRadius.full};`}
`;

const SkeletonCircle = styled(SkeletonBase)`
  width: ${(props) => props.$size || "2rem"};
  height: ${(props) => props.$size || "2rem"};
  border-radius: ${(props) => props.theme.borderRadius.full};
`;

/**
 * Skeleton Component
 * @param {Object} props
 * @param {string} [props.width] - Width (default: "100%")
 * @param {string} [props.height] - Height (default: "1rem")
 * @param {boolean} [props.round] - Round corners (default: false)
 * @param {string} [props.size] - Size for circle variant
 * @param {string} [props.variant] - Variant: "box" | "circle" | "text"
 */
export default function Skeleton({
  width,
  height,
  round = false,
  size,
  variant = "box",
  ...rest
}) {
  if (variant === "circle") {
    return <SkeletonCircle $size={size} {...rest} />;
  }

  return <SkeletonBox $width={width} $height={height} $round={round} {...rest} />;
}
