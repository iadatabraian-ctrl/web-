"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { Bar } from "@/components/Bar";
import { ArteServicio, type Arte } from "@/components/servicios/ArteServicio";

/* Servicios (sección clara, ver PRODUCT.md: colores planos fuera de las tarjetas).
   Abre con la frase de la ex sección Diagnóstico y muestra los 5 servicios como un carrusel en
   rueda: la tarjeta activa al centro y las vecinas asomadas (más chicas y desenfocadas) a cada
   lado. Se arrastra, se toca una tarjeta vecina, o se usan las flechas / el teclado. No avanza solo.
   Las ilustraciones (ArteServicio) van en blanco y naranja, los colores de la marca. */

const SERVICES: { kind: Arte; href: string; title: string; description: string }[] = [
  {
    kind: "tienda",
    href: "/tiendas-online",
    title: "Tiendas online",
    description: "Catálogo con talles y stock, pago por Mercado Pago o transferencia y pedidos que llegan armados a tu WhatsApp.",
  },
  {
    kind: "software",
    href: "/software-a-medida",
    title: "Software a medida",
    description: "Un sistema con panel, usuarios y permisos hecho para tu operación: la información queda en un solo lugar.",
  },
  {
    kind: "web",
    href: "/paginas-web",
    title: "Páginas web",
    description: "Un sitio informativo: quién sos, qué hacés, dónde estás y cómo contactarte. Rápido y pensado para celular.",
  },
  {
    kind: "automatizacion",
    href: "/automatizacion",
    title: "Automatizaciones",
    description: "Conexión entre tus herramientas y flujos propios: esas tareas dejan de hacerse a mano.",
  },
  {
    kind: "agentes",
    href: "/agentes-whatsapp",
    title: "Agentes de IA",
    description: "Un agente en WhatsApp e Instagram que responde con la información de tu negocio.",
  },
];

const N = SERVICES.length;
const ease = [0.16, 1, 0.3, 1] as const;
const view = { once: true, margin: "-10% 0px" } as const;

/** Posición relativa de la tarjeta i respecto de la activa, circular: -1, 0, 1 y las de atrás (2 y 3). */
const rel = (i: number, active: number) => ((i - active + N + 1) % N) - 1;

/* Fila plana: vecinas a ±98 % de su ancho, un poco más chicas y desenfocadas. Las de atrás (2 y 3)
   se ocultan detrás de la activa, así al girar la rueda no cruza la pantalla. */
const POSE: Record<number, { x: string; scale: number; opacity: number; blur: number; z: number }> = {
  "-1": { x: "-98%", scale: 0.86, opacity: 0.6, blur: 3, z: 5 },
  "0": { x: "0%", scale: 1, opacity: 1, blur: 0, z: 10 },
  "1": { x: "98%", scale: 0.86, opacity: 0.6, blur: 3, z: 5 },
  "2": { x: "0%", scale: 0.8, opacity: 0, blur: 6, z: 1 },
  "3": { x: "0%", scale: 0.8, opacity: 0, blur: 6, z: 1 },
};

export function Servicios() {
  const [active, setActive] = useState(0);
  const dragged = useRef(false);
  const reduce = useReducedMotion();

  const go = (to: number) => setActive(((to % N) + N) % N);

  return (
    <section
      id="servicios"
      className="relative overflow-hidden bg-brand-cream px-5 pb-20 pt-[calc(2.5rem+4rem)] text-brand-ink-on-cream sm:px-8 sm:pb-28 sm:pt-[calc(8vw+5rem)] lg:px-[6vw]"
      // corte diagonal arriba: separa esta sección clara del hero oscuro
      style={{
        clipPath: "polygon(0 var(--cut), 100% 0, 100% 100%, 0 100%)",
        marginTop: "calc(-1 * var(--cut))",
        ["--cut" as string]: "clamp(2.5rem, 8vw, 7rem)",
      }}
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <Bar className="max-sm:hidden" style={{ right: "14vw", top: "20vw", width: "4vw", height: "30vw", skew: 37, origin: "100% 0", fill: "rgba(255,92,26,0.08)" }} i={1} />
        <Bar className="max-lg:hidden" style={{ left: "-5vw", bottom: 0, width: "9vw", height: "20vw", skew: 37, origin: "0 100%", fill: "rgba(255,92,26,0.14)", edge: "left" }} i={2} />
      </div>

      <div className="relative mx-auto max-w-6xl">
        <motion.p
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={view}
          transition={{ duration: 0.5, ease }}
          className="mb-5 text-center font-mono text-[11px] uppercase tracking-[0.18em] sm:mb-7 sm:text-xs"
        >
          Servicios
        </motion.p>
        {/* Titular */}
        <h2 className="text-balance text-center font-body text-[7.4vw] font-extrabold uppercase leading-[1.04] tracking-[-0.02em] sm:text-[5vw] lg:text-[4.4rem]">
          <span className="block overflow-hidden pb-[0.12em] -mb-[0.12em]"><motion.span
            initial={{ y: "108%" }}
            whileInView={{ y: 0 }}
            viewport={view}
            transition={{ duration: 0.75, ease }}
            className="block"
          >
            ¿Qué necesitás
          </motion.span></span>
          <span className="block overflow-hidden pb-[0.12em] -mb-[0.12em]"><motion.span
            initial={{ y: "108%" }}
            whileInView={{ y: 0 }}
            viewport={view}
            transition={{ duration: 0.75, ease, delay: 0.18 }}
            className="block text-brand-ink-on-cream-soft"
          >
            resolver?
          </motion.span></span>
        </h2>
        {/* Abanico de tarjetas */}
        <motion.div
          initial={{ opacity: 0, y: 48 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={view}
          transition={{ duration: 0.8, ease, delay: 0.2 }}
          role="group"
          aria-roledescription="carrusel"
          aria-label="Servicios"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") go(active + 1);
            if (e.key === "ArrowLeft") go(active - 1);
          }}
          className="mt-14 outline-none focus-visible:ring-2 focus-visible:ring-brand-accent sm:mt-20"
        >
          <div className="relative mx-auto w-[72vw] max-w-[22rem] sm:max-w-[26rem] lg:max-w-[28rem]">
            {/* reserva el alto del abanico */}
            <div aria-hidden="true" className="invisible">
              <Card service={SERVICES[0]} index={0} />
            </div>

            {SERVICES.map((s, i) => {
              const d = rel(i, active);
              const pose = POSE[d];
              const isActive = d === 0;
              return (
                <motion.div
                  key={s.title}
                  className="absolute left-0 top-0 w-full"
                  animate={{ x: pose.x, scale: pose.scale, opacity: pose.opacity, filter: `blur(${pose.blur}px)` }}
                  transition={reduce ? { duration: 0 } : { duration: 0.6, ease }}
                  style={{ zIndex: pose.z, touchAction: isActive ? "pan-y" : "auto", pointerEvents: d > 1 ? "none" : "auto" }}
                  drag={isActive ? "x" : false}
                  dragSnapToOrigin
                  dragElastic={0.25}
                  onDragStart={() => {
                    dragged.current = true;
                  }}
                  onDragEnd={(_, info) => {
                    if (info.offset.x < -70) go(active + 1);
                    else if (info.offset.x > 70) go(active - 1);
                    setTimeout(() => (dragged.current = false), 0);
                  }}
                  aria-hidden={!isActive}
                >
                  <Card
                    service={s}
                    index={i}
                    active={isActive}
                    onLinkClick={(e) => {
                      if (dragged.current) e.preventDefault();
                    }}
                  />
                  {!isActive && (
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={() => go(i)}
                      aria-label={`Ver ${s.title}`}
                      className="absolute inset-0 z-10 cursor-pointer rounded-[1.75rem]"
                    />
                  )}
                </motion.div>
              );
            })}
          </div>

          {/* Controles */}
          <div className="mt-14 flex items-center justify-center gap-5 sm:mt-20">
            <button
              type="button"
              onClick={() => go(active - 1)}
              aria-label="Servicio anterior"
              className="flex h-12 w-12 items-center justify-center rounded-full border border-brand-ink-on-cream/30 transition-[transform,background-color,color] duration-200 hover:bg-brand-ink-on-cream hover:text-brand-cream active:scale-[0.95]"
            >
              <ArrowLeft className="h-5 w-5" strokeWidth={2.25} />
            </button>
            <p className="min-w-[4.5rem] text-center font-mono text-sm font-bold" aria-live="polite">
              0{active + 1} <span className="opacity-40">/ 0{N}</span>
            </p>
            <button
              type="button"
              onClick={() => go(active + 1)}
              aria-label="Servicio siguiente"
              className="flex h-12 w-12 items-center justify-center rounded-full border border-brand-ink-on-cream/30 transition-[transform,background-color,color] duration-200 hover:bg-brand-ink-on-cream hover:text-brand-cream active:scale-[0.95]"
            >
              <ArrowRight className="h-5 w-5" strokeWidth={2.25} />
            </button>
          </div>
        </motion.div>

        {/* Enlaces siempre disponibles para lectores de pantalla y buscadores */}
        <nav aria-label="Servicios" className="sr-only">
          {SERVICES.map((s) => (
            <Link key={s.href} href={s.href}>
              {s.title}
            </Link>
          ))}
        </nav>
      </div>
    </section>
  );
}

function Card({
  service,
  index,
  active = false,
  onLinkClick,
}: {
  service: (typeof SERVICES)[number];
  index: number;
  active?: boolean;
  onLinkClick?: (e: React.MouseEvent) => void;
}) {
  return (
    <div className="overflow-hidden rounded-[1.75rem] bg-white text-brand-ink-on-cream shadow-[0_24px_40px_-28px_rgba(26,23,18,0.6)]">
      <div className="relative aspect-[4/5] w-full">
        <ArteServicio tipo={service.kind} />
        <span className="absolute left-4 top-4 rounded-full bg-[#0a0a0a] px-2.5 py-1 font-mono text-xs font-bold text-white">
          0{index + 1}
        </span>
      </div>
      <div className="flex min-h-[var(--card-text-h)] flex-col px-4 pb-3 pt-3 [--card-text-h:8.1rem] min-[380px]:[--card-text-h:7.9rem] sm:px-5 sm:pb-4 sm:pt-4 sm:[--card-text-h:9.6rem]">
        <h3 className="font-body text-[1.2rem] font-extrabold uppercase leading-[1.02] tracking-[-0.01em] sm:text-[1.9rem]">
          {service.title}
        </h3>
        <p className="mt-1 line-clamp-3 font-body text-[12px] leading-[1.3] text-brand-ink-on-cream-soft sm:mt-2 sm:text-[13px] sm:leading-snug">
          {service.description}
        </p>
        <Link
          href={service.href}
          tabIndex={active ? 0 : -1}
          onClick={onLinkClick}
          className="mt-2 inline-flex w-fit sm:mt-auto items-center gap-2 self-start rounded-full bg-brand-accent px-3 py-1.5 sm:py-2 font-body text-[10.5px] font-bold uppercase tracking-wide text-brand-black transition-[transform,background-color] duration-200 hover:bg-brand-black hover:text-white active:scale-[0.97] sm:text-xs"
        >
          Ver el servicio completo
          <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2.75} />
        </Link>
      </div>
    </div>
  );
}
