/**
 * Print Layout - Minimal layout for print pages
 *
 * This layout bypasses the main app layout to provide
 * a clean, print-optimized document structure.
 */

export const metadata = {
  title: "Impression Facture",
};

export default function PrintLayout({ children }) {
  return children;
}
