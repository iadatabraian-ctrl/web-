"use client";

import { useEffect, useRef, useState } from "react";

/* Teléfono con el chat de WhatsApp del dueño. Los mensajes aparecen de a uno, como llegarían. */
export function ChatDueno({ texto, reserva, marca, logo, numero }: { texto: string; reserva: string; marca: string; logo: string; numero: number }) {
  const [paso, setPaso] = useState(1);
  const [decision, setDecision] = useState<null | "ok" | "sin">(null);
  const [cierre, setCierre] = useState(false);
  const cuerpo = useRef<HTMLDivElement>(null);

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
    const el = cuerpo.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [paso, decision, cierre]);

  return (
    <div className="mx-auto w-full max-w-[320px] rounded-[30px] border-[7px] border-[#0b0b0b] bg-[#0b0b0b] shadow-[0_30px_60px_-30px_rgba(0,0,0,.8)]">
      <div className="flex items-center gap-2.5 rounded-t-[22px] bg-[#075e54] px-3.5 py-3 text-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logo} alt="" className="size-8 rounded-full" />
        <div className="leading-tight">
          <p className="text-sm font-semibold">{marca} · pedidos</p>
          <p className="text-[11px] text-white/70">en línea</p>
        </div>
      </div>
      <div ref={cuerpo} className="h-[430px] space-y-2 overflow-y-auto rounded-b-[22px] bg-[#ece5dd] p-3 text-[13px] text-[#111]" aria-live="polite">
        <Burbuja lado="entra">{texto}</Burbuja>
        {paso >= 2 && <Burbuja lado="entra" etiqueta="Asistente de la tienda">{reserva}</Burbuja>}
        {paso >= 3 && !decision && (
          <div className="flex flex-wrap justify-end gap-2 pt-1">
            <button type="button" onClick={() => setDecision("ok")} className="cursor-pointer rounded-full bg-[#075e54] px-3.5 py-2 text-xs font-bold text-white transition-transform active:scale-95">Confirmar pedido</button>
            <button type="button" onClick={() => setDecision("sin")} className="cursor-pointer rounded-full border border-[#075e54] px-3.5 py-2 text-xs font-bold text-[#075e54] transition-transform active:scale-95">Sin stock</button>
          </div>
        )}
        {decision === "ok" && <Burbuja lado="sale">Confirmado. Te avisamos cuando salga el envío.</Burbuja>}
        {decision === "sin" && <Burbuja lado="sale">Ese talle se agotó. ¿Te sirve otro?</Burbuja>}
        {cierre && <Burbuja lado="entra" etiqueta="Asistente de la tienda">{decision === "ok" ? `Pedido #${numero} · estado: confirmado` : `Pedido #${numero} · estado: esperando respuesta del cliente`}</Burbuja>}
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
