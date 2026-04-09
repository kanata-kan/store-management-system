/**
 * Cashier Layout
 *
 * Server Component that provides the main layout for all cashier pages.
 * Handles authentication and authorization checks server-side.
 * Includes simple header with user info and minimal navigation.
 */

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import AuthService from "@/lib/services/AuthService.js";
import CashierLayoutClient from "./CashierLayoutClient.js";
import CashierHeader from "./CashierHeader.js";
import CashierNavigation from "./CashierNavigation.js";

export default async function CashierLayout({ children }) {
  // DEVELOPMENT MODE: Skip authentication if SKIP_AUTH is enabled
  // ⚠️ WARNING: This should NEVER be enabled in production!
  const SKIP_AUTH = process.env.SKIP_AUTH === "true";

  let user = null;

  if (SKIP_AUTH) {
    // Development mode: Use mock user
    // ⚠️ SECURITY WARNING: Authentication is disabled!
    console.warn(
      "⚠️ [DEVELOPMENT MODE] Authentication is DISABLED! This should NEVER be enabled in production!"
    );
    user = {
      id: "dev-user-id",
      name: "Developer Cashier",
      email: "cashier@yourstore.com",
      role: "cashier",
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  } else {
    // Production mode: Full authentication + authorization
    // NOTE: Edge middleware (middleware.js) already handles the no-cookie case.
    // This layout verifies JWT validity, user existence, and role.
    const cookieStore = cookies();
    const tokenCookie = cookieStore.get("session_token");

    if (tokenCookie?.value) {
      try {
        user = await AuthService.getUserFromSession(tokenCookie.value);
      } catch (_error) {
        // Invalid or expired JWT — clear redirect to login
        user = null;
      }
    }

    // Redirect to login if JWT verification failed
    if (!user || !user.role) {
      redirect("/login");
    }

    // Redirect to dashboard if user is not a cashier or manager
    if (user.role !== "cashier" && user.role !== "manager") {
      redirect("/dashboard");
    }

    // Check if cashier account is suspended (only for cashiers, not managers)
    if (user.role === "cashier" && user.isSuspended) {
      // Don't redirect, but show suspension message in the UI
      // The suspension check will also happen in the API when trying to make a sale
    }
  }

  return (
    <CashierLayoutClient
      header={<CashierHeader user={user} />}
      navigation={<CashierNavigation />}
      user={user}
    >
      {children}
    </CashierLayoutClient>
  );
}
