"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type TouchEvent } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { ArrowRight, Bell, Camera, Check, ChevronLeft, ChevronRight, ClipboardList, CreditCard, MessageCircle, Palette, Shirt, Store, Tag, Truck, Wrench, X } from "lucide-react";
import { Nav } from "@/components/Nav";
import css from "./TiendaApp.module.css";

/* Tiendas online: el visitante arma una muestra con el nombre de su negocio, compra en ella y ve entrar el pedido.
   Cuatro pantallas con menú abajo. Las cuatro están siempre en el HTML (para los buscadores); se muestra una.
   El nombre que se escribe no se guarda ni se mide: solo viaja en el mensaje de WhatsApp si la persona lo envía. */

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
type Prenda = { id: string; nombre: string; precio: number; talles: string[]; rubro: string; foto?: string };
const PRENDAS: Prenda[] = [
  { id: "campera", nombre: "Campera bomber", precio: 2490, talles: ["S", "M", "L", "XL"], rubro: "Ropa" },
  { id: "cartera", nombre: "Cartera de mimbre", precio: 1890, talles: [], rubro: "Carteras" },
  { id: "poncho", nombre: "Poncho tejido", precio: 2190, talles: ["S", "M", "L"], rubro: "Ropa" },
  { id: "botas", nombre: "Botas de cuero", precio: 2490, talles: ["37", "38", "39", "40"], rubro: "Calzado" },
  { id: "camisa", nombre: "Camisa de lunares", precio: 1690, talles: ["S", "M", "L"], rubro: "Ropa" },
  { id: "rosa", nombre: "Cartera con cadena", precio: 1790, talles: [], rubro: "Carteras" },
  { id: "short", nombre: "Short de jean", precio: 1490, talles: ["S", "M", "L"], rubro: "Ropa" },
];
const RUBROS = ["Todo", "Ropa", "Carteras", "Calzado"];
type Renglon = { prenda: Prenda; talle: string };
const COLORES = [
  { nombre: "Naranja", fondo: "#ff7e38", tinta: "#170a03" },
  { nombre: "Negro", fondo: "#17120f", tinta: "#ffffff" },
  { nombre: "Bordó", fondo: "#6b1229", tinta: "#ffffff" },
  { nombre: "Verde", fondo: "#1f4a3a", tinta: "#ffffff" },
  { nombre: "Rosa", fondo: "#f4c6cf", tinta: "#4a1020" },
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
const img = (p: Prenda, grande = false) => p.foto ?? `/demo-app/probador/img/${p.id}${grande ? "-g" : ""}.webp`;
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

const CHAT = 30;
const CAJA = 14;

/** Escena 3D ya renderizada, cuadro por cuadro: avanza o retrocede hasta el cuadro pedido. */
function Secuencia({ base, total, cuadro, ancho, alto, alt, className, prioridad }: { base: string; total: number; cuadro: number; ancho: number; alto: number; alt: string; className?: string; prioridad?: boolean }) {
  const lienzo = useRef<HTMLCanvasElement>(null);
  const fotos = useRef<HTMLImageElement[]>([]);
  const actual = useRef(0);
  const ruta = (i: number) => `${base}/${String(i).padStart(2, "0")}.webp`;

  useEffect(() => {
    // La primera escena se baja al entrar; las demás, cuando el navegador queda libre.
    const cargar = () => {
      if (fotos.current.length) return;
      fotos.current = Array.from({ length: total }, (_, i) => Object.assign(new Image(), { src: `${base}/${String(i).padStart(2, "0")}.webp` }));
    };
    const id = setTimeout(cargar, prioridad ? 0 : 1800);
    return () => clearTimeout(id);
  }, [base, total, prioridad]);

  useEffect(() => {
    const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let id = 0;
    let antes = 0;
    const paso = (t: number) => {
      id = requestAnimationFrame(paso);
      if (t - antes < 34) return;
      const dif = cuadro - actual.current;
      const sig = quieto ? cuadro : actual.current + Math.sign(dif) * Math.min(Math.abs(dif), Math.abs(dif) > 12 ? 2 : 1);
      const foto = fotos.current[sig];
      if (!foto?.complete || !foto.naturalWidth) return;
      antes = t;
      const c = lienzo.current?.getContext("2d");
      if (!c) return;
      c.canvas.style.backgroundImage = "none";
      c.clearRect(0, 0, ancho, alto);
      c.drawImage(foto, 0, 0, ancho, alto);
      actual.current = sig;
      if (sig === cuadro) cancelAnimationFrame(id);
    };
    id = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(id);
  }, [cuadro, ancho, alto]);

  return <canvas ref={lienzo} width={ancho} height={alto} role={alt ? "img" : undefined} aria-label={alt || undefined} aria-hidden={alt ? undefined : true} className={className} style={{ backgroundImage: `url(${ruta(0)})` }} />;
}

/** Mensajes sin leer: sube mientras cae la pila. */
function SinLeer({ activo, onLlega }: { activo: boolean; onLlega: () => void }) {
  const [n, setN] = useState(3);
  useEffect(() => {
    if (!activo) return;
    let v = 3;
    let id: ReturnType<typeof setTimeout>;
    // Sube rápido mientras caen; después sigue entrando uno cada tanto, junto con la vibración del celular.
    const suma = () => {
      v++;
      setN(v);
      if (v >= 34) onLlega();
      id = setTimeout(suma, v < 34 ? 50 : 2600);
    };
    id = setTimeout(suma, 400);
    return () => clearTimeout(id);
  }, [activo, onLlega]);
  return (
    <p aria-hidden="true" className="absolute left-4 top-4 flex items-center gap-2 rounded-full bg-white px-3.5 py-2 text-[13px] font-bold tabular-nums text-[#170a03] shadow-[0_8px_20px_-8px_rgba(90,30,0,0.5)]">
      <i className={css.punto} /> {n} sin leer
    </p>
  );
}

const BOTON = "flex min-h-14 w-full items-center justify-center gap-2 rounded-full px-6 font-body text-base font-bold transition-transform duration-150 active:scale-[0.97]";

export function TiendaApp({ titulo, whatsapp, texto }: { titulo: string; whatsapp: string; texto: string }) {
  const [tab, setTab] = useState<Tab>("dia");
  const [lado, setLado] = useState(1);
  const [junta, setJunta] = useState(false);
  // Saludo de entrada: una vez por visita, se va solo o con un toque.
  const [saluda, setSaluda] = useState(true);
  const [nombre, setNombre] = useState("");
  const [escribe, setEscribe] = useState(false);
  const [color, setColor] = useState(0);
  const [antes, setAntes] = useState(0);
  const [n, setN] = useState(0);
  const [giro, setGiro] = useState(1);
  const [propio, setPropio] = useState<Prenda | null>(null);
  const [rubro, setRubro] = useState("Todo");
  const [ficha, setFicha] = useState<string | null>(null);
  const [talle, setTalle] = useState("");
  const [carro, setCarro] = useState<Renglon[]>([]);
  const [verCarro, setVerCarro] = useState(false);
  const [pago, setPago] = useState<"no" | "va" | "ok">("no");
  const [pedido, setPedido] = useState<Renglon[]>([{ prenda: PRENDAS[0], talle: "M" }]);
  const [vendidos, setVendidos] = useState(0);
  const [enviado, setEnviado] = useState(false);
  const campo = useRef<HTMLInputElement>(null);
  const pila = useRef<HTMLDivElement>(null);
  const toque = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    let visto = false;
    try {
      visto = sessionStorage.getItem("saludo-tiendas") === "1";
      sessionStorage.setItem("saludo-tiendas", "1");
    } catch {}
    const id = setTimeout(() => setSaluda(false), visto || matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 1900);
    return () => clearTimeout(id);
  }, []);

  const productos = propio ? [propio, ...PRENDAS] : PRENDAS;
  const p = productos[n % productos.length];
  const visibles = productos.filter((x) => rubro === "Todo" || x.rubro === rubro || x.id === "propio");
  const abierta = productos.find((x) => x.id === ficha) ?? null;
  const total = carro.reduce((s, x) => s + x.prenda.precio, 0);
  const cobrado = pedido.reduce((s, x) => s + x.prenda.precio, 0);
  const hoja = Boolean(abierta) || verCarro;
  const tienda = nombre.trim() || "Tu tienda";
  const lineas = tienda.length > 13 ? renglones(tienda) : [tienda];
  const cuerpo = Math.min(lineas.length > 1 ? 15 : 27, 172 / Math.max(...lineas.map((x) => x.length)));
  const indice = TABS.findIndex((t) => t.id === tab);

  const ir = (t: Tab) => {
    if (t === tab) return;
    setLado(TABS.findIndex((x) => x.id === t) > indice ? 1 : -1);
    setTab(t);
    setJunta(false);
    scrollTo({ top: 0, behavior: "instant" });
    medir(t);
  };
  const ordenar = () => {
    if (junta) return;
    navigator.vibrate?.(10);
    setJunta(true);
    setTimeout(() => ir("tienda"), 560);
  };
  const pintar = (i: number) => {
    if (i === color) return;
    setAntes(color);
    setColor(i);
  };
  const pasar = (d: number) => {
    setGiro(d);
    setN((n + d + productos.length) % productos.length);
  };
  const abrir = (x: Prenda) => {
    setTalle(x.talles[1] ?? "");
    setFicha(x.id);
  };
  const agregar = () => {
    if (!abierta) return;
    navigator.vibrate?.(12);
    setCarro((c) => [...c, { prenda: abierta, talle }]);
    setFicha(null);
    medir("carrito");
  };
  const pagar = () => {
    if (pago !== "no") return;
    setPago("va");
    medir("compra");
    setTimeout(() => {
      setPago("ok");
      navigator.vibrate?.([12, 60, 20]);
    }, 900);
    setTimeout(() => {
      setPedido(carro);
      setCarro([]);
      setVendidos((v) => v + 1);
      setEnviado(false);
      setVerCarro(false);
      setPago("no");
      ir("panel");
    }, 1900);
  };
  // La foto se lee y se muestra en este teléfono; no se manda a ningún servidor.
  const subir = (archivo?: File) => {
    if (!archivo) return;
    if (propio?.foto) URL.revokeObjectURL(propio.foto);
    const nuevo: Prenda = { id: "propio", nombre: propio?.nombre ?? "Tu producto", precio: propio?.precio ?? 1990, talles: [], rubro: "Tuyo", foto: URL.createObjectURL(archivo) };
    setPropio(nuevo);
    setN(0);
    setGiro(1);
    setFicha("propio");
    medir("foto_propia");
  };
  useEffect(() => {
    if (!hoja) return;
    const antesOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setFicha(null);
      setVerCarro(false);
    };
    addEventListener("keydown", tecla);
    return () => {
      document.documentElement.style.overflow = antesOverflow;
      removeEventListener("keydown", tecla);
    };
  }, [hoja]);
  // Deslizar de costado cambia de pantalla, salvo sobre la vidriera (ahí cambia de producto).
  const empieza = (e: TouchEvent) => {
    const { clientX: x, clientY: y } = e.touches[0];
    toque.current = x < 24 || x > innerWidth - 24 || (e.target as Element).closest("[data-quieto]") ? null : { x, y };
  };
  const termina = (e: TouchEvent) => {
    if (!toque.current || hoja) return;
    const dx = e.changedTouches[0].clientX - toque.current.x;
    const dy = e.changedTouches[0].clientY - toque.current.y;
    const destino = TABS[indice + (dx < 0 ? 1 : -1)];
    if (Math.abs(dx) > 70 && Math.abs(dy) < 45 && destino) ir(destino.id);
  };

  const vibrar = useCallback(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    pila.current?.animate([{ transform: "none" }, { transform: "translate(-3px,1px) rotate(-.7deg)" }, { transform: "translate(3px,-1px) rotate(.7deg)" }, { transform: "translate(-2px,0) rotate(-.4deg)" }, { transform: "translate(2px,0) rotate(.4deg)" }, { transform: "none" }], { duration: 360 });
  }, []);

  const mensaje = nombre.trim() ? `Hola, soy de ${nombre.trim()}. Probé la muestra en tu web y quiero una tienda así.` : texto;
  const wa = `${whatsapp}?text=${encodeURIComponent(mensaje)}`;
  const props = (t: Tab) => ({ id: `t-${t}`, hidden: tab !== t, className: css.pantalla, style: { "--lado": lado } as CSSProperties });

  return (
    <MotionConfig reducedMotion="user">
      <Nav claro={tab !== "panel"} />
      <AnimatePresence>
        {saluda && (
          <motion.div key="saludo" className={`${css.saludo} font-body`} onClick={() => setSaluda(false)} exit={{ clipPath: "inset(0% 0% 100% 0% round 0px 0px 48px 48px)" }} transition={{ duration: 0.65, ease: [0.7, 0, 0.2, 1] }}>
            <p className={css.titulo}>
              <span>Hola,</span> <span>somos</span> <span>DeployUY</span>
            </p>
            <p>Hacemos tiendas online para negocios como el tuyo.</p>
          </motion.div>
        )}
      </AnimatePresence>
      <div className={`${css.app} ${css[tab]} font-body`} onTouchStart={empieza} onTouchEnd={termina}>
        <h1 className="sr-only">{titulo}</h1>

        {/* 1. Su día a día */}
        <section {...props("dia")}>
          <div className={css.tarjeta}>
            <div ref={pila}>
            <Secuencia base="/img/tienda3d/chat" total={CHAT} cuadro={tab !== "dia" || junta || saluda ? 0 : CHAT - 1} ancho={640} alto={540} alt="Un celular tapado de mensajes que preguntan precio, talle y envíos" className={css.chat} prioridad />
            </div>
            <SinLeer activo={tab === "dia" && !junta && !saluda} onLlega={vibrar} />
          </div>
          <p className={`${css.titulo} mt-7`}>Que no se te escape otra venta</p>
          <p className="mt-3 text-[17px] leading-snug text-neutral-700">Te escriben de noche, contestás a la mañana y ya se enfrió.</p>
          <button type="button" onClick={ordenar} className={`${BOTON} mt-7 bg-[#170a03] text-white`}>Probá cómo sería tu tienda <ArrowRight className="h-4 w-4" /></button>
        </section>

        {/* 2. Su tienda */}
        <section {...props("tienda")}>
          <h2 className="sr-only">Probá tu tienda</h2>
          <label htmlFor="nombre-tienda" className="sr-only">¿Cómo se llama tu tienda?</label>
          <input ref={campo} id="nombre-tienda" value={nombre} maxLength={22} autoComplete="off" enterKeyHint="done" placeholder="Escribí el nombre de tu tienda" onChange={(e) => setNombre(e.target.value)} onFocus={() => setEscribe(true)} onBlur={() => setEscribe(false)} onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} className="h-14 w-full rounded-2xl border-2 border-transparent bg-white px-4 text-[17px] font-semibold outline-none transition-colors placeholder:text-neutral-500 focus:border-[#ff7e38]" />

          <div data-quieto className="mt-4 overflow-hidden rounded-[1.8rem] bg-white shadow-[0_28px_60px_-28px_rgba(90,40,10,0.6)]">
            <div className={css.escena} style={{ background: COLORES[antes].fondo, color: COLORES[color].tinta }}>
              {/* El color nuevo se abre en círculo desde el botón que se tocó. */}
              <span key={color} aria-hidden="true" className={css.pinta} style={{ background: COLORES[color].fondo, "--x": `${50 + (color - 2) * 12}%` } as CSSProperties} />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/img/tienda3d/vidriera.webp" alt="" className={css.vidriera} draggable={false} />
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
                  onTap={() => abrir(p)}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img(p, true)} alt={p.nombre} draggable={false} className={p.foto ? css.foto : undefined} />
                </motion.div>
              </AnimatePresence>
              {[-1, 1].map((d) => (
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
              <p className="min-w-0 leading-tight"><b className="block truncate text-[17px]">{p.nombre}</b><span className="tabular-nums">{pesos(p.precio)}</span></p>
              <button type="button" onClick={() => abrir(p)} className="h-12 shrink-0 rounded-full bg-[#170a03] px-6 text-[15px] font-bold text-white transition-transform active:scale-95">Ver</button>
            </div>
          </div>

          <label className={`${css.subir} mt-4 flex cursor-pointer items-center gap-4 rounded-[1.8rem] bg-[#ff7e38] p-4 pr-5 transition-transform active:scale-[0.98]`}>
            <span className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-2xl bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {propio ? <img src={propio.foto} alt="" className="h-full w-full object-cover" /> : <Camera className="h-6 w-6" aria-hidden="true" />}
            </span>
            <span className="leading-snug"><b className="block text-[17px]">{propio ? "Cambiar mi foto" : "Poné un producto tuyo"}</b><span className="text-sm">La foto queda en tu teléfono.</span></span>
            <input type="file" accept="image/*" className="sr-only" onChange={(e) => { subir(e.target.files?.[0]); e.target.value = ""; }} />
          </label>

          <div data-quieto role="group" aria-label="Categorías" className={`${css.rubros} mt-7`}>
            {RUBROS.map((x) => (
              <button key={x} type="button" aria-pressed={x === rubro} onClick={() => setRubro(x)} className={`h-11 shrink-0 rounded-full px-5 text-[15px] font-bold transition-colors ${x === rubro ? "bg-[#170a03] text-white" : "bg-white"}`}>{x}</button>
            ))}
          </div>
          <ul className="mt-4 grid grid-cols-2 gap-3">
            <AnimatePresence initial={false} mode="popLayout">
              {visibles.map((x) => (
                <motion.li key={x.id} layout initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.85 }} transition={{ type: "spring", stiffness: 380, damping: 34 }}>
                  <button type="button" onClick={() => abrir(x)} className="block w-full overflow-hidden rounded-[1.4rem] bg-white p-2 pb-3.5 text-left transition-transform active:scale-[0.97]">
                    <span className={css.celda} style={{ "--tono": COLORES[color].fondo } as CSSProperties}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={img(x)} alt="" loading="lazy" className={x.foto ? css.llena : undefined} />
                    </span>
                    <span className="mt-2.5 block truncate px-1.5 text-[15px] font-semibold">{x.nombre}</span>
                    <span className="block px-1.5 font-bold tabular-nums">{pesos(x.precio)}</span>
                  </button>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        </section>

        {/* 3. Su panel */}
        <section {...props("panel")}>
          <div key={`caja-${vendidos}`} className={`${css.cajon} ${enviado ? css.salta : ""}`}>
            <Secuencia base="/img/tienda3d/caja" total={CAJA} cuadro={enviado ? CAJA - 1 : 0} ancho={600} alto={475} alt="" className={css.caja} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {!enviado && <img src={img(pedido[0].prenda)} alt="" className={css.cae} />}
          </div>
          <div key={vendidos}>
            <p className="flex items-center gap-2 text-[15px] text-white/75"><Bell className={`${css.campana} h-4 w-4 text-[#ff7e38]`} /> Domingo, 23:47</p>
            <h2 className={`${css.titulo} mt-2`}>Vendiste mientras descansabas</h2>
            <div className={`${css.ficha} mt-6 rounded-[1.8rem] bg-white p-5 text-[#170a03]`}>
              <div className="flex items-center gap-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={img(pedido[0].prenda)} alt="" className={`h-20 w-20 rounded-2xl bg-[#fff1e8] ${pedido[0].prenda.foto ? "object-cover" : "object-contain p-1.5"}`} />
                <div className="min-w-0 flex-1 leading-snug">
                  <b className="block text-[17px]">{pedido[0].prenda.nombre}{pedido.length > 1 ? ` y ${pedido.length - 1} más` : ""}</b>
                  <span className="text-[15px] text-neutral-700">{pedido[0].talle ? `Talle ${pedido[0].talle}, quedan ` : "Quedan "}<b className={`${css.cambia} inline-block text-[#c2410c]`}>4</b></span>
                  <span className="mt-1.5 flex items-center gap-2 font-bold tabular-nums">{pesos(cobrado)} <span key={String(enviado)} className={`${css.cambia} rounded-full bg-[#ffe6d6] px-2.5 py-0.5 text-[13px] text-[#9a3412]`}>{enviado ? "Enviado" : "Pagado"}</span></span>
                </div>
              </div>
              {enviado ? (
                <button type="button" onClick={() => ir("precio")} className={`${BOTON} mt-5 bg-[#ff7e38] text-[#170a03]`}>¿Cuánto cuesta? <ArrowRight className="h-4 w-4" /></button>
              ) : (
                <button type="button" onClick={() => { setEnviado(true); navigator.vibrate?.(10); }} className={`${BOTON} mt-5 bg-[#ff7e38] text-[#170a03]`}>Marcar como enviado</button>
              )}
            </div>
            <p className="mt-4 text-center text-[13px] text-white/60">Pedido de ejemplo</p>
          </div>
        </section>

        {/* 4. Precio */}
        <section {...props("precio")}>
          <h2 className="sr-only">{tienda} abre las 24 horas</h2>
          <div className={css.local}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/img/tienda3d/local.webp" width={1240} height={760} alt="" />
            <p aria-hidden="true" className={css.cartel} style={{ fontSize: `${Math.min(7.6, 92 / tienda.length)}cqw` }}>{tienda}</p>
          </div>
          <div className="px-1 pt-7">
            <p className="text-[15px] font-bold">Precio de lanzamiento</p>
            <p className="font-impact text-[4.6rem] font-black not-italic leading-none [font-stretch:80%]">$12.000</p>
            <p className="mt-1 text-[15px] text-neutral-700">Más $1.000 por año. Entrega en hasta 20 días.</p>
            <a href={wa} target="_blank" rel="noopener" className={`${BOTON} mt-6 bg-[#ff7e38] text-[#170a03]`}>{nombre.trim() ? "Quiero mi tienda" : "Consultar por WhatsApp"} <ArrowRight className="h-4 w-4" /></a>
            <div className="mt-6 flex gap-1" aria-hidden="true">
              {Array.from({ length: 10 }, (_, i) => <i key={i} className={`${css.cupo} h-2 flex-1 rounded-full ${i < 10 - CUPOS ? "bg-neutral-300" : "bg-[#ff7e38]"}`} style={{ "--i": i } as CSSProperties} />)}
            </div>
            <p className="mt-2 text-[15px] font-bold text-[#c2410c]">Quedan {CUPOS} de 10 cupos a este precio</p>
            <h3 className={`${css.titulo} ${css.chico} mt-14`}>Qué trae tu tienda</h3>
            <ul className="mt-7 grid gap-7">
              {TRAE.map(({ icono: Icono, t: q, d }) => (
                <li key={q} className={`${css.asoma} flex gap-4`}>
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#ffeadd] text-[#9a3412]"><Icono className="h-5 w-5" aria-hidden="true" /></span>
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
              <div className="grid border-t border-[#170a03]/12 pt-2 font-bold">
                <a href="/demo/casa-lima?hola" className="flex min-h-14 items-center justify-between">Recorrer una tienda completa <ArrowRight className="h-4 w-4" /></a>
                <a href="/casos/emy" className="flex min-h-14 items-center justify-between">Ver una tienda que hicimos <ArrowRight className="h-4 w-4" /></a>
              </div>
            </div>
          </div>
        </section>

      <AnimatePresence>
        {tab === "tienda" && carro.length > 0 && !escribe && (
          <motion.button key="barra" type="button" onClick={() => setVerCarro(true)} initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }} transition={{ type: "spring", stiffness: 420, damping: 30 }} className={css.barra}>
            <span className="flex">
              {carro.slice(-3).map((x, i) => (
                <motion.span key={carro.length - Math.min(3, carro.length) + i} initial={{ y: -46, scale: 1.5, opacity: 0 }} animate={{ y: 0, scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 380, damping: 20 }} className="-ml-3 grid h-10 w-10 place-items-center overflow-hidden rounded-full border-2 border-[#170a03] bg-white first:ml-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img(x.prenda)} alt="" className={`h-full w-full ${x.prenda.foto ? "object-cover" : "object-contain p-1"}`} />
                </motion.span>
              ))}
            </span>
            <b className="mr-auto">Ver carrito</b>
            <b className="tabular-nums">{pesos(total)}</b>
          </motion.button>
        )}
      </AnimatePresence>
      <nav aria-label="Secciones de tiendas online" className={`${css.menu} ${escribe || hoja ? css.oculto : ""} font-body`} style={{ "--n": indice } as CSSProperties}>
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
        {hoja && (
          <motion.div key="fondo" className={css.velo} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => { if (pago === "no") { setFicha(null); setVerCarro(false); } }} />
        )}
        {abierta && (
          <motion.div key="ficha" role="dialog" aria-modal="true" aria-label={abierta.nombre} className={`${css.hoja} font-body`} initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", stiffness: 330, damping: 34 }}>
            <button type="button" autoFocus onClick={() => setFicha(null)} aria-label="Cerrar" className={css.cerrar}><X className="h-5 w-5" /></button>
            <div className={css.retrato} style={{ background: COLORES[color].fondo }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {!abierta.foto && <img src="/img/tienda3d/vidriera.webp" alt="" className={css.vidriera} />}
              <motion.img initial={{ scale: 0.7, y: 30 }} animate={{ scale: 1, y: 0 }} transition={{ type: "spring", stiffness: 220, damping: 18, delay: 0.08 }} src={img(abierta, true)} alt={abierta.nombre} className={abierta.foto ? css.llena : css.pieza} />
            </div>
            <div className="p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
              {abierta.id === "propio" ? (
                <div className="grid grid-cols-[1fr_7.5rem] gap-3">
                  <label className="text-sm font-semibold text-neutral-700">Nombre
                    <input value={abierta.nombre} maxLength={28} onFocus={(e) => e.target.select()} onChange={(e) => setPropio({ ...abierta, nombre: e.target.value })} className={css.campo} />
                  </label>
                  <label className="text-sm font-semibold text-neutral-700">Precio
                    <input value={abierta.precio || ""} inputMode="numeric" onFocus={(e) => e.target.select()} onChange={(e) => setPropio({ ...abierta, precio: Number(e.target.value.replace(/\D/g, "").slice(0, 6)) })} className={css.campo} />
                  </label>
                </div>
              ) : (
                <p className="flex items-baseline justify-between gap-3 text-xl font-bold"><span>{abierta.nombre}</span><span className="tabular-nums">{pesos(abierta.precio)}</span></p>
              )}
              {abierta.talles.length > 0 && (
                <div role="group" aria-label="Talle" className="mt-5 flex gap-2">
                  {abierta.talles.map((x, i) => {
                    // El último talle se muestra agotado para que se vea cómo lo resuelve la tienda.
                    const agotado = i === abierta.talles.length - 1;
                    return <button key={x} type="button" disabled={agotado} aria-pressed={x === talle} onClick={() => setTalle(x)} className={`h-13 flex-1 rounded-2xl font-bold transition-colors disabled:bg-transparent disabled:text-neutral-500 disabled:line-through ${x === talle ? "bg-[#170a03] text-white" : "bg-[#fff1e8]"}`}>{x}</button>;
                  })}
                </div>
              )}
              {abierta.talles.length > 0 && <p className="mt-2.5 text-sm text-neutral-700">El talle {abierta.talles[abierta.talles.length - 1]} está agotado: nadie lo puede comprar.</p>}
              <button type="button" onClick={agregar} disabled={!abierta.precio} className={`${BOTON} mt-6 bg-[#ff7e38] text-[#170a03] disabled:opacity-50`}>Agregar al carrito</button>
            </div>
          </motion.div>
        )}
        {verCarro && (
          <motion.div key="carro" role="dialog" aria-modal="true" aria-label="Carrito" className={`${css.hoja} font-body`} initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", stiffness: 330, damping: 34 }}>
            <div className="p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
              <div className="flex items-center justify-between">
                <p className="text-xl font-bold">Tu carrito en {tienda}</p>
                <button type="button" autoFocus onClick={() => pago === "no" && setVerCarro(false)} aria-label="Cerrar" className="-mr-2 grid h-11 w-11 place-items-center"><X className="h-5 w-5" /></button>
              </div>
              <ul className="mt-3 max-h-[40svh] divide-y divide-[#170a03]/10 overflow-y-auto">
                {carro.map((x, i) => (
                  <li key={i} className="flex items-center gap-4 py-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={img(x.prenda)} alt="" className={`h-16 w-16 rounded-2xl bg-[#fff1e8] ${x.prenda.foto ? "object-cover" : "object-contain p-1.5"}`} />
                    <p className="min-w-0 flex-1 leading-snug"><b className="block truncate">{x.prenda.nombre}</b><span className="text-sm text-neutral-700">{x.talle ? `Talle ${x.talle}` : "Talle único"}</span></p>
                    <b className="tabular-nums">{pesos(x.prenda.precio)}</b>
                    <button type="button" aria-label={`Quitar ${x.prenda.nombre}`} disabled={pago !== "no"} onClick={() => { if (carro.length === 1) setVerCarro(false); setCarro(carro.filter((_, k) => k !== i)); }} className="-mr-2 grid h-11 w-9 place-items-center text-neutral-600"><X className="h-4 w-4" /></button>
                  </li>
                ))}
              </ul>
              <p className="mt-4 flex items-baseline justify-between border-t border-[#170a03]/10 pt-4 text-lg font-bold">Total <span className="text-2xl tabular-nums">{pesos(total)}</span></p>
              <button type="button" onClick={pagar} aria-live="polite" className={`${BOTON} mt-5 text-[#170a03] transition-colors ${pago === "ok" ? "bg-[#ffd9c0]" : "bg-[#ff7e38]"}`}>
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
