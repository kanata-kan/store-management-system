/**
 * Dashboard Sidebar Client Component
 *
 * Domain-Oriented Navigation System
 * Client Component that handles interactive sidebar functionality.
 * Manages mobile menu toggle, active route highlighting, and collapsible domains.
 */

"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import { AppIcon } from "@/components/ui/icon";
import { useSidebar } from "./SidebarContext.js";

import {
  NAVIGATION_DOMAINS,
  getUserInitials,
  isPathInDomain,
  isItemActive,
  getInitialExpandedDomain,
  getFilteredDomains,
  formatUserRole,
} from "./Sidebar.config.js";

import {
  Overlay,
  SidebarContainer,
  SidebarHeader,
  LogoImage,
  ToggleButton,
  Nav,
  NavList,
  NavItem,
  DomainSection,
  DomainSeparator,
  DomainHeader,
  DomainHeaderLabel,
  DomainHeaderIcon,
  DomainContent,
  NavLink,
  NavLinkLabel,
  AlertBadge,
  FlyoutContainer,
  FlyoutHeader,
  FlyoutHeaderLabel,
  FlyoutList,
  FlyoutItem,
  FlyoutLink,
  FlyoutLabel,
  FlyoutBadge,
  SidebarFooter,
  UserInfo,
  UserAvatar,
  UserDetails,
  UserName,
  UserRole,
} from "./Sidebar.styles.js";

// =============================================================================
// CUSTOM HOOKS
// =============================================================================

/**
 * Hook to manage expanded domains state
 */
function useExpandedDomains(pathname, isManager) {
  const [expandedDomains, setExpandedDomains] = useState(() => {
    const initialDomain = getInitialExpandedDomain(pathname, isManager);
    return { [initialDomain]: true };
  });

  useEffect(() => {
    const activeDomain = NAVIGATION_DOMAINS.find((domain) => {
      if (domain.managerOnly && !isManager) return false;
      return isPathInDomain(pathname, domain);
    });

    if (activeDomain) {
      setExpandedDomains((prev) => ({
        ...prev,
        [activeDomain.id]: true,
      }));
    }
  }, [pathname, isManager]);

  const toggleDomain = useCallback((domainId) => {
    setExpandedDomains((prev) => ({
      ...prev,
      [domainId]: !prev[domainId],
    }));
  }, []);

  return { expandedDomains, toggleDomain };
}

/**
 * Hook to manage flyout menu state (collapsed sidebar)
 */
function useFlyoutMenu(isCollapsed, pathname) {
  const [openFlyout, setOpenFlyout] = useState(null);
  const [flyoutPosition, setFlyoutPosition] = useState({ top: 0 });
  const domainRefs = useRef({});

  const openFlyoutForDomain = useCallback((domainId, domainElement) => {
    if (domainElement) {
      const rect = domainElement.getBoundingClientRect();
      setFlyoutPosition({ top: rect.top });
    }
    setOpenFlyout((prev) => (prev === domainId ? null : domainId));
  }, []);

  const closeFlyout = useCallback(() => {
    setOpenFlyout(null);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (openFlyout) {
        const flyoutElement = document.querySelector(
          `[data-flyout-id="${openFlyout}"]`
        );
        const domainElement = domainRefs.current[openFlyout];

        if (
          flyoutElement &&
          !flyoutElement.contains(event.target) &&
          domainElement &&
          !domainElement.contains(event.target)
        ) {
          closeFlyout();
        }
      }
    };

    if (openFlyout) {
      document.addEventListener("mousedown", handleClickOutside);
      return () =>
        document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [openFlyout, closeFlyout]);

  useEffect(() => {
    closeFlyout();
  }, [pathname, closeFlyout]);

  useEffect(() => {
    if (!isCollapsed) {
      closeFlyout();
    }
  }, [isCollapsed, closeFlyout]);

  return {
    openFlyout,
    flyoutPosition,
    domainRefs,
    openFlyoutForDomain,
    closeFlyout,
  };
}

/**
 * Hook to handle swipe gestures on mobile
 */
function useSwipeToClose(isOpen, closeSidebar) {
  const swipeRef = useRef({ startX: 0, startY: 0, isSwiping: false });

  useEffect(() => {
    if (typeof window === "undefined" || !isOpen) return;

    const handleTouchStart = (e) => {
      const touch = e.touches[0];
      swipeRef.current = {
        startX: touch.clientX,
        startY: touch.clientY,
        isSwiping: false,
      };
    };

    const handleTouchMove = (e) => {
      if (!swipeRef.current.startX) return;

      const touch = e.touches[0];
      const deltaX = touch.clientX - swipeRef.current.startX;
      const deltaY = touch.clientY - swipeRef.current.startY;

      if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > 10) {
        swipeRef.current.isSwiping = true;
      }
    };

    const handleTouchEnd = (e) => {
      if (!swipeRef.current.isSwiping || !swipeRef.current.startX) {
        swipeRef.current = { startX: 0, startY: 0, isSwiping: false };
        return;
      }

      const touch = e.changedTouches[0];
      const deltaX = touch.clientX - swipeRef.current.startX;

      if (deltaX < -100) {
        closeSidebar();
      }

      swipeRef.current = { startX: 0, startY: 0, isSwiping: false };
    };

    const sidebarElement = document.querySelector("[data-sidebar-container]");
    if (sidebarElement) {
      sidebarElement.addEventListener("touchstart", handleTouchStart, {
        passive: true,
      });
      sidebarElement.addEventListener("touchmove", handleTouchMove, {
        passive: true,
      });
      sidebarElement.addEventListener("touchend", handleTouchEnd, {
        passive: true,
      });

      return () => {
        sidebarElement.removeEventListener("touchstart", handleTouchStart);
        sidebarElement.removeEventListener("touchmove", handleTouchMove);
        sidebarElement.removeEventListener("touchend", handleTouchEnd);
      };
    }
  }, [isOpen, closeSidebar]);
}

// =============================================================================
// SUB-COMPONENTS
// =============================================================================

/**
 * Navigation Item Component
 */
function NavItemComponent({
  item,
  pathname,
  isCollapsed,
  alertsCount,
  onClose,
}) {
  const isActive = isItemActive(pathname, item.href);
  const hasBadge = item.showBadge && alertsCount > 0;

  return (
    <NavItem>
      <NavLink
        href={item.href}
        $isActive={isActive}
        $isCollapsed={isCollapsed}
        $hasBadge={hasBadge}
        onClick={onClose}
        title={isCollapsed ? item.label : undefined}
        prefetch={true}
      >
        <AppIcon
          name={item.icon}
          size="sm"
          color={isActive ? "primary" : "muted"}
        />
        <NavLinkLabel $isCollapsed={isCollapsed}>{item.label}</NavLinkLabel>
        {hasBadge && (
          <AlertBadge $count={alertsCount} $isCollapsed={isCollapsed}>
            {alertsCount > 99 ? "99+" : alertsCount}
          </AlertBadge>
        )}
      </NavLink>
    </NavItem>
  );
}

/**
 * Flyout Menu Component (for collapsed sidebar)
 */
function FlyoutMenu({ domain, isOpen, top, pathname, alertsCount, onClose }) {
  const [mounted, setMounted] = useState(false);
  const hasActiveItem = domain.items.some((item) =>
    isItemActive(pathname, item.href)
  );

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  return createPortal(
    <FlyoutContainer data-flyout-id={domain.id} $isOpen={isOpen} $top={top}>
      <FlyoutHeader>
        <AppIcon
          name={domain.icon}
          size="sm"
          color={hasActiveItem ? "primary" : "muted"}
        />
        <FlyoutHeaderLabel>{domain.label}</FlyoutHeaderLabel>
      </FlyoutHeader>
      <FlyoutList>
        {domain.items.map((item) => {
          const isActive = isItemActive(pathname, item.href);
          const hasBadge = item.showBadge && alertsCount > 0;

          return (
            <FlyoutItem key={item.href}>
              <FlyoutLink
                href={item.href}
                $isActive={isActive}
                onClick={onClose}
                prefetch={true}
              >
                <AppIcon
                  name={item.icon}
                  size="sm"
                  color={isActive ? "primary" : "muted"}
                />
                <FlyoutLabel>{item.label}</FlyoutLabel>
                {hasBadge && (
                  <FlyoutBadge>
                    {alertsCount > 99 ? "99+" : alertsCount}
                  </FlyoutBadge>
                )}
              </FlyoutLink>
            </FlyoutItem>
          );
        })}
      </FlyoutList>
    </FlyoutContainer>,
    document.body
  );
}

/**
 * Domain Section Component
 */
function DomainSectionComponent({
  domain,
  index,
  totalDomains,
  pathname,
  isCollapsed,
  isExpanded,
  isFlyoutOpen,
  flyoutPosition,
  alertsCount,
  domainRefs,
  onDomainClick,
  onNavClose,
  onFlyoutClose,
  isMobile = false,
}) {
  const hasActiveItem = domain.items.some((item) =>
    isItemActive(pathname, item.href)
  );

  const handleClick = (e) => {
    onDomainClick(domain.id, e, domainRefs.current[domain.id]);
  };

  return (
    <DomainSection $isCollapsed={isCollapsed}>
      <DomainHeader
        ref={(el) => {
          if (el) domainRefs.current[domain.id] = el;
        }}
        $isCollapsed={isCollapsed}
        $isFlyoutOpen={isFlyoutOpen}
        onClick={handleClick}
        title={isCollapsed ? domain.label : undefined}
        data-domain-id={domain.id}
      >
        <AppIcon
          name={domain.icon}
          size={isCollapsed ? "md" : "sm"}
          color={hasActiveItem ? "primary" : "muted"}
        />
        <DomainHeaderLabel $isCollapsed={isCollapsed}>
          {domain.label}
        </DomainHeaderLabel>
        {!isCollapsed && (
          <DomainHeaderIcon $isExpanded={isExpanded}>
            <AppIcon name="chevronRight" size="xs" color="muted" />
          </DomainHeaderIcon>
        )}
      </DomainHeader>

      <DomainContent $isExpanded={isExpanded} $isCollapsed={isCollapsed}>
        {domain.items.map((item) => (
          <NavItemComponent
            key={item.href}
            item={item}
            pathname={pathname}
            isCollapsed={isCollapsed}
            alertsCount={alertsCount}
            onClose={onNavClose}
          />
        ))}
      </DomainContent>

      {isCollapsed && !isMobile && index < totalDomains - 1 && (
        <DomainSeparator />
      )}

      {/* Flyout only on desktop when collapsed */}
      {isCollapsed && !isMobile && (
        <FlyoutMenu
          domain={domain}
          isOpen={isFlyoutOpen}
          top={flyoutPosition.top}
          pathname={pathname}
          alertsCount={alertsCount}
          onClose={onFlyoutClose}
        />
      )}
    </DomainSection>
  );
}

/**
 * User Footer Component
 */
function UserFooter({ user, isCollapsed }) {
  const userName = user?.name || "Utilisateur";
  const userRole = formatUserRole(user?.role);
  const tooltipText = isCollapsed ? `${userName} - ${userRole}` : undefined;

  return (
    <SidebarFooter $isCollapsed={isCollapsed}>
      <UserInfo $isCollapsed={isCollapsed} data-user-name={tooltipText}>
        <UserAvatar>{getUserInitials(userName)}</UserAvatar>
        <UserDetails $isCollapsed={isCollapsed}>
          <UserName>{userName}</UserName>
          <UserRole>{userRole}</UserRole>
        </UserDetails>
      </UserInfo>
    </SidebarFooter>
  );
}

// =============================================================================
// MAIN COMPONENT
// =============================================================================

export default function SidebarClient({ user, alertsCount = 0 }) {
  const pathname = usePathname();
  const {
    isOpen,
    closeSidebar,
    effectiveCollapsed, // Use this instead of isCollapsed for rendering
    toggleCollapse,
    isMobile,
  } = useSidebar();
  const isManager = user?.role === "manager";

  const { expandedDomains, toggleDomain } = useExpandedDomains(
    pathname,
    isManager
  );
  const {
    openFlyout,
    flyoutPosition,
    domainRefs,
    openFlyoutForDomain,
    closeFlyout,
  } = useFlyoutMenu(effectiveCollapsed, pathname);

  useSwipeToClose(isOpen, closeSidebar);

  const handleDomainClick = useCallback(
    (domainId, event, domainElement) => {
      // Only use flyout on desktop when collapsed
      if (effectiveCollapsed && !isMobile) {
        event.preventDefault();
        event.stopPropagation();
        openFlyoutForDomain(domainId, domainElement);
      } else {
        toggleDomain(domainId);
      }
    },
    [effectiveCollapsed, isMobile, openFlyoutForDomain, toggleDomain]
  );

  const handleFlyoutClose = useCallback(() => {
    closeFlyout();
    // Only close sidebar on mobile/tablet, NOT on desktop
    if (isMobile) {
      closeSidebar();
    }
  }, [closeFlyout, closeSidebar, isMobile]);

  // Handle navigation link click - close sidebar only on mobile
  const handleNavClose = useCallback(() => {
    if (isMobile) {
      closeSidebar();
    }
  }, [isMobile, closeSidebar]);

  const filteredDomains = getFilteredDomains(isManager);

  return (
    <>
      <Overlay $isOpen={isOpen} onClick={closeSidebar} />

      <SidebarContainer
        $isOpen={isOpen}
        $isCollapsed={effectiveCollapsed}
        data-sidebar-container
      >
        <SidebarHeader $isCollapsed={effectiveCollapsed}>
          <LogoImage
            $isCollapsed={effectiveCollapsed}
            src="/assets/logo/abidin-logo.png"
            alt="Abidin Électroménager"
          />
          {/* Only show toggle button on desktop */}
          {!isMobile && (
            <ToggleButton
              onClick={toggleCollapse}
              title={effectiveCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              aria-label={
                effectiveCollapsed ? "Expand sidebar" : "Collapse sidebar"
              }
            >
              <AppIcon
                name={effectiveCollapsed ? "chevronRight" : "chevronLeft"}
                size="sm"
                color="foreground"
              />
            </ToggleButton>
          )}
        </SidebarHeader>

        <Nav>
          <NavList>
            {filteredDomains.map((domain, index) => (
              <DomainSectionComponent
                key={domain.id}
                domain={domain}
                index={index}
                totalDomains={filteredDomains.length}
                pathname={pathname}
                isCollapsed={effectiveCollapsed}
                isExpanded={expandedDomains[domain.id] || false}
                isFlyoutOpen={openFlyout === domain.id}
                flyoutPosition={flyoutPosition}
                alertsCount={alertsCount}
                domainRefs={domainRefs}
                onDomainClick={handleDomainClick}
                onNavClose={handleNavClose}
                onFlyoutClose={handleFlyoutClose}
                isMobile={isMobile}
              />
            ))}
          </NavList>
        </Nav>

        <UserFooter user={user} isCollapsed={effectiveCollapsed} />
      </SidebarContainer>
    </>
  );
}
