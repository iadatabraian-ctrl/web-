"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { X } from "lucide-react";
import { avisoActivo, type Aviso } from "@/lib/avisos";

const CLAVE = "deploy-aviso-cerrado";

/* Franja de aviso arriba de la página, solo si hay un aviso vigente (ver lib/avisos.ts).
   Se decide en el navegador con la fecha de hoy, así una página ya publicada la muestra y la oculta sola.
   Avisa su alto al menú fijo (variable --aviso-h) para que éste quede debajo. */
const suscribir = (cb: () => void) => {
  window.addEventListener("storage", cb);
  window.addEventListener("aviso-cerrado", cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener("aviso-cerrado", cb);
  };
};
const leerCerrado = () => {
  try {
    return localStorage.getItem(CLAVE);
  } catch {
    return null; // sin almacenamiento: se muestra igual
  }
};

export function AvisoBarra() {
  // En el servidor no hay aviso (la página se publica fija); en el navegador se decide con la fecha de hoy.
  const vigente = useSyncExternalStore(() => () => {}, () => avisoActivo(new Date()), () => null);
  const cerrado = useSyncExternalStore(suscribir, leerCerrado, () => null);
  const aviso: Aviso | null = vigente && vigente.id !== cerrado ? vigente : null;
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const raiz = document.documentElement;
    const medir = () => {
      raiz.style.setProperty("--aviso-h", `${ref.current?.offsetHeight ?? 0}px`);
      window.dispatchEvent(new Event("aviso"));
    };
    medir();
    window.addEventListener("resize", medir);
    return () => {
      window.removeEventListener("resize", medir);
      raiz.style.removeProperty("--aviso-h");
      window.dispatchEvent(new Event("aviso"));
    };
  }, [aviso]);

  if (!aviso) return null;

  const cerrar = () => {
    try {
      localStorage.setItem(CLAVE, aviso.id);
    } catch {
      // sin almacenamiento no se recuerda el cierre
    }
    window.dispatchEvent(new Event("aviso-cerrado"));
  };

  return (
    <div ref={ref} role="region" aria-label="Aviso" className="relative z-[55] bg-brand-accent px-10 py-2 text-center font-body text-xs font-bold leading-snug text-black sm:text-sm">
      {aviso.texto}
      {aviso.enlace && (
        <>
          {" "}
          <a href={aviso.enlace.href} className="underline underline-offset-2 hover:no-underline">
            {aviso.enlace.texto}
          </a>
        </>
      )}
      <button type="button" onClick={cerrar} aria-label="Cerrar aviso" className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full hover:bg-black/10">
        <X className="h-4 w-4" strokeWidth={2.5} />
      </button>
    </div>
  );
}
