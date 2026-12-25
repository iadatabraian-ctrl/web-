import type { ReactNode } from "react";
import Image from "next/image";
import { CalendarCheck, FileSpreadsheet, LayoutGrid, Mail, ShoppingBag, Users, Workflow, ClipboardList, ChartNoAxesColumn, MessageCircle } from "lucide-react";

/* Ilustraciones propias de cada servicio, dibujadas con HTML y CSS (nada de fotos de banco).
   Ocupan todo su contenedor, que debe tener alto definido y `@container`: los tamaños van en cqw para escalar solos.
   Movimiento: solo transform/opacity, con las clases arte-* de globals.css. Los datos son de muestra. */

export type Arte = "tienda" | "web" | "software" | "automatizacion" | "agentes";

const DESCRIPCION: Record<Arte, string> = {
  tienda: "Ilustración de una tienda online en un celular, con productos de ejemplo",
  web: "Ilustración de una página web en computadora y celular",
  software: "Ilustración de un panel de gestión con órdenes de ejemplo",
  automatizacion: "Ilustración de herramientas conectadas entre sí",
  agentes: "Ilustración de una conversación de ejemplo con un agente de WhatsApp",
};

export function ArteServicio({ tipo }: { tipo: Arte }) {
  const Dibujo = { tienda: Tienda, web: Web, software: Software, automatizacion: Automatizacion, agentes: Agentes }[tipo];
  return (
    <div role="img" aria-label={DESCRIPCION[tipo]} className="@container absolute inset-0 overflow-hidden font-body">
      <div aria-hidden="true" className="absolute inset-0">
        <Dibujo />
      </div>
    </div>
  );
}

const GROT = "[font-family:var(--font-grot),sans-serif] font-black italic tracking-[-0.05em]";

const PRENDAS = [
  ["remera", "Remera lisa", "$ 1.290"],
  ["vestido", "Vestido midi", "$ 2.890"],
  ["camisa", "Camisa negra", "$ 1.990"],
  ["conjunto", "Conjunto", "$ 3.190"],
];

/** Tienda de muestra, sin marca. Las fotos son de Pexels (licencia libre). */
function Tienda() {
  return (
    <div className="absolute inset-0 bg-[linear-gradient(150deg,#ff8a3a,#ff5c1a_60%,#e14a10)]">
      <span className={`absolute inset-x-0 top-[4cqw] text-center text-[27cqw] leading-none text-white ${GROT}`}>TIENDA</span>
      <div className="arte-flota absolute left-1/2 top-[23cqw] w-[62cqw] -translate-x-1/2 rotate-[-5deg] rounded-[7cqw] border-[1.5cqw] border-[#0a0a0a] bg-white p-[3.5cqw] pt-[4cqw] text-[#0a0a0a] shadow-[0_6cqw_12cqw_-4cqw_rgba(90,26,0,0.8)]">
        <div className="flex items-center justify-between px-[0.5cqw]">
          <span className={`text-[5cqw] [word-spacing:0.15em] ${GROT}`}>TU MARCA</span>
          <span className="relative">
            <ShoppingBag className="size-[5cqw]" strokeWidth={2} />
            <i className="absolute -right-[1.2cqw] -top-[1.2cqw] flex size-[3.4cqw] items-center justify-center rounded-full bg-brand-accent text-[2.2cqw] font-bold not-italic">1</i>
          </span>
        </div>
        <div className="mt-[3cqw] grid grid-cols-2 gap-[2.4cqw]">
          {PRENDAS.map(([n, t, p]) => (
            <div key={n}>
              <Image src={`/img/tienda/${n}.webp`} alt="" width={630} height={710} sizes="(min-width: 1024px) 9rem, 24vw" className="h-auto w-full rounded-[2cqw]" />
              <p className="mt-[1cqw] truncate text-[2.7cqw]">{t}</p>
              <p className="text-[3cqw] font-bold">{p}</p>
            </div>
          ))}
        </div>
        <p className="mt-[3cqw] rounded-full bg-brand-accent py-[2.4cqw] text-center text-[3.2cqw] font-bold">Finalizar compra</p>
      </div>
    </div>
  );
}

function Web() {
  return (
    <div className="absolute inset-0 bg-white">
      <div className="absolute left-[7cqw] top-1/2 w-[98cqw] -translate-y-[54%] rotate-[-3deg] overflow-hidden rounded-[2.6cqw] bg-brand-accent text-white shadow-[0_6cqw_14cqw_-4cqw_rgba(26,23,18,0.45)]">
        <div className="flex h-[6cqw] items-center gap-[1.2cqw] bg-[#0a0a0a] px-[2.4cqw]">
          <i className="size-[1.5cqw] rounded-full bg-white/30" />
          <i className="size-[1.5cqw] rounded-full bg-white/30" />
          <span className="ml-[2cqw] rounded-full bg-white/15 px-[3cqw] py-[0.5cqw] text-[2.2cqw] text-white/80">tunegocio.com.uy</span>
        </div>
        <div className="relative h-[60cqw] overflow-hidden">
          <span className={`absolute left-[4cqw] top-[5cqw] text-[25cqw] leading-[0.82] text-white ${GROT}`}>TU<br />MARCA</span>
          <Image src="/img/hero/hero-recorte.webp" alt="" width={865} height={1128} sizes="(min-width: 1024px) 24rem, 55vw" className="arte-flota absolute -bottom-[8cqw] left-[38cqw] h-auto w-[48cqw]" />
        </div>
      </div>
      <div className="arte-flota-2 absolute bottom-[5cqw] left-[7cqw] h-[50cqw] w-[25cqw] rotate-[5deg] overflow-hidden rounded-[4cqw] border-[1cqw] border-[#0a0a0a] bg-white text-[#0a0a0a] shadow-[0_5cqw_10cqw_-3cqw_rgba(26,23,18,0.6)]">
        <span className={`absolute left-[2cqw] top-[3.5cqw] text-[7.4cqw] leading-[0.85] text-brand-accent ${GROT}`}>TU<br />MARCA</span>
        <Image src="/img/hero/hero-recorte.webp" alt="" width={865} height={1128} sizes="10rem" className="absolute left-[1cqw] top-[12cqw] h-auto w-[25cqw]" />
        <span className="absolute inset-x-[2cqw] bottom-[2cqw] rounded-full bg-brand-accent py-[1.6cqw] text-center text-[2.5cqw] font-bold text-[#0a0a0a]">Escribinos</span>
      </div>
    </div>
  );
}

const ORDENES = [
  ["Orden 104", "Taller", "Lista", "bg-[#0a0a0a] text-white"],
  ["Orden 105", "Entrega", "En curso", "bg-brand-accent text-[#0a0a0a]"],
  ["Orden 106", "Taller", "En curso", "bg-brand-accent text-[#0a0a0a]"],
  ["Orden 107", "Visita", "Pendiente", "bg-[#f1ece2] text-[#0a0a0a]"],
];

function Software() {
  return (
    <div className="absolute inset-0 bg-[linear-gradient(150deg,#ff8a3a,#ff5c1a_60%,#e14a10)]">
      <div className="arte-flota absolute left-[8cqw] top-1/2 flex w-[100cqw] -translate-y-1/2 rotate-[-3deg] overflow-hidden rounded-[3cqw] bg-white text-[#0a0a0a] shadow-[0_6cqw_14cqw_-4cqw_rgba(90,26,0,0.8)]">
        <div className="flex w-[11cqw] shrink-0 flex-col items-center gap-[4.4cqw] bg-[#0a0a0a] py-[5cqw] text-white/55">
          {[LayoutGrid, ClipboardList, Users, ChartNoAxesColumn].map((I, i) => (
            <I key={i} className={`size-[4.4cqw] ${i === 1 ? "text-brand-accent" : ""}`} strokeWidth={1.75} />
          ))}
        </div>
        <div className="flex-1 p-[4.5cqw] pr-[14cqw]">
          <p className="text-[5.4cqw] font-extrabold tracking-[-0.03em]">Órdenes de hoy</p>
          <div className="mt-[3.5cqw] flex h-[17cqw] items-end gap-[1.6cqw] border-b border-[#0a0a0a]/20">
            {[45, 70, 52, 88, 64, 100, 78].map((h, i) => (
              <i key={i} className={`arte-barra flex-1 rounded-t-[0.8cqw] ${i === 5 ? "bg-brand-accent" : "bg-[#0a0a0a]"}`} style={{ height: `${h}%`, animationDelay: `${i * 0.12}s` }} />
            ))}
          </div>
          <ul className="mt-[2cqw]">
            {ORDENES.map(([a, b, c, k]) => (
              <li key={a} className="flex items-center justify-between border-b border-[#0a0a0a]/10 py-[2.1cqw] text-[3.2cqw]">
                <b>{a}</b>
                <span className="text-brand-ink-on-cream-soft">{b}</span>
                <span className={`w-[17cqw] rounded-full py-[0.7cqw] text-center text-[2.6cqw] font-bold ${k}`}>{c}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

const NODOS: { I: typeof Mail; t: string; x: number; y: number }[] = [
  { I: ShoppingBag, t: "Venta", x: 20, y: 20 },
  { I: ClipboardList, t: "Formulario", x: 80, y: 20 },
  { I: FileSpreadsheet, t: "Planilla", x: 20, y: 80 },
  { I: Mail, t: "Correo", x: 80, y: 80 },
];

function Automatizacion() {
  return (
    <div className="absolute inset-0 bg-white text-[#0a0a0a]">
      <div className="absolute left-1/2 top-1/2 aspect-square w-[min(92cqw,100%)] -translate-x-1/2 -translate-y-1/2">
        <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full overflow-visible" fill="none">
          {NODOS.map((n, i) => {
            const d = i < 2 ? `M${n.x} ${n.y} C${n.x} 50 ${n.x} 50 50 50` : `M50 50 C${n.x} 50 ${n.x} 50 ${n.x} ${n.y}`;
            return (
              <g key={n.t}>
                <path d={d} stroke="#0a0a0a" strokeWidth="0.7" strokeOpacity="0.35" />
                <path d={d} pathLength={100} stroke="#ff5c1a" strokeWidth="2" strokeLinecap="round" className="arte-pulso" style={{ animationDelay: `${i < 2 ? i * 1.4 : 0.75 + (i - 2) * 1.4}s` }} />
              </g>
            );
          })}
        </svg>
        {NODOS.map(({ I, t, x, y }) => (
          <div key={t} className="absolute flex size-[23cqw] -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center gap-[1.6cqw] rounded-[4cqw] border border-[#0a0a0a]/10 bg-white text-[2.9cqw] font-bold shadow-[0_3cqw_6cqw_-3cqw_rgba(26,23,18,0.45)]" style={{ left: `${x}%`, top: `${y}%` }}>
            <I className="size-[7cqw]" strokeWidth={1.5} />
            {t}
          </div>
        ))}
        <div className="absolute left-1/2 top-1/2 flex size-[25cqw] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-brand-accent shadow-[0_3cqw_7cqw_-2cqw_rgba(184,64,15,0.8)]">
          <Workflow className="size-[11cqw]" strokeWidth={1.5} />
        </div>
      </div>
    </div>
  );
}

function Globo({ mio = false, i, children }: { mio?: boolean; i: number; children: ReactNode }) {
  return (
    <p className={`arte-globo w-fit max-w-[62cqw] rounded-[3.4cqw] px-[3.6cqw] py-[2.6cqw] text-[3.7cqw] leading-snug ${mio ? "ml-auto rounded-tr-[0.6cqw] bg-[#0a0a0a] font-semibold text-white" : "rounded-tl-[0.6cqw] bg-white text-[#0a0a0a]"}`} style={{ animationDelay: `${i * 0.9}s` }}>
      {children}
    </p>
  );
}

function Agentes() {
  return (
    <div className="absolute inset-0 bg-[linear-gradient(150deg,#ff8a3a,#ff5c1a_60%,#e14a10)]">
      <div className="absolute inset-x-[9cqw] top-1/2 flex -translate-y-1/2 flex-col gap-[2.8cqw]">
        <div className="mb-[1.5cqw] flex items-center gap-[2.5cqw] text-white">
          <span className="flex size-[10cqw] items-center justify-center rounded-full bg-white text-brand-accent"><MessageCircle className="size-[5cqw]" strokeWidth={2} /></span>
          <span className="text-[3.8cqw] font-bold leading-tight">Agente del negocio<span className="block text-[2.9cqw] font-normal text-white">responde con tu información</span></span>
        </div>
        <Globo i={0}>Hola, ¿tienen turno para mañana?</Globo>
        <Globo mio i={1}>Sí. Hay lugar a las 10:30 y a las 16:00. ¿Cuál te sirve?</Globo>
        <Globo i={2}>A las 16</Globo>
        <Globo mio i={3}><span className="flex items-center gap-[2cqw]"><CalendarCheck className="size-[5cqw] shrink-0" strokeWidth={2} />Listo, quedó agendado.</span></Globo>
      </div>
    </div>
  );
}
