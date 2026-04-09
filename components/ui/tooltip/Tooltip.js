/**
 * Tooltip Component
 *
 * Professional tooltip with icon and label support.
 * Shows on hover with smooth animations.
 * Accessible and responsive.
 */

"use client";

import { useState, useRef, useEffect } from "react";
import styled, { keyframes } from "styled-components";
import { AppIcon } from "@/components/ui/icon";

const fadeIn = keyframes`
  from {
    opacity: 0;
    transform: translateY(4px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
`;

const TooltipContainer = styled.div`
  position: relative;
  display: inline-block;
`;

const TooltipContent = styled.div`
  position: absolute;
  z-index: 1000;
  padding: ${(props) => props.theme.spacing.xs} ${(props) => props.theme.spacing.sm};
  background-color: rgba(0, 0, 0, 0.9);
  color: ${(props) => props.theme.colors.surface};
  border-radius: ${(props) => props.theme.borderRadius.md};
  font-size: ${(props) => props.theme.typography.fontSize.xs};
  font-weight: ${(props) => props.theme.typography.fontWeight.medium};
  white-space: nowrap;
  box-shadow: ${(props) => props.theme.shadows.lg};
  pointer-events: none;
  display: flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.xs};
  opacity: ${(props) => (props.$show ? 1 : 0)};
  transition: opacity 200ms ease-in-out;
  animation: ${(props) => (props.$show ? fadeIn : "none")} 200ms ease-in-out;
  
  ${(props) => {
    switch (props.$position) {
      case "top":
        return `
          bottom: 100%;
          left: 50%;
          transform: translateX(-50%);
          margin-bottom: ${props.theme.spacing.xs};
        `;
      case "bottom":
        return `
          top: 100%;
          left: 50%;
          transform: translateX(-50%);
          margin-top: ${props.theme.spacing.xs};
        `;
      case "left":
        return `
          right: 100%;
          top: 50%;
          transform: translateY(-50%);
          margin-right: ${props.theme.spacing.xs};
        `;
      case "right":
        return `
          left: 100%;
          top: 50%;
          transform: translateY(-50%);
          margin-left: ${props.theme.spacing.xs};
        `;
      default:
        return `
          bottom: 100%;
          left: 50%;
          transform: translateX(-50%);
          margin-bottom: ${props.theme.spacing.xs};
        `;
    }
  }}

  /* Arrow */
  &::after {
    content: '';
    position: absolute;
    width: 0;
    height: 0;
    border-style: solid;
    
    ${(props) => {
      switch (props.$position) {
        case "top":
          return `
            top: 100%;
            left: 50%;
            transform: translateX(-50%);
            border-width: 6px 6px 0 6px;
            border-color: rgba(0, 0, 0, 0.9) transparent transparent transparent;
          `;
        case "bottom":
          return `
            bottom: 100%;
            left: 50%;
            transform: translateX(-50%);
            border-width: 0 6px 6px 6px;
            border-color: transparent transparent rgba(0, 0, 0, 0.9) transparent;
          `;
        case "left":
          return `
            left: 100%;
            top: 50%;
            transform: translateY(-50%);
            border-width: 6px 0 6px 6px;
            border-color: transparent transparent transparent rgba(0, 0, 0, 0.9);
          `;
        case "right":
          return `
            right: 100%;
            top: 50%;
            transform: translateY(-50%);
            border-width: 6px 6px 6px 0;
            border-color: transparent rgba(0, 0, 0, 0.9) transparent transparent;
          `;
        default:
          return `
            top: 100%;
            left: 50%;
            transform: translateX(-50%);
            border-width: 6px 6px 0 6px;
            border-color: rgba(0, 0, 0, 0.9) transparent transparent transparent;
          `;
      }
    }}
  }
`;

const TooltipLabel = styled.span`
  display: flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.xs};
`;

/**
 * Tooltip Component
 * 
 * @param {Object} props
 * @param {React.ReactNode} props.children - Element to attach tooltip to
 * @param {string} props.label - Tooltip text
 * @param {string} [props.icon] - Icon name (optional)
 * @param {string} [props.position="top"] - Tooltip position: "top" | "bottom" | "left" | "right"
 * @param {number} [props.delay=300] - Delay before showing tooltip (ms)
 */
export default function Tooltip({
  children,
  label,
  icon,
  position = "top",
  delay = 300,
}) {
  const [show, setShow] = useState(false);
  const timeoutRef = useRef(null);
  const containerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const handleMouseEnter = () => {
    timeoutRef.current = setTimeout(() => {
      setShow(true);
    }, delay);
  };

  const handleMouseLeave = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    setShow(false);
  };

  return (
    <TooltipContainer
      ref={containerRef}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {children}
      {show && label && (
        <TooltipContent
          $show={show}
          $position={position}
          role="tooltip"
          aria-label={label}
        >
          <TooltipLabel>
            {icon && <AppIcon name={icon} size="xs" color="surface" />}
            {label}
          </TooltipLabel>
        </TooltipContent>
      )}
    </TooltipContainer>
  );
}

