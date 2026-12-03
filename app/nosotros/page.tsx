import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Nav } from "@/components/Nav";
import { CtaFooter } from "@/components/CtaFooter";
import { CASOS } from "@/lib/casos";
import { SERVICIOS } from "@/lib/servicios";

const SITE = "https://deployuy.com";
const url = `${SITE}/nosotros`;
const titulo = "Nosotros: quién está detrás de DeployUY | Salto, Uruguay";
const descripcion =
  "DeployUY es una consultora de desarrollo de Salto, Uruguay. Braian González diseña, programa y acompaña cada proyecto: software a medida, páginas web, automatización y agentes de IA.";

export const metadata: Metadata = {
  title: titulo,
  description: descripcion,
  alternates: { canonical: url },
  openGraph: { type: "website", siteName: "DeployUY", url, locale: "es_UY", title: titulo, description: descripcion, images: [{ url: "/img/og-hero.jpg", width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image", title: titulo, description: descripcion, images: ["/img/og-hero.jpg"] },
};

const PASOS = [
  { t: "Relevamiento", d: "Se analiza cómo opera hoy el negocio y qué es lo que está generando fricción." },
  { t: "Propuesta", d: "Se presenta un alcance claro, con plazos y valores definidos antes de comenzar." },
  { t: "Desarrollo", d: "Se construye la solución con avances visibles y validación en cada etapa." },
  { t: "Acompañamiento", d: "Una vez en funcionamiento, se realizan ajustes y se brinda soporte. Incluye 30 días de garantía." },
];

export default function Page() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "AboutPage",
        "@id": `${url}#pagina`,
        url,
        name: titulo,
        inLanguage: "es-UY",
        isPartOf: { "@id": `${SITE}/#sitio` },
        about: { "@id": `${SITE}/#organizacion` },
        mainEntity: { "@id": `${SITE}/#braian` },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Inicio", item: `${SITE}/` },
          { "@type": "ListItem", position: 2, name: "Nosotros", item: url },
        ],
      },
    ],
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <Nav claro />
      <main>
        <section className="bg-brand-cream px-5 pb-14 pt-24 text-brand-ink-on-cream sm:px-8 sm:pb-20 sm:pt-36 lg:px-[6vw]">
          <div className="mx-auto max-w-5xl">
            <nav aria-label="Ruta" className="font-body text-xs text-brand-ink-on-cream-soft">
              <Link href="/" className="transition-colors hover:text-brand-ink-on-cream">Inicio</Link>
              <span className="mx-2">/</span>
              <span className="text-brand-ink-on-cream/80">Nosotros</span>
            </nav>
            <h1 className="mt-5 text-balance font-display text-[12vw] uppercase leading-[0.98] tracking-[0.01em] sm:text-[6vw] lg:text-[5rem]">
              Quién está detrás de DeployUY.
            </h1>

            <div className="mt-10 grid items-start gap-8 sm:grid-cols-[14rem_1fr] sm:gap-12 lg:grid-cols-[18rem_1fr]">
              <figure className="overflow-hidden rounded-[1.75rem] bg-brand-black text-brand-cream">
                <div className="relative aspect-square w-full">
                  <Image src="/img/team/braian.jpg" alt="Braian González, fundador de DeployUY" fill priority sizes="(min-width: 1024px) 18rem, (min-width: 640px) 14rem, 100vw" className="object-cover object-[50%_30%]" />
                </div>
                <figcaption className="px-4 py-3">
                  <p className="font-body text-[15px] font-semibold leading-tight">Braian González</p>
                  <p className="font-mono text-[11px] uppercase tracking-[0.15em] text-brand-ink-on-black-soft">Fundador · Desarrollador</p>
                </figcaption>
              </figure>
              <div className="font-body text-base leading-relaxed sm:text-lg">
                <p>
                  DeployUY es una consultora de desarrollo con base en Salto, Uruguay. Hacemos software a medida, páginas web, tiendas online, automatización de procesos y agentes de IA para WhatsApp e Instagram, para negocios de todo el país.
                </p>
                <p className="mt-4">
                  Soy Braian, desarrollador y autodidacta. Quien diseña y programa tu proyecto es también quien lo conversa con vos: entiendo cómo trabajás y qué buscás, te digo qué conviene y lo construyo. No hay intermediarios entre la consulta y el código.
                </p>
                <p className="mt-4">
                  Cada proyecto se cotiza según lo que el negocio necesita, sin paquetes cerrados, con alcance, plazo y valor definidos antes de empezar.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="bg-white px-5 py-14 text-[#0a0a0a] sm:px-8 sm:py-20 lg:px-[6vw]">
          <div className="mx-auto max-w-5xl">
            <h2 className="font-body text-2xl font-extrabold uppercase leading-tight tracking-[-0.01em] sm:text-4xl">Cómo trabajamos</h2>
            <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {PASOS.map((p, i) => (
                <li key={p.t} className="rounded-2xl bg-brand-cream p-5">
                  <p className="font-mono text-[11px] uppercase tracking-[0.15em] text-brand-accent">Paso {i + 1}</p>
                  <h3 className="mt-2 font-body text-lg font-extrabold">{p.t}</h3>
                  <p className="mt-2 font-body text-sm leading-snug">{p.d}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="bg-brand-cream px-5 py-14 text-brand-ink-on-cream sm:px-8 sm:py-20 lg:px-[6vw]">
          <div className="mx-auto grid max-w-5xl gap-10 sm:grid-cols-2">
            <div>
              <h2 className="font-body text-2xl font-extrabold uppercase leading-tight tracking-[-0.01em] sm:text-3xl">Qué hacemos</h2>
              <ul className="mt-5 space-y-2 font-body text-base">
                {SERVICIOS.map((s) => (
                  <li key={s.slug}><Link href={`/${s.slug}`} className="underline underline-offset-4 transition-colors hover:text-brand-accent">{s.nombre}</Link></li>
                ))}
              </ul>
            </div>
            <div>
              <h2 className="font-body text-2xl font-extrabold uppercase leading-tight tracking-[-0.01em] sm:text-3xl">Proyectos reales</h2>
              <ul className="mt-5 space-y-3 font-body text-base">
                {CASOS.map((c) => (
                  <li key={c.slug}>
                    <Link href={`/casos/${c.slug}`} className="font-bold underline underline-offset-4 transition-colors hover:text-brand-accent">{c.titulo.replace(/,$/, "")}</Link>
                    <span className="text-brand-ink-on-cream-soft"> — {c.texto}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="mx-auto mt-12 max-w-5xl rounded-2xl bg-brand-black p-6 text-brand-cream sm:p-8">
            <p className="font-body text-xl font-extrabold leading-tight sm:text-2xl">Desde Salto, a todo el país.</p>
            <p className="mt-2 font-body text-sm text-brand-ink-on-black-soft sm:text-base">Atendemos proyectos en cualquier departamento de Uruguay, con contacto directo.</p>
            <div className="mt-5 flex flex-wrap gap-3 font-body text-sm font-bold">
              <a href="https://wa.me/59898648853?text=Hola%2C%20quiero%20hablar%20de%20mi%20proyecto" target="_blank" rel="noopener" className="rounded-full bg-brand-accent px-5 py-3 text-brand-black">Escribir por WhatsApp</a>
              <a href="https://maps.app.goo.gl/jyDczQcKGHEPvAmc6" target="_blank" rel="noopener" className="rounded-full border border-white/40 px-5 py-3">Ver en Google Maps</a>
              <a href="https://instagram.com/deploy.uy" target="_blank" rel="noopener" className="rounded-full border border-white/40 px-5 py-3">Instagram</a>
            </div>
          </div>
        </section>
      </main>
      <CtaFooter />
    </>
  );
}
