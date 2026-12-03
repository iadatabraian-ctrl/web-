import { ARTICULOS } from "@/lib/articulos";

const SITE = "https://deployuy.com";
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export const dynamic = "force-static";

export function GET() {
  const items = ARTICULOS.map(
    (a) => `<item><title>${esc(a.titulo)}</title><link>${SITE}/blog/${a.slug}</link><guid isPermaLink="true">${SITE}/blog/${a.slug}</guid><pubDate>${new Date(`${a.publicado}T12:00:00Z`).toUTCString()}</pubDate><description>${esc(a.descripcion)}</description></item>`,
  ).join("");
  const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>Blog de DeployUY</title><link>${SITE}/blog</link><description>Guías sobre páginas web, software a medida y automatización para negocios de Uruguay.</description><language>es-UY</language>${items}</channel></rss>`;
  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
}
