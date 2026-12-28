"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type TouchEvent } from "react";
import { preload } from "react-dom";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { ArrowRight, Bell, Check, ChevronLeft, ChevronRight, ClipboardList, CreditCard, MessageCircle, Palette, Shirt, Store, Tag, Truck, Wrench, X } from "lucide-react";
import { Nav } from "@/components/Nav";
import { TiendaFinal } from "@/components/TiendaFinal";
import css from "./TiendaApp.module.css";

/* Tiendas online: el visitante arma una muestra con el nombre de su negocio, compra en ella y ve entrar el pedido.
   Cuatro pantallas con menú abajo. Las cuatro están siempre en el HTML (para los buscadores); se muestra una.
   El nombre queda en esta pestaña del navegador (sessionStorage) y no se mide: solo viaja en el mensaje de WhatsApp si la persona lo envía. */

// Cupos al precio de lanzamiento que siguen libres. Bajarlo cuando se cierre un cliente.
const CUPOS = 8;

const TABS = [
  { id: "dia", nombre: "Tu día", icono: MessageCircle },
  { id: "tienda", nombre: "Tu tienda", icono: Store },
  { id: "panel", nombre: "Tu panel", icono: ClipboardList },
  { id: "precio", nombre: "Precio", icono: Tag },
] as const;
type Tab = (typeof TABS)[number]["id"];

// Fotos sin marcas a la vista (las mismas de la tienda de muestra Casa Lima).
type Prenda = { id: string; nombre: string; precio: number; talles: string[]; rubro: string; alto: number };
// `alto`: cuánto mide al lado de una campera, para que en la vidriera todo guarde proporción.
const PRENDAS: Prenda[] = [
  { id: "camisa", nombre: "Camisa de lunares", precio: 1690, talles: ["S", "M", "L"], rubro: "Ropa", alto: 0.9 },
  { id: "cartera", nombre: "Cartera de mimbre", precio: 1890, talles: [], rubro: "Carteras", alto: 0.78 },
  { id: "botas", nombre: "Botas de cuero", precio: 2490, talles: ["37", "38", "39", "40"], rubro: "Calzado", alto: 0.66 },
  { id: "campera", nombre: "Campera bomber", precio: 2490, talles: ["S", "M", "L", "XL"], rubro: "Ropa", alto: 1 },
  { id: "mochila", nombre: "Mochila urbana", precio: 2290, talles: [], rubro: "Accesorios", alto: 0.86 },
  { id: "poncho", nombre: "Poncho tejido", precio: 2190, talles: ["S", "M", "L"], rubro: "Ropa", alto: 1 },
  { id: "roja", nombre: "Cartera roja", precio: 1990, talles: [], rubro: "Carteras", alto: 0.76 },
  { id: "gorra", nombre: "Gorra lisa", precio: 690, talles: [], rubro: "Accesorios", alto: 0.6 },
  { id: "denim", nombre: "Campera de jean", precio: 2390, talles: ["S", "M", "L"], rubro: "Ropa", alto: 1 },
  { id: "rosa", nombre: "Cartera con cadena", precio: 1790, talles: [], rubro: "Carteras", alto: 0.66 },
  { id: "short", nombre: "Short de jean", precio: 1490, talles: ["S", "M", "L"], rubro: "Ropa", alto: 0.76 },
];
const RUBROS = ["Todo", "Ropa", "Carteras", "Calzado", "Accesorios"];
type Renglon = { prenda: Prenda; talle: string };
const COLORES = [
  { nombre: "Naranja", local: "local", fondo: "#ff5c1a", tinta: "#170a03" },
  { nombre: "Negro", local: "local-negro", fondo: "#17120f", tinta: "#ffffff" },
  { nombre: "Bordó", local: "local-bordo", fondo: "#6b1229", tinta: "#ffffff" },
  { nombre: "Verde", local: "local-verde", fondo: "#1f4a3a", tinta: "#ffffff" },
  { nombre: "Rosa", local: "local-rosa", fondo: "#f4c6cf", tinta: "#4a1020" },
];

const TRAE = [
  { icono: Shirt, t: "Catálogo con talles", d: "Fotos, precios, talles y colores. Lo que se agota se muestra agotado." },
  { icono: CreditCard, t: "Pagos", d: "Mercado Pago, tarjeta o transferencia bancaria." },
  { icono: ClipboardList, t: "Panel en tu celular", d: "Cada pedido entra con producto, talle, pago y datos del cliente. Desde ahí cambiás stock y precios." },
  { icono: Truck, t: "Envíos y retiro", d: "Courier, cadetería o retiro en el local, según cómo trabajes." },
  { icono: Palette, t: "Tu marca", d: "Tus colores, tu logo y tus fotos, pensada primero para el celular." },
  { icono: Wrench, t: "Puesta en línea", d: "La publicamos, te enseño a usarla y tenés 30 días de garantía." },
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

const CHAT = 22;
const CAJA = 14;

const VISTA = "tienda-muestra";
type Vista = { tab: Tab; final?: boolean };

/** Escena 3D ya renderizada, cuadro por cuadro: avanza o retrocede hasta el cuadro pedido. */
function Secuencia({ base, total, cuadro, ancho, alto, alt, className, cuando = true, alAvanzar }: { base: string; total: number; cuadro: number; ancho: number; alto: number; alt: string; className?: string; cuando?: boolean; alAvanzar?: (i: number) => void }) {
  const lienzo = useRef<HTMLCanvasElement>(null);
  const fotos = useRef<HTMLImageElement[]>([]);
  const actual = useRef(0);
  const ruta = (i: number) => `${base}/${String(i).padStart(2, "0")}.webp`;

  useEffect(() => {
    // Cada escena se baja recién cuando está por usarse.
    if (!cuando || fotos.current.length) return;
    fotos.current = Array.from({ length: total }, (_, i) => {
      const foto = Object.assign(new Image(), { decoding: "async", src: `${base}/${String(i).padStart(2, "0")}.webp` });
      // Se decodifica antes de mostrarla: así la animación no se traba.
      foto.decode().catch(() => {});
      return foto;
    });
  }, [base, total, cuando]);

  useEffect(() => {
    const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let id = 0;
    let antes = 0;
    const paso = (t: number) => {
      id = requestAnimationFrame(paso);
      if (t - antes < 34) return;
      const dif = cuadro - actual.current;
      const sig = quieto ? cuadro : actual.current + Math.sign(dif);
      const foto = fotos.current[sig];
      if (!foto?.complete || !foto.naturalWidth) return;
      antes = t;
      const c = lienzo.current?.getContext("2d");
      if (!c) return;
      c.canvas.style.backgroundImage = "none";
      c.clearRect(0, 0, ancho, alto);
      c.drawImage(foto, 0, 0, ancho, alto);
      actual.current = sig;
      alAvanzar?.(sig);
      if (sig === cuadro) cancelAnimationFrame(id);
    };
    id = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(id);
  }, [cuadro, ancho, alto, alAvanzar]);

  return <canvas ref={lienzo} width={ancho} height={alto} role={alt ? "img" : undefined} aria-label={alt || undefined} aria-hidden={alt ? undefined : true} className={className} style={{ backgroundImage: `url(${ruta(0)})` }} />;
}

const AVISOS = ["¿Hacen envíos?", "¿Tenés en talle M?", "¿Precio?", "¿Sigue disponible?", "Hola, ¿aceptan tarjeta?", "¿Lo tenés en negro?"];

/** El celular tapado de mensajes. El contador sigue a la caída y después entra un aviso cada tanto. */
function Mensajes({ activo, junta }: { activo: boolean; junta: boolean }) {
  const [n, setN] = useState(3);
  const [cayo, setCayo] = useState(false);
  const pila = useRef<HTMLDivElement>(null);
  const avanzar = useCallback((i: number) => {
    setN(3 + Math.round((i / (CHAT - 1)) * 31));
    setCayo(i === CHAT - 1);
  }, []);
  // El HTML ya pide los cuadros: se bajan mientras está el saludo, sin esperar al código.
  for (let i = 0; i < CHAT; i++) preload(`/img/tienda3d/chat/${String(i).padStart(2, "0")}.webp`, { as: "image" });
  const sigue = activo && cayo && !junta;
  useEffect(() => {
    if (!sigue) return;
    const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const llega = () => {
      setN((v) => v + 1);
      if (!quieto) pila.current?.animate([{ transform: "none" }, { transform: "translate(-3px,1px) rotate(-.7deg)" }, { transform: "translate(3px,-1px) rotate(.7deg)" }, { transform: "translate(-2px,0) rotate(-.4deg)" }, { transform: "none" }], { duration: 320 });
    };
    // El primero entra enseguida: la escena no llega a quedarse quieta.
    const primero = setTimeout(llega, 350);
    const id = setInterval(llega, 2300);
    return () => {
      clearTimeout(primero);
      clearInterval(id);
    };
  }, [sigue]);
  return (
    <div className={css.tarjeta}>
      <div ref={pila}>
        <Secuencia base="/img/tienda3d/chat" total={CHAT} cuadro={activo && !junta ? CHAT - 1 : 0} ancho={520} alto={439} alt="Un celular tapado de mensajes que preguntan precio, talle y envíos" className={css.chat} alAvanzar={avanzar} />
      </div>
      <p aria-hidden="true" className="absolute left-3.5 top-3.5 flex items-center gap-2 rounded-full bg-white px-3.5 py-2 text-[13px] font-bold tabular-nums text-[#170a03]">
        <i className={css.punto} /> {n} sin leer
      </p>
      <AnimatePresence>
        {sigue && n > 34 && (
          <motion.p key={n} aria-hidden="true" className={css.aviso} initial={{ y: -34, opacity: 0, scale: 0.9 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: 14, opacity: 0, scale: 0.94 }} transition={{ type: "spring", stiffness: 420, damping: 28 }}>
            <MessageCircle className="h-5 w-5 shrink-0 text-[#c2410c]" /> <b className="mr-auto truncate">{AVISOS[n % AVISOS.length]}</b> <span>ahora</span>
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Rubros y productos: es la misma grilla en el editor y en la tienda terminada. */
function Catalogo({ productos, otros, rubro, onRubro, onAbrir, tono, titulo }: { productos: Prenda[]; otros?: Prenda[]; rubro: string; onRubro?: (r: string) => void; onAbrir: (p: Prenda) => void; tono: { fondo: string; tinta: string }; titulo?: string }) {
  return (
    <>
      {titulo && <p className={`${css.titulo} ${css.chico}`}>{titulo}</p>}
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
        <button key={x} type="button" aria-pressed={x === rubro} onClick={() => onRubro(x)} className="h-11 shrink-0 rounded-[10px] bg-white px-4 text-[15px] font-bold shadow-[inset_0_0_0_1px_rgb(23_10_3/0.12)] transition-colors duration-300" style={x === rubro ? { background: tono.fondo, color: tono.tinta } : undefined}>{x}</button>
      ))}
    </div>
  );
}

const BOTON = "flex min-h-14 w-full items-center justify-center gap-2 rounded-[14px] px-6 font-body text-base font-bold transition-transform duration-150 active:scale-[0.97]";

export function TiendaApp({ titulo, whatsapp, texto }: { titulo: string; whatsapp: string; texto: string }) {
  const [tab, setTab] = useState<Tab>("dia");
  const [lado, setLado] = useState(1);
  const [junta, setJunta] = useState(false);
  // Mientras está el saludo de entrada (Splash), los mensajes esperan para caer.
  const [saluda, setSaluda] = useState(true);
  const [nombre, setNombre] = useState("");
  const [escribe, setEscribe] = useState(false);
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
  const [vendidos, setVendidos] = useState(0);
  const [enviado, setEnviado] = useState(false);
  const [final, setFinal] = useState(false);
  const relojes = useRef<ReturnType<typeof setTimeout>[]>([]);
  const agregada = useRef(false);
  const cerrando = useRef(false);
  const arrastro = useRef(false);
  const toque = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const id = setTimeout(() => setSaluda(false), document.documentElement.classList.contains("splash-on") ? 2600 : 0);
    // Si vuelve a la página en la misma pestaña, encuentra su tienda como la dejó.
    const id2 = setTimeout(() => {
      try {
        // Al volver de otra página (por ejemplo, EMY) sigue en la pantalla donde estaba.
        const v: Vista | undefined = history.state?.[VISTA];
        if (v) setTab(v.tab);
        const g = JSON.parse(sessionStorage.getItem(VISTA) ?? "null");
        if (!g) return;
        setNombre(String(g.nombre).slice(0, 22));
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
      const v: Vista = e.state?.[VISTA] ?? { tab: "dia" };
      relojes.current.forEach(clearTimeout);
      setJunta(false);
      setPago("no");
      setFicha(null);
      setVerCarro(false);
      setFinal(Boolean(v.final));
      setTab(v.tab);
    };
    addEventListener("popstate", atras);
    return () => removeEventListener("popstate", atras);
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
  const indice = TABS.findIndex((t) => t.id === tab);

  const ir = (t: Tab, reemplaza = false) => {
    relojes.current.forEach(clearTimeout);
    if (t === tab && !final) {
      setJunta(false);
      return;
    }
    setLado(TABS.findIndex((x) => x.id === t) > indice ? 1 : -1);
    setTab(t);
    setFinal(false);
    setJunta(false);
    anotar({ tab: t }, reemplaza);
    scrollTo({ top: 0, behavior: "instant" });
    medir(t);
  };
  const ordenar = () => {
    if (junta) return;
    navigator.vibrate?.(10);
    setJunta(true);
    relojes.current = [setTimeout(() => ir("tienda"), 560)];
  };
  const verFinal = () => {
    setFinal(true);
    anotar({ tab: "tienda", final: true });
    medir("tienda_final");
  };
  const abrirCarro = () => {
    setVerCarro(true);
    anotar({ tab: "tienda", final });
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
  // Lo próximo que se puede tocar se baja antes, cuando la entrada ya terminó.
  useEffect(() => {
    if (saluda) return;
    const id = setTimeout(() => {
      const cerca = [n, n + 1, n - 1 + visibles.length].map((i) => img(visibles[i % visibles.length], true));
      for (const src of ["/img/tienda3d/vidriera.webp", `/img/tienda3d/${COLORES[color].local}.webp`, ...cerca]) new Image().src = src;
    }, tab === "dia" ? 2200 : 150);
    return () => clearTimeout(id);
  }, [saluda, tab, n, color, visibles]);
  const pasar = (d: number) => {
    setGiro(d);
    setN((n + d + visibles.length) % visibles.length);
  };
  const abrir = (x: Prenda) => {
    if (hoja) return;
    agregada.current = false;
    setTalle(x.talles[1] ?? "");
    setFicha(x.id);
    anotar({ tab: "tienda", final });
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
        setVendidos((v) => v + 1);
        setEnviado(false);
        setVerCarro(false);
        setPago("no");
        ir("panel", true);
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
  // Deslizar de costado cambia de pantalla, salvo sobre la vidriera (ahí cambia de producto).
  const empieza = (e: TouchEvent) => {
    const { clientX: x, clientY: y } = e.touches[0];
    toque.current = x < 24 || x > innerWidth - 24 || (e.target as Element).closest("[data-quieto]") ? null : { x, y };
  };
  const termina = (e: TouchEvent) => {
    if (!toque.current || hoja || final) return;
    const dx = e.changedTouches[0].clientX - toque.current.x;
    const dy = e.changedTouches[0].clientY - toque.current.y;
    const destino = TABS[indice + (dx < 0 ? 1 : -1)];
    if (Math.abs(dx) > 70 && Math.abs(dy) < 45 && destino) ir(destino.id);
  };

  const mensaje = nombre.trim() ? `Hola, soy de ${nombre.trim()}. Probé la muestra en tu web y quiero una tienda así, en color ${COLORES[color].nombre.toLowerCase()}.` : texto;
  const wa = `${whatsapp}?text=${encodeURIComponent(mensaje)}`;
  const props = (t: Tab) => ({ id: `t-${t}`, hidden: tab !== t, className: css.pantalla, style: { "--lado": lado } as CSSProperties });

  return (
    <MotionConfig reducedMotion="user">
      <Nav claro={tab !== "panel"} />
      <div className={`${css.app} ${css[tab]} font-body`} onTouchStart={empieza} onTouchEnd={termina}>
        <h1 className="sr-only">{titulo}</h1>

        {/* 1. Su día a día */}
        <section {...props("dia")}>
          <Mensajes activo={tab === "dia" && !saluda} junta={junta} />
          <p className={`${css.titulo} mt-6`}>Que no se te escape otra venta</p>
          <p className="mt-3 text-[17px] leading-snug text-neutral-700">Te escriben de noche, contestás a la mañana y ya se enfrió.</p>
          <button type="button" onClick={ordenar} className={`${BOTON} mt-6 bg-[#170a03] text-white`}>Probá cómo sería tu tienda <ArrowRight className="h-4 w-4" /></button>
        </section>

        {/* 2. Su tienda */}
        <section {...props("tienda")}>
          <h2 className="sr-only">Probá tu tienda</h2>
          <label htmlFor="nombre-tienda" className="sr-only">¿Cómo se llama tu tienda?</label>
          <input id="nombre-tienda" value={nombre} maxLength={22} autoComplete="off" enterKeyHint="done" placeholder="Escribí el nombre de tu tienda" onChange={(e) => setNombre(e.target.value)} onFocus={() => setEscribe(true)} onBlur={() => setEscribe(false)} onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} className="h-14 w-full rounded-[12px] border-2 border-transparent bg-white px-4 text-[17px] font-semibold outline-none transition-colors placeholder:text-neutral-500 focus:border-[#170a03]" />

          <p className="mt-6 text-[15px] font-bold">¿Qué vendés?</p>
          <Rubros rubro={rubro} onRubro={elegirRubro} tono={COLORES[color]} />

          <div data-quieto className="mt-6 overflow-hidden rounded-[16px] bg-white shadow-[0_28px_60px_-28px_rgba(90,40,10,0.6)]">
            <div className={css.escena} style={{ background: COLORES[antes].fondo, color: COLORES[color].tinta }}>
              {/* El color nuevo se abre en círculo desde el botón que se tocó. */}
              <span key={color} aria-hidden="true" className={css.pinta} style={{ background: COLORES[color].fondo, "--x": `${50 + (color - 2) * 12}%` } as CSSProperties} />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/img/tienda3d/vidriera.webp" alt="" loading="lazy" className={css.vidriera} draggable={false} />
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
                    entra: (g: number) => ({ opacity: 0, x: 170 * g, rotateY: 55 * g, scale: 0.8 }),
                    quieta: { opacity: 1, x: 0, y: 0, rotate: 0, rotateY: 0, scale: 1 },
                    sale: (g: number) => ({ opacity: 0, x: -170 * g, rotateY: -55 * g, scale: 0.8 }),
                  }}
                  initial="entra"
                  animate="quieta"
                  exit="sale"
                  transition={{ type: "spring", stiffness: 240, damping: 26 }}
                  onTap={() => !arrastro.current && abrir(p)}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img(p, true)} alt={p.nombre} draggable={false} loading="lazy" style={{ "--alto": p.alto } as CSSProperties} />
                </motion.div>
              </AnimatePresence>
              {visibles.length > 1 && [-1, 1].map((d) => (
                <button key={d} type="button" onClick={() => pasar(d)} aria-label={d < 0 ? "Producto anterior" : "Producto siguiente"} className={`absolute top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-[#170a03] transition-transform active:scale-90 ${d < 0 ? "left-3" : "right-3"}`}>
                  {d < 0 ? <ChevronLeft className="h-5 w-5" /> : <ChevronRight className="h-5 w-5" />}
                </button>
              ))}
              <div role="group" aria-label="Color de tu tienda" className="absolute inset-x-[20%] bottom-1.5 grid grid-cols-5">
                {COLORES.map((c, i) => (
                  <button key={c.nombre} type="button" aria-label={c.nombre} aria-pressed={i === color} onClick={() => pintar(i)} className="grid h-11 place-items-center">
                    <span className={`h-6 w-6 rounded-full border-2 border-white shadow-[0_2px_8px_rgba(0,0,0,0.3)] transition-transform duration-300 ${i === color ? "scale-[1.35]" : ""}`} style={{ background: c.fondo }} />
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center justify-between gap-3 p-4 pl-5">
              <p className="min-w-0 leading-tight"><b className="block text-base">{p.nombre}</b><b className="text-lg tabular-nums">{pesos(p.precio)}</b></p>
              <button type="button" onClick={verFinal} className="flex h-13 shrink-0 items-center gap-1.5 rounded-[12px] bg-[#ff5c1a] px-4 text-[15px] font-bold transition-transform active:scale-95">Ver mi tienda <ArrowRight className="h-4 w-4" /></button>
            </div>
          </div>
          <Catalogo productos={visibles} otros={otros} rubro={rubro} onAbrir={abrir} tono={COLORES[color]} />
        </section>

        {/* 3. Su panel */}
        <section {...props("panel")}>
          <div key={`caja-${vendidos}`} className={`${css.cajon} ${enviado ? css.salta : ""}`}>
            <Secuencia base="/img/tienda3d/caja" total={CAJA} cuadro={enviado ? CAJA - 1 : 0} ancho={600} alto={475} alt="" className={css.caja} cuando={carro.length > 0 || tab === "panel"} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {!enviado && <img src={img(pedido[0].prenda)} alt="" loading="lazy" className={css.cae} />}
          </div>
          <div key={vendidos}>
            <p className="flex items-center gap-2 text-[15px] text-white/75"><Bell className={`${css.campana} h-4 w-4 text-[#ff5c1a]`} /> Domingo, 23:47 <span className="ml-auto text-sm">Pedido de ejemplo</span></p>
            <h2 className={`${css.titulo} ${css.medio} mt-2`}>Vendiste mientras descansabas</h2>
            <div className={`${css.ficha} mt-5 rounded-[16px] bg-white p-5 text-[#170a03]`}>
              <div className="flex items-center gap-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={img(pedido[0].prenda)} alt="" loading="lazy" className={`h-20 w-20 rounded-[10px] ${css.suelta}`} />
                <div className="min-w-0 flex-1 leading-snug">
                  <b className="block text-[17px]">{pedido[0].prenda.nombre}{pedido.length > 1 ? ` y ${pedido.length - 1} más` : ""}</b>
                  <span className="text-[15px] text-neutral-700">{pedido[0].talle ? `Talle ${pedido[0].talle}, quedan ` : "Quedan "}<b className={`${css.cambia} inline-block text-[#c2410c]`}>4</b></span>
                  <span className="mt-1 flex items-center gap-2.5 text-2xl font-extrabold leading-tight tabular-nums"><span className="whitespace-nowrap">{pesos(cobrado)}</span> <span key={String(enviado)} className={`${css.cambia} rounded-full bg-[#ffe6d6] px-2.5 py-0.5 text-[13px] text-[#9a3412]`}>{enviado ? "Enviado" : "Pagado"}</span></span>
                </div>
              </div>
              {enviado ? (
                <>
                  <button type="button" onClick={() => ir("precio")} className={`${BOTON} mt-5 bg-[#ff5c1a] text-[#170a03]`}>¿Cuánto cuesta? <ArrowRight className="h-4 w-4" /></button>
                  <a href={wa} target="_blank" rel="noopener" className={`${BOTON} mt-1`}>{nombre.trim() ? "Quiero mi tienda" : "Consultar por WhatsApp"}</a>
                </>
              ) : (
                <button type="button" onClick={() => { setEnviado(true); navigator.vibrate?.(10); }} className={`${BOTON} mt-5 bg-[#ff5c1a] text-[#170a03]`}>Marcar como enviado</button>
              )}
            </div>
          </div>
        </section>

        {/* 4. Precio */}
        <section {...props("precio")}>
          <h2 className="sr-only">{tienda} abre las 24 horas</h2>
          <div className={css.local} style={{ background: COLORES[color].fondo }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/img/tienda3d/${COLORES[color].local}.webp`} width={1240} height={760} loading="lazy" alt="" />
            <p aria-hidden="true" className={css.cartel} style={{ fontSize: `${Math.min(7.6, 92 / tienda.length)}cqw` }}>{tienda}</p>
          </div>
          <div className="px-1 pt-7">
            <p className="text-[15px] font-bold">Precio de lanzamiento</p>
            <p className="font-impact text-[4.6rem] font-black not-italic leading-none [font-stretch:80%]">$12.000</p>
            <p className="mt-1 text-lg font-semibold">Más $1.000 por año</p>
            <p className="text-[15px] text-neutral-700">Entrega en hasta 20 días.</p>
            <a href={wa} target="_blank" rel="noopener" className={`${BOTON} mt-6 bg-[#ff5c1a] text-[#170a03]`}>{nombre.trim() ? "Quiero mi tienda" : "Consultar por WhatsApp"} <ArrowRight className="h-4 w-4" /></a>
            <div className="mt-6 flex gap-1" aria-hidden="true">
              {Array.from({ length: 10 }, (_, i) => <i key={i} className={`${css.cupo} h-2 flex-1 rounded-full ${i < 10 - CUPOS ? "bg-neutral-300" : "bg-[#ff5c1a]"}`} style={{ "--i": i } as CSSProperties} />)}
            </div>
            <p className="mt-2 text-[15px] font-bold text-[#c2410c]">Quedan {CUPOS} de 10 cupos a este precio</p>
            <a href="/casos/emy" className={css.caso}>
              <span><b className={`${css.titulo} block`}>EMY</b><b className="mt-1 block text-lg">Indumentaria</b><span className="mt-3 block text-base">Una tienda real, en Salto.</span><b className="mt-4 flex items-center gap-2 whitespace-nowrap">Entrá y mirala <ArrowRight className="h-4 w-4" /></b></span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/img/emy-tienda-portada.webp" width={780} height={1688} alt="Portada de la tienda online de EMY Indumentaria" loading="lazy" />
            </a>
            <h3 className={`${css.titulo} ${css.chico} mt-14`}>Qué trae tu tienda</h3>
            <ul className="mt-7 grid gap-7">
              {TRAE.map(({ icono: Icono, t: q, d }) => (
                <li key={q} className={`${css.asoma} flex gap-4`}>
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-[10px] bg-[#ffeadd] text-[#9a3412]"><Icono className="h-5 w-5" aria-hidden="true" /></span>
                  <p className="text-base leading-snug text-neutral-700"><b className="mb-1 block text-[17px] text-[#170a03]">{q}</b>{d}</p>
                </li>
              ))}
            </ul>
            <h3 className={`${css.titulo} ${css.chico} mt-14`}>Lo que deja de pasarte</h3>
            <div className="mt-5">
              {[
                ["Me escriben de noche y contesto tarde", "La tienda muestra precio, talles y envío a cualquier hora, y toma el pago en el momento."],
                ["Vendí algo que ya no tenía", "El stock baja con cada venta y el talle agotado no se puede comprar."],
                ["Dicen que transfieren y no aparecen", "El pedido por Mercado Pago entra ya pago. El que elige transferencia queda en espera hasta que lo confirmes."],
                ["¿Y si no sé usarla?", "Te enseño a manejarla desde el celular y tenés 30 días de garantía después de la entrega."],
              ].map(([q, a]) => (
                <details key={q} name="dudas" className={`${css.duda} group border-t border-[#170a03]/12`}>
                  <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-3 font-bold [&::-webkit-details-marker]:hidden">{q}<ChevronRight className="h-5 w-5 shrink-0 transition-transform group-open:rotate-90" /></summary>
                  <p className="pb-5 text-base leading-relaxed text-neutral-700">{a}</p>
                </details>
              ))}
              <a href="/demo/casa-lima" className="flex min-h-16 items-center justify-between border-t border-[#170a03]/12 font-bold">Recorrer otra tienda de muestra <ArrowRight className="h-4 w-4" /></a>
              <a href={wa} target="_blank" rel="noopener" className={`${BOTON} mt-6 bg-[#ff5c1a] text-[#170a03]`}>{nombre.trim() ? "Quiero mi tienda" : "Consultar por WhatsApp"} <ArrowRight className="h-4 w-4" /></a>
            </div>
          </div>
        </section>

      <AnimatePresence>
        {tab === "tienda" && carro.length > 0 && !escribe && !final && (
          <motion.button key="barra" type="button" onClick={abrirCarro} initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }} transition={{ type: "spring", stiffness: 420, damping: 30 }} className={css.barra}>
            <span className="flex">
              {carro.slice(-3).map((x, i) => (
                <motion.span key={carro.length - Math.min(3, carro.length) + i} initial={{ y: -46, scale: 1.5, opacity: 0 }} animate={{ y: 0, scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 380, damping: 20 }} className="-ml-3 grid h-10 w-10 place-items-center overflow-hidden rounded-full border-2 border-[#170a03] bg-white first:ml-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img(x.prenda)} alt="" className={`h-full w-full object-contain p-1`} />
                </motion.span>
              ))}
            </span>
            <b className="mr-auto">Ver carrito</b>
            <b className="tabular-nums">{pesos(total)}</b>
          </motion.button>
        )}
      </AnimatePresence>
      <nav aria-label="Secciones de tiendas online" className={`${css.menu} ${escribe || hoja || final ? css.oculto : ""} font-body`} style={{ "--n": indice } as CSSProperties}>
        <i aria-hidden="true" />
        {TABS.map(({ id, nombre: t, icono: Icono }) => (
          <button key={id} type="button" aria-pressed={tab === id} aria-controls={`t-${id}`} onClick={() => ir(id)}>
            <Icono className="h-5 w-5" aria-hidden="true" />
            {t}
          </button>
        ))}
      </nav>
      </div>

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
          <motion.div key="ficha" role="dialog" aria-modal="true" aria-label={abierta.nombre} className={`${css.hoja} font-body`} initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", stiffness: 330, damping: 34 }}>
            <button type="button" autoFocus onClick={cerrar} aria-label="Cerrar" className={css.cerrar}><X className="h-5 w-5" /></button>
            <div className={css.retrato} style={{ background: COLORES[color].fondo }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/img/tienda3d/vidriera.webp" alt="" className={css.vidriera} />
              <motion.img initial={{ scale: 0.7, y: 30 }} animate={{ scale: 1, y: 0 }} transition={{ type: "spring", stiffness: 220, damping: 18, delay: 0.08 }} src={img(abierta, true)} alt={abierta.nombre} className={css.pieza} />
            </div>
            <div className="p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
                <p className="flex items-baseline justify-between gap-3 text-xl font-bold"><span>{abierta.nombre}</span><span className="tabular-nums">{pesos(abierta.precio)}</span></p>
              {abierta.talles.length > 0 && (
                <div role="group" aria-label="Talle" className="mt-5 flex gap-2">
                  {abierta.talles.map((x, i) => {
                    // El último talle se muestra agotado para que se vea cómo lo resuelve la tienda.
                    const agotado = i === abierta.talles.length - 1;
                    return <button key={x} type="button" disabled={agotado} aria-pressed={x === talle} onClick={() => setTalle(x)} className={`h-13 flex-1 rounded-[10px] font-bold transition-colors disabled:bg-transparent disabled:text-neutral-500 disabled:line-through ${x === talle ? "bg-[#170a03] text-white" : "bg-[#fff1e8]"}`}>{x}</button>;
                  })}
                </div>
              )}
              {abierta.talles.length > 0 && <p className="mt-2.5 text-sm text-neutral-700">El talle {abierta.talles[abierta.talles.length - 1]} está agotado: nadie lo puede comprar.</p>}
              <button type="button" onClick={agregar} className={`${BOTON} mt-6 bg-[#ff5c1a] text-[#170a03]`}>Agregar al carrito</button>
            </div>
          </motion.div>
        )}
        {verCarro && (
          <motion.div key="carro" role="dialog" aria-modal="true" aria-label="Carrito" className={`${css.hoja} font-body`} initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", stiffness: 330, damping: 34 }}>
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
    </MotionConfig>
  );
}
