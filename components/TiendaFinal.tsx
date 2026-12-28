import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { motion } from "framer-motion";
import { ArrowRight, CreditCard, ShoppingBag, Truck } from "lucide-react";
import css from "./TiendaApp.module.css";

/** La tienda como la ve el comprador: pantalla completa, sin nada de DeployUY salvo la barra de abajo. */
export function TiendaFinal({ tienda, fondo, tinta, producto, wa, enCarro, onVer, onCarro, onVolver, children }: { tienda: string; fondo: string; tinta: string; producto: { nombre: string; precio: string; foto: string; alto: number }; wa: string; enCarro: number; onVer: () => void; onCarro: () => void; onVolver: () => void; children: ReactNode }) {
  const caja = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const antes = document.activeElement as HTMLElement | null;
    caja.current?.focus({ preventScroll: true });
    return () => antes?.focus({ preventScroll: true });
  }, []);
  return (
    <motion.div ref={caja} tabIndex={-1} role="dialog" aria-modal="true" aria-label={`${tienda}, tienda de muestra`} data-quieto className={`${css.final}`} initial={{ clipPath: "inset(24% 6% 34% 6% round 4px)", opacity: 0 }} animate={{ clipPath: "inset(0% 0% 0% 0% round 0px)", opacity: 1 }} exit={{ clipPath: "inset(24% 6% 34% 6% round 4px)", opacity: 0, pointerEvents: "none" }} transition={{ duration: 0.5, ease: [0.3, 0.8, 0.2, 1] }}>
      <header className="sticky top-0 z-10 flex h-16 items-center justify-between bg-white px-5">
        <p className="min-w-0 font-bold leading-tight tracking-[-0.03em]" style={{ fontSize: tienda.length > 18 ? "1.1rem" : "1.5rem", overflowWrap: "anywhere" }}>{tienda}</p>
        <button type="button" onClick={onCarro} disabled={!enCarro} aria-label={`Carrito, ${enCarro} productos`} className="relative -mr-2 grid h-11 w-11 place-items-center">
          <ShoppingBag className="h-6 w-6" />
          {enCarro > 0 && <b key={enCarro} className={`${css.cambia} absolute right-0 top-0 grid h-5 min-w-5 place-items-center rounded-full px-1 text-[11px]`} style={{ background: fondo, color: tinta }}>{enCarro}</b>}
        </button>
      </header>

      <div className={css.portada} style={{ background: fondo, color: tinta }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/img/tienda3d/nicho.webp" alt="" className={css.vidriera} />
        <motion.div initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 160, damping: 20, delay: 0.25 }} className={css.principal}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={producto.foto} alt={producto.nombre} style={{ "--alto": producto.alto } as CSSProperties} />
        </motion.div>
        <motion.button type="button" onClick={onVer} initial={{ y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.4, duration: 0.35 }} className="absolute inset-x-5 bottom-5 mx-auto flex max-w-md min-h-16 items-center justify-between gap-3 rounded-[4px] bg-white px-4 text-left text-[#170a03]">
          <span className="min-w-0 leading-tight"><b className="block truncate text-[17px]">{producto.nombre}</b><b className="tabular-nums">{producto.precio}</b></span>
          <span className="flex shrink-0 items-center gap-1.5 font-bold">Comprar <ArrowRight className="h-4 w-4" /></span>
        </motion.button>
      </div>

      <div className="mx-auto max-w-3xl px-5 pb-10 pt-8">{children}</div>

      <footer className="px-5 pb-32 pt-9" style={{ background: fondo, color: tinta }}>
        <div className="mx-auto grid max-w-3xl grid-cols-[minmax(0,1fr)] gap-4 text-base font-semibold">
          <p className={css.titulo} style={{ fontSize: tienda.length > 14 ? "1.5rem" : "2.2rem", overflowWrap: "anywhere" }}>{tienda}</p>
          <p className="flex items-center gap-3"><Truck className="h-5 w-5" /> Envío o retiro en el local</p>
          <p className="flex items-center gap-3"><CreditCard className="h-5 w-5" /> Mercado Pago, tarjeta o transferencia</p>
        </div>
      </footer>

      <div className={css.salida}>
        <div className="mx-auto flex w-full max-w-md gap-2">
        <button type="button" onClick={onVolver} className="min-h-12 flex-1 rounded-[4px] font-bold">Volver a editar</button>
        <a href={wa} target="_blank" rel="noopener" className="flex min-h-12 flex-[1.2] items-center justify-center gap-2 rounded-[4px] bg-[#ff5c1a] font-bold">Quiero esta <ArrowRight className="h-4 w-4" /></a>
        </div>
      </div>
    </motion.div>
  );
}
