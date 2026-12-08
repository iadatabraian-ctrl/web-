"use client";

import Script from "next/script";
import { useEffect, useSyncExternalStore } from "react";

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

/* Visitas propias: al abrir una vez «?interno=1» en un navegador, este deja de medir (queda guardado en ese navegador).
   «?interno=0» lo vuelve a activar. Así no se mezclan las pruebas del equipo con las visitas reales. */
const CLAVE_INTERNO = "deployuy-interno";
function esInterno(): boolean {
  try {
    const p = new URLSearchParams(location.search).get("interno");
    if (p === "1") localStorage.setItem(CLAVE_INTERNO, "1");
    if (p === "0") localStorage.removeItem(CLAVE_INTERNO);
    return localStorage.getItem(CLAVE_INTERNO) === "1";
  } catch {
    return false;
  }
}

export function Analitica() {
  // En el servidor no se mide; en el navegador se mide salvo que ese navegador esté marcado como interno.
  const medir = useSyncExternalStore(
    () => () => {},
    () => !esInterno(),
    () => false,
  );

  useEffect(() => {
    if (esInterno()) return;

    const alHacerClic = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href]");
      if (!a) return;
      const evento = eventoDe(a.getAttribute("href") ?? "");
      if (evento) enviar(evento, { pagina: location.pathname });
    };
    document.addEventListener("click", alHacerClic, { capture: true });

    // Empezó a llenar el formulario (una vez por visita).
    let formIniciado = false;
    const alEnfocar = (e: FocusEvent) => {
      if (formIniciado || !(e.target as Element | null)?.closest?.("form")) return;
      formIniciado = true;
      enviar("form_start", { pagina: location.pathname });
    };
    document.addEventListener("focusin", alEnfocar);

    // Bajó hasta la mitad de la página (una vez por visita).
    let mitad = false;
    const alScrollear = () => {
      const alto = document.documentElement.scrollHeight - window.innerHeight;
      if (mitad || alto <= 0 || window.scrollY / alto < 0.5) return;
      mitad = true;
      enviar("scroll_50", { pagina: location.pathname });
    };
    window.addEventListener("scroll", alScrollear, { passive: true });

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

    return () => {
      document.removeEventListener("click", alHacerClic, { capture: true });
      document.removeEventListener("focusin", alEnfocar);
      window.removeEventListener("scroll", alScrollear);
    };
  }, []);

  if (!medir) return null;

  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${ID}`} strategy="afterInteractive" />
      <Script id="ga4-inicio" strategy="afterInteractive">
        {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('consent','default',{analytics_storage:'granted',ad_storage:'granted',ad_user_data:'granted',ad_personalization:'denied'});gtag('js',new Date());gtag('config','${ID}');`}
      </Script>
    </>
  );
}
