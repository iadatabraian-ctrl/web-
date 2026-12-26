import type { NextConfig } from "next";

// Demos creadas desde el panel (carpeta demos/). Las hechas a mano en app/demo tienen prioridad.
const DEMOS = process.env.DEMOS_ORIGEN ?? "https://demos.deployuy.com";

const nextConfig: NextConfig = {
  async rewrites() {
    return {
      beforeFiles: [],
      afterFiles: [],
      fallback: [
        { source: "/demo/:slug", destination: `${DEMOS}/d/:slug` },
        { source: "/demo/:slug/panel", destination: `${DEMOS}/d/:slug/panel` },
      ],
    };
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
        ],
      },
    ];
  },
};

export default nextConfig;
