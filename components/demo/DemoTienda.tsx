"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Check, Expand, MessageCircle, Minus, Plus, ShoppingBag, Store, Truck, X } from "lucide-react";
import { ChatDueno } from "@/components/demo/ChatDueno";
import { Visor } from "@/components/demo/Visor";
import { aplicarAjustes, encolarPedido, leerAjustes, proximoNumero } from "@/lib/demo-panel";
import { pesos, type Producto, type Talle, type TiendaConfig } from "@/lib/demo-tienda";

/* Demo de tienda para prospectos (/demo/<cliente>). Todo es de ejemplo: no cobra, no envía y no guarda nada.
   Muestra el recorrido completo: el cliente arma el pedido en la web, llega a WhatsApp ya escrito
   y el dueño lo confirma desde el mismo chat. El carrito sigue el de EMY (tarjetas, pasos, contador).
   Todo lo propio de cada cliente (fotos, textos, colores, productos) viene en `config`. */

type Linea = { id: string; t: Talle; q: number };
const ICONOS = { envio: Truck, retiro: Store } as const;

function textoPedido(c: TiendaConfig, por: Map<string, Producto>, numero: number, lineas: Linea[], total: number, mayorista: boolean, pago: string, envio: string, nombre: string, ciudad: string) {
  const items = lineas.map((l) => `• ${por.get(l.id)!.nombre} · talle ${l.t} · x${l.q}`);
  return [
    `Pedido nuevo #${numero}`,
    "",
    ...items,
    "",
    `Total: ${pesos(total)}${mayorista ? " (precio mayorista)" : ""}`,
    `Pago: ${c.pagos.find((x) => x.id === pago)!.titulo}`,
    `Entrega: ${c.envios.find((x) => x.id === envio)!.titulo}`,
    `Cliente: ${nombre.trim() || "—"}${ciudad.trim() ? ` (${ciudad.trim()})` : ""}`,
  ].join("\n");
}

export function DemoTienda({ config }: { config: TiendaConfig }) {
  const { pagos, envios } = config;
  // El stock y los precios pueden haberse editado en el panel de la demo: se leen del navegador al montar.
  const [productos, setProductos] = useState(config.productos);
  useEffect(() => {
    const a = leerAjustes(config.slug);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- los ajustes viven en localStorage: se leen recién al montar en el navegador
    if (Object.keys(a).length) setProductos(aplicarAjustes(config.productos, a));
  }, [config]);
  const [numero, setNumero] = useState(1042);
  const oscuro = config.heroOscuro;
  const porId = useMemo(() => new Map(productos.map((p) => [p.id, p])), [productos]);
  const [sel, setSel] = useState<Record<string, Talle | null>>({});
  const [lineas, setLineas] = useState<Linea[]>([]);
  const [pago, setPago] = useState(pagos[0].id);
  const [envio, setEnvio] = useState<string>(envios[0].id);
  const [nombre, setNombre] = useState("");
  const [ciudad, setCiudad] = useState("");
  const [panel, setPanel] = useState(false);
  const [paso, setPaso] = useState<0 | 1 | 2>(0);
  const [visor, setVisor] = useState<number | null>(null);
  const [agregadoId, setAgregadoId] = useState<string | null>(null);
  const [adds, setAdds] = useState(0);
  const [chat, setChat] = useState(false);
  const refChat = useRef<HTMLElement>(null);
  const refCatalogo = useRef<HTMLElement>(null);
  const temporizador = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(temporizador.current), []);

  // El botón "La quiero" aparece cuando se baja un poco.
  const [bajo, setBajo] = useState(false);
  useEffect(() => {
    const f = () => setBajo(window.scrollY > 160);
    f();
    window.addEventListener("scroll", f, { passive: true });
    return () => window.removeEventListener("scroll", f);
  }, []);

  const talleDe = (id: string) => sel[id] ?? null;
  const elegir = (id: string, t: Talle) => setSel((s) => ({ ...s, [id]: t }));

  const agregar = (p: Producto) => {
    const t = talleDe(p.id);
    if (!t) return;
    setLineas((prev) => {
      const i = prev.findIndex((l) => l.id === p.id && l.t === t);
      if (i >= 0) return prev.map((l, k) => (k === i ? { ...l, q: Math.min(l.q + 1, p.stock[t]) } : l));
      return [...prev, { id: p.id, t, q: 1 }];
    });
    setAdds((n) => n + 1);
    setAgregadoId(p.id);
    clearTimeout(temporizador.current);
    temporizador.current = setTimeout(() => setAgregadoId(null), 1300);
  };
  const cambiar = (i: number, d: number) =>
    setLineas((prev) =>
      prev.flatMap((l, k) => {
        if (k !== i) return [l];
        const q = l.q + d;
        return q <= 0 ? [] : [{ ...l, q: Math.min(q, porId.get(l.id)!.stock[l.t]) }];
      }),
    );

  const unidades = lineas.reduce((a, l) => a + l.q, 0);
  const mayorista = unidades >= config.umbral;
  const subtotal = lineas.reduce((a, l) => a + porId.get(l.id)!.precio * l.q, 0);
  const total = mayorista ? Math.round(subtotal * (1 - config.descuento)) : subtotal;
  const texto = textoPedido(config, porId, numero, lineas, total, mayorista, pago, envio, nombre, ciudad);
  const reserva = `${unidades} ${unidades === 1 ? "prenda reservada" : "prendas reservadas"} en el inventario. Si el cliente no confirma, el stock se libera al vencer el plazo configurado.`;

  const abrirCarrito = () => {
    setPaso(0);
    setPanel(true);
  };
  const enviar = () => {
    const n = proximoNumero(config.slug);
    setNumero(n);
    if (config.panel) {
      encolarPedido(config.slug, {
        numero: n,
        creado: Date.now(),
        cliente: nombre.trim(),
        ciudad: ciudad.trim() || "—",
        pago,
        envio,
        lineas,
        total,
        mayorista,
        estado: "pendiente",
        pagado: false,
      });
    }
    setPaso(2);
  };
  const verChat = () => {
    setChat(true);
    setPanel(false);
    requestAnimationFrame(() => refChat.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };
  const reiniciar = () => {
    setChat(false);
    setLineas([]);
    setSel({});
    setPaso(0);
    requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: "smooth" }));
  };

  return (
    <div className={`min-h-svh bg-white text-[#0b0b0c]${config.esquinas === "recta" ? " demo-recto" : ""}`} style={{ "--acento": config.acento, "--acento-oscuro": config.acentoOscuro } as React.CSSProperties}>
      <header className="sticky top-0 z-30 border-b border-black/10 bg-white/95 text-[#0b0b0c] backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-2.5 sm:px-6">
          <a href="#" className="flex items-center gap-3" aria-label={`${config.nombre}, inicio`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={config.logo} alt="" width={44} height={44} className="size-11 rounded-full" />
            <span className="[font-family:var(--font-grot),sans-serif] text-xl font-black tracking-[0.18em]">{config.marca}</span>
          </a>
          <button
            type="button"
            onClick={abrirCarrito}
            aria-label={unidades > 0 ? `Carrito, ${unidades} ${unidades === 1 ? "producto" : "productos"}` : "Carrito"}
            className="relative grid size-11 cursor-pointer place-items-center rounded-full transition-colors hover:bg-black/5"
          >
            <ShoppingBag className="size-6" strokeWidth={1.6} />
            {unidades > 0 && (
              <span key={adds} aria-hidden className="demo-pop absolute right-0 top-0.5 grid min-w-5 place-items-center rounded-full bg-[#0b0b0c] px-1 text-[11px] font-bold leading-5 text-white">
                {unidades}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* Portada: foto de ambiente de la marca que se funde con el color de fondo del lado del texto (oscuro o claro, según la marca). */}
      <section aria-labelledby="titulo" className={`relative isolate overflow-hidden ${oscuro ? "bg-[#0b0b0c] text-white" : "bg-white text-[#0b0b0c]"}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={config.hero}
          alt=""
          fetchPriority="high"
          style={{ objectPosition: config.heroPos }}
          className={
            oscuro
              ? "absolute inset-y-0 right-0 -z-10 h-full w-full object-cover opacity-70 lg:w-[62%] lg:opacity-100 lg:[mask-image:linear-gradient(to_right,transparent,#000_38%)]"
              : "relative h-80 w-full object-cover sm:h-96 lg:absolute lg:inset-y-0 lg:right-0 lg:-z-10 lg:h-full lg:w-[64%] lg:[mask-image:linear-gradient(to_right,transparent,#000_14%)]"
          }
        />
        {oscuro && <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-[#0b0b0c] via-[#0b0b0c]/40 to-[#0b0b0c]/30 lg:hidden" />}
        <div className={`mx-auto flex max-w-6xl flex-col px-4 sm:px-6 lg:min-h-[620px] lg:justify-center lg:py-20 ${oscuro ? "min-h-[600px] justify-end pb-12 pt-24" : "pb-12 pt-8"}`}>
          <p className={`flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.25em] ${oscuro ? "text-white/70" : "text-black/60"}`}>
            <span aria-hidden className="h-px w-8 bg-[var(--acento)]" />
            {config.eyebrow}
          </p>
          {/* Los títulos largos van más chicos en el teléfono, para que entren en dos renglones y el botón quede a la vista. */}
          <h1 id="titulo" className={`mt-4 [font-family:var(--font-grot),sans-serif] ${Math.max(config.tituloL1.length, config.tituloL2.length) > 13 ? "max-w-2xl text-[min(2.9rem,8.3vw)] sm:text-5xl lg:text-6xl" : "max-w-xl text-[2.9rem] sm:text-6xl lg:text-7xl"} font-black uppercase leading-[0.96] tracking-tight`}>
            {config.tituloL1}<br />{config.tituloL2}
          </h1>
          <p className={`mt-5 max-w-md text-base ${oscuro ? "text-white/75" : "text-black/70"}`}>
            {config.subtitulo}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => refCatalogo.current?.scrollIntoView({ behavior: "smooth", block: "start" })}
              className={`inline-flex h-12 cursor-pointer items-center gap-2 rounded-full px-6 text-sm font-bold transition-transform active:scale-[0.97] ${oscuro ? "bg-white text-[#0b0b0c]" : "bg-[#0b0b0c] text-white"}`}
            >
              {config.ctaCatalogo}
              <ArrowRight className="size-4 rotate-90" strokeWidth={2.6} />
            </button>
            <button
              type="button"
              onClick={abrirCarrito}
              className={`inline-flex h-12 cursor-pointer items-center gap-2 rounded-full border px-6 text-sm font-bold transition-colors ${oscuro ? "border-white/35 hover:bg-white/10" : "border-black/25 hover:bg-black/5"}`}
            >
              Mi pedido{unidades > 0 ? ` (${unidades})` : ""}
            </button>
          </div>
        </div>
      </section>

      <main ref={refCatalogo} className="mx-auto max-w-6xl scroll-mt-16 px-4 py-10 sm:px-6">
        <div className="mb-6 flex items-end justify-between gap-4">
          <h2 className="[font-family:var(--font-grot),sans-serif] text-3xl font-black uppercase tracking-tight sm:text-4xl">{config.tituloCatalogo}</h2>
          <p className="text-xs text-[#5c5c58] sm:text-sm">{productos.length} {config.unidades} · {config.tocar} para ver el detalle</p>
        </div>

        <section aria-label="Catálogo" className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
          {productos.map((p, i) => (
            <article key={p.id} className="overflow-hidden rounded-2xl border border-black/10 bg-white transition-shadow hover:shadow-[0_10px_30px_-12px_rgba(0,0,0,.25)]">
              <button type="button" onClick={() => setVisor(i)} aria-label={`${p.nombre}, ${pesos(p.precio)}. Ver detalle`} className="group block w-full cursor-pointer text-left">
                <span className="relative block aspect-square w-full overflow-hidden bg-black/5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.foto} alt="" loading="lazy" className="size-full object-cover motion-safe:transition-transform motion-safe:duration-300 group-hover:scale-[1.04]" />
                  <span aria-hidden className="absolute bottom-2 right-2 grid size-8 place-items-center rounded-full bg-[#0b0b0c]/70 text-white backdrop-blur">
                    <Expand className="size-4" strokeWidth={2.2} />
                  </span>
                </span>
                <span className="block p-3">
                  <span className="block text-sm font-bold leading-tight sm:text-[15px]">{p.nombre}</span>
                  <span className="mt-1.5 block text-base font-extrabold tabular-nums">{pesos(p.precio)}</span>
                </span>
              </button>
            </article>
          ))}
        </section>

        {chat && (
          <section ref={refChat} aria-label="Así le llega al dueño" className="mt-14 scroll-mt-20 grid items-center gap-8 rounded-3xl bg-[#0b0b0c] p-6 text-white sm:p-10 lg:grid-cols-[1fr_340px]">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--acento)]">Del otro lado</p>
              <h2 className="mt-2 [font-family:var(--font-grot),sans-serif] text-3xl font-black uppercase leading-tight sm:text-4xl">Así le llega el pedido al dueño</h2>
              <ol className="mt-5 space-y-3 text-sm leading-relaxed text-white/80 sm:text-base">
                <li><span className="font-bold text-white">1. </span>El cliente arma el pedido en la web: talle, pago y entrega.</li>
                <li><span className="font-bold text-white">2. </span>Llega a tu WhatsApp ya escrito, con el detalle y el total, sin tener que preguntar talle ni stock.</li>
                <li><span className="font-bold text-white">3. </span>Confirmás o avisás que no hay stock desde el mismo chat. Probalo en el teléfono.</li>
              </ol>
              <div className="mt-6 flex flex-wrap gap-3">
                <a href={`https://api.whatsapp.com/send?text=${encodeURIComponent(texto)}`} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-5 text-sm font-bold text-[#0b0b0c] transition-transform active:scale-[0.97]">
                  Mandármelo a mi WhatsApp
                </a>
                <button type="button" onClick={reiniciar} className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-full border border-white/35 px-5 text-sm font-bold transition-colors hover:bg-white/10">
                  Volver a la tienda
                </button>
                {config.panel && (
                  <Link href={`/demo/${config.slug}/panel`} className="inline-flex h-11 items-center gap-2 rounded-full bg-[var(--acento)] px-5 text-sm font-bold text-[#0b0b0c] transition-transform active:scale-[0.97]">
                    Ver el pedido en el panel <ArrowRight className="size-4" strokeWidth={2.6} />
                  </Link>
                )}
                <Link href="/#hablemos" className="inline-flex h-11 items-center gap-2 rounded-full border border-white/35 px-5 text-sm font-bold transition-colors hover:bg-white/10">
                  Quiero una tienda así <ArrowRight className="size-4" strokeWidth={2.6} />
                </Link>
              </div>
            </div>
            <ChatDueno texto={texto} reserva={reserva} marca={config.marca} logo={config.logo} numero={numero} />
          </section>
        )}
      </main>

      <a
        href={config.waLaQuiero}
        target="_blank"
        rel="noopener noreferrer"
        tabIndex={bajo ? 0 : -1}
        aria-hidden={!bajo}
        className={`fixed inset-x-4 bottom-4 z-20 mx-auto flex h-14 max-w-md items-center justify-center gap-2.5 rounded-full bg-white text-base font-extrabold text-[#0b0b0c] shadow-[0_10px_40px_-6px_rgba(0,0,0,.45)] ring-1 ring-black/10 motion-safe:transition-[transform,opacity] motion-safe:duration-300 active:scale-[0.98] ${bajo ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-20 opacity-0"}`}
      >
        <span aria-hidden className="size-2 rounded-full bg-[var(--acento)]" />
        La quiero
        <MessageCircle className="size-5" strokeWidth={2.2} />
      </a>

      {visor !== null && (
        <Visor
          productos={productos}
          indice={visor}
          talle={talleDe(productos[visor].id)}
          agregado={agregadoId === productos[visor].id}
          pagos={pagos.map((x) => x.titulo)}
          umbral={config.umbral}
          descuento={config.descuento}
          envio={config.envioTexto}
          onIndice={setVisor}
          onTalle={elegir}
          onAgregar={agregar}
          onCerrar={() => setVisor(null)}
        />
      )}

      {panel && (
        <PanelCarrito
          config={config}
          numero={numero}
          porId={porId}
          lineas={lineas}
          paso={paso}
          onPaso={setPaso}
          onCerrar={() => setPanel(false)}
          onCambiar={cambiar}
          unidades={unidades}
          mayorista={mayorista}
          subtotal={subtotal}
          total={total}
          pago={pago}
          onPago={setPago}
          envio={envio}
          onEnvio={setEnvio}
          nombre={nombre}
          onNombre={setNombre}
          ciudad={ciudad}
          onCiudad={setCiudad}
          onEnviar={enviar}
          onVerChat={verChat}
        />
      )}
    </div>
  );
}

const PASOS = ["Carrito", "Datos y pago", "Enviado"];

type PanelProps = {
  config: TiendaConfig;
  numero: number;
  porId: Map<string, Producto>;
  lineas: Linea[];
  paso: 0 | 1 | 2;
  onPaso: (p: 0 | 1 | 2) => void;
  onCerrar: () => void;
  onCambiar: (i: number, d: number) => void;
  unidades: number;
  mayorista: boolean;
  subtotal: number;
  total: number;
  pago: string;
  onPago: (p: string) => void;
  envio: string;
  onEnvio: (e: string) => void;
  nombre: string;
  onNombre: (s: string) => void;
  ciudad: string;
  onCiudad: (s: string) => void;
  onEnviar: () => void;
  onVerChat: () => void;
};

/* Panel lateral del carrito, con los tres pasos de EMY: carrito, datos y pago, enviado. */
function PanelCarrito(p: PanelProps) {
  const dlg = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = dlg.current;
    if (d && !d.open) d.showModal(); // sin cerrar al desmontar: el cierre dispararía onClose en el doble montaje de desarrollo
  }, []);

  const puedeEnviar = p.lineas.length > 0 && p.nombre.trim().length > 1;
  const stepBtn = "grid size-9 cursor-pointer place-items-center rounded-full leading-none transition-colors hover:bg-black/5 disabled:cursor-not-allowed disabled:text-black/25 disabled:hover:bg-transparent";

  return (
    <dialog
      ref={dlg}
      onClose={p.onCerrar}
      aria-label="Mi pedido"
      className="demo-dialog demo-panel m-0 ml-auto h-dvh max-h-none w-full max-w-md bg-white p-0 text-[#0b0b0c]"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between border-b border-black/10 px-5 py-4">
          <h2 className="[font-family:var(--font-grot),sans-serif] text-xl font-black uppercase tracking-tight">Mi pedido</h2>
          <button type="button" onClick={() => dlg.current?.close()} aria-label="Cerrar" className="grid size-10 cursor-pointer place-items-center rounded-full hover:bg-black/5">
            <X className="size-5" strokeWidth={2} />
          </button>
        </div>

        <ol className="flex items-center gap-2 px-5 pt-4 text-[11px] font-semibold" aria-label="Pasos de compra">
          {PASOS.map((n, k) => (
            <li key={n} className={`flex flex-1 items-center gap-2 ${k <= p.paso ? "text-[#0b0b0c]" : "text-black/35"}`} aria-current={k === p.paso ? "step" : undefined}>
              <span className={`grid size-5 shrink-0 place-items-center rounded-full text-[10px] ${k <= p.paso ? "bg-[#0b0b0c] text-white" : "bg-black/10"}`}>{k < p.paso ? <Check className="size-3" strokeWidth={3} /> : k + 1}</span>
              <span className="truncate">{n}</span>
            </li>
          ))}
        </ol>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          {p.paso === 2 ? (
            <div className="flex flex-col items-center py-12 text-center">
              <span className="grid size-16 place-items-center rounded-full bg-[var(--acento)]/25"><Check className="size-8" strokeWidth={2.6} /></span>
              <p className="mt-5 text-2xl font-extrabold">Pedido enviado</p>
              <p className="mt-1 text-sm text-[#5c5c58]">Pedido #{p.numero} · {pesos(p.total)}</p>
              <p className="mt-4 max-w-xs text-sm text-[#5c5c58]">Le llegó al dueño por WhatsApp, con el detalle y el total ya escritos.</p>
              <button type="button" onClick={p.onVerChat} className="mt-6 inline-flex h-12 cursor-pointer items-center gap-2 rounded-full bg-[#0b0b0c] px-6 text-sm font-bold text-white transition-transform active:scale-[0.97]">
                Ver cómo le llega al dueño <ArrowRight className="size-4" strokeWidth={2.6} />
              </button>
            </div>
          ) : p.lineas.length === 0 ? (
            <div className="flex flex-col items-center py-14 text-center">
              <span aria-hidden className="grid size-20 place-items-center rounded-full bg-[var(--acento)]/25"><ShoppingBag className="size-9" strokeWidth={1.4} /></span>
              <p className="mt-5 text-2xl font-semibold">Tu carrito está vacío</p>
              <p className="mt-1 text-sm text-[#5c5c58]">{p.config.vacio}</p>
              <button type="button" onClick={() => dlg.current?.close()} className="mt-6 inline-flex h-11 cursor-pointer items-center rounded-full bg-[#0b0b0c] px-6 text-sm font-bold text-white">Ver la colección</button>
            </div>
          ) : (
            <>
              <ul className="space-y-3">
                {p.lineas.map((l, i) => {
                  const pr = p.porId.get(l.id)!;
                  return (
                    <li key={`${l.id}-${l.t}`} className="flex gap-3 rounded-2xl border border-black/10 bg-white p-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={pr.foto} alt="" className="aspect-[3/4] w-20 shrink-0 rounded-xl object-cover" />
                      <div className="flex min-w-0 flex-1 flex-col">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-[15px] font-medium leading-snug">{pr.nombre}</p>
                          {p.paso === 0 && (
                            <button type="button" aria-label={`Quitar ${pr.nombre}`} onClick={() => p.onCambiar(i, -l.q)} className="-mr-1 -mt-1 grid size-8 shrink-0 cursor-pointer place-items-center rounded-full text-black/50 hover:bg-black/5 hover:text-black">
                              <X className="size-4" strokeWidth={1.8} />
                            </button>
                          )}
                        </div>
                        <p className="mt-0.5 text-sm text-[#5c5c58]">Talle {l.t}</p>
                        <div className="mt-auto flex items-end justify-between gap-2 pt-3">
                          {p.paso === 0 ? (
                            <div className="flex items-center rounded-full border border-black/15" role="group" aria-label={`Cantidad de ${pr.nombre}`}>
                              <button type="button" aria-label="Quitar uno" onClick={() => p.onCambiar(i, -1)} className={stepBtn}><Minus className="size-4" strokeWidth={2.4} /></button>
                              <span className="w-6 text-center text-sm tabular-nums" aria-live="polite">{l.q}</span>
                              <button type="button" aria-label="Agregar uno" disabled={l.q >= pr.stock[l.t]} onClick={() => p.onCambiar(i, 1)} className={stepBtn}><Plus className="size-4" strokeWidth={2.4} /></button>
                            </div>
                          ) : (
                            <span className="text-sm text-[#5c5c58]">Cantidad: {l.q}</span>
                          )}
                          <p className="font-semibold tabular-nums">{pesos(pr.precio * l.q)}</p>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>

              {p.paso === 1 && (
                <div className="mt-5 space-y-4">
                  <fieldset>
                    <legend className="mb-1.5 text-xs font-bold uppercase tracking-wide text-[#5c5c58]">Entrega</legend>
                    <div className="grid grid-cols-2 gap-2">
                      {p.config.envios.map((e) => {
                        const Icono = ICONOS[e.id];
                        return (
                          <label key={e.id} className={`flex cursor-pointer items-center gap-2 rounded-xl border bg-white px-3 py-2.5 text-xs font-semibold leading-tight ${p.envio === e.id ? "border-[#0b0b0c] ring-1 ring-[#0b0b0c]" : "border-black/15"}`}>
                            <input type="radio" name="envio" className="sr-only" checked={p.envio === e.id} onChange={() => p.onEnvio(e.id)} />
                            <Icono className="size-4 shrink-0" strokeWidth={2.2} />
                            {e.titulo}
                          </label>
                        );
                      })}
                    </div>
                  </fieldset>
                  <fieldset>
                    <legend className="mb-1.5 text-xs font-bold uppercase tracking-wide text-[#5c5c58]">Forma de pago</legend>
                    <div className="space-y-2">
                      {p.config.pagos.map((x) => (
                        <label key={x.id} className={`block cursor-pointer rounded-xl border bg-white px-3 py-2.5 ${p.pago === x.id ? "border-[#0b0b0c] ring-1 ring-[#0b0b0c]" : "border-black/15"}`}>
                          <input type="radio" name="pago" className="sr-only" checked={p.pago === x.id} onChange={() => p.onPago(x.id)} />
                          <span className="block text-sm font-bold">{x.titulo}</span>
                          {p.pago === x.id && <span className="mt-0.5 block text-xs leading-snug text-[#5c5c58]">{x.ayuda}</span>}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  <div className="grid grid-cols-2 gap-2">
                    <input value={p.nombre} onChange={(e) => p.onNombre(e.target.value)} placeholder="Tu nombre" autoComplete="off" aria-label="Tu nombre" className="h-11 rounded-xl border border-black/20 bg-white px-3 text-sm outline-none focus:border-[#0b0b0c]" />
                    <input value={p.ciudad} onChange={(e) => p.onCiudad(e.target.value)} placeholder="Ciudad" autoComplete="off" aria-label="Ciudad" className="h-11 rounded-xl border border-black/20 bg-white px-3 text-sm outline-none focus:border-[#0b0b0c]" />
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {p.paso < 2 && p.lineas.length > 0 && (
          <div className="border-t border-black/10 bg-white px-5 pb-5 pt-4">
            <div className="space-y-1 text-sm">
              <div className="flex justify-between text-[#5c5c58]"><span>Subtotal ({p.unidades} {p.unidades === 1 ? "prenda" : "prendas"})</span><span className="tabular-nums">{pesos(p.subtotal)}</span></div>
              {p.mayorista ? (
                <div className="flex items-center justify-between font-semibold text-[var(--acento-oscuro)]">
                  <span className="inline-flex items-center gap-1"><Check className="size-4" strokeWidth={2.8} />Precio mayorista aplicado</span>
                  <span className="tabular-nums">− {pesos(p.subtotal - p.total)}</span>
                </div>
              ) : (
                <p className="text-xs text-[#5c5c58]">Sumá {p.config.umbral - p.unidades} {p.config.umbral - p.unidades === 1 ? "prenda más" : "prendas más"} y se aplica el precio mayorista.</p>
              )}
              <div className="flex items-end justify-between pt-1">
                <span className="text-sm text-[#5c5c58]">Total</span>
                <span className="text-2xl font-extrabold leading-none tabular-nums">{pesos(p.total)}</span>
              </div>
            </div>
            {p.paso === 0 ? (
              <button type="button" onClick={() => p.onPaso(1)} className="mt-4 inline-flex h-12 w-full cursor-pointer items-center justify-center rounded-full bg-[#0b0b0c] text-sm font-bold text-white transition-transform active:scale-[0.98]">
                Continuar
              </button>
            ) : (
              <>
                <button type="button" onClick={p.onEnviar} disabled={!puedeEnviar} className="mt-4 inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#0b0b0c] text-sm font-bold text-white transition-transform active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-black/25">
                  Enviar pedido por WhatsApp <ArrowRight className="size-4" strokeWidth={2.6} />
                </button>
                <div className="mt-2 flex items-center justify-between">
                  <button type="button" onClick={() => p.onPaso(0)} className="cursor-pointer text-xs font-semibold text-[#5c5c58] underline underline-offset-2">Volver al carrito</button>
                  {!puedeEnviar && <span className="text-xs text-[#5c5c58]">Escribí tu nombre para enviar.</span>}
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </dialog>
  );
}
