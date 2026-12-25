"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { motion, useMotionValueEvent, useScroll, useSpring, useTransform, type MotionValue } from "framer-motion";
import { ArrowRight, Boxes, Check, ClipboardList, ShoppingBag, Tag, Truck } from "lucide-react";

/* Escena de tiendas online: queda fija mientras se baja y cuenta el recorrido completo en un solo celular.
   Fotos sueltas (como en Instagram) → catálogo → producto con talle → pago → el celular gira y el pedido entra al panel del negocio.
   La foto de la remera es siempre el mismo elemento: vuela al catálogo, crece en el producto y se achica en el carrito.
   Todo depende de un solo valor `p` (0 a 1, avance del scroll) y solo mueve transform y opacity.
   El celular se dibuja en 300×620 px y se escala entero según la pantalla.
   Con «menos movimiento» se muestra el catálogo quieto y los cuatro pasos en lista.
   Las fotos son de Pexels (licencia libre) y la tienda es una muestra sin marca: no representa a un cliente. */

const ANCHO = 300;
const ALTO = 620;
const W = 126;
const H = 142;

// Lugar de cada foto en el catálogo, y dónde empieza suelta (fracción de la pantalla desde el centro).
const PRENDAS = [
  { n: "remera", nombre: "Remera lisa", precio: "$ 1.290", x: 20, y: 104, a: [-0.33, -0.27], m: [-0.31, -0.33], s: 1.75, r: -9 },
  { n: "vestido", nombre: "Vestido midi", precio: "$ 2.890", x: 154, y: 104, a: [0.34, -0.25], m: [0.33, -0.3], s: 1.95, r: 8 },
  { n: "camisa", nombre: "Camisa negra", precio: "$ 1.990", x: 20, y: 270, a: [-0.41, 0.22], m: [-0.36, 0.2], s: 1.55, r: 7 },
  { n: "campera", nombre: "Campera", precio: "$ 3.490", x: 154, y: 270, a: [0.42, 0.24], m: [0.36, 0.23], s: 1.6, r: -7 },
  { n: "conjunto", nombre: "Conjunto", precio: "$ 3.190", x: 20, y: 436, a: [-0.13, 0.37], m: [-0.1, 0.37], s: 1.3, r: -4 },
  { n: "midi", nombre: "Vestido cruzado", precio: "$ 2.690", x: 154, y: 436, a: [0.12, -0.39], m: [0.04, -0.4], s: 1.2, r: 5 },
] as const;

const PASOS = [
  { palabra: "CATÁLOGO", vw: 18.5, t: "Tus productos, ordenados", d: "Fotos, precios, talles y stock en un solo lugar, con tu marca." },
  { palabra: "TALLE", vw: 31, t: "El cliente elige", d: "Ve qué talles y colores hay disponibles sin tener que preguntarte." },
  { palabra: "PAGO", vw: 36, t: "Paga como prefiere", d: "Mercado Pago, tarjeta o transferencia, desde el celular." },
  { palabra: "PANEL", vw: 24, t: "El pedido entra a tu panel", d: "Con las funciones que necesitás, ni más ni menos: pedidos, productos, stock y envíos." },
];

// Tramos de `p` en los que se ve cada paso (entra, llega, se queda, sale).
const TRAMOS = [
  [0.2, 0.26, 0.36, 0.4],
  [0.4, 0.45, 0.56, 0.6],
  [0.6, 0.65, 0.74, 0.78],
  [0.8, 0.86, 1.1, 1.2],
];

const WA = `https://wa.me/59898648853?text=${encodeURIComponent("Hola, quiero una tienda online para mi negocio")}`;

type Medidas = { vw: number; vh: number; s: number; ancha: boolean };

function medir(): Medidas {
  const vw = document.documentElement.clientWidth;
  const vh = window.innerHeight;
  const ancha = vw >= 1024;
  const s = ancha ? Math.min((vh - 130) / ALTO, 1.2) : Math.min((vh - 250) / ALTO, vw / 360, 1.1);
  return { vw, vh, s: Math.max(0.5, s), ancha };
}

export function TiendaEscena() {
  const ref = useRef<HTMLElement>(null);
  const [m, setM] = useState<Medidas>({ vw: 1280, vh: 800, s: 1, ancha: true });
  const [quieto, setQuieto] = useState(false);
  const [paso, setPaso] = useState(-1);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const suave = useSpring(scrollYProgress, { stiffness: 170, damping: 32, mass: 0.35 });
  const p = useTransform(() => (quieto ? 0.33 : suave.get()));

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const leer = () => {
      setQuieto(mq.matches);
      setM(medir());
    };
    leer();
    // En celular la barra del navegador cambia el alto al bajar: solo se vuelve a medir si cambia el ancho.
    let ancho = window.innerWidth;
    const alCambiar = () => {
      if (window.innerWidth === ancho && window.innerWidth < 1024) return;
      ancho = window.innerWidth;
      setM(medir());
    };
    mq.addEventListener("change", leer);
    window.addEventListener("resize", alCambiar);
    return () => {
      mq.removeEventListener("change", leer);
      window.removeEventListener("resize", alCambiar);
    };
  }, []);

  useMotionValueEvent(p, "change", (v) => setPaso(v < 0.2 ? -1 : v < 0.4 ? 0 : v < 0.6 ? 1 : v < 0.79 ? 2 : 3));

  const fondo = useTransform(p, [0.77, 0.86], ["#ffffff", "#ff5c1a"]);
  const giro = useTransform(p, [0, 0.24, 0.4, 0.5, 0.62, 0.7, 0.77, 0.87], [0, 0, 0, -16, 0, 14, 0, 180]);
  const inclina = useTransform(p, [0.4, 0.5, 0.62, 0.7, 0.77, 0.82, 0.87], [0, 5, 0, 4, 0, 9, 0]);
  const titulo = useTransform(p, [0, 0.1, 0.17], [1, 1, 0]);
  const tituloY = useTransform(p, [0, 0.17], [0, -70]);
  const cuerpoY = useTransform(p, [0.05, 0.22], [m.vh / m.s, 0]);

  return (
    <section
      id="tiendas"
      ref={ref}
      aria-labelledby="tiendas-titulo"
      className={`relative text-[#0a0a0a] ${quieto ? "" : "h-[520svh] lg:h-[600svh]"}`}
      style={{
        clipPath: "polygon(0 var(--cut), 100% 0, 100% 100%, 0 100%)",
        marginTop: "calc(-1 * var(--cut))",
        backgroundColor: "#ffffff",
        ["--cut" as string]: "clamp(2.5rem, 8vw, 7rem)",
      }}
    >
      <motion.div style={{ backgroundColor: fondo }} className={`${quieto ? "relative" : "sticky top-0"} h-[100svh] overflow-hidden`}>
        {/* Palabra gigante detrás del celular */}
        {PASOS.map((x, i) => (
          <Palabra key={x.palabra} p={p} tramo={TRAMOS[i]} vw={x.vw} negra={i === 3}>
            {x.palabra}
          </Palabra>
        ))}

        {/* Título de apertura */}
        <motion.div style={{ opacity: quieto ? 0 : titulo, y: tituloY }} className="absolute inset-0 z-10 flex flex-col items-center justify-center px-6 text-center">
          <h2 id="tiendas-titulo" className="font-body !text-[clamp(2.3rem,8.4vw,6.6rem)] font-extrabold uppercase !leading-[0.94] tracking-[-0.04em]">
            <span className="block">De fotos sueltas</span>
            <span className="block text-brand-accent">a tienda online.</span>
          </h2>
          <p className="mt-5 max-w-[19rem] font-body text-sm leading-snug text-[#0a0a0a]/75 sm:max-w-md sm:text-lg">
            Así es una compra en una tienda hecha por DeployUY. Seguí bajando.
          </p>
        </motion.div>

        {/* Celular */}
        <div
          aria-hidden="true"
          className="absolute left-1/2 z-20 max-lg:bottom-5 lg:top-[calc(50%+1.6rem)] lg:-translate-y-1/2"
          style={{ width: ANCHO * m.s, height: ALTO * m.s, marginLeft: (-ANCHO * m.s) / 2, perspective: 1500 }}
        >
          <div className="origin-top-left [transform-style:preserve-3d]" style={{ width: ANCHO, height: ALTO, transform: `scale(${m.s})` }}>
            <motion.div className="relative h-full w-full [transform-style:preserve-3d]" style={{ rotateY: giro, rotateX: inclina }}>
              {/* Frente: la tienda */}
              <div className="absolute inset-0 [backface-visibility:hidden]">
                <motion.div style={{ y: cuerpoY }} className="absolute inset-0 rounded-[46px] bg-[#1c1c1c] p-2 shadow-[0_50px_80px_-34px_rgba(10,10,10,0.55),inset_0_0_0_1.5px_rgba(255,255,255,0.22)]">
                  <div className="relative h-full w-full overflow-hidden rounded-[38px] bg-brand-cream text-brand-ink-on-cream">
                    <Pantallas p={p} />
                  </div>
                </motion.div>
                {PRENDAS.map((x, i) => (
                  <Foto key={x.n} i={i} p={p} m={m} />
                ))}
              </div>
              {/* Dorso: el panel del negocio */}
              <div className="absolute inset-0 rounded-[46px] bg-[#1c1c1c] p-2 shadow-[0_50px_90px_-30px_rgba(60,15,0,0.8),inset_0_0_0_1.5px_rgba(255,255,255,0.22)] [backface-visibility:hidden] [transform:rotateY(180deg)]">
                <Pedido p={p} />
              </div>
            </motion.div>
          </div>
        </div>

        {/* Texto de cada paso */}
        {!quieto && (
          <div className="absolute inset-x-6 top-[4.6rem] z-30 lg:inset-x-auto lg:bottom-[8vh] lg:left-[6vw] lg:top-auto lg:w-[21rem]">
            {PASOS.map((x, i) => (
              <Paso key={x.t} p={p} tramo={TRAMOS[i]} n={i + 1} ultimo={i === 3} activo={paso === i} t={x.t} d={x.d} />
            ))}
          </div>
        )}

        {/* Avance */}
        {!quieto && (
          <ol aria-hidden="true" className="absolute bottom-[8vh] right-[14vw] z-30 flex items-end gap-2 max-lg:hidden">
            {PASOS.map((x, i) => (
              <li key={x.t} className={`h-1 rounded-full transition-[width,background-color] duration-300 ${paso === i ? "w-12 bg-[#0a0a0a]" : "w-5 bg-[#0a0a0a]/25"}`} />
            ))}
          </ol>
        )}
      </motion.div>

      {quieto && (
        <div className="bg-white px-6 pb-16">
          <h2 className="font-body font-extrabold uppercase">De fotos sueltas a tienda online.</h2>
          <ol className="mt-6 grid gap-6 sm:grid-cols-2">
            {PASOS.map((x) => (
              <li key={x.t}>
                <p className="font-body text-lg font-bold">{x.t}</p>
                <p className="mt-1 font-body text-sm text-[#0a0a0a]/75">{x.d}</p>
              </li>
            ))}
          </ol>
          <Botones oscuro />
        </div>
      )}
    </section>
  );
}

function Palabra({ p, tramo, vw, negra, children }: { p: MotionValue<number>; tramo: number[]; vw: number; negra: boolean; children: string }) {
  const opacity = useTransform(p, tramo, [0, 1, 1, 0]);
  const x = useTransform(p, [tramo[0], Math.min(tramo[3], 1)], ["7vw", "-7vw"]);
  return (
    <motion.span
      aria-hidden="true"
      style={{ opacity, x, fontSize: `${vw}vw` }}
      className={`pointer-events-none absolute inset-x-0 flex h-0 select-none items-center justify-center whitespace-nowrap [font-family:var(--font-grot),sans-serif] font-black italic leading-none tracking-[-0.055em] max-lg:top-[58%] lg:top-[41%] ${negra ? "text-[#0a0a0a]" : "text-brand-accent"}`}
    >
      {children}
    </motion.span>
  );
}

function Foto({ i, p, m }: { i: number; p: MotionValue<number>; m: Medidas }) {
  const f = PRENDAS[i];
  const [fx, fy] = m.ancha ? f.a : f.m;
  const s0 = m.ancha ? f.s : f.s * 0.78;
  // El celular no está en el centro exacto de la pantalla: se compensa para que las fotos sueltas sí lo estén.
  const corre = m.ancha ? -26 : -(m.vh / 2 - 20 - (ALTO * m.s) / 2);
  const x0 = ANCHO / 2 + (fx * m.vw) / m.s - (W * s0) / 2;
  const y0 = ALTO / 2 + (fy * m.vh + corre) / m.s - (H * s0) / 2;
  const va = 0.05 + i * 0.012;
  const llega = 0.2 + i * 0.012;
  const heroe = i === 0;

  // La remera sigue viaje: catálogo → producto → carrito. Las demás se apagan al abrir el producto.
  const t = heroe ? [0, va, llega, 0.4, 0.46, 0.6, 0.66] : [0, va, llega];
  const x = useTransform(p, t, heroe ? [x0, x0, f.x, f.x, 8, 8, 24] : [x0, x0, f.x]);
  const y = useTransform(p, t, heroe ? [y0 + 26, y0, f.y, f.y, 62, 62, 122] : [y0 + 26, y0, f.y]);
  const scale = useTransform(p, t, heroe ? [s0, s0, 1, 1, 284 / W, 284 / W, 0.5] : [s0, s0, 1]);
  const rotate = useTransform(p, [0, va, llega], [f.r, f.r, 0]);
  const opacity = useTransform(p, heroe ? [0.99, 1] : [0.39, 0.43], heroe ? [1, 1] : [1, 0]);

  return (
    <motion.div style={{ x, y, scale, rotate, opacity, width: W, height: H }} className="absolute left-0 top-0 origin-top-left overflow-hidden rounded-[10px] bg-white shadow-[0_0_0_1px_rgba(10,10,10,0.08),0_10px_24px_-14px_rgba(10,10,10,0.5)] will-change-transform">
      <Image src={`/img/tienda/${f.n}.webp`} alt="" width={630} height={710} sizes={heroe ? "340px" : "260px"} draggable={false} className="h-full w-full object-cover" />
    </motion.div>
  );
}

const TOQUE = "absolute z-20 size-9 rounded-full bg-brand-ink-on-cream/25 ring-2 ring-brand-ink-on-cream/40";

/** Las tres pantallas de la tienda, una sobre otra. Las fotos van aparte, por encima (ver Foto). */
function Pantallas({ p }: { p: MotionValue<number> }) {
  const catalogo = useTransform(p, [0.39, 0.43], [1, 0]);
  const precios = useTransform(p, [0.24, 0.28], [0, 1]);
  const producto = useTransform(p, [0.42, 0.46, 0.59, 0.62], [0, 1, 1, 0]);
  const productoY = useTransform(p, [0.42, 0.47], [60, 0]);
  const elegido = useTransform(p, [0.505, 0.515], [0, 1]);
  const toqueTalle = useTransform(p, [0.48, 0.5, 0.515, 0.535], [0, 1, 1, 0]);
  const toqueTalleS = useTransform(p, [0.48, 0.505, 0.535], [1.7, 0.8, 1.5]);
  const carrito = useTransform(p, [0.62, 0.66], [0, 1]);
  const carritoY = useTransform(p, [0.62, 0.67], [50, 0]);
  const toquePago = useTransform(p, [0.7, 0.72, 0.735, 0.75], [0, 1, 1, 0]);
  const toquePagoS = useTransform(p, [0.7, 0.725, 0.75], [1.7, 0.8, 1.5]);
  const pagado = useTransform(p, [0.73, 0.745], [0, 1]);
  const globo = useTransform(p, [0.57, 0.6], [0, 1]);

  return (
    <>
      <div className="absolute inset-x-0 top-0 z-10 flex h-[50px] items-end justify-between px-5 pb-2">
        <span className="[font-family:var(--font-grot),sans-serif] text-[17px] font-black italic tracking-[-0.03em] [word-spacing:0.15em]">TU MARCA</span>
        <span className="relative">
          <ShoppingBag className="size-[18px]" strokeWidth={2} />
          <motion.span style={{ scale: globo }} className="absolute -right-2 -top-1.5 flex size-4 items-center justify-center rounded-full bg-brand-accent text-[9px] font-bold text-[#0a0a0a]">1</motion.span>
        </span>
      </div>

      {/* Catálogo */}
      <motion.div style={{ opacity: catalogo }} className="absolute inset-0">
        <p className="absolute left-4 top-[62px] font-body text-[17px] font-extrabold tracking-[-0.02em]">Nuevos ingresos</p>
        <motion.div style={{ opacity: precios }}>
          {PRENDAS.map((x) => (
            <p key={x.n} className="absolute flex w-[126px] justify-between gap-1 whitespace-nowrap font-body text-[9px]" style={{ left: x.x - 8, top: x.y - 8 + H + 5 }}>
              <span>{x.nombre}</span>
              <b>{x.precio}</b>
            </p>
          ))}
        </motion.div>
      </motion.div>

      {/* Producto */}
      <motion.div style={{ opacity: producto, y: productoY }} className="absolute inset-x-0 top-[386px] px-4">
        <div className="flex items-baseline justify-between font-body">
          <p className="text-[18px] font-extrabold tracking-[-0.02em]">Remera lisa</p>
          <p className="text-[16px] font-bold">$ 1.290</p>
        </div>
        <p className="mt-3 font-body text-[11px] text-brand-ink-on-cream-soft">Talle</p>
        <div className="relative mt-1.5 flex gap-2 font-body text-[13px] font-bold">
          {["S", "M", "L", "XL"].map((t) => (
            <span key={t} className={`relative flex h-10 flex-1 items-center justify-center overflow-hidden rounded-lg border ${t === "XL" ? "border-brand-ink-on-cream/15 text-brand-ink-on-cream/35 line-through" : "border-brand-ink-on-cream/35"}`}>
              {t}
              {t === "M" && <motion.span style={{ opacity: elegido }} className="absolute inset-0 flex items-center justify-center bg-brand-ink-on-cream text-brand-cream">M</motion.span>}
            </span>
          ))}
          <motion.span style={{ opacity: toqueTalle, scale: toqueTalleS }} className={`${TOQUE} left-[84px] top-0.5`} />
        </div>
        <p className="mt-3 flex h-12 items-center justify-center rounded-full bg-brand-accent font-body text-[13px] font-bold text-[#0a0a0a]">Agregar al carrito</p>
        <p className="mt-2 text-center font-body text-[10px] text-brand-ink-on-cream-soft">Envíos a todo el país</p>
      </motion.div>

      {/* Carrito y pago */}
      <motion.div style={{ opacity: carrito, y: carritoY }} className="absolute inset-x-0 bottom-0 top-[62px] px-4 font-body">
        <p className="text-[17px] font-extrabold tracking-[-0.02em]">Tu pedido</p>
        <div className="ml-[76px] mt-[18px] h-[71px] text-[13px]">
          <p className="font-bold">Remera lisa</p>
          <p className="mt-0.5 text-brand-ink-on-cream-soft">Talle M · 1 unidad</p>
          <p className="mt-1 font-bold">$ 1.290</p>
        </div>
        <p className="mt-6 text-[11px] text-brand-ink-on-cream-soft">Cómo querés pagar</p>
        {["Mercado Pago", "Tarjeta", "Transferencia"].map((x, i) => (
          <p key={x} className={`mt-2 flex h-12 items-center justify-between rounded-xl border px-3.5 text-[13px] font-semibold ${i === 0 ? "border-2 border-brand-accent bg-white" : "border-brand-ink-on-cream/20"}`}>
            {x}
            <span className={`size-4 rounded-full border-2 ${i === 0 ? "border-[5px] border-brand-accent" : "border-brand-ink-on-cream/30"}`} />
          </p>
        ))}
        <div className="mt-6 flex justify-between border-t border-brand-ink-on-cream/15 pt-4 text-[16px] font-extrabold">
          <span>Total</span>
          <span>$ 1.290</span>
        </div>
        <div className="relative mt-5">
          <p className="flex h-[52px] items-center justify-center rounded-full bg-brand-ink-on-cream text-[14px] font-bold text-brand-cream">Pagar</p>
          <motion.p style={{ opacity: pagado }} className="absolute inset-0 flex items-center justify-center gap-2 rounded-full bg-[#1f8a4c] text-[14px] font-bold text-white">
            <Check className="size-4" strokeWidth={3} /> Pago recibido
          </motion.p>
          <motion.span style={{ opacity: toquePago, scale: toquePagoS }} className={`${TOQUE} left-1/2 top-2 -ml-4 !bg-white/40 !ring-white/70`} />
        </div>
      </motion.div>
    </>
  );
}

const SECCIONES_PANEL = [
  { I: ClipboardList, t: "Pedidos" },
  { I: Tag, t: "Productos" },
  { I: Boxes, t: "Stock" },
  { I: Truck, t: "Envíos" },
];

const ANTERIORES = [
  ["Vestido midi · S", "Preparando"],
  ["Campera · L", "Enviado"],
];

/** Panel de la tienda: entra el pedido, se descuenta el stock y se marca como enviado. */
function Pedido({ p }: { p: MotionValue<number> }) {
  const entra = useTransform(p, [0.86, 0.89], [0, 1]);
  const entraY = useTransform(p, [0.86, 0.89], [-30, 0]);
  const toque = useTransform(p, [0.91, 0.925, 0.94, 0.955], [0, 1, 1, 0]);
  const toqueS = useTransform(p, [0.91, 0.93, 0.955], [1.7, 0.8, 1.5]);
  const enviado = useTransform(p, [0.935, 0.95], [0, 1]);
  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden rounded-[38px] bg-white font-body text-[#0a0a0a]">
      <div className="flex items-end justify-between px-4 pb-3 pt-8">
        <div>
          <p className="text-[11px] text-[#0a0a0a]/65">Panel de Tu marca</p>
          <p className="text-[20px] font-extrabold leading-tight tracking-[-0.03em]">Pedidos</p>
        </div>
        <motion.span style={{ opacity: entra }} className="rounded-full bg-brand-accent px-2.5 py-1 text-[11px] font-bold">1 nuevo</motion.span>
      </div>

      <div className="flex-1 px-3">
        <motion.div style={{ opacity: entra, y: entraY }} className="rounded-2xl border-2 border-brand-accent p-3">
          <div className="flex gap-3">
            <Image src="/img/tienda/remera.webp" alt="" width={630} height={710} sizes="80px" className="h-[84px] w-[74px] rounded-lg object-cover" />
            <div className="text-[12px] leading-snug">
              <p className="text-[14px] font-extrabold">Remera lisa</p>
              <p>Talle M · 1 unidad</p>
              <p className="mt-1 text-[16px] font-extrabold">$ 1.290</p>
            </div>
          </div>
          <dl className="mt-3 divide-y divide-[#0a0a0a]/10 border-t border-[#0a0a0a]/10 text-[12px]">
            {[
              ["Pago", "Mercado Pago, aprobado"],
              ["Entrega", "Envío a domicilio"],
              ["Stock talle M", "4 → 3"],
            ].map(([a, b]) => (
              <div key={a} className="flex justify-between py-[7px]">
                <dt className="text-[#0a0a0a]/65">{a}</dt>
                <dd className="font-semibold">{b}</dd>
              </div>
            ))}
          </dl>
          <div className="relative mt-1.5">
            <p className="flex h-10 items-center justify-center rounded-full bg-brand-accent text-[12.5px] font-bold">Marcar como enviado</p>
            <motion.p style={{ opacity: enviado }} className="absolute inset-0 flex items-center justify-center gap-1.5 rounded-full bg-[#0a0a0a] text-[12.5px] font-bold text-white">
              <Check className="size-4" strokeWidth={3} /> Enviado
            </motion.p>
            <motion.span style={{ opacity: toque, scale: toqueS }} className={`${TOQUE} left-1/2 top-0.5 -ml-4`} />
          </div>
        </motion.div>

        <ul className="mt-3 text-[12px]">
          {ANTERIORES.map(([a, b]) => (
            <li key={a} className="flex items-center justify-between border-b border-[#0a0a0a]/10 px-1 py-3">
              <span className="font-semibold">{a}</span>
              <span className="rounded-full bg-[#0a0a0a]/[0.07] px-2.5 py-1 text-[11px]">{b}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="grid grid-cols-4 border-t border-[#0a0a0a]/10 px-2 pb-5 pt-2.5 text-[10px]">
        {SECCIONES_PANEL.map(({ I, t }, i) => (
          <span key={t} className={`flex flex-col items-center gap-1 ${i === 0 ? "font-bold" : "text-[#0a0a0a]/65"}`}>
            <I className={`size-[18px] ${i === 0 ? "text-brand-accent" : ""}`} strokeWidth={2} />
            {t}
          </span>
        ))}
      </div>
    </div>
  );
}

function Paso({ p, tramo, n, ultimo, activo, t, d }: { p: MotionValue<number>; tramo: number[]; n: number; ultimo: boolean; activo: boolean; t: string; d: string }) {
  const opacity = useTransform(p, [tramo[0] + 0.02, tramo[1], tramo[2], tramo[3] - 0.01], [0, 1, 1, 0]);
  const y = useTransform(p, tramo, [36, 0, 0, -36]);
  return (
    <motion.div style={{ opacity, y }} className={`absolute inset-x-0 top-0 lg:bottom-0 lg:top-auto ${activo ? "" : "pointer-events-none"}`} inert={ultimo && !activo}>
      <p className={`font-mono text-xs ${ultimo ? "text-[#0a0a0a]" : "text-brand-accent"}`}>0{n} / 04</p>
      <h3 className="mt-1.5 !text-[1.45rem] font-body font-extrabold normal-case !leading-[1.05] tracking-[-0.03em] lg:!text-[2.3rem]">{t}</h3>
      <p className={`mt-1.5 max-w-sm font-body text-[13px] leading-snug lg:mt-3 lg:text-base ${ultimo ? "font-medium text-[#0a0a0a]" : "text-[#0a0a0a]/75"}`}>{d}</p>
      {ultimo && <Botones />}
    </motion.div>
  );
}

function Botones({ oscuro = false }: { oscuro?: boolean }) {
  return (
    <div className="mt-3 flex flex-wrap gap-2 lg:mt-6">
      <a href={WA} target="_blank" rel="noopener" className={`inline-flex items-center gap-2 rounded-full px-4 py-2.5 font-body text-xs font-bold transition-transform duration-200 active:scale-[0.97] lg:px-6 lg:py-3.5 lg:text-sm ${oscuro ? "bg-brand-accent text-[#0a0a0a]" : "bg-[#0a0a0a] text-white"}`}>
        Quiero mi tienda
        <ArrowRight className="size-4" strokeWidth={2.5} />
      </a>
      <a href="#incluye" className="inline-flex items-center rounded-full bg-white px-4 py-2.5 font-body text-xs font-bold text-[#0a0a0a] transition-transform duration-200 active:scale-[0.97] lg:px-6 lg:py-3.5 lg:text-sm">
        Qué incluye
      </a>
    </div>
  );
}
