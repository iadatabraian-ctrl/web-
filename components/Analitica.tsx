"use client";

import Script from "next/script";
import { useEffect } from "react";

/* Google Analytics 4 de deployuy.com. El ID de medición es público (se ve en el código de cualquier sitio).
   Mide visitas y, además, los contactos: clics en WhatsApp, Instagram, correo y «Hablemos», y el formulario enviado. */
const ID = "G-RZNDRKV80T";

type Gtag = (...args: unknown[]) => void;
const enviar = (nombre: string, datos: Record<string, string> = {}) => {
  (window as unknown as { gtag?: Gtag }).gtag?.("event", nombre, datos);
};

/** Qué evento corresponde a un enlace, o null si no es de contacto. */
function eventoDe(href: string): string | null {
  if (href.includes("wa.me/")) return "click_whatsapp";
  if (href.startsWith("mailto:")) return "click_correo";
  if (href.includes("instagram.com/deploy.uy")) return "click_instagram";
  if (href.endsWith("#hablemos")) return "click_hablemos";
  return null;
}

export function Analitica() {
  useEffect(() => {
    const alHacerClic = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href]");
      if (!a) return;
      const evento = eventoDe(a.getAttribute("href") ?? "");
      if (evento) enviar(evento, { pagina: location.pathname });
    };
    document.addEventListener("click", alHacerClic, { capture: true });

    // El formulario de contacto vuelve a la portada con «?enviado=1»: eso es un contacto logrado.
    // Se cuenta una sola vez por visita, aunque se recargue la página.
    if (new URLSearchParams(location.search).get("enviado") === "1") {
      let yaContado = false;
      try {
        yaContado = sessionStorage.getItem("ga-contacto") === "1";
        sessionStorage.setItem("ga-contacto", "1");
      } catch {
        // sin almacenamiento: se cuenta igual
      }
      if (!yaContado) enviar("generate_lead", { formulario: "contacto" });
    }

    return () => document.removeEventListener("click", alHacerClic, { capture: true });
  }, []);

  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${ID}`} strategy="afterInteractive" />
      <Script id="ga4-inicio" strategy="afterInteractive">
        {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('js',new Date());gtag('config','${ID}');`}
      </Script>
    </>
  );
}
