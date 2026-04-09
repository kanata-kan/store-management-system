/**
 * Cashier Header
 *
 * Client Component that displays cashier name and logout button.
 * Handles logout functionality with API call.
 */

"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import styled from "styled-components";
import { AppIcon } from "@/components/ui";

const HeaderContainer = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: ${(props) => props.theme.spacing.sm}
    ${(props) => props.theme.spacing.lg};
  gap: ${(props) => props.theme.spacing.md};
  min-height: 48px;
  /* Add safe area support for notched devices */
  padding-top: calc(
    ${(props) => props.theme.spacing.sm} + env(safe-area-inset-top, 0px)
  );
  border-bottom: 1px solid ${(props) => props.theme.colors.border};

  @media (max-width: ${(props) => props.theme.breakpoints.md}) {
    padding: ${(props) => props.theme.spacing.sm}
      ${(props) => props.theme.spacing.md};
    padding-top: calc(
      ${(props) => props.theme.spacing.sm} + env(safe-area-inset-top, 0px)
    );
    gap: ${(props) => props.theme.spacing.sm};
  }

  /* Mobile-first: Compact app-like header */
  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    padding: ${(props) => props.theme.spacing.xs}
      ${(props) => props.theme.spacing.sm};
    padding-top: calc(
      ${(props) => props.theme.spacing.xs} + env(safe-area-inset-top, 0px)
    );
    gap: ${(props) => props.theme.spacing.xs};
    min-height: 44px;
  }
`;

const UserInfo = styled.div`
  display: flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.sm};
`;

const UserLabel = styled.span`
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  color: ${(props) => props.theme.colors.muted};
  font-weight: ${(props) => props.theme.typography.fontWeight.normal};

  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    font-size: ${(props) => props.theme.typography.fontSize.xs};
  }
`;

const UserName = styled.span`
  font-size: ${(props) => props.theme.typography.fontSize.base};
  font-weight: ${(props) => props.theme.typography.fontWeight.semibold};
  color: ${(props) => props.theme.colors.foreground};

  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    font-size: ${(props) => props.theme.typography.fontSize.sm};
  }
`;

const HeaderActions = styled.div`
  display: flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.sm};
`;

const DashboardLink = styled(Link)`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: ${(props) => props.theme.spacing.xs};
  padding: ${(props) => props.theme.spacing.sm}
    ${(props) => props.theme.spacing.md};
  background-color: ${(props) => props.theme.colors.primary};
  border: none;
  border-radius: ${(props) => props.theme.borderRadius.md};
  cursor: pointer;
  transition: all ${(props) => props.theme.motion.duration.fast}
    ${(props) => props.theme.motion.easing.easeOut};
  min-height: 44px;
  color: white;
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  font-weight: ${(props) => props.theme.typography.fontWeight.medium};
  text-decoration: none;

  &:hover {
    background-color: ${(props) => props.theme.colors.primaryHover};
    transform: translateY(-1px);
  }

  &:active {
    transform: scale(0.98);
  }

  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    min-height: 40px;
    padding: ${(props) => props.theme.spacing.xs}
      ${(props) => props.theme.spacing.sm};
    font-size: ${(props) => props.theme.typography.fontSize.xs};
  }
`;

const LogoutButton = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: ${(props) => props.theme.spacing.sm};
  background-color: transparent;
  border: none;
  border-radius: ${(props) => props.theme.borderRadius.md};
  cursor: pointer;
  transition: all ${(props) => props.theme.motion.duration.fast}
    ${(props) => props.theme.motion.easing.easeOut};
  min-height: 44px; /* Touch-friendly - minimum for accessibility */
  min-width: 44px; /* Ensure square touch target */
  color: ${(props) => props.theme.colors.foregroundSecondary};

  &:hover:not(:disabled) {
    background-color: ${(props) => props.theme.colors.surfaceHover};
    color: ${(props) => props.theme.colors.error};
  }

  &:active:not(:disabled) {
    background-color: ${(props) => props.theme.colors.errorLight};
    transform: scale(0.95);
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  /* Mobile-first: Icon-only, app-like style */
  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    min-height: 40px;
    min-width: 40px;
    padding: ${(props) => props.theme.spacing.xs};
  }
`;

export default function CashierHeader({ user }) {
  const router = useRouter();

  const handleLogout = async () => {
    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "include",
      });

      if (response.ok) {
        router.push("/login");
        router.refresh();
      }
    } catch (error) {
      console.error("Logout error:", error);
      // Even if logout fails, redirect to login
      router.push("/login");
    }
  };

  const isManager = user?.role === "manager";

  return (
    <HeaderContainer>
      <UserInfo>
        <UserLabel>{isManager ? "Manager:" : "Caissier:"}</UserLabel>
        <UserName>{user?.name || "Utilisateur"}</UserName>
      </UserInfo>
      <HeaderActions>
        {isManager && (
          <DashboardLink href="/dashboard">
            <AppIcon name="dashboard" size="sm" color="white" />
            Dashboard
          </DashboardLink>
        )}
        <LogoutButton onClick={handleLogout} aria-label="Déconnexion">
          <AppIcon name="logout" size="md" color="foregroundSecondary" />
        </LogoutButton>
      </HeaderActions>
    </HeaderContainer>
  );
}
