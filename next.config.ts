import type { NextConfig } from "next";
import { networkInterfaces } from "node:os";

// Let a phone on the same Wi-Fi use the dev server: allow this machine's current LAN addresses (read at startup).
const lanAddresses = Object.values(networkInterfaces())
  .flat()
  .filter((n) => n && n.family === "IPv4" && !n.internal)
  .map((n) => n!.address);

const nextConfig: NextConfig = {
  /* config options here */
  devIndicators: false,
  allowedDevOrigins: lanAddresses,
  experimental: { serverActions: { bodySizeLimit: "12mb" } }, // technician photos
  serverExternalPackages: ["imapflow", "mailparser", "nodemailer"],
  cacheComponents: false, // all data is live in-memory state; nothing to cache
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
