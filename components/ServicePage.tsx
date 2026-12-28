import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Nav } from "@/components/Nav";
import { CtaFooter } from "@/components/CtaFooter";
import { FadeIn } from "@/components/FadeIn";
import { Bar } from "@/components/Bar";
import { CuandoConviene } from "@/components/servicios/CuandoConviene";
import { IncluyeLista } from "@/components/servicios/IncluyeLista";
import { OtrosServicios } from "@/components/servicios/OtrosServicios";
import { Splash } from "@/components/Splash";
import { TiendaApp } from "@/components/TiendaApp";
import { ArteServicio } from "@/components/servicios/ArteServicio";
import { NotasPaso } from "@/components/NotasPaso";
import { CasoCard } from "@/components/casos/CasoCard";
import { CASOS, casosDe, type TemaCaso } from "@/lib/casos";
import { Niveles } from "@/components/servicios/Niveles";
import { SERVICIOS, getServicio, type ServicioSlug } from "@/lib/servicios";

const SITE = "https://deployuy.com";

/* Guías del blog que se enlazan desde cada servicio: sirven al lector y le dan a Google un camino hacia los artículos. */
const GUIAS: Partial<Record<ServicioSlug, { slug: string; titulo: string }[]>> = {
  "tiendas-online": [
    { slug: "cuanto-cuesta-una-tienda-online-en-uruguay", titulo: "Cuánto cuesta una tienda online en Uruguay en 2026" },
  ],
  "paginas-web": [
    { slug: "cuanto-cuesta-una-pagina-web-en-uruguay", titulo: "Cuánto cuesta una página web en Uruguay en 2026" },
  ],
  "software-a-medida": [
    { slug: "cuanto-cuesta-un-software-a-medida-en-uruguay", titulo: "Cuánto cuesta un software a medida en Uruguay en 2026" },
  ],
  automatizacion: [
    { slug: "cuanto-cuesta-un-software-a-medida-en-uruguay", titulo: "Cuánto cuesta un software a medida en Uruguay en 2026" },
  ],
};

const TEMA_NARANJA: TemaCaso = { fondo: "#ff5c1a", tinta: "#ffffff", suave: "#ffffff", acento: "#ffffff", sobreAcento: "#c2410c", pastilla: "#ffffff", sobrePastilla: "#c2410c" };

function Plegado({ activo, children }: { activo: boolean; children: React.ReactNode }) {
  if (!activo) return children;
  return (
    <details className="bg-white py-6">
      <summary className="mx-5 flex min-h-14 cursor-pointer items-center justify-center rounded-full border border-neutral-300 font-body text-sm font-bold text-[#0a0a0a]">Más detalles y preguntas</summary>
      {children}
    </details>
  );
}

export function ServicePage({ slug }: { slug: ServicioSlug }) {
  const s = getServicio(slug);
  // La página de tiendas va solo en blanco y naranja.
  const blanco = slug === "tiendas-online";
  const url = `${SITE}/${s.slug}`;
  const otros = SERVICIOS.filter((o) => o.slug !== s.slug);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Service",
        name: s.nombre,
        description: s.metaDescription,
        url,
        serviceType: s.nombre,
        areaServed: { "@type": "Country", name: "Uruguay" },
        provider: {
          "@type": "ProfessionalService",
          "@id": `${SITE}/#organizacion`,
          name: "DeployUY",
          url: `${SITE}/`,
          address: {
            "@type": "PostalAddress",
            addressLocality: "Salto",
            addressCountry: "UY",
          },
        },
      },
      {
        "@type": "FAQPage",
        mainEntity: s.faq.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Inicio", item: `${SITE}/` },
          { "@type": "ListItem", position: 2, name: s.nombre, item: url },
        ],
      },
    ],
  };

  const wa = `https://wa.me/59898648853?text=${encodeURIComponent(s.whatsappTexto)}`;

  const H2 =
    "font-body text-[1.65rem] font-extrabold uppercase leading-[1.05] tracking-[-0.02em] sm:text-[3.2rem]";

  return (
    <div className={blanco ? "tema-blanco" : undefined}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      {/* La página de tiendas pone su propio menú: cambia de color con cada pantalla. */}
      {blanco && <Splash frase="Hacemos tiendas online para negocios como el tuyo." />}
      {!blanco && <Nav naranja />}
      <main>
        {blanco ? (
          <TiendaApp titulo={s.h1} whatsapp="https://wa.me/59898648853" texto={s.whatsappTexto} />
        ) : (
        <section className="relative overflow-hidden bg-[linear-gradient(165deg,#FF7A1F_0%,#FF5C1A_50%,#E14A10_100%)] px-5 pb-12 pt-[4.75rem] text-white sm:px-8 sm:pb-24 sm:pt-36 lg:px-[6vw]">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            <Bar gray style={{ right: "4vw", top: "-8vw", width: "13vw", height: "150vw", skew: 37, origin: "100% 0", fill: "rgba(255,92,26,0.08)" }} i={0} />
            <Bar gray className="max-sm:hidden" style={{ right: "-3vw", top: "12vw", width: "0.5vw", height: "125vw", skew: 37, origin: "100% 0", fill: "rgba(255,92,26,0.55)" }} i={1} />
          </div>
          <div className="relative mx-auto grid max-w-6xl items-center gap-0 sm:gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:gap-14">
            <div className="max-sm:mt-2">
              <nav aria-label="Ruta" className="max-sm:hidden font-body text-xs text-white/85">
                <Link href="/" className="transition-colors hover:text-white">
                  Inicio
                </Link>
                <span className="mx-2">/</span>
                <span className="text-white">{s.nombre}</span>
              </nav>
              <h1 className="mt-0 sm:mt-6 origin-bottom-left -skew-x-[5deg] text-balance font-impact text-[2.6rem] font-black uppercase not-italic leading-[0.95] tracking-[-0.005em] [font-stretch:80%] sm:text-6xl lg:text-[4.4rem]">
                {s.h1}
              </h1>
              <div className="mt-5 flex max-w-xl flex-col gap-3 sm:mt-8 sm:gap-4">
                {s.intro.map((p) => (
                  <p key={p} className="font-body text-sm leading-relaxed text-white/95 sm:text-lg">
                    {p}
                  </p>
                ))}
              </div>
              <a
                href={wa}
                target="_blank"
                rel="noopener"
                className="mt-7 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 font-body text-xs font-bold uppercase tracking-wide text-brand-black transition-[transform,background-color] duration-200 hover:bg-white/85 active:scale-[0.97] sm:mt-10 sm:px-8 sm:py-4 sm:text-sm"
              >
                Solicitar una cotización
                <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
              </a>
            </div>
            <div className="relative mx-auto aspect-[4/5] w-full max-w-sm overflow-hidden rounded-[1.75rem] bg-brand-black max-sm:mt-8 max-sm:aspect-[4/3.6] max-sm:max-w-none shadow-[0_30px_50px_-25px_rgba(90,26,0,0.6)] lg:max-w-none">
              <ArteServicio tipo={s.visual} />
            </div>
          </div>
        </section>
        )}

        {/* En tiendas online el resto queda plegado: está para quien quiera leer y para los buscadores. */}
        <Plegado activo={blanco}>
        {/* Qué incluye (lista desplegable) */}
        <div id="incluye" className="scroll-mt-16">
          <IncluyeLista items={s.incluye} grupo={`incluye-${s.slug}`} />
        </div>

        {/* Cuándo conviene (blanca) */}
        <section className="bg-white px-5 py-14 text-[#0a0a0a] sm:px-8 sm:py-28 lg:px-[6vw]">
          <div className="mx-auto max-w-4xl">
            <FadeIn>
              <h2 className={H2}>Cuándo conviene</h2>
            </FadeIn>
            <div className="mt-8 sm:mt-14">
              <CuandoConviene items={s.cuandoConviene} />
            </div>
          </div>
        </section>

        {/* Cómo se trabaja (naranja) */}
        <section className="bg-[linear-gradient(165deg,#FF7A1F_0%,#FF5C1A_50%,#E14A10_100%)] px-5 py-14 text-white sm:px-8 sm:py-28 lg:px-[6vw]">
          <div className="mx-auto max-w-6xl">
            <FadeIn>
              <h2 className={H2}>Cómo se trabaja</h2>
            </FadeIn>
            <NotasPaso pasos={s.proceso} blancas={blanco} />
          </div>
        </section>

        {/* Valores y plazos (clara, tres alcances) */}
        <section className="bg-brand-cream px-5 py-14 text-brand-ink-on-cream sm:px-8 sm:py-28 lg:px-[6vw]">
          <div className="mx-auto max-w-6xl">
            <FadeIn>
              <h2 className={H2}>Valores y plazos</h2>
              <p className="mt-4 max-w-2xl font-body text-sm text-brand-ink-on-cream-soft sm:text-base">{s.niveles.length > 1 && "Tres alcances de referencia. "}{s.valores.nota}</p>
            </FadeIn>
            <FadeIn className="mt-10 sm:mt-16">
              <Niveles niveles={s.niveles} servicio={s.nombre.toLowerCase()} />
            </FadeIn>
            <FadeIn className="mt-12 sm:mt-20">
              <p className="font-mono text-xs uppercase tracking-[0.15em] text-brand-ink-on-cream-soft">Qué influye en el valor</p>
              <ul className="mt-4 grid gap-x-10 border-y border-brand-ink-on-cream/15 font-body text-[15px] font-semibold sm:text-base lg:grid-cols-3">
                {s.valores.factores.map((f, i) => (
                  <li key={f} className="flex items-baseline gap-3 border-brand-ink-on-cream/15 py-3.5 max-lg:border-b max-lg:last:border-b-0 sm:py-4">
                    <span className="font-mono text-xs font-normal text-brand-accent">0{i + 1}</span>
                    {f}
                  </li>
                ))}
              </ul>
              <p className="mt-4 font-body text-sm text-brand-ink-on-cream-soft">{s.valores.detalle}</p>
            </FadeIn>
          </div>
        </section>

        {/* Preguntas frecuentes (clara) */}
        <section className="bg-white px-5 py-14 text-brand-ink-on-cream sm:px-8 sm:py-28 lg:px-[6vw]">
          <div className="mx-auto max-w-4xl">
            <FadeIn>
              <h2 className={H2}>Preguntas frecuentes</h2>
            </FadeIn>
            <div className="mt-8 border-b border-brand-ink-on-cream/20 sm:mt-14">
              {s.faq.map((f) => (
                <details key={f.q} className="group border-t border-brand-ink-on-cream/20 py-4 sm:py-6">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-impact text-lg font-extrabold uppercase not-italic leading-tight [font-stretch:80%] sm:text-2xl">
                    {f.q}
                    <span aria-hidden="true" className="relative h-5 w-5 shrink-0 before:absolute before:left-0 before:right-0 before:top-1/2 before:h-[2px] before:-translate-y-1/2 before:bg-brand-accent after:absolute after:bottom-0 after:left-1/2 after:top-0 after:w-[2px] after:-translate-x-1/2 after:bg-brand-accent after:transition-transform group-open:after:scale-y-0" />
                  </summary>
                  <p className="mt-3 max-w-2xl font-body text-sm leading-relaxed text-brand-ink-on-cream-soft sm:text-base">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {casosDe(s.slug).map((c) => (
          <CasoCard key={c.slug} href={`/casos/${c.slug}`} etiqueta={c.etiqueta} titulo={c.titulo} destacado={c.destacado} texto={c.texto} imagen={c.imagen} alt={c.alt} tema={blanco ? TEMA_NARANJA : c.tema} />
        ))}
        {casosDe(s.slug).length > 0 && CASOS.length > casosDe(s.slug).length && (
          <div className="bg-brand-cream px-5 pt-4 text-[#0a0a0a] sm:px-8 lg:px-[6vw]">
            <div className="mx-auto max-w-5xl">
              <Link href="/casos" className="inline-flex items-center gap-2 font-body text-xs font-bold uppercase tracking-wide text-brand-ink-on-cream-soft transition-colors hover:text-[#0a0a0a]">
                Ver todos los casos
                <ArrowRight className="h-4 w-4 text-brand-accent" strokeWidth={2.5} />
              </Link>
            </div>
          </div>
        )}

        {/* Otros servicios (crema) */}
        <section className="bg-brand-cream px-5 pb-16 pt-6 text-[#0a0a0a] sm:px-8 sm:pb-24 sm:pt-10 lg:px-[6vw]">
          <div className="mx-auto max-w-5xl">
            {(GUIAS[s.slug] ?? []).length > 0 && (
              <nav aria-label="Guías relacionadas" className="mb-10 sm:mb-14">
                <h2 className="font-body text-xl font-extrabold uppercase tracking-[-0.02em] sm:text-3xl">Guías de precios</h2>
                <ul className="mt-4 flex flex-col gap-2">
                  {GUIAS[s.slug]!.map((g) => (
                    <li key={g.slug}>
                      <Link href={`/blog/${g.slug}`} className="inline-flex items-center gap-2 font-body text-[15px] font-semibold text-brand-ink-on-cream transition-colors hover:text-brand-accent-ink sm:text-base">
                        {g.titulo}
                        <ArrowRight className="h-4 w-4 text-brand-accent" strokeWidth={2.5} />
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            )}
            <h2 className="font-body text-xl font-extrabold uppercase tracking-[-0.02em] sm:text-3xl">Otros servicios</h2>
            <OtrosServicios items={otros.map((o) => ({ slug: o.slug, nombre: o.nombre, arte: o.visual }))} />
          </div>
        </section>
        </Plegado>
      </main>
      <CtaFooter contacto={!blanco} />
    </div>
  );
}

