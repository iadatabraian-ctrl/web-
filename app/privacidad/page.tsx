import type { Metadata } from "next";
import { Nav } from "@/components/Nav";
import { CtaFooter } from "@/components/CtaFooter";

const url = "https://deployuy.com/privacidad";

export const metadata: Metadata = {
  title: "Privacidad y cookies | DeployUY",
  description: "Qué datos trata deployuy.com, para qué se usan las cookies de medición y de publicidad, y cómo ejercer tus derechos.",
  alternates: { canonical: url },
  robots: { index: true, follow: true },
};

const SECCIONES: { t: string; p: string[] }[] = [
  {
    t: "Quién trata los datos",
    p: [
      "DeployUY, consultora de desarrollo de Salto, Uruguay. Contacto para cualquier consulta sobre datos personales: deploy.uy@gmail.com.",
    ],
  },
  {
    t: "Qué datos se recogen y para qué",
    p: [
      "Formulario de contacto: nombre, medio de contacto y mensaje que escribas. Se usan solo para responder tu consulta y, si avanzamos, para preparar la propuesta. No se venden ni se ceden a terceros.",
      "WhatsApp, correo e Instagram: si nos escribís por esos medios, tratamos los datos que nos envíes dentro de esas plataformas, con sus propias condiciones.",
      "Visitas al sitio: se miden de forma agregada con Google Analytics 4 (páginas vistas, origen del tráfico, clics en los botones de contacto y envío del formulario). No se registra ningún dato que te identifique por nombre o correo.",
    ],
  },
  {
    t: "Cookies",
    p: [
      "Medición (Google Analytics 4): cookies _ga y _ga_*. Sirven para contar visitas y ver qué páginas se usan. Se aplican de forma agregada.",
      "Publicidad (Google Ads): solo si elegís «Aceptar» en el aviso. Permiten mostrarte anuncios de DeployUY en otros sitios después de visitar el nuestro (remarketing) y medir si un anuncio llevó a un contacto. Si elegís «Solo necesarias», no se activan.",
      "Tu elección se guarda en este navegador, en el almacenamiento local, con el nombre deployuy-cookies. Podés cambiarla borrando los datos del sitio en tu navegador: el aviso vuelve a aparecer.",
    ],
  },
  {
    t: "Terceros",
    p: [
      "Google LLC (Analytics y Ads) trata datos técnicos de la visita según su propia política. Podés controlar los anuncios personalizados en adssettings.google.com.",
    ],
  },
  {
    t: "Tus derechos",
    p: [
      "Conforme a la Ley N.º 18.331 de Protección de Datos Personales, podés pedir acceso, rectificación, actualización o supresión de tus datos escribiendo a deploy.uy@gmail.com. Si considerás que no se respetaron, podés presentar tu reclamo ante la Unidad Reguladora y de Control de Datos Personales (URCDP).",
    ],
  },
  {
    t: "Cambios en este texto",
    p: ["Última actualización: 7 de diciembre de 2026. Si cambia algo relevante, se actualiza esta página."],
  },
];

export default function Page() {
  return (
    <>
      <Nav claro />
      <main>
        <section className="bg-brand-cream px-5 pb-16 pt-24 text-brand-ink-on-cream sm:px-8 sm:pb-24 sm:pt-36 lg:px-[6vw]">
          <div className="mx-auto max-w-3xl">
            <h1 className="font-display text-4xl uppercase leading-none sm:text-6xl">Privacidad y cookies</h1>
            <div className="mt-10 flex flex-col gap-9">
              {SECCIONES.map((s) => (
                <section key={s.t}>
                  <h2 className="font-mono text-[11px] uppercase tracking-[0.2em] text-brand-ink-on-cream-soft">{s.t}</h2>
                  <span aria-hidden="true" className="mt-2 block h-[2px] w-10 bg-brand-accent" />
                  <div className="mt-4 flex flex-col gap-3 font-body text-[15px] leading-relaxed sm:text-base">
                    {s.p.map((x) => (
                      <p key={x}>{x}</p>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          </div>
        </section>
      </main>
      <CtaFooter />
    </>
  );
}
