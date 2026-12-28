"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { ArrowRight, Check, ChevronLeft, ChevronRight, MessageCircle, X } from "lucide-react";
import { Nav } from "@/components/Nav";
import { TiendaFinal } from "@/components/TiendaFinal";
import css from "./TiendaApp.module.css";

/* Tiendas online: un solo recorrido hacia abajo. Cada parte contesta la pregunta que deja la anterior:
   el problema, tu tienda, la compra, el pedido, una tienda real y el precio.
   El nombre queda en esta pestaña del navegador (sessionStorage) y no se mide: solo viaja en el mensaje de WhatsApp si la persona lo envía. */

// Cupos al precio de lanzamiento que siguen libres. Bajarlo cuando se cierre un cliente.
const CUPOS = 8;

const PARTES = [
  ["inicio", "Inicio"],
  ["tienda", "Tu tienda"],
  ["compra", "La compra"],
  ["pedido", "El pedido"],
  ["caso", "Una tienda real"],
  ["precio", "Precio"],
  ["detalles", "Detalles"],
] as const;

// Fotos sin marcas a la vista (las mismas de la tienda de muestra Casa Lima).
type Prenda = { id: string; nombre: string; precio: number; talles: string[]; rubro: string; alto: number };
// `alto`: cuánto mide al lado de una campera, para que en la vidriera todo guarde proporción.
const PRENDAS: Prenda[] = [
  { id: "camisa", nombre: "Camisa de lunares", precio: 1690, talles: ["S", "M", "L"], rubro: "Ropa", alto: 0.9 },
  { id: "cartera", nombre: "Cartera de mimbre", precio: 1890, talles: [], rubro: "Carteras", alto: 0.78 },
  { id: "botas", nombre: "Botas de cuero", precio: 2490, talles: ["37", "38", "39", "40"], rubro: "Calzado", alto: 0.66 },
  { id: "mocasin", nombre: "Mocasines de cuero", precio: 2690, talles: ["39", "40", "41", "42"], rubro: "Calzado", alto: 0.66 },
  { id: "campera", nombre: "Campera bomber", precio: 2490, talles: ["S", "M", "L", "XL"], rubro: "Ropa", alto: 1 },
  { id: "mochila", nombre: "Mochila urbana", precio: 2290, talles: [], rubro: "Accesorios", alto: 0.86 },
  { id: "taco", nombre: "Stilettos nude", precio: 2290, talles: ["36", "37", "38", "39"], rubro: "Calzado", alto: 0.66 },
  { id: "poncho", nombre: "Poncho tejido", precio: 2190, talles: ["S", "M", "L"], rubro: "Ropa", alto: 1 },
  { id: "roja", nombre: "Cartera roja", precio: 1990, talles: [], rubro: "Carteras", alto: 0.76 },
  { id: "gorra", nombre: "Gorra lisa", precio: 690, talles: [], rubro: "Accesorios", alto: 0.6 },
  { id: "maletin", nombre: "Maletín de cuero", precio: 2890, talles: [], rubro: "Carteras", alto: 0.74 },
  { id: "botin", nombre: "Botín de lona", precio: 1990, talles: ["39", "40", "41", "42"], rubro: "Calzado", alto: 0.72 },
  { id: "denim", nombre: "Campera de jean", precio: 2390, talles: ["S", "M", "L"], rubro: "Ropa", alto: 1 },
  { id: "rosa", nombre: "Cartera con cadena", precio: 1790, talles: [], rubro: "Carteras", alto: 0.66 },
  { id: "short", nombre: "Short de jean", precio: 1490, talles: ["S", "M", "L"], rubro: "Ropa", alto: 0.76 },
];
const RUBROS = ["Todo", "Ropa", "Carteras", "Calzado", "Accesorios"];
type Renglon = { prenda: Prenda; talle: string };
const COLORES = [
  { nombre: "Naranja", local: "naranja", fondo: "#ff5c1a", tinta: "#170a03" },
  { nombre: "Negro", local: "negro", fondo: "#17120f", tinta: "#ffffff" },
  { nombre: "Bordó", local: "bordo", fondo: "#6b1229", tinta: "#ffffff" },
  { nombre: "Verde", local: "verde", fondo: "#1f4a3a", tinta: "#ffffff" },
  { nombre: "Rosa", local: "rosa", fondo: "#f4c6cf", tinta: "#4a1020" },
];

const TRAE = [
  ["Catálogo con stock", "Fotos, precios, talles y colores. Lo que se agota se muestra agotado."],
  ["Medios de pago", "Mercado Pago, tarjeta o transferencia bancaria."],
  ["Panel de gestión", "Pedidos, productos, stock y precios, desde el celular o la computadora."],
  ["Envíos y retiro", "Courier, cadetería o retiro en el local, según cómo trabajes."],
  ["Diseño con tu marca", "Tus colores, tu logo y tus fotos. Se prueba primero en el celular."],
  ["Capacitación y garantía", "Te enseño a cargar productos y tenés 30 días de garantía desde la entrega."],
];
const PASOS = [
  ["Me escribís", "Me contás qué vendés, cuántos productos tenés y cómo cobrás y entregás hoy."],
  ["Recibís la propuesta", "Alcance, plazo y valor por escrito, antes de empezar."],
  ["Armo la tienda", "La vas viendo mientras avanza y corregimos en cada etapa. El plazo es de 7 a 10 días desde que tengo tus fotos, precios y accesos."],
  ["La publicamos", "Conecto tu dominio, te enseño a usar el panel y quedan 30 días de garantía."],
];
const pesos = (n: number) => `$ ${n.toLocaleString("es-UY")}`;
const img = (p: Prenda, grande = false) => `/img/tienda3d/prendas/${p.id}${grande ? "-g" : ""}.webp`;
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

const VISTA = "tienda-muestra";
const PANEL = ["Pedido", "Todos", "Stock"] as const;
/** Pedidos de ejemplo, para que se vea la lista y no solo el último. */
const OTROS = [
  ["Lucía", "Retira en el local", "En espera"],
  ["Martín", "Envío a Salto", "Pagado"],
  ["Andrea", "Envío a Rivera", "Enviado"],
  ["Pablo", "Retira en el local", "Entregado"],
] as const;
const QUEDAN = [4, 7, 0, 2, 9];
const ALTURA = "tienda-altura";

/** Baja hasta una parte y lo anota en el historial, así "atrás" vuelve a donde estaba en lugar de salir de la página.
    La dirección no cambia: con "#tienda" el navegador recargaba al volver y se perdía la compra. */
const bajar = (id: string) => (e: MouseEvent) => {
  e.preventDefault();
  history.replaceState({ ...history.state, [ALTURA]: scrollY }, "");
  history.pushState({ ...history.state, [ALTURA]: undefined }, "");
  document.getElementById(id)?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
};

type Vista = { final?: boolean };

/** El mismo celular acompaña todo el recorrido; cambia lo que muestra. */
function Telefono({ children, etiqueta, className = "" }: { children: ReactNode; etiqueta?: string; className?: string }) {
  return (
    <div className={`${css.telefono} ${className}`} role={etiqueta ? "img" : undefined} aria-label={etiqueta}>
      <div className={css.vidrio}>{children}</div>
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
  ["Caro", "Dejá, ya compré en otro lado"],
  ["Nico", "¿Sigue disponible?"],
  ["Agus", "¿Me pasás fotos?"],
];
const reloj = (min: number) => `${String(Math.floor(min / 60) % 24).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;

/** La pantalla bloqueada recibe mensajes siempre al mismo ritmo, de a uno: se llegan a leer y nunca se corta. */
function Bloqueo({ corre }: { corre: boolean }) {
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
    <div ref={caja} className={css.bloqueo}>
      <p className={css.fecha}>Domingo</p>
      <p className={css.hora}>{reloj(21 * 60 + 40 + n * 7)}</p>
      <p className={css.cuenta}>{n + 1} mensajes sin responder</p>
      <ul>
        <AnimatePresence initial={false} mode="popLayout">
          {[0, 1, 2, 3, 4].filter((k) => n - k >= 0).map((k) => {
            const [quien, que] = CHATS[(n - k) % CHATS.length];
            return (
              <motion.li key={n - k} layout initial={{ y: "-70%", opacity: 0, scale: 0.94 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ opacity: 0, transition: { duration: 0.25 } }} transition={{ type: "spring", stiffness: 210, damping: 25 }}>
                <MessageCircle aria-hidden="true" />
                <span><b>{quien}</b>{que}</span>
                <i>{k ? `${k * 7} min` : "ahora"}</i>
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>
    </div>
  );
}

/** Rubros y productos: es la misma grilla en el editor y en la tienda terminada. */
function Catalogo({ productos, otros, rubro, onRubro, onAbrir, tono, titulo }: { productos: Prenda[]; otros?: Prenda[]; rubro: string; onRubro?: (r: string) => void; onAbrir: (p: Prenda) => void; tono: { fondo: string; tinta: string }; titulo?: string }) {
  return (
    <>
      {titulo && <p className={css.sub}>{titulo}</p>}
      {onRubro && <Rubros rubro={rubro} onRubro={onRubro} tono={tono} />}
      <ul className="mt-7 grid grid-cols-2 gap-x-5 gap-y-9 sm:grid-cols-3">
        <AnimatePresence initial={false} mode="popLayout">
          {productos.map((x) => (
            <motion.li key={x.id} layout initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.85 }} transition={{ type: "spring", stiffness: 380, damping: 34 }}>
              <button type="button" onClick={() => onAbrir(x)} className="block w-full text-left transition-transform active:scale-[0.97]">
                <span className={css.celda} style={{ "--alto": 1 - (1 - x.alto) * 0.5 } as CSSProperties}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img(x)} alt="" loading="lazy" />
                </span>
                <span className="mt-3 block text-[15px] font-semibold leading-tight">{x.nombre}</span>
                <span className="mt-0.5 block font-bold tabular-nums">{pesos(x.precio)}</span>
              </button>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      {otros && otros.length > 0 && (
        <>
          <p className="mt-12 text-xl font-bold">También en la tienda</p>
          <Catalogo productos={otros} rubro={rubro} onAbrir={onAbrir} tono={tono} />
        </>
      )}
    </>
  );
}

function Rubros({ rubro, onRubro, tono }: { rubro: string; onRubro: (r: string) => void; tono: { fondo: string; tinta: string } }) {
  return (
    <div data-quieto role="group" aria-label="Rubro" className={`${css.rubros} mt-3`}>
      {RUBROS.map((x) => (
        <button key={x} type="button" aria-pressed={x === rubro} onClick={() => onRubro(x)} className="h-11 shrink-0 rounded-[4px] bg-white px-4 text-[15px] font-semibold shadow-[inset_0_0_0_1px_rgb(23_10_3/0.12)] transition-colors duration-300" style={x === rubro ? { background: tono.fondo, color: tono.tinta } : undefined}>{x}</button>
      ))}
    </div>
  );
}

const BOTON = "flex min-h-14 w-full items-center justify-center gap-2 rounded-[4px] px-6 text-base font-semibold transition-transform duration-150 active:scale-[0.97]";

export function TiendaApp({ titulo, whatsapp, texto, faq, guia }: { titulo: string; whatsapp: string; texto: string; faq: { q: string; a: string }[]; guia: { slug: string; titulo: string } }) {
  const [parte, setParte] = useState(0);
  // Mientras está el saludo de entrada (Splash), los mensajes esperan para caer.
  const [saluda, setSaluda] = useState(true);
  const [nombre, setNombre] = useState("");
  const [escribe, setEscribe] = useState(false);
  const [compro, setCompro] = useState(false);
  const [color, setColor] = useState(0);
  const [antes, setAntes] = useState(0);
  const [n, setN] = useState(0);
  const [giro, setGiro] = useState(1);
  const [rubro, setRubro] = useState("Todo");
  const [ficha, setFicha] = useState<string | null>(null);
  const [talle, setTalle] = useState("");
  const [carro, setCarro] = useState<Renglon[]>([]);
  const [verCarro, setVerCarro] = useState(false);
  const [pago, setPago] = useState<"no" | "va" | "ok">("no");
  const [pedido, setPedido] = useState<Renglon[]>([{ prenda: PRENDAS[0], talle: "M" }]);
  const [enviado, setEnviado] = useState(false);
  const [panel, setPanel] = useState<(typeof PANEL)[number]>("Pedido");
  const [final, setFinal] = useState(false);
  const relojes = useRef<ReturnType<typeof setTimeout>[]>([]);
  const agregada = useRef(false);
  const cerrando = useRef(false);
  const medidas = useRef(new Set<number>());
  const arrastro = useRef(false);

  useEffect(() => {
    const id = setTimeout(() => setSaluda(false), document.documentElement.classList.contains("splash-on") ? 2600 : 0);
    // Si vuelve a la página en la misma pestaña, encuentra su tienda como la dejó.
    const id2 = setTimeout(() => {
      try {
        const g = JSON.parse(sessionStorage.getItem(VISTA) ?? "null");
        if (!g) return;
        setNombre(String(g.nombre).slice(0, 40));
        setColor(COLORES[g.color] ? g.color : 0);
        setAntes(COLORES[g.color] ? g.color : 0);
        setRubro(RUBROS.includes(g.rubro) ? g.rubro : "Todo");
        setCarro((g.carro ?? []).flatMap(([id, t]: string[]) => PRENDAS.filter((x) => x.id === id).map((prenda) => ({ prenda, talle: t }))));
      } catch {}
    }, 0);
    return () => [id, id2].forEach(clearTimeout);
  }, []);
  useEffect(() => {
    if (!nombre && !color && rubro === "Todo" && !carro.length) return;
    try {
      sessionStorage.setItem(VISTA, JSON.stringify({ nombre, color, rubro, carro: carro.map((x) => [x.prenda.id, x.talle]) }));
    } catch {}
  }, [nombre, color, rubro, carro]);

  // El botón "atrás" del celular cierra lo que está abierto o vuelve a la pantalla anterior; no saca de la página.
  useEffect(() => {
    const atras = (e: PopStateEvent) => {
      const v: Vista = e.state?.[VISTA] ?? {};
      relojes.current.forEach(clearTimeout);
      setPago("no");
      setFicha(null);
      setVerCarro(false);
      setFinal(Boolean(v.final));
      const y: number | undefined = e.state?.[ALTURA];
      if (y !== undefined) requestAnimationFrame(() => scrollTo({ top: y, behavior: "instant" }));
    };
    addEventListener("popstate", atras);
    return () => removeEventListener("popstate", atras);
  }, []);
  // Qué parte del recorrido se está mirando.
  useEffect(() => {
    const o = new IntersectionObserver((es) => es.forEach((e) => {
      // Pasadas las preguntas viene el pie: la barra ya no hace falta.
      if (!e.isIntersecting) return e.target.id === "detalles" && e.boundingClientRect.bottom < innerHeight / 2 && setParte(PARTES.length);
      const i = PARTES.findIndex(([id]) => id === e.target.id);
      setParte(i);
      if (!medidas.current.has(i)) {
        medidas.current.add(i);
        medir(PARTES[i][0]);
      }
    }), { rootMargin: "-50% 0px -50% 0px" });
    PARTES.forEach(([id]) => o.observe(document.getElementById(id)!));
    return () => o.disconnect();
  }, []);
  const anotar = (v: Vista, reemplaza = false) => {
    cerrando.current = false;
    history[reemplaza ? "replaceState" : "pushState"]({ ...history.state, [VISTA]: v }, "");
  };
  const cerrar = () => {
    // Lo que se cierra sigue tapando un instante: el segundo toque de un doble toque no hace nada.
    if (cerrando.current) return;
    cerrando.current = true;
    setTimeout(() => (cerrando.current = false), 500);
    history.back();
  };

  const visibles = useMemo(() => PRENDAS.filter((x) => rubro === "Todo" || x.rubro === rubro), [rubro]);
  // Un rubro con pocos productos se completa con otros, para que la tienda no parezca vacía.
  const otros = visibles.length < 4 ? PRENDAS.filter((x) => !visibles.includes(x)).slice(0, 4) : [];
  const p = visibles[n % visibles.length];
  const abierta = PRENDAS.find((x) => x.id === ficha) ?? null;
  const total = carro.reduce((s, x) => s + x.prenda.precio, 0);
  const cobrado = pedido.reduce((s, x) => s + x.prenda.precio, 0);
  const hoja = Boolean(abierta) || verCarro;
  const tienda = nombre.trim() || "Tu tienda";
  const lineas = tienda.length > 13 ? renglones(tienda) : [tienda];
  const cuerpo = Math.min(lineas.length > 1 ? 13 : 19, 160 / Math.max(...lineas.map((x) => x.length)));

  const verFinal = () => {
    setFinal(true);
    anotar({ final: true });
    medir("tienda_final");
  };
  const abrirCarro = () => {
    setVerCarro(true);
    anotar({ final });
  };
  const elegirRubro = (x: string) => {
    setRubro(x);
    setN(0);
    setGiro(1);
  };
  const pintar = (i: number) => {
    if (i === color) return;
    setAntes(color);
    setColor(i);
  };
  // Los productos vecinos se bajan antes, cuando ya se está en la tienda.
  useEffect(() => {
    if (parte < 1) return;
    for (const i of [n + 1, n - 1 + visibles.length]) new Image().src = img(visibles[i % visibles.length], true);
  }, [parte, n, visibles]);
  const pasar = (d: number) => {
    setGiro(d);
    setN((n + d + visibles.length) % visibles.length);
  };
  const abrir = (x: Prenda) => {
    if (hoja) return;
    agregada.current = false;
    setTalle(x.talles[1] ?? "");
    setFicha(x.id);
    anotar({ final });
  };
  const agregar = () => {
    // La hoja tarda en irse: un segundo toque no suma otro.
    if (!abierta || agregada.current) return;
    agregada.current = true;
    navigator.vibrate?.(12);
    setCarro((c) => [...c, { prenda: abierta, talle }]);
    cerrar();
    medir("carrito");
  };
  const pagar = () => {
    if (pago !== "no") return;
    setPago("va");
    medir("compra");
    relojes.current = [
      setTimeout(() => {
        setPago("ok");
        navigator.vibrate?.([12, 60, 20]);
      }, 900),
      setTimeout(() => {
        setPedido(carro);
        setCarro([]);
        setEnviado(false);
        setVerCarro(false);
        setPago("no");
        setCompro(true);
        setFinal(false);
        anotar({}, true);
        document.getElementById("pedido")?.scrollIntoView({ behavior: "instant" });
      }, 1900),
    ];
  };
  useEffect(() => {
    if (!hoja && !final) return;
    const antesOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape" && pago === "no" && !cerrando.current) {
        cerrando.current = true;
        setTimeout(() => (cerrando.current = false), 500);
        history.back();
      }
      if (e.key !== "Tab") return;
      // El foco no se escapa de lo que está abierto.
      const capas = document.querySelectorAll('[role="dialog"]');
      const focos = [...(capas[capas.length - 1]?.querySelectorAll<HTMLElement>("button:not(:disabled), a, input") ?? [])];
      if (!focos.length) return;
      const i = focos.indexOf(document.activeElement as HTMLElement);
      if (i < 0 || (e.shiftKey && i === 0) || (!e.shiftKey && i === focos.length - 1)) {
        e.preventDefault();
        focos[e.shiftKey ? focos.length - 1 : 0].focus();
      }
    };
    addEventListener("keydown", tecla);
    return () => {
      document.documentElement.style.overflow = antesOverflow;
      removeEventListener("keydown", tecla);
    };
  }, [hoja, final, pago]);
  const mensaje = nombre.trim() ? `Hola, soy de ${nombre.trim()}. Probé la muestra en tu web y quiero una tienda así, en color ${COLORES[color].nombre.toLowerCase()}.` : texto;
  const wa = `${whatsapp}?text=${encodeURIComponent(mensaje)}`;
  const quiero = nombre.trim() ? "Quiero mi tienda" : "Consultar por WhatsApp";
  const tono = COLORES[color];
  return (
    <MotionConfig reducedMotion="user">
      <div className={css.pag}>
      <Nav claro />
      <h1 className="sr-only">{titulo}</h1>

      {/* 1. El problema */}
      <section id="inicio" className={css.inicio}>
        <div className={css.entrada}>
          <h2 className={css.titulo}>Que no se te escape otra venta</h2>
          <p className={css.texto}>Te preguntan precio, talle y envío a cualquier hora. Mientras no contestás, esa persona sigue buscando en otra tienda.</p>
          <p className={css.texto}>Una tienda online muestra esa información en el momento, cobra y te deja el pedido listo para preparar.</p>
          <div className={css.acciones}>
            <a href="#tienda" onClick={bajar("tienda")} className={`${BOTON} ${css.naranja}`}>Probá cómo sería tu tienda <ArrowRight className="h-4 w-4" /></a>
          </div>
        </div>
        <Telefono className={css.telInicio} etiqueta="Un celular bloqueado que recibe mensajes de clientes sin responder"><Bloqueo corre={!saluda} /></Telefono>
        <dl className={css.datos}>
          <div><dt>Lanzamiento</dt><dd>$12.000</dd></div>
          <div><dt>Entrega</dt><dd>De 7 a 10 días</dd></div>
          <div><dt>Garantía</dt><dd>30 días</dd></div>
        </dl>
      </section>

      {/* 2. Su tienda */}
      <section id="tienda" className={css.taller}>
        <div>
          <h2 className={css.titulo}>Mirala con tu nombre</h2>
          <p className={css.texto}>Con tres datos armás una muestra. Los productos son de ejemplo: en tu tienda van los tuyos, con tus fotos.</p>
          <div className={css.paso}>
            <label htmlFor="nombre-tienda"><b>1</b> ¿Cómo se llama tu negocio?</label>
            <input id="nombre-tienda" value={nombre} maxLength={40} autoComplete="off" enterKeyHint="done" placeholder="Escribí el nombre" onChange={(e) => setNombre(e.target.value)} onFocus={() => setEscribe(true)} onBlur={() => setEscribe(false)} onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} />
          </div>
        </div>
        {/* Va entre los datos: en el celular se ve cambiar mientras se elige. */}
        <div className={css.muestra}>
          <div className={css.escena} style={{ background: COLORES[antes].fondo, color: tono.tinta }}>
            {/* El color nuevo se abre en círculo desde el lado del botón que se tocó. */}
            <span key={color} aria-hidden="true" className={css.pinta} style={{ background: tono.fondo, "--x": `${10 + color * 20}%` } as CSSProperties} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/img/tienda3d/nicho.webp" alt="" loading="lazy" className={css.vidriera} draggable={false} />
            <p aria-hidden="true" className={css.gigante}>
              {lineas.map((x, i) => (
                <span key={i} style={{ fontSize: `${cuerpo}cqw` }}>
                  {[...x].map((l, k) => <i key={`${k}${l}`} className={css.letra}>{l === " " ? "\u00a0" : l}</i>)}
                </span>
              ))}
            </p>
            <AnimatePresence initial={false} mode="popLayout" custom={giro}>
              <motion.div
                key={p.id}
                custom={giro}
                className={css.prenda}
                drag="x"
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.6}
                onPointerDown={() => { arrastro.current = false; }}
                onDragStart={() => { arrastro.current = true; }}
                onDragEnd={(_, i) => Math.abs(i.offset.x) > 50 && pasar(i.offset.x < 0 ? 1 : -1)}
                variants={{
                  entra: (g: number) => ({ opacity: 0, x: 120 * g }),
                  quieta: { opacity: 1, x: 0 },
                  sale: (g: number) => ({ opacity: 0, x: -120 * g }),
                }}
                initial="entra"
                animate="quieta"
                exit="sale"
                transition={{ type: "spring", stiffness: 240, damping: 28 }}
                onTap={() => !arrastro.current && abrir(p)}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={img(p, true)} alt={p.nombre} draggable={false} loading="lazy" style={{ "--alto": p.alto } as CSSProperties} />
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
        <div>
          <div className={css.paso}>
            <p><b>2</b> ¿Qué vendés?</p>
            <Rubros rubro={rubro} onRubro={elegirRubro} tono={tono} />
          </div>
          <div className={css.paso}>
            <p><b>3</b> ¿Qué color va con tu marca?</p>
            <div role="group" aria-label="Color de tu tienda" className={css.colores}>
              {COLORES.map((c, i) => (
                <button key={c.nombre} type="button" aria-pressed={i === color} onClick={() => pintar(i)}><i style={{ background: c.fondo }} />{c.nombre}</button>
              ))}
            </div>
          </div>
        </div>
        <div className={css.entrar}>
          <div className={css.pie}>
            <p className="min-w-0 flex-1 leading-tight"><b className="block truncate font-semibold">{p.nombre}</b><span className="tabular-nums">{pesos(p.precio)}</span></p>
            {[-1, 1].map((d) => (
              <button key={d} type="button" onClick={() => pasar(d)} aria-label={d < 0 ? "Producto anterior" : "Producto siguiente"} className={css.flecha}>
                {d < 0 ? <ChevronLeft className="h-5 w-5" /> : <ChevronRight className="h-5 w-5" />}
              </button>
            ))}
          </div>
          <button type="button" onClick={verFinal} className={`${BOTON} ${css.naranja}`}>Entrar a {!nombre.trim() ? "la tienda" : tienda.length > 18 ? "mi tienda" : tienda} <ArrowRight className="h-4 w-4" /></button>
        </div>
      </section>

      {/* 3. La compra */}
      <section id="compra" className={css.doble}>
        <div>
          <h2 className={css.titulo}>Tu cliente compra sin esperar respuesta</h2>
          <p className={css.texto}>Todo lo que hoy te pregunta por mensaje ya está en la página del producto.</p>
          <ol className={css.lista}>
            <li><b>Elige producto y talle</b>Ve fotos, precio y qué talles quedan. El agotado no se puede comprar.</li>
            <li><b>Dice cómo lo recibe</b>Envío a domicilio o retiro en el local, con las opciones que vos ofrezcas.</li>
            <li><b>Paga</b>Con Mercado Pago, tarjeta o transferencia bancaria.</li>
          </ol>
          <button type="button" onClick={verFinal} className={`${BOTON} ${css.negro}`}>Hacer una compra de prueba <ArrowRight className="h-4 w-4" /></button>
          <p className={css.nota}>Es una muestra: no se cobra nada.</p>
        </div>
        <Telefono etiqueta={`La página de ${p.nombre} en la tienda de muestra`}>
          <div className={css.producto}>
            <p className={css.marca}>{tienda}</p>
            <div className={css.foto} style={{ background: tono.fondo }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/img/tienda3d/nicho.webp" alt="" loading="lazy" className={css.vidriera} />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img(p, true)} alt="" loading="lazy" style={{ "--alto": p.alto } as CSSProperties} />
            </div>
            <div className={css.detalle}>
              <p><b>{p.nombre}</b><b>{pesos(p.precio)}</b></p>
              {p.talles.length > 0 && <div>{p.talles.map((x, i) => <i key={x} data-e={i === 1 ? "si" : i === p.talles.length - 1 ? "no" : undefined}>{x}</i>)}</div>}
              <small>Envío a todo el país o retiro en el local</small>
              <span style={{ background: tono.fondo, color: tono.tinta }}>Agregar al carrito</span>
            </div>
          </div>
        </Telefono>
      </section>

      {/* 4. El pedido */}
      <section id="pedido" className={`${css.doble} ${css.noche}`}>
        <div>
          <h2 className={css.titulo}>{compro ? "Este es el pedido que acabás de hacer" : "A vos te llega el pedido completo"}</h2>
          <p className={css.texto}>Entra en tu panel con todos los datos, sin tener que juntarlos en un chat. Lo abrís desde el celular o la computadora.</p>
        </div>
        <div className={css.vista}>
        <Telefono>
          <div className={css.panel}>
            <header><b>{tienda}</b><span>Panel</span></header>
            <nav aria-label="Partes del panel">
              {PANEL.map((x) => <button key={x} type="button" aria-pressed={panel === x} onClick={() => setPanel(x)}>{x}</button>)}
            </nav>
            {panel === "Pedido" && <>
            <p className={css.aviso}>Pedido nuevo <i>{enviado ? "Enviado" : "Pagado"}</i></p>
            <div className={css.compra}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img(pedido[0].prenda)} alt="" loading="lazy" />
              <p><b>{pedido[0].prenda.nombre}{pedido.length > 1 ? ` y ${pedido.length - 1} más` : ""}</b>{pedido[0].talle ? `Talle ${pedido[0].talle}` : "Talle único"}<strong>{pesos(cobrado)}</strong></p>
            </div>
            <dl>
              <div><dt>Cliente</dt><dd>Carolina, de ejemplo</dd></div>
              <div><dt>Teléfono</dt><dd>099 000 000</dd></div>
              <div><dt>Pago</dt><dd>Mercado Pago</dd></div>
              <div><dt>Entrega</dt><dd>Envío a Paysandú</dd></div>
              <div><dt>Dirección</dt><dd>18 de Julio 1234</dd></div>
            </dl>
            <button type="button" onClick={() => { setEnviado(!enviado); navigator.vibrate?.(10); }} data-listo={enviado || undefined}>{enviado ? <><Check /> Enviado</> : "Marcar como enviado"}</button>
            </>}
            {panel === "Todos" && (
              <ul className={css.filas}>
                <li><span><b>Carolina</b>Envío a Paysandú</span><i>{enviado ? "Enviado" : "Pagado"}</i></li>
                {OTROS.map(([quien, como, estado]) => <li key={quien}><span><b>{quien}</b>{como}</span><i>{estado}</i></li>)}
                <li className={css.nota}>Pedidos de ejemplo</li>
              </ul>
            )}
            {panel === "Stock" && (
              <ul className={css.filas}>
                {[pedido[0].prenda, ...PRENDAS.filter((x) => x !== pedido[0].prenda)].slice(0, 5).map((x, i) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <li key={x.nombre}><img src={img(x)} alt="" loading="lazy" /><span><b>{x.nombre}</b>{pesos(x.precio)}</span><i>{QUEDAN[i] ? `Quedan ${QUEDAN[i]}` : "Agotado"}</i></li>
                ))}
              </ul>
            )}
          </div>
        </Telefono>
        {enviado && (
          <div className={css.sigue}>
            <p>El pedido salió. ¿Armamos la tuya?</p>
            <a href={wa} target="_blank" rel="noopener" className={`${BOTON} ${css.naranja}`}>{quiero} <ArrowRight className="h-4 w-4" /></a>
            <a href="#valor" onClick={bajar("valor")} className={BOTON}>Ver qué incluye y cuánto cuesta</a>
          </div>
        )}
        </div>
        <div className={css.resto}>
          <ul className={css.lista}>
            <li><b>Qué compró y cómo pagó</b>Producto, talle, monto y estado del pago.</li>
            <li><b>A quién y adónde va</b>Nombre, teléfono y dirección, o retiro en el local.</li>
            <li><b>Qué te queda</b>El stock baja con la venta. Vos preparás el paquete y cambiás el estado.</li>
          </ul>
        </div>
      </section>

      {/* 5. Una tienda real */}
      <section id="caso" className={`${css.doble} ${css.emy}`}>
        <div>
          <h2 className={css.titulo}>EMY Indumentaria ya vende así</h2>
          <p className={css.texto}>Es una tienda de Salto que está en línea hoy. Tiene catálogo, pago por Mercado Pago y un panel donde la dueña carga stock, fotos y pedidos.</p>
          <a href="/casos/emy" className={`${BOTON} ${css.blanco}`}>Ver el caso de EMY <ArrowRight className="h-4 w-4" /></a>
        </div>
        <Telefono>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/img/emy-tienda-portada.webp" width={780} height={1688} alt="Portada de la tienda online de EMY Indumentaria" loading="lazy" className="h-full w-full object-cover object-top" />
        </Telefono>
      </section>

      {/* 6. Precio */}
      <section id="precio" className={css.cierre}>
        <div className={css.fachada}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/img/tienda3d/noche-${tono.local}.webp`} width={1080} height={1180} loading="lazy" alt={`Un local de noche, con la calle vacía y las luces prendidas, con el cartel ${tienda}`} />
          <p aria-hidden="true" className={css.cartel} style={{ fontSize: `${Math.min(lineas.length > 1 ? 4.2 : 6.4, 80 / Math.max(...lineas.map((x) => x.length)))}cqw` }}>{lineas.map((x) => <span key={x}>{x}</span>)}</p>
        </div>
        <div id="valor" className={css.oferta}>
          <h2 className={css.titulo}>La calle está cerrada. Tu tienda, abierta.</h2>
          <p className={css.precio}><b>$12.000</b> más $1.000 por año</p>
          <p className={css.texto}>Precio de lanzamiento para los primeros 10 clientes. Quedan {CUPOS}. Se paga un adelanto para arrancar y el resto contra entrega. Los $1.000 anuales cubren hosting, dominio y mantenimiento de cosas chicas. Lo que exceda este alcance se cotiza aparte, antes de empezar.</p>
          <a href={wa} target="_blank" rel="noopener" className={`${BOTON} ${css.naranja}`}>{quiero} <ArrowRight className="h-4 w-4" /></a>
        </div>
      </section>

      <section id="detalles" className={css.detalles}>
        <div>
          <h2 className={css.sub}>Qué incluye</h2>
          <dl className={css.incluye}>{TRAE.map(([q, d]) => <div key={q}><dt>{q}</dt><dd>{d}</dd></div>)}</dl>
        </div>
        <div>
          <h2 className={css.sub}>Cómo empezamos</h2>
          <p className={css.texto}>Soy Braian, de Salto. Diseño y programo tu tienda, y también soy quien habla con vos. <a href="/nosotros" className="font-semibold underline underline-offset-4">Quién soy</a></p>
          <ol className={css.lista}>{PASOS.map(([q, d]) => <li key={q}><b>{q}</b>{d}</li>)}</ol>
        </div>
        <div>
          <h2 className={css.sub}>Antes de decidir</h2>
          <div className="mt-6">
            {faq.map(({ q, a }) => (
              <details key={q} name="dudas" className="group border-t border-[#170a03]/15">
                <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-3 text-[17px] font-semibold [&::-webkit-details-marker]:hidden">{q}<ChevronRight className="h-5 w-5 shrink-0 transition-transform group-open:rotate-90" /></summary>
                <p className="pb-5 leading-relaxed text-neutral-700">{a}</p>
              </details>
            ))}
            <a href={`/blog/${guia.slug}`} className="flex min-h-16 items-center justify-between gap-3 border-t border-[#170a03]/15 text-[17px] font-semibold">{guia.titulo} <ArrowRight className="h-4 w-4 shrink-0" /></a>
            <a href="/demo/casa-lima" className="flex min-h-16 items-center justify-between border-y border-[#170a03]/15 text-[17px] font-semibold">Recorrer otra tienda de muestra <ArrowRight className="h-4 w-4" /></a>
          </div>
          <a href={wa} target="_blank" rel="noopener" className={`${BOTON} ${css.naranja} mt-8`}>{quiero} <ArrowRight className="h-4 w-4" /></a>
        </div>
      </section>

      {/* La guía: en qué parte está y un acceso discreto al precio. */}
      <AnimatePresence>
        {parte > 0 && parte !== 5 && parte < PARTES.length && !escribe && !hoja && !final && (
          <motion.div key="guia" className={css.guia} initial={{ y: 70 }} animate={{ y: 0 }} exit={{ y: 70 }} transition={{ duration: 0.3, ease: [0.2, 0.8, 0.2, 1] }}>
            <i aria-hidden="true" style={{ scale: `${Math.min(parte, 5) / 5} 1` }} />
            <span>{parte < 5 ? <><b>{parte} de 5</b>{PARTES[parte][1]}</> : <><b>$12.000</b>más $1.000 por año</>}</span>
            {parte < 5 && <a href="#valor" onClick={bajar("valor")}>Ver precio</a>}
            <a href={wa} target="_blank" rel="noopener" className={css.escribir}>Escribirme</a>
          </motion.div>
        )}
      </AnimatePresence>
      {carro.length > 0 && final && !hoja && <button type="button" onClick={abrirCarro} className={css.barra}><b>Ver carrito ({carro.length})</b><b className="tabular-nums">{pesos(total)}</b></button>}

      <AnimatePresence>
        {final && (
          <TiendaFinal key="final" tienda={tienda} fondo={COLORES[color].fondo} tinta={COLORES[color].tinta} producto={{ nombre: p.nombre, precio: pesos(p.precio), foto: img(p, true), alto: p.alto }} wa={wa} enCarro={carro.length} onVer={() => abrir(p)} onCarro={abrirCarro} onVolver={cerrar}>
            <Catalogo titulo={rubro === "Todo" ? "Todos los productos" : rubro} productos={visibles} otros={otros} rubro={rubro} onRubro={elegirRubro} onAbrir={abrir} tono={COLORES[color]} />
          </TiendaFinal>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {hoja && (
          <motion.div key="fondo" className={css.velo} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => pago === "no" && cerrar()} />
        )}
        {abierta && (
          <motion.div key="ficha" role="dialog" aria-modal="true" aria-label={abierta.nombre} className={`${css.hoja}`} initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", stiffness: 330, damping: 34 }}>
            <button type="button" autoFocus onClick={cerrar} aria-label="Cerrar" className={css.cerrar}><X className="h-5 w-5" /></button>
            <div className={css.retrato} style={{ background: COLORES[color].fondo }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/img/tienda3d/nicho.webp" alt="" className={css.vidriera} />
              <motion.img initial={{ scale: 0.7, y: 30 }} animate={{ scale: 1, y: 0 }} transition={{ type: "spring", stiffness: 220, damping: 18, delay: 0.08 }} src={img(abierta, true)} alt={abierta.nombre} className={css.pieza} />
            </div>
            <div className="p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
                <p className="flex items-baseline justify-between gap-3 text-xl font-bold"><span>{abierta.nombre}</span><span className="tabular-nums">{pesos(abierta.precio)}</span></p>
              {abierta.talles.length > 0 && (
                <div role="group" aria-label="Talle" className="mt-5 flex gap-2">
                  {abierta.talles.map((x, i) => {
                    // El último talle se muestra agotado para que se vea cómo lo resuelve la tienda.
                    const agotado = i === abierta.talles.length - 1;
                    return <button key={x} type="button" disabled={agotado} aria-pressed={x === talle} onClick={() => setTalle(x)} className={`h-13 flex-1 rounded-[4px] font-semibold transition-colors disabled:bg-transparent disabled:text-neutral-500 disabled:line-through ${x === talle ? "bg-[#170a03] text-white" : "bg-[#fff1e8]"}`}>{x}</button>;
                  })}
                </div>
              )}
              {abierta.talles.length > 0 && <p className="mt-2.5 text-sm text-neutral-700">El talle {abierta.talles[abierta.talles.length - 1]} está agotado: nadie lo puede comprar.</p>}
              <button type="button" onClick={agregar} className={`${BOTON} mt-6 bg-[#ff5c1a] text-[#170a03]`}>Agregar al carrito</button>
            </div>
          </motion.div>
        )}
        {verCarro && (
          <motion.div key="carro" role="dialog" aria-modal="true" aria-label="Carrito" className={`${css.hoja}`} initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", stiffness: 330, damping: 34 }}>
            <div className="p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
              <div className="flex items-center justify-between">
                <p className="text-xl font-bold">Tu carrito en {tienda}</p>
                <button type="button" autoFocus onClick={() => pago === "no" && cerrar()} aria-label="Cerrar" className="-mr-2 grid h-11 w-11 place-items-center"><X className="h-5 w-5" /></button>
              </div>
              <ul className="mt-3 max-h-[40svh] divide-y divide-[#170a03]/10 overflow-y-auto">
                {carro.map((x, i) => (
                  <li key={i} className="flex items-center gap-4 py-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={img(x.prenda)} alt="" className={`h-16 w-16 rounded-[10px] ${css.suelta}`} />
                    <p className="min-w-0 flex-1 leading-snug"><b className="block truncate">{x.prenda.nombre}</b><span className="text-sm text-neutral-700">{x.talle ? `Talle ${x.talle}` : "Talle único"}</span></p>
                    <b className="tabular-nums">{pesos(x.prenda.precio)}</b>
                    <button type="button" aria-label={`Quitar ${x.prenda.nombre}`} disabled={pago !== "no"} onClick={() => { if (carro.length === 1) cerrar(); setCarro(carro.filter((_, k) => k !== i)); }} className="-mr-2 grid h-11 w-9 place-items-center text-neutral-600"><X className="h-4 w-4" /></button>
                  </li>
                ))}
              </ul>
              <p className="mt-4 flex items-baseline justify-between border-t border-[#170a03]/10 pt-4 text-lg font-bold">Total <span className="text-2xl tabular-nums">{pesos(total)}</span></p>
              <button type="button" onClick={pagar} aria-live="polite" className={`${BOTON} mt-5 text-[#170a03] transition-colors ${pago === "ok" ? "bg-[#ffd9c0]" : "bg-[#ff5c1a]"}`}>
                {pago === "ok" ? <><Check className={`${css.cambia} h-5 w-5`} strokeWidth={3} /> Pago aprobado</> : pago === "va" ? <><i className={css.gira} /> Procesando</> : "Pagar"}
              </button>
              <p className="mt-3 text-center text-[13px] text-neutral-600">Es una muestra: no se cobra nada.</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
