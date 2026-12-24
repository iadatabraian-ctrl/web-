"use client";

import { useRef } from "react";
import Link from "next/link";
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { ArteServicio, type Arte } from "@/components/servicios/ArteServicio";

/* Servicios: tarjetas grandes que se apilan al bajar. Cada una queda fija y la siguiente la tapa, mientras las de atrás
   se achican apenas. Las tiendas online van antes, en su propia escena (TiendaEscena). */

const SERVICES: { arte: Arte; href: string; title: string; description: string; fondo: string; tinta: string }[] = [
  { arte: "web", href: "/paginas-web", title: "Páginas web", description: "Un sitio rápido, pensado primero para celular, con contacto directo a tu WhatsApp.", fondo: "#ff5c1a", tinta: "#0a0a0a" },
  { arte: "software", href: "/software-a-medida", title: "Software a medida", description: "Un sistema con panel, usuarios y permisos hecho para tu operación: la información queda en un solo lugar.", fondo: "#0a0a0a", tinta: "#f6f1e7" },
  { arte: "automatizacion", href: "/automatizacion", title: "Automati\u00adzaciones", description: "Conexión entre tus herramientas y flujos propios: esas tareas dejan de hacerse a mano.", fondo: "#ffffff", tinta: "#0a0a0a" },
  { arte: "agentes", href: "/agentes-whatsapp", title: "Agentes de IA", description: "Un agente en WhatsApp e Instagram que responde con la información de tu negocio.", fondo: "#2a0d02", tinta: "#f6f1e7" },
];

const N = SERVICES.length;

export function Servicios() {
  const ref = useRef<HTMLOListElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  return (
    <section
      id="servicios"
      className="relative bg-brand-cream px-3 pb-24 pt-[calc(var(--cut)+3.5rem)] text-brand-ink-on-cream sm:px-8 sm:pb-36 sm:pt-[calc(var(--cut)+5rem)] lg:px-[4vw]"
      style={{
        clipPath: "polygon(0 var(--cut), 100% 0, 100% 100%, 0 100%)",
        marginTop: "calc(-1 * var(--cut))",
        ["--cut" as string]: "clamp(2.5rem, 8vw, 7rem)",
      }}
    >
      <h2 className="px-2 font-body !text-[clamp(2.2rem,7.6vw,6rem)] font-extrabold uppercase !leading-[0.94] tracking-[-0.04em]">
        <span className="block">¿Qué más</span>
        <span className="block text-brand-accent">necesitás resolver?</span>
      </h2>
      <ol ref={ref} className="mt-10 sm:mt-16">
        {SERVICES.map((s, i) => (
          <Tarjeta key={s.href} s={s} i={i} avance={scrollYProgress} />
        ))}
      </ol>
    </section>
  );
}

function Tarjeta({ s, i, avance }: { s: (typeof SERVICES)[number]; i: number; avance: MotionValue<number> }) {
  const quieto = useReducedMotion();
  const scale = useTransform(avance, [i / N, 1], [1, 1 - (N - 1 - i) * 0.035]);
  return (
    <li className="sticky mb-6 last:mb-0" style={{ top: `calc(4rem + ${i * 0.7}rem)` }}>
      <motion.div style={{ scale: quieto ? 1 : scale, background: s.fondo, color: s.tinta }} className="origin-top overflow-hidden rounded-[1.6rem] shadow-[0_-18px_40px_-24px_rgba(26,23,18,0.45)] sm:rounded-[2.2rem]">
        <Link href={s.href} className="group grid h-[min(80svh,40rem)] grid-rows-[auto_1fr] lg:h-[min(80svh,46rem)] lg:grid-cols-[1fr_1.08fr] lg:grid-rows-1">
          <div className="flex flex-col p-5 pb-6 sm:p-10 lg:justify-between lg:p-14">
            <h3 lang="es" className="hyphens-manual !text-[clamp(2.3rem,6.1vw,5.6rem)] font-body font-extrabold normal-case !leading-[0.92] tracking-[-0.05em]">{s.title}</h3>
            <div>
              <p className="mt-3 max-w-md font-body text-sm leading-snug sm:text-xl sm:leading-snug">{s.description}</p>
              <span className="mt-4 inline-flex items-center gap-2 border-b-2 border-current pb-1 font-body text-sm font-bold sm:mt-8 sm:text-base">
                Ver el servicio
                <ArrowUpRight className="size-4 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" strokeWidth={2.5} />
              </span>
            </div>
          </div>
          <div className="relative m-2 mt-0 overflow-hidden rounded-[1.2rem] sm:m-4 sm:mt-0 sm:rounded-[1.6rem] lg:mt-4">
            <ArteServicio tipo={s.arte} />
          </div>
        </Link>
      </motion.div>
    </li>
  );
}
