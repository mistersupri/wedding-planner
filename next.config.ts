import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  // argon2 loads a native binary at runtime; keep it out of the bundle so the
  // prebuilt .node file is resolved from node_modules.
  serverExternalPackages: ["argon2"],
  outputFileTracingIncludes: {
    "/**": ["./node_modules/argon2/prebuilds/linux-x64/**"],
  },
  experimental: {
    serverActions: { bodySizeLimit: "12mb" },
  },
};

export default nextConfig;
