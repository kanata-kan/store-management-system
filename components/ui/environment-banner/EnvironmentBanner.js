/**
 * Environment Banner Component
 * 
 * Displays a clear visual indicator of the current environment
 * (development, production simulation, or production)
 * 
 * This component is always visible to prevent confusion about
 * which environment the user is working in.
 */

"use client";

import { useEffect, useState } from "react";
import styled from "styled-components";

const BannerContainer = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 10000; /* Above everything */
  padding: 8px 16px;
  font-size: 12px;
  font-weight: 600;
  text-align: center;
  letter-spacing: 0.5px;
  text-transform: uppercase;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  user-select: none;
  pointer-events: none;
  height: 36px; /* Fixed height for consistent spacing */
  display: flex;
  align-items: center;
  justify-content: center;
  
  /* Development (npm run dev) */
  ${(props) =>
    props.$env === "development" &&
    `
    background: linear-gradient(135deg, #10b981 0%, #059669 100%);
    color: white;
    border-bottom: 2px solid #047857;
  `}
  
  /* Production Simulation (npm start) */
  ${(props) =>
    props.$env === "production-simulation" &&
    `
    background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
    color: white;
    border-bottom: 2px solid #b45309;
    animation: pulse 2s ease-in-out infinite;
  `}
  
  /* Production (Vercel) */
  ${(props) =>
    props.$env === "production" &&
    `
    background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
    color: white;
    border-bottom: 2px solid #b91c1c;
  `}
  
  @keyframes pulse {
    0%, 100% {
      opacity: 1;
    }
    50% {
      opacity: 0.9;
    }
  }
`;

const BannerContent = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
`;

const Icon = styled.span`
  font-size: 14px;
`;

const Text = styled.span`
  font-weight: 700;
`;

const DatabaseInfo = styled.span`
  font-weight: 400;
  opacity: 0.9;
  margin-left: 12px;
  font-size: 11px;
`;

/**
 * Get environment information
 */
function getEnvironmentInfo() {
  // Check if we're in browser
  if (typeof window === "undefined") {
    return { env: "unknown", db: "unknown", mode: "unknown" };
  }

  // In browser, we can't directly access process.env.NODE_ENV
  // So we'll use a client-side API call or pass it via props
  // For now, we'll detect based on hostname and other indicators
  
  const hostname = window.location.hostname;
  const isLocalhost = hostname === "localhost" || hostname === "127.0.0.1";
  const isVercel = hostname.includes("vercel.app");
  
  // We'll get the actual environment from an API endpoint
  // For now, return placeholder
  return {
    env: isLocalhost ? "development" : isVercel ? "production" : "unknown",
    db: "unknown",
    mode: "unknown",
  };
}

export default function EnvironmentBanner() {
  const [envInfo, setEnvInfo] = useState({
    env: "unknown",
    db: "unknown",
    mode: "unknown",
    isLocal: false,
  });
  const [hasLoaded, setHasLoaded] = useState(false);

  useEffect(() => {
    // Fetch environment info from API
    fetch("/api/system/environment")
      .then((res) => res.json())
      .then((data) => {
        setEnvInfo({
          env: data.environment || "unknown",
          db: data.database || "unknown",
          mode: data.mode || "unknown",
          isLocal: data.isLocal || false,
        });
        setHasLoaded(true);
      })
      .catch(() => {
        // Fallback to client-side detection
        const info = getEnvironmentInfo();
        setEnvInfo({ ...info, isLocal: true });
        setHasLoaded(true);
      });
  }, []);

  // Decide visibility and keep layout offsets in sync (no reserved space in real prod)
  const isRealProduction = envInfo.env === "production" && !envInfo.isLocal;
  const shouldShowBanner = hasLoaded && !isRealProduction;

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.style.setProperty(
      "--env-banner-height",
      shouldShowBanner ? "36px" : "0px"
    );
    return () => {
      document.documentElement.style.setProperty("--env-banner-height", "0px");
    };
  }, [shouldShowBanner]);

  // Determine banner text and style
  let bannerText = "";
  let envType = "development";

  // Avoid flashing an "unknown" banner before we know the environment
  if (!hasLoaded) {
    return null;
  }

  if (envInfo.mode === "dev") {
    bannerText = "🟢 Development Mode - npm run dev";
    envType = "development";
  } else if (envInfo.mode === "start") {
    bannerText = "🟠 Production Simulation - npm start";
    envType = "production-simulation";
  } else if (envInfo.env === "production" && !envInfo.isLocal) {
    // Real production (Vercel) - don't show banner
    return null;
  } else {
    bannerText = `⚪ ${envInfo.env.toUpperCase()} - Database: ${envInfo.db}`;
    envType = "development";
  }

  return (
    <BannerContainer $env={envType}>
      <BannerContent>
        <Icon>⚠️</Icon>
        <Text>{bannerText}</Text>
        {envInfo.db !== "unknown" && (
          <DatabaseInfo>| Database: {envInfo.db}</DatabaseInfo>
        )}
      </BannerContent>
    </BannerContainer>
  );
}

