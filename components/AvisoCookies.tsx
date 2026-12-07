"use client";

import { useSyncExternalStore } from "react";
import { Cookie } from "lucide-react";

/* Aviso de cookies. Dos decisiones, con el mismo peso visual:
   - «Aceptar»: se habilitan las cookies de publicidad (remarketing de Google Ads).
   - «Solo necesarias»: se mide la visita de forma agregada y no se usan cookies de publicidad.
   La elección queda guardada en este navegador (deployuy-cookies = si | no). Ver app/privacidad. */
const CLAVE = "deployuy-cookies";
const EVENTO = "cookies-elegidas";

const suscribir = (cb: () => void) => {
  window.addEventListener("storage", cb);
  window.addEventListener(EVENTO, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(EVENTO, cb);
  };
};
const leer = () => {
  try {
    return localStorage.getItem(CLAVE);
  } catch {
    return null; // sin almacenamiento: se muestra el aviso
  }
};

type Gtag = (...args: unknown[]) => void;

function elegir(acepta: boolean) {
  try {
    localStorage.setItem(CLAVE, acepta ? "si" : "no");
  } catch {
    // sin almacenamiento no se recuerda la elección
  }
  const v = acepta ? "granted" : "denied";
  (window as unknown as { gtag?: Gtag }).gtag?.("consent", "update", {
    ad_storage: v,
    ad_user_data: v,
    ad_personalization: v,
  });
  window.dispatchEvent(new Event(EVENTO));
}

export function AvisoCookies() {
  // En el servidor no se muestra (la página se publica fija); en el navegador, solo si todavía no se eligió.
  const eleccion = useSyncExternalStore(suscribir, leer, () => "pendiente");
  if (eleccion !== null) return null;

  const BOTON =
    "inline-flex min-h-11 flex-1 items-center justify-center rounded-full px-5 py-2.5 font-body text-[13px] font-semibold transition-colors sm:flex-none";

  return (
    <div
      role="region"
      aria-label="Aviso de cookies"
      className="cookies-in fixed inset-x-3 bottom-3 z-[60] mx-auto max-w-3xl overflow-hidden rounded-2xl border border-white/10 bg-brand-black text-brand-cream shadow-[0_20px_60px_-12px_rgba(0,0,0,0.6)] sm:bottom-5"
    >
      <span aria-hidden="true" className="block h-[3px] w-full bg-brand-accent" />
      <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:gap-6 sm:p-5">
        <div className="flex items-start gap-3.5 sm:flex-1">
          <span
            aria-hidden="true"
            className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-accent/15 text-brand-accent"
          >
            <Cookie className="h-5 w-5" strokeWidth={2} />
          </span>
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-brand-accent">Cookies</p>
            <p className="mt-1.5 font-body text-[13px] leading-relaxed text-brand-ink-on-black-soft">
              Medimos las visitas para mejorar el sitio. Si aceptás, también mostramos anuncios de DeployUY en otros sitios.{" "}
              <a href="/privacidad" className="text-brand-cream underline underline-offset-2 transition-colors hover:text-brand-accent">
                Más información
              </a>
            </p>
          </div>
        </div>
        <div className="flex shrink-0 gap-2.5">
          <button
            type="button"
            onClick={() => elegir(false)}
            className={`${BOTON} border border-white/30 text-brand-cream hover:border-brand-cream hover:bg-white/5`}
          >
            Solo necesarias
          </button>
          <button
            type="button"
            onClick={() => elegir(true)}
            className={`${BOTON} border border-brand-accent bg-brand-accent text-brand-black hover:bg-brand-cream hover:border-brand-cream`}
          >
            Aceptar
          </button>
        </div>
      </div>
    </div>
  );
}
