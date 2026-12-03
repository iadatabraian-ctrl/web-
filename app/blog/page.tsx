import type { Metadata } from "next";
import Link from "next/link";
import { Nav } from "@/components/Nav";
import { CtaFooter } from "@/components/CtaFooter";
import { ARTICULOS, fechaLarga } from "@/lib/articulos";

const SITE = "https://deployuy.com";
const url = `${SITE}/blog`;
const titulo = "Blog | DeployUY";
const descripcion = "Guías sobre páginas web, software a medida y automatización para negocios de Uruguay, escritas por DeployUY desde Salto.";

export const metadata: Metadata = {
  title: titulo,
  description: descripcion,
  alternates: { canonical: url, types: { "application/rss+xml": `${SITE}/blog/feed.xml` } },
  openGraph: { type: "website", siteName: "DeployUY", url, locale: "es_UY", title: titulo, description: descripcion, images: [{ url: "/img/og-hero.jpg", width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image", title: titulo, description: descripcion, images: ["/img/og-hero.jpg"] },
};

export default function Page() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Inicio", item: `${SITE}/` },
      { "@type": "ListItem", position: 2, name: "Blog", item: url },
    ],
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <Nav claro />
      <main>
        <section className="bg-brand-cream px-5 pb-16 pt-24 text-brand-ink-on-cream sm:px-8 sm:pb-24 sm:pt-36 lg:px-[6vw]">
          <div className="mx-auto max-w-3xl">
            <nav aria-label="Ruta" className="font-body text-xs text-brand-ink-on-cream-soft">
              <Link href="/" className="transition-colors hover:text-brand-ink-on-cream">Inicio</Link>
              <span className="mx-2">/</span>
              <span className="text-brand-ink-on-cream/80">Blog</span>
            </nav>
            <h1 className="mt-5 font-display text-[13vw] uppercase leading-[0.98] tracking-[0.01em] sm:text-[6.4vw] lg:text-[5.6rem]">Blog.</h1>
            <p className="mt-4 max-w-xl font-body text-base leading-relaxed text-brand-ink-on-cream-soft">{descripcion}</p>
            <ul className="mt-10 space-y-4">
              {ARTICULOS.map((a) => (
                <li key={a.slug}>
                  <Link href={`/blog/${a.slug}`} className="block rounded-2xl bg-white p-5 transition-transform duration-200 hover:-translate-y-0.5 sm:p-6">
                    <time dateTime={a.publicado} className="font-mono text-[11px] uppercase tracking-[0.15em] text-brand-ink-on-cream-soft">{fechaLarga(a.publicado)}</time>
                    <h2 className="mt-2 font-body text-xl font-extrabold leading-tight sm:text-2xl">{a.titulo}</h2>
                    <p className="mt-2 font-body text-sm leading-snug text-brand-ink-on-cream-soft sm:text-base">{a.descripcion}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>
      <CtaFooter />
    </>
  );
}
