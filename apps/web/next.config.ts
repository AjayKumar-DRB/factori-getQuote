import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@factori/shared", "@factori/quote-widget"],
};

export default nextConfig;
