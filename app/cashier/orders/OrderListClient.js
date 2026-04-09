/**
 * OrderListClient Component (Phase 5.1)
 *
 * Client Component for displaying cashier's orders in a list format.
 * Allows cashiers to view their own orders.
 */

"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import styled from "styled-components";
import { formatDate } from "@/lib/utils/dateFormatters.js";
import { formatCurrencyValue, getCurrencySymbol } from "@/lib/utils/currencyConfig.js";
import { AppIcon } from "@/components/ui/icon";

const Container = styled.div`
  width: 100%;
  max-width: 1200px;
  margin: 0 auto;
  padding: ${(props) => props.theme.spacing.lg};
`;

const Header = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: ${(props) => props.theme.spacing.xl};
  
  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    flex-direction: column;
    align-items: flex-start;
    gap: ${(props) => props.theme.spacing.md};
  }
`;

const Title = styled.h1`
  font-size: ${(props) => props.theme.typography.fontSize.xxl};
  font-weight: ${(props) => props.theme.typography.fontWeight.bold};
  color: ${(props) => props.theme.colors.foreground};
  margin: 0;
`;

const RefreshButton = styled.button`
  display: inline-flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.sm};
  padding: ${(props) => props.theme.spacing.md};
  background-color: ${(props) => props.theme.colors.surface};
  border: 1px solid ${(props) => props.theme.colors.border};
  border-radius: ${(props) => props.theme.borderRadius.md};
  color: ${(props) => props.theme.colors.foregroundSecondary};
  cursor: pointer;
  transition: all 0.2s;
  
  &:hover {
    background-color: ${(props) => props.theme.colors.surfaceHover};
    color: ${(props) => props.theme.colors.primary};
  }
`;

const OrdersTable = styled.table`
  width: 100%;
  border-collapse: collapse;
  background: ${(props) => props.theme.colors.surface};
  border-radius: ${(props) => props.theme.borderRadius.lg};
  overflow: hidden;
  box-shadow: ${(props) => props.theme.shadows.card};
  
  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    display: none;
  }
`;

const TableHeader = styled.thead`
  background-color: ${(props) => props.theme.colors.primaryLight};
`;

const TableHeaderRow = styled.tr``;

const TableHeaderCell = styled.th`
  padding: ${(props) => props.theme.spacing.md};
  text-align: left;
  font-weight: ${(props) => props.theme.typography.fontWeight.semibold};
  color: ${(props) => props.theme.colors.foreground};
  border-bottom: 2px solid ${(props) => props.theme.colors.border};
`;

const TableBody = styled.tbody``;

const TableRow = styled.tr`
  border-bottom: 1px solid ${(props) => props.theme.colors.border};
  cursor: pointer;
  transition: background-color 0.2s;
  
  &:hover {
    background-color: ${(props) => props.theme.colors.surfaceHover};
  }
  
  &:last-child {
    border-bottom: none;
  }
`;

const TableCell = styled.td`
  padding: ${(props) => props.theme.spacing.md};
  color: ${(props) => props.theme.colors.foreground};
`;

const StatusBadge = styled.span`
  display: inline-block;
  padding: 4px 12px;
  border-radius: 12px;
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  font-weight: ${(props) => props.theme.typography.fontWeight.medium};
  background-color: ${(props) => {
    if (props.status === "active") return props.theme.colors.successLight;
    if (props.status === "cancelled") return props.theme.colors.errorLight;
    if (props.status === "returned") return props.theme.colors.warningLight;
    return props.theme.colors.muted;
  }};
  color: ${(props) => {
    if (props.status === "active") return props.theme.colors.success;
    if (props.status === "cancelled") return props.theme.colors.error;
    if (props.status === "returned") return props.theme.colors.warning;
    return props.theme.colors.foregroundSecondary;
  }};
`;

const OrdersCardList = styled.div`
  display: none;
  
  @media (max-width: ${(props) => props.theme.breakpoints.sm}) {
    display: flex;
    flex-direction: column;
    gap: ${(props) => props.theme.spacing.md};
  }
`;

const OrderCard = styled.div`
  background: ${(props) => props.theme.colors.surface};
  border: 1px solid ${(props) => props.theme.colors.border};
  border-radius: ${(props) => props.theme.borderRadius.lg};
  padding: ${(props) => props.theme.spacing.md};
  box-shadow: ${(props) => props.theme.shadows.card};
`;

const OrderCardRow = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: ${(props) => props.theme.spacing.xs} 0;
  border-bottom: 1px solid ${(props) => props.theme.colors.border};
  
  &:last-child {
    border-bottom: none;
  }
`;

const OrderCardLabel = styled.span`
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  color: ${(props) => props.theme.colors.foregroundSecondary};
  font-weight: ${(props) => props.theme.typography.fontWeight.medium};
`;

const OrderCardValue = styled.span`
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  color: ${(props) => props.theme.colors.foreground};
  font-weight: ${(props) => props.theme.typography.fontWeight.semibold};
  text-align: right;
`;

const EmptyState = styled.div`
  text-align: center;
  padding: ${(props) => props.theme.spacing.xl};
  color: ${(props) => props.theme.colors.foregroundSecondary};
`;

const LoadingState = styled.div`
  text-align: center;
  padding: ${(props) => props.theme.spacing.xl};
  color: ${(props) => props.theme.colors.foregroundSecondary};
`;

export default function OrderListClient() {
  const router = useRouter();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await fetch("/api/orders/my-orders?limit=100&sortBy=createdAt&sortOrder=desc", {
        method: "GET",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
      });

      const result = await response.json();

      if (result?.status === "success" && result?.data) {
        setOrders(Array.isArray(result.data) ? result.data : []);
      } else {
        setOrders([]);
      }
    } catch (err) {
      console.error("Error fetching orders:", err);
      setError("Erreur lors du chargement des commandes");
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const handleRefresh = () => {
    fetchOrders();
  };

  const handleOrderClick = (orderId) => {
    // Navigate to order detail or show modal
    // For now, just log
    console.log("View order:", orderId);
    // router.push(`/cashier/orders/${orderId}`);
  };

  if (loading) {
    return (
      <Container>
        <LoadingState>Chargement des commandes...</LoadingState>
      </Container>
    );
  }

  if (error) {
    return (
      <Container>
        <Header>
          <Title>Mes commandes</Title>
          <RefreshButton onClick={handleRefresh}>
            <AppIcon name="refresh" size="sm" />
            Actualiser
          </RefreshButton>
        </Header>
        <EmptyState>
          <p>{error}</p>
          <RefreshButton onClick={handleRefresh} style={{ marginTop: "16px" }}>
            Réessayer
          </RefreshButton>
        </EmptyState>
      </Container>
    );
  }

  return (
    <Container>
      <Header>
        <Title title="Liste de toutes les commandes que vous avez créées. Chaque commande peut contenir plusieurs produits.">
          Mes commandes
        </Title>
        <RefreshButton onClick={handleRefresh} title="Actualiser la liste des commandes">
          <AppIcon name="refresh" size="sm" />
          Actualiser
        </RefreshButton>
      </Header>

      {orders.length === 0 ? (
        <EmptyState>
          <AppIcon name="order" size="xl" color="muted" />
          <p>Aucune commande trouvée</p>
        </EmptyState>
      ) : (
        <>
          {/* Desktop Table View */}
          <OrdersTable>
            <TableHeader>
              <TableHeaderRow>
                <TableHeaderCell>Numéro</TableHeaderCell>
                <TableHeaderCell>Date</TableHeaderCell>
                <TableHeaderCell>Articles</TableHeaderCell>
                <TableHeaderCell>Montant total</TableHeaderCell>
                <TableHeaderCell>Statut</TableHeaderCell>
              </TableHeaderRow>
            </TableHeader>
            <TableBody>
              {orders.map((order) => (
                <TableRow key={order._id || order.id} onClick={() => handleOrderClick(order._id || order.id)}>
                  <TableCell>{order.orderNumber || "N/A"}</TableCell>
                  <TableCell>{formatDate(order.createdAt)}</TableCell>
                  <TableCell>{order.items?.length || 0} article(s)</TableCell>
                  <TableCell>
                    {formatCurrencyValue(order.totalAmountTTC || order.totalAmount || 0)} {getCurrencySymbol()}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={order.status || "active"}>
                      {order.status === "active" ? "Active" : order.status === "cancelled" ? "Annulée" : "Retournée"}
                    </StatusBadge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </OrdersTable>

          {/* Mobile Card View */}
          <OrdersCardList>
            {orders.map((order) => (
              <OrderCard key={order._id || order.id} onClick={() => handleOrderClick(order._id || order.id)}>
                <OrderCardRow>
                  <OrderCardLabel>Numéro:</OrderCardLabel>
                  <OrderCardValue>{order.orderNumber || "N/A"}</OrderCardValue>
                </OrderCardRow>
                <OrderCardRow>
                  <OrderCardLabel>Date:</OrderCardLabel>
                  <OrderCardValue>{formatDate(order.createdAt)}</OrderCardValue>
                </OrderCardRow>
                <OrderCardRow>
                  <OrderCardLabel>Articles:</OrderCardLabel>
                  <OrderCardValue>{order.items?.length || 0} article(s)</OrderCardValue>
                </OrderCardRow>
                <OrderCardRow>
                  <OrderCardLabel>Montant total:</OrderCardLabel>
                  <OrderCardValue>
                    {formatCurrencyValue(order.totalAmountTTC || order.totalAmount || 0)} {getCurrencySymbol()}
                  </OrderCardValue>
                </OrderCardRow>
                <OrderCardRow>
                  <OrderCardLabel>Statut:</OrderCardLabel>
                  <OrderCardValue>
                    <StatusBadge status={order.status || "active"}>
                      {order.status === "active" ? "Active" : order.status === "cancelled" ? "Annulée" : "Retournée"}
                    </StatusBadge>
                  </OrderCardValue>
                </OrderCardRow>
              </OrderCard>
            ))}
          </OrdersCardList>
        </>
      )}
    </Container>
  );
}

