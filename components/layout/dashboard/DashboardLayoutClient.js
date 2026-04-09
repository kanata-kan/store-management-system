/**
 * Dashboard Layout Client Component
 *
 * Client Component wrapper for styled-components in dashboard layout.
 */

"use client";

import styled from "styled-components";
import { theme } from "@/styles/theme.js";
import { SidebarProvider, useSidebar } from "./SidebarContext.js";
import RouteProgress from "@/components/ui/loading/RouteProgress.js";

const LayoutContainer = styled.div`
  display: flex;
  min-height: calc(100vh - var(--env-banner-height, 0px));
  min-height: calc(
    100dvh - var(--env-banner-height, 0px)
  ); /* Dynamic viewport height for mobile */
  background-color: ${(props) => props.theme.colors.background};
  overflow-x: hidden; /* Prevent horizontal scroll on entire layout */
  width: 100%;
  box-sizing: border-box;
  padding-bottom: env(safe-area-inset-bottom, 0px);
`;

const MainContent = styled.main`
  flex: 1;
  display: flex;
  flex-direction: column;
  margin-left: ${(props) => (props.$isCollapsed ? "72px" : "260px")};
  transition: margin-left 0.3s ease;
  min-width: 0; /* Allow flex item to shrink below content size */
  overflow: hidden; /* Prevent overflow at main level */

  @media (max-width: ${(props) => props.theme.breakpoints.xl}) {
    margin-left: 0;
  }
`;

const ContentWrapper = styled.div`
  flex: 1;
  padding: ${(props) => props.theme.spacing.xl};
  overflow-y: auto;
  overflow-x: auto;
  width: 100%;
  max-width: 100%;
  box-sizing: border-box;
  min-width: 0; /* Allow flex item to shrink below content size */
  /* Safe area support for notched devices */
  padding-bottom: calc(
    ${(props) => props.theme.spacing.xl} + env(safe-area-inset-bottom, 0px)
  );

  @media (max-width: ${(props) => props.theme.breakpoints.md}) {
    padding: ${(props) => props.theme.spacing.md};
    padding-bottom: calc(
      ${(props) => props.theme.spacing.md} + env(safe-area-inset-bottom, 0px)
    );
  }

  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    padding: ${(props) => props.theme.spacing.sm};
    padding-bottom: calc(
      ${(props) => props.theme.spacing.sm} + env(safe-area-inset-bottom, 0px)
    );
  }

  /* Smooth scrolling on mobile */
  -webkit-overflow-scrolling: touch;
`;

function LayoutContent({ children, sidebar, topBar }) {
  const { isCollapsed } = useSidebar();

  return (
    <LayoutContainer>
      <RouteProgress />
      {sidebar}
      <MainContent $isCollapsed={isCollapsed}>
        {topBar}
        <ContentWrapper>{children}</ContentWrapper>
      </MainContent>
    </LayoutContainer>
  );
}

export default function DashboardLayoutClient({ children, sidebar, topBar }) {
  return (
    <SidebarProvider>
      <LayoutContent sidebar={sidebar} topBar={topBar}>
        {children}
      </LayoutContent>
    </SidebarProvider>
  );
}
