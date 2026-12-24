"use client";

import { useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { ArrowUpRight } from "lucide-react";

/* Caso real en la portada, justo después de la escena de tiendas: colores de la marca EMY, no los de DeployUY. */
export function CasoEmyPortada() {
  const ref = useRef<HTMLElement>(null);
  const quieto = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const k = quieto ? 0 : 1;
  const x = useTransform(scrollYProgress, [0, 1], [`${9 * k}vw`, `${-9 * k}vw`]);
  const y = useTransform(scrollYProgress, [0, 1], [130 * k, -110 * k]);
  const rotate = useTransform(scrollYProgress, [0, 0.5, 1], [6 + 8 * k, 6, 6 - 8 * k]);
  return (
    <section ref={ref} aria-labelledby="emy-titulo" className="relative overflow-hidden bg-[#f58174] text-[#2a1e1b]">
      <motion.span style={{ x }} aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-[7vw] block select-none text-center text-[54vw] font-black italic leading-[0.8] tracking-[-0.06em] text-[#faf6f1] [font-family:var(--font-grot),sans-serif] lg:top-1/2 lg:-translate-y-1/2 lg:text-[47vw]">
        EMY
      </motion.span>
      <div className="relative mx-auto grid max-w-6xl px-5 pb-[calc(clamp(2.5rem,8vw,7rem)+3rem)] pt-20 sm:px-8 lg:min-h-[100svh] lg:grid-cols-[1fr_24rem] lg:items-center lg:gap-16 lg:pt-24">
        <motion.div style={{ y, rotate }} className="mx-auto w-[58vw] max-w-[21rem] overflow-hidden rounded-[2.4rem] border-[7px] border-[#1c1c1c] shadow-[0_50px_80px_-30px_rgba(90,20,10,0.75)] lg:order-2 lg:w-full lg:max-w-none lg:rounded-[3rem] lg:border-[9px]">
          <Image src="/img/emy-movil-home.webp" alt="Portada de la tienda online de EMY Indumentaria en celular" width={780} height={1688} sizes="(min-width: 1024px) 24rem, 58vw" className="h-auto w-full" />
        </motion.div>
        <div className="mt-8 rounded-[1.6rem] bg-[#faf6f1] p-6 sm:p-9 lg:mt-0 lg:max-w-[27rem] lg:rounded-[2rem]">
          <p className="font-body text-sm font-semibold text-[#c13b35]">Caso real</p>
          <h2 id="emy-titulo" className="mt-2 font-body !text-[2rem] font-extrabold normal-case !leading-[1] tracking-[-0.04em] sm:!text-[2.8rem]">EMY Indumentaria ya tiene su tienda</h2>
          <p className="mt-4 font-body text-sm leading-relaxed sm:text-base">Catálogo con colores y stock, pago por Mercado Pago y un panel donde la dueña carga productos, fotos y pedidos.</p>
          <div className="mt-6 flex flex-wrap gap-2.5">
            <a href="https://emyindumentaria.com" target="_blank" rel="noopener" className="inline-flex items-center gap-2 rounded-full bg-[#2a1e1b] px-5 py-3 font-body text-sm font-bold text-[#faf6f1] transition-transform duration-200 active:scale-[0.97]">
              Entrar a la tienda
              <ArrowUpRight className="size-4" strokeWidth={2.5} />
            </a>
            <Link href="/casos/emy" className="inline-flex items-center rounded-full border border-[#2a1e1b]/35 px-5 py-3 font-body text-sm font-bold transition-colors duration-200 hover:border-[#2a1e1b]">Ver el caso</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
