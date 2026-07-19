import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@acquire/shared", "@acquire/crm"],
};

export default nextConfig;
