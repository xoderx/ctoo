import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  basePath: "/app",
  transpilePackages: ["@acquire/shared", "@acquire/crm"],
  typescript: {
    ignoreBuildErrors: true,
  },
};

export default nextConfig;
