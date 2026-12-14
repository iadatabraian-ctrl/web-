"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Minus, Plus, Truck, X } from "lucide-react";
import { pesos, type Producto, type Talle } from "@/lib/demo-tienda";

/* Ficha de producto a pantalla completa. Foto con zoom (doble toque o rueda para acercar, pellizco en el celular,
   arrastrar para moverse, deslizar de costado para pasar al siguiente) y, al lado o abajo, el detalle:
   precio, composición, talles, medios de pago y envíos. */

type Props = {
  productos: Producto[];
  indice: number;
  talle: Talle | null;
  agregado: boolean;
  pagos: string[];
  envio: string;
  umbral: number;
  descuento: number;
  onIndice: (i: number) => void;
  onTalle: (id: string, t: Talle) => void;
  onAgregar: (p: Producto) => void;
  onCerrar: () => void;
};

const MAX = 4;
const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));

export function Visor({ productos, indice, talle, agregado, pagos, envio, umbral, descuento, onIndice, onTalle, onAgregar, onCerrar }: Props) {
  const dlg = useRef<HTMLDialogElement>(null);
  const caja = useRef<HTMLDivElement>(null);
  const [z, setZ] = useState({ s: 1, x: 0, y: 0 });
  const [moviendo, setMoviendo] = useState(false);
  const punteros = useRef(new Map<number, { x: number; y: number }>());
  const gesto = useRef({ dist: 0, s: 1, dx: 0, dy: 0, ultimoToque: 0 });
  const p = productos[indice];

  useEffect(() => {
    const d = dlg.current;
    if (d && !d.open) d.showModal(); // sin cerrar al desmontar: el cierre dispararía onClose en el doble montaje de desarrollo
  }, []);

  const limitar = (s: number, x: number, y: number) => {
    const r = caja.current?.getBoundingClientRect();
    const mx = r ? ((s - 1) * r.width) / 2 : 0;
    const my = r ? ((s - 1) * r.height) / 2 : 0;
    return { s, x: s === 1 ? 0 : clamp(x, -mx, mx), y: s === 1 ? 0 : clamp(y, -my, my) };
  };
  const zoom = (s: number) => setZ((a) => limitar(clamp(s, 1, MAX), a.x, a.y));
  const ir = (i: number) => {
    if (i < 0 || i >= productos.length) return;
    setZ({ s: 1, x: 0, y: 0 });
    onIndice(i);
  };

  const abajo = (e: React.PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    punteros.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const g = gesto.current;
    g.dx = 0;
    g.dy = 0;
    if (punteros.current.size === 2) {
      const [a, b] = [...punteros.current.values()];
      g.dist = Math.hypot(a.x - b.x, a.y - b.y);
      g.s = z.s;
    }
    setMoviendo(true);
  };
  const mover = (e: React.PointerEvent) => {
    const ant = punteros.current.get(e.pointerId);
    if (!ant) return;
    const g = gesto.current;
    punteros.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (punteros.current.size === 2) {
      const [a, b] = [...punteros.current.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (g.dist > 0) setZ((c) => limitar(clamp(g.s * (d / g.dist), 1, MAX), c.x, c.y));
      return;
    }
    const dx = e.clientX - ant.x;
    const dy = e.clientY - ant.y;
    g.dx += dx;
    g.dy += dy;
    if (z.s > 1) setZ((c) => limitar(c.s, c.x + dx, c.y + dy));
  };
  const arriba = (e: React.PointerEvent) => {
    if (!punteros.current.has(e.pointerId)) return;
    const g = gesto.current;
    const eraUno = punteros.current.size === 1;
    punteros.current.delete(e.pointerId);
    if (punteros.current.size === 0) setMoviendo(false);
    if (!eraUno) return;
    const quieto = Math.abs(g.dx) < 8 && Math.abs(g.dy) < 8;
    if (quieto) {
      const ahora = e.timeStamp;
      if (ahora - g.ultimoToque < 320) {
        g.ultimoToque = 0;
        setZ((c) => (c.s > 1 ? { s: 1, x: 0, y: 0 } : limitar(2.5, 0, 0)));
      } else g.ultimoToque = ahora;
    } else if (z.s === 1 && Math.abs(g.dx) > 60 && Math.abs(g.dx) > Math.abs(g.dy) * 1.4) {
      ir(indice + (g.dx < 0 ? 1 : -1));
    }
  };

  const teclas = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowLeft") ir(indice - 1);
    else if (e.key === "ArrowRight") ir(indice + 1);
    else if (e.key === "+" || e.key === "=") zoom(z.s + 0.5);
    else if (e.key === "-") zoom(z.s - 0.5);
  };

  const btn = "grid size-11 cursor-pointer place-items-center rounded-full bg-white/15 text-white backdrop-blur transition-[background-color,transform] hover:bg-white/25 active:scale-95 disabled:pointer-events-none disabled:opacity-30";
  const stock = talle ? p.stock[talle] : null;
  const titulo = "text-[11px] font-bold uppercase tracking-[0.14em] text-[#5c5c58]";

  return (
    <dialog
      ref={dlg}
      onClose={onCerrar}
      onKeyDown={teclas}
      aria-label={p.nombre}
      className="demo-dialog demo-visor m-0 h-dvh max-h-none w-screen max-w-none bg-white p-0 text-[#0b0b0c]"
    >
      <div className="flex h-full flex-col md:flex-row">
        {/* Foto */}
        <div className="relative min-h-0 flex-1 bg-[#0b0b0c] text-white">
          <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between gap-3 px-4 pt-3">
            <p className="rounded-full bg-black/40 px-3 py-1 text-sm text-white/80 backdrop-blur" aria-live="polite">{indice + 1} / {productos.length}</p>
            <div className="flex items-center gap-2">
              <button type="button" className={btn} onClick={() => zoom(z.s - 0.75)} disabled={z.s <= 1} aria-label="Alejar"><Minus className="size-5" strokeWidth={2.2} /></button>
              <button type="button" className={btn} onClick={() => zoom(z.s + 0.75)} disabled={z.s >= MAX} aria-label="Acercar"><Plus className="size-5" strokeWidth={2.2} /></button>
              <button type="button" className={btn} onClick={() => dlg.current?.close()} aria-label="Cerrar"><X className="size-5" strokeWidth={2.2} /></button>
            </div>
          </div>
          <div
            ref={caja}
            onPointerDown={abajo}
            onPointerMove={mover}
            onPointerUp={arriba}
            onPointerCancel={arriba}
            onWheel={(e) => zoom(z.s + (e.deltaY < 0 ? 0.4 : -0.4))}
            className="absolute inset-0 touch-none select-none overflow-hidden"
            style={{ cursor: z.s > 1 ? (moviendo ? "grabbing" : "grab") : "zoom-in" }}
          >
            {/* Fondo: la misma foto difuminada, para que no queden bordes negros a los costados. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img key={`fondo-${p.id}`} src={p.foto} alt="" aria-hidden draggable={false} className="pointer-events-none absolute inset-0 size-full scale-125 object-cover blur-2xl" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              key={p.id}
              src={p.foto}
              alt={p.nombre}
              draggable={false}
              className={`absolute inset-0 size-full object-contain ${moviendo ? "" : "motion-safe:transition-transform motion-safe:duration-200"}`}
              style={{ transform: `translate(${z.x}px, ${z.y}px) scale(${z.s})` }}
            />
            {z.s === 1 && <p className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-black/45 px-3 py-1 text-xs text-white/90 backdrop-blur">Doble toque para acercar · deslizá para ver el siguiente</p>}
          </div>
          {[-1, 1].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => ir(indice + d)}
              disabled={indice + d < 0 || indice + d >= productos.length}
              aria-label={d < 0 ? "Producto anterior" : "Producto siguiente"}
              className={`${btn} absolute top-1/2 z-10 hidden -translate-y-1/2 md:grid ${d < 0 ? "left-4" : "right-4"}`}
            >
              {d < 0 ? <ChevronLeft className="size-6" /> : <ChevronRight className="size-6" />}
            </button>
          ))}
        </div>

        {/* Detalle */}
        <aside className="flex max-h-[52svh] flex-col overflow-y-auto border-t border-black/10 bg-white md:max-h-none md:w-[400px] md:border-l md:border-t-0 lg:w-[440px]">
          <div className="flex-1 space-y-5 px-5 pb-4 pt-5">
            <div>
              <h2 className="text-xl font-extrabold leading-tight">{p.nombre}</h2>
              <p className="mt-2 text-3xl font-extrabold tabular-nums">{pesos(p.precio)}</p>
              <p className="mt-1 text-xs text-[#5c5c58]">Desde {umbral} prendas, {pesos(p.precio * (1 - descuento))} cada una.</p>
              <p className="mt-3 text-sm leading-snug text-[#3a3a37]">{p.descripcion}</p>
            </div>

            <div>
              <p className={titulo}>Composición</p>
              <p className="mt-1 text-sm">{p.composicion}</p>
            </div>

            <div>
              <div className="flex items-baseline justify-between">
                <p className={titulo}>Talle</p>
                <p className="text-xs text-[#5c5c58]" aria-live="polite">{stock === null ? "Elegí uno" : stock <= 3 ? `Quedan ${stock}` : "En stock"}</p>
              </div>
              <div className="mt-2 flex gap-2" role="radiogroup" aria-label="Talle">
                {Object.keys(p.stock).map((t) => (
                  <button
                    key={t}
                    type="button"
                    role="radio"
                    aria-checked={talle === t}
                    disabled={p.stock[t] === 0}
                    onClick={() => onTalle(p.id, t)}
                    className={`h-11 flex-1 cursor-pointer rounded-lg border text-sm font-bold transition-colors disabled:cursor-not-allowed disabled:text-black/25 disabled:line-through ${talle === t ? "border-[#0b0b0c] bg-[#0b0b0c] text-white" : "border-black/20 hover:border-black/60"}`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className={titulo}>Medios de pago</p>
              <ul className="mt-2 flex flex-wrap gap-2">
                {pagos.map((m) => (
                  <li key={m} className="rounded-full border border-black/15 px-3 py-1 text-xs font-semibold">{m}</li>
                ))}
              </ul>
            </div>

            <div>
              <p className={titulo}>Envíos</p>
              <p className="mt-1 flex gap-2 text-sm"><Truck className="mt-0.5 size-4 shrink-0" strokeWidth={2} />{envio}</p>
            </div>
          </div>

          <div className="sticky bottom-0 border-t border-black/10 bg-white px-5 py-3">
            <button
              type="button"
              disabled={!talle}
              onClick={() => onAgregar(p)}
              className={`inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full text-sm font-bold transition-[transform,background-color] active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-black/20 disabled:text-white ${agregado ? "border border-[var(--acento)] bg-[var(--acento)]/15 text-[#0b0b0c]" : "bg-[#0b0b0c] text-white hover:bg-black/80"}`}
            >
              {agregado ? "Agregado ✓" : talle ? "Agregar al pedido" : "Elegí un talle"}
            </button>
          </div>
        </aside>
      </div>
    </dialog>
  );
}
