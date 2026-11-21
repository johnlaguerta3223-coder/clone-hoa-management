import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  // Firebase Admin 14 reaches the ESM-only jose package through a CommonJS
  // path when externalized. Bundle it so Next can resolve the module formats.
  transpilePackages: ["firebase-admin"],
  experimental: {
    authInterrupts: true,
  },
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          {
            key: "Content-Type",
            value: "application/javascript; charset=utf-8",
          },
          {
            key: "Cache-Control",
            value: "no-cache, no-store, must-revalidate",
          },
          {
            key: "Service-Worker-Allowed",
            value: "/",
          },
        ],
      },
    ]
  },
}

export default nextConfig
