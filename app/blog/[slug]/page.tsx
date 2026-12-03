import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Nav } from "@/components/Nav";
import { CtaFooter } from "@/components/CtaFooter";
import { ARTICULOS, getArticulo, fechaLarga } from "@/lib/articulos";

const SITE = "https://deployuy.com";
const ORG_ID = `${SITE}/#organizacion`;

export function generateStaticParams() {
  return ARTICULOS.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const a = getArticulo(slug);
  if (!a) return {};
  const url = `${SITE}/blog/${a.slug}`;
  return {
    title: a.metaTitle,
    description: a.descripcion,
    alternates: { canonical: url },
    openGraph: { type: "article", siteName: "DeployUY", url, locale: "es_UY", title: a.metaTitle, description: a.descripcion, publishedTime: a.publicado, modifiedTime: a.modificado, authors: ["Braian González"], images: [{ url: "/img/og-hero.jpg", width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", title: a.metaTitle, description: a.descripcion, images: ["/img/og-hero.jpg"] },
  };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const a = getArticulo(slug);
  if (!a) notFound();
  const url = `${SITE}/blog/${a.slug}`;
  const wa = `https://wa.me/59898648853?text=${encodeURIComponent(a.whatsappTexto)}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BlogPosting",
        "@id": `${url}#articulo`,
        headline: a.titulo,
        description: a.descripcion,
        url,
        mainEntityOfPage: url,
        inLanguage: "es-UY",
        datePublished: a.publicado,
        dateModified: a.modificado,
        image: `${SITE}/img/og-hero.jpg`,
        author: { "@id": `${SITE}/#braian` },
        publisher: { "@id": ORG_ID },
      },
      {
        "@type": "FAQPage",
        mainEntity: a.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Inicio", item: `${SITE}/` },
          { "@type": "ListItem", position: 2, name: "Blog", item: `${SITE}/blog` },
          { "@type": "ListItem", position: 3, name: a.titulo, item: url },
        ],
      },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <Nav claro />
      <main>
        <article className="relative overflow-hidden bg-brand-cream px-5 pb-16 pt-24 text-brand-ink-on-cream sm:px-8 sm:pb-24 sm:pt-36 lg:px-[6vw]">
          <div className="mx-auto max-w-3xl">
            <nav aria-label="Ruta" className="font-body text-xs text-brand-ink-on-cream-soft">
              <Link href="/" className="transition-colors hover:text-brand-ink-on-cream">Inicio</Link>
              <span className="mx-2">/</span>
              <Link href="/blog" className="transition-colors hover:text-brand-ink-on-cream">Blog</Link>
            </nav>
            <h1 className="mt-5 text-balance font-body text-[8vw] font-extrabold uppercase leading-[1.04] tracking-[-0.02em] sm:text-[3.4vw] lg:text-[3rem]">
              {a.titulo}
            </h1>
            <p className="mt-4 font-body text-sm text-brand-ink-on-cream-soft">
              Por <Link href="/nosotros" className="underline underline-offset-2">Braian González</Link> · Actualizado el{" "}
              <time dateTime={a.modificado}>{fechaLarga(a.modificado)}</time>
            </p>

            <p className="mt-8 rounded-2xl bg-white p-5 font-body text-base leading-relaxed sm:p-6 sm:text-lg">
              <strong className="font-extrabold">Respuesta corta. </strong>
              {a.respuesta}
            </p>

            {a.secciones.map((s) => (
              <section key={s.h2} className="mt-10 sm:mt-14">
                <h2 className="font-body text-2xl font-extrabold leading-tight tracking-[-0.01em] sm:text-3xl">{s.h2}</h2>
                {s.bloques.map((b, i) => {
                  if (b.tipo === "p") return <p key={i} className="mt-4 font-body text-base leading-relaxed text-brand-ink-on-cream/90 sm:text-[17px]">{b.texto}</p>;
                  if (b.tipo === "lista")
                    return (
                      <ul key={i} className="mt-4 list-disc space-y-2 pl-5 font-body text-base leading-relaxed text-brand-ink-on-cream/90 marker:text-brand-accent sm:text-[17px]">
                        {b.items.map((it) => <li key={it}>{it}</li>)}
                      </ul>
                    );
                  return (
                    <div key={i} className="mt-6 grid gap-4 sm:grid-cols-3">
                      {b.items.map((n) => (
                        <div key={n.nombre} className="rounded-2xl bg-white p-5">
                          <p className="font-mono text-[11px] uppercase tracking-[0.15em] text-brand-ink-on-cream-soft">{n.nombre} · {n.plazo}</p>
                          <p className="mt-2 font-body text-xl font-extrabold">{n.precio}</p>
                          <p className="mt-1 font-body text-sm text-brand-ink-on-cream-soft">{n.resumen}</p>
                          <ul className="mt-3 list-disc space-y-1 pl-4 font-body text-sm marker:text-brand-accent">
                            {n.incluye.map((x) => <li key={x}>{x}</li>)}
                          </ul>
                        </div>
                      ))}
                    </div>
                  );
                })}
              </section>
            ))}

            <section className="mt-10 sm:mt-14">
              <h2 className="font-body text-2xl font-extrabold leading-tight tracking-[-0.01em] sm:text-3xl">Preguntas frecuentes</h2>
              <dl className="mt-4 space-y-5">
                {a.faq.map((f) => (
                  <div key={f.q}>
                    <dt className="font-body text-base font-extrabold">{f.q}</dt>
                    <dd className="mt-1 font-body text-base leading-relaxed text-brand-ink-on-cream/90">{f.a}</dd>
                  </div>
                ))}
              </dl>
            </section>

            <div className="mt-12 rounded-2xl bg-brand-black p-6 text-brand-cream sm:p-8">
              <p className="font-body text-xl font-extrabold leading-tight sm:text-2xl">¿Querés una cotización para tu negocio?</p>
              <p className="mt-2 font-body text-sm text-brand-ink-on-black-soft sm:text-base">Contanos qué necesitás y te respondemos con alcance, plazo y valor.</p>
              <div className="mt-5 flex flex-wrap gap-3 font-body text-sm font-bold">
                <a href={wa} target="_blank" rel="noopener" className="rounded-full bg-brand-accent px-5 py-3 text-brand-black">Escribir por WhatsApp</a>
                <Link href={a.servicio?.href ?? "/paginas-web"} className="rounded-full border border-white/40 px-5 py-3">{a.servicio?.label ?? "Ver el servicio de páginas web"}</Link>
              </div>
            </div>
          </div>
        </article>
      </main>
      <CtaFooter />
    </>
  );
}
