"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { ArrowRight, Bell, Check, ChevronLeft, ChevronRight, ClipboardList, MessageCircle, Store, Tag } from "lucide-react";
import { Nav } from "@/components/Nav";
import css from "./TiendaApp.module.css";

/* Tiendas online: el visitante arma una muestra con el nombre de su negocio, compra en ella y ve entrar el pedido.
   Cuatro pantallas con menú abajo. Las cuatro están siempre en el HTML (para los buscadores); se muestra una.
   El nombre que se escribe no se guarda ni se mide: solo viaja en el mensaje de WhatsApp si la persona lo envía. */

// Cupos al precio de lanzamiento que siguen libres. Bajarlo cuando se cierre un cliente.
const CUPOS = 8;
const TICKETS = [1500, 2000, 2500];

const TABS = [
  { id: "dia", nombre: "Tu día", icono: MessageCircle },
  { id: "tienda", nombre: "Tu tienda", icono: Store },
  { id: "panel", nombre: "Tu panel", icono: ClipboardList },
  { id: "precio", nombre: "Precio", icono: Tag },
] as const;
type Tab = (typeof TABS)[number]["id"];

// Fotos sin marcas a la vista (las mismas de la tienda de muestra Casa Lima).
type Prenda = { id: string; nombre: string; precio: number; talles: string[] };
const RUBROS: Record<string, Prenda[]> = {
  Ropa: [
    { id: "campera", nombre: "Campera bomber", precio: 2890, talles: ["S", "M", "L", "XL"] },
    { id: "poncho", nombre: "Poncho tejido", precio: 2190, talles: ["S", "M", "L"] },
    { id: "short", nombre: "Short de jean", precio: 1390, talles: ["S", "M", "L", "XL"] },
    { id: "camisa", nombre: "Camisa de lunares", precio: 1690, talles: ["S", "M", "L"] },
  ],
  Carteras: [
    { id: "cartera", nombre: "Cartera de mimbre", precio: 2490, talles: [] },
    { id: "rosa", nombre: "Cartera con cadena", precio: 1890, talles: [] },
  ],
  Calzado: [{ id: "botas", nombre: "Botas de cuero", precio: 4690, talles: ["39", "40", "41", "42"] }],
};
const COLORES = [
  { nombre: "Naranja", fondo: "#ff5c1a", tinta: "#170a03" },
  { nombre: "Negro", fondo: "#17120f", tinta: "#ffffff" },
  { nombre: "Bordó", fondo: "#6b1229", tinta: "#ffffff" },
  { nombre: "Verde", fondo: "#1f4a3a", tinta: "#ffffff" },
  { nombre: "Rosa", fondo: "#f4c6cf", tinta: "#4a1020" },
  { nombre: "Arena", fondo: "#ecdcc8", tinta: "#33231a" },
];

const pesos = (n: number) => `$ ${n.toLocaleString("es-UY")}`;
const img = (id: string, grande = false) => `/demo-app/probador/img/${id}${grande ? "-g" : ""}.webp`;
/** Reparte el nombre en uno o dos renglones parejos. */
function renglones(nombre: string) {
  const w = nombre.split(/\s+/);
  let mejor = [nombre];
  for (let i = 1; i < w.length; i++) {
    const r = [w.slice(0, i).join(" "), w.slice(i).join(" ")];
    if (Math.max(...r.map((x) => x.length)) < Math.max(...mejor.map((x) => x.length))) mejor = r;
  }
  return mejor;
}
const medir = (paso: string) => (window as unknown as { gtag?: (...a: unknown[]) => void }).gtag?.("event", "tienda_paso", { paso });

const CHAT = 30;
const CAJA = 14;

/** Escena 3D ya renderizada, cuadro por cuadro: avanza o retrocede hasta el cuadro pedido. */
function Secuencia({ base, total, cuadro, ancho, alto, alt, className, prioridad }: { base: string; total: number; cuadro: number; ancho: number; alto: number; alt: string; className?: string; prioridad?: boolean }) {
  const lienzo = useRef<HTMLCanvasElement>(null);
  const fotos = useRef<HTMLImageElement[]>([]);
  const actual = useRef(0);
  const ruta = (i: number) => `${base}/${String(i).padStart(2, "0")}.webp`;

  useEffect(() => {
    // La primera escena se baja al entrar; las demás, cuando el navegador queda libre.
    const cargar = () => {
      if (fotos.current.length) return;
      fotos.current = Array.from({ length: total }, (_, i) => Object.assign(new Image(), { src: `${base}/${String(i).padStart(2, "0")}.webp` }));
    };
    const id = setTimeout(cargar, prioridad ? 0 : 1800);
    return () => clearTimeout(id);
  }, [base, total, prioridad]);

  useEffect(() => {
    const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let id = 0;
    let antes = 0;
    const paso = (t: number) => {
      id = requestAnimationFrame(paso);
      if (t - antes < 34) return;
      const dif = cuadro - actual.current;
      const sig = quieto ? cuadro : actual.current + Math.sign(dif) * Math.min(Math.abs(dif), Math.abs(dif) > 12 ? 2 : 1);
      const foto = fotos.current[sig];
      if (!foto?.complete || !foto.naturalWidth) return;
      antes = t;
      const c = lienzo.current?.getContext("2d");
      if (!c) return;
      c.canvas.style.backgroundImage = "none";
      c.clearRect(0, 0, ancho, alto);
      c.drawImage(foto, 0, 0, ancho, alto);
      actual.current = sig;
      if (sig === cuadro) cancelAnimationFrame(id);
    };
    id = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(id);
  }, [cuadro, ancho, alto]);

  return <canvas ref={lienzo} width={ancho} height={alto} role={alt ? "img" : undefined} aria-label={alt || undefined} aria-hidden={alt ? undefined : true} className={className} style={{ backgroundImage: `url(${ruta(0)})` }} />;
}

const BOTON = "flex min-h-14 w-full items-center justify-center gap-2 rounded-full px-6 font-body text-[15px] font-bold transition-transform duration-150 active:scale-[0.97]";

export function TiendaApp({ titulo, whatsapp, texto }: { titulo: string; whatsapp: string; texto: string }) {
  const [tab, setTab] = useState<Tab>("dia");
  const [lado, setLado] = useState(1);
  const [perdidas, setPerdidas] = useState(2);
  const [ticket, setTicket] = useState(1500);
  const [junta, setJunta] = useState(false);
  const [nombre, setNombre] = useState("");
  const [escribe, setEscribe] = useState(false);
  const [color, setColor] = useState(COLORES[0]);
  const [rubro, setRubro] = useState("Ropa");
  const [n, setN] = useState(0);
  const [talle, setTalle] = useState("M");
  const [comprando, setComprando] = useState(false);
  const [vendidos, setVendidos] = useState(0);
  const [enviado, setEnviado] = useState(false);
  const campo = useRef<HTMLInputElement>(null);

  const lista = RUBROS[rubro];
  const p = lista[n];
  const elegido = p.talles.includes(talle) ? talle : (p.talles[1] ?? "");
  // El último talle se muestra agotado para que se vea cómo lo resuelve la tienda.
  const agotado = p.talles[p.talles.length - 1];
  const tienda = nombre.trim() || "Tu tienda";
  const lineas = tienda.length > 13 ? renglones(tienda) : [tienda];
  const cuerpo = Math.min(lineas.length > 1 ? 15 : 27, 172 / Math.max(...lineas.map((x) => x.length)));
  const naranja = tab === "dia" || tab === "precio";
  const indice = TABS.findIndex((t) => t.id === tab);

  const ir = (t: Tab) => {
    if (t === tab) return;
    setLado(TABS.findIndex((x) => x.id === t) > indice ? 1 : -1);
    setTab(t);
    setJunta(false);
    scrollTo({ top: 0, behavior: "instant" });
    medir(t);
  };
  const ordenar = () => {
    setJunta(true);
    setTimeout(() => ir("tienda"), 620);
  };
  const pasar = (d: number) => setN((n + d + lista.length) % lista.length);
  const comprar = () => {
    if (comprando) return;
    campo.current?.blur();
    navigator.vibrate?.(12);
    setComprando(true);
    medir("compra");
    setTimeout(() => {
      setVendidos((v) => v + 1);
      setEnviado(false);
      setComprando(false);
      ir("panel");
    }, 950);
  };
  const mensaje = nombre.trim() ? `Hola, soy de ${nombre.trim()}. Probé la muestra en tu web y quiero una tienda así.` : texto;
  const wa = `${whatsapp}?text=${encodeURIComponent(mensaje)}`;
  const props = (t: Tab) => ({ id: `t-${t}`, hidden: tab !== t, className: css.pantalla, style: { "--lado": lado } as CSSProperties });

  return (
    <MotionConfig reducedMotion="user">
      <Nav naranja={naranja} claro={!naranja} />
      <div className={`${css.app} ${naranja ? css.naranja : css.blanco} font-body`}>
        <h1 className={`${tab === "dia" ? "mx-auto mb-2 w-full max-w-[27rem] !font-body text-[10.5px] font-bold uppercase tracking-normal text-[#170a03]" : "sr-only"}`}>{titulo}</h1>

        {/* 1. Su día a día */}
        <section {...props("dia")}>
          <p className={css.titulo}>Tardás y compran en otro lado</p>
          <Secuencia base="/img/tienda3d/chat" total={CHAT} cuadro={tab !== "dia" || junta ? 0 : Math.round(((perdidas + 5) / 17) * (CHAT - 1))} ancho={640} alto={540} alt="Un celular tapado de mensajes que preguntan precio, talle y envíos" className={css.chat} prioridad />
          <p className="relative mb-1 flex items-end gap-2.5 text-[#170a03]" aria-live="polite">
            <b className="block font-impact text-[2.6rem] font-black not-italic leading-none text-white tabular-nums [font-stretch:80%]">{pesos(perdidas * ticket * 30)}</b>
            <span className="text-[13px] font-semibold leading-tight">por mes en ventas<br />que no se cerraron</span>
          </p>
          <label className="flex items-baseline justify-between gap-3 text-[15px] font-semibold text-[#170a03]" htmlFor="perdidas">
            Preguntan y no compran, por día <b className="text-2xl tabular-nums">{perdidas}</b>
          </label>
          <input id="perdidas" type="range" min={1} max={12} value={perdidas} onChange={(e) => setPerdidas(Number(e.target.value))} className={css.rango} style={{ "--v": `${((perdidas - 1) / 11) * 100}%` } as CSSProperties} />
          <div role="group" aria-label="Tu venta promedio" className="flex items-center gap-1.5 text-[#170a03]">
            <span className="mr-auto text-sm font-semibold leading-tight">Tu venta</span>
            {TICKETS.map((x) => (
              <button key={x} type="button" aria-pressed={x === ticket} onClick={() => setTicket(x)} className={`h-11 whitespace-nowrap rounded-full px-2.5 text-[13px] font-bold tabular-nums transition-colors ${x === ticket ? "bg-white" : "border-2 border-[#170a03]/30"}`}>{pesos(x)}</button>
            ))}
          </div>
          <button type="button" onClick={ordenar} className={`${BOTON} mt-3 bg-[#170a03] text-white`}>Mirá cómo cerrarlas <ArrowRight className="h-4 w-4" /></button>
        </section>

        {/* 2. Su tienda */}
        <section {...props("tienda")}>
          <h2 className="sr-only">Probá tu tienda</h2>
          <label htmlFor="nombre-tienda" className="sr-only">¿Cómo se llama tu tienda?</label>
          <input ref={campo} id="nombre-tienda" value={nombre} maxLength={22} autoComplete="off" enterKeyHint="done" placeholder="Escribí el nombre de tu tienda" onChange={(e) => setNombre(e.target.value)} onFocus={() => setEscribe(true)} onBlur={() => setEscribe(false)} onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} className="h-13 w-full rounded-2xl border-2 border-[#170a03]/20 bg-white px-4 text-[17px] font-semibold outline-none transition-colors placeholder:text-neutral-500 focus:border-[#ff5c1a]" />
          <div className="mt-2 flex items-center justify-between">
            <div role="group" aria-label="Color de tu tienda" className="flex">
              {COLORES.map((c) => (
                <button key={c.nombre} type="button" aria-label={c.nombre} aria-pressed={c === color} onClick={() => setColor(c)} className="grid h-11 w-8 place-items-center first:-ml-0.5">
                  <span className={`h-7 w-7 rounded-full border border-black/10 transition-shadow ${c === color ? "shadow-[0_0_0_2px_#fff,0_0_0_4px_#170a03]" : ""}`} style={{ background: c.fondo }} />
                </button>
              ))}
            </div>
            <label className="sr-only" htmlFor="rubro">Qué vendés</label>
            <select id="rubro" value={rubro} onChange={(e) => { setRubro(e.target.value); setN(0); }} className="h-11 rounded-full border-2 border-[#170a03]/20 bg-white px-3 text-base font-bold">
              {Object.keys(RUBROS).map((r) => <option key={r}>{r}</option>)}
            </select>
          </div>
          <div className="mt-2 overflow-hidden rounded-[1.75rem] shadow-[0_24px_50px_-22px_rgba(60,18,0,0.55)] transition-colors duration-500" style={{ background: color.fondo, color: color.tinta }}>
            <div className={css.escena}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/img/tienda3d/vidriera.webp" alt="" className={css.vidriera} draggable={false} />
              <p aria-hidden="true" className={css.gigante} style={{ opacity: 0.92 }}>
                {lineas.map((x, i) => <span key={i} style={{ fontSize: `${cuerpo}cqw` }}>{x}</span>)}
              </p>
              <AnimatePresence initial={false} mode="popLayout">
                <motion.div
                  key={p.id}
                  className={css.prenda}
                  drag={lista.length > 1 && !comprando ? "x" : false}
                  dragConstraints={{ left: 0, right: 0 }}
                  dragElastic={0.6}
                  onDragEnd={(_, i) => Math.abs(i.offset.x) > 50 && pasar(i.offset.x < 0 ? 1 : -1)}
                  initial={{ opacity: 0, x: 140, rotate: 10 }}
                  animate={comprando ? { scale: [1, 1.08, 0.1], y: [0, -10, 190], opacity: [1, 1, 0], x: 0, rotate: [0, -4, 14] } : { opacity: 1, x: 0, y: 0, rotate: 0, scale: 1 }}
                  exit={{ opacity: 0, x: -140, rotate: -10 }}
                  transition={comprando ? { duration: 0.75, times: [0, 0.3, 1], ease: "easeIn" } : { type: "spring", stiffness: 260, damping: 26 }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img(p.id, true)} alt={p.nombre} draggable={false} />
                </motion.div>
              </AnimatePresence>
              {lista.length > 1 && [-1, 1].map((d) => (
                <button key={d} type="button" onClick={() => pasar(d)} aria-label={d < 0 ? "Producto anterior" : "Producto siguiente"} className={`absolute top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-[#170a03] active:scale-90 ${d < 0 ? "left-2" : "right-2"}`}>
                  {d < 0 ? <ChevronLeft className="h-5 w-5" /> : <ChevronRight className="h-5 w-5" />}
                </button>
              ))}
            </div>
            <div className="rounded-t-[1.5rem] bg-white p-4 text-[#170a03]">
              <p className="flex items-baseline justify-between gap-3"><b>{p.nombre}</b><b className="text-xl tabular-nums">{pesos(p.precio)}</b></p>
              {p.talles.length > 0 && (
                <div role="group" aria-label="Talle" className="mt-2 flex gap-2">
                  {p.talles.map((t) => (
                    <button key={t} type="button" disabled={t === agotado} aria-pressed={t === elegido} onClick={() => setTalle(t)} className={`h-11 min-w-11 flex-1 rounded-xl border-2 text-sm font-bold transition-colors disabled:border-dashed disabled:text-neutral-400 disabled:line-through ${t === elegido ? "border-[#170a03] bg-[#170a03] text-white" : "border-[#170a03]/20"}`}>{t}</button>
                  ))}
                </div>
              )}
              <button type="button" onClick={comprar} className={`${BOTON} mt-3 bg-[#ff5c1a] text-[#170a03]`}>
                {comprando ? <><Check className="h-5 w-5" strokeWidth={3} /> Pago aprobado</> : "Comprar como tu cliente"}
              </button>
            </div>
          </div>
        </section>

        {/* 3. Su panel */}
        <section {...props("panel")}>
          <h2 className="sr-only">Así te entra la venta</h2>
          <div key={`caja-${vendidos}`} className={css.cajon}>
            <Secuencia base="/img/tienda3d/caja" total={CAJA} cuadro={enviado ? CAJA - 1 : 0} ancho={600} alto={475} alt="" className={css.caja} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {!enviado && <img src={img(p.id)} alt="" className={css.cae} />}
          </div>
          <div key={vendidos} className="relative -mt-3">
            <div className={`${css.aviso} flex items-center gap-3 rounded-2xl bg-[#170a03] p-3 text-white shadow-[0_16px_34px_-14px_rgba(60,18,0,0.6)]`}>
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#ff5c1a] text-[#170a03]"><Bell className="h-5 w-5" /></span>
              <p className="min-w-0 text-sm leading-tight"><b className="block truncate text-[15px]">{tienda}</b>Venta paga: {pesos(p.precio)}</p>
              <span className="ml-auto self-start whitespace-nowrap text-xs text-white/70">dom. 23:47</span>
            </div>
            <div className={`${css.ficha} mt-3 rounded-[1.5rem] border-2 border-[#170a03]/12 bg-white p-3.5`}>
              <div className="flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={img(p.id)} alt="" className="h-16 w-16 rounded-xl bg-[#fff1ea] object-contain p-1" />
                <div className="min-w-0 flex-1 leading-snug">
                  <b className="block">{p.nombre}</b>
                  <span className="text-sm">{elegido ? `Talle ${elegido}` : "Talle único"} · 1 unidad</span>
                  <span className="block text-sm text-neutral-600">Cliente de ejemplo</span>
                </div>
              </div>
              <p className="mt-2.5 flex items-center justify-between rounded-xl bg-[#fff1ea] px-3 py-1.5 text-sm">
                <span>Stock{elegido ? `, talle ${elegido}` : ""}</span>
                <span><s className="text-neutral-500">5</s> <b className={`${css.cambia} ml-1 inline-block text-lg text-[#c2410c]`}>4</b></span>
              </p>
              <ol className="mt-3 flex text-center text-xs font-bold" aria-label="Estado del pedido">
                {["Pagado", "Preparado", "Enviado"].map((x, i) => {
                  const listo = i === 0 || enviado;
                  return (
                    <li key={x} className="relative flex-1">
                      {i > 0 && <i aria-hidden="true" className="absolute right-1/2 top-3 h-1 w-full overflow-hidden bg-neutral-200"><i className="block h-full origin-left bg-[#ff5c1a] transition-transform duration-300" style={{ transform: `scaleX(${listo ? 1 : 0})`, transitionDelay: `${(i - 1) * 0.3}s` }} /></i>}
                      <span className={`relative z-10 mx-auto mb-1 grid h-7 w-7 place-items-center rounded-full transition-colors ${listo ? "bg-[#ff5c1a] text-[#170a03]" : "bg-neutral-200 text-transparent"}`} style={{ transitionDelay: `${i * 0.3}s` }}><Check className="h-4 w-4" strokeWidth={3} /></span>
                      {x}
                    </li>
                  );
                })}
              </ol>
              {enviado ? (
                <>
                  <p className="mt-1.5 text-center text-sm font-semibold" role="status">Listo: tu cliente recibe el aviso.</p>
                  <button type="button" onClick={() => ir("precio")} className={`${BOTON} mt-2 bg-[#ff5c1a] text-[#170a03]`}>¿Cuánto cuesta? <ArrowRight className="h-4 w-4" /></button>
                </>
              ) : (
                <button type="button" onClick={() => { setEnviado(true); navigator.vibrate?.(10); }} className={`${BOTON} mt-3 bg-[#170a03] text-white`}>Marcar como enviado</button>
              )}
            </div>
          </div>
        </section>

        {/* 4. Precio */}
        <section {...props("precio")}>
          <h2 className="sr-only">{tienda} abre las 24 horas</h2>
          <div className={css.local}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/img/tienda3d/local.webp" width={1240} height={760} alt="" />
            <p aria-hidden="true" className={css.cartel} style={{ fontSize: `${Math.min(7.6, 92 / tienda.length)}cqw` }}>{tienda}</p>
          </div>
          <div className="relative -mt-2 rounded-[1.75rem] bg-white p-5 text-[#170a03] shadow-[0_24px_50px_-22px_rgba(90,26,0,0.6)]">
            <p className="text-sm font-bold">Precio de lanzamiento</p>
            <p className="font-impact text-[4.2rem] font-black not-italic leading-none [font-stretch:80%]">$12.000</p>
            <p className="text-sm">más $1.000 por año. Entrega en hasta 20 días.</p>
            <div className="mt-3 flex gap-1" aria-hidden="true">
              {Array.from({ length: 10 }, (_, i) => <i key={i} className={`h-2.5 flex-1 rounded-full ${i < 10 - CUPOS ? "bg-neutral-300" : "bg-[#ff5c1a]"}`} />)}
            </div>
            <p className="mt-1.5 text-sm font-bold text-[#c2410c]">Quedan {CUPOS} de 10 cupos a este precio</p>
            <a href={wa} target="_blank" rel="noopener" className={`${BOTON} mt-4 bg-[#ff5c1a] text-[#170a03]`}>{nombre.trim() ? "Quiero mi tienda" : "Consultar por WhatsApp"} <ArrowRight className="h-4 w-4" /></a>
            <ul className="mt-4 grid gap-2 text-[15px]">
              {["Catálogo con talles y stock", "Mercado Pago y transferencia", "Panel de pedidos en tu celular", "Te enseño a cargar tus productos"].map((x) => (
                <li key={x} className="flex gap-2.5"><Check className="mt-0.5 h-4 w-4 shrink-0 text-[#c2410c]" strokeWidth={3} />{x}</li>
              ))}
            </ul>
          </div>

          <div className="mt-6 text-[#170a03]">
            {[
              ["Me escriben de noche y contesto tarde", "La tienda muestra precio, talles y envío a cualquier hora, y toma el pago en el momento."],
              ["Vendí algo que ya no tenía", "El stock baja con cada venta y el talle agotado no se puede comprar."],
              ["Dicen que transfieren y no aparecen", "El pedido por Mercado Pago entra ya pago. El que elige transferencia queda en espera hasta que lo confirmes."],
              ["¿Y si no sé usarla?", "Te enseño a manejarla desde el celular y tenés 30 días de garantía después de la entrega."],
            ].map(([q, a]) => (
              <details key={q} name="dudas" className="group border-t border-[#170a03]/25">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 font-bold [&::-webkit-details-marker]:hidden">{q}<ChevronRight className="h-5 w-5 transition-transform group-open:rotate-90" /></summary>
                <p className="pb-4 text-[15px] leading-relaxed">{a}</p>
              </details>
            ))}
            <div className="grid gap-1 border-t border-[#170a03]/25 pt-3 font-bold">
              <a href="/demo/casa-lima?hola" className="flex min-h-12 items-center justify-between">Recorrer una tienda completa <ArrowRight className="h-4 w-4" /></a>
              <a href="/casos/emy" className="flex min-h-12 items-center justify-between">Ver una tienda que hicimos <ArrowRight className="h-4 w-4" /></a>
            </div>
          </div>
        </section>

      <nav aria-label="Secciones de tiendas online" className={`${css.menu} ${escribe ? css.oculto : ""} font-body`} style={{ "--n": indice } as CSSProperties}>
        <i aria-hidden="true" />
        {TABS.map(({ id, nombre: t, icono: Icono }) => (
          <button key={id} type="button" aria-pressed={tab === id} aria-controls={`t-${id}`} onClick={() => ir(id)}>
            <Icono className="h-5 w-5" aria-hidden="true" />
            {t}
          </button>
        ))}
      </nav>
      </div>
    </MotionConfig>
  );
}
