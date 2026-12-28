"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useScroll, useSpring, useTransform, type MotionValue } from "framer-motion";
import { Check, MessageCircle } from "lucide-react";
import css from "./TiendaApp.module.css";

/* Escenas de Tiendas online. Todo lo que se mueve con el dedo lee el avance del scroll sin volver a dibujar React,
   y solo mueve transform y opacity. Con "reducir movimiento" cada escena queda quieta y completa (ver el final del CSS). */

const CAPAS = [...Array(9).keys()];

/** El celular: un render con espesor, que gira apenas mientras pasa por la pantalla. */
export function Telefono({ children, delante, etiqueta, className = "", lado = 1, entra }: { children: ReactNode; delante?: ReactNode; etiqueta?: string; className?: string; lado?: 1 | -1; entra?: boolean }) {
  const caja = useRef<HTMLDivElement>(null);
  const { scrollYProgress: v } = useScroll({ target: caja, offset: ["start end", "end start"] });
  const portada = entra !== undefined;
  const rotateY = useTransform(v, portada ? [0.4, 0.75, 1] : [0, 0.45, 0.6, 1], portada ? [-20, 0, 16] : [30 * lado, 0, 0, -16 * lado]);
  const rotateX = useTransform(v, portada ? [0.4, 0.75, 1] : [0, 0.45, 0.6, 1], portada ? [9, 0, -4] : [16, 0, 0, -8]);
  return (
    <div ref={caja} className={`${css.telefono} ${className}`} data-entra={portada ? (entra ? "si" : "no") : undefined}>
      <div className={css.llega}>
        <motion.div className={css.cuerpo} style={{ rotateX, rotateY }}>
          {CAPAS.map((i) => <i key={i} aria-hidden="true" className={css.canto} style={{ transform: `translateZ(${-1 - i * 1.5}px)` }} />)}
          <div className={css.frente} role={etiqueta ? "img" : undefined} aria-label={etiqueta}><div className={css.vidrio}>{children}</div></div>
          {delante}
        </motion.div>
      </div>
    </div>
  );
}

const CHATS = [
  ["Caro", "Hola, ¿precio?"],
  ["Martín", "¿Tenés en talle M?"],
  ["Lu", "¿Hacen envíos a Paysandú?"],
  ["Caro", "¿Hola?"],
  ["Sofi", "¿Aceptan tarjeta?"],
  ["Vale", "¿Lo tenés en negro?"],
  ["Caro", "Ya compré en otro lado"],
  ["Nico", "¿Sigue disponible?"],
  ["Agus", "¿Me pasás fotos?"],
];
const reloj = (min: number) => `${String(Math.floor(min / 60) % 24).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;

/** Portada: los mensajes salen del vidrio hacia adelante, de a uno y siempre al mismo ritmo. */
export function Mensajes({ corre }: { corre: boolean }) {
  const [n, setN] = useState(2);
  const caja = useRef<HTMLDivElement>(null);
  const [cerca, setCerca] = useState(true);
  useEffect(() => {
    const o = new IntersectionObserver(([e]) => setCerca(e.isIntersecting));
    if (caja.current) o.observe(caja.current);
    return () => o.disconnect();
  }, []);
  useEffect(() => {
    if (!corre || !cerca || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => setN((v) => v + 1), 1500);
    return () => clearInterval(id);
  }, [corre, cerca]);
  return (
    <Telefono
      className={css.telInicio}
      entra={corre}
      etiqueta="Un celular bloqueado que recibe mensajes de clientes sin responder"
      delante={
        <ul aria-hidden="true" className={css.mensajes}>
          <AnimatePresence initial={false}>
            {[0, 1, 2, 3, 4].filter((k) => n - k >= 0).map((k) => {
              const i = n - k, [quien, que] = CHATS[i % CHATS.length], lado = i % 2 ? 1 : -1;
              return (
                <motion.li
                  key={i}
                  initial={{ y: "-30%", x: "0%", z: 2, scale: 0.55, opacity: 0, rotate: 0 }}
                  animate={{ y: `${k * 122}%`, x: `${lado * (5 + (i % 3))}%`, z: 78 - k * 11, scale: 1, opacity: 1, rotate: lado * 1.4 }}
                  exit={{ y: "640%", z: 10, opacity: 0, rotate: lado * 12, transition: { duration: 0.7, ease: [0.5, 0, 0.9, 0.6] } }}
                  transition={{ type: "spring", stiffness: 130, damping: 17, delay: k * 0.035 }}
                >
                  <MessageCircle />
                  <span><b>{quien}</b>{que}</span>
                  <i>{k ? `${k * 7} min` : "ahora"}</i>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      }
    >
      <div ref={caja} className={css.bloqueo}>
        <p className={css.fecha}>Domingo</p>
        <p className={css.hora}>{reloj(21 * 60 + 40 + n * 7)}</p>
        <p className={css.cuenta}>{n + 1} mensajes sin responder</p>
      </div>
    </Telefono>
  );
}

/** Inclina la escena con el dedo, el mouse o el celular. Devuelve dos valores entre -1 y 1. */
export function useInclinar(caja: React.RefObject<HTMLElement | null>) {
  const x = useSpring(0, { stiffness: 90, damping: 16 }), y = useSpring(0, { stiffness: 90, damping: 16 });
  useEffect(() => {
    const el = caja.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const tope = (v: number) => Math.max(-1, Math.min(1, v));
    let base: [number, number] | null = null;
    const dedo = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      x.set(tope(((e.clientX - r.left) / r.width) * 2 - 1));
      y.set(tope(((e.clientY - r.top) / r.height) * 2 - 1));
    };
    const suelta = () => { x.set(0); y.set(0); };
    const giro = (e: DeviceOrientationEvent) => {
      if (e.gamma === null || e.beta === null) return;
      base ??= [e.gamma, e.beta];
      x.set(tope((e.gamma - base[0]) / 22));
      y.set(tope((e.beta - base[1]) / 22));
    };
    const o = new IntersectionObserver(([e]) => {
      base = null;
      (e.isIntersecting ? addEventListener : removeEventListener)("deviceorientation", giro as EventListener);
    });
    o.observe(el);
    el.addEventListener("pointermove", dedo);
    el.addEventListener("pointerleave", suelta);
    el.addEventListener("pointercancel", suelta);
    return () => {
      o.disconnect();
      removeEventListener("deviceorientation", giro as EventListener);
      el.removeEventListener("pointermove", dedo);
      el.removeEventListener("pointerleave", suelta);
      el.removeEventListener("pointercancel", suelta);
    };
  }, [caja, x, y]);
  return [x, y] as const;
}

const CUADROS = 18;

/** La caja de cartón: 18 renders que se pasan con el scroll. Se bajan cuando la escena se acerca. */
function Caja({ avance, lineas }: { avance: MotionValue<number>; lineas: string[] }) {
  const lienzo = useRef<HTMLCanvasElement>(null);
  const fotos = useRef<HTMLImageElement[]>([]);
  const pintar = (v: number) => {
    const c = lienzo.current?.getContext("2d");
    let i = Math.round(v * (CUADROS - 1));
    while (i > 0 && !fotos.current[i]?.naturalWidth) i--;
    if (!c || !fotos.current[i]?.naturalWidth) return;
    c.clearRect(0, 0, c.canvas.width, c.canvas.height);
    c.drawImage(fotos.current[i], 0, 0);
    // Ya cerrada, el nombre del negocio se imprime en la etiqueta con la misma perspectiva del render.
    const tinta = Math.min(1, Math.max(0, (v - 0.78) / 0.14));
    if (!tinta) return;
    const letra = getComputedStyle(c.canvas).fontFamily, alto = 42 / lineas.length;
    c.save();
    c.transform(0.993, 0.12, 0.083, 0.996, 244, 301);
    c.globalAlpha = tinta;
    c.fillStyle = "#170a03";
    c.textBaseline = "middle";
    c.font = `700 100px ${letra}`;
    const cuerpo = Math.min(alto * 0.95, 34, 18000 / Math.max(...lineas.map((l) => c.measureText(l).width)));
    c.font = `700 ${cuerpo}px ${letra}`;
    lineas.forEach((l, k) => c.fillText(l, 0, 1 + alto * (k + 0.5)));
    c.restore();
  };
  useMotionValueEvent(avance, "change", pintar);
  // Las fotos terminan de cargar más tarde: siempre pintan con el nombre vigente.
  const ultima = useRef(pintar);
  useEffect(() => { ultima.current = pintar; pintar(avance.get()); });
  useEffect(() => {
    const o = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      o.disconnect();
      fotos.current = [...Array(CUADROS).keys()].map((i) => {
        const f = new Image();
        f.onload = () => ultima.current(avance.get());
        f.src = `/img/tienda3d/caja/${String(i).padStart(2, "0")}.webp`;
        return f;
      });
    }, { rootMargin: "1500px 0px" });
    if (lienzo.current) o.observe(lienzo.current);
    return () => o.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <canvas ref={lienzo} width={800} height={634} aria-hidden="true" />;
}

export const PASOS_COMPRA = [
  ["Elige producto y talle", "Ve fotos, precio y qué talles quedan. El agotado no se puede comprar."],
  ["Dice cómo lo recibe", "Envío a domicilio o retiro en el local, con las opciones que vos ofrezcas."],
  ["Paga", "Con Mercado Pago, tarjeta o transferencia bancaria."],
  ["Vos preparás el paquete", "El pedido ya trae el producto, el talle y la dirección."],
];

type Venta = { nombre: string; precio: string; talles: string[]; foto: string; alto: number };

/** La compra: se queda quieta en la pantalla y avanza con el dedo, del celular a la caja cerrada. */
export function EscenaCompra({ titulo, venta, tienda, lineas, tono }: { titulo: ReactNode; venta: Venta; tienda: string; lineas: string[]; tono: { fondo: string; tinta: string } }) {
  const pista = useRef<HTMLDivElement>(null);
  const { scrollYProgress: v } = useScroll({ target: pista, offset: ["start start", "end end"] });
  const [paso, setPaso] = useState(0);
  const [pagado, setPagado] = useState(false);
  useMotionValueEvent(v, "change", (x) => {
    setPaso(x < 0.17 ? 0 : x < 0.34 ? 1 : x < 0.58 ? 2 : 3);
    setPagado(x > 0.47);
  });
  // Las opacidades cubren de 0 a 1 completo: framer las pasa al navegador y, fuera del rango, volverían a verse.
  // El celular se va hacia atrás sin pisar el texto; el producto queda en el aire y cae en la caja que sube.
  const telY = useTransform(v, [0.57, 0.72], ["0%", "-13%"]), telZ = useTransform(v, [0.57, 0.72], [1, 0.72]), telO = useTransform(v, [0, 0.59, 0.67, 1], [1, 1, 0, 0]);
  const telG = useTransform(v, [0, 0.17, 0.34, 0.5, 0.7], [16, -10, 10, 0, -24]);
  const sube = useTransform(v, [0.55, 0.64, 0.73, 0.85], [1, 1.1, 1.06, 0]);
  const y = useTransform(sube, (k) => `calc(var(--sube) * ${k})`);
  const scale = useTransform(v, [0.55, 0.65, 0.73, 0.85], [1, 1.5, 1.42, 0.8]);
  const rotate = useTransform(v, [0.55, 0.65, 0.76, 0.85], [0, -7, -10, 5]);
  const rotateY = useTransform(v, [0, 0.17, 0.34, 0.5, 0.65, 0.8], [16, -10, 10, 0, 26, 0]);
  // Cerrada, la caja se levanta al centro y queda como protagonista.
  const cajaP = useTransform(v, [0.58, 0.72, 0.88, 1], [75, 0, 0, -1]), cajaZ = useTransform(v, [0.88, 1], [1, 1.12]);
  const cajaY = useTransform(cajaP, (k) => (k < 0 ? `calc(var(--centro) * ${-k})` : `${k}%`)), cajaO = useTransform(v, [0, 0.58, 0.64, 1], [0, 0, 1, 1]);
  const cierra = useTransform(v, [0.83, 0.97], [0, 1]);
  const guardado = useTransform(v, [0, 0.85, 0.87, 1], [1, 1, 0, 0]);
  return (
    <div ref={pista} className={css.pista}>
      <div className={css.fija}>
        <div className={css.relato}>
          {titulo}
          <div aria-hidden="true" className={css.avance}><motion.i style={{ scaleX: v }} /></div>
          <ol className={css.momentos}>
            {PASOS_COMPRA.map(([q, d], i) => <li key={q} data-va={i === paso || undefined} data-fue={i < paso || undefined}><b>{q}</b><span>{d}</span></li>)}
          </ol>
        </div>
        <div className={css.objeto}>
          <motion.div className={css.telCompra} style={{ y: telY, scale: telZ, opacity: telO, rotateY: telG, transformPerspective: 1100 }} role="img" aria-label={`La página de ${venta.nombre} en la tienda de muestra`}>
            <div className={css.frente}>
              <div className={css.vidrio}>
                <div className={css.producto}>
                  <p className={css.marca}>{tienda}</p>
                  <div className={css.foto} style={{ background: tono.fondo }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/img/tienda3d/nicho.webp" alt="" loading="lazy" className={css.vidriera} />
                  </div>
                  <div className={css.detalle}>
                    <p><b>{venta.nombre}</b><b>{venta.precio}</b></p>
                    <AnimatePresence mode="popLayout" initial={false}>
                      <motion.div key={pagado ? "ok" : paso} className={css.opciones} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 }} transition={{ type: "spring", stiffness: 300, damping: 30 }}>
                        {pagado ? <p className={css.listo}><Check /> Pago aprobado</p>
                          : paso === 0 ? (venta.talles.length ? <div>{venta.talles.map((x, i) => <i key={x} data-e={i === 1 ? "si" : i === venta.talles.length - 1 ? "no" : undefined}>{x}</i>)}</div> : <i data-e="si">Talle único</i>)
                          : (paso === 1 ? ["Envío a domicilio", "Retiro en el local"] : ["Mercado Pago", "Tarjeta", "Transferencia"]).map((x, i) => <i key={x} data-e={i ? undefined : "si"}>{x}</i>)}
                      </motion.div>
                    </AnimatePresence>
                    <span key={pagado ? "ok" : paso} style={{ background: tono.fondo, color: tono.tinta }}>{pagado ? "Listo" : ["Agregar al carrito", "Continuar", `Pagar ${venta.precio}`, "Listo"][paso]}</span>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
          <motion.div className={css.cajon} style={{ y: cajaY, scale: cajaZ, opacity: cajaO }}><Caja avance={cierra} lineas={lineas} /></motion.div>
          <div className={css.boca}>
            <motion.div className={css.vuela} style={{ y, scale, rotate, rotateY, opacity: guardado, transformPerspective: 700 }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={venta.foto} alt="" loading="lazy" style={{ "--alto": venta.alto } as CSSProperties} />
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** El cierre: la calle a oscuras, el local que se enciende y la cámara que camina hasta la puerta. */
export function EscenaLocal({ local, tienda, lineas }: { local: string; tienda: string; lineas: string[] }) {
  const pista = useRef<HTMLDivElement>(null);
  const { scrollYProgress: v } = useScroll({ target: pista, offset: ["start start", "end end"] });
  const [prende, setPrende] = useState(false);
  // Las luces van por tiempo, no por scroll: si la persona frena a mitad de camino, igual terminan de prenderse.
  useMotionValueEvent(v, "change", (x) => setPrende((antes) => (antes ? x > 0.05 : x > 0.16)));
  const scale = useTransform(v, [0, 0.3, 1], [1, 1.06, 1.5]);
  // El cartel con el nombre queda a la vista hasta el final: el CSS dice cuánto sube en cada pantalla.
  const camina = useTransform(v, [0.3, 1], [0, 1]), y = useTransform(camina, (k) => `calc(var(--camina) * ${k})`);
  return (
    <div ref={pista} className={css.pistaLocal}>
      <div className={css.fijaLocal} data-prende={prende || undefined}>
        <motion.div className={css.fachada} style={{ scale, y }} role="img" aria-label={`Un local de noche que enciende las luces, con el cartel ${tienda}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/img/tienda3d/apagado-${local}.webp`} width={1080} height={1180} loading="lazy" alt="" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/img/tienda3d/noche-${local}.webp`} width={1080} height={1180} loading="lazy" alt="" className={css.vidrieras} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/img/tienda3d/noche-${local}.webp`} width={1080} height={1180} loading="lazy" alt="" className={css.todas} />
          <p aria-hidden="true" className={css.cartel} style={{ fontSize: `${Math.min(lineas.length > 1 ? 4.2 : 6.4, 62 / Math.max(...lineas.map((x) => x.length)))}cqw` }}>{lineas.map((x) => <span key={x}>{x}</span>)}</p>
        </motion.div>
        <h2 className={`${css.titulo} ${css.frase}`}>
          <span>La calle está cerrada.</span>{" "}
          <span>Tu tienda, abierta.</span>
        </h2>
      </div>
    </div>
  );
}
