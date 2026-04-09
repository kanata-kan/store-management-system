/**
 * Guarantee Detail Page
 *
 * Server Component that displays detailed information about a single guarantee.
 * Professional enterprise-grade design.
 */

// Force dynamic rendering since we use cookies for authentication
export const dynamic = "force-dynamic";

import GuaranteeDetailClient from "./GuaranteeDetailClient";
import fetchWithCookies from "@/lib/utils/fetchWithCookies.js";
import { notFound } from "next/navigation";

export default async function GuaranteeDetailPage({ params }) {
  const { id } = params;

  const guaranteeData = await fetchWithCookies(`/api/guarantees/${id}`);

  if (!guaranteeData?.data) {
    notFound();
  }

  return (
    <div style={{ padding: "2rem" }}>
      <GuaranteeDetailClient guarantee={guaranteeData.data} />
    </div>
  );
}
