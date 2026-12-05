import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Reads screenshots locally; must run from node_modules, not the bundle.
  serverExternalPackages: ['tesseract.js'],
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
