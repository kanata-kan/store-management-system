/**
 * Toast Provider Component
 *
 * Provides toast notification context and container.
 * Must wrap the app to enable toast notifications.
 */

"use client";

import {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
} from "react";
import styled from "styled-components";
import { AppIcon } from "@/components/ui/icon";
import { fadeIn, slideUp } from "@/components/motion";

const ToastContext = createContext(null);

const ToastContainer = styled.div`
  position: fixed;
  top: ${(props) => props.theme.spacing.lg};
  right: ${(props) => props.theme.spacing.lg};
  z-index: 9999;
  display: flex;
  flex-direction: column;
  gap: ${(props) => props.theme.spacing.sm};
  pointer-events: none;
  max-width: 400px;
  width: 100%;

  @media (max-width: ${(props) => props.theme.breakpoints.md}) {
    top: ${(props) => props.theme.spacing.md};
    right: ${(props) => props.theme.spacing.md};
    left: ${(props) => props.theme.spacing.md};
    max-width: none;
  }
`;

const ToastWrapper = styled.div`
  pointer-events: auto;
  ${fadeIn}
  ${slideUp}
`;

const ToastItem = styled.div`
  background-color: ${(props) => props.theme.colors.surface};
  border: 1px solid
    ${(props) => {
      switch (props.$variant) {
        case "success":
          return props.theme.colors.success;
        case "error":
          return props.theme.colors.error;
        case "warning":
          return props.theme.colors.warning;
        default:
          return props.theme.colors.border;
      }
    }};
  border-left: 4px solid
    ${(props) => {
      switch (props.$variant) {
        case "success":
          return props.theme.colors.success;
        case "error":
          return props.theme.colors.error;
        case "warning":
          return props.theme.colors.warning;
        default:
          return props.theme.colors.primary;
      }
    }};
  border-radius: ${(props) => props.theme.borderRadius.md};
  padding: ${(props) => props.theme.spacing.md};
  box-shadow: ${(props) => props.theme.shadows.lg};
  display: flex;
  align-items: flex-start;
  gap: ${(props) => props.theme.spacing.sm};
  position: relative;
  animation: slideInRight 0.3s ${(props) => props.theme.motion.easing.easeOut};

  @keyframes slideInRight {
    from {
      transform: translateX(100%);
      opacity: 0;
    }
    to {
      transform: translateX(0);
      opacity: 1;
    }
  }
`;

const ToastIcon = styled.div`
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-top: 2px;
`;

const ToastContent = styled.div`
  flex: 1;
  min-width: 0;
`;

const ToastTitle = styled.div`
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  font-weight: ${(props) => props.theme.typography.fontWeight.semibold};
  color: ${(props) => props.theme.colors.foreground};
  margin-bottom: ${(props) => props.theme.spacing.xs};
  line-height: 1.4;
`;

const ToastMessage = styled.div`
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  color: ${(props) => props.theme.colors.foregroundSecondary};
  line-height: 1.5;
`;

const ToastClose = styled.button`
  flex-shrink: 0;
  background: none;
  border: none;
  cursor: pointer;
  padding: ${(props) => props.theme.spacing.xs};
  display: flex;
  align-items: center;
  justify-content: center;
  color: ${(props) => props.theme.colors.muted};
  transition: color ${(props) => props.theme.motion.duration.fast}
    ${(props) => props.theme.motion.easing.easeOut};
  margin-top: -${(props) => props.theme.spacing.xs};
  margin-right: -${(props) => props.theme.spacing.xs};

  &:hover {
    color: ${(props) => props.theme.colors.foreground};
  }
`;

const iconMap = {
  success: "success",
  error: "alert-circle",
  warning: "alert-triangle",
  info: "info",
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  const addToast = useCallback(
    (toast) => {
      const id = Date.now() + Math.random();
      const newToast = {
        id,
        variant: toast.variant || "info",
        title: toast.title,
        message: toast.message,
        duration: toast.duration || 5000,
      };

      setToasts((prev) => [...prev, newToast]);

      // Auto-remove after duration
      setTimeout(() => {
        removeToast(id);
      }, newToast.duration);

      return id;
    },
    [removeToast]
  );

  const value = {
    addToast,
    removeToast,
  };

  return (
    <ToastContext.Provider value={value}>
      {children}
      <ToastContainer>
        {toasts.map((toast) => (
          <ToastWrapper key={toast.id}>
            <ToastItem $variant={toast.variant}>
              <ToastIcon>
                <AppIcon
                  name={iconMap[toast.variant] || "alert-circle"}
                  size="sm"
                  color={
                    toast.variant === "success"
                      ? "success"
                      : toast.variant === "error"
                        ? "error"
                        : toast.variant === "warning"
                          ? "warning"
                          : "primary"
                  }
                />
              </ToastIcon>
              <ToastContent>
                {toast.title && <ToastTitle>{toast.title}</ToastTitle>}
                {toast.message && <ToastMessage>{toast.message}</ToastMessage>}
              </ToastContent>
              <ToastClose
                onClick={() => removeToast(toast.id)}
                aria-label="إغلاق"
              >
                <AppIcon name="close" size="sm" color="muted" />
              </ToastClose>
            </ToastItem>
          </ToastWrapper>
        ))}
      </ToastContainer>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within ToastProvider");
  }
  return context;
}
