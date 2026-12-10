import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // abrir o servidor de desenvolvimento no telemóvel, pela rede local
  allowedDevOrigins: ["192.168.1.90"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
