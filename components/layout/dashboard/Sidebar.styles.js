/**
 * Sidebar Styled Components
 *
 * All styled-components for the Sidebar are centralized here.
 * Follows the project's design system with theme tokens.
 *
 * Features:
 * - 100% Responsive (mobile, tablet, desktop)
 * - Professional animations and transitions
 * - Accessible and touch-friendly
 */

import styled, { css, keyframes } from "styled-components";
import Link from "next/link";
import { smoothTransition } from "@/components/motion";

// =============================================================================
// ANIMATIONS
// =============================================================================

const pulseAnimation = keyframes`
  0%, 100% {
    transform: scale(1);
    opacity: 1;
  }
  50% {
    transform: scale(1.1);
    opacity: 0.9;
  }
`;

const slideInLeft = keyframes`
  from {
    opacity: 0;
    transform: translateX(-12px);
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
`;

// =============================================================================
// SHARED STYLES
// =============================================================================

const touchFriendly = css`
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
  user-select: none;
`;

const focusVisible = css`
  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.primary};
    outline-offset: 2px;
  }
`;

// =============================================================================
// LAYOUT COMPONENTS
// =============================================================================

export const Overlay = styled.div`
  display: none;
  position: fixed;
  inset: 0;
  background-color: ${({ theme }) => theme.colors.foreground}80;
  z-index: 999;
  opacity: ${({ $isOpen }) => ($isOpen ? 1 : 0)};
  visibility: ${({ $isOpen }) => ($isOpen ? "visible" : "hidden")};
  transition:
    opacity 0.35s cubic-bezier(0.4, 0, 0.2, 1),
    visibility 0.35s;
  ${touchFriendly}

  /* Tablet */
  @media (max-width: ${({ theme }) => theme.breakpoints.xl}) {
    display: block;
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    background-color: ${({ theme }) => theme.colors.foreground}99;
  }

  /* Mobile */
  @media (max-width: ${({ theme }) => theme.breakpoints.md}) {
    backdrop-filter: blur(16px);
    -webkit-backdrop-filter: blur(16px);
    background-color: ${({ theme }) => theme.colors.foreground}cc;
  }
`;

export const SidebarContainer = styled.aside`
  position: fixed;
  top: var(--env-banner-height, 0px);
  left: 0;
  width: ${({ $isCollapsed }) => ($isCollapsed ? "72px" : "260px")};
  height: calc(100vh - var(--env-banner-height, 0px));
  height: calc(100dvh - var(--env-banner-height, 0px));
  max-width: ${({ $isCollapsed }) => ($isCollapsed ? "72px" : "260px")};
  background: ${({ theme }) => theme.colors.surface};
  border-right: 1px solid ${({ theme }) => theme.colors.border};
  display: flex;
  flex-direction: column;
  z-index: 1000;
  box-shadow: ${({ theme }) => theme.shadows.sidebar};
  overflow: visible;
  box-sizing: border-box;
  transition:
    width 0.3s cubic-bezier(0.4, 0, 0.2, 1),
    max-width 0.3s cubic-bezier(0.4, 0, 0.2, 1),
    box-shadow 0.3s ease;
  padding-top: env(safe-area-inset-top, 0px);
  padding-bottom: env(safe-area-inset-bottom, 0px);
  will-change: width, transform;
  /* CRITICAL: Always visible on desktop */
  transform: translateX(0);
  visibility: visible;
  opacity: 1;

  /* Desktop - Collapsed hover effect */
  ${({ $isCollapsed }) =>
    $isCollapsed &&
    css`
      &:hover {
        box-shadow: ${({ theme }) => theme.shadows.xl};
      }
    `}

  /* Tablet and below - Use slide animation */
  @media (max-width: ${({ theme }) => theme.breakpoints.xl}) {
    width: 260px;
    max-width: 85vw;
    transform: translateX(${({ $isOpen }) => ($isOpen ? "0" : "-100%")});
    visibility: ${({ $isOpen }) => ($isOpen ? "visible" : "hidden")};
    transition:
      transform 0.35s cubic-bezier(0.32, 0.72, 0, 1),
      visibility 0.35s;
    box-shadow: ${({ $isOpen, theme }) =>
      $isOpen ? theme.shadows["2xl"] : "none"};
    overflow-y: auto;
    overflow-x: hidden;
    overscroll-behavior: contain;
  }

  /* Mobile */
  @media (max-width: ${({ theme }) => theme.breakpoints.md}) {
    width: 100%;
    max-width: 300px;
    border-right: none;
    border-radius: 0 ${({ theme }) => theme.borderRadius.xl}
      ${({ theme }) => theme.borderRadius.xl} 0;
  }

  /* Small Mobile */
  @media (max-width: ${({ theme }) => theme.breakpoints.sm}) {
    max-width: 280px;
  }
`;

// =============================================================================
// HEADER COMPONENTS
// =============================================================================

export const SidebarHeader = styled.div`
  padding: ${({ $isCollapsed, theme }) =>
    $isCollapsed
      ? `${theme.spacing.md} ${theme.spacing.sm}`
      : `${theme.spacing.lg} ${theme.spacing.lg}`};
  border-bottom: 1px solid ${({ theme }) => theme.colors.border};
  display: flex;
  align-items: center;
  justify-content: ${({ $isCollapsed }) =>
    $isCollapsed ? "center" : "space-between"};
  gap: ${({ theme }) => theme.spacing.sm};
  background: ${({ theme }) => theme.colors.surface};
  position: relative;
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  overflow: visible;
  flex-shrink: 0;
  min-height: 64px;
  transition:
    padding 0.3s cubic-bezier(0.4, 0, 0.2, 1),
    justify-content 0.3s ease;

  /* Mobile */
  @media (max-width: ${({ theme }) => theme.breakpoints.md}) {
    padding: ${({ theme }) => theme.spacing.md};
    min-height: 56px;
  }
`;

export const LogoImage = styled.img`
  height: ${({ $isCollapsed }) => ($isCollapsed ? "32px" : "34px")};
  width: auto;
  max-width: ${({ $isCollapsed }) => ($isCollapsed ? "40px" : "160px")};
  object-fit: contain;
  flex-shrink: 0;
  transition:
    height 0.3s cubic-bezier(0.4, 0, 0.2, 1),
    max-width 0.3s cubic-bezier(0.4, 0, 0.2, 1),
    opacity 0.2s ease;

  /* Mobile */
  @media (max-width: ${({ theme }) => theme.breakpoints.md}) {
    height: 30px;
    max-width: 140px;
  }
`;

export const ToggleButton = styled.button`
  position: relative;
  background: ${({ theme }) => theme.colors.elevation3};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.borderRadius.full};
  padding: 0;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  color: ${({ theme }) => theme.colors.muted};
  width: 28px;
  height: 28px;
  min-width: 28px;
  min-height: 28px;
  flex-shrink: 0;
  transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
  z-index: 10;
  ${focusVisible}

  &:hover {
    background: ${({ theme }) => theme.colors.primaryLight};
    border-color: ${({ theme }) => theme.colors.primary};
    color: ${({ theme }) => theme.colors.primary};
    transform: scale(1.1);
  }

  &:active {
    transform: scale(0.92);
  }

  /* Hide on tablet and mobile */
  @media (max-width: ${({ theme }) => theme.breakpoints.xl}) {
    display: none;
  }
`;

// =============================================================================
// NAVIGATION COMPONENTS
// =============================================================================

export const Nav = styled.nav`
  flex: 1;
  padding: ${({ theme }) => theme.spacing.sm} 0;
  overflow: visible;

  /* Tablet and below - Enable scrolling */
  @media (max-width: ${({ theme }) => theme.breakpoints.xl}) {
    overflow-x: hidden;
    overflow-y: auto;
    overscroll-behavior: contain;
  }

  /* Custom scrollbar - Desktop */
  &::-webkit-scrollbar {
    width: 6px;
  }

  &::-webkit-scrollbar-track {
    background: transparent;
    margin: ${({ theme }) => theme.spacing.sm} 0;
  }

  &::-webkit-scrollbar-thumb {
    background: ${({ theme }) => theme.colors.border};
    border-radius: ${({ theme }) => theme.borderRadius.full};
    transition: background-color 0.2s ease;

    &:hover {
      background: ${({ theme }) => theme.colors.muted};
    }
  }

  scrollbar-width: thin;
  scrollbar-color: ${({ theme }) => theme.colors.border} transparent;

  /* Mobile - Hide scrollbar but keep functionality */
  @media (max-width: ${({ theme }) => theme.breakpoints.md}) {
    scrollbar-width: none;
    &::-webkit-scrollbar {
      display: none;
    }
  }
`;

export const NavList = styled.ul`
  list-style: none;
  padding: 0;
  margin: 0;
  width: 100%;
  box-sizing: border-box;
`;

export const NavItem = styled.li`
  margin: 0;
  width: 100%;
  box-sizing: border-box;
  min-width: 0;
`;

// =============================================================================
// DOMAIN SECTION COMPONENTS
// =============================================================================

export const DomainSection = styled.div`
  margin-bottom: ${({ $isCollapsed, theme }) =>
    $isCollapsed ? theme.spacing.xs : theme.spacing.sm};
  position: relative;

  &:not(:last-child) {
    ${({ $isCollapsed, theme }) =>
      $isCollapsed
        ? `
      border-bottom: none;
      padding-bottom: 0;
      margin-bottom: ${theme.spacing.xs};
    `
        : `
      border-bottom: 1px solid ${theme.colors.border}20;
      padding-bottom: ${theme.spacing.sm};
      margin-bottom: ${theme.spacing.sm};
    `}
  }

  /* Mobile - More spacing */
  @media (max-width: ${({ theme }) => theme.breakpoints.md}) {
    margin-bottom: ${({ theme }) => theme.spacing.md};

    &:not(:last-child) {
      padding-bottom: ${({ theme }) => theme.spacing.md};
      margin-bottom: ${({ theme }) => theme.spacing.md};
    }
  }
`;

export const DomainSeparator = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  padding: ${({ theme }) => theme.spacing.xs} 0;
  margin: ${({ theme }) => theme.spacing.sm} 0;
  width: 100%;

  &::before {
    content: "";
    width: 50px;
    height: 1px;
    background: ${({ theme }) => theme.colors.border};
    opacity: 0.7;
  }
`;

export const DomainHeader = styled.button`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm};
  padding: ${({ $isCollapsed, theme }) =>
    $isCollapsed
      ? `${theme.spacing.sm} ${theme.spacing.xs}`
      : `${theme.spacing.sm} ${theme.spacing.md}`};
  width: 100%;
  background: ${({ $isCollapsed, $isFlyoutOpen, theme }) =>
    $isCollapsed && $isFlyoutOpen ? theme.colors.primaryLight : "transparent"};
  border: none;
  cursor: pointer;
  color: ${({ theme }) => theme.colors.muted};
  font-size: 0.7rem;
  font-weight: ${({ theme }) => theme.typography.fontWeight.bold};
  text-transform: uppercase;
  letter-spacing: 0.1em;
  justify-content: ${({ $isCollapsed }) =>
    $isCollapsed ? "center" : "flex-start"};
  border-radius: ${({ $isCollapsed, theme }) =>
    $isCollapsed ? theme.borderRadius.md : theme.borderRadius.md};
  margin: ${({ $isCollapsed, theme }) =>
    $isCollapsed
      ? `0 ${theme.spacing.xs}`
      : `${theme.spacing.xs} ${theme.spacing.sm}`};
  position: relative;
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  ${touchFriendly}
  ${focusVisible}

  /* Tablet and Mobile - Always show expanded style */
  @media (max-width: ${({ theme }) => theme.breakpoints.xl}) {
    min-height: 44px;
    padding: ${({ theme }) => `${theme.spacing.sm} ${theme.spacing.md}`};
    font-size: ${({ theme }) => theme.typography.fontSize.sm};
    justify-content: flex-start !important;
    gap: ${({ theme }) => theme.spacing.md};
  }

  /* Mobile */
  @media (max-width: ${({ theme }) => theme.breakpoints.md}) {
    min-height: 48px;
    padding: ${({ theme }) => `${theme.spacing.md} ${theme.spacing.lg}`};
    justify-content: flex-start !important;
  }

  &:hover {
    background: ${({ $isCollapsed, $isFlyoutOpen, theme }) =>
      $isCollapsed
        ? $isFlyoutOpen
          ? theme.colors.primaryLight
          : theme.colors.elevation3
        : theme.colors.elevation3};
    color: ${({ theme }) => theme.colors.primary};
  }

  &:active {
    transform: scale(0.98);
    background: ${({ theme }) => theme.colors.elevation3};
  }
`;

export const DomainHeaderLabel = styled.span`
  flex: 1;
  text-align: left;
  opacity: ${({ $isCollapsed }) => ($isCollapsed ? 0 : 1)};
  width: ${({ $isCollapsed }) => ($isCollapsed ? 0 : "auto")};
  overflow: hidden;
  ${smoothTransition("opacity, width")}

  /* Always show on tablet/mobile */
  @media (max-width: ${({ theme }) => theme.breakpoints.xl}) {
    opacity: 1 !important;
    width: auto !important;
  }
`;

export const DomainHeaderIcon = styled.span`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  border-radius: ${({ theme }) => theme.borderRadius.sm};
  background: ${({ $isExpanded, theme }) =>
    $isExpanded ? theme.colors.primaryLight : "transparent"};
  transition:
    transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1),
    background 0.2s ease,
    opacity 0.2s ease;
  transform: ${({ $isExpanded }) =>
    $isExpanded ? "rotate(90deg)" : "rotate(0deg)"};
  opacity: ${({ $isCollapsed }) => ($isCollapsed ? 0 : 1)};
  visibility: ${({ $isCollapsed }) => ($isCollapsed ? "hidden" : "visible")};
  flex-shrink: 0;

  /* Always show on tablet/mobile */
  @media (max-width: ${({ theme }) => theme.breakpoints.xl}) {
    opacity: 1 !important;
    visibility: visible !important;
  }
`;

export const DomainContent = styled.div`
  overflow: hidden;
  max-height: ${({ $isExpanded, $isCollapsed }) =>
    $isCollapsed ? "0" : $isExpanded ? "600px" : "0"};
  opacity: ${({ $isExpanded, $isCollapsed }) =>
    $isCollapsed ? 0 : $isExpanded ? 1 : 0};
  transition:
    max-height 0.4s cubic-bezier(0.4, 0, 0.2, 1),
    opacity 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  position: relative;
  display: ${({ $isCollapsed }) => ($isCollapsed ? "none" : "block")};
  padding-left: ${({ theme }) => theme.spacing.sm};

  /* CRITICAL: Always show content on tablet/mobile regardless of collapsed state */
  @media (max-width: ${({ theme }) => theme.breakpoints.xl}) {
    display: block !important;
    max-height: ${({ $isExpanded }) => ($isExpanded ? "600px" : "0")};
    opacity: ${({ $isExpanded }) => ($isExpanded ? 1 : 0)};
  }

  /* Smooth entry animation for items */
  ${({ $isExpanded }) =>
    $isExpanded &&
    css`
      & > * {
        animation: ${slideInLeft} 0.25s ease-out forwards;
      }
      & > *:nth-child(1) {
        animation-delay: 0ms;
      }
      & > *:nth-child(2) {
        animation-delay: 30ms;
      }
      & > *:nth-child(3) {
        animation-delay: 60ms;
      }
      & > *:nth-child(4) {
        animation-delay: 90ms;
      }
      & > *:nth-child(5) {
        animation-delay: 120ms;
      }
    `}
`;

// =============================================================================
// NAV LINK COMPONENTS
// =============================================================================

export const NavLink = styled(Link)`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.md};
  padding: ${({ $isCollapsed, theme }) =>
    $isCollapsed
      ? `${theme.spacing.sm} ${theme.spacing.xs}`
      : `7px ${theme.spacing.md}`};
  justify-content: ${({ $isCollapsed }) =>
    $isCollapsed ? "center" : "flex-start"};
  color: ${({ $isActive, theme }) =>
    $isActive ? theme.colors.primary : theme.colors.foregroundSecondary};
  text-decoration: none;
  font-size: ${({ theme }) => theme.typography.fontSize.sm};
  font-weight: ${({ $isActive, theme }) =>
    $isActive
      ? theme.typography.fontWeight.semibold
      : theme.typography.fontWeight.normal};
  background: ${({ $isActive, $isCollapsed, theme }) =>
    $isActive
      ? $isCollapsed
        ? theme.colors.primaryLight
        : theme.colors.primaryLight + "60"
      : "transparent"};
  border-left: none;
  border-radius: ${({ theme }) => theme.borderRadius.md};
  margin: ${({ $isCollapsed, theme }) =>
    $isCollapsed ? `0 ${theme.spacing.xs} 2px` : `1px ${theme.spacing.sm}`};
  position: relative;
  box-sizing: border-box;
  width: ${({ $isCollapsed }) =>
    $isCollapsed ? "calc(100% - 16px)" : "calc(100% - 16px)"};
  max-width: 100%;
  min-width: 0;
  min-height: 36px;
  overflow: ${({ $isCollapsed, $hasBadge }) =>
    $isCollapsed && $hasBadge ? "visible" : "hidden"};
  transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
  ${touchFriendly}
  ${focusVisible}

  /* Active indicator */
  &::before {
    content: "";
    position: absolute;
    left: 0;
    top: 50%;
    transform: translateY(-50%);
    width: 3px;
    height: ${({ $isActive }) => ($isActive ? "60%" : "0%")};
    background: ${({ theme }) => theme.colors.primary};
    border-radius: ${({ theme }) => theme.borderRadius.full};
    transition: height 0.2s cubic-bezier(0.4, 0, 0.2, 1);
    opacity: ${({ $isCollapsed }) => ($isCollapsed ? 0 : 1)};
  }

  /* Collapsed active indicator */
  ${({ $isActive, $isCollapsed, theme }) =>
    $isActive &&
    $isCollapsed &&
    css`
      &::after {
        content: "";
        position: absolute;
        left: 2px;
        top: 50%;
        transform: translateY(-50%);
        width: 3px;
        height: 60%;
        background: ${theme.colors.primary};
        border-radius: ${theme.borderRadius.full};
      }
    `}

  /* Tablet */
  @media (max-width: ${({ theme }) => theme.breakpoints.xl}) {
    min-height: 40px;
    padding: ${({ theme }) => `${theme.spacing.sm} ${theme.spacing.md}`};
    justify-content: flex-start !important;
  }

  /* Mobile */
  @media (max-width: ${({ theme }) => theme.breakpoints.md}) {
    min-height: 44px;
    padding: ${({ theme }) => `${theme.spacing.sm} ${theme.spacing.lg}`};
    font-size: ${({ theme }) => theme.typography.fontSize.base};
    margin: ${({ theme }) => `${theme.spacing.xs} ${theme.spacing.md}`};
    justify-content: flex-start !important;
  }

  &:hover {
    background: ${({ $isActive, $isCollapsed, theme }) =>
      $isActive
        ? $isCollapsed
          ? theme.colors.primaryLight
          : theme.colors.primaryLight + "80"
        : theme.colors.elevation3};
    color: ${({ theme }) => theme.colors.primary};
    transform: ${({ $isCollapsed }) =>
      $isCollapsed ? "scale(1.06)" : "translateX(2px)"};
  }

  &:active {
    transform: scale(0.98);
  }
`;

export const NavLinkLabel = styled.span`
  white-space: nowrap;
  overflow: hidden;
  opacity: ${({ $isCollapsed }) => ($isCollapsed ? 0 : 1)};
  width: ${({ $isCollapsed }) => ($isCollapsed ? 0 : "auto")};
  ${smoothTransition("opacity, width")}

  /* Always show on tablet/mobile */
  @media (max-width: ${({ theme }) => theme.breakpoints.xl}) {
    opacity: 1 !important;
    width: auto !important;
  }
`;

// =============================================================================
// FLYOUT MENU COMPONENTS
// =============================================================================

export const FlyoutContainer = styled.div`
  position: fixed;
  left: 76px;
  top: ${({ $top }) => Math.max($top || 100, 60)}px;
  width: 240px;
  max-height: calc(100vh - 80px);
  overflow-y: auto;
  overflow-x: hidden;
  background: ${({ theme }) => theme.colors.surface};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.borderRadius.lg};
  box-shadow:
    0 10px 40px rgba(0, 0, 0, 0.2),
    0 4px 12px rgba(0, 0, 0, 0.15);
  z-index: 10000;
  opacity: ${({ $isOpen }) => ($isOpen ? 1 : 0)};
  visibility: ${({ $isOpen }) => ($isOpen ? "visible" : "hidden")};
  transform: ${({ $isOpen }) =>
    $isOpen ? "translateX(0) scale(1)" : "translateX(-8px) scale(0.98)"};
  transform-origin: left top;
  transition:
    opacity 0.15s ease-out,
    transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1),
    visibility 0.15s;
  padding: ${({ theme }) => theme.spacing.xs} 0;
  pointer-events: ${({ $isOpen }) => ($isOpen ? "auto" : "none")};

  /* Custom scrollbar */
  &::-webkit-scrollbar {
    width: 4px;
  }
  &::-webkit-scrollbar-thumb {
    background: ${({ theme }) => theme.colors.border};
    border-radius: 4px;
  }

  /* Hide on tablet/mobile - sidebar is always expanded there */
  @media (max-width: ${({ theme }) => theme.breakpoints.xl}) {
    display: none !important;
  }
`;

export const FlyoutHeader = styled.div`
  padding: ${({ theme }) => `${theme.spacing.md} ${theme.spacing.lg}`};
  border-bottom: 1px solid ${({ theme }) => theme.colors.border};
  background: linear-gradient(
    135deg,
    ${({ theme }) => theme.colors.primary}08 0%,
    ${({ theme }) => theme.colors.surface} 100%
  );
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.md};
  margin-bottom: ${({ theme }) => theme.spacing.xs};
`;

export const FlyoutHeaderLabel = styled.span`
  font-size: ${({ theme }) => theme.typography.fontSize.sm};
  font-weight: ${({ theme }) => theme.typography.fontWeight.semibold};
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: ${({ theme }) => theme.colors.foreground};
`;

export const FlyoutList = styled.ul`
  list-style: none;
  padding: ${({ theme }) => `0 ${theme.spacing.sm}`};
  margin: 0;
`;

export const FlyoutItem = styled.li`
  margin: ${({ theme }) => theme.spacing.xs} 0;
`;

export const FlyoutLink = styled(Link)`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.md};
  padding: ${({ theme }) => `${theme.spacing.sm} ${theme.spacing.md}`};
  color: ${({ $isActive, theme }) =>
    $isActive ? theme.colors.primary : theme.colors.foregroundSecondary};
  text-decoration: none;
  font-size: ${({ theme }) => theme.typography.fontSize.sm};
  font-weight: ${({ $isActive, theme }) =>
    $isActive
      ? theme.typography.fontWeight.semibold
      : theme.typography.fontWeight.medium};
  background: ${({ $isActive, theme }) =>
    $isActive ? theme.colors.primaryLight : "transparent"};
  border-radius: ${({ theme }) => theme.borderRadius.md};
  position: relative;
  min-height: 40px;
  transition: all 0.15s ease;

  /* Active indicator */
  &::before {
    content: "";
    position: absolute;
    left: 0;
    top: 50%;
    transform: translateY(-50%);
    width: 3px;
    height: ${({ $isActive }) => ($isActive ? "60%" : "0%")};
    background: ${({ theme }) => theme.colors.primary};
    border-radius: ${({ theme }) => theme.borderRadius.full};
    transition: height 0.2s ease;
  }

  &:hover {
    background: ${({ $isActive, theme }) =>
      $isActive ? theme.colors.primaryLight : theme.colors.elevation3};
    color: ${({ theme }) => theme.colors.primary};
    transform: translateX(4px);

    &::before {
      height: 40%;
    }
  }

  &:active {
    transform: translateX(2px) scale(0.98);
  }
`;

export const FlyoutLabel = styled.span`
  white-space: nowrap;
`;

export const FlyoutBadge = styled.span`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 20px;
  height: 20px;
  padding: 0 6px;
  background: ${({ theme }) => theme.colors.error};
  color: ${({ theme }) => theme.colors.surface};
  border-radius: ${({ theme }) => theme.borderRadius.full};
  font-size: 11px;
  font-weight: ${({ theme }) => theme.typography.fontWeight.bold};
  margin-left: auto;
  box-shadow: 0 2px 6px ${({ theme }) => theme.colors.error}40;
`;

// =============================================================================
// BADGE COMPONENTS
// =============================================================================

export const AlertBadge = styled.span`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: ${({ $isCollapsed }) => ($isCollapsed ? "16px" : "20px")};
  height: ${({ $isCollapsed }) => ($isCollapsed ? "16px" : "20px")};
  padding: 0 ${({ $isCollapsed }) => ($isCollapsed ? "3px" : "5px")};
  background: ${({ theme }) => theme.colors.error};
  color: ${({ theme }) => theme.colors.surface};
  border-radius: ${({ theme }) => theme.borderRadius.full};
  font-size: ${({ $isCollapsed }) => ($isCollapsed ? "9px" : "11px")};
  font-weight: ${({ theme }) => theme.typography.fontWeight.bold};
  margin-left: ${({ $isCollapsed }) => ($isCollapsed ? "0" : "auto")};
  box-shadow: 0 2px 8px ${({ theme }) => theme.colors.error}40;
  animation: ${({ $count }) =>
    $count > 0
      ? css`
          ${pulseAnimation} 2s infinite
        `
      : "none"};
  box-sizing: border-box;
  white-space: nowrap;
  flex-shrink: 0;

  ${({ $isCollapsed }) =>
    $isCollapsed
      ? css`
          position: absolute;
          top: 2px;
          right: 2px;
          margin: 0;
          z-index: 10;
        `
      : css`
          position: relative;
        `}
`;

// =============================================================================
// FOOTER COMPONENTS
// =============================================================================

export const SidebarFooter = styled.div`
  padding: ${({ $isCollapsed, theme }) =>
    $isCollapsed ? theme.spacing.sm : theme.spacing.md};
  border-top: 1px solid ${({ theme }) => theme.colors.border};
  background: ${({ theme }) => theme.colors.elevation2};
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  overflow: hidden;
  flex-shrink: 0;
  display: ${({ $isCollapsed }) => ($isCollapsed ? "none" : "block")};
  transition:
    padding 0.3s ease,
    opacity 0.3s ease;

  /* Always show on tablet/mobile */
  @media (max-width: ${({ theme }) => theme.breakpoints.xl}) {
    display: block !important;
    padding: ${({ theme }) => theme.spacing.md};
  }
`;

export const UserInfo = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm};
  padding: ${({ theme }) => `${theme.spacing.sm} ${theme.spacing.sm}`};
  justify-content: ${({ $isCollapsed }) =>
    $isCollapsed ? "center" : "flex-start"};
  background: ${({ theme }) => theme.colors.surface};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.borderRadius.lg};
  box-sizing: border-box;
  width: 100%;
  max-width: 100%;
  min-width: 0;
  overflow: hidden;
  position: relative;
  transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
  cursor: pointer;

  &:hover {
    border-color: ${({ theme }) => theme.colors.primary}40;
    background: ${({ theme }) => theme.colors.primaryLight}30;
    box-shadow: ${({ theme }) => theme.shadows.sm};
  }

  /* Tooltip for collapsed state */
  ${({ $isCollapsed, theme }) =>
    $isCollapsed &&
    css`
      &::after {
        content: attr(data-user-name);
        position: absolute;
        left: calc(100% + ${theme.spacing.md});
        top: 50%;
        transform: translateY(-50%);
        background: ${theme.colors.foreground};
        color: ${theme.colors.surface};
        padding: ${theme.spacing.xs} ${theme.spacing.sm};
        border-radius: ${theme.borderRadius.md};
        font-size: ${theme.typography.fontSize.sm};
        white-space: nowrap;
        opacity: 0;
        pointer-events: none;
        z-index: 1001;
        box-shadow: ${theme.shadows.lg};
        transition: opacity 0.2s ease 0.2s;
      }

      &:hover::after {
        opacity: 1;
      }
    `}
`;

export const UserAvatar = styled.div`
  width: 32px;
  height: 32px;
  border-radius: ${({ theme }) => theme.borderRadius.full};
  background: linear-gradient(
    135deg,
    ${({ theme }) => theme.colors.primary} 0%,
    ${({ theme }) => theme.colors.accent} 100%
  );
  display: flex;
  align-items: center;
  justify-content: center;
  color: ${({ theme }) => theme.colors.surface};
  font-weight: ${({ theme }) => theme.typography.fontWeight.semibold};
  font-size: 11px;
  flex-shrink: 0;
  letter-spacing: 0.02em;
  transition: transform 0.2s ease;

  ${UserInfo}:hover & {
    transform: scale(1.05);
  }
`;

export const UserDetails = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;
  flex: 1;
  min-width: 0;
  opacity: ${({ $isCollapsed }) => ($isCollapsed ? 0 : 1)};
  width: ${({ $isCollapsed }) => ($isCollapsed ? 0 : "auto")};
  overflow: hidden;
  ${smoothTransition("opacity, width")}

  /* Always show on tablet/mobile */
  @media (max-width: ${({ theme }) => theme.breakpoints.xl}) {
    opacity: 1 !important;
    width: auto !important;
  }
`;

export const UserName = styled.span`
  font-size: ${({ theme }) => theme.typography.fontSize.sm};
  font-weight: ${({ theme }) => theme.typography.fontWeight.semibold};
  color: ${({ theme }) => theme.colors.foreground};
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

export const UserRole = styled.span`
  font-size: ${({ theme }) => theme.typography.fontSize.xs};
  color: ${({ theme }) => theme.colors.muted};
  text-transform: capitalize;
`;
