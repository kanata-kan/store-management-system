/**
 * Print Layout - Minimal wrapper for print pages
 *
 * @description Route Groups in Next.js do NOT prevent layout inheritance.
 *              This layout simply passes children through.
 *              The actual print page handles its own styling.
 *
 * @note The print page uses dangerouslySetInnerHTML to render
 *       complete HTML from the API, which includes all styles inline.
 */

export const metadata = {
  title: "Impression - Abidin Électroménager",
};

export default function PrintLayout({ children }) {
  // Simply pass through children - don't add html/body tags
  // as RootLayout already provides them
  return children;
}
