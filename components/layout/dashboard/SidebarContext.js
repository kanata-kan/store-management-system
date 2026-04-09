/**
 * Sidebar Context
 * 
 * Context for managing sidebar open/close state across TopBar and Sidebar components.
 */

"use client";

import { createContext, useContext, useState, useEffect, useMemo, useCallback } from "react";

// =============================================================================
// VIEWPORT BREAKPOINTS - Single Source of Truth
// =============================================================================
const BREAKPOINTS = {
  mobile: 768,
  tablet: 1280,
};

/**
 * Custom hook for viewport detection
 * Returns the current viewport mode based on window width
 */
function useViewportMode() {
  const [viewportMode, setViewportMode] = useState('desktop');

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const updateViewportMode = () => {
      const width = window.innerWidth;
      if (width < BREAKPOINTS.mobile) {
        setViewportMode('mobile');
      } else if (width < BREAKPOINTS.tablet) {
        setViewportMode('tablet');
      } else {
        setViewportMode('desktop');
      }
    };

    // Set initial value
    updateViewportMode();

    // Listen for resize
    window.addEventListener('resize', updateViewportMode);
    return () => window.removeEventListener('resize', updateViewportMode);
  }, []);

  return viewportMode;
}

const SidebarContext = createContext({
  // Mobile/Tablet: hamburger menu state
  isOpen: false,
  toggleSidebar: () => {},
  closeSidebar: () => {},
  openSidebar: () => {},
  
  // Desktop: collapse preference (user setting)
  isCollapsed: false,
  toggleCollapse: () => {},
  
  // Viewport detection - derived state
  viewportMode: 'desktop', // 'desktop' | 'tablet' | 'mobile'
  isMobile: false,         // viewportMode === 'mobile' || viewportMode === 'tablet'
  
  // Computed: effective collapsed state (respects viewport)
  effectiveCollapsed: false, // Desktop: uses isCollapsed, Mobile/Tablet: always false
});

/**
 * SidebarProvider Component
 * Provides sidebar state to children components
 */
export function SidebarProvider({ children }) {
  // ==========================================================================
  // STATE: Mobile/Tablet hamburger menu
  // ==========================================================================
  const [isOpen, setIsOpen] = useState(false);
  
  // ==========================================================================
  // STATE: Desktop collapse preference (persisted)
  // ==========================================================================
  const [isCollapsed, setIsCollapsed] = useState(false);

  // ==========================================================================
  // DERIVED: Viewport mode from custom hook
  // ==========================================================================
  const viewportMode = useViewportMode();
  
  // ==========================================================================
  // COMPUTED: Derived values based on viewport
  // ==========================================================================
  const isMobile = useMemo(() => 
    viewportMode === 'mobile' || viewportMode === 'tablet',
    [viewportMode]
  );
  
  // CRITICAL: On mobile/tablet, sidebar is NEVER collapsed (always expanded when open)
  const effectiveCollapsed = useMemo(() => 
    isMobile ? false : isCollapsed,
    [isMobile, isCollapsed]
  );

  // ==========================================================================
  // EFFECT: Load collapsed preference from localStorage
  // ==========================================================================
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const saved = localStorage.getItem("sidebarCollapsed");
    if (saved !== null) {
      setIsCollapsed(saved === "true");
    }
  }, []);

  // ==========================================================================
  // EFFECT: Auto-close mobile sidebar on viewport change to desktop
  // ==========================================================================
  useEffect(() => {
    if (!isMobile && isOpen) {
      setIsOpen(false);
    }
  }, [isMobile, isOpen]);

  // ==========================================================================
  // ACTIONS: Sidebar controls
  // ==========================================================================
  const toggleSidebar = useCallback(() => {
    setIsOpen((prev) => !prev);
  }, []);

  const closeSidebar = useCallback(() => {
    setIsOpen(false);
  }, []);

  const openSidebar = useCallback(() => {
    setIsOpen(true);
  }, []);

  const toggleCollapse = useCallback(() => {
    // Only works on desktop
    if (isMobile) return;
    
    setIsCollapsed((prev) => {
      const newState = !prev;
      localStorage.setItem("sidebarCollapsed", String(newState));
      return newState;
    });
  }, [isMobile]);

  // ==========================================================================
  // CONTEXT VALUE
  // ==========================================================================
  const contextValue = useMemo(() => ({
    // Raw state
    isOpen,
    isCollapsed,
    
    // Actions
    toggleSidebar,
    closeSidebar,
    openSidebar,
    toggleCollapse,
    
    // Viewport info
    viewportMode,
    isMobile,
    
    // CRITICAL: Use this for rendering decisions, not isCollapsed directly!
    effectiveCollapsed,
  }), [isOpen, isCollapsed, viewportMode, isMobile, effectiveCollapsed, 
      toggleSidebar, closeSidebar, openSidebar, toggleCollapse]);

  return (
    <SidebarContext.Provider value={contextValue}>
      {children}
    </SidebarContext.Provider>
  );
}

/**
 * useSidebar Hook
 * Hook to access sidebar state and functions
 */
export function useSidebar() {
  const context = useContext(SidebarContext);
  if (!context) {
    throw new Error("useSidebar must be used within SidebarProvider");
  }
  return context;
}

