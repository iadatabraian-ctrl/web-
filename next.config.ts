import type { NextConfig } from "next";

// Demos creadas desde el panel (carpeta demos/). Las hechas a mano en app/demo tienen prioridad.
const DEMOS = process.env.DEMOS_ORIGEN ?? "https://demos.deployuy.com";

const nextConfig: NextConfig = {
  async rewrites() {
    return {
      beforeFiles: [],
      afterFiles: [
        { source: "/demo/casa-lima", destination: "/demo-app/probador/index.html" },
        // Lo que se edita de Casa Lima desde el panel: lo entrega el servicio de demos.
        { source: "/demo/casa-lima/cambios.js", destination: `${DEMOS}/d/casa-lima/cambios.js` },
        { source: "/demo/casa-lima/panel", destination: "/demo-app/probador/panel.html" },
      ],
      fallback: [
        { source: "/demo/:slug", destination: `${DEMOS}/d/:slug` },
        { source: "/demo/:slug/panel", destination: `${DEMOS}/d/:slug/panel` },
      ],
    };
  },
  async headers() {
    return [
      { source: "/demo-app/:archivo*", headers: [{ key: "Access-Control-Allow-Origin", value: "*" }, { key: "Cache-Control", value: "public, max-age=600, stale-while-revalidate=86400" }] },
      // El panel y las demos cambian seguido: el teléfono pregunta siempre si hay versión nueva antes de usar la guardada.
      { source: "/demo-app/:hoja(panel|tienda|gestion).:ext(js|css)", headers: [{ key: "Cache-Control", value: "public, max-age=0, must-revalidate" }] },
      { source: "/demo-app/probador/:hoja(estilo|tienda).:ext(js|css)", headers: [{ key: "Cache-Control", value: "public, max-age=0, must-revalidate" }] },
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
