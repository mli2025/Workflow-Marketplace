import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["pg", "@prisma/adapter-pg"],
  webpack: (config, { dev }) => {
    config.resolve = { ...config.resolve, symlinks: false };
    if (!dev) config.cache = false;
    return config;
  },
};

export default nextConfig;
