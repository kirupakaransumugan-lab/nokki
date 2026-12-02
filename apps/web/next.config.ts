import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Lets a verification build run without touching the dev server's .next folder (NEXT_DIST_DIR=.next-verify).
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // Workspace packages ship TypeScript source, so Next.js must compile them.
  transpilePackages: ["@pingboard/db"],
};

export default nextConfig;
