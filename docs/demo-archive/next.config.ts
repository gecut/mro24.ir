import os from "node:os";
import type { NextConfig } from "next";

function getLocalNetworkOrigins(): string[] {
  const origins = new Set<string>([
    "localhost",
    "127.0.0.1",
    "*.local",
  ]);

  const hostname = os.hostname();
  if (hostname) {
    origins.add(hostname);
  }

  for (const entries of Object.values(os.networkInterfaces())) {
    for (const entry of entries ?? []) {
      if (entry.family === "IPv4" && !entry.internal) {
        origins.add(entry.address);
      }
    }
  }

  return Array.from(origins);
}

const nextConfig: NextConfig = {
  // UI demo: every page is exported to out/ as <route>/index.html, no Node server.
  output: "export",
  trailingSlash: true,
  // Leaves src/app/api/**/route.ts out of the build: a static export cannot run
  // them, and src/lib/demo answers the same requests in the browser.
  pageExtensions: ["tsx"],
  images: {
    unoptimized: true,
  },
  allowedDevOrigins: getLocalNetworkOrigins(),
};

export default nextConfig;
