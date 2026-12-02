import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Workspace packages ship TypeScript source, so Next.js must compile them.
  transpilePackages: ["@pingboard/db"],
};

export default nextConfig;
