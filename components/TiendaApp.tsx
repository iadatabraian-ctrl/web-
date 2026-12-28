"use client";

import { useRef, useState } from "react";
import { ArrowRight, Check, MessageCircle, ShoppingBag, Tag } from "lucide-react";

/* Tiendas online en el teléfono: tres pantallas con menú abajo, como las demos. Las tres están siempre en la página
   (para los buscadores); solo se muestra una. */

const TABS = [
  { id: "hoy", nombre: "Tu día", icono: MessageCircle },
  { id: "probar", nombre: "Probala", icono: ShoppingBag },
  { id: "precio", nombre: "Precio", icono: Tag },
] as const;
type Tab = (typeof TABS)[number]["id"];

// Cupos al precio de lanzamiento que siguen libres. Bajarlo cuando se cierre un cliente.
const CUPOS = 8;

const BOTON = "flex min-h-14 w-full items-center justify-center gap-2 rounded-full px-6 font-body text-[15px] font-bold transition-transform duration-150 active:scale-[0.97]";
const TITULO = "font-impact text-[2.35rem] font-black uppercase not-italic leading-[0.95] [font-stretch:80%] sm:text-6xl";
const PANTALLA = "mx-auto flex w-full max-w-md flex-col gap-5 motion-safe:animate-[tienda-entra_.35s_ease-out]";

export function TiendaApp({ titulo, wa }: { titulo: string; wa: string }) {
  const [tab, setTab] = useState<Tab>("hoy");
  const arriba = useRef<HTMLDivElement>(null);
  const ir = (t: Tab) => {
    setTab(t);
    arriba.current?.scrollIntoView({ block: "start" });
  };

  return (
    <div ref={arriba} className="min-h-[100svh] bg-white px-5 pb-28 pt-[5rem] text-[#0a0a0a] sm:pt-32">
      <style>{`@keyframes tienda-entra{from{opacity:0;transform:translateY(14px)}}`}</style>
      <h1 className="mx-auto mb-3 max-w-md font-body text-xs font-bold uppercase tracking-[0.08em] text-[#c2410c]">{titulo}</h1>

      <section id="t-hoy" hidden={tab !== "hoy"} className={tab === "hoy" ? PANTALLA : ""}>
        <p className={TITULO}>Dejá de contestar «precio» y «talle» todo el día</p>
        <div aria-hidden="true" className="flex flex-col gap-2 font-body text-sm">
          {["Hola! precio?", "Tenés talle M?", "Y en negro queda?"].map((m, i) => (
            <span key={m} style={{ animationDelay: `${0.25 + i * 0.35}s` }} className="w-fit rounded-2xl rounded-bl-sm bg-neutral-100 px-4 py-2 motion-safe:animate-[tienda-entra_.35s_ease-out_both]">{m}</span>
          ))}
          <span style={{ animationDelay: "1.4s" }} className="ml-auto w-fit rounded-2xl rounded-br-sm bg-[#ff5c1a] px-4 py-2 font-bold text-[#170a03] motion-safe:animate-[tienda-entra_.35s_ease-out_both]">Pedido nuevo · talle M · pagado</span>
        </div>
        <p className="font-body text-base leading-relaxed text-neutral-700">Tu cliente ve el precio y los talles que quedan, compra, y vos recibís el pedido ordenado.</p>
        <button type="button" onClick={() => ir("probar")} className={`${BOTON} bg-[#ff5c1a] text-[#170a03]`}>Probá una tienda <ArrowRight className="h-4 w-4" /></button>
      </section>

      <section id="t-probar" hidden={tab !== "probar"} className={tab === "probar" ? PANTALLA : ""}>
        <h2 className={TITULO}>Comprá como tu cliente</h2>
        <a href="/demo/casa-lima?hola" className="grid grid-cols-2 gap-1 rounded-[1.75rem] bg-[#f3e4da] p-3 transition-transform active:scale-[0.98]" aria-label="Abrir la tienda de muestra">
          {["campera", "cartera", "jean", "zapa"].map((n) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={n} src={`/demo-app/probador/img/${n}.webp`} alt="" loading="lazy" className="h-20 w-full object-contain drop-shadow-lg" />
          ))}
        </a>
        <p className="font-body text-base leading-relaxed text-neutral-700">Es una tienda de muestra: elegí, combiná y hacé un pedido. No se cobra nada. Después mirá cómo le llega al dueño.</p>
        <a href="/demo/casa-lima?hola" className={`${BOTON} bg-[#ff5c1a] text-[#170a03]`}>Abrir la tienda <ArrowRight className="h-4 w-4" /></a>
        <a href="/demo/casa-lima/panel?guia" className={`${BOTON} border-2 border-[#0a0a0a]`}>Ver cómo llegan los pedidos</a>
      </section>

      <section id="t-precio" hidden={tab !== "precio"} className={tab === "precio" ? PANTALLA : ""}>
        <h2 className={TITULO}>Tu tienda, con tu marca</h2>
        <div className="rounded-[1.75rem] bg-[#0a0a0a] p-6 text-white">
          <p className="font-body text-xs font-bold uppercase tracking-[0.1em] text-[#ff8a50]">Precio de lanzamiento · quedan {CUPOS} de 10 cupos</p>
          <p className="mt-2 font-impact text-6xl font-black not-italic [font-stretch:80%]">$12.000</p>
          <p className="font-body text-sm text-white/80">más $1.000 por año · entrega en hasta 20 días</p>
          <ul className="mt-5 flex flex-col gap-2.5 font-body text-[15px]">
            {["Tus productos con talles y stock", "Cobro con Mercado Pago o transferencia", "Panel de pedidos en tu celular", "30 días de garantía"].map((x) => (
              <li key={x} className="flex gap-2.5"><Check className="mt-0.5 h-4 w-4 shrink-0 text-[#ff8a50]" strokeWidth={3} />{x}</li>
            ))}
          </ul>
        </div>
        <a href={wa} target="_blank" rel="noopener" className={`${BOTON} bg-[#ff5c1a] text-[#170a03]`}>Consultar por WhatsApp <ArrowRight className="h-4 w-4" /></a>
      </section>

      <nav aria-label="Secciones de tiendas online" className="fixed inset-x-0 bottom-0 z-30 border-t border-neutral-200 bg-white px-4 pb-[calc(0.6rem+env(safe-area-inset-bottom))] pt-2">
        <div className="mx-auto grid max-w-md grid-cols-3 gap-2">
          {TABS.map(({ id, nombre, icono: Icono }) => (
            <button key={id} type="button" aria-pressed={tab === id} aria-controls={`t-${id}`} onClick={() => ir(id)} className={`flex min-h-14 flex-col items-center justify-center gap-1 rounded-2xl font-body text-xs font-bold transition-colors ${tab === id ? "bg-[#ff5c1a] text-[#170a03]" : "text-neutral-600"}`}>
              <Icono className="h-5 w-5" aria-hidden="true" />
              {nombre}
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}
