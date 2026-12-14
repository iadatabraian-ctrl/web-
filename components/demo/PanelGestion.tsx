"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Check, LogOut, Minus, Plus, RotateCcw, Store, Truck } from "lucide-react";
import {
  aplicarAjustes,
  guardarAjustes,
  guardarPedidos,
  guardarSesion,
  leerAjustes,
  leerPedidos,
  leerSesion,
  pedidosEjemplo,
  reiniciar,
  tomarCola,
  type Ajustes,
  type Estado,
  type PedidoPanel,
} from "@/lib/demo-panel";
import { pesos, type TiendaConfig } from "@/lib/demo-tienda";

/* Demo del panel de gestión (/demo/<cliente>/panel). Datos de ejemplo guardados solo en este navegador:
   los pedidos que se arman en la tienda demo aparecen acá, y el stock y los precios que se editan acá se ven en la tienda. */

const ESTADOS: Record<Estado, { etiqueta: string; chip: string }> = {
  pendiente: { etiqueta: "Para confirmar", chip: "bg-amber-100 text-amber-900" },
  confirmado: { etiqueta: "Confirmado", chip: "bg-sky-100 text-sky-900" },
  enviado: { etiqueta: "Enviado", chip: "bg-violet-100 text-violet-900" },
  entregado: { etiqueta: "Entregado", chip: "bg-emerald-100 text-emerald-900" },
  cancelado: { etiqueta: "Cancelado", chip: "bg-neutral-200 text-neutral-700" },
};
const SIGUIENTE: Partial<Record<Estado, { a: Estado; texto: string }>> = {
  pendiente: { a: "confirmado", texto: "Confirmar pedido" },
  confirmado: { a: "enviado", texto: "Marcar como enviado" },
  enviado: { a: "entregado", texto: "Marcar como entregado" },
};
const FILTROS: (Estado | "todos")[] = ["todos", "pendiente", "confirmado", "enviado", "entregado", "cancelado"];

function hace(ms: number, ahora: number) {
  const m = Math.max(1, Math.round((ahora - ms) / 60_000));
  if (m < 60) return `hace ${m} min`;
  const h = Math.round(m / 60);
  if (h < 24) return `hace ${h} h`;
  const d = Math.round(h / 24);
  return `hace ${d} ${d === 1 ? "día" : "días"}`;
}

export function PanelGestion({ config }: { config: TiendaConfig }) {
  const slug = config.slug;
  const [listo, setListo] = useState(false);
  const [sesion, setSesion] = useState(false);
  const [pedidos, setPedidos] = useState<PedidoPanel[]>([]);
  const [ajustes, setAjustes] = useState<Ajustes>({});
  const [vista, setVista] = useState<"pedidos" | "stock">("pedidos");
  const [filtro, setFiltro] = useState<Estado | "todos">("todos");
  const [aviso, setAviso] = useState<string | null>(null);
  const [ahora, setAhora] = useState(0);

  useEffect(() => {
    const base = leerPedidos(slug) ?? pedidosEjemplo(config);
    const nuevos = tomarCola(slug);
    const todos = [...nuevos, ...base].sort((a, b) => b.numero - a.numero);
    guardarPedidos(slug, todos);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- los datos viven en localStorage: se leen recién al montar en el navegador
    setPedidos(todos);
    setAjustes(leerAjustes(slug));
    setSesion(leerSesion(slug));
    setAhora(Date.now());
    setListo(true);
    if (nuevos.length) setAviso(nuevos.length === 1 ? `Llegó el pedido #${nuevos[0].numero} desde la tienda` : `Llegaron ${nuevos.length} pedidos desde la tienda`);
  }, [slug, config]);

  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), 3200);
    return () => clearTimeout(t);
  }, [aviso]);

  const productos = useMemo(() => aplicarAjustes(config.productos, ajustes), [config.productos, ajustes]);
  const porId = useMemo(() => new Map(productos.map((p) => [p.id, p])), [productos]);

  const cambiarPedido = (numero: number, f: (p: PedidoPanel) => PedidoPanel, mensaje: string) => {
    setPedidos((prev) => {
      const sig = prev.map((p) => (p.numero === numero ? f(p) : p));
      guardarPedidos(slug, sig);
      return sig;
    });
    setAviso(mensaje);
  };
  const mover = (p: PedidoPanel, a: Estado, mensaje: string) => cambiarPedido(p.numero, (x) => ({ ...x, estado: a }), mensaje);

  const editar = (id: string, f: (a: Ajustes[string]) => Ajustes[string]) =>
    setAjustes((prev) => {
      const sig = { ...prev, [id]: f(prev[id] ?? {}) };
      guardarAjustes(slug, sig);
      return sig;
    });

  const cuenta = (e: Estado | "todos") => (e === "todos" ? pedidos.length : pedidos.filter((p) => p.estado === e).length);
  const porConfirmar = cuenta("pendiente");
  const visibles = pedidos.filter((p) => filtro === "todos" || p.estado === filtro);

  const salir = () => {
    guardarSesion(slug, false);
    setSesion(false);
  };

  if (!listo) return <div className="min-h-svh bg-[#f3f3f1]" />;

  if (!sesion) {
    return (
      <div className="grid min-h-svh place-items-center bg-[#f3f3f1] px-4 text-[#0b0b0c]" style={{ "--acento": config.acento, "--acento-oscuro": config.acentoOscuro } as React.CSSProperties}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            guardarSesion(slug, true);
            setSesion(true);
          }}
          className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-[0_20px_50px_-24px_rgba(0,0,0,.35)]"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={config.logo} alt="" width={56} height={56} className="size-14 rounded-full" />
          <h1 className="mt-4 text-2xl font-extrabold tracking-tight">Panel de {config.marca}</h1>
          <p className="mt-1 text-sm text-[#5c5c58]">Acá ves los pedidos y manejás el stock. Es una demo: entra cualquier dato.</p>
          <label className="mt-5 block text-xs font-bold uppercase tracking-wide text-[#5c5c58]">
            Usuario
            <input defaultValue="dueño" autoComplete="off" className="mt-1 h-12 w-full rounded-xl border border-black/15 px-3 text-base font-normal normal-case tracking-normal outline-none focus:border-[#0b0b0c]" />
          </label>
          <label className="mt-3 block text-xs font-bold uppercase tracking-wide text-[#5c5c58]">
            Contraseña
            <input type="password" defaultValue="demo1234" autoComplete="off" className="mt-1 h-12 w-full rounded-xl border border-black/15 px-3 text-base font-normal normal-case tracking-normal outline-none focus:border-[#0b0b0c]" />
          </label>
          <button type="submit" className="mt-5 inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#0b0b0c] text-sm font-bold text-white transition-transform active:scale-[0.98]">
            Entrar <ArrowRight className="size-4" strokeWidth={2.6} />
          </button>
          <Link href={`/demo/${slug}`} className="mt-4 block text-center text-xs font-semibold text-[#5c5c58] underline underline-offset-2">Ver la tienda</Link>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-svh bg-[#f3f3f1] pb-16 text-[#0b0b0c]" style={{ "--acento": config.acento, "--acento-oscuro": config.acentoOscuro } as React.CSSProperties}>
      <header className="sticky top-0 z-20 border-b border-black/10 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-2.5">
          <div className="flex min-w-0 items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={config.logo} alt="" width={40} height={40} className="size-10 rounded-full" />
            <div className="min-w-0 leading-tight">
              <p className="truncate text-sm font-extrabold">Panel · {config.marca}</p>
              <p className="text-[11px] text-[#5c5c58]">Demo con datos de ejemplo</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <Link href={`/demo/${slug}`} className="inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-xs font-bold hover:bg-black/5">
              <Store className="size-4" strokeWidth={2.2} /> Tienda
            </Link>
            <button type="button" onClick={salir} aria-label="Salir" className="grid size-10 cursor-pointer place-items-center rounded-full hover:bg-black/5">
              <LogOut className="size-4" strokeWidth={2.2} />
            </button>
          </div>
        </div>
        <div className="mx-auto flex max-w-3xl gap-1 px-4 pb-2" role="tablist" aria-label="Secciones">
          {(["pedidos", "stock"] as const).map((v) => (
            <button
              key={v}
              type="button"
              role="tab"
              aria-selected={vista === v}
              onClick={() => setVista(v)}
              className={`h-10 flex-1 cursor-pointer rounded-full text-sm font-bold transition-colors ${vista === v ? "bg-[#0b0b0c] text-white" : "text-[#5c5c58] hover:bg-black/5"}`}
            >
              {v === "pedidos" ? `Pedidos${porConfirmar ? ` (${porConfirmar})` : ""}` : "Stock y precios"}
            </button>
          ))}
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 pt-5">
        {vista === "pedidos" ? (
          <>
            <h1 className="text-2xl font-extrabold tracking-tight">
              {porConfirmar > 0 ? `${porConfirmar} ${porConfirmar === 1 ? "pedido" : "pedidos"} para confirmar` : "Todo al día"}
            </h1>
            <p className="mt-1 text-sm text-[#5c5c58]">Cada pedido muestra qué prenda, qué talle y cuánto cobrar. Un botón por paso.</p>

            <div className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1" role="group" aria-label="Filtrar por estado">
              {FILTROS.map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFiltro(f)}
                  aria-pressed={filtro === f}
                  className={`h-9 shrink-0 cursor-pointer rounded-full border px-3.5 text-xs font-bold transition-colors ${filtro === f ? "border-[#0b0b0c] bg-[#0b0b0c] text-white" : "border-black/15 bg-white text-[#0b0b0c] hover:bg-black/5"}`}
                >
                  {f === "todos" ? "Todos" : ESTADOS[f].etiqueta} · {cuenta(f)}
                </button>
              ))}
            </div>

            <ul className="mt-4 space-y-4">
              {visibles.length === 0 && <li className="rounded-2xl bg-white p-8 text-center text-sm text-[#5c5c58]">No hay pedidos en este estado.</li>}
              {visibles.map((p) => {
                const sig = SIGUIENTE[p.estado];
                const pago = config.pagos.find((x) => x.id === p.pago);
                const envio = config.envios.find((x) => x.id === p.envio);
                return (
                  <li key={p.numero} className="overflow-hidden rounded-3xl bg-white shadow-[0_8px_30px_-20px_rgba(0,0,0,.35)]">
                    <div className="flex items-start justify-between gap-3 p-4 pb-3">
                      <div className="min-w-0">
                        <p className="text-lg font-extrabold leading-tight">Pedido #{p.numero}</p>
                        <p className="mt-0.5 text-sm text-[#5c5c58]">{p.cliente} · {p.ciudad}</p>
                        <p className="text-xs text-[#5c5c58]">{hace(p.creado, ahora)}</p>
                      </div>
                      <span className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-extrabold ${ESTADOS[p.estado].chip}`}>{ESTADOS[p.estado].etiqueta}</span>
                    </div>

                    <div className="flex flex-wrap gap-2 px-4 pb-3 text-xs font-semibold">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f3f3f1] px-3 py-1.5">
                        {p.envio === "envio" ? <Truck className="size-3.5" strokeWidth={2.2} /> : <Store className="size-3.5" strokeWidth={2.2} />}
                        {envio?.titulo}
                      </span>
                      <span className="rounded-full bg-[#f3f3f1] px-3 py-1.5">{pago?.titulo}</span>
                      {p.pagado ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1.5 text-emerald-900"><Check className="size-3.5" strokeWidth={3} />Pago recibido</span>
                      ) : p.estado !== "cancelado" ? (
                        <button
                          type="button"
                          onClick={() => cambiarPedido(p.numero, (x) => ({ ...x, pagado: true }), `Pago del #${p.numero} marcado como recibido`)}
                          className="cursor-pointer rounded-full bg-amber-100 px-3 py-1.5 text-amber-900 transition-transform active:scale-95"
                        >
                          Pago a verificar · tocá si ya llegó
                        </button>
                      ) : null}
                    </div>

                    <ul className="divide-y divide-black/5 border-y border-black/5">
                      {p.lineas.map((l) => {
                        const pr = porId.get(l.id);
                        if (!pr) return null;
                        return (
                          <li key={`${l.id}-${l.t}`} className="flex items-center gap-3 px-4 py-3">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={pr.foto} alt="" className="aspect-[3/4] w-16 shrink-0 rounded-xl object-cover" />
                            <div className="min-w-0 flex-1">
                              <p className="text-[15px] font-semibold leading-snug">{pr.nombre}</p>
                              <p className="mt-0.5 text-sm text-[#5c5c58]">Talle {l.t} · x{l.q}</p>
                            </div>
                            <p className="text-sm font-semibold tabular-nums">{pesos(pr.precio * l.q)}</p>
                          </li>
                        );
                      })}
                    </ul>

                    <div className="flex items-end justify-between gap-3 px-4 pt-3">
                      <div>
                        <p className="text-xs text-[#5c5c58]">Total a cobrar</p>
                        {p.mayorista && <p className="mt-0.5 inline-flex items-center gap-1 text-xs font-bold text-[var(--acento-oscuro)]"><Check className="size-3.5" strokeWidth={3} />Precio mayorista aplicado</p>}
                      </div>
                      <p className="text-2xl font-extrabold leading-none tabular-nums">{pesos(p.total)}</p>
                    </div>

                    <div className="flex flex-col gap-2 p-4">
                      {sig && (
                        <button
                          type="button"
                          onClick={() => mover(p, sig.a, `Pedido #${p.numero}: ${ESTADOS[sig.a].etiqueta.toLowerCase()}`)}
                          className="inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#0b0b0c] text-sm font-bold text-white transition-transform active:scale-[0.98]"
                        >
                          {sig.texto} <ArrowRight className="size-4" strokeWidth={2.6} />
                        </button>
                      )}
                      {(p.estado === "pendiente" || p.estado === "confirmado") && (
                        <button
                          type="button"
                          onClick={() => mover(p, "cancelado", `Pedido #${p.numero} cancelado. Se avisa al cliente.`)}
                          className="h-10 cursor-pointer rounded-full text-sm font-semibold text-[#5c5c58] underline underline-offset-2 hover:text-[#0b0b0c]"
                        >
                          Sin stock / cancelar
                        </button>
                      )}
                      {p.estado === "cancelado" && (
                        <button
                          type="button"
                          onClick={() => mover(p, "pendiente", `Pedido #${p.numero} reabierto`)}
                          className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-full border border-black/20 text-sm font-bold transition-colors hover:bg-black/5"
                        >
                          <RotateCcw className="size-4" strokeWidth={2.4} /> Reabrir
                        </button>
                      )}
                      {p.estado === "entregado" && <p className="text-center text-sm font-semibold text-emerald-800">Pedido cerrado</p>}
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        ) : (
          <>
            <h1 className="text-2xl font-extrabold tracking-tight">Stock y precios</h1>
            <p className="mt-1 text-sm text-[#5c5c58]">Lo que cambies acá se ve en la tienda. Probalo: bajá un talle a 0 y abrí la tienda.</p>
            <ul className="mt-4 space-y-3">
              {productos.map((p) => (
                <li key={p.id} className="rounded-3xl bg-white p-4 shadow-[0_8px_30px_-20px_rgba(0,0,0,.35)]">
                  <div className="flex items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.foto} alt="" className="size-16 shrink-0 rounded-xl object-cover" />
                    <div className="min-w-0 flex-1">
                      <p className="text-[15px] font-semibold leading-snug">{p.nombre}</p>
                      <label className="mt-1 flex items-center gap-2 text-xs font-bold text-[#5c5c58]">
                        Precio $
                        <input
                          type="number"
                          inputMode="numeric"
                          min={0}
                          value={p.precio}
                          onChange={(e) => editar(p.id, (a) => ({ ...a, precio: Math.max(0, Number(e.target.value) || 0) }))}
                          className="h-9 w-28 rounded-lg border border-black/15 px-2 text-sm font-bold tabular-nums text-[#0b0b0c] outline-none focus:border-[#0b0b0c]"
                        />
                      </label>
                    </div>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {Object.keys(p.stock).map((t) => {
                      const n = p.stock[t];
                      const poner = (v: number) => editar(p.id, (a) => ({ ...a, stock: { ...(a.stock ?? {}), [t]: Math.max(0, v) } }));
                      return (
                        <div key={t} className={`rounded-xl border px-2.5 py-2 ${n === 0 ? "border-red-200 bg-red-50" : n <= 3 ? "border-amber-200 bg-amber-50" : "border-black/10"}`}>
                          <div className="flex items-center justify-between text-xs font-bold">
                            <span>Talle {t}</span>
                            <span className={n === 0 ? "text-red-700" : n <= 3 ? "text-amber-800" : "text-[#5c5c58]"}>{n === 0 ? "Agotado" : n <= 3 ? "Poco" : "Hay"}</span>
                          </div>
                          <div className="mt-1.5 flex items-center justify-between">
                            <button type="button" aria-label={`Bajar stock talle ${t}`} onClick={() => poner(n - 1)} disabled={n === 0} className="grid size-9 cursor-pointer place-items-center rounded-full border border-black/15 bg-white disabled:cursor-not-allowed disabled:opacity-35"><Minus className="size-4" strokeWidth={2.4} /></button>
                            <span className="text-base font-extrabold tabular-nums" aria-live="polite">{n}</span>
                            <button type="button" aria-label={`Subir stock talle ${t}`} onClick={() => poner(n + 1)} className="grid size-9 cursor-pointer place-items-center rounded-full border border-black/15 bg-white"><Plus className="size-4" strokeWidth={2.4} /></button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}

        <div className="mt-10 text-center">
          <button
            type="button"
            onClick={() => {
              reiniciar(slug);
              guardarSesion(slug, true);
              const base = pedidosEjemplo(config);
              guardarPedidos(slug, base);
              setPedidos(base);
              setAjustes({});
              setFiltro("todos");
              setAviso("Demo reiniciada");
            }}
            className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full px-4 text-xs font-semibold text-[#5c5c58] underline underline-offset-2 hover:text-[#0b0b0c]"
          >
            <RotateCcw className="size-3.5" strokeWidth={2.4} /> Reiniciar demo
          </button>
        </div>
      </main>

      <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-5 z-30 mx-auto flex max-w-md justify-center">
        {aviso && <p className="demo-pop rounded-full bg-[#0b0b0c] px-5 py-3 text-sm font-semibold text-white shadow-lg">{aviso}</p>}
      </div>
    </div>
  );
}
