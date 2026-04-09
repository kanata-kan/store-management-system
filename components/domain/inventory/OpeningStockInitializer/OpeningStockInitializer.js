/**
 * OpeningStockInitializer Component
 *
 * UI for initializing opening stock - migrating legacy products to FIFO system.
 * Provides a safe, auditable interface for the one-time migration.
 */

"use client";

import { useState, useEffect } from "react";
import styled from "styled-components";
import { Button } from "@/components/ui";
import { AppIcon } from "@/components/ui/icon";

const Container = styled.div`
  background: ${(props) => props.theme.colors.surface};
  border: 1px solid ${(props) => props.theme.colors.border};
  border-radius: ${(props) => props.theme.borderRadius.lg};
  padding: ${(props) => props.theme.spacing.xl};
  box-shadow: ${(props) => props.theme.shadows.card};
`;

const Header = styled.div`
  display: flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.md};
  margin-bottom: ${(props) => props.theme.spacing.lg};
`;

const Title = styled.h2`
  font-size: ${(props) => props.theme.typography.fontSize.xl};
  font-weight: ${(props) => props.theme.typography.fontWeight.semibold};
  color: ${(props) => props.theme.colors.foreground};
  margin: 0;
`;

const Description = styled.p`
  color: ${(props) => props.theme.colors.foregroundSecondary};
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  margin-bottom: ${(props) => props.theme.spacing.lg};
  line-height: 1.6;
`;

const StatusCard = styled.div`
  background: ${(props) =>
    props.$complete
      ? props.theme.colors.successLight
      : props.theme.colors.warningLight};
  border: 1px solid
    ${(props) =>
      props.$complete
        ? props.theme.colors.success
        : props.theme.colors.warning};
  border-radius: ${(props) => props.theme.borderRadius.md};
  padding: ${(props) => props.theme.spacing.lg};
  margin-bottom: ${(props) => props.theme.spacing.lg};
`;

const StatusHeader = styled.div`
  display: flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.sm};
  margin-bottom: ${(props) => props.theme.spacing.md};
`;

const StatusTitle = styled.span`
  font-weight: ${(props) => props.theme.typography.fontWeight.semibold};
  color: ${(props) =>
    props.$complete ? props.theme.colors.success : props.theme.colors.warning};
`;

const StatusStats = styled.div`
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: ${(props) => props.theme.spacing.md};
  margin-bottom: ${(props) => props.theme.spacing.md};

  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    grid-template-columns: 1fr;
  }
`;

const StatItem = styled.div`
  text-align: center;
  padding: ${(props) => props.theme.spacing.md};
  background: ${(props) => props.theme.colors.background};
  border-radius: ${(props) => props.theme.borderRadius.md};
`;

const StatValue = styled.div`
  font-size: ${(props) => props.theme.typography.fontSize["2xl"]};
  font-weight: ${(props) => props.theme.typography.fontWeight.bold};
  color: ${(props) => props.theme.colors.primary};
`;

const StatLabel = styled.div`
  font-size: ${(props) => props.theme.typography.fontSize.xs};
  color: ${(props) => props.theme.colors.foregroundSecondary};
  text-transform: uppercase;
`;

const PendingProductsList = styled.div`
  max-height: 300px;
  overflow-y: auto;
  border: 1px solid ${(props) => props.theme.colors.borderLight};
  border-radius: ${(props) => props.theme.borderRadius.md};
  margin-bottom: ${(props) => props.theme.spacing.lg};
`;

const ProductItem = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: ${(props) => props.theme.spacing.md};
  border-bottom: 1px solid ${(props) => props.theme.colors.borderLight};

  &:last-child {
    border-bottom: none;
  }

  &:hover {
    background: ${(props) => props.theme.colors.elevation1};
  }
`;

const ProductInfo = styled.div`
  display: flex;
  flex-direction: column;
`;

const ProductName = styled.span`
  font-weight: ${(props) => props.theme.typography.fontWeight.medium};
  color: ${(props) => props.theme.colors.foreground};
`;

const ProductDetails = styled.span`
  font-size: ${(props) => props.theme.typography.fontSize.xs};
  color: ${(props) => props.theme.colors.foregroundSecondary};
`;

const WarningBox = styled.div`
  background: ${(props) => props.theme.colors.warningLight};
  border: 1px solid ${(props) => props.theme.colors.warning};
  border-radius: ${(props) => props.theme.borderRadius.md};
  padding: ${(props) => props.theme.spacing.md};
  margin-bottom: ${(props) => props.theme.spacing.lg};
  display: flex;
  align-items: flex-start;
  gap: ${(props) => props.theme.spacing.sm};
`;

const WarningText = styled.span`
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  color: ${(props) => props.theme.colors.warning};
`;

const ConfirmationBox = styled.div`
  background: ${(props) => props.theme.colors.elevation1};
  border: 1px solid ${(props) => props.theme.colors.border};
  border-radius: ${(props) => props.theme.borderRadius.md};
  padding: ${(props) => props.theme.spacing.lg};
  margin-bottom: ${(props) => props.theme.spacing.lg};
`;

const ConfirmCheckbox = styled.label`
  display: flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.sm};
  cursor: pointer;
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  color: ${(props) => props.theme.colors.foreground};
`;

const Actions = styled.div`
  display: flex;
  gap: ${(props) => props.theme.spacing.md};
  justify-content: flex-end;
`;

const ResultBox = styled.div`
  background: ${(props) =>
    props.$success
      ? props.theme.colors.successLight
      : props.theme.colors.errorLight};
  border: 1px solid
    ${(props) =>
      props.$success ? props.theme.colors.success : props.theme.colors.error};
  border-radius: ${(props) => props.theme.borderRadius.md};
  padding: ${(props) => props.theme.spacing.lg};
  margin-bottom: ${(props) => props.theme.spacing.lg};
`;

const ErrorList = styled.ul`
  margin: ${(props) => props.theme.spacing.md} 0 0 0;
  padding-left: ${(props) => props.theme.spacing.lg};
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  color: ${(props) => props.theme.colors.error};
`;

/**
 * OpeningStockInitializer Component
 */
export default function OpeningStockInitializer() {
  const [status, setStatus] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isInitializing, setIsInitializing] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  // Fetch initialization status
  const fetchStatus = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/opening-stock", {
        credentials: "include",
      });
      const data = await response.json();
      if (data.status === "success") {
        setStatus(data.data);
      } else {
        setError(data.error?.message || "Erreur lors du chargement");
      }
    } catch (err) {
      setError("Erreur réseau");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchStatus();
  }, []);

  // Handle initialization
  const handleInitialize = async () => {
    if (!confirmed) return;

    setIsInitializing(true);
    setResult(null);
    setError(null);

    try {
      const response = await fetch("/api/opening-stock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ initializeAll: true }),
        credentials: "include",
      });

      const data = await response.json();

      if (data.status === "success") {
        setResult(data.data);
        // Refresh status
        await fetchStatus();
        setConfirmed(false);
      } else {
        setError(data.error?.message || "Erreur lors de l'initialisation");
      }
    } catch (err) {
      setError("Erreur réseau lors de l'initialisation");
    } finally {
      setIsInitializing(false);
    }
  };

  if (isLoading) {
    return (
      <Container>
        <Header>
          <AppIcon name="loader" size="md" color="primary" />
          <Title>Chargement...</Title>
        </Header>
      </Container>
    );
  }

  return (
    <Container>
      <Header>
        <AppIcon name="database" size="md" color="primary" />
        <Title>Initialisation du stock d&apos;ouverture (FIFO)</Title>
      </Header>

      <Description>
        Cette opération migre les produits existants vers le nouveau système
        FIFO. Pour chaque produit avec un stock et un prix d&apos;achat
        existants, une entrée de stock d&apos;ouverture sera créée dans le
        registre d&apos;inventaire.
        <br />
        <strong>
          Cette opération ne peut être effectuée qu&apos;une seule fois par
          produit.
        </strong>
      </Description>

      {error && (
        <ResultBox $success={false}>
          <StatusHeader>
            <AppIcon name="warning" size="sm" color="error" />
            <StatusTitle $complete={false}>Erreur</StatusTitle>
          </StatusHeader>
          {error}
        </ResultBox>
      )}

      {result && (
        <ResultBox $success={result.failed === 0}>
          <StatusHeader>
            <AppIcon
              name={result.failed === 0 ? "check" : "warning"}
              size="sm"
              color={result.failed === 0 ? "success" : "warning"}
            />
            <StatusTitle $complete={result.failed === 0}>
              {result.failed === 0
                ? "Initialisation terminée avec succès!"
                : "Initialisation terminée avec des erreurs"}
            </StatusTitle>
          </StatusHeader>
          <StatusStats>
            <StatItem>
              <StatValue>{result.total}</StatValue>
              <StatLabel>Total</StatLabel>
            </StatItem>
            <StatItem>
              <StatValue>{result.success}</StatValue>
              <StatLabel>Réussis</StatLabel>
            </StatItem>
            <StatItem>
              <StatValue>{result.failed}</StatValue>
              <StatLabel>Échecs</StatLabel>
            </StatItem>
          </StatusStats>
          {result.errors && result.errors.length > 0 && (
            <ErrorList>
              {result.errors.map((err, i) => (
                <li key={i}>
                  {err.productName}: {err.error}
                </li>
              ))}
            </ErrorList>
          )}
        </ResultBox>
      )}

      {status && (
        <StatusCard $complete={status.isComplete}>
          <StatusHeader>
            <AppIcon
              name={status.isComplete ? "check" : "clock"}
              size="sm"
              color={status.isComplete ? "success" : "warning"}
            />
            <StatusTitle $complete={status.isComplete}>
              {status.isComplete
                ? "Tous les produits sont initialisés"
                : "Produits en attente d'initialisation"}
            </StatusTitle>
          </StatusHeader>

          <StatusStats>
            <StatItem>
              <StatValue>{status.totalProducts}</StatValue>
              <StatLabel>Total Produits</StatLabel>
            </StatItem>
            <StatItem>
              <StatValue>{status.initializedCount}</StatValue>
              <StatLabel>Initialisés</StatLabel>
            </StatItem>
            <StatItem>
              <StatValue>{status.pendingCount}</StatValue>
              <StatLabel>En attente</StatLabel>
            </StatItem>
          </StatusStats>
        </StatusCard>
      )}

      {status &&
        status.pendingProducts &&
        status.pendingProducts.length > 0 && (
          <>
            <PendingProductsList>
              {status.pendingProducts.map((product) => (
                <ProductItem key={product.id}>
                  <ProductInfo>
                    <ProductName>{product.name}</ProductName>
                    <ProductDetails>
                      Stock: {product.stock} | Prix: {product.purchasePrice} MAD
                    </ProductDetails>
                  </ProductInfo>
                </ProductItem>
              ))}
            </PendingProductsList>

            <WarningBox>
              <AppIcon name="warning" size="sm" color="warning" />
              <WarningText>
                <strong>Attention:</strong> Cette opération est irréversible.
                Assurez-vous que les prix d&apos;achat et les stocks actuels
                sont corrects avant de procéder.
              </WarningText>
            </WarningBox>

            <ConfirmationBox>
              <ConfirmCheckbox>
                <input
                  type="checkbox"
                  checked={confirmed}
                  onChange={(e) => setConfirmed(e.target.checked)}
                  disabled={isInitializing}
                />
                Je confirme avoir vérifié les données et souhaite procéder à
                l&apos;initialisation FIFO pour {status.pendingCount}{" "}
                produit(s).
              </ConfirmCheckbox>
            </ConfirmationBox>

            <Actions>
              <Button
                variant="secondary"
                onClick={fetchStatus}
                disabled={isInitializing}
              >
                <AppIcon name="refresh" size="sm" />
                Actualiser
              </Button>
              <Button
                variant="primary"
                onClick={handleInitialize}
                disabled={!confirmed || isInitializing}
              >
                {isInitializing ? (
                  <>
                    <AppIcon name="loader" size="sm" />
                    Initialisation en cours...
                  </>
                ) : (
                  <>
                    <AppIcon name="play" size="sm" />
                    Initialiser le stock d&apos;ouverture
                  </>
                )}
              </Button>
            </Actions>
          </>
        )}

      {status && status.isComplete && (
        <Actions>
          <Button variant="secondary" onClick={fetchStatus}>
            <AppIcon name="refresh" size="sm" />
            Actualiser
          </Button>
        </Actions>
      )}
    </Container>
  );
}
