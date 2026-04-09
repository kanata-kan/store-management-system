/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  compiler: {
    styledComponents: {
      displayName: true,
      ssr: true,
      minify: true, // Enable minification for styled-components
    },
  },
  // Enable SWC minification (default in Next.js 14, but explicit for clarity)
  swcMinify: true,
  // Optimize package imports to reduce bundle size
  experimental: {
    optimizePackageImports: [
      "lucide-react",
      "styled-components",
    ],
  },
  // Optimize images
  images: {
    formats: ["image/avif", "image/webp"],
    deviceSizes: [640, 750, 828, 1080, 1200],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    minimumCacheTTL: 60,
  },
  // Suppress Mongoose duplicate index warnings during build
  // These warnings occur because unique: true automatically creates indexes
  // This is expected behavior and doesn't affect functionality
  webpack: (config, { isServer }) => {
    if (isServer) {
      // Suppress Mongoose warnings in server-side builds
      const originalEmitWarning = process.emitWarning;
      process.emitWarning = function (warning, ...args) {
        const warningMessage = typeof warning === "string" 
          ? warning 
          : warning?.message || "";
        
        if (warningMessage.includes("Duplicate schema index")) {
          // Silently ignore - this is expected with unique: true
          return;
        }
        
        return originalEmitWarning.call(process, warning, ...args);
      };
    }
    return config;
  },
};

export default nextConfig;
