/**
 * Cashier Navigation
 *
 * Client Component that provides minimal navigation for cashier panel.
 * Four links: Fast Selling, Orders, Daily Summary, and Invoices.
 */

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import styled from "styled-components";
import { AppIcon } from "@/components/ui";

const NavigationContainer = styled.nav`
  display: flex;
  align-items: center;
  padding: 0 ${(props) => props.theme.spacing.xl};
  gap: ${(props) => props.theme.spacing.sm};

  @media (max-width: ${(props) => props.theme.breakpoints.md}) {
    padding: 0 ${(props) => props.theme.spacing.md};
    flex-wrap: wrap;
  }

  /* Mobile-first: Bottom-fixed navigation for easy thumb access - App-like design */
  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    position: fixed;
    bottom: 0;
    left: 0;
    right: 0;
    background-color: ${(props) => props.theme.colors.surface};
    border-top: 1px solid ${(props) => props.theme.colors.border};
    padding: ${(props) => props.theme.spacing.sm}
      ${(props) => props.theme.spacing.md};
    /* Add safe area support for devices with home indicator */
    padding-bottom: calc(
      ${(props) => props.theme.spacing.sm} + env(safe-area-inset-bottom, 0px)
    );
    box-shadow: 0 -1px 3px rgba(0, 0, 0, 0.08);
    z-index: 1000;
    justify-content: space-around;
    gap: 0;
    /* Prevent horizontal scroll */
    overflow-x: hidden;
    /* Backdrop blur for modern app feel (if supported) */
    backdrop-filter: blur(10px);
    background-color: ${(props) => props.theme.colors.surface}dd;
  }
`;

const NavLink = styled(Link)`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: ${(props) => props.theme.spacing.sm};
  padding: ${(props) => props.theme.spacing.md}
    ${(props) => props.theme.spacing.lg};
  font-size: ${(props) => props.theme.typography.fontSize.base};
  font-weight: ${(props) =>
    props.$isActive
      ? props.theme.typography.fontWeight.semibold
      : props.theme.typography.fontWeight.medium};
  color: ${(props) =>
    props.$isActive
      ? props.theme.colors.primary
      : props.theme.colors.foregroundSecondary};
  text-decoration: none;
  border-bottom: 2px solid
    ${(props) => (props.$isActive ? props.theme.colors.primary : "transparent")};
  transition: all ${(props) => props.theme.motion.duration.fast}
    ${(props) => props.theme.motion.easing.easeOut};
  min-height: 44px; /* Touch-friendly - minimum for accessibility */
  cursor: pointer;
  flex: 1; /* Mobile: Equal width for bottom nav */
  position: relative;
  background-color: transparent;
  border: none;

  /* Icon container styling for better alignment */
  > span:first-of-type {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    width: 20px;
    height: 20px;
  }

  /* Text styling */
  > span:last-of-type {
    white-space: nowrap;
  }

  &:hover {
    color: ${(props) => props.theme.colors.primary};
    background-color: ${(props) => props.theme.colors.primaryLight};
  }

  /* Mobile-first: Icon-only navigation, app-like design */
  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    flex-direction: column;
    gap: 0;
    padding: ${(props) => props.theme.spacing.sm}
      ${(props) => props.theme.spacing.xs};
    min-height: 56px; /* Standard mobile nav height */
    border-bottom: none;
    border-top: none;
    border-radius: ${(props) => props.theme.borderRadius.md};
    /* Active state with subtle background */
    background-color: ${(props) =>
      props.$isActive ? props.theme.colors.primaryLight : "transparent"};
    transition: background-color ${(props) => props.theme.motion.duration.fast}
      ${(props) => props.theme.motion.easing.easeOut};

    /* Icon styling on mobile - larger and centered */
    > span:first-of-type {
      width: 28px;
      height: 28px;
      margin-bottom: 0;
    }

    /* Hide text on mobile - icon only */
    > span:last-of-type {
      display: none;
    }

    &:active {
      background-color: ${(props) => props.theme.colors.primaryLight};
      opacity: 0.8;
      transform: scale(0.95);
    }
  }
`;

export default function CashierNavigation() {
  const pathname = usePathname();

  return (
    <NavigationContainer>
      <NavLink
        href="/cashier"
        $isActive={pathname === "/cashier"}
        prefetch={true}
      >
        <span>
          <AppIcon
            name="sale"
            size="md"
            color={pathname === "/cashier" ? "primary" : "foregroundSecondary"}
          />
        </span>
        <span>Vente rapide</span>
      </NavLink>
      <NavLink
        href="/cashier/orders"
        $isActive={pathname === "/cashier/orders"}
        prefetch={true}
      >
        <span>
          <AppIcon
            name="shopping-cart"
            size="md"
            color={
              pathname === "/cashier/orders" ? "primary" : "foregroundSecondary"
            }
          />
        </span>
        <span>Commandes</span>
      </NavLink>
      <NavLink
        href="/cashier/daily-summary"
        $isActive={pathname === "/cashier/daily-summary"}
        prefetch={true}
      >
        <span>
          <AppIcon
            name="calendar"
            size="md"
            color={
              pathname === "/cashier/daily-summary"
                ? "primary"
                : "foregroundSecondary"
            }
          />
        </span>
        <span>Résumé quotidien</span>
      </NavLink>
      <NavLink
        href="/cashier/invoices"
        $isActive={pathname === "/cashier/invoices"}
        prefetch={true}
      >
        <span>
          <AppIcon
            name="invoice"
            size="md"
            color={
              pathname === "/cashier/invoices"
                ? "primary"
                : "foregroundSecondary"
            }
          />
        </span>
        <span>Mes factures</span>
      </NavLink>
      <NavLink
        href="/cashier/guarantees"
        $isActive={pathname === "/cashier/guarantees"}
        prefetch={true}
      >
        <span>
          <AppIcon
            name="shield"
            size="md"
            color={
              pathname === "/cashier/guarantees"
                ? "primary"
                : "foregroundSecondary"
            }
          />
        </span>
        <span>Garanties</span>
      </NavLink>
    </NavigationContainer>
  );
}
