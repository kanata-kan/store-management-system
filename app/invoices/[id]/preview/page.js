"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";

/**
 * Invoice Preview Page - REDIRECT TO NEW PRINT PAGE
 *
 * @deprecated This page is deprecated. Use /invoice/[id] instead.
 *
 * This page now redirects to the new isolated print page for consistency.
 * Keeping this file for backward compatibility with existing links.
 */
export default function InvoicePreviewPage() {
  const params = useParams();
  const router = useRouter();
  const invoiceId = params.id;

  // Redirect to new print page immediately
  useEffect(() => {
    if (invoiceId) {
      router.replace(`/invoice/${invoiceId}`);
    }
  }, [invoiceId, router]);

  // Show loading while redirecting
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        minHeight: "100vh",
        fontFamily: "system-ui, sans-serif",
        background: "#f3f4f6",
      }}
    >
      <div style={{ textAlign: "center" }}>
        <div
          style={{
            width: "40px",
            height: "40px",
            border: "4px solid #e5e7eb",
            borderTop: "4px solid #2563eb",
            borderRadius: "50%",
            animation: "spin 1s linear infinite",
            margin: "0 auto 16px",
          }}
        />
        <p style={{ color: "#6b7280" }}>Redirection...</p>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    </div>
  );
}
