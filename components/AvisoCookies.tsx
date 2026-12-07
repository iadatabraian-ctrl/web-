"use client";

import { useSyncExternalStore } from "react";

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
    "rounded-full border border-white/30 px-4 py-2 font-body text-[13px] font-semibold text-brand-cream transition-colors hover:border-brand-accent hover:text-brand-accent";

  return (
    <div
      role="region"
      aria-label="Aviso de cookies"
      className="fixed inset-x-3 bottom-3 z-[60] mx-auto flex max-w-3xl flex-col gap-3 rounded-2xl bg-brand-black p-4 text-brand-cream shadow-2xl sm:flex-row sm:items-center sm:gap-5 sm:p-5"
    >
      <p className="font-body text-[13px] leading-relaxed text-brand-ink-on-black-soft sm:flex-1">
        Usamos cookies para medir las visitas y, si las aceptás, para mostrarte anuncios de DeployUY en otros sitios.{" "}
        <a href="/privacidad" className="text-brand-cream underline underline-offset-2 hover:text-brand-accent">
          Más información
        </a>
        .
      </p>
      <div className="flex shrink-0 gap-2">
        <button type="button" onClick={() => elegir(false)} className={BOTON}>
          Solo necesarias
        </button>
        <button type="button" onClick={() => elegir(true)} className={BOTON}>
          Aceptar
        </button>
      </div>
    </div>
  );
}
