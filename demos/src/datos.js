/* Reglas de los datos de una demo. Todo lo que llega del panel pasa por `limpiar` antes de guardarse. */
export const SITIO = "https://deployuy.com/demo";
export const DIAS = 15;
const DIA = 86400000;

/** Los que rotan en grande: los elegidos en el panel, o los cuatro primeros. */
export function losQueRotan(productos) {
  const elegidos = productos.filter((p) => p.rota);
  return (elegidos.length ? elegidos : productos).slice(0, 4);
}
/** Texto claro u oscuro, el que más contraste con ese fondo. */
export function tintaSobre(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.19 ? "#17120f" : "#ffffff";
}
/** p: color principal · sp: texto sobre el principal · s: tono suave · f: fondo · t: tinta. Tonos de tienda, no de fruta. */
export const PALETAS = {
  bordo: { nombre: "Bordó", p: "#8f0f2b", sp: "#fbf5ef", s: "#dac6ac", f: "#faf6f1", t: "#1f1a17" },
  negro: { nombre: "Negro", p: "#161616", sp: "#ffffff", s: "#dedbd5", f: "#ffffff", t: "#161616" },
  chocolate: { nombre: "Chocolate", p: "#43291e", sp: "#fbf5ef", s: "#d3b08c", f: "#faf6f1", t: "#1f1a17" },
  rosa: { nombre: "Rosa viejo", p: "#a14660", sp: "#fff7f5", s: "#ecd0cd", f: "#fdf8f6", t: "#241a1c" },
  noche: { nombre: "Azul noche", p: "#1b2b4b", sp: "#f7f6f2", s: "#cdd4df", f: "#f8f7f4", t: "#151a24" },
  camel: { nombre: "Camel", p: "#85572e", sp: "#fffaf3", s: "#e6d3bb", f: "#fbf7f0", t: "#231a12" },
};

/** Demos hechas a mano que ya existen en deployuy.com/demo, y rutas propias. */
const OCUPADOS = ["oxley", "shoka", "malquerida", "vale", "cyd", "casa-lima", "casa-nacar", "casa-anden", "casa-ruta", "nike", "panel", "nueva"];

export function hacerSlug(nombre) {
  return String(nombre).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/&/g, " y ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 36).replace(/-+$/, "");
}
export const slugValido = (s) => /^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/.test(s);
export const slugLibre = (s) => slugValido(s) && !OCUPADOS.includes(s);
export const idValido = (s) => /^[a-f0-9]{16}$/.test(s);
/** Nombre de foto: la carpeta es el id de la demo; así una demo no puede apuntar a fotos de otra. */
const fotoDe = (id, v) => (typeof v === "string" && new RegExp(`^${id}/[a-f0-9]{12}\\.(webp|jpg)$`).test(v) ? v : "");

/** Video de portada: uno de demo-app/videos (solo el nombre) o uno subido desde el panel, guardado junto a las fotos de esa demo. */
const videoDe = (id, v) => (typeof v === "string" && (/^[a-z]{2,12}$/.test(v) || new RegExp(`^${id}/[a-f0-9]{12}\\.(mp4|webm)$`).test(v)) ? v : "");

/** Dónde va cada producto en el modelo Probador. "entera" es un vestido o un conjunto: se vende, pero no se combina por partes. */
export const ZONAS = ["arriba", "abajo", "entera", "calzado", "extra"];

const texto = (v, max) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, max);
const pct = (v) => Math.min(100, Math.max(0, Math.round(Number(v)) || 0));

const tallesDe = (v) => [...new Set((Array.isArray(v) ? v : String(v ?? "").split(",")).map((t) => texto(t, 8)).filter(Boolean))].slice(0, 10);
const colorDe = (v) => (/^#[0-9a-f]{6}$/.test(v) ? v : "");

/** Casa Lima vive en el código de la web: acá se guarda solo lo que cambió de cada producto, por su id. */
export function limpiarCambios(id, x) {
  const cambios = {};
  for (const [k, p] of Object.entries(x && typeof x === "object" && !Array.isArray(x) ? x : {}).slice(0, 80)) {
    if (!/^[a-z]{2,20}$/.test(k) || !p || typeof p !== "object") continue;
    const nombre = texto(p.nombre, 50), precio = Math.round(Number(p.precio)), foto = fotoDe(id, p.foto), c = {};
    if (nombre) c.nombre = nombre;
    if (precio > 0 && precio < 10000000) c.precio = precio;
    if (p.talles !== undefined) c.talles = tallesDe(p.talles);
    if (foto) Object.assign(c, { foto, sinFondo: p.sinFondo === true, original: fotoDe(id, p.original), tono: colorDe(p.tono) });
    if (p.fuera === true) c.fuera = true;
    if (Object.keys(c).length) cambios[k] = c;
  }
  return cambios;
}

/** Devuelve { demo } lista para guardar, o { error } con lo que falta. */
export function limpiar(x) {
  if (!x || typeof x !== "object" || !idValido(x.id)) return { error: "La demo no es válida. Volvé a empezar." };
  const nombre = texto(x.nombre, 40);
  if (nombre.length < 2) return { error: "Falta el nombre de la tienda." };
  const vistos = new Set();
  const productos = (Array.isArray(x.productos) ? x.productos : []).slice(0, 24).flatMap((p, i) => {
    const foto = fotoDe(x.id, p?.foto);
    if (!foto || vistos.has(foto)) return [];
    vistos.add(foto);
    const precio = Math.round(Number(p.precio));
    return [{
      id: foto.slice(17, 29),
      foto,
      sinFondo: p.sinFondo === true,
      nombre: texto(p.nombre, 50) || `Producto ${i + 1}`,
      precio: precio > 0 && precio < 10000000 ? precio : 0,
      ejemplo: p.ejemplo === true,
      talles: tallesDe(p.talles),
      zona: ZONAS.includes(p.zona) ? p.zona : "arriba",
      genero: ["m", "h"].includes(p.genero) ? p.genero : "mh",
      tono: colorDe(p.tono),
      original: fotoDe(x.id, p.original),
      // Otras fotos del mismo producto: ángulos, detalles o con una persona. Se ven en la ficha, después de la principal.
      mas: [...new Set((Array.isArray(p.mas) ? p.mas : []).map((f) => fotoDe(x.id, f)).filter((f) => f && f !== foto))].slice(0, 5),
      // Parte que rota: si la eligieron, cómo se ve, y la foto entera ya encuadrada con el color de su borde de abajo.
      rota: p.rota === true,
      vista: ["entera", "flota"].includes(p.vista) ? p.vista : "",
      cortado: typeof p.cortado === "boolean" ? p.cortado : undefined,
      escena: fotoDe(x.id, p.escena),
      escenaDe: fotoDe(x.id, p.escenaDe),
      fondo: colorDe(p.fondo),
    }];
  });
  if (productos.length < 3) return { error: "Subí al menos 3 fotos de productos." };
  if (productos.some((p) => !p.precio)) return { error: "Hay productos sin precio." };
  return {
    demo: {
      id: x.id,
      modelo: x.modelo === "probador" ? "probador" : "clasica",
      nombre,
      // Título de portada. Las demos anteriores no tienen: muestran el nombre de la tienda.
      titulo: texto(x.titulo, 40),
      rubro: /^[a-z]{2,12}$/.test(x.rubro) ? x.rubro : "",
      // La foto de portada queda para el panel y las vistas previas, y es el primer cuadro de los videos subidos.
      video: videoDe(x.id, x.video),
      frase: texto(x.frase, 160) || "Lo nuevo ya está en la tienda",
      datos: (Array.isArray(x.datos) ? x.datos : []).map((d) => texto(d, 40)).filter(Boolean).slice(0, 4),
      paleta: Object.hasOwn(PALETAS, x.paleta) ? x.paleta : "bordo",
      logo: fotoDe(x.id, x.logo),
      portada: fotoDe(x.id, x.portada) || productos[0].foto,
      og: fotoDe(x.id, x.og),
      foco: [pct(x.foco?.[0] ?? 50), pct(x.foco?.[1] ?? 30)],
      productos,
    },
  };
}

export const nuevoVencimiento = (ahora = Date.now()) => ahora + DIAS * DIA;
/** Fecha de las tiendas de ejemplo: el bot las manda siempre, así que no vencen. */
export const SIEMPRE = Date.UTC(2100, 0, 1);
export const vencida = (d, ahora = Date.now()) => d.vence < ahora;
/** Las fotos son del prospecto: a los 30 días de vencida se borra todo. */
export const paraBorrar = (d, ahora = Date.now()) => d.vence + 30 * DIA < ahora;

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
export const json = (v) => JSON.stringify(v).replace(/</g, "\\u003c");
export const pesos = (n) => "$\u00a0" + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
