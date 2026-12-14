"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Check, Minus, Plus, ShoppingBag, Store, Truck } from "lucide-react";
import { Prenda } from "@/components/demo/Prenda";
import {
  DESCUENTO_MAYORISTA,
  PRODUCTOS,
  TALLES,
  UMBRAL_MAYORISTA,
  pesos,
  type Producto,
  type Talle,
} from "@/lib/demo-tienda";

/* Demo de tienda de indumentaria que vende por WhatsApp (ver /demo/tienda).
   Todo es de ejemplo: no cobra, no envía y no guarda nada. Sirve para mostrar el recorrido completo:
   el cliente arma el pedido en la web, llega a WhatsApp ya escrito y el dueño lo confirma desde el mismo chat. */

type Linea = { id: string; c: number; t: Talle; q: number };
type Pago = "entrega" | "mp" | "transf";
type Envio = "retiro" | "envio";

const POR_ID = new Map(PRODUCTOS.map((p) => [p.id, p]));
const VERDE = "bg-[#24513f] hover:bg-[#1c3f31]";

const PAGOS: { id: Pago; titulo: string; ayuda: string }[] = [
  { id: "entrega", titulo: "Pago contra entrega", ayuda: "Pagás al recibir. El dueño confirma el pedido por WhatsApp antes de despachar." },
  { id: "mp", titulo: "Mercado Pago", ayuda: "Se abre el pago de Mercado Pago, con tarjeta o con cuenta. En esta demo no se cobra." },
  { id: "transf", titulo: "Transferencia", ayuda: "Te pasamos los datos de la cuenta por WhatsApp y confirmás con el comprobante." },
];
const ENVIOS: { id: Envio; titulo: string; icono: typeof Store }[] = [
  { id: "retiro", titulo: "Retiro en el local", icono: Store },
  { id: "envio", titulo: "Envío a todo el país", icono: Truck },
];

function textoPedido(lineas: Linea[], total: number, mayorista: boolean, pago: Pago, envio: Envio, nombre: string, ciudad: string) {
  const items = lineas.map((l) => {
    const p = POR_ID.get(l.id)!;
    return `• ${p.nombre} · ${p.paletas[l.c].nombre} · talle ${l.t} · x${l.q}`;
  });
  return [
    "Pedido nuevo #1042",
    "",
    ...items,
    "",
    `Total: ${pesos(total)}${mayorista ? " (precio mayorista)" : ""}`,
    `Pago: ${PAGOS.find((x) => x.id === pago)!.titulo}`,
    `Entrega: ${ENVIOS.find((x) => x.id === envio)!.titulo}`,
    `Cliente: ${nombre.trim() || "—"}${ciudad.trim() ? ` (${ciudad.trim()})` : ""}`,
  ].join("\n");
}

export function DemoTienda() {
  const [sel, setSel] = useState<Record<string, { c: number; t: Talle | null }>>({});
  const [lineas, setLineas] = useState<Linea[]>([]);
  const [pago, setPago] = useState<Pago>("entrega");
  const [envio, setEnvio] = useState<Envio>("envio");
  const [nombre, setNombre] = useState("");
  const [ciudad, setCiudad] = useState("");
  const [enviado, setEnviado] = useState(false);
  const refChat = useRef<HTMLDivElement>(null);
  const refPedido = useRef<HTMLElement>(null);

  const leer = (id: string) => sel[id] ?? { c: 0, t: null };
  const elegir = (id: string, cambio: Partial<{ c: number; t: Talle | null }>) =>
    setSel((s) => ({ ...s, [id]: { ...(s[id] ?? { c: 0, t: null }), ...cambio } }));

  const agregar = (p: Producto) => {
    const { c, t } = leer(p.id);
    if (!t) return;
    setLineas((prev) => {
      const i = prev.findIndex((l) => l.id === p.id && l.c === c && l.t === t);
      if (i >= 0) return prev.map((l, k) => (k === i ? { ...l, q: Math.min(l.q + 1, p.stock[t]) } : l));
      return [...prev, { id: p.id, c, t, q: 1 }];
    });
  };
  const cambiar = (i: number, d: number) =>
    setLineas((prev) =>
      prev.flatMap((l, k) => {
        if (k !== i) return [l];
        const q = l.q + d;
        return q <= 0 ? [] : [{ ...l, q: Math.min(q, POR_ID.get(l.id)!.stock[l.t]) }];
      }),
    );

  const unidades = lineas.reduce((a, l) => a + l.q, 0);
  const mayorista = unidades >= UMBRAL_MAYORISTA;
  const subtotal = lineas.reduce((a, l) => a + POR_ID.get(l.id)!.precio * l.q, 0);
  const total = mayorista ? Math.round(subtotal * (1 - DESCUENTO_MAYORISTA)) : subtotal;
  const puedeEnviar = lineas.length > 0 && nombre.trim().length > 1;
  const texto = textoPedido(lineas, total, mayorista, pago, envio, nombre, ciudad);

  const enviar = () => {
    if (!puedeEnviar) return;
    setEnviado(true);
    requestAnimationFrame(() => refChat.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };
  const volver = () => {
    setEnviado(false);
    setLineas([]);
    requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: "smooth" }));
  };

  return (
    <div className="min-h-svh bg-[#f6f3ee] pb-24 text-[#1b1a17] lg:pb-0">
      {/* Franja que aclara que es una demo */}
      <div className="bg-[#1b1a17] px-4 py-2 text-center text-[11px] leading-snug text-white/85 sm:text-xs">
        Demo de DeployUY · Marca, fotos y precios de ejemplo. Los pedidos no se cobran ni se envían.{" "}
        <Link href="/#hablemos" className="font-semibold text-white underline underline-offset-2">
          Quiero una tienda así
        </Link>
      </div>

      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5 sm:px-6">
        <div>
          <p className="[font-family:var(--font-grot),sans-serif] text-2xl font-black italic tracking-tight">NORTE</p>
          <p className="text-[11px] text-[#6c675d]">Indumentaria · marca ficticia</p>
        </div>
        <a href="#pedido" className="relative inline-flex items-center gap-2 rounded-full border border-[#1b1a17]/20 px-4 py-2 text-sm font-semibold transition-colors hover:bg-[#1b1a17] hover:text-white">
          <ShoppingBag className="h-4 w-4" strokeWidth={2.2} />
          Mi pedido
          {unidades > 0 && (
            <span className="grid h-5 min-w-5 place-items-center rounded-full bg-[#24513f] px-1 text-[11px] font-bold text-white">{unidades}</span>
          )}
        </a>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        <div className="mb-6">
          <h1 className="[font-family:var(--font-grot),sans-serif] text-3xl font-bold leading-tight tracking-tight sm:text-4xl">Nuevos ingresos</h1>
          <p className="mt-2 max-w-xl text-sm text-[#5b574e] sm:text-base">
            Elegí color y talle, armá tu pedido y mandalo por WhatsApp. Desde {UMBRAL_MAYORISTA} prendas se aplica precio mayorista.
          </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-[1fr_380px] lg:items-start">
          {/* Catálogo */}
          <section aria-label="Catálogo" className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
            {PRODUCTOS.map((p) => {
              const { c, t } = leer(p.id);
              const paleta = p.paletas[c];
              const quedan = t ? p.stock[t] : null;
              return (
                <article key={p.id} className="flex flex-col overflow-hidden rounded-2xl border border-[#1b1a17]/10 bg-white">
                  <div className="relative bg-[#ece7de] p-3">
                    <Prenda parte={p.parte} estilo={p.estilo} paleta={paleta} className="mx-auto aspect-[4/5] w-full" />
                    {p.parte === "conjunto" && (
                      <span className="absolute left-3 top-3 rounded-full bg-white px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide">Conjunto</span>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col gap-2.5 p-3">
                    <div>
                      <h2 className="text-sm font-bold leading-tight sm:text-[15px]">{p.nombre}</h2>
                      <p className="mt-0.5 text-[11px] leading-snug text-[#6c675d] sm:text-xs">{p.descripcion}</p>
                    </div>
                    <div className="flex flex-wrap items-baseline gap-x-2">
                      <span className="whitespace-nowrap text-base font-extrabold">{pesos(p.precio)}</span>
                      <span className="whitespace-nowrap text-[10px] text-[#6c675d]">mayorista {pesos(p.precio * (1 - DESCUENTO_MAYORISTA))}</span>
                    </div>
                    <div className="flex items-center gap-1.5" role="radiogroup" aria-label="Color">
                      {p.paletas.map((x, k) => (
                        <button
                          key={x.nombre}
                          type="button"
                          role="radio"
                          aria-checked={k === c}
                          aria-label={x.nombre}
                          title={x.nombre}
                          onClick={() => elegir(p.id, { c: k })}
                          className={`h-6 w-6 rounded-full border-2 transition-transform active:scale-90 ${k === c ? "border-[#24513f]" : "border-transparent"}`}
                          style={{ background: p.parte === "bermuda" ? x.bermuda : x.remera, boxShadow: "inset 0 0 0 1.5px rgba(0,0,0,.14)" }}
                        />
                      ))}
                      <span className="ml-1 text-[11px] text-[#6c675d]">{paleta.nombre}</span>
                    </div>
                    <div className="flex gap-1.5" role="radiogroup" aria-label="Talle">
                      {TALLES.map((x) => {
                        const agotado = p.stock[x] === 0;
                        return (
                          <button
                            key={x}
                            type="button"
                            role="radio"
                            aria-checked={t === x}
                            disabled={agotado}
                            onClick={() => elegir(p.id, { t: x })}
                            className={`h-8 flex-1 rounded-lg border text-xs font-bold transition-colors disabled:cursor-not-allowed disabled:text-[#1b1a17]/30 disabled:line-through ${
                              t === x ? "border-[#24513f] bg-[#24513f] text-white" : "border-[#1b1a17]/20 hover:border-[#1b1a17]/60"
                            }`}
                          >
                            {x}
                          </button>
                        );
                      })}
                    </div>
                    <p className="min-h-4 text-[11px] text-[#6c675d]" aria-live="polite">
                      {quedan === null ? "Elegí un talle" : quedan <= 3 ? `Quedan ${quedan}` : "En stock"}
                    </p>
                    <button
                      type="button"
                      onClick={() => agregar(p)}
                      disabled={!t}
                      className={`mt-auto inline-flex h-10 items-center justify-center gap-2 rounded-full text-sm font-bold text-white transition-[transform,background-color] active:scale-[0.97] disabled:cursor-not-allowed disabled:bg-[#1b1a17]/25 ${VERDE}`}
                    >
                      <Plus className="h-4 w-4" strokeWidth={2.6} />
                      Agregar<span className="hidden sm:inline">&nbsp;al pedido</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </section>

          {/* Pedido */}
          <section id="pedido" ref={refPedido} aria-label="Mi pedido" className="scroll-mt-4 rounded-2xl border border-[#1b1a17]/10 bg-white p-4 sm:p-5 lg:sticky lg:top-4">
            <h2 className="[font-family:var(--font-grot),sans-serif] text-xl font-bold">Mi pedido</h2>

            {lineas.length === 0 ? (
              <p className="mt-3 rounded-xl bg-[#f6f3ee] p-4 text-sm text-[#5b574e]">Todavía no agregaste nada. Elegí un talle y tocá «Agregar al pedido».</p>
            ) : (
              <ul className="mt-3 divide-y divide-[#1b1a17]/10">
                {lineas.map((l, i) => {
                  const p = POR_ID.get(l.id)!;
                  return (
                    <li key={`${l.id}-${l.c}-${l.t}`} className="flex items-center gap-3 py-3">
                      <div className="w-14 shrink-0 rounded-lg bg-[#ece7de] p-1">
                        <Prenda parte={p.parte} estilo={p.estilo} paleta={p.paletas[l.c]} className="aspect-[4/5] w-full" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold">{p.nombre}</p>
                        <p className="text-xs text-[#6c675d]">{p.paletas[l.c].nombre} · talle {l.t}</p>
                        <p className="mt-0.5 text-xs font-semibold">{pesos(p.precio * l.q)}</p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button type="button" onClick={() => cambiar(i, -1)} aria-label="Quitar uno" className="grid h-7 w-7 place-items-center rounded-full border border-[#1b1a17]/20 hover:bg-[#f6f3ee]">
                          <Minus className="h-3.5 w-3.5" strokeWidth={2.6} />
                        </button>
                        <span className="w-4 text-center text-sm font-bold" aria-live="polite">{l.q}</span>
                        <button type="button" onClick={() => cambiar(i, 1)} aria-label="Agregar uno" disabled={l.q >= p.stock[l.t]} className="grid h-7 w-7 place-items-center rounded-full border border-[#1b1a17]/20 hover:bg-[#f6f3ee] disabled:opacity-30">
                          <Plus className="h-3.5 w-3.5" strokeWidth={2.6} />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}

            {lineas.length > 0 && (
              <>
                <div className="mt-2 space-y-1 border-t border-[#1b1a17]/10 pt-3 text-sm">
                  <div className="flex justify-between text-[#5b574e]"><span>Subtotal ({unidades} {unidades === 1 ? "prenda" : "prendas"})</span><span>{pesos(subtotal)}</span></div>
                  {mayorista ? (
                    <div className="flex items-center justify-between font-semibold text-[#24513f]">
                      <span className="inline-flex items-center gap-1"><Check className="h-4 w-4" strokeWidth={2.8} />Precio mayorista aplicado</span>
                      <span>− {pesos(subtotal - total)}</span>
                    </div>
                  ) : (
                    <p className="text-xs text-[#6c675d]">Sumá {UMBRAL_MAYORISTA - unidades} {UMBRAL_MAYORISTA - unidades === 1 ? "prenda más" : "prendas más"} y se aplica el precio mayorista.</p>
                  )}
                  <div className="flex justify-between pt-1 text-base font-extrabold"><span>Total</span><span>{pesos(total)}</span></div>
                </div>

                <fieldset className="mt-4">
                  <legend className="mb-1.5 text-xs font-bold uppercase tracking-wide text-[#6c675d]">Entrega</legend>
                  <div className="grid grid-cols-2 gap-2">
                    {ENVIOS.map((e) => (
                      <label key={e.id} className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold leading-tight ${envio === e.id ? "border-[#24513f] bg-[#24513f]/[0.06]" : "border-[#1b1a17]/15"}`}>
                        <input type="radio" name="envio" className="sr-only" checked={envio === e.id} onChange={() => setEnvio(e.id)} />
                        <e.icono className="h-4 w-4 shrink-0" strokeWidth={2.2} />
                        {e.titulo}
                      </label>
                    ))}
                  </div>
                </fieldset>

                <fieldset className="mt-4">
                  <legend className="mb-1.5 text-xs font-bold uppercase tracking-wide text-[#6c675d]">Forma de pago</legend>
                  <div className="space-y-2">
                    {PAGOS.map((x) => (
                      <label key={x.id} className={`block cursor-pointer rounded-xl border px-3 py-2.5 ${pago === x.id ? "border-[#24513f] bg-[#24513f]/[0.06]" : "border-[#1b1a17]/15"}`}>
                        <input type="radio" name="pago" className="sr-only" checked={pago === x.id} onChange={() => setPago(x.id)} />
                        <span className="block text-sm font-bold">{x.titulo}</span>
                        {pago === x.id && <span className="mt-0.5 block text-xs leading-snug text-[#5b574e]">{x.ayuda}</span>}
                      </label>
                    ))}
                  </div>
                </fieldset>

                <div className="mt-4 grid grid-cols-2 gap-2">
                  <input value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Tu nombre" autoComplete="off" aria-label="Tu nombre" className="h-11 rounded-xl border border-[#1b1a17]/20 bg-white px-3 text-sm outline-none focus:border-[#24513f]" />
                  <input value={ciudad} onChange={(e) => setCiudad(e.target.value)} placeholder="Ciudad" autoComplete="off" aria-label="Ciudad" className="h-11 rounded-xl border border-[#1b1a17]/20 bg-white px-3 text-sm outline-none focus:border-[#24513f]" />
                </div>

                <button type="button" onClick={enviar} disabled={!puedeEnviar} className={`mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full text-sm font-bold text-white transition-[transform,background-color] active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-[#1b1a17]/25 ${VERDE}`}>
                  Enviar pedido por WhatsApp
                  <ArrowRight className="h-4 w-4" strokeWidth={2.6} />
                </button>
                {!puedeEnviar && <p className="mt-2 text-center text-xs text-[#6c675d]">Escribí tu nombre para enviar el pedido.</p>}
              </>
            )}
          </section>
        </div>

        {/* Lo que ve el dueño */}
        {enviado && (
          <section ref={refChat} aria-label="Así le llega al dueño" className="mt-12 scroll-mt-4 grid items-center gap-8 rounded-3xl bg-[#1b1a17] p-6 text-white sm:p-10 lg:grid-cols-[1fr_340px]">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-white/55">Del otro lado</p>
              <h2 className="mt-2 [font-family:var(--font-grot),sans-serif] text-3xl font-bold leading-tight sm:text-4xl">Así le llega el pedido al dueño</h2>
              <ol className="mt-5 space-y-3 text-sm leading-relaxed text-white/80 sm:text-base">
                <li><span className="font-bold text-white">1. </span>El cliente arma el pedido en la web: color, talle, pago y entrega.</li>
                <li><span className="font-bold text-white">2. </span>Llega a tu WhatsApp ya escrito, con el detalle y el total, sin tener que preguntar talle ni stock.</li>
                <li><span className="font-bold text-white">3. </span>Confirmás o avisás que no hay stock desde el mismo chat. Probalo en el teléfono.</li>
              </ol>
              <div className="mt-6 flex flex-wrap gap-3">
                <a href={`https://api.whatsapp.com/send?text=${encodeURIComponent(texto)}`} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-5 text-sm font-bold text-[#1b1a17] transition-transform active:scale-[0.97]">
                  Mandármelo a mi WhatsApp
                </a>
                <button type="button" onClick={volver} className="inline-flex h-11 items-center gap-2 rounded-full border border-white/35 px-5 text-sm font-bold transition-colors hover:bg-white/10">
                  Volver a la tienda
                </button>
                <Link href="/#hablemos" className="inline-flex h-11 items-center gap-2 rounded-full border border-white/35 px-5 text-sm font-bold transition-colors hover:bg-white/10">
                  Quiero una tienda así <ArrowRight className="h-4 w-4" strokeWidth={2.6} />
                </Link>
              </div>
            </div>
            <ChatDueno texto={texto} lineas={lineas} />
          </section>
        )}
      </main>

      {/* Barra fija del celular */}
      {lineas.length > 0 && !enviado && (
        <a href="#pedido" className="fixed inset-x-3 bottom-3 z-30 flex items-center justify-between rounded-full bg-[#24513f] px-5 py-3.5 text-sm font-bold text-white shadow-[0_8px_24px_-8px_rgba(0,0,0,.5)] lg:hidden">
          <span>Ver mi pedido · {unidades}</span>
          <span>{pesos(total)}</span>
        </a>
      )}
    </div>
  );
}

/* Teléfono con el chat de WhatsApp del dueño. Los mensajes aparecen de a uno, como llegarían. */
function ChatDueno({ texto, lineas }: { texto: string; lineas: Linea[] }) {
  const [paso, setPaso] = useState(1);
  const [decision, setDecision] = useState<null | "ok" | "sin">(null);
  const [cierre, setCierre] = useState(false);
  const refCuerpo = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const a = setTimeout(() => setPaso(2), 900);
    const b = setTimeout(() => setPaso(3), 1900);
    return () => {
      clearTimeout(a);
      clearTimeout(b);
    };
  }, []);
  useEffect(() => {
    if (!decision) return;
    const t = setTimeout(() => setCierre(true), 800);
    return () => clearTimeout(t);
  }, [decision]);
  useEffect(() => {
    const el = refCuerpo.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [paso, decision, cierre]);

  const prendas = lineas.reduce((n, l) => n + l.q, 0);
  const reserva = `${prendas} ${prendas === 1 ? "prenda reservada" : "prendas reservadas"} en el inventario. Si el cliente no confirma, el stock se libera al vencer el plazo configurado.`;

  return (
    <div className="mx-auto w-full max-w-[320px] rounded-[30px] border-[7px] border-[#0b0b0b] bg-[#0b0b0b] shadow-[0_30px_60px_-30px_rgba(0,0,0,.8)]">
      <div className="flex items-center gap-2.5 rounded-t-[22px] bg-[#075e54] px-3.5 py-3 text-white">
        <span className="grid h-8 w-8 place-items-center rounded-full bg-white/20 text-xs font-black">N</span>
        <div className="leading-tight">
          <p className="text-sm font-semibold">Norte · pedidos</p>
          <p className="text-[11px] text-white/70">en línea</p>
        </div>
      </div>
      <div ref={refCuerpo} className="h-[430px] space-y-2 overflow-y-auto rounded-b-[22px] bg-[#ece5dd] p-3 text-[13px] text-[#111]" aria-live="polite">
        <Burbuja lado="entra">{texto}</Burbuja>
        {paso >= 2 && <Burbuja lado="entra" etiqueta="Asistente de la tienda">{reserva}</Burbuja>}
        {paso >= 3 && !decision && (
          <div className="flex flex-wrap justify-end gap-2 pt-1">
            <button type="button" onClick={() => setDecision("ok")} className="rounded-full bg-[#075e54] px-3.5 py-2 text-xs font-bold text-white transition-transform active:scale-95">Confirmar pedido</button>
            <button type="button" onClick={() => setDecision("sin")} className="rounded-full border border-[#075e54] px-3.5 py-2 text-xs font-bold text-[#075e54] transition-transform active:scale-95">Sin stock</button>
          </div>
        )}
        {decision === "ok" && <Burbuja lado="sale">Confirmado. Te avisamos cuando salga el envío.</Burbuja>}
        {decision === "sin" && <Burbuja lado="sale">Ese talle se agotó. ¿Te sirve otro?</Burbuja>}
        {cierre && <Burbuja lado="entra" etiqueta="Asistente de la tienda">{decision === "ok" ? "Pedido #1042 · estado: confirmado" : "Pedido #1042 · estado: esperando respuesta del cliente"}</Burbuja>}
      </div>
    </div>
  );
}

function Burbuja({ lado, etiqueta, children }: { lado: "entra" | "sale"; etiqueta?: string; children: string }) {
  return (
    <div className={`flex ${lado === "sale" ? "justify-end" : "justify-start"}`}>
      <div className={`max-w-[88%] rounded-xl px-3 py-2 shadow-sm ${lado === "sale" ? "rounded-tr-sm bg-[#d9fdd3]" : "rounded-tl-sm bg-white"}`}>
        {etiqueta && <p className="mb-0.5 text-[10px] font-bold uppercase tracking-wide text-[#075e54]">{etiqueta}</p>}
        <p className="whitespace-pre-line leading-snug">{children}</p>
      </div>
    </div>
  );
}
