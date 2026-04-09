/**
 * Home Page Client Component - System Portal
 * 
 * Professional system portal for Store Management System.
 * Direct access interface for business users.
 * Mobile-first responsive design with professional animations.
 */

"use client";

import Image from "next/image";
import Link from "next/link";
import styled, { keyframes } from "styled-components";
import { Button, AppIcon } from "@/components/ui";
import { smoothTransition, fadeIn } from "@/components/motion";

// Staggered fade-in animation for cards
// Using transform and opacity only for better performance
const staggerFadeIn = keyframes`
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
`;

// Subtle gradient animation - optimized for performance
const gradientShift = keyframes`
  0%, 100% {
    transform: translate3d(0, 0, 0) scale(1);
  }
  50% {
    transform: translate3d(10px, 10px, 0) scale(1.05);
  }
`;

const SystemPortal = styled.main`
  min-height: 100vh;
  min-height: 100dvh; /* Dynamic viewport height for mobile */
  display: flex;
  align-items: center;
  justify-content: center;
  padding: ${(props) => props.theme.spacing.md};
  padding-top: calc(${(props) => props.theme.spacing.xl} + env(safe-area-inset-top, 0px));
  padding-bottom: calc(${(props) => props.theme.spacing.xl} + 60px + env(safe-area-inset-bottom, 0px)); /* Footer height + safe area */
  background: linear-gradient(
    135deg,
    ${(props) => props.theme.colors.primary}15 0%,
    ${(props) => props.theme.colors.background} 50%,
    ${(props) => props.theme.colors.secondary}10 100%
  );
  position: relative;
  overflow-x: hidden;
  overflow-y: hidden; /* Remove scrollbar - content fits in viewport */
  
  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    padding: ${(props) => props.theme.spacing.sm};
    padding-top: calc(${(props) => props.theme.spacing.md} + env(safe-area-inset-top, 0px));
    padding-bottom: calc(${(props) => props.theme.spacing.md} + 60px + env(safe-area-inset-bottom, 0px));
    overflow-y: auto; /* Allow scroll on mobile if content exceeds viewport */
  }
  
  &::before {
    content: '';
    position: absolute;
    width: 600px;
    height: 600px;
    background: radial-gradient(
      circle,
      ${(props) => props.theme.colors.primary}20 0%,
      transparent 70%
    );
    top: -200px;
    right: -200px;
    border-radius: 50%;
    pointer-events: none;
    animation: ${gradientShift} 20s ease-in-out infinite;
    will-change: transform; /* Performance optimization */
    contain: layout style paint; /* Prevent layout shifts */
    
    @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
      width: 400px;
      height: 400px;
      top: -150px;
      right: -150px;
    }
  }
  
  &::after {
    content: '';
    position: absolute;
    width: 400px;
    height: 400px;
    background: radial-gradient(
      circle,
      ${(props) => props.theme.colors.secondary}15 0%,
      transparent 70%
    );
    bottom: -100px;
    left: -100px;
    border-radius: 50%;
    pointer-events: none;
    animation: ${gradientShift} 25s ease-in-out infinite reverse;
    will-change: transform; /* Performance optimization */
    contain: layout style paint; /* Prevent layout shifts */
    
    @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
      width: 300px;
      height: 300px;
      bottom: -80px;
      left: -80px;
    }
  }
`;

const PortalCard = styled.div`
  background: ${(props) => props.theme.colors.surface}dd;
  border: 1px solid ${(props) => props.theme.colors.border};
  border-radius: ${(props) => props.theme.borderRadius.xl};
  padding: ${(props) => props.theme.spacing.xl};
  max-width: 1000px;
  width: 100%;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.15), 0 0 0 1px rgba(255, 255, 255, 0.1);
  ${fadeIn}
  position: relative;
  z-index: 1;
  backdrop-filter: blur(20px) saturate(180%);
  -webkit-backdrop-filter: blur(20px) saturate(180%);
  /* Prevent layout shift by reserving space */
  min-height: 0; /* Allow flex shrinking */
  contain: layout style; /* Performance optimization */
  
  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    padding: ${(props) => props.theme.spacing.md};
    border-radius: ${(props) => props.theme.borderRadius.lg};
    max-width: 100%;
    margin: 0 ${(props) => props.theme.spacing.xs};
  }
  
  @media (min-width: ${(props) => props.theme.breakpoints.md}) {
    padding: ${(props) => props.theme.spacing.xxl};
  }
`;

const Header = styled.div`
  text-align: center;
  margin-bottom: ${(props) => props.theme.spacing.xl};
  padding-bottom: ${(props) => props.theme.spacing.lg};
  border-bottom: 2px solid ${(props) => props.theme.colors.border};
  /* Reserve space to prevent CLS */
  min-height: 200px;
  
  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    margin-bottom: ${(props) => props.theme.spacing.lg};
    padding-bottom: ${(props) => props.theme.spacing.md};
    min-height: 160px;
  }
  
  @media (min-width: ${(props) => props.theme.breakpoints.md}) {
    margin-bottom: ${(props) => props.theme.spacing.xxl};
    padding-bottom: ${(props) => props.theme.spacing.xl};
    min-height: 220px;
  }
`;

const LogoSection = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: ${(props) => props.theme.spacing.md};
  margin-bottom: ${(props) => props.theme.spacing.md};
  
  @media (min-width: ${(props) => props.theme.breakpoints.md}) {
    margin-bottom: ${(props) => props.theme.spacing.lg};
  }
`;

const LogoIcon = styled.div`
  width: 64px;
  height: 64px;
  border-radius: ${(props) => props.theme.borderRadius.lg};
  display: flex;
  align-items: center;
  justify-content: center;
  background: ${(props) => props.theme.colors.surface};
  border: 1px solid ${(props) => props.theme.colors.border};
  box-shadow: ${(props) => props.theme.shadows.card};
  ${smoothTransition("transform")}
  flex-shrink: 0; /* Prevent shrinking */
  position: relative; /* For Next.js Image */
  
  @media (min-width: ${(props) => props.theme.breakpoints.md}) {
    width: 96px;
    height: 96px;
  }
  
  /* Next.js Image wrapper */
  > span {
    width: 52px !important;
    height: 52px !important;
    position: relative !important;
    
    @media (min-width: ${(props) => props.theme.breakpoints.md}) {
      width: 80px !important;
      height: 80px !important;
    }
  }
`;

const SystemTitle = styled.h1`
  font-size: ${(props) => props.theme.typography.fontSize["2xl"]};
  font-weight: ${(props) => props.theme.typography.fontWeight.bold};
  color: ${(props) => props.theme.colors.foreground};
  margin: 0 0 ${(props) => props.theme.spacing.xs} 0;
  letter-spacing: -0.02em;
  line-height: 1.2;
  
  @media (min-width: ${(props) => props.theme.breakpoints.md}) {
    font-size: ${(props) => props.theme.typography.fontSize["3xl"]};
    margin: 0 0 ${(props) => props.theme.spacing.sm} 0;
  }
`;

const SystemSubtitle = styled.p`
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  color: ${(props) => props.theme.colors.mutedForeground};
  margin: 0;
  font-weight: ${(props) => props.theme.typography.fontWeight.medium};
  line-height: 1.5;
  
  @media (min-width: ${(props) => props.theme.breakpoints.md}) {
    font-size: ${(props) => props.theme.typography.fontSize.base};
  }
`;

const RolesGrid = styled.div`
  display: grid;
  grid-template-columns: 1fr;
  gap: ${(props) => props.theme.spacing.md};
  margin-bottom: ${(props) => props.theme.spacing.xl};
  /* Reserve space to prevent CLS */
  min-height: 280px;
  
  @media (min-width: ${(props) => props.theme.breakpoints.md}) {
    grid-template-columns: 1fr 1fr;
    gap: ${(props) => props.theme.spacing.xl};
    margin-bottom: ${(props) => props.theme.spacing.xxl};
    min-height: 200px;
  }
`;

const RoleCard = styled(Link)`
  background: linear-gradient(
    135deg,
    ${(props) => props.theme.colors.elevation1} 0%,
    ${(props) => props.theme.colors.surface} 100%
  );
  border: 2px solid ${(props) => props.theme.colors.border};
  border-radius: ${(props) => props.theme.borderRadius.lg};
  padding: ${(props) => props.theme.spacing.lg};
  text-decoration: none;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: ${(props) => props.theme.spacing.md};
  min-height: 120px; /* Touch-friendly minimum height - prevents CLS */
  cursor: pointer; /* Ensure pointer cursor on hover */
  ${smoothTransition("transform, box-shadow, border-color")}
  position: relative;
  overflow: hidden;
  animation: ${staggerFadeIn} 0.6s ${(props) => props.theme.motion.easing.easeOut} forwards;
  animation-delay: ${(props) => (props.$delay || 0) * 0.1}s;
  opacity: 0;
  will-change: transform, opacity; /* Performance optimization */
  contain: layout style; /* Prevent layout shifts */
  
  @media (min-width: ${(props) => props.theme.breakpoints.md}) {
    padding: ${(props) => props.theme.spacing.xl};
    min-height: 180px; /* Reserve space to prevent CLS */
  }
  
  &::before {
    content: '';
    position: absolute;
    inset: 0;
    background: linear-gradient(
      135deg,
      ${(props) => props.$color || props.theme.colors.primary}15 0%,
      transparent 100%
    );
    opacity: 0;
    ${smoothTransition("opacity")}
  }
  
  &:hover {
    border-color: ${(props) => props.$color || props.theme.colors.primary};
    transform: translateY(-4px);
    box-shadow: 0 12px 24px rgba(0, 0, 0, 0.15);
    
    &::before {
      opacity: 1;
    }
  }
  
  &:active {
    transform: scale(0.98) translateY(-2px);
    box-shadow: 0 8px 16px rgba(0, 0, 0, 0.1);
  }
  
  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    &:active {
      transform: scale(0.98);
    }
  }
`;

const RoleIcon = styled.div`
  width: 64px;
  height: 64px;
  background: ${(props) => props.$color || props.theme.colors.primary};
  border-radius: ${(props) => props.theme.borderRadius.full};
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 8px 16px rgba(0, 0, 0, 0.15);
  ${smoothTransition("transform")}
  position: relative;
  z-index: 1;
  flex-shrink: 0; /* Prevent shrinking */
  will-change: transform; /* Performance optimization */
  pointer-events: none; /* Allow clicks to pass through to parent Link */
  
  @media (min-width: ${(props) => props.theme.breakpoints.md}) {
    width: 80px;
    height: 80px;
  }
  
  ${RoleCard}:hover & {
    transform: scale(1.1);
  }
  
  ${RoleCard}:active & {
    transform: scale(1.05);
  }
`;

const RoleTitle = styled.h2`
  font-size: ${(props) => props.theme.typography.fontSize.lg};
  font-weight: ${(props) => props.theme.typography.fontWeight.bold};
  color: ${(props) => props.theme.colors.foreground};
  margin: 0;
  position: relative;
  z-index: 1;
  line-height: 1.3;
  pointer-events: none; /* Allow clicks to pass through to parent Link */
  
  @media (min-width: ${(props) => props.theme.breakpoints.md}) {
    font-size: ${(props) => props.theme.typography.fontSize.xl};
  }
`;

const RoleDescription = styled.p`
  font-size: ${(props) => props.theme.typography.fontSize.xs};
  color: ${(props) => props.theme.colors.mutedForeground};
  text-align: center;
  margin: 0;
  line-height: 1.6;
  position: relative;
  z-index: 1;
  pointer-events: none; /* Allow clicks to pass through to parent Link */
  
  @media (min-width: ${(props) => props.theme.breakpoints.md}) {
    font-size: ${(props) => props.theme.typography.fontSize.sm};
  }
`;

const QuickAccess = styled.div`
  background: linear-gradient(
    135deg,
    ${(props) => props.theme.colors.primary}10 0%,
    transparent 100%
  );
  border: 1px solid ${(props) => props.theme.colors.border};
  border-radius: ${(props) => props.theme.borderRadius.lg};
  padding: ${(props) => props.theme.spacing.lg};
  text-align: center;
  
  @media (min-width: ${(props) => props.theme.breakpoints.md}) {
    padding: ${(props) => props.theme.spacing.xl};
  }
`;

const QuickAccessTitle = styled.h3`
  font-size: ${(props) => props.theme.typography.fontSize.base};
  font-weight: ${(props) => props.theme.typography.fontWeight.semibold};
  color: ${(props) => props.theme.colors.foreground};
  margin: 0 0 ${(props) => props.theme.spacing.md} 0;
  line-height: 1.4;
  
  @media (min-width: ${(props) => props.theme.breakpoints.md}) {
    font-size: ${(props) => props.theme.typography.fontSize.lg};
  }
`;

const QuickAccessButtons = styled.div`
  display: flex;
  gap: ${(props) => props.theme.spacing.md};
  justify-content: center;
  flex-wrap: wrap;
  
  button,
  a {
    min-height: 48px; /* Touch-friendly */
    min-width: 120px;
    
    @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
      width: 100%;
      max-width: 280px;
    }
  }
`;

const FeaturesBar = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${(props) => props.theme.spacing.md};
  margin-top: ${(props) => props.theme.spacing.lg};
  padding-top: ${(props) => props.theme.spacing.lg};
  border-top: 1px solid ${(props) => props.theme.colors.border};
  
  @media (min-width: ${(props) => props.theme.breakpoints.md}) {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
    gap: ${(props) => props.theme.spacing.lg};
    margin-top: ${(props) => props.theme.spacing.xl};
    padding-top: ${(props) => props.theme.spacing.xl};
  }
`;

const FeatureItem = styled.div`
  display: flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.sm};
  padding: ${(props) => props.theme.spacing.md};
  background: ${(props) => props.theme.colors.elevation1};
  border-radius: ${(props) => props.theme.borderRadius.md};
  min-height: 60px; /* Touch-friendly */
  ${smoothTransition("transform, box-shadow")}
  
  &:hover {
    transform: translateY(-2px);
    box-shadow: ${(props) => props.theme.shadows.sm};
  }
  
  @media (min-width: ${(props) => props.theme.breakpoints.md}) {
    min-height: auto;
  }
`;

const FeatureIcon = styled.div`
  width: 44px;
  height: 44px;
  background: linear-gradient(
    135deg,
    ${(props) => props.theme.colors.primary} 0%,
    ${(props) => props.theme.colors.secondary} 100%
  );
  border-radius: ${(props) => props.theme.borderRadius.md};
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  box-shadow: ${(props) => props.theme.shadows.xs};
  
  @media (min-width: ${(props) => props.theme.breakpoints.md}) {
    width: 40px;
    height: 40px;
  }
`;

const FeatureText = styled.div`
  flex: 1;
  min-width: 0; /* Prevent text overflow */
`;

const FeatureTitle = styled.div`
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  font-weight: ${(props) => props.theme.typography.fontWeight.semibold};
  color: ${(props) => props.theme.colors.foreground};
  line-height: 1.4;
  margin-bottom: 2px;
`;

const FeatureDesc = styled.div`
  font-size: ${(props) => props.theme.typography.fontSize.xs};
  color: ${(props) => props.theme.colors.mutedForeground};
  line-height: 1.4;
`;

const Footer = styled.footer`
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  padding: ${(props) => props.theme.spacing.sm} ${(props) => props.theme.spacing.md};
  padding-bottom: calc(${(props) => props.theme.spacing.sm} + env(safe-area-inset-bottom, 0px));
  text-align: center;
  color: ${(props) => props.theme.colors.mutedForeground};
  font-size: ${(props) => props.theme.typography.fontSize.xs};
  background: ${(props) => props.theme.colors.background}dd;
  backdrop-filter: blur(20px) saturate(180%);
  -webkit-backdrop-filter: blur(20px) saturate(180%);
  border-top: 1px solid ${(props) => props.theme.colors.border};
  z-index: 10;
  line-height: 1.5;
  
  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    padding: ${(props) => props.theme.spacing.xs} ${(props) => props.theme.spacing.sm};
    padding-bottom: calc(${(props) => props.theme.spacing.xs} + env(safe-area-inset-bottom, 0px));
    font-size: 0.7rem;
  }
`;

export default function HomePageClient() {
  return (
    <>
      <SystemPortal>
        <PortalCard>
          <Header>
            <LogoSection>
              <LogoIcon>
                <Image
                  src="/assets/logo/abidin-logo.png"
                  alt="Abidin Électroménager"
                  width={80}
                  height={80}
                  priority
                  fetchPriority="high"
                  sizes="(max-width: 768px) 64px, 96px"
                  style={{ objectFit: "contain" }}
                />
              </LogoIcon>
            </LogoSection>
            <SystemTitle>Abidin Électroménager</SystemTitle>
            <SystemSubtitle>Système professionnel de gestion d'inventaire</SystemSubtitle>
          </Header>

          <RolesGrid>
            <RoleCard href="/login" $color="#2563eb" $delay={0}>
              <RoleIcon $color="#2563eb">
                <AppIcon name="shield" size="xl" color="surface" />
              </RoleIcon>
              <RoleTitle>Gestionnaire</RoleTitle>
              <RoleDescription>
                Accès complet au système · Gestion des produits · Rapports et statistiques · Administration des utilisateurs
              </RoleDescription>
            </RoleCard>

            <RoleCard href="/login" $color="#059669" $delay={1}>
              <RoleIcon $color="#059669">
                <AppIcon name="shopping-cart" size="xl" color="surface" />
              </RoleIcon>
              <RoleTitle>Caissier</RoleTitle>
              <RoleDescription>
                Enregistrement des ventes · Génération des factures · Consultation du stock · Résumé quotidien
              </RoleDescription>
            </RoleCard>
          </RolesGrid>

          <QuickAccess>
            <QuickAccessTitle>Accès Rapide</QuickAccessTitle>
            <QuickAccessButtons>
              <Button variant="primary" size="lg" as={Link} href="/login">
                <AppIcon name="log-in" size="sm" color="surface" />
                Se connecter
              </Button>
            </QuickAccessButtons>
          </QuickAccess>

          <FeaturesBar>
            <FeatureItem>
              <FeatureIcon>
                <AppIcon name="trending-up" size="sm" color="surface" />
              </FeatureIcon>
              <FeatureText>
                <FeatureTitle>Rapide</FeatureTitle>
                <FeatureDesc>Interface optimisée</FeatureDesc>
              </FeatureText>
            </FeatureItem>

            <FeatureItem>
              <FeatureIcon>
                <AppIcon name="shield" size="sm" color="surface" />
              </FeatureIcon>
              <FeatureText>
                <FeatureTitle>Sécurisé</FeatureTitle>
                <FeatureDesc>Contrôle d'accès RBAC</FeatureDesc>
              </FeatureText>
            </FeatureItem>

            <FeatureItem>
              <FeatureIcon>
                <AppIcon name="trending-up" size="sm" color="surface" />
              </FeatureIcon>
              <FeatureText>
                <FeatureTitle>Professionnel</FeatureTitle>
                <FeatureDesc>Rapports détaillés</FeatureDesc>
              </FeatureText>
            </FeatureItem>
          </FeaturesBar>
        </PortalCard>
      </SystemPortal>

      <Footer>
        © {new Date().getFullYear()} Système de Gestion de Magasin · Tous droits réservés
      </Footer>
    </>
  );
}
