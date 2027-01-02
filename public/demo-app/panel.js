/* Panel privado para crear demos desde el celular. Las fotos se achican en el teléfono antes de subir. */
const PALETAS = JSON.parse(document.getElementById("paletas").textContent);
const SITIO = "https://deployuy.com/demo", BASE = new URL(".", document.currentScript.src).href;
const $ = (s, r = document) => r.querySelector(s);
const app = $("#app");
const el = (t, p = {}, ...h) => { const { on = {}, attr = {}, ...r } = p; const e = Object.assign(document.createElement(t), r); for (const k in on) e.addEventListener(k, on[k]); for (const k in attr) e.setAttribute(k, attr[k]); e.append(...h.flat().filter((x) => x != null && x !== false)); return e; };
const boton = (texto, f, clase = "b2") => el("button", { type: "button", className: clase, textContent: texto, on: { click: f } });
/** Las fotos originales de Casa Lima están en la web; las demás, en el servidor de demos. */
const src = (f) => (f.startsWith("lima/") ? `${BASE}probador/img/${f.slice(5)}` : `/f/${f}`);
const ICONOS = { "ir-hoy": "M4 11l8-7 8 7v9h-5v-6H9v6H4z", "ir-prospectos": "M4 5h16v11h-9l-4 4v-4H4z", "ir-clientes": "M12 4a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM4 20.5c.6-7.3 15.4-7.3 16 0z", "ir-demos": "M7 3h10v18H7zM10.5 18h3", "ir-publicar": "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M12 12.5v5M9.5 15h5", video: "M4 7h11v10H4zM15 11l5-3v8l-5-3", mas: "M12 5v14M5 12h14", copiar: "M9 9h10v11H9zM5 15V4h10", ver: "M14 5h5v5M19 5l-9 9M17 14v5H5V7h5", compartir: "M12 15V4M8 8l4-4 4 4M5 13v7h14v-7", editar: "M5 19l1-4L16 5l3 3L9 18zM14 7l3 3", renovar: "M19 12a7 7 0 1 1-2-5M19 4v4h-4", borrar: "M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13", panel: "M4 5h16v14H4zM4 10h16M10 10v9", atras: "M15 5l-7 7 7 7", sigue: "M9 5l7 7-7 7", foto: "M4 6h16v13H4zM4 16l5-5 4 4 3-3 4 4M15 10h.01", recortar: "M7 3v14h14M3 7h14v14", primero: "M12 20V9M7 13l5-5 5 5M5 4h14", listo: "M5 12l5 5L19 7", cerrar: "M6 6l12 12M18 6L6 18", bajar: "M12 4v11M8 11l4 4 4-4M5 20h14" };
function icono(n) { const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"), p = document.createElementNS("http://www.w3.org/2000/svg", "path"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); s.setAttribute("class", "ic"); p.setAttribute("d", ICONOS[n]); s.append(p); return s; }
const tecla = (ic, texto, f, clase = "") => el("button", { type: "button", className: clase, on: { click: f } }, icono(ic), el("span", { textContent: texto }));
let t;
const aviso = $("#aviso"); aviso.popover = "manual";
function avisar(m, mal = false) {
  aviso.textContent = m; aviso.className = mal ? "mal" : "";
  if (aviso.matches(":popover-open")) aviso.hidePopover();
  aviso.showPopover(); clearTimeout(t); t = setTimeout(() => aviso.hidePopover(), mal ? 6000 : 2400);
}
const quieto = matchMedia("(prefers-reduced-motion: reduce)");
/** Las pantallas del CRM llevan los colores de DeployUY. Armar una demo, no: ahí mandan los de la tienda. */
const vestirCrm = (si) => { document.documentElement.classList.toggle("crm", si); $("meta[name=theme-color]").content = app.querySelector(".orbe") ? "#ff7a2e" : "#ffffff"; };
/** Cambia de pantalla deslizando: hacia adelante o hacia atrás. */
function mostrar(sentido, ...nodos) {
  if (aviso.matches(".mal:popover-open")) aviso.hidePopover();
  const cambio = () => { app.replaceChildren(...nodos.flat().filter(Boolean)); vestirCrm(!!app.querySelector(":scope>.secciones,:scope>.analisis")); scrollTo(0, 0); };
  if (!sentido || !document.startViewTransition || quieto.matches) return cambio();
  document.documentElement.dataset.va = sentido;
  document.startViewTransition(cambio).ready.catch(() => {});
}
/** Hoja que sube desde abajo. El botón atrás del celular la cierra. */
function hoja(clase, ...nodos) {
  const d = el("dialog", { className: `hoja ${clase}` }, el("i", { className: "tirador" }), ...nodos);
  d.addEventListener("close", () => d.remove());
  d.addEventListener("click", (e) => { if (e.target === d) d.close(); });
  let y0 = null;
  d.addEventListener("touchstart", (e) => { y0 = d.scrollTop <= 0 && !e.target.closest("input,textarea") ? e.touches[0].clientY : null; }, { passive: true });
  d.addEventListener("touchmove", (e) => { if (y0 === null) return; const dy = e.touches[0].clientY - y0; d.style.translate = dy > 0 ? `0 ${dy}px` : ""; }, { passive: true });
  d.addEventListener("touchend", (e) => { if (y0 === null) return; const dy = e.changedTouches[0].clientY - y0; d.style.translate = ""; if (dy > 110) d.close(); });
  document.body.append(d); d.showModal();
  return d;
}

async function pedir(ruta, op = {}) {
  let r;
  try { r = await fetch(`/panel/api/${ruta}`, { ...op, redirect: "error", headers: { "X-Panel": "1", ...op.headers } }); }
  catch { throw new Error(navigator.onLine ? "Se cortó la conexión o venció tu sesión. Recargá la página: lo que cargaste queda guardado." : "No tenés internet. Lo que cargaste queda guardado."); }
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error ?? "Algo falló. Probá otra vez.");
  return r;
}
const api = async (ruta, op) => (await pedir(ruta, op)).json().catch(() => ({}));
function confirmar(titulo, texto, accion) {
  const q = $("#confirmar"); $("#q-t").textContent = titulo; $("#q-p").textContent = texto; $("#q-si").textContent = accion; $("#q-si").className = accion === "Borrar" ? "b1 peligro" : "b1"; q.showModal();
  return new Promise((ok) => { const fin = (v) => () => { q.close(); ok(v); }; $("#q-si").onclick = fin(true); $("#q-no").onclick = fin(false); q.oncancel = () => ok(false); });
}

/* ---- Fotos ---- */
const lienzo = (w, h) => Object.assign(document.createElement("canvas"), { width: Math.round(w), height: Math.round(h) });
async function aBlob(c) {
  const b = await new Promise((ok) => c.toBlob(ok, "image/webp", 0.84));
  // Los navegadores que no saben hacer webp devuelven png: ahí va jpg.
  return b?.type === "image/webp" ? b : new Promise((ok) => c.toBlob(ok, "image/jpeg", 0.86));
}
async function achicar(origen, caja, maxW = 1080, maxH = 2400) {
  const c = caja ?? { x: 0, y: 0, w: 1, h: 1 };
  const w = origen.width * c.w, h = origen.height * c.h;
  const k = Math.min(1, maxW / w, maxH / h);
  const l = lienzo(w * k, h * k), x = l.getContext("2d", { willReadFrequently: true });
  x.drawImage(origen, origen.width * c.x, origen.height * c.y, w, h, 0, 0, l.width, l.height);
  const figura = recorteTransparente(x, l.width, l.height);
  if (figura) {
    const m = lienzo(figura.w, figura.h); m.getContext("2d").drawImage(l, -figura.x, -figura.y);
    const b = await aBlob(m);
    if (b.type === "image/webp") return Object.assign(b, { sinFondo: true });
  }
  // Sin transparencia real (o si el navegador no la puede guardar): fondo blanco.
  x.globalCompositeOperation = "destination-over"; x.fillStyle = "#fff"; x.fillRect(0, 0, l.width, l.height);
  return aBlob(l);
}
/** Captura de pantalla de WhatsApp o Instagram: devuelve solo la foto, sin las barras negras. Si hay dos fotos, la más alta. */
function sinBarras(img) {
  if (img.height < img.width * 1.1) return null;
  const w = 80, h = Math.round((img.height / img.width) * w), x = lienzo(w, h).getContext("2d", { willReadFrequently: true });
  x.drawImage(img, 0, 0, w, h);
  const d = x.getImageData(0, 0, w, h).data;
  let mejor = [0, 0], desde = -1;
  for (let f = 0; f <= h; f++) {
    let claros = 0;
    if (f < h) for (let i = f * w * 4; i < (f + 1) * w * 4; i += 4) if (d[i + 3] > 200 && Math.max(d[i], d[i + 1], d[i + 2]) > 42) claros++;
    if (claros > w * 0.3) { if (desde < 0) desde = f; } else if (desde >= 0) { if (f - desde > mejor[1] - mejor[0]) mejor = [desde, f]; desde = -1; }
  }
  const [a, b] = mejor, alto = b - a;
  return alto > h * 0.2 && alto < h * 0.94 ? { x: 0, y: (a + 1) / h, w: 1, h: (alto - 2) / h } : null;
}
/** Le saca las franjas negras a una captura ya subida. Si no puede, queda como estaba. */
async function sacarBarras(p) {
  try { const de = p.foto, img = await abrirSubida(de), b = sinBarras(img); if (!b) return false; const f = await subir(await achicar(img, b)); if (p.foto !== de) return false; p.foto = f; return true; } catch { return false; }
}
/** Dónde están los productos de una foto ya subida. */
async function ubicar(img) { return (await api("ubicar", { method: "POST", body: await miniatura(img, 768) })).cajas; }
/** Un solo recuadro que contiene todo, con un poco de aire. */
function juntar(cajas, aire = 0.05) {
  const [x0, y0] = ["x", "y"].map((k) => Math.max(0, Math.min(...cajas.map((c) => c[k])) - aire));
  return { x: x0, y: y0, w: Math.min(1, Math.max(...cajas.map((c) => c.x + c.w)) + aire) - x0, h: Math.min(1, Math.max(...cajas.map((c) => c.y + c.h)) + aire) - y0 };
}
/** Si la foto viene sin fondo (al menos 8 % transparente), devuelve el rectángulo que ocupa el producto. */
function recorteTransparente(x, w, h) {
  const d = x.getImageData(0, 0, w, h).data;
  const cols = new Uint32Array(w), filas = new Uint32Array(h);
  let vacios = 0;
  for (let i = 3, n = 0; i < d.length; i += 4, n++) {
    if (d[i] < 16) vacios++;
    if (d[i] > 90) { cols[n % w]++; filas[(n / w) | 0]++; }
  }
  // Se ignoran motas sueltas: una fila o columna cuenta si tiene al menos 1 % de producto.
  const [x0, x1] = [cols.findIndex((c) => c > h * 0.01), cols.findLastIndex((c) => c > h * 0.01)];
  const [y0, y1] = [filas.findIndex((c) => c > w * 0.01), filas.findLastIndex((c) => c > w * 0.01)];
  return vacios > w * h * 0.08 && x0 >= 0 && x1 > x0 && y0 >= 0 && y1 > y0 ? { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 } : null;
}
/** Guarda una prenda sin fondo lista para el modelo Probador: con su sombra y con un tono de fondo que la acompaña. */
async function vestir(img) {
  const LADO = 1000, k = Math.min(1, LADO / Math.max(img.width, img.height));
  const l = lienzo(img.width * k, img.height * k), x = l.getContext("2d", { willReadFrequently: true });
  x.drawImage(img, 0, 0, l.width, l.height);
  const caja = recorteTransparente(x, l.width, l.height);
  if (!caja) throw new Error("No encontré una prenda para separar en esa foto. Queda con fondo.");
  const pad = Math.round(Math.max(caja.w, caja.h) * 0.06), c = lienzo(caja.w + pad * 2, caja.h + pad * 2), y = c.getContext("2d");
  for (const [dy, borron, fuerza] of [[0.028, 0.045, 0.34], [0.004, 0.01, 0.3]]) {
    Object.assign(y, { shadowColor: `rgba(27,36,48,${fuerza})`, shadowBlur: LADO * borron, shadowOffsetX: LADO * dy * 0.5, shadowOffsetY: LADO * dy });
    y.drawImage(l, caja.x, caja.y, caja.w, caja.h, pad, pad, caja.w, caja.h);
  }
  const b = await aBlob(c);
  if (b.type !== "image/webp") throw new Error("Este navegador no guarda fotos sin fondo. Abrí el panel en Chrome.");
  return { foto: await subir(b), tono: tonoDe(x.getImageData(caja.x, caja.y, caja.w, caja.h).data) };
}
/** Tono claro del color de la prenda. Si es negra, blanca o gris, uno de los tonos de tienda. */
function tonoDe(d) {
  let r = 0, g = 0, b = 0, n = 0;
  for (let i = 0; i < d.length; i += 64) if (d[i + 3] > 200) { const p = Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]) + 4; r += d[i] * p; g += d[i + 1] * p; b += d[i + 2] * p; n += p; }
  [r, g, b] = [r / n, g / n, b / n];
  const max = Math.max(r, g, b), dif = max - Math.min(r, g, b);
  if (!n || dif < 26) return ["#d6dedc", "#dcd6e6", "#dfcda6", "#c8d1dc", "#ecd0bf"][Math.round(r + g + b) % 5 || 0];
  const h = (max === r ? ((g - b) / dif + 6) % 6 : max === g ? (b - r) / dif + 2 : (r - g) / dif + 4) * 60, L = 0.84, S = Math.min(0.55, 0.25 + (dif / max) * 0.4), a = S * Math.min(L, 1 - L);
  return "#" + [0, 8, 4].map((j) => { const q = (j + h / 30) % 12; return Math.round(255 * (L - a * Math.max(-1, Math.min(q - 3, 9 - q, 1)))).toString(16).padStart(2, "0"); }).join("");
}
/** ¿La silueta quedó cortada en línea recta (una pierna, la ropa)? Mira cuánto producto toca el borde del recorte.
 *  Con `vieja`, la foto ya guardada con aire alrededor: el borde es el del propio producto y el de abajo no cuenta, porque ahí está la suela. */
function quedoCortado(img, { vieja = false, abajo = false } = {}) {
  const k = 240 / Math.max(img.width, img.height), l = lienzo(img.width * k, img.height * k), x = l.getContext("2d", { willReadFrequently: true }), w = l.width, h = l.height;
  x.drawImage(img, 0, 0, w, h);
  const d = x.getImageData(0, 0, w, h).data, hay = (i, j) => d[(j * w + i) * 4 + 3] > 200;
  let [x0, y0, x1, y1] = [w, h, -1, -1];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (hay(i, j)) { x0 = Math.min(x0, i); x1 = Math.max(x1, i); y0 = Math.min(y0, j); y1 = Math.max(y1, j); }
  if (x1 < 0) return false;
  const ancho = x1 - x0 + 1, alto = y1 - y0 + 1, parte = (n, total, f) => { let c = 0; for (let i = 0; i < n; i++) if (f(i)) c++; return c / total; };
  const toca = (lejos) => vieja || lejos <= 2, tope = vieja ? 0.22 : 0.12;
  return (toca(y0) && parte(ancho, ancho, (i) => hay(x0 + i, y0 + 1)) > tope) || (toca(x0) && parte(alto, alto, (j) => hay(x0 + 1, y0 + j)) > tope * 1.6) || (toca(w - 1 - x1) && parte(alto, alto, (j) => hay(x1 - 1, y0 + j)) > tope * 1.6) || (abajo && toca(h - 1 - y1) && parte(ancho, ancho, (i) => hay(x0 + i, y1 - 1)) > tope);
}
/** Los que rotan en grande: los elegidos, o los cuatro primeros. Igual que losQueRotan() del servidor. */
const rotan = () => { const e = F.productos.filter((p) => p.rota); return (e.length ? e : F.productos).slice(0, 4); };
/** Foto entera si el producto está puesto o tiene fondo; flotando si está solo y sin fondo. Lo que se elige a mano manda. */
const vistaDe = (p) => (p.sinFondo && !p.original ? "flota" : p.vista || (p.sinFondo && !p.cortado ? "flota" : "entera"));
/** Encuadra la foto original, vertical, con el producto en el medio, y guarda el color de su borde de abajo. */
async function armarEscena(p) {
  const de = p.original || p.foto; if (p.escena && p.escenaDe === de) return;
  let img = await abrirSubida(de); const b = sinBarras(img);
  if (b) { const c = lienzo(img.width, img.height * b.h); c.getContext("2d").drawImage(img, 0, -img.height * b.y); img = c; }
  const { width: W, height: H } = img, cajas = await ubicar(img).catch(() => []), c = cajas.length ? juntar(cajas, 0) : { x: 0.5, y: 0.4, w: 0, h: 0 };
  // El producto entra entero y queda arriba del nombre. Si la foto no alcanza para eso, se completa arriba con su propio borde y abajo con el color del piso.
  const lleno = Math.min(W, H * 0.8), w = cajas.length ? Math.min(W, Math.max((c.w * W) / 0.9, ((c.h * H) / 0.6) * 0.8, lleno * 0.5)) : lleno, h = w / 0.8;
  const x = Math.min(W - w, Math.max(0, (c.x + c.w / 2) * W - w / 2)), y = cajas.length ? Math.max(h > H ? h * -0.16 : 0, (c.y + c.h) * H - h * 0.76) : Math.min(H - h, H * 0.2);
  const l = lienzo(Math.min(1080, w), Math.min(1080, w) / 0.8), k = l.width / w, g = l.getContext("2d", { willReadFrequently: true });
  const arriba = Math.max(0, -y) * k, abajo = Math.min(l.height, (H - y) * k), desde = Math.max(0, y);
  g.fillStyle = "#fff"; g.fillRect(0, 0, l.width, l.height); g.drawImage(img, x, desde, w, (abajo - arriba) / k, 0, arriba, l.width, abajo - arriba);
  // El color que más se repite al pie de la foto: el piso, no el promedio con el zapato o la ropa.
  const alto = Math.round((abajo - arriba) * 0.08), tira = g.getImageData(0, Math.floor(abajo - alto), l.width, alto).data, grupos = new Map();
  for (let i = 0; i < tira.length; i += 16) { const q = (tira[i] >> 5) * 64 + (tira[i + 1] >> 5) * 8 + (tira[i + 2] >> 5), s = grupos.get(q) ?? [0, 0, 0, 0]; for (const j of [0, 1, 2]) s[j] += tira[i + j]; s[3]++; grupos.set(q, s); }
  const piso = [...grupos.values()].sort((m, n) => n[3] - m[3])[0], fondo = "#" + piso.slice(0, 3).map((v) => Math.round(v / piso[3]).toString(16).padStart(2, "0")).join("");
  if (arriba > 0) { g.filter = "blur(24px)"; g.drawImage(img, x, 0, w, H * 0.03, -40, -40, l.width + 80, arriba + 44); g.filter = "none"; g.drawImage(img, x, 0, w, (abajo - arriba) / k, 0, arriba, l.width, abajo - arriba); }
  if (abajo < l.height) { const s = g.createLinearGradient(0, abajo - l.height * 0.09, 0, abajo); s.addColorStop(0, fondo + "00"); s.addColorStop(1, fondo); g.fillStyle = s; g.fillRect(0, abajo - l.height * 0.09, l.width, l.height); }
  Object.assign(p, { escena: await subir(await aBlob(l)), escenaDe: de, fondo });
}
/** Separa la prenda del fondo. La foto original queda guardada para poder volver atrás. */
async function quitarFondo(p) {
  const de = p.original || p.foto, foto = await fetch(src(de));
  if (!foto.ok) throw new Error("Esa foto ya no está. Subila de nuevo.");
  let b = await foto.blob(), cortado;
  if (!p.sinFondo || p.original) {
    const img = await createImageBitmap(b), cajas = await ubicar(img).catch(() => []);
    // Calzado y accesorios puestos: primero se acerca al producto, para que no quede la persona entera.
    const cerca = cajas.length && cajas.every((c) => ["calzado", "cartera", "joya", "lentes"].includes(c.tipo)) ? juntar(cajas, 0.02) : null;
    b = await (await pedir("recorte", { method: "POST", body: await achicar(img, cerca, 1024, 1024) })).blob();
    cortado = quedoCortado(await createImageBitmap(b), { abajo: !cerca });
  }
  Object.assign(p, await vestir(await createImageBitmap(b)), { original: de, sinFondo: true, cortado });
}
function miniatura(img, lado) {
  const k = Math.min(1, lado / Math.max(img.width, img.height)), l = lienzo(img.width * k, img.height * k), x = l.getContext("2d");
  x.fillStyle = "#fff"; x.fillRect(0, 0, l.width, l.height); x.drawImage(img, 0, 0, l.width, l.height);
  return new Promise((ok) => l.toBlob(ok, "image/jpeg", 0.8));
}
/** Nombre a partir de la foto, sin pisar lo que se haya escrito mientras tanto. Va de a uno. */
const nombrando = new Map();
let turno = Promise.resolve();
function nombrar(p) {
  if (nombrando.has(p)) return nombrando.get(p);
  const tarea = turno.then(async () => {
    if (p.nombre.trim()) return;
    const r = await api("nombre", { method: "POST", body: await miniatura(await abrirSubida(p.foto), 512) });
    if (!p.nombre.trim()) { p.nombre = r.nombre; p.zona ||= r.zona; }
  }).finally(() => nombrando.delete(p));
  turno = tarea.catch(() => {}); nombrando.set(p, tarea); return tarea;
}
const subir = async (blob) => (await api(`foto?id=${F.id}`, { method: "POST", body: blob })).foto;
async function abrirArchivo(a) { try { return await createImageBitmap(a, { imageOrientation: "from-image" }); } catch { throw new Error(`No pude abrir "${a.name}". Probá con una captura de pantalla de esa foto.`); } }
async function abrirSubida(f) { const r = await fetch(src(f)); if (!r.ok) throw new Error("Esa foto ya no está. Subila de nuevo."); return createImageBitmap(await r.blob()); }

/** Un video de la galería pesa decenas de MB: se vuelve a grabar acá a 720p, sin sonido y hasta 8 segundos. Devuelve el video y su primer cuadro. */
const SEGUNDOS = 8;
async function achicarVideo(archivo, avance) {
  const tipo = ["video/mp4;codecs=avc1.42E01F", "video/mp4;codecs=avc1", "video/webm;codecs=vp9", "video/webm;codecs=vp8"].find((t) => window.MediaRecorder?.isTypeSupported(t));
  if (!tipo || !HTMLCanvasElement.prototype.captureStream) throw new Error("Este navegador no puede preparar videos. Probá con Chrome actualizado.");
  const v = el("video", { muted: true, playsInline: true, preload: "auto", className: "grabando", src: URL.createObjectURL(archivo), attr: { "aria-hidden": "true" } });
  let corta;
  const espera = (evento, ms, mensaje) => new Promise((ok, mal) => { const r = setTimeout(() => mal(new Error(mensaje)), ms); v.addEventListener(evento, () => { clearTimeout(r); ok(); }, { once: true }); v.addEventListener("error", () => { clearTimeout(r); mal(new Error("No pude abrir ese video. Probá con otro.")); }, { once: true }); });
  document.body.append(v);
  try {
    await espera("loadeddata", 20000, "Ese video tarda demasiado en abrir. Probá con otro.");
    if (!v.videoWidth) throw new Error("Ese archivo no tiene imagen. Probá con otro video.");
    const k = Math.min(1, 720 / Math.min(v.videoWidth, v.videoHeight), 1280 / Math.max(v.videoWidth, v.videoHeight)), par = (n) => Math.max(2, Math.round((n * k) / 2) * 2);
    const l = lienzo(par(v.videoWidth), par(v.videoHeight)), x = l.getContext("2d"), dibujar = () => x.drawImage(v, 0, 0, l.width, l.height);
    dibujar(); const cuadro = await aBlob(l);
    const partes = [], g = new MediaRecorder(l.captureStream(30), { mimeType: tipo, videoBitsPerSecond: 1500000 });
    g.ondataavailable = (e) => { if (e.data.size) partes.push(e.data); };
    const fin = new Promise((ok, mal) => { g.onstop = ok; g.onerror = () => mal(new Error("No pude preparar ese video. Probá con otro.")); });
    await new Promise((ok, mal) => {
      const largo = Math.min(SEGUNDOS, v.duration || SEGUNDOS);
      // Con la pantalla apagada o en otra app el teléfono frena el video y saldría cortado.
      corta = () => document.hidden && mal(new Error("Se cortó porque saliste de la pantalla. Subilo de nuevo y esperá unos segundos."));
      document.addEventListener("visibilitychange", corta);
      const tope = setTimeout(() => mal(new Error("Ese video tarda demasiado. Probá con uno más corto.")), 45000);
      const paso = () => { if (g.state === "inactive") return; dibujar(); avance(Math.min(99, Math.round((v.currentTime / largo) * 100))); if (v.ended || v.currentTime >= largo) { clearTimeout(tope); return ok(); } requestAnimationFrame(paso); };
      g.start(); v.play().then(paso, () => mal(new Error("No pude reproducir ese video. Probá con otro.")));
    });
    g.stop(); await fin;
    return { video: new Blob(partes, { type: tipo.split(";")[0] }), cuadro };
  } finally { document.removeEventListener("visibilitychange", corta); v.pause(); URL.revokeObjectURL(v.src); v.remove(); }
}
const dirVideo = (n) => (n.includes("/") ? src(n) : `${BASE}videos/${n}.mp4`);

/** Imagen que aparece cuando se manda el link por WhatsApp o Instagram. */
async function imagenLink() {
  const p = PALETAS[F.paleta];
  await Promise.all([document.fonts.load("700 90px T"), document.fonts.load("600 34px C")]).catch(() => {});
  const l = lienzo(1200, 630), x = l.getContext("2d");
  const foto = await abrirSubida(F.portada || F.productos[0].foto);
  x.fillStyle = p.p; x.fillRect(0, 0, 1200, 630);
  const W = 520, k = Math.max(W / foto.width, 630 / foto.height), w = foto.width * k, h = foto.height * k;
  x.save(); x.beginPath(); x.rect(680, 0, W, 630); x.clip();
  x.drawImage(foto, 680 - (w - W) * (F.foco[0] / 100), -(h - 630) * (F.foco[1] / 100), w, h); x.restore();
  x.fillStyle = p.sp;
  const palabras = F.nombre.trim().split(/\s+/).slice(0, 4);
  let cuerpo = 120;
  const renglones = () => { x.font = `700 ${cuerpo}px T, sans-serif`; const r = []; for (const w2 of palabras) { const u = r.at(-1); if (u && x.measureText(`${u} ${w2}`).width <= 570) r[r.length - 1] = `${u} ${w2}`; else r.push(w2); } return r; };
  let r = renglones();
  while (cuerpo > 40 && (r.length * cuerpo > 400 || r.some((z) => x.measureText(z).width > 570))) { cuerpo -= 6; r = renglones(); }
  r.forEach((z, i) => x.fillText(z, 60, 70 + cuerpo * 0.8 + i * cuerpo));
  x.font = "600 34px C, sans-serif"; x.fillText("Tu tienda online", 60, 565);
  return subir(await new Promise((ok) => l.toBlob(ok, "image/jpeg", 0.85)));
}

/* ---- Recorte ---- */
/** `serie` es "2 de 6" al recortar una por una: ahí «Dejar así» pasa a la siguiente (null) y volver atrás termina (false). */
function recortar(foto, hayMas, { serie = "", buscar = false } = {}) {
  return new Promise((ok) => {
    const d = $("#recorte"), img = $("#r-img"), caja = $("#r-caja");
    let c = { x: 0, y: 0, w: 1, h: 1 };
    const pintar = () => Object.assign(caja.style, { left: `${c.x * 100}%`, top: `${c.y * 100}%`, width: `${c.w * 100}%`, height: `${c.h * 100}%` });
    img.src = src(foto); $("#r-todas").checked = false; $("#r-todas-l").hidden = !hayMas; pintar(); d.showModal();
    let tocado = false;
    const ayuda = "Arrastrá las esquinas hasta dejar solo lo que se vende.", decir = (t) => { $("#r-p").textContent = t; };
    $("#r-t").textContent = serie ? `Recortar ${serie}` : "Recortar"; $("#r-no").textContent = serie ? "Dejar así" : "Cancelar";
    decir(buscar ? "Buscando el producto…" : ayuda);
    if (buscar) abrirSubida(foto).then(ubicar).then((l) => { if (tocado) return; if (l.length) { c = juntar(l); pintar(); } decir(l.length ? "Te marqué el producto. Ajustá las esquinas si hace falta." : ayuda); }).catch(() => tocado || decir(ayuda));
    caja.onpointerdown = (e) => {
      if (!tocado) { tocado = true; decir(ayuda); }
      e.preventDefault(); caja.setPointerCapture(e.pointerId);
      const m = img.getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY, i = { ...c }, esq = e.target.dataset.e, min = 0.12;
      const lim = (v, a, b) => Math.min(b, Math.max(a, v));
      caja.onpointermove = (ev) => {
        const dx = (ev.clientX - x0) / m.width, dy = (ev.clientY - y0) / m.height;
        if (!esq) { c.x = lim(i.x + dx, 0, 1 - i.w); c.y = lim(i.y + dy, 0, 1 - i.h); return pintar(); }
        const der = i.x + i.w, aba = i.y + i.h;
        if (esq.includes("w")) { c.x = lim(i.x + dx, 0, der - min); c.w = der - c.x; } else c.w = lim(i.w + dx, min, 1 - i.x);
        if (esq.includes("n")) { c.y = lim(i.y + dy, 0, aba - min); c.h = aba - c.y; } else c.h = lim(i.h + dy, min, 1 - i.y);
        pintar();
      };
      caja.onpointerup = caja.onpointercancel = () => { caja.onpointermove = null; };
    };
    const fin = (v) => { tocado = true; d.close(); ok(v); };
    $("#r-no").onclick = () => fin(null); d.oncancel = () => { tocado = true; ok(false); };
    $("#r-si").onclick = () => fin({ caja: { ...c }, todas: $("#r-todas").checked });
  });
}

/* ---- Portadas sugeridas, por rubro. Las fotos están en portadas/ (ver LEEME.md) ---- */
// {t} es el nombre de la tienda. Los textos no prometen envíos, precios ni descuentos: eso lo define cada tienda.
const RUBROS = {
  mujer: ["Mujer", 12, [["Tu estilo empieza acá.", "Prendas para todos los días y para cuando querés que se note. Elegí tu talle y comprá desde el celular."], ["Descubrí tu nuevo estilo.", "Lo último que entró a {t}, con precios y talles a la vista. Mirá, combiná y elegí con calma."], ["Vestite como te sentís.", "En {t} hay una prenda para cada plan. Encontrá la tuya en tu talle."]]],
  hombre: ["Hombre", 12, [["Tu estilo, sin vueltas.", "Prendas que combinan entre sí y se usan todos los días. Elegí tu talle y comprá desde el celular."], ["Vestite a tu manera.", "Lo último que entró a {t}, con precios y talles a la vista. Encontrá lo tuyo en pocos toques."], ["Tu estilo empieza acá.", "Básicos, abrigos y algo distinto para salir. Armá tu look en {t}."]]],
  botas: ["Botas y zapatos", 10, [["Pisá esta temporada con estilo.", "Botas y zapatos de {t}, con los números disponibles a la vista. Elegí tu par desde el celular."], ["El cuero que va con todo.", "Mirá cada modelo de cerca, elegí tu número y reservalo en {t}."], ["Tu próximo par está acá.", "Lo nuevo que entró a {t}, con precio y número a la vista. Mirá con calma y elegí."]]],
  calzado: ["Calzado", 6, [["Tu próximo paso empieza acá.", "Los modelos nuevos de {t}, con los números disponibles a la vista. Elegí el tuyo y comprá desde el celular."], ["Pisá con tu estilo.", "Para caminar todo el día o para salir de noche. Encontrá tu par en tu número."], ["El par que te cambia el look.", "Mirá cada modelo de cerca, elegí tu número y reservalo en {t}."]]],
  deportivo: ["Deportivo", 6, [["Movete a tu ritmo.", "Ropa cómoda para entrenar y para seguir el día. Elegí tu talle y comprá desde el celular."], ["Tu próxima marca empieza acá.", "Lo nuevo de {t} para correr, entrenar o salir a caminar."], ["Entrená con ganas.", "Prendas que acompañan cada movimiento. Encontrá las tuyas en tu talle."]]],
  noche: ["Noche y fiesta", 6, [["Que la noche empiece con vos.", "Vestidos y conjuntos para esa salida que estás esperando. Elegí tu talle en {t}."], ["Tu look para esa noche.", "Mirá lo nuevo de {t}, elegí tu talle y llegá con todo resuelto."], ["Llegá y que se note.", "Prendas con brillo, caída y actitud. Encontrá la tuya para la próxima fiesta."]]],
  carteras: ["Carteras y cuero", 6, [["Tu día entra acá.", "Carteras y accesorios para llevar lo tuyo con estilo. Elegí el color y comprá desde el celular."], ["La que va con todo.", "Lo nuevo de {t}, con cada detalle a la vista. Mirala de cerca y elegí la tuya."], ["Llevá tu estilo con vos.", "Para el trabajo, el fin de semana o una salida. Encontrá tu cartera en {t}."]]],
  joyas: ["Joyería", 6, [["Brillá a tu manera.", "Aros, collares y anillos para todos los días o para regalar. Elegí el tuyo en {t}."], ["El detalle que habla de vos.", "Piezas para usar siempre y para recordar un momento. Miralas de cerca y elegí."], ["Un regalo que se queda.", "Encontrá en {t} esa pieza que se usa todos los días y no se olvida."]]],
  relojes: ["Relojes", 6, [["Tu tiempo, tu estilo.", "Relojes para el trabajo, la salida y todos los días. Mirá cada modelo y elegí tu malla."], ["Hecho para tu ritmo.", "Lo nuevo de {t}, con precio y detalles a la vista. Encontrá el que va con vos."], ["El detalle que se nota.", "Un buen reloj completa el look. Elegí el tuyo en {t} desde el celular."]]],
  lentes: ["Lentes", 6, [["Mirá distinto.", "Lentes de sol para tu cara y tu estilo. Elegí el marco y comprá desde el celular."], ["Tu look empieza en la mirada.", "Los modelos nuevos de {t}, con cada color a la vista."], ["Salí al sol con estilo.", "Encontrá en {t} los lentes que van con vos y con todo lo que usás."]]],
  perfumes: ["Perfumería", 6, [["Que te recuerden.", "Perfumes para todos los días y para momentos especiales. Elegí el tuyo en {t}."], ["Encontrá tu aroma.", "Frescos, dulces o intensos: mirá las opciones de {t} y elegí desde el celular."], ["Tu perfume dice quién sos.", "Para vos o para regalar. Elegí el aroma y el tamaño en {t}."]]],
  infantil: ["Niños", 3, [["Listos para jugar.", "Ropa cómoda para correr, ensuciarse y volver a empezar. Elegí el talle desde el celular."], ["Crecen rápido. Que sea con estilo.", "Lo nuevo de {t}, ordenado por talle para encontrarlo en un minuto."], ["Su ropa favorita está acá.", "Prendas para la escuela, el cumpleaños y el fin de semana. Elegilas en {t}."]]],
};
/** Videos de portada (videos/LEEME.md), solo para el modelo Clásica. El primer cuadro queda como foto de portada, para el link y la vista previa. */
const VIDEOS = { mujer: ["calle", "estudio", "blazer", "blanco", "mujer", "pasarela"], noche: ["fiesta", "blanco", "pasarela"], deportivo: ["correr", "cancha", "deporte"], calzado: ["correr", "borcegos", "blazer", "tacos"], botas: ["borcegos", "tacos"], hombre: ["urbano", "hombre", "cancha"], carteras: ["calle"] };
const conNombre = (x) => x.replaceAll("{t}", F.nombre.trim() || "la tienda");
const igualTexto = ([a, b]) => F.titulo === a && F.frase === conNombre(b);
function ponerTexto([a, b]) { F.titulo = a; F.frase = conNombre(b); F.propio = false; guardar(); }
/** Cada tienda arranca en una foto distinta de su rubro, para que las demos no salgan todas iguales. */
const sugeridas = (k) => { const n = RUBROS[k][1], d = parseInt(F.id.slice(0, 4), 16); return Array.from({ length: n }, (_, i) => `${k}-${((i + d) % n) + 1}`); };
async function imagenDe(nombre) {
  const i = new Image(); i.crossOrigin = "anonymous"; i.src = `${BASE}${nombre}.webp`;
  try { await i.decode(); return await createImageBitmap(i); } catch { throw new Error("No se pudo abrir esa foto. Revisá tu conexión y probá de nuevo."); }
}

/* ---- Borrador ---- */
let F = null;
const nuevoId = () => [...crypto.getRandomValues(new Uint8Array(8))].map((b) => b.toString(16).padStart(2, "0")).join("");
const vacia = () => ({ id: nuevoId(), slug: "", nombre: "", frase: "", datos: "Envíos a todo el país, Pagá como quieras", paleta: "bordo", logo: "", portada: "", foco: [50, 30], productos: [], desde: Date.now(), modelo: "clasica", rubro: "mujer", titulo: "", propio: false, sugerida: "" });
const esProbador = () => F?.modelo === "probador";
/** Tipo de producto según el nombre, hasta que se elige a mano. */
const ADIVINA = [["entera", /vestido|conjunto|enterito|enterizo|mono\b|malla|bikini|pijama|outfit|look/i], ["calzado", /champi|zapat|bota\b|botas|sandalia|ojota|zueco|mocas/i], ["abajo", /jean|pantal|short|bermuda|pollera|falda|calza|palazo|jogg|babucha/i], ["extra", /cartera|bols[oa]|mochila|gorr|cintur|lente|reloj|collar|pañuelo|billetera|riñonera/i]];
const zonaDe = (p) => p.zona || ADIVINA.find(([, r]) => r.test(p.nombre))?.[0] || "arriba";
/** Precio de ejemplo según el tipo de producto. Se usa solo si no hay uno real, y la tienda lo aclara. */
const PRECIOS = [[/conjunto|look|outfit|enter|mono\b/i, 2290], [/vestido/i, 1990], [/campera|saco|tapado|chaqueta/i, 2990], [/buzo|canguro|sweater|suéter/i, 1690], [/camisa/i, 1590], [/blusa/i, 1290], [/musculosa/i, 690], [/\btop\b|body/i, 790], [/remera|polo/i, 890], [/jean/i, 1990], [/pantal|palazo|calza|jogg|babucha/i, 1890], [/short|bermuda/i, 1090], [/pollera|falda/i, 1190], [/champi|zapat|bota/i, 2990], [/sandalia|ojota|zueco/i, 1690], [/cartera|bols[oa]|mochila|riñonera/i, 1790], [/reloj/i, 1990], [/perfume|fragancia/i, 2490], [/lente|gafa/i, 990], [/collar|aro|anillo|pulsera|cadena/i, 690]];
const precioEjemplo = (p, i) => (PRECIOS.find(([r]) => r.test(p.nombre))?.[1] ?? { arriba: 990, abajo: 1690, entera: 2190, calzado: 2990, extra: 890 }[zonaDe(p)]) + [0, 300, -100, 500][i % 4];
const guardar = () => { if (F) localStorage.setItem("borrador", JSON.stringify(F)); };
function borrador() { try { const b = JSON.parse(localStorage.getItem("borrador")); return b && Date.now() - b.desde < 6 * 86400000 ? b : null; } catch { return null; } }
const tirar = () => { localStorage.removeItem("borrador"); F = null; };

/* ---- Pantallas ---- */
// Cada pantalla es una entrada del historial: { paso: 0 } es la lista y 1 a 3 los pasos de la demo.
const paso = () => history.state?.paso ?? 0;
// Agrega todos los pasos intermedios: así el paso siempre coincide con lo que hay que retroceder.
function ir(n) { for (let i = paso() + 1; i <= n; i++) history.pushState({ paso: i }, ""); pintar("va"); }
const volver = () => history.back();
let alVolver = null;
addEventListener("popstate", () => { const f = alVolver; alVolver = null; if (f) return f(); pintar("vuelve"); });
/** Sale de la creación de una vez, sin dejar los pasos en el botón atrás. */
function salir(f) { const n = paso(); if (!n) return f(); alVolver = f; history.go(-n); }
function pintar(sentido) {
  if (paso() && !F) F = borrador();
  if (!paso() || !F) { if (paso()) history.replaceState({ paso: 0, vista: "demos" }, ""); return (PANTALLAS()[history.state?.vista] ?? hoy)(sentido); }
  (F.lima ? productos : [tienda, portada, productos][paso() - 1])(sentido);
}

let instalador = null;
const instalar = tecla("bajar", "Instalar en el celular", async () => { instalador?.prompt(); await instalador?.userChoice; instalador = null; instalar.hidden = true; }, "instalar");
instalar.hidden = true;
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); instalador = e; instalar.hidden = false; });
addEventListener("appinstalled", () => { instalar.hidden = true; avisar("Instalada: buscá el ícono Demos"); });

/* ---- Lista ---- */
const DIA = 86400000;
const dia = (ms) => new Date(ms).toLocaleDateString("es-UY", { day: "numeric", month: "short" }).replace(".", "");
const linkDe = (d) => `${SITIO}/${d.slug}`;
const portadaDe = (d) => (d.mini ? `https://deployuy.com/demo-app/mini-${d.mini}.webp` : src(d.portada));
/** Las genéricas se mandan seguido y no vencen: su fecha está a años de hoy. */
const sinFecha = (d) => d.vence > Date.now() + 366 * DIA;
const faltan = (d) => Math.ceil((d.vence - Date.now()) / DIA);
/** "hoy 21:36", "ayer 9:05" o "28 dic 21:36". */
const cuando = (ms) => { const f = new Date(ms), h = f.toLocaleTimeString("es-UY", { hour: "numeric", minute: "2-digit", hour12: false }), d = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(ms).setHours(0, 0, 0, 0)) / DIA); return `${d === 0 ? "hoy" : d === 1 ? "ayer" : dia(ms)} ${h}`; };
/** Una fila por dispositivo que abrió la demo. Los tuyos van juntos en "Vos". */
function entradas(d, luego) {
  const caja = el("section", { className: "entradas" });
  const marcar = async (quien, mio) => { try { await api("equipo", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ quien, mio }) }); memoria = await api("demos"); d.visitas = memoria.find((x) => x.slug === d.slug)?.visitas; pintar(); luego(); avisar(mio ? "Listo: ese celular sos vos" : "Listo: ya no figura como tuyo"); } catch (e) { avisar(e.message, true); } };
  const pintar = () => {
    const v = d.visitas, filas = v?.filas ?? [];
    caja.replaceChildren(...(filas.length || v?.viejas ? [el("h3", { textContent: "Quién entró" }), ...filas.map((f) => el("div", { className: "entrada" },
      el("span", {}, el("b", { textContent: f.quien }), el("small", { textContent: [`Última: ${cuando(f.ultima)}`, f.n > 1 && `${f.n} veces`, f.panel && "miró el panel"].filter(Boolean).join(" · ") })),
      !f.yo ? boton("Soy yo", () => marcar(f.quien, true)) : f.equipos.length > 0 && boton("Corregir", async () => { for (const q of f.equipos) await marcar(q, false); }))),
      v.viejas > 0 && el("p", { className: "ayuda", textContent: `${v.viejas === 1 ? "Hay 1 apertura anterior" : `Hay ${v.viejas} aperturas anteriores`} sin dispositivo anotado.` })].filter(Boolean) : []));
  };
  pintar();
  return caja;
}
const colores = (k) => { const p = PALETAS[k] ?? { p: "#0a0a0a", sp: "#ffffff", s: "#d9d6d1", f: "#fff", t: "#0a0a0a" }; return `--p:${p.p};--sp:${p.sp};--s:${p.s};--f:${p.f};--t:${p.t}`; };
async function copiar(texto) {
  try { await navigator.clipboard.writeText(texto); navigator.vibrate?.(12); avisar("Link copiado"); }
  catch { avisar("No pude copiarlo. Mantené apretado el link para copiarlo.", true); }
}
function estadoDe(d) {
  if (d.bot) return ["", `Ejemplo de ${d.bot}`];
  if (d.fija) return ["", d.modelo ? `Modelo ${d.modelo}` : "Diseño anterior"];
  const f = faltan(d), n = d.visitas?.n;
  if (f <= 0) return ["vencida", "Vencida"];
  if (f <= 3) return ["pronto", f === 1 ? "Vence mañana" : `Vence en ${f} días`];
  return n ? ["vista", n === 1 ? "Abierta 1 vez" : `Abierta ${n} veces`] : ["", "Sin abrir"];
}
/** Empieza una demo. Con el usuario de la tienda trae su nombre, su logo y sus fotos; sin él, se cargan a mano. */
async function empezar(p) {
  if (borrador() && !(await confirmar("¿Empezar de cero?", "Tenés una demo sin terminar. Si empezás otra, se pierde.", "Empezar"))) return;
  const d = { cuenta: p?.cuenta ?? "" }, cuerpo = el("div", { className: "ficha-cuerpo" }), h = hoja("nueva traer", cuerpo);
  const aMano = () => { F = { ...vacia(), nombre: p?.nombre ?? "", cuenta: p?.cuenta ?? "" }; guardar(); h.close(); ir(1); };
  const buscar = async (e) => {
    e?.preventDefault(); const b = $(".b1", cuerpo), campo_ = $("input", cuerpo); if (b.disabled) return;
    b.disabled = campo_.disabled = true; b.textContent = "Trayendo las fotos…";
    try { const r = await api("traer", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(d) }); if (h.open) elegirTraidas(h, cuerpo, r, p); }
    catch (x) { avisar(x.message, true); b.disabled = campo_.disabled = false; b.textContent = "Traer sus fotos"; }
  };
  cuerpo.append(el("h2", { textContent: "Nueva demo" }), el("form", { className: "ficha-cuerpo", on: { submit: buscar } }, el("label", { className: "campo" }, el("span", { textContent: "Usuario o link de Instagram" }), el("input", { value: d.cuenta, autocomplete: "off", autocapitalize: "none", required: true, placeholder: "@tienda", enterKeyHint: "go", on: { input: (e) => { d.cuenta = e.target.value; } } }), el("small", { textContent: "Trae el nombre, el logo y las fotos de sus últimas 12 publicaciones. Tarda hasta un minuto." })), el("button", { type: "submit", className: "b1 grande", textContent: "Traer sus fotos" })), boton("Cargar todo a mano", aMano));
}
/** Las fotos que llegaron: se tocan las que van a la demo, en el orden en que se quieren ver. */
function elegirTraidas(h, cuerpo, r, p) {
  // Arranca con la primera foto de cada publicación, hasta 8.
  const van = r.fotos.map((f, i) => i).filter((i) => r.fotos.findIndex((g) => g.grupo === r.fotos[i].grupo) === i).slice(0, 8), dir = (i) => `/panel/api/traida/${r.cuenta}/${i}`;
  const usar = boton("", () => { h.close(); armarCon(r, van.map((i) => ({ ...r.fotos[i], dir: dir(i) })), p); }, "b1 grande");
  const fotos = r.fotos.map((f, i) => el("button", { type: "button", on: { click: () => { const j = van.indexOf(i); if (j >= 0) van.splice(j, 1); else if (van.length < 24) van.push(i); else return avisar("Entran hasta 24.", true); pintar_(); } } }, el("img", { src: dir(i), alt: "", loading: "lazy", on: { error: (e) => { e.target.parentElement.hidden = true; const j = van.indexOf(i); if (j >= 0) { van.splice(j, 1); pintar_(); } } } }), el("b", {}), f.precio && el("small", { textContent: `$ ${f.precio.toLocaleString("es-UY")}` })));
  const pintar_ = () => {
    fotos.forEach((b, i) => { const j = van.indexOf(i); b.setAttribute("aria-pressed", String(j >= 0)); b.setAttribute("aria-label", `Foto ${i + 1}${j >= 0 ? `, elegida en el lugar ${j + 1}` : ""}`); $("b", b).textContent = j >= 0 ? j + 1 : ""; });
    usar.disabled = van.length < 3; usar.textContent = van.length < 3 ? "Elegí al menos 3" : `Usar ${van.length} fotos`;
  };
  pintar_(); h.scrollTop = 0;
  cuerpo.replaceChildren(el("h2", { textContent: "Elegí las fotos" }), el("p", { className: "ayuda", textContent: "Mejor una por producto, sin manos ni textos encima." }), el("div", { className: "traidas" }, ...fotos), el("div", { className: "al-pie" }, usar));
}
/** Arma el borrador y sube las fotos mientras se eligen los colores y la portada. */
function armarCon(r, elegidas, p) {
  const de = F = { ...vacia(), nombre: p?.nombre || r.nombre, cuenta: r.cuenta, rubro: { Joyería: "joyas", Relojería: "relojes", Relojes: "relojes", Carteras: "carteras", Calzado: "calzado" }[p?.rubro] ?? "mujer" };
  subiendo += elegidas.length + (r.logo ? 1 : 0); guardar(); ir(1);
  const bajar = async (dir) => { const x = await fetch(dir); if (!x.ok) throw new Error("no llegó"); return createImageBitmap(await x.blob()); };
  // Si se empezó otra demo mientras tanto, lo que falta no se sube.
  const una = async (f) => { try { if (F === de) await f(); return true; } catch { return false; } finally { subiendo--; if (F === de) { guardar(); alSubir(); } } };
  (async () => {
    if (r.logo) await una(async () => { const l = await subir(await achicar(await bajar(`/panel/api/traida/${r.cuenta}/logo`), null, 400, 400)); if (F === de && !F.logo) { F.logo = l; dispatchEvent(new Event("logo")); } });
    let mal = 0;
    for (const f of elegidas) {
      const bien = await una(async () => {
        const foto = await subir(await achicar(await bajar(f.dir), null));
        if (F !== de) return;
        const q = { foto, sinFondo: false, nombre: "", precio: f.precio ? String(f.precio) : "", talles: f.talles };
        F.productos.push(q);
        if (esProbador()) await quitarFondo(q).catch((e) => avisar(e.message, true));
      });
      if (!bien) mal++;
    }
    if (F !== de) return;
    if (mal) avisar(mal === 1 ? "Una foto no llegó. Podés subirla a mano." : `${mal} fotos no llegaron. Podés subirlas a mano.`, true);
    // El nombre sale de la foto. Si falla o se llega al tope, queda para «Completar lo que falta».
    for (const q of [...F.productos]) { try { await nombrar(q); } catch { break; } if (F !== de) return; guardar(); alSubir(); }
  })();
}
let filtro = "todas", memoria = null;
async function lista(sentido) {
  F = null;
  const b = borrador(), cuerpo = el("div", { className: "afiches" }), filtros = el("div", { className: "filtros", attr: { role: "group", "aria-label": "Filtrar demos" } }), cuenta = el("span", { className: "cuenta" });
  const armar = () => {
    const fuera = ocultas(), demos = memoria.filter((d) => !fuera.includes(d.slug)), vista = (d) => !d.fija && d.visitas?.n > 0, porVencer = (d) => !d.fija && faltan(d) <= 3;
    // Genérica: tienda inventada que sirve para cualquiera del rubro. A medida: hecha para una tienda en particular.
    const generica = (d) => !!d.bot || d.slug === "casa-ruta";
    const grupos = { todas: ["Todas", demos], medida: ["A medida", demos.filter((d) => !generica(d))], genericas: ["Genéricas", demos.filter(generica)], abiertas: ["Abiertas", demos.filter(vista)], vencen: ["Por vencer", demos.filter(porVencer)] };
    if (!grupos[filtro][1].length) filtro = "todas";
    cuenta.textContent = demos.length || "";
    filtros.replaceChildren(...(demos.length ? Object.entries(grupos).filter(([, g]) => g[1].length).map(([k, g]) => el("button", { type: "button", attr: { "aria-pressed": String(k === filtro) }, on: { click: () => { filtro = k; armar(); } } }, g[0], el("b", { textContent: g[1].length }))) : []));
    cuerpo.replaceChildren(...(demos.length ? grupos[filtro][1].map((d) => afiche(d, armar)) : fuera.length ? [] : [el("div", { className: "estreno" }, el("img", { src: "https://deployuy.com/demo-app/estatua.webp", alt: "" }), el("h2", { textContent: "Armá la primera" }), el("p", { textContent: "Fotos, precios y un link para mandar." }))]), ...(memoria.some((d) => fuera.includes(d.slug)) ? [boton(`Mostrar las ocultas (${memoria.filter((d) => fuera.includes(d.slug)).length})`, () => { ocultas([]); armar(); }, "b2 vuelve")] : []));
  };
  mostrar(sentido, secciones("demos"), el("div", { className: "cabeza" }, el("h1", {}, "Demos"), cuenta),
    b && el("button", { type: "button", className: "seguir", on: { click: () => { F = b; ir(b.productos.length && !b.lima ? 3 : 1); } } }, b.portada ? el("img", { src: src(b.portada), alt: "" }) : el("i", { className: "muestra", style: `background:${PALETAS[b.paleta].p}` }), el("span", {}, el("small", { textContent: "Sin terminar" }), el("b", { textContent: b.nombre || "Sin nombre" })), icono("sigue")),
    instalar, filtros, cuerpo, el("div", { className: "dedo" }, tecla("mas", "Nueva demo", () => empezar(), "b1 grande")));
  if (memoria) armar(); else cuerpo.replaceChildren(...[0, 1, 2].map(() => el("i", { className: "afiche hueso" })));
  try { memoria = await api("demos"); if (cuerpo.isConnected || document.startViewTransition) armar(); }
  catch (e) { if (!memoria) cuerpo.replaceChildren(el("div", { className: "vacio" }, el("p", { textContent: e.message }), boton("Reintentar", () => location.reload()))); else avisar(e.message, true); }
}
/** Las de muestra las manda el bot, así que no se borran: se ocultan de la lista en este celular y se pueden volver a ver. */
const ocultas = (l) => { if (l) localStorage.setItem("demos-ocultas", JSON.stringify(l)); try { return JSON.parse(localStorage.getItem("demos-ocultas")) ?? []; } catch { return []; } };
const deMuestra = (d) => !!(d.fija || d.muestra);
async function borrarDemo(d, listo) {
  const queda = deMuestra(d);
  if (!(await confirmar(queda ? `¿Ocultar ${d.nombre}?` : `¿Borrar ${d.nombre}?`, queda ? "Sale de esta lista. El link sigue funcionando, porque el bot la usa de ejemplo." : "El link deja de funcionar y se borran las fotos. No se puede deshacer.", queda ? "Ocultar" : "Borrar"))) return;
  try {
    if (queda) ocultas([...new Set([...ocultas(), d.slug])]); else { await api(`demo/${d.slug}`, { method: "DELETE" }); memoria = memoria?.filter((x) => x.slug !== d.slug); if (borrador()?.id === d.id) tirar(); }
    navigator.vibrate?.(12); avisar(queda ? "Oculta" : "Demo borrada"); listo();
  } catch (e) { avisar(e.message, true); }
}
function afiche(d, armar) {
  const [clase, texto] = estadoDe(d), nodo = el("article", { className: "afiche", style: colores(d.paleta) },
    el("button", { type: "button", className: "abre", attr: { "aria-label": `Abrir ${d.nombre}` }, on: { click: () => detalle(d) } }, el("img", { src: portadaDe(d), alt: "", loading: "lazy", style: d.mini ? "" : `object-position:${d.foco[0]}% ${d.foco[1]}%` }), el("span", { className: "pie-afiche" }, el("b", { textContent: d.nombre }), el("small", { className: clase, textContent: texto }))),
    el("button", { type: "button", className: "saca", attr: { "aria-label": `${deMuestra(d) ? "Ocultar" : "Borrar"} ${d.nombre}` }, on: { click: () => borrarDemo(d, () => { if (quieto.matches) return armar(); nodo.animate([{}, { opacity: 0, transform: "scale(.8)" }], { duration: 200, easing: "cubic-bezier(.23,1,.32,1)", fill: "forwards" }).finished.then(armar, armar); }) } }, icono("borrar")));
  return nodo;
}
function detalle(d) {
  const link = linkDe(d), f = faltan(d), veces = el("dd"), ultima = el("dd");
  const cifras = () => { const v = d.visitas; veces.textContent = v?.n ?? 0; ultima.textContent = v?.n && v.ultima ? dia(v.ultima) : "Ninguna"; };
  cifras();
  const fila = (ic, titulo, sub, accion, clase = "") => el("button", { type: "button", className: `fila-accion ${clase}`, on: { click: accion } }, icono(ic), el("span", {}, el("b", { textContent: titulo }), sub && el("small", { textContent: sub })), icono("sigue"));
  const h = hoja("detalle", el("div", { className: "tapa", style: colores(d.paleta) }, el("img", { src: portadaDe(d), alt: "", style: d.mini ? "" : `object-position:${d.foco[0]}% ${d.foco[1]}%` }), el("h2", { textContent: d.nombre })),
    el("p", { className: "link", textContent: link.replace("https://", "") }),
    !d.fija && el("dl", {}, el("div", {}, el("dt", { textContent: "Aperturas" }), veces), el("div", {}, el("dt", { textContent: "Última" }), ultima), el("div", { className: f <= 3 ? "ojo" : "" }, el("dt", { textContent: f > 0 ? "Vence" : "Venció" }), el("dd", { textContent: sinFecha(d) ? "Nunca" : dia(d.vence) }))),
    (!d.fija || d.visitas?.filas?.length > 0) && entradas(d, cifras),
    tecla("copiar", "Copiar link", () => copiar(link), "b1 grande"),
    el("div", { className: "par" }, el("a", { className: "b2", href: d.fija ? link : `${link}#yo`, target: "_blank" }, icono("ver"), "Ver"), navigator.share ? tecla("compartir", "Compartir", () => navigator.share({ url: link }).catch(() => {}), "b2") : d.panel && el("a", { className: "b2", href: `${link}/panel`, target: "_blank" }, icono("panel"), "Ver panel")),
    el("div", { className: "acciones" }, ...(d.fija && d.slug === "casa-lima" ? [
      fila("editar", "Editar", "Foto, nombre, precio y talles", async () => { try { h.close(); await editarLima(d); } catch (e) { avisar(e.message, true); } }),
      Object.keys(d.cambios ?? {}).length > 0 && fila("renovar", "Volver a la original", "Deshace todo lo que cambiaste", async () => { if (!(await confirmar("¿Volver a la Casa Lima original?", "Se pierden todos tus cambios en los productos. El link sigue igual.", "Volver"))) return; try { await api("lima", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ cambios: {} }) }); if (borrador()?.lima) tirar(); h.close(); avisar("Quedó como la original"); memoria = null; lista(); } catch (e) { avisar(e.message, true); } }),
      el("p", { className: "ayuda", textContent: `La manda el bot a las tiendas de ${d.bot} que quieren ver un ejemplo. La portada no se edita desde acá.` })].filter(Boolean) : d.fija ? [d.panel && navigator.share && fila("panel", "Ver el panel de ejemplo", "", () => open(`${link}/panel`, "_blank")), el("p", { className: "ayuda", textContent: d.bot ? `La manda el bot a las tiendas de ${d.bot} que quieren ver un ejemplo. Productos inventados. No vence y no se edita desde acá.` : d.modelo ? "Tienda de muestra con productos inventados. No vence y no se edita desde acá." : "Hecha antes de esta app: no vence y no se edita desde acá." })] : [
      fila("editar", "Editar", d.muestra ? "Portada, fotos, precios y colores" : "Fotos, precios y colores", async () => {
        const b = borrador();
        if (b && b.id !== d.id && !(await confirmar("¿Editar esta?", "Tenés otra demo sin terminar. Si seguís, se pierde.", "Editar"))) return;
        F = { ...vacia(), ...d, rubro: RUBROS[d.rubro] ? d.rubro : "mujer", propio: true, datos: d.datos.join(", "), productos: d.productos.map((p) => ({ foto: p.foto, sinFondo: p.sinFondo, nombre: p.nombre, precio: p.precio, ejemplo: p.ejemplo, talles: p.talles.join(", "), zona: p.zona, genero: p.genero, tono: p.tono, original: p.original, rota: p.rota, vista: p.vista, cortado: p.cortado, escena: p.escena, escenaDe: p.escenaDe, fondo: p.fondo, mas: p.mas ?? [] })) }; guardar(); h.close(); ir(1);
      }),
      !sinFecha(d) && fila("renovar", "Renovar", "El mismo link sigue abierto 15 días más", async () => { try { await api(`demo/${d.slug}/renovar`, { method: "POST" }); h.close(); avisar("Renovada por 15 días"); lista(); } catch (e) { avisar(e.message, true); } }),
      d.panel && navigator.share && fila("panel", "Ver el panel de ejemplo", "", () => open(`${link}/panel`, "_blank")),
      d.editada && fila("renovar", "Volver a la original", "Deshace todo lo que cambiaste", async () => { if (!(await confirmar(`¿Volver a la ${d.nombre} original?`, "Se pierden todos tus cambios en esta demo. El link sigue igual.", "Volver"))) return; try { await api(`demo/${d.slug}/original`, { method: "POST" }); if (borrador()?.id === d.id) tirar(); h.close(); avisar("Quedó como la original"); memoria = null; lista(); } catch (e) { avisar(e.message, true); } }),
      d.muestra && el("p", { className: "ayuda", textContent: `La manda el bot a las tiendas de ${d.bot} que quieren ver un ejemplo. No vence ni se borra.` }),
      !d.muestra && fila("borrar", "Borrar", "Se borran el link y las fotos", async () => { if (!(await confirmar(`¿Borrar ${d.nombre}?`, "El link deja de funcionar y se borran las fotos. No se puede deshacer.", "Borrar"))) return; try { await api(`demo/${d.slug}`, { method: "DELETE" }); if (borrador()?.id === d.id) tirar(); h.close(); avisar("Demo borrada"); memoria = memoria.filter((x) => x.slug !== d.slug); lista(); } catch (e) { avisar(e.message, true); } }, "rojo")].filter(Boolean))));
}

/* ---- Casa Lima: se edita producto por producto; la portada y las animaciones no se tocan ---- */
async function editarLima(d) {
  const b = borrador();
  if (b?.lima) { F = b; return ir(1); }
  if (b && !(await confirmar("¿Editar esta?", "Tenés otra demo sin terminar. Si seguís, se pierde.", "Editar"))) return;
  const r = await fetch(`${BASE}probador/panel.html`, { cache: "no-cache" }); if (!r.ok) throw new Error("No pude abrir Casa Lima. Probá de nuevo.");
  const original = JSON.parse(new DOMParser().parseFromString(await r.text(), "text/html").getElementById("datos").textContent).productos, cambios = d.cambios ?? {};
  F = { ...vacia(), id: d.id, slug: d.slug, nombre: d.nombre, modelo: "probador", rubro: "mujer", lima: true, productos: original.map((o) => {
    const c = cambios[o.id] ?? {}, base = { nombre: o.nombre, precio: String(o.precio), talles: o.talles.join(", "), foto: `lima/${o.id}-g.webp` };
    return { id: o.id, zona: o.zona, genero: o.genero, base, nombre: c.nombre ?? base.nombre, precio: String(c.precio ?? base.precio), talles: c.talles?.join(", ") ?? base.talles, foto: c.foto ?? base.foto, fuera: !!c.fuera, original: c.original ?? "", sinFondo: c.foto ? c.sinFondo : true, tono: c.tono ?? "" };
  }) };
  guardar(); ir(1);
}
/** Solo lo que quedó distinto de la original. */
const cambiosLima = () => Object.fromEntries(F.productos.map((p) => {
  const c = {}; for (const k of ["nombre", "precio", "talles"]) if (String(p[k]).trim() !== p.base[k]) c[k] = p[k];
  if (p.foto !== p.base.foto) Object.assign(c, { foto: p.foto, original: p.original, sinFondo: p.sinFondo, tono: p.tono });
  if (p.fuera) c.fuera = true;
  return [p.id, c];
}).filter(([, c]) => Object.keys(c).length));

/* ---- Crear en 3 pasos ---- */
let subiendo = 0;
const elegirFotos = (ic, texto, multiple, f, clase = "b2", acepta = "image/*") => el("label", { className: `${clase} archivo` }, icono(ic), el("span", { textContent: texto }), el("input", { type: "file", accept: acepta, multiple, on: { change: (e) => { const a = [...e.target.files]; e.target.value = ""; if (a.length) f(a); } } }));
const campo = (obj, etiqueta, clave, extra = {}, ayuda, luego) => el("label", { className: "campo" }, el("span", { textContent: etiqueta }), el("input", { value: obj[clave] ?? "", autocomplete: "off", ...extra, on: { input: (e) => { obj[clave] = e.target.value; guardar(); luego?.(); } } }), ayuda && el("small", { textContent: ayuda }));
let alSubir = () => {};
async function cargar(archivos, listo, opciones = []) {
  subiendo += archivos.length; alSubir();
  for (const a of archivos) {
    try { const img = await abrirArchivo(a); const blob = await achicar(img, opciones.length && !opciones[2] ? null : sinBarras(img), ...opciones.slice(0, 2)); const foto = await subir(blob); img.close?.(); await listo(foto, !!blob.sinFondo); guardar(); }
    catch (e) { avisar(e.message, true); }
    subiendo--; alSubir();
  }
}
async function recorteDe(foto, poner, maxW) {
  const r = await recortar(foto, false); if (!r) return;
  try { avisar("Recortando…"); poner(await subir(await achicar(await abrirSubida(foto), r.caja, maxW))); guardar(); avisar("Listo"); } catch (e) { avisar(e.message, true); }
}
/** Marco común de los pasos: avance arriba, contenido y botón al alcance del pulgar. */
function marco(sentido, n, titulo, sigue, ...nodos) {
  const lleno = nodos[0].matches?.(".escenario");
  const pasos = F.lima ? [1] : [1, 2, 3];
  mostrar(sentido, el("div", { className: `arriba ${lleno ? "encima" : ""}` }, el("button", { type: "button", className: "redondo", attr: { "aria-label": "Volver" }, on: { click: volver } }, icono("atras")), el("div", { className: "avance", attr: { role: "img", "aria-label": `Paso ${pasos.indexOf(n) + 1} de ${pasos.length}` } }, ...pasos.map((i) => el("i", { className: i <= n ? "ya" : "" }))), el("button", { type: "button", className: "redondo", attr: { "aria-label": "Cerrar y seguir después" }, on: { click: () => salir(() => { lista("vuelve"); avisar("Guardada para seguir después"); }) } }, icono("cerrar"))),
    el("h1", { textContent: titulo, className: lleno ? "oculto" : "" }), ...nodos, el("div", { className: "dedo" }, sigue));
}
/** Vista previa con la misma composición que la portada real de la tienda. */
function previa(alta) {
  const v = el("div", { className: `previa ${alta ? "alta" : ""}` });
  v.pintar = () => {
    v.classList.toggle("lema", !!F.titulo);
    const precios = F.productos.map((p) => Number(p.precio)).filter((n) => n > 0);
    v.style.cssText = colores(F.paleta);
    v.replaceChildren(F.portada ? el("img", { src: src(F.portada), alt: "", style: `object-position:${F.foco[0]}% ${F.foco[1]}%` }) : "", el("div", { className: "velo" }), el("div", { className: "texto" }, F.titulo && el("small", { textContent: `Lo nuevo de ${F.nombre.trim()}` }), el("b", { textContent: F.titulo || F.nombre.trim() || "Nombre de la tienda" }), el("span", { textContent: F.frase.trim() || "Lo nuevo ya está en la tienda" })), precios.length ? el("small", { className: "desde", textContent: `$ ${Math.min(...precios).toLocaleString("es-UY")}` }) : "");
  };
  v.pintar();
  return v;
}

/** Corre f cuando la pantalla nueva ya está puesta: el cambio animado la agrega unos cuadros después. */
const alMontar = (n, f, veces = 60) => requestAnimationFrame(() => (n.isConnected ? f() : veces && alMontar(n, f, veces - 1)));
/** Avisa cuál quedó al frente cuando un carril deja de moverse. */
function alFrenar(carril, f) {
  let espera, ultimo = -1;
  carril.addEventListener("scroll", () => { clearTimeout(espera); espera = setTimeout(() => { if (!carril.isConnected) return; const medio = carril.scrollLeft + carril.clientWidth / 2, i = [...carril.children].findIndex((h) => h.offsetLeft <= medio && h.offsetLeft + h.offsetWidth > medio); if (i >= 0 && i !== ultimo) { ultimo = i; f(i); } }, 140); }, { passive: true });
  carril.alFrente = (i, suave) => { ultimo = i; const h = carril.children[i]; h && carril.scrollTo({ left: h.offsetLeft - (carril.clientWidth - h.offsetWidth) / 2, behavior: suave && !quieto.matches ? "smooth" : "instant" }); };
}
function tienda(sentido) {
  const v = el("div", { className: "escenario tienda" }), logo = el("div", { className: "logo-tienda" }), cielo = el("img", { alt: "" });
  const pintar = () => { v.style.cssText = colores(F.paleta); cielo.hidden = !F.portada; if (F.portada) { cielo.src = src(F.portada); cielo.style.objectPosition = `${F.foco[0]}% ${F.foco[1]}%`; } };
  const subirLogo = (a) => cargar(a, (f) => { F.logo = f; verLogo(); }, [400, 400]);
  const verLogo = () => {
    if (!F.logo) return logo.replaceChildren(elegirFotos("mas", "Logo", false, subirLogo, "sin-logo"));
    logo.replaceChildren(el("button", { type: "button", attr: { "aria-label": "Cambiar el logo" }, on: { click: () => {
      const h = hoja("corta", el("h2", { textContent: "Logo" }), el("div", { className: "lineas" }, elegirFotos("foto", "Cambiar", false, (a) => { h.close(); subirLogo(a); }, "linea"), tecla("recortar", "Recortar", async () => { h.close(); await recorteDe(F.logo, (f) => { F.logo = f; }); verLogo(); }, "linea"), tecla("borrar", "Quitar", () => { F.logo = ""; guardar(); verLogo(); h.close(); }, "linea rojo")));
    } } }, el("img", { src: src(F.logo), alt: "" })));
  };
  const nombre = el("textarea", { className: "nombre-tienda", rows: 1, value: F.nombre, maxLength: 40, placeholder: "Nombre de la tienda", enterKeyHint: "done", autocomplete: "off", spellcheck: false, attr: { "aria-label": "Nombre de la tienda" }, on: { keydown: (e) => { if (e.key === "Enter") { e.preventDefault(); nombre.blur(); } }, input: () => { F.nombre = nombre.value.replace(/\n/g, " "); guardar(); alto(); } } });
  const alto = () => { nombre.style.height = "0"; nombre.style.height = `${nombre.scrollHeight}px`; };
  const comoSeLlama = el("p", { className: "tono", textContent: PALETAS[F.paleta].nombre });
  const paletas = el("div", { className: "gotas", attr: { role: "radiogroup", "aria-label": "Colores" } }, ...Object.entries(PALETAS).map(([k, p]) => el("label", { title: p.nombre }, el("input", { type: "radio", name: "paleta", value: k, checked: F.paleta === k, attr: { "aria-label": p.nombre }, on: { change: () => { F.paleta = k; guardar(); pintar(); comoSeLlama.textContent = p.nombre; } } }), el("span", { style: `background:linear-gradient(135deg,${p.p} 58%,${p.s} 58.5%)` }))));
  const MODELOS = [["clasica", "Clásica", "Fotos grandes. Sirve para cualquier tienda.", 5], ["probador", "Probador", "Prendas sin fondo que se combinan. Mejor con ropa apoyada, en percha o maniquí.", 6]];
  const poner = (i) => { F.modelo = MODELOS[i][0]; guardar(); [...modelos.children].forEach((h, j) => h.setAttribute("aria-pressed", String(i === j))); };
  const modelos = el("div", { className: "modelos", attr: { role: "group", "aria-label": "Modelo de tienda" } }, ...MODELOS.map(([, titulo, texto, mini], i) => el("button", { type: "button", on: { click: () => { poner(i); modelos.alFrente(i, true); } } }, el("img", { src: `${BASE}mini-${mini}.webp`, alt: "" }), el("span", {}, el("b", { textContent: titulo }), el("small", { textContent: texto })))));
  alFrenar(modelos, poner);
  const sigue = tecla("sigue", "Seguir con la portada", () => { if (F.nombre.trim().length < 2) { avisar("Falta el nombre de la tienda.", true); return nombre.focus(); } ir(2); }, "b1 grande al-final");
  verLogo(); pintar(); poner(esProbador() ? 1 : 0); alSubir = () => {};
  addEventListener("logo", () => logo.isConnected && verLogo(), { once: true });
  v.append(cielo, el("div", { className: "velo" }), logo, nombre, comoSeLlama, paletas);
  marco(sentido, 1, F.slug ? "Editar tienda" : "La tienda", sigue, v, modelos,
    el("details", {}, el("summary", {}, "Más opciones", icono("sigue")), campo(F, "Datos de la tienda", "datos", { maxLength: 160 }, "Separados por coma. Poné solo lo que la tienda dice en su Instagram."), F.slug && el("p", { className: "ayuda", textContent: `El link no cambia: deployuy.com/demo/${F.slug}` })));
  alMontar(v, () => { alto(); modelos.alFrente(esProbador() ? 1 : 0); document.fonts?.ready.then(alto); });
}

/** Portada a pantalla completa: se desliza para cambiar la foto y se toca el texto para cambiarlo. */
function portada(sentido) {
  const sigue = tecla("sigue", "Seguir con los productos", async () => { if (await resolver()) ir(3); }, "b1 grande al-final");
  const carril = el("div", { className: "carril", attr: { "aria-label": "Fotos de portada" } }), texto = el("button", { type: "button", className: "texto-portada", on: { click: () => editarTexto() } }), cuenta = el("small", { className: "cuantas" });
  const v = el("div", { className: "escenario portada", style: colores(F.paleta) });
  let preparando = "";
  let hojas = [], pendiente = null, espera, enCurso = null;
  const rubro = el("label", { className: "rubro" }, el("select", { attr: { "aria-label": "Rubro" }, on: { change: (e) => { F.rubro = e.target.value; if (!F.propio) ponerTexto(RUBROS[F.rubro][2][0]); guardar(); armar(true); } } }, ...Object.entries(RUBROS).map(([k, [n]]) => el("option", { value: k, textContent: n, selected: k === F.rubro }))));
  /** Copia la foto elegida a la tienda. Espera a que se deje de pasar fotos, para no subir una por cada deslizada. */
  function resolver() {
    clearTimeout(espera); if (!pendiente) return enCurso ?? Promise.resolve(!!F.portada);
    const de = F, { nombre, video } = pendiente; pendiente = null; subiendo++; alSubir();
    const yo = enCurso = (async () => {
      let bien = true;
      try { const f = await subir(await achicar(await imagenDe(video ? `videos/${video}` : `portadas/${nombre}`), null, 1080, 2400)); if (enCurso === yo && !pendiente && F === de) { F.portada = f; F.video = video; F.sugerida = nombre; F.foco = [50, 25]; guardar(); } }
      catch (e) { bien = false; avisar(e.message, true); }
      subiendo--; if (enCurso === yo) enCurso = null; if (F === de) alSubir();
      return bien && F === de && !!F.portada;
    })();
    return yo;
  }
  const alFrente = (i) => {
    const h = hojas[i]; if (!h) return;
    cuenta.textContent = `${i + 1} de ${hojas.length}`;
    for (const x of carril.querySelectorAll("video")) if (x.parentElement !== carril.children[i]) x.remove();
    if (h.video && !quieto.matches && !carril.children[i].querySelector("video")) { const x = el("video", { muted: true, loop: true, playsInline: true, src: dirVideo(h.video) }); carril.children[i].append(x); x.play().catch(() => {}); }
    clearTimeout(espera);
    if (h.foto) { pendiente = null; enCurso = null; Object.assign(F, { portada: h.foto, video: h.eraVideo ?? "", sugerida: h.eraSugerida ?? "" }); return guardar(); }
    if (F.sugerida === h.nombre && F.portada && !enCurso) { pendiente = null; return; }
    pendiente = { nombre: h.nombre, video: h.video }; espera = setTimeout(resolver, 700);
  };
  function armar(nuevo) {
    const videos = F.modelo === "probador" ? [] : VIDEOS[F.rubro] ?? [];
    hojas = [...videos.map((x) => ({ nombre: `video-${x}`, video: x, img: `${BASE}videos/${x}.webp` })), ...sugeridas(F.rubro).map((n) => ({ nombre: n, video: "", img: `${BASE}portadas/${n}.webp`, chica: `${BASE}portadas/${n}-m.webp` }))];
    // La que ya está puesta y no es una sugerida de este rubro va primera: es la que subieron o la de la demo guardada.
    if (F.portada && !hojas.some((h) => h.nombre === F.sugerida) && !(nuevo && F.sugerida)) hojas.unshift({ foto: F.portada, img: src(F.portada), video: F.video, eraVideo: F.video, eraSugerida: F.sugerida });
    carril.replaceChildren(...hojas.map((h, i) => el("button", { type: "button", attr: { "aria-label": `Foto ${i + 1} de ${hojas.length}. Tocá la parte que se tiene que ver.` }, style: h.chica ? `background-image:url(${h.chica})` : "", on: { click: (e) => centrar(e, h) } }, el("img", { src: h.img, alt: "", loading: i < 2 ? "eager" : "lazy", style: h.foto ? `object-position:${F.foco[0]}% ${F.foco[1]}%` : "" }))));
    const i = Math.max(0, hojas.findIndex((h) => h.foto || h.nombre === F.sugerida)), va = nuevo && !hojas[0].foto ? 0 : i;
    carril.alFrente(va); alFrente(va); pintarTexto();
  }
  /** Tocar la foto dice qué parte no se puede cortar en otras pantallas. */
  function centrar(e, h) {
    if (!e.clientX) return;
    const m = e.currentTarget.getBoundingClientRect(), pct = (x) => Math.min(100, Math.max(0, Math.round(x * 100))), foco = [pct((e.clientX - m.left) / m.width), pct((e.clientY - m.top) / m.height)], img = $("img", e.currentTarget);
    const punto = el("i", { className: "punto", style: `left:${foco[0]}%;top:${foco[1]}%` }); e.currentTarget.append(punto); setTimeout(() => punto.remove(), 900);
    resolver().then((ok) => { if (!ok) return; F.foco = foco; guardar(); img.style.objectPosition = `${foco[0]}% ${foco[1]}%`; });
  }
  const pintarTexto = () => texto.replaceChildren(el("b", { textContent: F.titulo || F.nombre.trim() }), el("span", { textContent: F.frase }), el("small", {}, icono("editar"), "Cambiar el texto"));
  function editarTexto() {
    const cambio = () => { F.propio = true; guardar(); pintarTexto(); };
    const h = hoja("textos", el("h2", { textContent: "El texto" }),
      el("div", { className: "frases" }, ...RUBROS[F.rubro][2].map((x) => el("button", { type: "button", attr: { "aria-pressed": String(igualTexto(x)) }, on: { click: () => { ponerTexto(x); pintarTexto(); h.close(); } } }, el("b", { textContent: x[0] }), el("span", { textContent: conNombre(x[1]) })))),
      el("div", { className: "propio" }, campo(F, "O escribí el tuyo", "titulo", { maxLength: 40, placeholder: "Título" }, "", cambio), el("textarea", { rows: 3, value: F.frase, maxLength: 160, attr: { "aria-label": "Texto debajo del título" }, on: { input: (e) => { F.frase = e.target.value.replace(/\n/g, " "); cambio(); } } })),
      boton("Listo", () => h.close(), "b1"));
  }
  async function subirVideo([a]) {
    if (subiendo) return avisar("Esperá a que termine lo que se está subiendo.", true);
    const de = F; clearTimeout(espera); pendiente = null; enCurso = null; subiendo++; preparando = "Preparando el video…"; alSubir();
    try {
      const { video, cuadro } = await achicarVideo(a, (n) => { preparando = `Preparando el video: ${n} %`; alSubir(); });
      preparando = "Subiendo el video…"; alSubir();
      const f = await subir(cuadro), r = await api(`video?id=${de.id}`, { method: "POST", body: video });
      if (F === de) { Object.assign(F, { portada: f, video: r.video, sugerida: "", foco: [50, 40] }); guardar(); if (carril.isConnected) armar(); }
    } catch (e) { avisar(e.message, true); }
    subiendo--; preparando = ""; alSubir();
  }
  alFrenar(carril, alFrente);
  alSubir = () => { sigue.disabled = subiendo > 0; $("span", sigue).textContent = subiendo ? preparando || "Preparando la foto…" : "Seguir con los productos"; };
  // El nombre pudo cambiar en el paso anterior: el texto sugerido se vuelve a armar.
  if (!F.propio) ponerTexto(RUBROS[F.rubro][2].find(([a]) => a === F.titulo) ?? RUBROS[F.rubro][2][0]);
  v.append(carril, el("div", { className: "velo" }), rubro, el("div", { className: "pie-portada" }, texto, el("div", { className: "bajo" }, cuenta, el("div", { className: "suben" }, !esProbador() && elegirFotos("video", "Subir video", false, subirVideo, "sube", "video/*"), elegirFotos("foto", "Subir foto", false, (a) => { clearTimeout(espera); pendiente = null; enCurso = null; cargar(a, (f) => { Object.assign(F, { portada: f, video: "", sugerida: "", foco: [50, 30] }); guardar(); armar(); }, [1440, 2400, true]); }, "sube")))));
  alSubir(); marco(sentido, 2, "La portada", sigue, v); alMontar(v, () => armar());
}

const TIPOS = { arriba: "Arriba", abajo: "Abajo", entera: "Entero o conjunto", calzado: "Calzado", extra: "Accesorio" };
function productos(sentido) {
  const grilla = el("ul", { className: "renglones" }), cuenta = el("p", { className: "ayuda" });
  const crear = tecla("listo", F.slug ? "Guardar cambios" : "Crear demo", enviar, "b1 grande"), decir = (x) => { $("span", crear).textContent = x; };
  const agregar = (a) => {
    const lugar = 24 - F.productos.length; if (a.length > lugar) avisar(`Entran ${lugar} más. El resto no se subió.`, true);
    cargar(a.slice(0, lugar), async (foto, sinFondo) => {
      const p = { foto, sinFondo, nombre: "", precio: "", talles: "" };
      F.productos.push(p); guardar();
      // Si el recorte falla, el producto queda igual, con su fondo, y se avisa.
      if (esProbador()) await quitarFondo(p).catch((e) => avisar(e.message, true));
      ver(); if (!sinNombres) ponerNombre(p);
    });
  };
  // Si falla uno (tope del día, sin conexión), se avisa una vez y no se insiste con el resto.
  let sinNombres = false;
  const ponerNombre = async (p) => { const tarea = nombrar(p); ver(); try { await tarea; guardar(); } catch (e) { if (!sinNombres) avisar(e.message, true); sinNombres = true; } ver(); };
  const vacios = (k) => F.productos.filter((p) => (k === "precio" ? !(Number(p.precio) > 0) : !p[k]?.trim()));
  const completar = tecla("listo", "", async () => {
    completar.disabled = true; $("span", completar).textContent = "Mirando las fotos…"; sinNombres = false;
    await Promise.all(vacios("nombre").map(ponerNombre));
    // Al final, porque el precio de ejemplo sale del nombre.
    for (const p of vacios("precio")) { p.precio = String(precioEjemplo(p, F.productos.indexOf(p))); p.ejemplo = true; }
    completar.disabled = false; guardar(); ver();
  }, "completar");
  const talles = el("label", { className: "campo" }, el("span", { textContent: "Talles para los que no tienen" }), el("input", { autocomplete: "off", placeholder: "Ej.: 38, 39, 40", enterKeyHint: "done", on: { change: (e) => { const x = e.target.value.trim(), l = vacios("talles"); if (!x) return; for (const p of l) p.talles = x; guardar(); e.target.value = ""; avisar(l.length ? `Talles puestos en ${l.length}` : "Todos ya tienen talles"); } } }));
  // En Probador también se preparan las que ya vienen sin fondo.
  const conFondo = () => F.productos.filter((p) => (esProbador() ? !p.original : !p.sinFondo));
  const unaPorUna = tecla("recortar", "Recortar una por una", async () => {
    const lista = [...F.productos];
    for (const [i, p] of lista.entries()) if ((await recortarProducto(p, `${i + 1} de ${lista.length}`)) === null) return;
  }, "linea");
  const faltaFondo = tecla("foto", "", async () => {
    const lista = conFondo(); subiendo += lista.length; alSubir();
    for (const p of lista) { try { await quitarFondo(p); guardar(); } catch (e) { avisar(e.message, true); } subiendo--; alSubir(); }
  }, "linea");
  const enGrande = () => (esProbador() ? F.productos.slice(0, 4) : rotan());
  /* La tira de los que rotan: se ordena arrastrando, o con las flechas del teclado. */
  const tira = el("div", { className: "tira" }), franja = el("section", { className: "en-grande" }, el("h2", { textContent: "Rotan en grande" }), el("p", { textContent: "Arrastralos para ordenarlos." }), tira);
  function mover(p, a) {
    const van = enGrande(), de = van.indexOf(p); if (a < 0 || a >= van.length || a === de) return;
    const lugares = van.map((q) => F.productos.indexOf(q)); van.splice(de, 1); van.splice(a, 0, p);
    van.forEach((q, k) => { F.productos[lugares[k]] = q; if (!esProbador()) q.rota = true; }); guardar(); ver();
  }
  function verTira() {
    const van = enGrande();
    tira.replaceChildren(...van.map((p, i) => {
      const b = el("button", { type: "button", attr: { "aria-label": `${p.nombre || "Producto"}, ${i + 1} de ${van.length}. Flechas para mover.` } }, el("img", { src: src(p.foto), alt: "", draggable: false, className: p.sinFondo ? "suelta" : "" }), el("b", { textContent: i + 1 }));
      let x0 = null, corrido = 0;
      const ancho = () => (tira.children[1]?.offsetLeft - tira.children[0].offsetLeft) || 1;
      b.onpointerdown = (e) => { x0 = e.clientX; corrido = 0; b.setPointerCapture(e.pointerId); };
      b.onpointermove = (e) => { if (x0 === null) return; corrido = e.clientX - x0; if (Math.abs(corrido) > 6) { b.classList.add("agarrada"); b.style.translate = `${corrido}px 0`; const a = Math.min(van.length - 1, Math.max(0, i + Math.round(corrido / ancho()))); [...tira.children].forEach((h, j) => { if (h !== b) h.style.translate = j > i && j <= a ? `${-ancho()}px 0` : j < i && j >= a ? `${ancho()}px 0` : ""; }); } };
      b.onpointerup = () => { if (x0 === null) return; x0 = null; const a = Math.min(van.length - 1, Math.max(0, i + Math.round(corrido / ancho()))); if (Math.abs(corrido) <= 6) return; a === i ? verTira() : mover(p, a); };
      b.onpointercancel = () => { x0 = null; verTira(); };
      b.onclick = () => { if (Math.abs(corrido) <= 6) editar(F.productos.indexOf(p)); corrido = 0; };
      b.onkeydown = (e) => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); mover(p, i + d); tira.children[Math.min(van.length - 1, Math.max(0, i + d))].focus(); } };
      return b;
    }));
  }
  function alternar(p) {
    const van = rotan(), esta = van.includes(p);
    if (esta && van.length < 2) return avisar("Dejá al menos uno.", true);
    if (!esta && van.length > 3) return avisar("Ya rotan 4. Tocá el número de uno para sacarlo.", true);
    for (const q of van) q.rota = true; p.rota = !esta; guardar(); ver();
  }
  // Casa Lima tiene 45 productos: se ven de a un género.
  let genero = "m";
  const generos = F.lima && el("div", { className: "filtros", attr: { role: "group", "aria-label": "Ver productos de" } }, ...[["m", "Mujer"], ["h", "Hombre"]].map(([k, t]) => el("button", { type: "button", textContent: t, attr: { "aria-pressed": String(k === genero) }, on: { click: (e) => { genero = k; [...e.target.parentElement.children].forEach((b) => b.setAttribute("aria-pressed", String(b === e.target))); ver(); } } })));
  /* Cada producto es un renglón que se edita ahí mismo. Se reusa, para no perder el foco mientras se escribe. */
  const renglones = new Map();
  function renglon(p) {
    const img = el("img", { alt: "", loading: "lazy" }), marca = el("button", { type: "button", className: "marca", on: { click: () => alternar(p) } });
    const nombre = el("input", { maxLength: 50, autocomplete: "off", enterKeyHint: "done", attr: { "aria-label": "Nombre" }, on: { input: () => { p.nombre = nombre.value; guardar(); verFalta(); }, blur: ver } });
    const precio = el("input", { inputMode: "numeric", maxLength: 7, autocomplete: "off", placeholder: "Precio", enterKeyHint: "done", attr: { "aria-label": "Precio" }, on: { input: () => { precio.value = precio.value.replace(/\D/g, ""); p.precio = precio.value; p.ejemplo = false; guardar(); verFalta(); }, blur: ver } }), ejemplo = el("small", { textContent: "de ejemplo" });
    const fila = el("li", {}, el("button", { type: "button", className: "foto", on: { click: () => editar(F.productos.indexOf(p)) } }, img), el("div", {}, nombre, el("label", { className: "plata" }, "$", precio, ejemplo)), !esProbador() && marca);
    fila.pintar = () => {
      const n = enGrande().indexOf(p), leyendo = nombrando.has(p) && !p.nombre.trim();
      if (img.getAttribute("src") !== src(p.foto)) img.src = src(p.foto); img.className = p.sinFondo ? "suelta" : "";
      if (document.activeElement !== nombre) nombre.value = p.nombre; if (document.activeElement !== precio) precio.value = p.precio;
      nombre.placeholder = leyendo ? "Leyendo la foto…" : "Nombre"; precio.size = Math.max(5, String(p.precio).length); ejemplo.hidden = !p.ejemplo || !p.precio;
      fila.classList.toggle("fuera", !!p.fuera);
      fila.classList.toggle("falta", !(Number(p.precio) > 0)); fila.firstChild.setAttribute("aria-label", `Editar ${p.nombre || "este producto"}${p.fuera ? ", quitado de la tienda" : ""}`);
      marca.textContent = n >= 0 ? n + 1 : ""; marca.setAttribute("aria-pressed", String(n >= 0)); marca.setAttribute("aria-label", n >= 0 ? `Rota en grande, lugar ${n + 1}. Sacarlo` : "Ponerlo a rotar en grande");
    };
    return fila;
  }
  function verFalta() {
    const x = vacios("nombre").filter((p) => !nombrando.has(p)).length, y = vacios("precio").length;
    completar.hidden = subiendo > 0 || (!x && !y && !completar.disabled);
    if (!completar.disabled) $("span", completar).replaceChildren("Completar lo que falta", el("small", { textContent: [x && `${x} sin nombre`, y && `${y} sin precio`].filter(Boolean).join(" y ") + (y ? ". El precio queda como ejemplo." : "") }));
  }
  function ver() {
    const n = F.productos.length, c = conFondo().length;
    cuenta.textContent = n ? "" : esProbador() ? "Entre 8 y 12 queda mejor, con partes de arriba y de abajo. El fondo se quita al subirlas: revisá cada una." : "Entre 6 y 12 queda mejor. Subí la foto entera: el panel busca el producto."; cuenta.hidden = !!n;
    franja.hidden = !n || F.lima; mas.hidden = F.lima || !n || subiendo > 0; talles.hidden = !vacios("talles").length;
    faltaFondo.hidden = !c; $("span", faltaFondo).textContent = c === n ? "Quitar el fondo a todas" : `Quitar el fondo a ${c === 1 ? "1 foto" : `${c} fotos`}`;
    verTira(); verFalta();
    for (const p of F.productos) if (!renglones.has(p)) renglones.set(p, renglon(p));
    const filas = F.productos.filter((p) => !F.lima || p.genero === genero).map((p) => renglones.get(p)), estan = [...grilla.children];
    if (filas.length !== estan.length || filas.some((h, i) => h !== estan[i])) grilla.replaceChildren(...filas);
    filas.forEach((h) => h.pintar());
    sumar.replaceChildren(...(subiendo ? [el("p", { className: "subiendo", textContent: `Subiendo ${subiendo} ${subiendo === 1 ? "foto" : "fotos"}…` })] : n < 24 && !F.lima ? [elegirFotos("mas", n ? "Agregar productos" : "Elegir fotos", true, agregar, n ? "agregar" : "sumar sola")] : []));
  }
  const sumar = el("div", {}), mas = el("details", {}, el("summary", {}, "Más opciones", icono("sigue")), el("div", { className: "lineas" }, unaPorUna, faltaFondo), talles);
  function editar(i) {
    const p = F.productos[i], foto = el("img", { src: src(p.foto), alt: "", className: p.sinFondo ? "suelta" : "" });
    const mirar = () => { foto.src = src(p.foto); foto.className = p.sinFondo ? "suelta" : ""; fondo.hidden = !p.original || !!p.real; deVuelta.hidden = F.lima ? p.foto === p.base.foto : !p.real; };
    const deVuelta = tecla("foto", F.lima ? "Volver a la foto original" : "Volver a la foto real", () => {
      if (F.lima) { Object.assign(p, { foto: p.base.foto, original: "", sinFondo: true, tono: "", real: null, cortado: undefined, vista: undefined }); guardar(); mirar(); return ver(); }
      const de = p.real.original || p.real.foto; Object.assign(p, { cortado: undefined, vista: undefined }, p.real, { real: null, mas: (p.mas ?? []).filter((f) => f !== de) }); guardar(); mirar(); verGaleria(); ver(); rota.marcar(); }, "suave");
    const ia = tecla("foto", "Dejar lista para catálogo", async () => {
      ia.disabled = true;
      try { await escenaIA(p); } catch (e) { avisar(e.message, true); }
      ia.disabled = false; guardar(); mirar(); verGaleria(); ver(); rota.marcar();
    }, "suave");
    // Solo para recortes hechos sobre la foto real: los de catálogo vuelven con «Volver a la foto real».
    const fondo = tecla("foto", "Volver a la foto con fondo", async () => {
      Object.assign(p, { foto: p.original, original: "", sinFondo: false, tono: "", cortado: undefined }); await sacarBarras(p);
      guardar(); mirar(); ver(); rota.marcar();
    }, "linea");
    const elegir = (titulo, opciones, valor, poner) => { const f = el("fieldset", { className: "estados" }, el("legend", { textContent: titulo }), ...Object.entries(opciones).map(([k, t]) => el("button", { type: "button", textContent: t, attr: { "aria-pressed": String(valor() === k) }, on: { click: () => { poner(k); guardar(); marcar(); ver(); } } }))); const marcar = () => Object.keys(opciones).forEach((k, j) => f.querySelectorAll("button")[j].setAttribute("aria-pressed", String(valor() === k))); return Object.assign(f, { marcar }); };
    const tipo = elegir("Qué es", TIPOS, () => zonaDe(p), (k) => { p.zona = k; }), quien = elegir("Para quién", { mh: "Los dos", m: "Mujer", h: "Hombre" }, () => p.genero || "mh", (k) => { p.genero = k; });
    const rota = elegir("Cómo se ve en grande", { entera: "Foto entera", flota: "Flotando" }, () => vistaDe(p), (k) => {
      if (k === "flota" && !p.sinFondo) return avisar("Para que flote, primero dejala lista para catálogo.", true);
      if (k === "entera" && p.sinFondo && !p.original) return avisar("Esta foto se subió sin fondo: no hay una entera para mostrar.", true);
      p.vista = k;
    });
    mirar();
    const cNombre = campo(p, "Nombre", "nombre", { maxLength: 50, placeholder: `Producto ${i + 1}` }, "", () => { tipo.marcar(); ver(); });
    const cPrecio = campo(p, "Precio", "precio", { type: "number", inputMode: "numeric", min: 1 }, "", () => { p.ejemplo = false; ver(); }), cTalles = campo(p, "Talles", "talles", { placeholder: "S, M, L" }, "", ver);
    nombrando.get(p)?.then(() => { const e = $("input", cNombre); if (!e.value) { e.value = p.nombre; tipo.marcar(); } }).catch(() => {});
    let espera;
    const leido = el("small", { textContent: "Completa el precio y los talles con lo que diga la publicación." });
    const pegado = el("label", { className: "campo" }, el("span", { textContent: "Texto de Instagram" }), el("textarea", { rows: 2, placeholder: "Pegalo acá", on: { input: (e) => { clearTimeout(espera); const t = e.target.value; if (t.trim()) espera = setTimeout(async () => {
      try {
        const r = await api("texto", { method: "POST", body: t });
        if (r.precio) { p.precio = $("input", cPrecio).value = String(r.precio); p.ejemplo = false; }
        if (r.talles) p.talles = $("input", cTalles).value = r.talles;
        guardar(); ver(); leido.textContent = `${r.precio ? `Precio: $ ${r.precio.toLocaleString("es-UY")}.` : "Ese texto no tiene un precio claro: escribilo a mano."}${r.talles ? ` Talles: ${r.talles}.` : ""}`;
      } catch (x) { avisar(x.message, true); }
    }, 350); } } }), leido);
    const partir = tecla("mas", "Separar en varios productos", async () => {
      partir.disabled = true; $("span", partir).textContent = "Buscando los productos…";
      try { await separar(p); h.close(); } catch (e) { avisar(e.message, true); }
      partir.disabled = false; $("span", partir).textContent = "Separar en varios productos";
    }, "linea");
    const galeria = el("div", { className: "galeria" }), verGaleria = () => {
      const m = p.mas ?? [];
      galeria.replaceChildren(...m.map((f, j) => el("button", { type: "button", attr: { "aria-label": `Quitar la foto ${j + 2}` }, on: { click: async () => { if (!(await confirmar("¿Quitar esta foto?", "Se saca de este producto. La principal queda igual.", "Quitar"))) return; p.mas = p.mas.filter((x) => x !== f); guardar(); verGaleria(); } } }, el("img", { src: src(f), alt: "" }), icono("cerrar"))),
        ...(m.length < 5 ? [elegirFotos("mas", m.length ? "Sumar" : "Sumar más fotos de este producto", true, async (a) => {
          galeria.classList.add("va");
          try { for (const x of a.slice(0, 5 - (p.mas ?? []).length)) { const f = await subir(await achicar(await abrirArchivo(x), null)); p.mas = [...(p.mas ?? []), f]; guardar(); } } catch (e) { avisar(e.message, true); }
          galeria.classList.remove("va"); verGaleria();
        }, m.length ? "otra" : "suave")] : []));
    };
    verGaleria();
    const cambiar = F.lima && elegirFotos("foto", "Cambiar la foto", false, ([a]) => cargar([a], async (f, sinFondo) => {
      Object.assign(p, { foto: f, original: "", sinFondo, tono: "", real: null, cortado: undefined, vista: undefined }); mirar();
      await quitarFondo(p).catch((e) => avisar(e.message, true)); mirar(); ver();
    }), "suave");
    // En Casa Lima el producto queda en la lista, apagado, para poder volver a ponerlo.
    const sacar = F.lima && tecla("borrar", p.fuera ? "Volver a ponerlo en la tienda" : "Quitar de la tienda", () => {
      if (!p.fuera && F.productos.filter((x) => x.genero === p.genero && !x.fuera).length <= 6) return avisar("Tienen que quedar al menos 6 productos para que la tienda se vea completa.", true);
      p.fuera = !p.fuera; guardar(); ver(); h.close(); avisar(p.fuera ? "Quitado. Se aplica al guardar los cambios." : "Vuelve a estar en la tienda");
    }, p.fuera ? "suave" : "suave rojo");
    const h = hoja("editar", foto, cambiar, ia, deVuelta, !esProbador() && galeria, cNombre, el("div", { className: "par" }, cPrecio, cTalles),
      !F.lima && el("div", { className: "par" }, tecla("recortar", "Recortar", async () => { if (await recortarProducto(p)) mirar(); }, "suave"), tecla("borrar", "Quitar", () => { F.productos.splice(F.productos.indexOf(p), 1); renglones.delete(p); guardar(); ver(); h.close(); }, "suave rojo")),
      !F.lima && el("details", {}, el("summary", {}, "Más opciones", icono("sigue")), el("div", { className: "lineas" }, fondo, F.productos.length < 24 && partir), tipo, esProbador() ? quien : rotan().includes(p) && rota, pegado),
      sacar, boton("Listo", () => h.close(), "b1"));
  }
  /** true si recortó, false si se dejó como estaba, null si se cerró la serie. */
  async function recortarProducto(p, serie) {
    const r = await recortar(p.original || p.foto, F.productos.length > 1 && !serie, { serie, buscar: true }); if (!r) return serie && r === false ? null : false;
    let bien = true;
    try {
      avisar("Recortando…");
      const base = await abrirSubida(p.original || p.foto), { width: w, height: h } = base;
      const tarea = async (q) => { const i = q === p ? base : await abrirSubida(q.original || q.foto), separar = !!q.original; if (i.width === w && i.height === h) { const b = await achicar(i, r.caja); q.foto = await subir(b); q.sinFondo = !!b.sinFondo; q.original = ""; q.cortado = undefined; if (separar) await quitarFondo(q); } };
      await tarea(p);
      if (r.todas) for (const q of F.productos) if (q !== p) await tarea(q);
      avisar("Listo");
    } catch (e) { bien = false; avisar(e.message, true); }
    guardar(); ver(); return bien;
  }
  /** Foto con escena hecha por IA: se compara con la real y se elige. Devuelve true si se usa. */
  async function escenaIA(p) {
    const base = p.real || p, de = base.original || base.foto, img = await abrirSubida(de), k = Math.min(1, 504 / Math.max(img.width, img.height)), l = lienzo(img.width * k, img.height * k), x = l.getContext("2d");
    // Una prenda blanca ya recortada no se distingue sobre blanco: va sobre gris.
    x.fillStyle = "#9a9a9a"; x.fillRect(0, 0, l.width, l.height); x.drawImage(img, 0, 0, l.width, l.height);
    const chica = await new Promise((ok) => l.toBlob(ok, "image/jpeg", 0.9));
    const van = { persona: Math.floor(Math.random() * 4), fondo: Math.floor(Math.random() * 6), angulo: 0, catalogo: 0 }, hechas = [], quien = p.genero || (F.rubro === "mujer" ? "m" : F.rubro === "hombre" ? "h" : "mh");
    let elegida = null, cerrada = false, quedan = 1;
    return new Promise((ok) => {
      const nueva = el("img", { alt: "", hidden: true }), espera = el("i", { textContent: "Elegí abajo qué foto querés" }), nota = el("p", { className: "nota", attr: { role: "status" } }), tira = el("div", { className: "tira", hidden: true });
      const ver1 = (h) => { elegida = h; nueva.src = h.url; nueva.hidden = false; espera.hidden = true; listas(); [...tira.children].forEach((x, i) => x.setAttribute("aria-pressed", String(hechas[i] === h))); };
      const libres = (si) => { catalogo.disabled = persona.disabled = fondo.disabled = angulo.disabled = !si || !quedan; };
      const hacer = async (con) => {
        usar.disabled = suma.disabled = true; libres(false); nueva.hidden = true; espera.hidden = false; espera.className = "hueso"; espera.textContent = "Haciendo la foto…"; nota.textContent = "";
        try {
          const r = await pedir(`escena?${new URLSearchParams({ con, n: van[con]++, zona: p.zona || ADIVINA.find(([, x]) => x.test(p.nombre))?.[0] || { botas: "calzado", calzado: "calzado", carteras: "extra", joyas: "extra", relojes: "extra", lentes: "extra", perfumes: "extra" }[F.rubro] || "arriba", quien })}`, { method: "POST", body: chica }), b = await r.blob(), h = { con, img: await createImageBitmap(b), url: URL.createObjectURL(b) };
          if (cerrada) return URL.revokeObjectURL(h.url);
          quedan = Number(r.headers.get("X-Quedan")); hechas.push(h);
          tira.append(el("button", { type: "button", attr: { "aria-label": `Variante ${hechas.length}` }, on: { click: () => ver1(h) } }, el("img", { src: h.url, alt: "" }))); tira.hidden = hechas.length < 2; ver1(h);
          nota.textContent = `Tocá cada una para verla en grande: la IA puede cambiar letras, hebillas o costuras. ${quedan ? `Te ${quedan === 1 ? "queda 1 foto" : `quedan ${quedan} fotos`} hoy.` : "Era la última de hoy."}`;
        } catch (e) { if (cerrada) return; if (elegida) ver1(elegida); else { espera.className = ""; espera.textContent = "No salió"; } nota.textContent = e.message; }
        libres(true);
      };
      const MAS = 5, listas = () => { const h = elegida, llena = (p.mas ?? []).length >= MAS; usar.disabled = !h; suma.disabled = !h || !!h.sumada || llena; suma.textContent = h?.sumada ? "Ya está sumada" : llena ? `Ya tiene ${MAS} fotos más` : "Sumar a las fotos del producto"; };
      const suma = boton("Sumar a las fotos del producto", async () => {
        const h = elegida; usar.disabled = suma.disabled = true; libres(false);
        try { const f = h.foto ??= await subir(await achicar(h.img, null)); p.mas = [...(p.mas ?? []), f]; h.sumada = true; guardar(); avisar("Sumada a las fotos del producto"); } catch (e) { avisar(e.message, true); }
        libres(true); listas();
      }, "b2");;
      const usar = boton("Usar esta foto", async () => {
        usar.disabled = suma.disabled = true; libres(false);
        try { const foto = elegida.foto ?? await subir(await achicar(elegida.img, null)); if (elegida.con !== "catalogo") p.mas = [de, ...(p.mas ?? []).filter((f) => f !== foto && f !== de)].slice(0, MAS); const real = p.real || { foto: p.foto, original: p.original ?? "", sinFondo: !!p.sinFondo, tono: p.tono ?? "", cortado: p.cortado, vista: p.vista }; Object.assign(p, { foto, real, original: "", sinFondo: false, tono: "", cortado: undefined, vista: elegida.con === "catalogo" ? undefined : "entera" });
          // La de catálogo va sin fondo. Si el recorte falla, queda la foto con fondo y se puede quitar después.
          if (elegida.con === "catalogo") { usar.textContent = "Quitando el fondo…"; await quitarFondo(p).catch((e) => avisar(e.message, true)); }
          d.usada = true; d.close(); } catch (e) { avisar(e.message, true); usar.textContent = "Usar esta foto"; libres(true); listas(); }
      }, "b1"), persona = boton("Persona", () => hacer("persona"), "b2"), fondo = boton("Fondo", () => hacer("fondo"), "b2"), angulo = boton("Ángulo", () => hacer("angulo"), "b2"), catalogo = boton("Otra de catálogo", () => hacer("catalogo"), "b2");
      // Recorta la foto real, sin volver a dibujarla: sirve si la IA cambió algo o si ya se usaron las de hoy.
      const solo = boton("Solo quitar el fondo", async () => {
        solo.disabled = usar.disabled = suma.disabled = true; libres(false); solo.textContent = "Quitando el fondo…";
        try { if (p.real) Object.assign(p, { vista: undefined }, p.real, { real: null }); if (!p.sinFondo) await quitarFondo(p); d.usada = true; d.close(); } catch (e) { avisar(e.message, true); solo.disabled = false; solo.textContent = "Solo quitar el fondo"; libres(true); listas(); }
      }, "b2");
      listas();
      // Ni ropa de niños ni ropa interior o de baño: ahí solo se cambia el fondo.
      const sinPersona = F.rubro === "infantil" || /niñ|beb[eé]|infantil|bikini|malla|lencer|corpi|bombacha|b[oó]xer|tanga|interior/i.test(p.nombre);
      const figura = (texto, ...fotos) => el("button", { type: "button", className: "foto", attr: { "aria-label": `${texto}: ver en grande o volver a las dos` }, on: { click: () => { par.classList.toggle("una"); par.querySelectorAll(".foto").forEach((f) => f.classList.toggle("si", f.contains(fotos.at(-1)))); } } }, ...fotos, el("span", { textContent: texto }));
      const par = el("div", { className: "par" }, figura("La real", el("img", { src: src(de), alt: "" })), figura("Con IA", espera, nueva));
      const d = hoja("escena", el("h2", { textContent: "Lista para catálogo" }), par, tira, nota, usar, !(base.sinFondo && !base.original) && solo,
        el("details", {}, el("summary", {}, "Otras fotos con IA", icono("sigue")), el("div", { className: "otras" }, catalogo, !esProbador() && angulo, !esProbador() && !sinPersona && persona, !esProbador() && fondo, !esProbador() && suma)));
      d.addEventListener("close", () => { cerrada = true; hechas.forEach((h) => URL.revokeObjectURL(h.url)); ok(!!d.usada); });
      hacer("catalogo");
    });
  }
  /** Una foto con varios productos: queda un producto por cada uno. */
  async function separar(p) {
    const img = await abrirSubida(p.original || p.foto), cajas = (await ubicar(img)).slice(0, 25 - F.productos.length);
    if (cajas.length < 2) throw new Error("Encontré un solo producto en esa foto. Si hay más, usá «Recortar».");
    const nuevos = [];
    for (const c of cajas) nuevos.push({ foto: await subir(await achicar(img, juntar([c], 0.02))), sinFondo: false, nombre: "", precio: p.precio, ejemplo: p.ejemplo, talles: p.talles });
    F.productos.splice(F.productos.indexOf(p), 1, ...nuevos); guardar(); ver();
    if (!sinNombres) nuevos.forEach(ponerNombre);
    avisar(`Listo: ${nuevos.length} productos`);
  }
  async function enviar() {
    if (subiendo) return;
    if (F.nombre.trim().length < 2) return avisar("Falta el nombre de la tienda: volvé al primer paso.", true);
    if (F.productos.length < 3) return avisar("Subí al menos 3 fotos de productos.", true);
    const sin = F.productos.findIndex((p) => !(Number(p.precio) > 0));
    if (sin >= 0) { avisar("Faltan precios. Tocá «Completar lo que falta».", true); return completar.scrollIntoView({ block: "center", behavior: quieto.matches ? "auto" : "smooth" }); }
    if (F.lima) {
      const cambios = cambiosLima(), n = Object.keys(cambios).length;
      if (!(await confirmar("¿Publicar los cambios?", `${n === 1 ? "Queda 1 producto distinto" : `Quedan ${n} productos distintos`} de la original. El bot manda Casa Lima: desde ahora la ven así.`, "Publicar"))) return;
      crear.disabled = true; decir("Guardando…");
      try { await api("lima", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ cambios }) }); memoria = null; tirar(); salir(() => { lista("vuelve"); avisar("Casa Lima actualizada"); }); }
      catch (e) { avisar(e.message, true); crear.disabled = false; decir("Guardar cambios"); }
      return;
    }
    if (F.muestra && !(await confirmar("¿Publicar los cambios?", `El bot manda esta demo a las tiendas de ${F.bot}. Desde ahora la ven así.`, "Publicar"))) return;
    crear.disabled = true;
    try {
      if (nombrando.size) { decir("Poniendo nombres…"); await Promise.allSettled([...nombrando.values()]); }
      const enteras = esProbador() ? [] : rotan().filter((p) => vistaDe(p) === "entera");
      // Si una no se puede preparar, ese producto rota como antes.
      if (enteras.length) { decir("Preparando las fotos que rotan…"); await Promise.all(enteras.map((p) => armarEscena(p).catch(() => { p.escena = ""; }))); guardar(); }
      decir("Guardando…");
      const og = await imagenLink();
      const r = await api("demo", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...F, og, datos: F.datos.split(","), productos: F.productos.map((p) => ({ ...p, zona: zonaDe(p), escena: enteras.includes(p) ? p.escena : "" })) }) });
      const hecha = F, nueva = !F.slug;
      if (nueva && F.cuenta) await anotarDemo(F.cuenta, r.slug);
      tirar(); salir(() => creada(r, hecha, nueva));
    } catch (e) { avisar(e.message, true); crear.disabled = false; decir(F.slug ? "Guardar cambios" : "Crear demo"); }
  }
  alSubir = () => { crear.disabled = subiendo > 0; decir(subiendo ? `Subiendo ${subiendo} ${subiendo === 1 ? "foto" : "fotos"}…` : F.slug ? "Guardar cambios" : "Crear demo"); ver(); };
  // Demos hechas antes de esto: se mira una vez si el recorte quedó cortado.
  for (const p of esProbador() ? [] : F.productos) if (p.sinFondo && p.original && p.cortado === undefined) abrirSubida(p.foto).then((i) => { p.cortado = quedoCortado(i, { vieja: true }); guardar(); }).catch(() => {});
  // Capturas que quedaron con las franjas negras.
  for (const p of F.productos) if (!p.sinFondo) sacarBarras(p).then((si) => { if (si) { guardar(); ver(); } });
  alSubir(); marco(sentido, F.lima ? 1 : 3, F.lima ? "Casa Lima" : "Los productos", crear, cuenta, generos, franja, completar, grilla, sumar, mas);
}
function creada({ link }, hecha, nueva) {
  memoria = null; navigator.vibrate?.([15, 60, 25]);
  F = hecha; if (!F.portada) F.portada = F.productos[0].foto; const v = previa(true); F = null;
  mostrar("va", el("div", { className: "hecha" }, el("h1", { textContent: nueva ? "Demo lista" : "Cambios guardados" }), v, el("p", { className: "link", textContent: link.replace("https://", "") }), el("p", { className: "ayuda", textContent: "Revisala antes de mandarla. Los precios se muestran como ejemplo." }), el("div", { className: "par" }, el("a", { className: "b2", href: `${link}#yo`, target: "_blank" }, icono("ver"), "Ver"), boton("Mis demos", () => lista("vuelve")))), el("div", { className: "dedo" }, tecla("copiar", "Copiar link", () => copiar(link), "b1 grande")));
}

/* ---- Prospectos: cuentas contactadas y sus métricas ---- */
const ESTADOS = ["Por contactar", "Pregunta hecha", "Contactado", "Respondió", "Demo enviada", "Precio enviado", "Cerrado", "Descartado"];
/** Hoy es el inicio; lo demás son subpáginas, así el botón atrás vuelve al inicio. */
const PANTALLAS = () => ({ prospectos, clientes, demos: lista, publicar, analisis });
function secciones(actual) {
  const ir_ = (id) => {
    if (id === actual) return;
    if (id === "hoy") return history.back();
    history[history.state?.vista ? "replaceState" : "pushState"]({ paso: 0, vista: id }, "");
    PANTALLAS()[id]("va");
  };
  return el("nav", { className: "secciones" }, ...[["hoy", "Hoy"], ["prospectos", "Prospectos"], ["clientes", "Clientes"], ["demos", "Demos"], ["publicar", "Publicar"]].map(([id, t]) => el("button", { type: "button", attr: { "aria-current": id === actual ? "page" : "false" }, on: { click: () => ir_(id) } }, icono(`ir-${id}`), t)));
}
const cerrada = (p) => p.estado === "Cerrado" || p.estado === "Descartado" || p.estado === "Por contactar";
const teToca = (p) => !cerrada(p) && p.quien === "ellos";
const seguir = (p) => !cerrada(p) && !p.visto && !(p.proximo > Date.now()) && p.quien === "yo" && Date.now() - p.ultimo > 3 * DIA;
/** Puntaje para ordenar: primero quien espera respuesta y quien ya vio demo o precio. */
function puntaje(p) {
  if (p.estado === "Cerrado" || p.estado === "Descartado") return 0;
  const base = { "Precio enviado": 60, "Demo enviada": 50, "Respondió": 30, Contactado: 10, "Pregunta hecha": 10, "Por contactar": 5 }[p.estado] ?? 0;
  // Quien dejó en visto baja al fondo, salvo que la marques como importante.
  return (p.destacado ? 100 : 0) + (p.visto ? 2 : (teToca(p) ? 60 : 0) + base);
}
let fichas = null;
/** Lo que está elegido en Prospectos: el paso, la ciudad y el rubro. */
let hito = "", dentro = {};
/** Lo que pasó hasta hoy, aunque después la cuenta haya cambiado de etapa o la hayas descartado. Mismas cuentas que en Análisis. */
const propuse = (p) => p.empezo === "yo" && !!p.propuesta;
const HITOS = { "Por contactar": (p) => p.estado === "Por contactar", Propuestas: propuse, Respondieron: (p) => propuse(p) && !!p.respondio, "Demo enviada": (p) => propuse(p) && !!(p.demoEnviada || p.precio), "Precio enviado": (p) => propuse(p) && !!p.precio, Ventas: (p) => p.estado === "Cerrado", Descartadas: (p) => p.estado === "Descartado" };
const ORDEN = (a, b) => puntaje(b) - puntaje(a) || (b.ultimo || 0) - (a.ultimo || 0) || (b.seguidores || 0) - (a.seguidores || 0);
/* ---- Piezas vivas del CRM: el pico de Hoy, el mapa de cuentas y las cartas. Dibujan solo mientras algo se mueve. ---- */
const suave = (x) => { const t = Math.min(1, Math.max(0, x)); return 1 - (1 - t) ** 3; };
/** Corre `paso_(dt)` en cada cuadro hasta que devuelva false o el lienzo salga de la pantalla. */
function motor(nodo, paso_) {
  let raf = 0, antes = 0;
  const cuadro = (ahora) => { raf = 0; const dt = Math.min(0.05, (ahora - antes) / 1000 || 0.016); antes = ahora; if (nodo.isConnected && paso_(dt)) raf = requestAnimationFrame(cuadro); };
  return () => { if (!raf) { antes = performance.now(); raf = requestAnimationFrame(cuadro); } };
}
/** Ajusta el lienzo a su tamaño en pantalla y devuelve su contexto en píxeles de CSS. */
function medir(c) {
  const k = Math.min(devicePixelRatio || 1, 2), w = c.clientWidth, h = c.clientHeight;
  if (c.width !== Math.round(w * k) || c.height !== Math.round(h * k)) { c.width = Math.round(w * k); c.height = Math.round(h * k); }
  const x = c.getContext("2d"); x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, w, h);
  return { x, w, h };
}
const NARANJA = "#ff5c1a";
/** Reparte `n` puntos parejos sobre una esfera. */
const enEsfera = (i, n) => { const y = 1 - (2 * (i + 0.5)) / n, r = Math.sqrt(1 - y * y), a = i * 2.39996; return [Math.cos(a) * r, y, Math.sin(a) * r]; };
/** Giro en matriz 3x3, por columnas: primero alrededor de Y, después de X y de Z. */
function giro(y, x, z = 0) {
  const [cy, sy, cx, sx, cz, sz] = [Math.cos(y), Math.sin(y), Math.cos(x), Math.sin(x), Math.cos(z), Math.sin(z)], col = (a, b, c) => { const p = cy * a + sy * c, q = -sy * a + cy * c, r = cx * b - sx * q, t = sx * b + cx * q; return [cz * p - sz * r, sz * p + cz * r, t]; };
  return [...col(1, 0, 0), ...col(0, 1, 0), ...col(0, 0, 1)];
}
const por = (m, [x, y, z]) => [m[0] * x + m[3] * y + m[6] * z, m[1] * x + m[4] * y + m[7] * z, m[2] * x + m[5] * y + m[8] * z];
const alReves = (m, [x, y, z]) => [m[0] * x + m[1] * y + m[2] * z, m[3] * x + m[4] * y + m[5] * z, m[6] * x + m[7] * y + m[8] * z];
const VERTICE = `attribute vec4 a;attribute vec3 b;uniform mat3 m,o;uniform vec2 centro,pant;uniform float r,k,t,onda,nace;uniform vec3 golpe;varying vec3 v;
void main(){vec3 p=a.xyz;float luz=b.y,tam=b.x;bool orbita=a.w>1.5;
if(!orbita){float n=sin(p.x*4.+t*.9)*sin(p.y*5.-t*.7)*sin(p.z*4.+t*.5),d=acos(clamp(dot(p,golpe),-1.,1.)),g=exp(-pow((d-onda*2.4)*4.,2.))*max(0.,1.-onda*.75);p*=1.+n*.07+g*.24+(1.-nace)*(.5+b.z*1.4);luz+=g*.7;tam*=1.+g*.7;p=m*p;}else{p=o*p*(1.+(1.-nace)*.5);if(a.w>3.5)tam*=1.+.22*sin(t*4.);}
float s=3.4/(3.4-p.z),frente=smoothstep(-1.15,.9,p.z);if(orbita&&p.z<0.&&length(p.xy)<1.)luz*=.3;if(a.w>.5&&a.w<1.5&&b.z>.5)tam*=1.+.25*sin(t*3.+p.x*9.);
vec2 q=centro+vec2(p.x,-p.y)*r*s;gl_Position=vec4(q.x/pant.x*2.-1.,1.-q.y/pant.y*2.,0.,1.);gl_PointSize=max(1.,tam*s*k*mix(.62,1.,frente));v=vec3(clamp(luz,0.,1.)*mix(orbita?.45:.16,1.,frente)*nace,a.w,frente);}`;
const TRAZO = `precision mediump float;varying vec3 v;void main(){vec2 c=gl_PointCoord*2.-1.;float d=length(c),f=1.-smoothstep(.72,1.,d);if(v.y>2.5&&v.y<3.5)f*=smoothstep(.42,.6,d)*.9+.12;vec3 col=mix(vec3(1.,.8,.68),vec3(1.),clamp(.75-c.y*.45-c.x*.25,0.,1.));f*=v.x;gl_FragColor=vec4(col*f,f);}`;
let cabecera = null;
/** Cabecera de Hoy: una esfera hecha con tus tiendas. Cada punto grande es una cuenta (más brillante si ya le escribiste) y la órbita es la meta del día: un punto por mensaje. Se gira con el dedo. Se crea una sola vez. */
function esfera(alTocar) {
  if (cabecera) { cabecera.alTocar = alTocar; cabecera.seguir(); return cabecera; }
  const c = el("canvas", { attr: { "aria-hidden": "true" } }), num = el("b"), de = el("span");
  const nodo = el("section", { className: "orbe" }, c, el("h1", { textContent: "Hoy" }), el("div", { className: "orbe-cifra" }, num, de), boton("Respondieron", () => nodo.alTocar(), "orbe-boton"));
  nodo.alTocar = alTocar; cabecera = nodo;
  const gl = c.getContext("webgl", { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: "low-power" });
  let hechas = 0, total = 0, cuenta = 0, demora = 0, t = 0, onda = 9, nace = quieto.matches ? 1 : 0, gy = 0.4, gx = 0.25, vy = 0.28, vx = 0, agarre = null, golpe = [1, 0, 0], sueño = 0, puntos = 0, aire = 0, K = 1, W = 0, H = 0;
  const u = {}, FINOS = 2400, PISTA = 200;
  let va, vb;
  if (gl) {
    const pieza = (tipo, src) => { const s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s); return s; }, p = gl.createProgram();
    gl.attachShader(p, pieza(gl.VERTEX_SHADER, VERTICE)); gl.attachShader(p, pieza(gl.FRAGMENT_SHADER, TRAZO)); gl.linkProgram(p); gl.useProgram(p);
    for (const k of ["m", "o", "centro", "pant", "r", "k", "t", "onda", "nace", "golpe"]) u[k] = gl.getUniformLocation(p, k);
    va = gl.createBuffer(); vb = gl.createBuffer();
    for (const [b, nombre, n] of [[va, "a", 4], [vb, "b", 3]]) { const l = gl.getAttribLocation(p, nombre); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 0, 0); }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);
  }
  const RADIO = 1.42, lugar = (i) => { const a = (i / Math.max(total, 1)) * Math.PI * 2 - 0.6; return [Math.cos(a) * RADIO, 0, Math.sin(a) * RADIO]; };
  // La órbita avanza una muesca por mensaje: lo que sigue queda siempre al frente.
  let muesca = -2.2; const frente = () => ((hechas - aire) / Math.max(total, 1)) * Math.PI * 2 - 0.6 - Math.PI / 2;
  const orbita = () => giro(muesca, 0.42 + gx * 0.35, -0.42), esferaM = () => giro(gy, gx);
  const medidas = () => { const r = Math.min(H * 0.36, W * 0.26); return { r, x: W - r * 1.28, y: H * 0.49 }; };
  const armar = () => {
    if (!gl) return; const a = [], b = [], l = fichas ?? [];
    for (let i = 0; i < FINOS; i++) { a.push(...enEsfera(i, FINOS), 0); b.push(1.5, 0.5, (i * 0.618) % 1); }
    l.forEach((p, i) => { const activa = ["Respondió", "Demo enviada", "Precio enviado", "Cerrado"].includes(p.estado); a.push(...enEsfera(i, l.length).map((x) => x * 1.03), 1); b.push(activa ? 7.5 : p.contacto ? 5.6 : 3.4, p.estado === "Descartado" ? 0.25 : activa || p.contacto ? 1 : 0.72, activa ? 0.9 : 0.3); });
    for (let i = 0; i < PISTA; i++) { const g = (i / PISTA) * Math.PI * 2; a.push(Math.cos(g) * RADIO, 0, Math.sin(g) * RADIO, 2); b.push(1.4, 0.75, 0); }
    for (let i = 0; i < total; i++) { const listo = i < hechas - aire; a.push(...lugar(i), listo ? 2.2 : i === hechas - aire ? 4 : 3); b.push(listo ? 9 : 7, listo ? 1 : 0.95, 0); }
    puntos = a.length / 4; gl.bindBuffer(gl.ARRAY_BUFFER, va); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(a), gl.DYNAMIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(b), gl.DYNAMIC_DRAW);
  };
  const arrancar = motor(c, (dt) => {
    if (!W) return false; t += dt; sueño += dt; onda += dt; nace = Math.min(1, nace + dt / 1.1);
    if (demora > 0) { demora -= dt; if (demora <= 0) { const q = por(orbita(), lugar(hechas - 1)), n = Math.hypot(...q); golpe = alReves(esferaM(), q.map((x) => x / n)); onda = 0; vy += 2.6; aire = 0; armar(); } }
    muesca += (frente() - muesca) * (1 - Math.exp(-dt * 3.2)); const meta = hechas - aire; cuenta += (meta - cuenta) * (1 - Math.exp(-dt * 10)); if (Math.abs(meta - cuenta) < 0.02) cuenta = meta; num.textContent = Math.round(cuenta);
    // Suelta: sigue con el envión y vuelve de a poco a su giro. Sin que nadie la toque, se duerme para no gastar batería.
    if (!agarre) { const crucero = sueño > 22 ? 0 : 0.28; gy += vy * dt; gx += vx * dt + (0.25 - gx) * (1 - Math.exp(-dt * 1.4)); vy += (crucero - vy) * (1 - Math.exp(-dt * 1.7)); vx *= Math.exp(-dt * 4); }
    if (gl) {
      const { r, x, y } = medidas(), e = suave(nace); gl.viewport(0, 0, c.width, c.height); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniformMatrix3fv(u.m, false, esferaM()); gl.uniformMatrix3fv(u.o, false, orbita()); gl.uniform2f(u.centro, x, y); gl.uniform2f(u.pant, W, H); gl.uniform1f(u.r, r); gl.uniform1f(u.k, K); gl.uniform1f(u.t, t); gl.uniform1f(u.onda, onda); gl.uniform1f(u.nace, e); gl.uniform3fv(u.golpe, golpe); gl.drawArrays(gl.POINTS, 0, puntos);
    }
    return !quieto.matches && (sueño < 24 || Math.abs(vy) > 0.004) && visible || demora > 0 || cuenta !== meta;
  });
  let visible = true; new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) arrancar(); }).observe(c);
  new ResizeObserver(() => { K = Math.min(devicePixelRatio || 1, 2); W = c.clientWidth; H = c.clientHeight; c.width = Math.round(W * K); c.height = Math.round(H * K); arrancar(); }).observe(c);
  c.addEventListener("webglcontextlost", () => { cabecera = null; });
  nodo.addEventListener("pointerdown", (e) => { if (agarre || e.target.closest("button")) return; agarre = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp }; vy = vx = 0; sueño = 0; nodo.setPointerCapture(e.pointerId); arrancar(); });
  nodo.addEventListener("pointermove", (e) => { if (e.pointerId !== agarre?.id) return; const r = medidas().r, dx = (e.clientX - agarre.x) / r, dy = (e.clientY - agarre.y) / r, s = Math.max(0.004, (e.timeStamp - agarre.t) / 1000); gy += dx; gx = Math.max(-1.1, Math.min(1.1, gx + dy)); vy = Math.max(-9, Math.min(9, vy * 0.4 + (dx / s) * 0.6)); vx = Math.max(-4, Math.min(4, dy / s)) * 0.5; agarre = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp }; sueño = 0; arrancar(); });
  for (const k of ["pointerup", "pointercancel"]) nodo.addEventListener(k, (e) => { if (e.pointerId === agarre?.id) { if (e.timeStamp - agarre.t > 90) vy = vx = 0; agarre = null; arrancar(); } });
  /** Dónde va a acoplarse el próximo mensaje, en la pantalla. */
  nodo.destino = () => { const r = c.getBoundingClientRect(), { r: R, x, y } = medidas(), q = por(orbita(), lugar(hechas)), s = 3.4 / (3.4 - q[2]); return { x: r.left + x + q[0] * R * s, y: r.top + scrollY + y - q[1] * R * s }; };
  nodo.llega = () => { if (!quieto.matches) { demora = 0.6; aire = 1; } };
  nodo.poner = (h, n) => { hechas = h; total = n; de.textContent = n ? `de ${n}` : ""; sueño = 0; if (!cuenta && !aire) cuenta = 0; armar(); arrancar(); };
  nodo.seguir = () => { sueño = 0; requestAnimationFrame(arrancar); };
  armar(); return nodo;
}


/** Cuánto asomó la carta de atrás al irse la de adelante: la nueva arranca desde ahí y no salta. */
let asomada = 0;
const POSE = (k) => `translateY(${(1 - k) * 1.1}rem) scale(${0.9 + 0.1 * k})`;
function copiar(carta) {
  const r = carta.getBoundingClientRect(), copia = carta.cloneNode(true);
  copia.querySelectorAll("textarea").forEach((t, i) => { t.value = carta.querySelectorAll("textarea")[i].value; });
  Object.assign(copia.style, { position: "fixed", left: 0, top: 0, width: `${carta.offsetWidth}px`, height: `${carta.offsetHeight}px`, margin: 0, zIndex: 9, pointerEvents: "none", animation: "none", transition: "none" });
  copia.inert = true; document.body.append(copia); return { copia, r, w: carta.offsetWidth, h: carta.offsetHeight };
}
/** Deja una copia de la carta saliendo por el costado, a la velocidad que traía el dedo. */
function volar(carta, sentido, x = 0, v = 0) {
  if (quieto.matches || !carta?.isConnected) return;
  const caja = carta.parentElement.getBoundingClientRect(), { copia } = copiar(carta), fin = sentido * (innerWidth + 60), en = (d) => `translate(${caja.left + d}px,${caja.top}px) perspective(900px) rotateY(${d / 13}deg)`;
  const ms = Math.min(420, Math.max(170, Math.abs(fin - x) / Math.max(Math.abs(v), 1.1)));
  copia.animate([{ transform: en(x) }, { transform: en(fin) }], { duration: ms, easing: "cubic-bezier(.23,.6,.5,1)" }).finished.finally(() => copia.remove());
}
/** El mensaje enviado se achica hasta ser un punto y cae sobre el día de hoy en la curva. */
function aterrizar(carta, cima) {
  if (quieto.matches || !carta?.isConnected) return;
  const { copia, r, w, h } = copiar(carta.querySelector(".globo") ?? carta), d = cima.destino(), x = r.left, y = r.top, k = 20;
  const tinta = el("i", { className: "tinta" }), caja = el("div", { className: "gota" }); caja.style.cssText = copia.style.cssText; copia.style.cssText = `width:${w}px;height:${h}px;margin:0`; copia.replaceWith(caja); caja.append(copia, tinta); caja.style.transformOrigin = "0 0"; caja.style.overflow = "hidden";
  const en = (px, py, ex, ey) => `translate(${px}px,${py}px) scale(${ex},${ey})`;
  tinta.animate([{ opacity: 0, background: NARANJA }, { opacity: 1, background: NARANJA, offset: 0.27 }, { opacity: 1, background: NARANJA, offset: 0.45 }, { opacity: 1, background: "#fff", offset: 0.65 }, { opacity: 1, background: "#fff" }], { duration: 620, fill: "forwards" });
  caja.animate([{ transform: en(x, y, 1, 1), borderRadius: "1.8rem", easing: "cubic-bezier(.32,.72,0,1)" }, { transform: en(x + w / 2 - k / 2, y + h * 0.2, k / w, k / h), borderRadius: "50%", offset: 0.5, easing: "cubic-bezier(.5,0,.3,1)" }, { transform: en(d.x - k / 2, d.y - k / 2, k / w, k / h), borderRadius: "50%" }], { duration: 620 }).finished.finally(() => { caja.remove(); navigator.vibrate?.(12); });
}
/** La carta es el dedo mientras se arrastra. Al soltar, sigue con la velocidad que traía. */
function arrastrar(carta, detras, izquierda, derecha) {
  let id = null, x0 = 0, y0 = 0, dx = 0, va = false, rastro = [], raf = 0;
  const poner = (x) => { dx = x; carta.style.transform = x ? `perspective(900px) translateX(${x}px) rotateY(${x / 13}deg)` : ""; asomada = Math.min(1, Math.abs(x) / 150); if (detras) { detras.style.transform = POSE(asomada); detras.style.opacity = asomada; } carta.dataset.va = Math.abs(x) < 24 ? "" : x < 0 ? "salta" : "pasa"; };
  const volver = (v) => {
    if (quieto.matches) return poner(0); let x = dx, antes = performance.now();
    const cuadro = (t) => { const dt = Math.min(0.032, (t - antes) / 1000); antes = t; v += (-320 * x - 27 * v) * dt; x += v * dt; if (Math.abs(x) < 0.4 && Math.abs(v) < 8) { raf = 0; return poner(0); } poner(x); raf = requestAnimationFrame(cuadro); };
    raf = requestAnimationFrame(cuadro);
  };
  const soltar = (e) => {
    if (e.pointerId !== id) return; id = null; if (!va) return;
    const a = rastro.find((q) => e.timeStamp - q.t < 90) ?? rastro.at(-1), v = (e.clientX - a.x) / Math.max(1, e.timeStamp - a.t);
    const sale = e.type === "pointerup" && Math.sign(v || dx) === Math.sign(dx) && (Math.abs(dx) > 120 || (Math.abs(v) > 0.45 && Math.abs(dx) > 24));
    if (sale && dx < 0) izquierda(dx, v); else { volver(v * 1000); if (sale) derecha(); }
  };
  carta.addEventListener("pointerdown", (e) => { if (id !== null || e.button || (e.target === document.activeElement && e.target.matches("textarea,input"))) return; cancelAnimationFrame(raf); raf = 0; id = e.pointerId; x0 = e.clientX - dx; y0 = e.clientY; va = false; rastro = [{ x: e.clientX, t: e.timeStamp }]; });
  carta.addEventListener("pointermove", (e) => {
    if (e.pointerId !== id) return; const x = e.clientX - x0;
    if (!va) { if (Math.abs(e.clientY - y0) > 10) { id = null; if (dx) volver(0); return; } if (Math.abs(x - dx) < 8) return; va = true; x0 += Math.sign(x - dx) * 8; carta.setPointerCapture(id); }
    rastro.push({ x: e.clientX, t: e.timeStamp }); if (rastro.length > 12) rastro.shift(); poner(e.clientX - x0);
  });
  carta.addEventListener("pointerup", soltar); carta.addEventListener("pointercancel", soltar);
  // Un arrastre que termina sobre un botón no lo toca.
  carta.addEventListener("click", (e) => { if (va) { e.preventDefault(); e.stopPropagation(); va = false; } }, true);
}

/* ---- Hoy: a quién le toca, con el mensaje listo. Instagram no deja enviar el primero desde afuera: se copia y se abre el chat. ---- */
const TOPE_NUEVAS = 10;
const medianoche = () => new Date().setHours(0, 0, 0, 0);
const enLa = (dias) => { const f = new Date(); f.setDate(f.getDate() + dias); return f.setHours(9, 0, 0, 0); };
/** Estas necesitan que las mires antes: van al final y nunca se cuelan solas entre las primeras. */
const conDudas = (p) => /originalidad|revisar antes|ya tiene web|parece relacionada|dudosa|mismo negocio|confirmá (el|que sea tu) rubro/i.test(`${p.nota ?? ""} ${p.aviso ?? ""}`);
const NEGOCIO = { Calzado: "calzado", Carteras: "carteras y accesorios", Joyería: "joyería", Relojería: "relojería", Perfumería: "perfumería" };
const sinRubro = (p) => !p.rubro || p.rubro === "Por confirmar";
/** Cómo se nombra el rubro en un mensaje; "" si todavía no se sabe. Igual que en demos/src/bot.js. */
const negocio = (p) => (sinRubro(p) ? "" : NEGOCIO[p.rubro] ?? p.rubro.toLowerCase().replace(/\s*\(.*?\)/g, ""));
const VENDEN = ["Indumentaria", "Calzado", "Carteras", "Joyería", "Relojería", "Lentes", "Perfumería"];
const PISTAS = [["Lentes", /lentes|optica|sunglass/], ["Calzado", /zapa|calza|shoes|sneaker|champion|botas|botin/], ["Relojería", /reloj|watch/], ["Joyería", /joya|joyer|plata|anillo|aros/], ["Perfumería", /perfum|fragan/], ["Carteras", /cartera|bolso|mochila|accesorio/], ["Indumentaria", /indument|ropa|vestim|boutique|moda|fashion|remera|jean|lencer|camiseta/]];
/** Lo que sugieren el usuario, el nombre y la nota. Solo se marca: la elección la hace quien carga. */
const pista = (...t) => { const s = t.join(" ").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); return PISTAS.find(([, r]) => r.test(s))?.[0] ?? ""; };
/** Botones para decir qué vende una tienda. "Otro" deja escribirlo. */
function queVende(actual, elegir, sugerido = "") {
  const zona = el("div", { className: "que-vende" });
  const pintar = (otro) => {
    const libre = actual && !VENDEN.includes(actual);
    zona.replaceChildren(...[el("div", { className: "rubros", attr: { role: "group", "aria-label": "Qué vende" } }, ...VENDEN.map((r) => el("button", { type: "button", className: !actual && r === sugerido ? "sugerido" : "", textContent: r, attr: { "aria-pressed": String(r === actual) }, on: { click: () => { actual = r; pintar(); elegir(r); } } })), el("button", { type: "button", textContent: "Otro", attr: { "aria-pressed": String(!!(otro || libre)) }, on: { click: () => { pintar(true); zona.querySelector("input").focus(); } } })),
      (otro || libre) && el("input", { value: libre ? actual : "", maxLength: 40, placeholder: "Ejemplo: camisetas de fútbol", enterKeyHint: "done", attr: { "aria-label": "Qué vende, con tus palabras" }, on: { change: (e) => { const v = e.target.value.trim(); if (v) { actual = v; elegir(v); } } } }),
      !actual && sugerido && el("small", { textContent: `Por el nombre parece ${sugerido}. Confirmalo.` })].filter(Boolean));
  };
  zona.sugerir = (r) => { if (sugerido !== r) { sugerido = r; if (!actual && !zona.querySelector("input")) pintar(); } };
  pintar();
  return zona;
}
/** Bot de Instagram: si está conectado, si está prendido y qué tienda de muestra va con cada rubro. */
let bot = null;
const traerBot = () => api("bot").then((b) => { bot = b; }).catch(() => {});
const muestraDe = (p) => bot?.ejemplos?.[p.rubro];
/** Primero va la muestra de su rubro; la demo a medida, para quien ya la vio. */
const vaMuestra = (p) => !!(embudo?.bot && muestraDe(p) && p.bot !== "ejemplo" && !p.demo && !p.demoEnviada);
/** Instagram deja contestar desde acá hasta 24 horas después de su último mensaje. */
const conUnToque = (p) => !!(bot?.conectado && p.igsid && Date.now() - (p.entro || 0) < 23.5 * 3600000);
/** Completa el mensaje con los datos de esa cuenta. Lo que no se sabe se saca, no se inventa. */
function redactar(p, m) {
  const f = new Date(); f.setDate(f.getDate() + (f.getDay() === 5 ? 3 : 2));
  const mes = new Date(); mes.setMonth(mes.getMonth() + (mes.getDate() > 20 ? 2 : 1), 1);
  const rubro = negocio(p);
  // Sin rubro o sin tienda de muestra de ese rubro, no se promete una.
  let s = m.replaceAll("ejemplo de tienda de [rubro]", rubro && (!bot?.ejemplos || muestraDe(p)) ? `ejemplo de tienda de ${rubro}` : "ejemplo de tienda online").replaceAll("una de ejemplo de [rubro]", rubro && (!bot?.ejemplos || muestraDe(p)) ? `una de ejemplo de ${rubro}` : "una de ejemplo").replaceAll("[nombre de la tienda]", p.nombre || p.cuenta).replaceAll("[detalle]", p.detalle || "").replaceAll("[rubro]", rubro || "productos")
    .replaceAll("[día]", f.toLocaleDateString("es-UY", { weekday: "long" })).replaceAll("[mes]", mes.toLocaleDateString("es-UY", { month: "long" }).toLowerCase());
  if (rubro && !/^(indumentaria|calzado)/.test(rubro)) s = s.replace("stock, talles y cobro", "stock y cobro").replace("fotos, stock y talles", "fotos y stock");
  // El precio cierra según lo que ya vio de su muestra (igual que en demos/src/bot.js).
  const conMuestra = "Te preparo gratis una muestra con tu marca antes de que pagues nada. ¿Te interesa?";
  if (p.dichas?.includes("incluye") && s.includes(conMuestra)) s = s.replace(/^[^$\n]*\n+/, "");
  if (p.demoEnviada) s = s.replace(conMuestra, "¿Avanzamos?"); else if (p.dichas?.includes("muestra")) s = s.replace(conMuestra, "La muestra con tu marca la ves antes de pagar.");
  if (p.demo) s = s.replace("(link de la demo)", `${SITIO}/${p.demo}`);
  if (muestraDe(p)) s = s.replace("(link del ejemplo)", `${SITIO}/${muestraDe(p)}`);
  return s.replace(/ {2,}/g, " ").trim();
}
const PIDE = { arrancar: "Quiere arrancar", muestra: "Quiere su demo", tienda: "Escribió TIENDA" };
const finDeHoy = () => new Date().setHours(24, 0, 0, 0);
/** Cuándo le toca el próximo seguimiento, o 0. Igual que en demos/src/avisos.js. */
function vence(p) {
  if (cerrada(p) || p.estado === "Pregunta hecha" || teToca(p)) return 0;
  const n = p.seguimientos || 0, sinRespuesta = p.estado === "Contactado" || p.dichas?.at(-1) === "pensar"; // quien quedó en verlo recibe uno solo, a los 3 días
  if (n >= (sinRespuesta ? 1 : 2) || !p.ultimo) return 0;
  return p.proximo || p.ultimo + (n ? 7 : sinRespuesta ? 3 : 2) * DIA;
}
/** Qué le toca a esta cuenta hoy, o nada. */
function tareaDe(p) {
  if (p.estado === "Por contactar") return p.proximo > Date.now() ? undefined : { p, tipo: "nueva", titulo: "Primer mensaje", msj: ["pasos", 0], cambio: { estado: "Contactado" } };
  if (teToca(p) && !(p.proximo > Date.now())) return { p, tipo: "contestar", titulo: PIDE[p.pide] ?? "Respondió" };
  const cuando = vence(p), dias = Math.floor((Date.now() - p.ultimo) / DIA);
  if (!cuando || cuando >= finDeHoy()) return;
  return { p, tipo: "seguir", cuando, titulo: `Seguimiento · último mensaje hace ${dias} ${dias === 1 ? "día" : "días"}`, msj: ["seguimientos", cualSeguimiento(p)], cambio: { seguimiento: true } };
}
/** Los seguimientos que vienen, por día. Al tocar uno se abre su ficha. */
function agenda(armar) {
  const hoy_ = finDeHoy(), van = fichas.map((p) => ({ p, cuando: vence(p) })).filter((x) => x.cuando >= hoy_).sort((a, b) => a.cuando - b.cuando);
  return [["Mañana", hoy_, hoy_ + DIA], ["Esta semana", hoy_ + DIA, hoy_ + 7 * DIA], ["Más adelante", hoy_ + 7 * DIA, Infinity]].flatMap(([t, a, b]) => {
    const l = van.filter((x) => x.cuando >= a && x.cuando < b);
    return l.length ? [el("h3", { textContent: `${t} · ${l.length}` }), el("div", { className: "cuentas" }, ...l.map(({ p, cuando }) => el("button", { type: "button", className: "cuenta-fila", on: { click: () => ficha(p, armar) } }, inicial(p), el("span", {}, el("b", { textContent: p.nombre || p.cuenta }), el("small", { textContent: [p.estado, p.ciudad].filter(Boolean).join(" · ") })), el("em", { textContent: dia(cuando) }))))] : [];
  });
}
/** Avisos en este celular: solo lo que necesita a una persona. Si el navegador no lo permite, no aparece. */
function llaveAviso() {
  const zona = el("div", { className: "llave", hidden: true });
  if (!("serviceWorker" in navigator && "PushManager" in window && "Notification" in window)) return zona;
  const enviar = (cuerpo) => api("avisos", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(cuerpo) });
  const pintar = (hay) => {
    const negado = Notification.permission === "denied";
    zona.hidden = false;
    zona.replaceChildren(el("div", {}, el("b", { textContent: "Avisos en este celular" }), el("small", { textContent: negado ? "Está bloqueado: permitilo en los ajustes del navegador" : "Si quieren arrancar, si responden y el bot no sigue, y a las 16:00 los seguimientos" })),
      el("button", { type: "button", className: "interruptor", disabled: negado, attr: { role: "switch", "aria-checked": String(!!hay), "aria-label": "Avisos en este celular" }, on: { click: async (e) => { e.currentTarget.disabled = true; await (hay ? apagar(hay) : prender_()).catch((err) => avisar(err.message, true)); mirar(); } } }));
  };
  const prender_ = async () => {
    if ((await Notification.requestPermission()) !== "granted") return avisar("Falta el permiso para mostrar avisos.", true);
    const reg = await navigator.serviceWorker.register("/panel/avisos.js", { scope: "/panel" }), { clave } = await api("avisos");
    await navigator.serviceWorker.ready;
    const s = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: Uint8Array.from(atob(clave.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)) }), { endpoint, keys } = s.toJSON();
    try { await enviar({ endpoint, ...keys }); avisar("Listo: se envió uno de prueba"); } catch (e) { await s.unsubscribe(); throw e; }
  };
  const apagar = async (s) => { await enviar({ endpoint: s.endpoint, quitar: true }); await s.unsubscribe(); avisar("Avisos apagados"); };
  const mirar = async () => pintar(await navigator.serviceWorker.getRegistration("/panel").then((r) => r?.pushManager.getSubscription()).catch(() => null));
  mirar();
  return zona;
}
const URGE = (p) => ({ arrancar: 2, muestra: 1 })[p.pide] ?? 0;
function tareas() {
  const todas = fichas.map(tareaDe).filter(Boolean), de = (t) => todas.filter((x) => x.tipo === t);
  const ayer = medianoche(), nuevasHoy = fichas.filter((p) => p.contacto >= ayer).length;
  const orden = (a, b) => (a.p.proximo || Infinity) - (b.p.proximo || Infinity) || conDudas(a.p) - conDudas(b.p) || puntaje(b.p) - puntaje(a.p) || (b.p.seguidores || 0) - (a.p.seguidores || 0);
  const nuevas = de("nueva").sort(orden), fijas = nuevas.filter((x) => x.p.proximo).length;
  return { nuevasHoy, lista: [...de("contestar").sort((a, b) => URGE(b.p) - URGE(a.p)), ...de("seguir").sort((a, b) => (b.cuando < ayer) - (a.cuando < ayer) || puntaje(b.p) - puntaje(a.p) || a.cuando - b.cuando), ...nuevas.slice(0, Math.max(fijas, TOPE_NUEVAS - nuevasHoy))], hechas: fichas.filter((p) => p.ultimo >= ayer && p.quien === "yo" && p.estado !== "Descartado").length };
}
const FALTA_LINK = /\(link (de la demo|del ejemplo)\)/;
/** Copia el mensaje y abre el chat en el mismo toque; al volver pregunta si se envió. */
function envio(p, leer, enviar, abierto, alAbrir) {
  const zona = el("div", { className: "envio" });
  const abrir = (texto, href, clase) => el("a", { className: clase, href, target: "_blank", rel: "noopener", on: { click: (e) => {
    const m = leer();
    if (FALTA_LINK.test(m)) { e.preventDefault(); return avisar("Falta el link: elegí su demo primero.", true); }
    if (href.startsWith("https://wa.me")) e.currentTarget.href = `${href}?text=${encodeURIComponent(m)}`;
    else navigator.clipboard.writeText(m).catch(() => avisar("No se pudo copiar. Mantené apretado el texto.", true));
    // Con el texto exacto, el panel reconoce el mensaje cuando sale y lo anota solo.
    if (!href.startsWith("https://wa.me")) api("prospecto", { method: "POST", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ cuenta: p.cuenta, saliendo: m }) }).catch(() => {});
    alAbrir?.(); setTimeout(preguntar, 400);
  } } }, texto);
  // Ya salió: si después falla la anotación, el segundo toque solo anota.
  let salio = false;
  const directo = () => boton(salio ? "Anotar que lo envié" : "Enviar", async (e) => {
    const b = e.currentTarget, texto = leer();
    if (FALTA_LINK.test(texto)) return avisar("Falta el link: elegí su demo primero.", true);
    b.disabled = true;
    try {
      if (!salio) await api("responder", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ cuenta: p.cuenta, texto }) });
      salio = true; await enviar(); navigator.vibrate?.(12);
    } catch (err) { avisar(salio ? "Se envió, pero no quedó anotado. Tocá de nuevo para anotarlo." : err.message, true); inicio(); }
  }, "b1 grande");
  const inicio = () => zona.replaceChildren(...[conUnToque(p) && directo(), !salio && abrir("Copiar y abrir el chat", `https://ig.me/m/${p.cuenta}`, conUnToque(p) ? "b2" : "b1 grande"), p.wsp && abrir("Enviar por WhatsApp", `https://wa.me/${p.wsp}`, "b2")].filter(Boolean));
  const preguntar = () => zona.replaceChildren(el("p", { textContent: "¿Lo enviaste?" }), el("div", { className: "par" }, boton("Todavía no", () => { alAbrir?.(true); inicio(); }), boton("Sí, lo envié", async (e) => { e.currentTarget.disabled = true; try { await enviar(); navigator.vibrate?.(12); } catch (err) { avisar(err.message, true); preguntar(); } }, "b1")));
  if (abierto) preguntar(); else inicio();
  return zona;
}
const enCurso = (v) => { try { if (v === undefined) return localStorage.enviando; if (v) localStorage.enviando = v; else delete localStorage.enviando; } catch { /* sin almacenamiento: solo se pierde el recordatorio */ } };
/** Al volver de Instagram, mira si el mensaje ya se anotó solo. */
let mirarEnvio;
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") mirarEnvio?.(); });
async function hoy(sentido) {
  const cuerpo = el("div", { className: "hoy" }), cima = esfera(() => elegirCuenta(armar));
  // `primero`: a la que recién le elegiste el rubro, para que no se vaya de la vista.
  let salteadas = [], primero = "", parte = "";
  const partes = el("div", { className: "listas", attr: { role: "group", "aria-label": "Qué mostrar" } });
  const seguir_ = () => { primero = ""; enCurso(""); armar(); };
  mirarEnvio = async () => {
    const c = enCurso(), solo = () => fichas?.find((p) => p.cuenta === c)?.solo ?? 0, antes = solo();
    if (!c) return;
    for (const ms of [600, 4000]) {
      await new Promise((r) => setTimeout(r, ms));
      if (enCurso() !== c || paso() || history.state?.vista) return;
      try { fichas = await api("prospectos"); } catch { return; }
      if (enCurso() === c && solo() !== antes) { avisar("Se anotó solo"); return seguir_(); }
    }
  };
  const armar = () => {
    const { lista, hechas: total, nuevasHoy } = tareas(), vuelve = enCurso();
    const deSeguir = lista.filter((x) => x.tipo !== "nueva"), nuevas = lista.filter((x) => x.tipo === "nueva");
    // Si quedó un mensaje sin confirmar, se abre la parte donde está.
    const suya = lista.find((x) => x.p.cuenta === vuelve), cual = suya ? (suya.tipo === "nueva" ? "nuevas" : "seguir") : parte || (deSeguir.length ? "seguir" : "nuevas");
    const siguiendo = cual === "seguir", todas = siguiendo ? deSeguir : nuevas, hechas = siguiendo ? Math.max(total - nuevasHoy, 0) : nuevasHoy;
    partes.replaceChildren(...[["seguir", "Seguimientos", deSeguir], ["nuevas", "Nuevas", nuevas]].map(([k, t, l]) => el("button", { type: "button", attr: { "aria-pressed": String(k === cual) }, on: { click: () => { parte = k; if (suya) enCurso(""); armar(); } } }, t, el("b", { textContent: l.length }))));
    const orden = [...todas.filter((x) => !salteadas.includes(x.p.cuenta)), ...todas.filter((x) => salteadas.includes(x.p.cuenta))];
    const i = orden.findIndex((x) => x.p.cuenta === (vuelve || primero)); if (i > 0) orden.unshift(...orden.splice(i, 1));
    cima.poner(hechas, hechas + todas.length);
    const [x, ...resto] = orden;
    if (!x) return cuerpo.replaceChildren(el("div", { className: "vacio" }, el("h2", { textContent: siguiendo ? "Seguimientos al día" : hechas ? "Terminaste por hoy" : "Hoy no hay nada pendiente" }), el("p", { textContent: siguiendo ? (nuevas.length ? `${nuevas.length === 1 ? "Queda 1 mensaje nuevo" : `Quedan ${nuevas.length} mensajes nuevos`}.` : "Cuando a alguien le toque, aparece acá.") : nuevasHoy >= TOPE_NUEVAS ? `Límite de hoy: ${TOPE_NUEVAS} cuentas nuevas. Con más, Instagram puede limitar la cuenta.` : "No quedan cuentas por contactar." })), ...(siguiendo ? agenda(armar) : []));
    const { p } = x, datos = [p.rubro !== "Por confirmar" && p.rubro, p.ciudad, p.seguidores && `${p.seguidores.toLocaleString("es-UY")} seguidores`].filter(Boolean).join(" · ");
    const cabeza = el("button", { type: "button", className: "turno-quien", attr: { "aria-label": `Abrir la ficha de ${p.nombre || p.cuenta}` }, on: { click: () => ficha(p, armar) } }, el("span", { className: `tipo de-${x.tipo}`, textContent: x.titulo }), el("h2", { textContent: (p.nombre || p.cuenta).replace(/[._]/g, "$&\u200b") }), el("small", { textContent: [`@${p.cuenta}`, datos].filter(Boolean).join(" · ") }), icono("sigue"));
    const carta = el("section", { className: "turno" }), irse = (sentido, x, v) => { volar(carta, sentido, x, v); seguir_(); };
    const saltar = (x = 0, v = 0) => { salteadas = [...salteadas.filter((c) => c !== p.cuenta), p.cuenta]; asomada = Math.min(1, Math.abs(x) / 150); irse(-1, x, v); }, otroDia = () => posponer(p, () => irse(1));
    const opciones = el("div", { className: "lados" }, el("button", { type: "button", on: { click: () => saltar() } }, icono("atras"), "Saltar"), el("button", { type: "button", on: { click: otroDia } }, "Otro día", icono("sigue")));
    const nota = p.nota && !/^prioridad \d/i.test(p.nota) ? p.nota : "", ojo = x.tipo === "nueva" ? [p.aviso, nota].filter(Boolean).join(" ") : nota;
    let accion;
    if (x.tipo === "contestar") accion = [p.dijo ? el("blockquote", { className: "dijo", textContent: p.dijo }) : el("p", { className: "ojo-aviso", textContent: "Pegá el mensaje recibido para ver una respuesta sugerida." }), boton("Ver respuesta sugerida", () => contestar(p, armar), "b1 grande")];
    // Sin saber qué vende, el primer mensaje saldría mal: primero se elige.
    else if (x.tipo === "nueva" && sinRubro(p)) accion = [el("p", { className: "falta-rubro", textContent: "¿Qué vende? Miralo en su perfil y elegí: con eso se arma el mensaje." }), queVende("", async (rubro) => { try { await mandar({ cuenta: p.cuenta, rubro }); salteadas = salteadas.filter((c) => c !== p.cuenta); primero = p.cuenta; armar(); } catch (e) { avisar(e.message, true); } }, pista(p.cuenta, p.nombre, p.nota, p.detalle, p.aviso)), el("a", { className: "b2", href: `https://www.instagram.com/${p.cuenta}/`, target: "_blank", rel: "noopener" }, "Ver su perfil")];
    else {
      const plantilla = embudo?.[x.msj[0]]?.[x.msj[1]]?.m ?? "", area = el("textarea", { className: "globo", value: redactar(p, plantilla), attr: { "aria-label": `Mensaje para ${p.nombre || p.cuenta}` } });
      accion = [area, ojo && el("p", { className: "ojo-hoy", textContent: ojo }), envio(p, () => area.value, async () => { await mandar({ cuenta: p.cuenta, ...x.cambio }); avisar(x.tipo === "nueva" ? "Anotado. Si no responde, vuelve en 3 días" : "Seguimiento anotado"); aterrizar(carta, cima); cima.llega(); scrollTo({ top: 0, behavior: quieto.matches ? "auto" : "smooth" }); seguir_(); }, vuelve === p.cuenta, (no) => enCurso(no ? "" : p.cuenta))];
    }
    carta.append(cabeza, ...accion.filter(Boolean)); const sigue = resto[0], detras = sigue && el("div", { className: "turno detras", attr: { "aria-hidden": "true" }, style: `transform:${POSE(0)}` }, el("span", { className: `tipo de-${sigue.tipo}`, textContent: sigue.titulo }), el("h2", { textContent: sigue.p.nombre || sigue.p.cuenta }));
    arrastrar(carta, detras, saltar, otroDia); if (!quieto.matches) carta.animate([{ transform: POSE(asomada), opacity: asomada }, { transform: "none", opacity: 1 }], { duration: 300, easing: "cubic-bezier(.23,1,.32,1)" }); asomada = 0;
    cuerpo.replaceChildren(...[el("div", { className: "mazo", }, detras, carta), opciones].filter(Boolean));
  };
  const llave = el("div", { className: "llave", hidden: true });
  const pintarLlave = () => {
    // Con Instagram conectado, las respuestas entran solas a la lista: no hace falta anotarlas.
    cima.querySelector(".orbe-boton").hidden = !!bot?.conectado;
    llave.hidden = !bot?.conectado && !bot?.faltan; if (llave.hidden) return;
    if (!bot.conectado) {
      const listo = !bot.faltan.length, b = boton("Conectar", async () => { b.disabled = true; try { bot = await api("bot/conectar", { method: "POST" }); avisar("Instagram conectado. Las respuestas siguen apagadas"); } catch (e) { avisar(e.message, true); } b.disabled = false; pintarLlave(); }, "b1");
      return llave.replaceChildren(...[el("div", {}, el("b", { textContent: "Conectar Instagram" }), el("small", { textContent: listo ? "Las tres claves están cargadas" : `Falta cargar ${bot.faltan.join(" y ")}` })), listo && b].filter(Boolean));
    }
    llave.replaceChildren(el("div", {}, el("b", { textContent: "Respuestas automáticas" }), el("small", { textContent: bot.error || bot.comentarios || (bot.activo ? "Responde chats y comentarios con TIENDA" : "Apagadas: respuesta manual") })),
      el("button", { type: "button", className: "interruptor", attr: { role: "switch", "aria-checked": String(!!bot.activo), "aria-label": "Respuestas automáticas" }, on: { click: async (e) => { const b = e.currentTarget; b.disabled = true; try { bot = await api("bot", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ activo: !bot.activo }) }); navigator.vibrate?.(12); } catch (err) { avisar(err.message, true); } pintarLlave(); } } }));
    llave.classList.toggle("falla", !!bot.error);
  };
  pintarLlave();
  mostrar(sentido, secciones("hoy"), cima, partes, cuerpo, llave, llaveAviso());
  if (fichas && embudo) armar(); else cuerpo.replaceChildren(...[0, 1, 2].map(() => el("i", { className: "cuenta-fila hueso" })));
  try { [fichas, embudo] = await Promise.all([api("prospectos"), api("embudo"), traerBot()]); if (enCurso() && Date.now() - (fichas.find((p) => p.cuenta === enCurso())?.solo ?? 0) < 12 * 3600000) enCurso(""); pintarLlave(); if (!paso() && !history.state?.vista) armar(); }
  catch (e) { if (!fichas) cuerpo.replaceChildren(el("div", { className: "vacio" }, el("p", { textContent: e.message }), boton("Reintentar", () => location.reload()))); else avisar(e.message, true); }
}
function posponer(p, fin) {
  const guardar_ = async (cambio, dicho) => { try { await mandar({ cuenta: p.cuenta, ...cambio }); h.close(); avisar(dicho); fin(); } catch (e) { avisar(e.message, true); } };
  const en = (texto, n) => boton(texto, () => guardar_({ proximo: enLa(n) }, `Vuelve el ${dia(enLa(n))}`));
  const h = hoja("nueva", el("h2", { textContent: "¿Cuándo le escribís?" }), el("div", { className: "ficha-cuerpo" }, el("div", { className: "toques" }, en("Mañana", 1), en("En 3 días", 3), en("1 semana", 7)),
    el("label", { className: "campo" }, el("span", { textContent: "Otro día" }), el("input", { type: "date", min: new Date(enLa(1)).toLocaleDateString("sv"), on: { change: (e) => { const f = new Date(`${e.target.value}T09:00:00`).getTime(); if (f > Date.now()) guardar_({ proximo: f }, `Vuelve el ${dia(f)}`); } } })),
    boton("No escribirle más", () => guardar_({ estado: "Descartado" }, "Pasó a Descartados"))));
}
/** Lee la respuesta y sugiere el mensaje del embudo que corresponde. Son reglas simples: la última palabra es de quien envía. */
function sugerir(texto, p) {
  const s = texto.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  if (p.pide === "muestra") return ["pasos", 1];
  if (p.pide === "arrancar") return ["pasos", 6];
  if (/\bcar[oa]s?\b|mucha plata|no (me )?da el presupuesto/.test(s)) return ["objeciones", 0];
  if (/precio|costo|tarifa|cuanto (sale|cuesta|vale|es|seria|cobr|me|estaria)|valor|cobras|cobran/.test(s)) return ["pasos", 4];
  if (/shopify|tiendanube|tienda nube|fenicio|ya (tengo|tenemos) (una )?(web|tienda|pagina)/.test(s)) return ["objeciones", 3];
  if (/pensar|cualquier cos|te aviso|te escribo|mas adelante|lo veo|lo vemos|despues/.test(s)) return ["objeciones", 1];
  if (/cuanto (demora|tarda|tiempo)|plazo|para cuando|demora/.test(s)) return ["pasos", 5];
  // Vio el ejemplo y cuenta cómo toma los pedidos: sigue el precio.
  const sinPrecio = p.bot === "ejemplo" && !p.precio && !p.demoEnviada;
  if (sinPrecio && /instagram|\big\b|whats|\bwsp|\bwpp|mensaje|por (los|las) dos|ambos|local/.test(s) && !/no (me |nos )?(interesa|necesit)|alcanza|estamos bien|gracias/.test(s)) return ["pasos", 4];
  if (/(vendo|vendemos|manej|trabaj).{0,20}(instagram|whatsapp|redes)/.test(s)) return ["objeciones", 2];
  if (/que incluye|en que consiste|como (es|funciona|seria)|mas info|informacion|contame|explic|de que se trata/.test(s)) return ["pasos", 2];
  if (/no (me |nos )?interesa|no,? gracias|por ahora no|^\s*no\b/.test(s)) return "no";
  if (/\bsi\b|\bdale\b|\bok\b|mand|pasa|quiero|interesa|bueno|claro|a ver/.test(s)) return vaMuestra(p) ? ["bot", 0] : sinPrecio ? ["pasos", 4] : p.precio && !p.demoEnviada ? ["bot", 2] : ["pasos", p.demoEnviada ? (p.precio ? 6 : 4) : 1];
}
/** Lo último que se escribieron, plegado para no tapar la respuesta. */
const charla = (p) => p.charla?.length > 1 && el("details", { className: "charla" }, el("summary", { textContent: "Ver la charla" }), ...p.charla.map((x) => el("p", { className: `de-${x.de}` }, el("small", { textContent: { tienda: "Ella", bot: "Bot", vos: "Vos" }[x.de].replace("Ella", p.nombre || p.cuenta) }), x.t)));
/** Lista corta para decir quién contestó. */
function elegirCuenta(armar) {
  const cuerpo = el("div", { className: "cuentas" });
  const pintar_ = (q = "") => {
    const van = fichas.filter((p) => p.contacto && p.estado !== "Cerrado" && `${p.cuenta} ${p.nombre ?? ""}`.toLowerCase().includes(q)).sort((a, b) => (a.estado === "Descartado") - (b.estado === "Descartado") || b.ultimo - a.ultimo);
    cuerpo.replaceChildren(...(van.length ? van.map((p) => el("button", { type: "button", className: "cuenta-fila", on: { click: () => { h.close(); contestar(p, armar); } } }, inicial(p), el("span", {}, el("b", { textContent: p.nombre || p.cuenta }), el("small", { textContent: p.estado })), el("em", { textContent: dia(p.ultimo) }))) : [el("p", { className: "ayuda", textContent: "Ninguna cuenta contactada coincide." })]));
  };
  if (!fichas) return;
  const h = hoja("filtrar", el("h2", { textContent: "¿Quién respondió?" }), el("input", { type: "search", className: "busca", placeholder: "Buscar", autocomplete: "off", attr: { "aria-label": "Buscar cuenta" }, on: { input: (e) => pintar_(e.target.value.trim().toLowerCase().replace(/^@/, "")) } }), cuerpo);
  pintar_();
}
function contestar(p, armar) {
  let elegido_ = "", demos_ = null;
  const dijo = el("textarea", { rows: 3, placeholder: "Pegalo acá", on: { input: () => { const s = sugerir(dijo.value, p); elegido_ = s === "no" ? "no" : s ? s.join() : ""; pintar_(); } } }), sale = el("div", { className: "ficha-cuerpo" });
  const opciones = [["bot", "Primera respuesta"], ["pasos", "Paso a paso"], ["objeciones", "Si pone un pero"]].filter(([g]) => embudo[g]);
  const pintar_ = () => {
    if (!dijo.value.trim() && !elegido_) return sale.replaceChildren();
    const lista_ = el("select", { on: { change: (e) => { elegido_ = e.target.value; pintar_(); } } }, el("option", { value: "", textContent: "Elegir respuesta" }), ...opciones.map(([g, t]) => el("optgroup", { label: t }, ...embudo[g].map((x, i) => el("option", { value: `${g},${i}`, textContent: x.t })))), el("option", { value: "no", textContent: "Dijo que no" }));
    lista_.value = elegido_;
    const cual = el("label", { className: "campo" }, el("span", { textContent: elegido_ ? "Respuesta sugerida" : "No me queda claro" }), lista_);
    if (!elegido_) return sale.replaceChildren(cual);
    if (elegido_ === "no") return sale.replaceChildren(cual, el("p", { className: "ojo-aviso", textContent: "Agradecele en una línea y no insistas. Si más adelante escribe, la encontrás en Descartados." }), boton("Pasarla a Descartados", async () => { try { await mandar({ cuenta: p.cuenta, contestado: true, estado: "Descartado" }); h.close(); armar(); avisar("Pasó a Descartados"); } catch (e) { avisar(e.message, true); } }, "b1 grande"));
    const [g, i] = elegido_.split(","), area = el("textarea", { className: "globo", value: redactar(p, embudo[g][i].m), attr: { "aria-label": "Respuesta" } });
    const estado = g === "pasos" ? { 0: "Contactado", 1: "Demo enviada", 4: "Precio enviado" }[i] : undefined;
    sale.replaceChildren(...[cual, elegido_ === "pasos,1" && !p.demo && cualDemo(), area, envio(p, () => area.value, async () => { await mandar({ cuenta: p.cuenta, contestado: true, ...(estado && { estado }), ...(elegido_ === "bot,0" && { muestra: true }) }); h.close(); armar(); avisar("Respuesta anotada"); })].filter(Boolean));
  };
  const cualDemo = () => {
    const s = el("select", { on: { change: async (e) => { try { p = await mandar({ cuenta: p.cuenta, demo: e.target.value }); pintar_(); } catch (err) { avisar(err.message, true); } } } }, el("option", { value: "", textContent: "Elegí su demo" }), ...(demos_ ?? []).filter((d) => !d.bot).map((d) => el("option", { value: d.slug, textContent: d.nombre })));
    if (!demos_) api("demos").then((d) => { demos_ = d; pintar_(); }).catch((e) => avisar(e.message, true));
    return el("label", { className: "campo" }, el("span", { textContent: "Su demo" }), s, el("small", { textContent: "Si todavía no está hecha, armala ahora." }), boton("Armar su demo", () => { h.close(); empezar(p); }));
  };
  const h = hoja("prospecto", el("div", { className: "ficha-cuerpo" }, el("div", { className: "quien" }, inicial(p), el("div", {}, el("h2", { textContent: p.nombre || p.cuenta }), el("small", { textContent: p.estado }))), charla(p) || "", el("label", { className: "campo" }, el("span", { textContent: "Mensaje recibido" }), dijo), sale));
  if (p.dijo && p.quien === "ellos") { dijo.value = p.dijo; dijo.dispatchEvent(new Event("input")); }
}
async function prospectos(sentido) {
  const tira = el("div", { className: "etapas-crm", attr: { role: "group", "aria-label": "Mostrar" } }), cuerpo = el("div", { className: "cuentas" });
  const EJES = { ciudad: ["Ciudad", "Sin ciudad"], rubro: ["Rubro", "Por confirmar"] }, listas = Object.entries(EJES).map(([k, [t]]) => [k, el("select", { attr: { "aria-label": t }, on: { change: (e) => { dentro[k] = e.target.value; tope = 8; armar(); } } })]);
  let tope = 8;
  const busca = el("input", { type: "search", className: "busca", placeholder: "Buscar tienda, ciudad o nota", autocomplete: "off", attr: { "aria-label": "Buscar tienda, ciudad o nota" }, on: { input: () => { tope = 8; armar(); } } });
  const valor = (p, k) => p[k] || EJES[k][1], esta = (p, k) => !dentro[k] || dentro[k] === valor(p, k);
  const armar = () => {
    const q = busca.value.trim().toLowerCase().replace(/^@/, ""), coincide = (p) => [p.cuenta, p.nombre, p.nota, p.ciudad, p.rubro].join(" ").toLowerCase().includes(q), corre = tira.scrollLeft;
    tira.replaceChildren(...Object.entries(HITOS).map(([t, f]) => [t, fichas.filter(f).length]).filter(([t, n]) => n || t === "Ventas").map(([t, n]) => el("button", { type: "button", disabled: !n, attr: { "aria-pressed": String(t === hito), "aria-label": `${t}: ${n}` }, on: { click: (e) => { hito = t === hito ? "" : t; tope = 8; armar(); [...tira.children].find((b) => b.ariaPressed === "true")?.scrollIntoView({ inline: "center", block: "nearest", behavior: quieto.matches ? "auto" : "smooth" }); } } }, el("span", { textContent: t }), el("b", { textContent: n })))); tira.scrollLeft = corre;
    const paso = hito ? fichas.filter(HITOS[hito]) : fichas;
    for (const [k, lista] of listas) {
      const de = paso.filter((p) => listas.every(([o]) => o === k || esta(p, o))), n = new Map(); for (const p of de) n.set(valor(p, k), (n.get(valor(p, k)) ?? 0) + 1);
      if (dentro[k] && !n.has(dentro[k])) n.set(dentro[k], 0);
      lista.replaceChildren(el("option", { value: "", textContent: EJES[k][0] }), ...[...n].sort((a, b) => b[1] - a[1]).map(([v, c]) => el("option", { value: v, textContent: `${v} (${c})` }))); lista.value = dentro[k] ?? ""; lista.classList.toggle("puesto", !!dentro[k]);
    }
    // La búsqueda mira todas las cuentas, para que no se pierda ninguna.
    const lista_ = (q ? fichas.filter(coincide) : paso.filter((p) => esta(p, "ciudad") && esta(p, "rubro"))).slice().sort(ORDEN);
    cuerpo.replaceChildren(...(lista_.length ? [...lista_.slice(0, tope).map((p) => fila(p, armar)), lista_.length > tope && boton(`Ver más (${lista_.length - tope})`, () => { tope += 60; armar(); }, "b2 grande")].filter(Boolean) : [el("p", { className: "ayuda", textContent: fichas.length ? "Ninguna cuenta coincide con eso." : "Todavía no hay cuentas. Sumá la primera." })]));
  };
  const ver = (id, f) => () => { history.pushState({ paso: 0, vista: id }, ""); f("va"); };
  mostrar(sentido, secciones("prospectos"), el("div", { className: "cabeza" }, el("h1", {}, "Prospectos"), el("button", { type: "button", className: "redondo sumar-cuenta", attr: { "aria-label": "Nueva cuenta" }, on: { click: () => nueva(armar) } }, icono("mas"))), instalar, tira, el("div", { className: "cribas" }, busca, ...listas.map(([, l]) => l)), cuerpo, el("div", { className: "par" }, boton("Análisis", ver("analisis", analisis)), boton("Embudo", verEmbudo)));
  if (fichas) armar(); else cuerpo.replaceChildren(...[0, 1, 2, 3].map(() => el("i", { className: "cuenta-fila hueso" })));
  try { fichas = await api("prospectos"); if (history.state?.vista === "prospectos") armar(); }
  catch (e) { if (!fichas) cuerpo.replaceChildren(el("div", { className: "vacio" }, el("p", { textContent: e.message }), boton("Reintentar", () => location.reload()))); else avisar(e.message, true); }
}
const inicial = (p) => el("i", { className: "inicial", textContent: (p.nombre || p.cuenta).normalize("NFD").replace(/[^a-z0-9]/gi, "")[0]?.toUpperCase() ?? "?", attr: { "aria-hidden": "true" } });
/** Abrió tu último mensaje y todavía no respondió. */
const vio = (p) => p.quien === "yo" && p.leyo >= p.ultimo;
function fila(p, armar) {
  const marca = teToca(p) ? ["contestar", "Responder"] : seguir(p) ? ["seguir", `${vio(p) ? "Visto · hace" : "Hace"} ${Math.floor((Date.now() - p.ultimo) / DIA)} días`] : p.visto ? ["", "En visto"] : vio(p) ? ["", "Visto"] : ["", p.ultimo ? dia(p.ultimo) : p.seguidores ? `${Math.round(p.seguidores / 1000)} mil` : ""];
  return el("button", { type: "button", className: "cuenta-fila", on: { click: () => ficha(p, armar) } }, inicial(p), el("span", {}, el("b", { textContent: `${p.destacado ? "★ " : ""}${p.cuenta}` }), el("small", { textContent: [p.estado, p.ciudad].filter(Boolean).join(" · ") })), el("em", { className: marca[0], textContent: marca[1] }));
}
async function mandar(cambio) {
  const p = await api("prospecto", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(cambio) });
  fichas = [...(fichas ?? []).filter((x) => x.cuenta !== p.cuenta), p];
  return p;
}
/** La demo recién hecha queda en la ficha de su tienda, y el mensaje sale con el link. Solo si la tienda ya está en la lista. */
async function anotarDemo(cuenta, slug) {
  try { fichas ??= await api("prospectos"); if (fichas.some((p) => p.cuenta === cuenta)) await mandar({ cuenta, demo: slug }); }
  catch { avisar("La demo está hecha, pero no quedó en la ficha de la tienda. Elegila ahí a mano.", true); }
}
/** Los pasos que se tocan en la ficha. Volver a "Por contactar" borra las fechas: queda en la lista de estados. */
const CAMINO = [["Contactado", "Contactada"], ["Respondió", "Respondió"], ["Demo enviada", "Demo"], ["Precio enviado", "Precio"], ["Cerrado", "Cerrada"]];
/* Embudo: muestra el mensaje que toca según el estado. Los textos vienen del servidor. */
let embudo = null;
/** El cierre amable (1) va después del primero. Preguntar por los números (0) solo si recibió el precio. */
const cualSeguimiento = (p) => (p.dichas?.at(-1) === "pensar" && embudo?.seguimientos?.[6] ? (p.precio || p.demoEnviada || p.bot === "ejemplo" ? 6 : 5) : p.seguimientos ? 1 : p.precio || p.estado === "Precio enviado" ? 0 : p.demoEnviada || p.estado === "Demo enviada" ? 2 : p.bot === "ejemplo" && embudo?.seguimientos?.[4] ? 4 : 3);
/** Qué mensaje toca: [grupo, posición] o nada. */
function toca(p) {
  const dias = p.ultimo ? (Date.now() - p.ultimo) / DIA : 0;
  const insistir = ["seguimientos", cualSeguimiento(p)];
  if (p.estado === "Por contactar") return ["pasos", 0];
  // Escribió ella: no va la apertura. Con el rubro elegido, sigue el ejemplo.
  if (p.empezo === "ellos" && !p.propuesta && p.estado === "Respondió") return vaMuestra(p) ? ["bot", 0] : undefined;
  // Contestó una consulta pero todavía no recibió la propuesta: va la apertura, no el link.
  if (p.estado === "Respondió" && p.propuesta && vaMuestra(p)) return ["bot", 0];
  if (p.estado === "Respondió" && p.bot === "ejemplo" && !p.precio && !p.demo) return ["pasos", 4];
  if (p.estado === "Respondió") return ["pasos", p.demo || p.propuesta ? 1 : 0];
  if (p.estado === "Demo enviada") return p.visto || (p.quien === "yo" && dias >= 2) ? insistir : ["pasos", 2];
  if (p.estado === "Precio enviado" && p.quien !== "ellos") return insistir;
}
const botonCopiar = (texto) => boton("Copiar", async () => {
  try { await navigator.clipboard.writeText(texto); navigator.vibrate?.(12); avisar("Mensaje copiado"); }
  catch { avisar("No se pudo copiar. Mantené apretado el texto.", true); }
});
/** Todo el embudo junto, para leerlo de corrido y corregir cualquier mensaje. */
/* ---- Análisis: por qué se frenó cada charla. Es una lectura de los chats a una fecha y no toca las métricas de Prospectos. ---- */
const fechaCorta = (f) => `${+f.slice(8)}/${+f.slice(5, 7)}`;
const PASOS = ["Propuestas", "Respondieron", "Demo enviada", "Precio enviado", "Ventas"];
/** Embudo con volumen: cada paso es un tramo macizo y su tapa crece con la cantidad de tiendas. */
function embudo3d(llegaron, abrir) {
  const total = llegaron[0].length, ancho = (n) => (n ? Math.max(18, 176 * Math.sqrt(n / total)) : 0), TONOS = [["#ffe3d2", "#ffc39f", "#f0996a"], ["#ffc8a4", "#ff9a61", "#e06a2a"], ["#ffad7c", "#ff7a35", "#d04a0a"], ["#ff9560", "#f9560f", "#b53200"], ["#ff8748", "#d94306", "#8f2a00"]];
  const svg = (t, a = {}) => { const n = document.createElementNS("http://www.w3.org/2000/svg", t); for (const k in a) n.setAttribute(k, a[k]); return n; };
  return el("div", { className: "embudo3d" }, ...PASOS.map((t, i) => {
    const n = llegaron[i].length, a = ancho(n) / 2, b = Math.max(ancho(llegaron[i + 1]?.length ?? n) / 2, a * 0.28, n ? 8 : 0), [claro, medio, oscuro] = TONOS[i], dibujo = svg("svg", { viewBox: "0 0 190 58", "aria-hidden": "true" }), alto = 46;
    if (n) {
      const g = svg("linearGradient", { id: `emb${i}` }); for (const [o, c] of [[0, oscuro], [0.26, medio], [0.4, claro], [0.62, medio], [1, oscuro]]) g.append(svg("stop", { offset: o, "stop-color": c }));
      const tapa = svg("linearGradient", { id: `tap${i}`, x2: 1, y2: 1 }); for (const [o, c] of [[0, "#fff"], [0.35, claro], [1, medio]]) tapa.append(svg("stop", { offset: o, "stop-color": c }));
      const ra = a * 0.13 + 1, rb = b * 0.13 + 1;
      dibujo.append(g, tapa, svg("path", { d: `M${95 - a} 14C${95 - a} ${14 + alto * 0.2} ${95 - b} ${14 + alto * 0.42} ${95 - b} ${alto}A${b} ${rb} 0 0 0 ${95 + b} ${alto}C${95 + b} ${14 + alto * 0.42} ${95 + a} ${14 + alto * 0.2} ${95 + a} 14Z`, fill: `url(#emb${i})` }), svg("ellipse", { cx: 95, cy: 14, rx: a, ry: ra, fill: `url(#tap${i})` }));
    } else dibujo.append(svg("ellipse", { cx: 95, cy: 20, rx: 22, ry: 6, fill: "none", stroke: "#e39a72", "stroke-width": 1.6, "stroke-dasharray": "4 4" }));
    const antes = i && llegaron[i - 1].length, fila = el("button", { type: "button", disabled: !n, attr: { "aria-label": `${t}: ${n}` }, on: { click: () => abrir(`${t} · ${n}`, llegaron[i]) } }, dibujo, el("b", { textContent: n }), el("span", {}, t, antes > 0 && el("small", { textContent: `pasó el ${Math.round((n / antes) * 100)}%` })));
    if (!quieto.matches) dibujo.animate([{ transform: "translateY(-26px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 460, delay: (PASOS.length - 1 - i) * 70, easing: "cubic-bezier(.22,1,.3,1)", fill: "backwards" });
    return fila;
  }));
}
async function analisis(sentido) {
  const cuerpo = el("div", { className: "analisis" }, ...[0, 1, 2].map(() => el("i", { className: "cuenta-fila hueso" })));
  mostrar(sentido, el("div", { className: "cabeza" }, el("h1", {}, "Análisis")), cuerpo, el("div", { className: "dedo" }, boton("Volver a Prospectos", () => history.back(), "b1 grande")));
  let a;
  try { [a, fichas] = await Promise.all([api("analisis"), api("prospectos")]); } catch (e) { return cuerpo.replaceChildren(el("div", { className: "vacio" }, el("p", { textContent: e.message }), boton("Reintentar", () => analisis()))); }
  if (!a.cuentas) return cuerpo.replaceChildren(el("p", { className: "ayuda", textContent: "Todavía no hay ningún análisis cargado." }));
  // Los números salen de la lista de prospectos en el momento; de la lectura de los chats, solo el motivo, la apertura y los tiempos.
  const motivo = Object.fromEntries(a.motivos), chat = new Map(a.cuentas.map((c) => [c.cuenta, c])), alDia = (ms) => (ms ? new Date(ms).toLocaleDateString("en-CA") : "");
  const paso = (p) => (p.estado === "Cerrado" ? 4 : p.precio ? 3 : p.demoEnviada ? 2 : p.respondio ? 1 : 0);
  const prop = fichas.filter(propuse).map((p) => ({ que: p.nota || p.estado, ...chat.get(p.cuenta), cuenta: p.cuenta, fecha: chat.get(p.cuenta)?.fecha ?? alDia(p.contacto), paso: paso(p) })).sort((x, y) => x.paso - y.paso);
  const deFicha = new Map(prop.map((c) => [c.cuenta, c])), leidas = a.cuentas.map((c) => deFicha.get(c.cuenta) ?? { ...c, paso: 0 });
  const llegaron = PASOS.map((_, i) => prop.filter((c) => c.paso >= i));
  const cuenta_ = (c) => el("div", { className: "caso" }, el("b", { textContent: `@${c.cuenta}` }), el("small", { textContent: [c.fecha && fechaCorta(c.fecha), motivo[c.motivo]].filter(Boolean).join(" · ") }), c.dijo && el("blockquote", { className: "dijo", textContent: c.dijo }), el("p", { textContent: c.que }));
  const abrir = (titulo, cs) => cs.length && hoja("prospecto", el("div", { className: "ficha-cuerpo" }, el("h2", { textContent: titulo }), ...cs.map(cuenta_)));
  const pct = (n, d) => (d ? Math.round((n / d) * 100) : 0);
  const contestadas = leidas.filter((c) => c.minutos).sort((x, y) => x.minutos - y.minutos), rapidas = contestadas.filter((c) => c.minutos <= 10);
  const mejor = a.aperturas.map(([k, t]) => { const l = leidas.filter((c) => c.propuesta && c.apertura === k); return { t, l, si: l.filter((c) => c.minutos).length }; }).filter((g) => g.l.length).sort((x, y) => y.si / y.l.length - x.si / x.l.length)[0];
  if (!prop.length) return cuerpo.replaceChildren(el("p", { className: "ayuda", textContent: "Todavía no hay propuestas para analizar." }));
  // Sale de las fichas al momento. Activas: con movimiento en los últimos 3 días y sin descartar.
  const activa = (p) => p.estado !== "Descartado" && Date.now() - p.ultimo < 3 * DIA, abiertas = fichas.filter((p) => propuse(p) && paso(p) < 4);
  const CORTES = [[0, "No respondieron la propuesta", "Recibieron la propuesta y pasaron más de 3 días sin respuesta."], [1, "Respondieron, sin llegar a la demo", "Hubo respuesta, pero la charla se frenó antes de enviar la demo."], [2, "Recibieron la demo y no siguieron", "La demo se envió, pero no se llegó a pasar el precio."], [3, "Recibieron el precio y no compraron", "Ya tienen el precio y no hubo avance."], [9, "Siguen activas", "Hubo un mensaje en los últimos 3 días: es pronto para darlas por cortadas."]];
  const cortes = CORTES.map(([n, t, que]) => ({ n, t, que, l: abiertas.filter((p) => (n === 9 ? activa(p) : paso(p) === n && !activa(p))).sort((x, y) => y.ultimo - x.ultimo) })).filter((g) => g.l.length);
  const cortadas = cortes.filter((g) => g.n < 9), peor = [...cortadas].sort((x, y) => y.l.length - x.l.length)[0], suma = cortadas.reduce((n, g) => n + g.l.length, 0);
  const resumen_ = (l) => { const d = l.filter((p) => p.estado === "Descartado").length, f = l.filter((p) => p.estado !== "Descartado" && p.proximo > 0).length, nada = l.length - d - f; return [f && `${f} con fecha para volver a escribir`, nada && `${nada} sin próximo paso`, d && `${d} ${d === 1 ? "descartada" : "descartadas"}`].filter(Boolean); };
  const tienda_ = (p) => { const n = Math.floor((Date.now() - p.ultimo) / DIA); return el("button", { type: "button", className: "corte-tienda", on: { click: () => ficha(p, () => {}) } }, el("b", { textContent: p.nombre || p.cuenta }), el("small", { textContent: [p.estado === "Descartado" ? "Descartada" : p.proximo > 0 ? `Volver a escribir el ${dia(p.proximo)}` : n < 1 ? "Último mensaje hoy" : `Último mensaje hace ${n} ${n === 1 ? "día" : "días"}`, p.nota].filter(Boolean).join(" · ") }), icono("sigue")); };
  const detalle_ = el("div", { className: "cortes" }, ...cortes.map((g) => {
    const tiendas = el("div", {}, ...g.l.slice(0, 5).map(tienda_)); if (g.l.length > 5) tiendas.append(boton(`Ver las ${g.l.length}`, () => tiendas.replaceChildren(...g.l.map(tienda_)), "b2 grande"));
    return el("details", { attr: { name: "corte" } }, el("summary", {}, el("i", { className: `c${g.n}` }), el("span", { textContent: g.t }), el("b", { textContent: g.l.length }), icono("sigue")), el("p", { textContent: g.que }), el("ul", {}, ...resumen_(g.l).map((t) => el("li", { textContent: t }))), tiendas);
  }));
  const lingote = el("div", { className: "lingote", attr: { "aria-hidden": "true" } }, ...cortes.map((g, i) => el("i", { className: `c${g.n}`, style: `flex-grow:${g.l.length}`, on: { click: () => { const d = detalle_.children[i]; d.open = !d.open; } } })));
  const dato = (n, t, titulo, cs) => el("button", { type: "button", on: { click: () => abrir(titulo, cs) } }, el("b", { textContent: n }), el("span", { textContent: t }));
  cuerpo.replaceChildren(
    el("section", { className: "rio" }, el("h2", { textContent: `Respondió el ${pct(llegaron[1].length, prop.length)}%` }), embudo3d(llegaron, abrir)),
    el("section", {}, el("h2", { textContent: "Dónde se cortan" }), peor && el("p", { textContent: `De ${suma} charlas cortadas, ${peor.l.length} ${peor.n ? "se frenaron en el mismo punto" : "no respondieron la propuesta"}. Cada renglón se abre con el detalle.` }), lingote, detalle_),
    el("details", {}, el("summary", { textContent: `${a.cuentas.length} charlas leídas el ${fechaCorta(a.leido)}` }), el("div", { className: "datazos" }, ...[contestadas.length && dato(`${rapidas.length} de ${contestadas.length}`, "respondieron en menos de 10 minutos", "Cuánto tardaron", contestadas), mejor?.si && dato(`${pct(mejor.si, mejor.l.length)}%`, `respondió a “${mejor.t}”, el mejor comienzo (${mejor.si} de ${mejor.l.length})`, mejor.t, mejor.l)].filter(Boolean)), ...a.cuentas.map(cuenta_)));
}
function verEmbudo() {
  const cuerpo = el("div", { className: "ficha-cuerpo todo" }, el("h2", { textContent: "Embudo de ventas" }), el("i", { className: "cuenta-fila hueso" }));
  hoja("prospecto", cuerpo);
  const tarjeta = (grupo, i) => {
    const { t, m } = embudo[grupo][i];
    const caja = el("div", { className: "mensaje" });
    const leer = () => caja.replaceChildren(el("b", { textContent: t }), el("p", { textContent: embudo[grupo][i].m }), el("div", { className: "toques" }, botonCopiar(embudo[grupo][i].m), boton("Editar", editar)));
    const editar = () => {
      const area = el("textarea", { value: embudo[grupo][i].m, rows: 9, maxLength: 2000, attr: { "aria-label": `Texto de ${t}` } });
      caja.replaceChildren(el("b", { textContent: t }), el("div", { className: "campo" }, area),
        m.includes("(link de la demo)") ? el("small", { textContent: "Dejá (link de la demo): ahí se pone el link de cada tienda." }) : m.includes("(link del ejemplo)") ? el("small", { textContent: "Dejá (link del ejemplo): ahí se pone la muestra de su rubro." }) : "",
        el("div", { className: "toques" }, boton("Cancelar", leer), boton("Guardar", async () => {
          try { embudo = await api("embudo", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ grupo, i, m: area.value }) }); avisar("Guardado"); leer(); }
          catch (e) { avisar(e.message, true); }
        }, "b1")));
    };
    leer();
    return caja;
  };
  // La charla de arriba abajo, con quién manda cada mensaje; lo que no es parte del camino va plegado.
  const fila = ([g, i, quien, titulo]) => embudo[g]?.[i] && el("details", { className: "msj" }, el("summary", {}, el("span", { textContent: titulo ?? embudo[g][i].t }), el("em", { className: quien === "Bot" ? "bot" : "", textContent: quien })), tarjeta(g, i));
  const todos = (g, quien) => (embudo[g] ?? []).map((_, i) => [g, i, quien]);
  const pintar = () => cuerpo.replaceChildren(el("h2", { textContent: "Embudo de ventas" }),
    ...[["1. Abrís", [["pasos", 0, "Vos", "Primer mensaje"]]], ["2. Responde", [["bot", 4, "Bot", "Escribe TIENDA y no estaba en la lista"], ["bot", 0, "Bot", "Dice que sí: ejemplo de su rubro"], ["bot", 1, "Bot", "Dice que no: despedida"]]], ["3. Precio", [["pasos", 4, "Bot", "Qué incluye y cuánto sale"]]], ["4. Muestra", [["bot", 2, "Bot", "Pide logo y fotos"], ["pasos", 1, "Vos", "Su muestra, lista"]]], ["5. Cierre", [["bot", 3, "Bot", "Quiere arrancar"], ["pasos", 6, "Vos", "Ponés el día"]]]].map(([t, fs]) => el("section", { className: "etapa" }, el("h3", { textContent: t }), ...fs.map(fila).filter(Boolean))),
    ...[["Si pregunta algo", [["pasos", 2, "Bot"], ["pasos", 5, "Bot"], ...todos("datos", "Bot")]], ["Si pone un pero", todos("objeciones", "Bot")], ["Si no responde", todos("seguimientos", "Vos")]].map(([t, fs]) => el("details", { className: "extra" }, el("summary", { textContent: t }), ...fs.map(fila).filter(Boolean))));
  api("embudo").then((e) => { embudo = e; pintar(); }).catch((e) => avisar(e.message, true));
}
function mensajes(p) {
  const zona = el("div", { className: "embudo" });
  const mensaje = ({ t, m }) => {
    const texto = redactar(p, m);
    return el("div", { className: "mensaje" }, el("b", { textContent: t }), el("p", { textContent: texto }), botonCopiar(texto));
  };
  const pintar = () => {
    if (!embudo.pasos) return;
    const t = toca(p), sugerido = t && embudo[t[0]][t[1]];
    zona.replaceChildren(...[sugerido && mensaje(sugerido), el("details", {}, el("summary", { textContent: "Ver todo el embudo" }), ...[...(embudo.bot ?? []), ...embudo.pasos, ...embudo.seguimientos, ...embudo.objeciones].map((x) => el("details", {}, el("summary", { textContent: x.t }), mensaje(x))))].filter(Boolean));
  };
  if (embudo) pintar();
  else api("embudo").then((e) => { embudo = e; pintar(); }).catch(() => {});
  return zona;
}
function ficha(p, armar) {
  const guardarFicha = async (cambio, dicho) => {
    try { p = await mandar({ cuenta: p.cuenta, ...cambio }); navigator.vibrate?.(12); if (dicho) avisar(dicho); pintarFicha(); armar(); }
    catch (e) { avisar(e.message, true); pintarFicha(); }
  };
  const borrar = async () => {
    if (!(await confirmar(`¿Borrar ${p.nombre || p.cuenta}?`, "Se borran sus datos y la charla guardada, y no se puede deshacer. Si solo no querés escribirle más, pasala a Descartado.", "Borrar"))) return;
    try {
      await api(`prospecto/${p.cuenta}`, { method: "DELETE" });
      fichas = fichas.filter((f) => f.cuenta !== p.cuenta); if (enCurso() === p.cuenta) enCurso("");
      h.close(); armar(); avisar("Lead borrado");
    } catch (e) { avisar(e.message, true); }
  };
  const cuerpo = el("div", { className: "ficha-cuerpo" });
  const h = hoja("prospecto", cuerpo);
  let abiertos = false;
  // La luz de la portada acompaña el paso en el que está la venta.
  const luz = el("i", { className: "luz" });
  /** El camino de la venta: se ve en qué paso está y se toca el paso al que llegó. */
  const recorrido = () => {
    // Si el bot ya le mandó el link del ejemplo, la demo está vista aunque el estado no haya cambiado.
    const en = CAMINO.findIndex(([e]) => e === p.estado), va = en >= 0 && p.bot === "ejemplo" ? Math.max(en, CAMINO.findIndex(([e]) => e === "Demo enviada")) : en, pasos = el("div", { className: `recorrido${va < 0 ? " fuera" : ""}`, attr: { role: "group", "aria-label": "En qué paso está" } }, ...CAMINO.map(([e, t], i) => el("button", { type: "button", className: i <= va ? "ya" : "", textContent: t, attr: i === va ? { "aria-current": "step" } : {}, on: { click: () => i !== va && guardarFicha({ estado: e }, `${p.nombre || p.cuenta}: ${e}`) } })));
    pasos.style.setProperty("--v", Math.max(va, 0) / (CAMINO.length - 1)); luz.style.setProperty("--v", Math.max(va, 0) / (CAMINO.length - 1)); return pasos;
  };
  function pintarFicha() {
    const datos = [vio(p) && "Vio tu mensaje", p.rubro, p.ciudad, p.seguidores && `${p.seguidores.toLocaleString("es-UY")} seguidores`].filter(Boolean).join(" · ");
    // Lo de todos los días son dos toques; el estado, que se cambia poco, va en una sola lista.
    const toque = (texto, cambio, marcado, dicho) => el("button", { type: "button", textContent: texto, attr: marcado === undefined ? {} : { "aria-pressed": String(marcado) }, on: { click: () => guardarFicha(cambio, dicho) } });
    const manuales = !cerrada(p) && el("div", { className: "toques" }, !bot?.conectado && toque(teToca(p) ? "Respondido" : "Enviado hoy", { seguimiento: true }, undefined, "Seguimiento anotado"), toque("En visto", { visto: !p.visto }, !!p.visto));
    cuerpo.replaceChildren(...[el("header", { className: "portada" }, luz, el("div", { className: "quien" }, el("div", {}, el("h2", { textContent: p.cuenta.replace(/[._]/g, "$&\u200b") }), datos && el("small", { textContent: datos })),
      el("button", { type: "button", className: "estrella", textContent: p.destacado ? "★" : "☆", attr: { "aria-pressed": String(!!p.destacado), "aria-label": "Importante" }, on: { click: () => guardarFicha({ destacado: !p.destacado }, p.destacado ? "Ya no es importante" : "Marcada como importante") } })),
      recorrido()),
      el("a", { className: "b1 grande", href: `https://ig.me/m/${p.cuenta}`, target: "_blank", rel: "noopener" }, icono("ver"), "Abrir el chat"),
      p.aviso && p.estado === "Por contactar" && el("p", { className: "ojo-aviso", textContent: `Antes de escribir: ${p.aviso}` }),
      !bot?.conectado && manuales,
      sinRubro(p) && el("div", { className: "campo" }, el("span", { textContent: "¿Qué vende?" }), queVende("", (rubro) => guardarFicha({ rubro }, `Rubro: ${rubro}`), pista(p.cuenta, p.nombre, p.nota, p.detalle, p.aviso))),
      charla(p),
      !(sinRubro(p) && p.estado === "Por contactar") && mensajes(p),
      el("label", { className: "campo" }, el("span", { textContent: "Nota" }), el("input", { value: p.nota ?? "", maxLength: 300, placeholder: "Qué dijo, qué le prometiste", enterKeyHint: "done", on: { change: (e) => guardarFicha({ nota: e.target.value }, "Nota guardada") } })),
      p.demo ? el("a", { className: "b2", href: `${SITIO}/${p.demo}#yo`, target: "_blank" }, icono("panel"), "Ver su demo") : !cerrada(p) && tecla("panel", "Armar su demo", () => { h.close(); empezar(p); }, "b2"),
      el("details", { className: "mas-datos", open: abiertos, on: { toggle: (e) => { abiertos = e.currentTarget.open; } } }, el("summary", {}, "Datos y más opciones", icono("sigue")), el("div", { className: "ficha-cuerpo" }, ...[
        bot?.conectado && manuales,
        el("label", { className: "campo" }, el("span", { textContent: "Nombre de la tienda" }), el("input", { value: p.nombre ?? "", maxLength: 60, placeholder: "Como querés saludarla", enterKeyHint: "done", on: { change: (e) => e.target.value.trim() && guardarFicha({ nombre: e.target.value }, "Nombre guardado") } })),
        el("label", { className: "campo" }, el("span", { textContent: "WhatsApp" }), el("input", { type: "tel", value: p.wsp ?? "", placeholder: "099 123 456", enterKeyHint: "done", on: { change: (e) => guardarFicha({ wsp: e.target.value }, "WhatsApp guardado") } })),
        !sinRubro(p) && el("div", { className: "campo" }, el("span", { textContent: "Vende" }), queVende(p.rubro, (rubro) => guardarFicha({ rubro }, `Rubro: ${rubro}`))),
        el("label", { className: "campo" }, el("span", { textContent: "Estado" }), el("select", { on: { change: (e) => guardarFicha({ estado: e.target.value }, e.target.value) } }, ...ESTADOS.map((e) => el("option", { value: e, textContent: e, selected: e === p.estado })))),
        ["Pregunta hecha", "Contactado", "Respondió"].includes(p.estado) && el("div", { className: "toques" }, toque("Respondió un automático", { automatico: !p.automatico }, !!p.automatico, p.automatico ? "Marca quitada" : "Anotado: no cuenta como respuesta")),
        bot?.conectado && p.igsid && !cerrada(p) && el("div", { className: "toques" }, toque("Responde el bot", { humano: false }, !p.humano, "El bot sigue esta charla"), toque("Respondo yo", { humano: true }, !!p.humano, "El bot no escribe más en esta charla")),
        p.contacto ? el("p", { className: "ayuda", textContent: `Primer mensaje: ${dia(p.contacto)}. Último movimiento: ${dia(p.ultimo)}.` }) : null,
        p.estado !== "Cerrado" && tecla("borrar", "Borrar lead", borrar, "b2 borra")].filter(Boolean)))].filter(Boolean));
  }
  pintarFicha();
}
function nueva(armar) {
  const d = { cuenta: "", nombre: "", rubro: "" }, vende = queVende("", (r) => { d.rubro = r; });
  const pistas = () => vende.sugerir(pista(d.cuenta, d.nombre));
  const crear = async (e) => {
    e.preventDefault();
    if (!d.rubro) return avisar("Elegí qué vende.", true);
    try { const p = await mandar({ ...d, nueva: true }); h.close(); dentro = {}; hito = ""; armar(); avisar(`Sumada: ${p.cuenta}`); }
    catch (err) { avisar(err.message, true); }
  };
  const h = hoja("nueva", el("h2", { textContent: "Nueva cuenta" }), el("form", { className: "ficha-cuerpo", on: { submit: crear } }, el("label", { className: "campo" }, el("span", { textContent: "Usuario o link de Instagram" }), el("input", { autocomplete: "off", autocapitalize: "none", required: true, placeholder: "@tienda", on: { input: (e) => { d.cuenta = e.target.value; pistas(); } } })), el("label", { className: "campo" }, el("span", { textContent: "Nombre de la tienda" }), el("input", { maxLength: 60, autocomplete: "off", placeholder: "Como querés saludarla", on: { input: (e) => { d.nombre = e.target.value; pistas(); } } })), el("div", { className: "campo" }, el("span", { textContent: "¿Qué vende?" }), vende), el("button", { type: "submit", className: "b1 grande", textContent: "Sumar a la lista" })));
}

/* ---- Publicar: lo que sale solo en @deploy.uy, después de tu aprobación ---- */
let agendadas = null;
const pieza = (a) => `/p/${a}`, esVideo = (a) => a.endsWith(".mp4"), DOS = (n) => String(n).padStart(2, "0");
const CLASES = { reel: "Reel", foto: "Publicación", carrusel: "Carrusel" };
const fechaLocal = (ms) => { const f = new Date(ms); return `${f.getFullYear()}-${DOS(f.getMonth() + 1)}-${DOS(f.getDate())}T${DOS(f.getHours())}:${DOS(f.getMinutes())}`; };
const diaHora = (ms) => { const f = new Date(ms); return `${f.toLocaleDateString("es-UY", { weekday: "long", day: "numeric", month: "long" })}, ${DOS(f.getHours())}:${DOS(f.getMinutes())}`; };
const diaCorto = (ms) => { const f = new Date(ms); return `${f.toLocaleDateString("es-UY", { weekday: "short", day: "numeric" }).replace(/[.,]/g, "")} ${DOS(f.getHours())}:${DOS(f.getMinutes())}`; };
const rotulo = (p) => ({ aprobada: diaCorto(p.fecha), borrador: "Sin aprobar", saliendo: "Saliendo", publicada: "Publicada", error: "No salió" })[p.estado];
/** El video se mueve solo donde es protagonista; en la grilla queda quieto en su portada. */
function vistaPieza(p, vivo = false, sonido = false) {
  const [a] = p.archivos;
  if (!esVideo(a) || (!vivo && p.portada)) return el("img", { src: pieza(esVideo(a) ? p.portada : a), alt: "", loading: vivo ? "eager" : "lazy" });
  const v = el("video", { src: pieza(a) + (p.portada ? "" : "#t=1.5"), muted: true, playsInline: true, loop: true, preload: vivo ? "auto" : "metadata" });
  if (p.portada) v.poster = pieza(p.portada); if (vivo && !quieto.matches) v.autoplay = true;
  // En la ficha arranca con sonido, porque se abre con un toque. Si el navegador no lo deja, arranca en silencio y se activa desde los controles.
  if (sonido) { v.controls = true; v.muted = false; v.autoplay = false; v.setAttribute("controlslist", "nodownload noremoteplayback"); if (!quieto.matches) setTimeout(() => v.play().catch(() => { v.muted = true; v.play().catch(() => {}); })); }
  return v;
}
/** La primera tarde libre después de la última aprobada: 19:00. */
function proximoHueco() {
  const f = new Date(Math.max(Date.now(), ...(agendadas?.lista ?? []).filter((p) => p.estado === "aprobada").map((p) => p.fecha)));
  f.setDate(f.getDate() + 1); return f.setHours(19, 0, 0, 0);
}
async function publicar(sentido) {
  const cuerpo = el("div", { className: "agenda" }, el("i", { className: "sale-hueco hueso" })), armar = () => {
    const { lista: l, conectado } = agendadas, sale = l.filter((p) => ["aprobada", "saliendo"].includes(p.estado)).sort((a, b) => a.fecha - b.fecha)[0];
    // Como tu perfil: lo último en salir, arriba. Lo que te necesita va primero.
    const orden = [...l].sort((a, b) => (b.estado === "error") - (a.estado === "error") || b.fecha - a.fecha);
    cuerpo.replaceChildren(...[
      !conectado && el("p", { className: "ojo-aviso", textContent: "Instagram no está conectado. Podés cargar y aprobar, pero no sale nada hasta que lo conectes desde Hoy." }),
      sale && el("button", { type: "button", className: "sale", on: { click: () => editarPublicacion(sale, armar) } },
        el("span", { className: "sale-texto" }, el("small", { textContent: sale.estado === "saliendo" ? "Saliendo ahora" : `${sale.tipo === "foto" ? "Próxima" : "Próximo"} ${CLASES[sale.tipo].toLowerCase()}` }), el("b", { textContent: new Date(sale.fecha).toLocaleDateString("es-UY", { weekday: "long", day: "numeric" }).replace(",", "") }), el("strong", { textContent: `${DOS(new Date(sale.fecha).getHours())}:${DOS(new Date(sale.fecha).getMinutes())}` })),
        el("span", { className: "sale-pieza" }, vistaPieza(sale, true))),
      l.length ? el("div", { className: "perfil" }, ...orden.map((p) => el("button", { type: "button", className: `cuadro de-${p.estado}`, attr: { "aria-label": `${CLASES[p.tipo]}. ${rotulo(p)}` }, on: { click: () => editarPublicacion(p, armar) } }, vistaPieza(p), p.tipo !== "foto" && el("i", { className: "marca-tipo" }, icono(p.tipo === "reel" ? "video" : "copiar")), el("small", { textContent: rotulo(p) }))))
        : el("div", { className: "sale vacia" }, el("span", { className: "sale-texto" }, el("b", { textContent: "Cargá la primera" }), el("small", { textContent: "Elegís la foto o el video, el texto y la hora. Sale cuando la aprobás." }))),
    ].filter(Boolean));
  };
  const elegir = elegirFotos("mas", "Nueva publicación", true, (a) => cargarPiezas(a, armar), "b1 grande", "image/*,video/mp4,video/quicktime");
  mostrar(sentido, secciones("publicar"), el("div", { className: "cabeza" }, el("h1", {}, "Publicar")), cuerpo, el("div", { className: "dedo" }, elegir));
  if (agendadas) armar();
  try { agendadas = await api("publicaciones"); armar(); } catch (e) { if (agendadas) avisar(e.message, true); else cuerpo.replaceChildren(el("div", { className: "vacio" }, el("p", { textContent: e.message }), boton("Reintentar", () => publicar()))); }
}
/** Instagram pide JPG de hasta 1440 de ancho. La foto no se recorta nunca: si la forma no entra, se avisa. */
async function aJpg(archivo, { portada = false } = {}) {
  const img = await abrirArchivo(archivo), r = img.width / img.height;
  if (!portada && (r < 0.795 || r > 1.92)) throw new Error(`"${archivo.name}" es demasiado ${r < 1 ? "alta" : "ancha"} para Instagram. Usá 1080 × 1350.`);
  if (archivo.type === "image/jpeg" && img.width <= 1440 && archivo.size < 8e6) return archivo;
  const w = Math.min(img.width, 1440), c = lienzo(w, w / r), x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = "high"; x.drawImage(img, 0, 0, c.width, c.height);
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("No pude preparar esa foto."))), "image/jpeg", 0.95));
}
const subirPieza = async (b) => (await api("pieza", { method: "POST", body: b })).archivo;
async function cargarPiezas(archivos, armar) {
  const l = [...archivos].sort((a, b) => a.name.localeCompare(b.name, "es", { numeric: true })), videos = l.filter((a) => a.type.startsWith("video/")), fotos = l.filter((a) => !a.type.startsWith("video/"));
  if (!l.length) return;
  if (videos.length > 1 || (videos.length && fotos.length > 1)) return avisar("Un reel lleva un video y, si querés, una foto de portada.", true);
  if (fotos.length > 10) return avisar("Un carrusel lleva hasta 10 fotos.", true);
  if (videos[0]?.size > 60e6) return avisar("El video pesa más de 60 MB.", true);
  const botonera = $(".dedo .archivo"), dice = $("span", botonera), antes = dice.textContent; botonera.inert = true; dice.textContent = "Subiendo…";
  try {
    const p = { archivos: [], portada: "", texto: "", fecha: proximoHueco(), estado: "nueva" };
    if (videos.length) { const portada = fotos[0] && (await aJpg(fotos[0], { portada: true })); p.archivos.push(await subirPieza(videos[0])); if (portada) p.portada = await subirPieza(portada); }
    else { const listas = []; for (const f of fotos) listas.push(await aJpg(f)); for (const [i, f] of listas.entries()) { if (listas.length > 1) dice.textContent = `Subiendo ${i + 1} de ${listas.length}`; p.archivos.push(await subirPieza(f)); } }
    p.tipo = videos.length ? "reel" : fotos.length > 1 ? "carrusel" : "foto"; editarPublicacion(p, armar);
  } catch (e) { avisar(e.message, true); } finally { botonera.inert = false; dice.textContent = antes; }
}
function editarPublicacion(original, armar) {
  const p = { ...original, archivos: [...original.archivos] }, fija = ["saliendo", "publicada"].includes(p.estado), frente = el("div", { className: "pieza-frente" }), tira = el("div", { className: "pieza-tira" });
  const pintarPieza = () => {
    frente.replaceChildren(vistaPieza(p, true, true));
    tira.hidden = p.tipo !== "carrusel";
    tira.replaceChildren(...p.archivos.map((a, i) => el("button", { type: "button", disabled: fija || !i, attr: { "aria-label": i ? `Mover la foto ${i + 1} al lugar ${i}` : "Primera foto" }, on: { click: () => { p.archivos.splice(i - 1, 2, a, p.archivos[i - 1]); pintarPieza(); } } }, el("img", { src: pieza(a), alt: "" }), el("b", { textContent: i + 1 }))));
  };
  pintarPieza();
  const texto = el("textarea", { className: "globo", value: p.texto, maxLength: 2200, readOnly: fija, placeholder: "Texto de la publicación", attr: { "aria-label": "Texto de la publicación" } });
  const fecha = el("input", { type: "datetime-local", value: fechaLocal(p.fecha), min: fechaLocal(Date.now()) });
  const guardar_ = async (aprobar, dice) => {
    const cuando_ = new Date(fecha.value).getTime(); if (!cuando_) return avisar("Elegí el día y la hora.", true);
    if (aprobar && !texto.value.trim()) { texto.focus(); return avisar("Falta el texto de la publicación.", true); }
    botones.inert = true;
    try {
      const g = await api("publicacion", { method: "POST", body: JSON.stringify({ id: p.id, archivos: p.archivos, portada: p.portada, texto: texto.value, fecha: cuando_, aprobar }) });
      agendadas.lista = [...agendadas.lista.filter((x) => x.id !== g.id), g]; navigator.vibrate?.(12); armar(); d.close(); avisar(dice ?? `Sale el ${diaHora(g.fecha)}`);
    } catch (e) { avisar(e.message, true); } botones.inert = false;
  };
  const borrar = async () => {
    if (!(await confirmar("¿Borrar esta publicación?", p.estado === "publicada" ? "Sale de esta lista. En Instagram sigue publicada." : "Se borra del panel y no sale en Instagram.", "Borrar"))) return;
    try { await api(`publicacion/${p.id}`, { method: "DELETE" }); agendadas.lista = agendadas.lista.filter((x) => x.id !== p.id); armar(); d.close(); avisar("Borrada"); } catch (e) { avisar(e.message, true); }
  };
  const portada = p.tipo === "reel" && !fija && elegirFotos("foto", p.portada ? "Cambiar portada" : "Elegir portada", false, async ([a]) => { if (!a) return; try { p.portada = await subirPieza(await aJpg(a, { portada: true })); pintarPieza(); avisar("Portada lista"); } catch (e) { avisar(e.message, true); } });
  // Edits no se abre con el video puesto: se baja, se edita ahí y vuelve al mismo lugar, con su texto, su portada y su hora.
  const bajar = p.tipo === "reel" && el("a", { className: "b2", href: pieza(p.archivos[0]), download: `deployuy-${fechaLocal(p.fecha).slice(0, 10)}.mp4` }, icono("bajar"), el("span", { textContent: "Bajar video" }));
  const cambiarVideo = bajar && !fija && elegirFotos("video", "Cambiar video", false, async ([a]) => {
    if (!a) return; if (a.size > 60e6) return avisar("El video pesa más de 60 MB.", true);
    const dice = $("span", cambiarVideo); cambiarVideo.inert = botones.inert = true; dice.textContent = "Subiendo…";
    try { p.archivos = [await subirPieza(a)]; bajar.href = pieza(p.archivos[0]); pintarPieza(); avisar(`Video cambiado. Tocá "${aprobada ? "Guardar cambios" : "Aprobar y programar"}"`); } catch (e) { avisar(e.message, true); }
    cambiarVideo.inert = botones.inert = false; dice.textContent = "Cambiar video";
  }, "b2", "video/mp4,video/quicktime");
  const aprobada = p.estado === "aprobada";
  const botones = el("div", { className: "pieza-botones" }, ...(fija ? [p.link && el("a", { className: "b1 grande", href: p.link, target: "_blank", rel: "noopener", textContent: "Ver en Instagram" })]
    : [boton(aprobada ? "Guardar cambios" : "Aprobar y programar", () => guardar_(true), "b1 grande"), boton(aprobada ? "Pausar" : "Guardar sin aprobar", () => guardar_(false, aprobada ? "En pausa: no sale hasta que la apruebes" : "Guardada sin aprobar"))]), p.id && p.estado !== "saliendo" && boton("Borrar", borrar, "b2 vuelve"));
  const d = hoja("de-pieza", el("h2", { textContent: CLASES[p.tipo], tabIndex: -1, autofocus: true }), p.estado === "error" && el("p", { className: "ojo-aviso", attr: { role: "alert" }, textContent: p.error }), frente, tira, tira.hidden || fija ? null : el("small", { textContent: "Tocá una foto para adelantarla un lugar." }), bajar && el("div", { className: cambiarVideo ? "par" : "" }, ...[bajar, cambiarVideo].filter(Boolean)), cambiarVideo && el("small", { textContent: "Para editarlo: bajalo, abrilo en Edits y subilo con Cambiar video." }), portada, texto,
    fija ? el("p", { className: "ayuda", textContent: p.estado === "saliendo" ? "Está saliendo. Puede demorar unos minutos." : `Publicada el ${diaHora(p.salio)}` }) : el("label", { className: "campo" }, el("span", { textContent: "Sale en @deploy.uy" }), fecha), botones);
}

/* Clientes: lo que ya está funcionando. Una cuenta marcada como Cerrado aparece sola. */
let clientela = null;
const deudor = (c) => Math.max((c.total || 0) - (c.cobrado || 0), 0);
const corta = (f) => new Date(`${f}T12:00:00`).toLocaleDateString("es-UY", { day: "numeric", month: "short", year: "2-digit" }).replace(".", "");
const enDias = (f) => Math.ceil((new Date(`${f}T12:00:00`) - Date.now()) / DIA);
const pesos = (n) => `$${(n || 0).toLocaleString("es-UY")}`;
const faltanDias = (n) => (n < -1 ? `hace ${-n} días` : n === -1 ? "ayer" : n === 0 ? "hoy" : n === 1 ? "mañana" : `en ${n} días`);
/** Lo próximo de un cliente: la entrega si todavía no pasó, y si no, la renovación. */
function proximo(c) {
  const e = c.entrega && enDias(c.entrega), r = c.renueva && enDias(c.renueva);
  if (c.entrega && e >= 0) return { tipo: "Entrega", n: e, f: c.entrega };
  return c.renueva ? { tipo: r < 0 ? "Venció" : "Renueva", n: r, f: c.renueva } : null;
}
/** El año que viene en una órbita: hoy al frente, los meses alrededor y cada cliente en su fecha. Se gira con el dedo. */
function anillo(alTocar) {
  const nodo = el("div", { className: "anio" }); let cosas = [], g = quieto.matches ? 0 : -2.4, v = 0, dedo = null, W = 0;
  const poner = ({ nodo: n, a }) => { const t = a + g, z = Math.cos(t), x = Math.sin(t), r = W * 0.4; n.style.transform = `translate(-50%,-50%) translate(${x * r}px,${z * r * 0.34 - x * r * 0.2}px) scale(${0.62 + 0.38 * (z + 1) / 2})`; n.style.opacity = 0.28 + 0.72 * (z + 1) / 2; n.style.zIndex = Math.round((z + 1) * 50); };
  const arrancar = motor(nodo, (dt) => { if (!dedo) { g += v * dt; v *= Math.exp(-dt * 3); if (Math.abs(v) < 0.5) g += (Math.round(g / (Math.PI * 2)) * Math.PI * 2 - g) * (1 - Math.exp(-dt * 3.4)); } cosas.forEach(poner); return !!dedo || Math.abs(v) > 0.02 || Math.abs(g - Math.round(g / (Math.PI * 2)) * Math.PI * 2) > 0.002; });
  nodo.cargar = (todos) => {
    const ang = (n) => (Math.min(n, 364) / 365) * Math.PI * 2; cosas = [];
    for (let i = 0; i < 73; i++) cosas.push({ nodo: el("i"), a: (i / 73) * Math.PI * 2 });
    for (let m = 1; m <= 11; m++) { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + m); cosas.push({ nodo: el("span", { textContent: d.toLocaleDateString("es-UY", { month: "short" }).replace(".", "") }), a: ang((d - Date.now()) / DIA) }); }
    cosas.push({ nodo: el("b", { textContent: "Hoy" }), a: 0 });
    for (const c of todos) for (const [f, t] of [[c.entrega, "Entrega"], [c.renueva, "Renovación"]]) { const n = f ? enDias(f) : -1; if (n >= 0 && n < 365) cosas.push({ nodo: el("button", { type: "button", className: t === "Entrega" ? "entrega" : "", textContent: c.nombre[0].toUpperCase(), attr: { "aria-label": `${t} de ${c.nombre}: ${corta(f)}` }, on: { click: () => alTocar(c) } }), a: ang(n) }); }
    nodo.replaceChildren(...cosas.map((x) => x.nodo)); arrancar();
  };
  new ResizeObserver(() => { W = nodo.clientWidth; arrancar(); }).observe(nodo);
  nodo.addEventListener("pointerdown", (e) => { if (dedo) return; dedo = { id: e.pointerId, x: e.clientX, t: e.timeStamp, va: false }; v = 0; });
  nodo.addEventListener("pointermove", (e) => { if (e.pointerId !== dedo?.id) return; const d = e.clientX - dedo.x; if (!dedo.va) { if (Math.abs(d) < 8) return; nodo.setPointerCapture(e.pointerId); dedo.va = true; } const k = d / (W * 0.4); g += k; v = Math.max(-8, Math.min(8, k / Math.max(0.004, (e.timeStamp - dedo.t) / 1000))); dedo.x = e.clientX; dedo.t = e.timeStamp; arrancar(); });
  for (const t of ["pointerup", "pointercancel"]) nodo.addEventListener(t, (e) => { if (e.pointerId === dedo?.id) { if (e.timeStamp - dedo.t > 90) v = 0; dedo = null; arrancar(); } });
  return nodo;
}
/** Cuánto pagó, como un anillo que se completa. */
const pagado = (c) => { const k = c.total ? Math.min(1, (c.cobrado || 0) / c.total) : 0, n = el("i", { className: `aro${c.total ? "" : " sin"}`, textContent: (c.nombre[0] ?? "?").toUpperCase(), attr: { "aria-hidden": "true" } }); n.style.setProperty("--c", k); return n; };
async function clientes(sentido) {
  const num = el("b"), texto = el("span"), cuerpo = el("div", { className: "clientela" });
  const abrir = (c) => fichaCliente(c, () => armar()), orbita = anillo(abrir);
  const armar = () => {
    const suyos = new Set(clientela.map((c) => c.id)), urge = (c) => { const p = proximo(c); return p ? p.n : 9999; };
    const todos = [...clientela, ...(fichas ?? []).filter((p) => p.estado === "Cerrado" && !suyos.has(p.cuenta)).map((p) => ({ id: p.cuenta, nombre: p.nombre || p.cuenta }))].sort((a, b) => urge(a) - urge(b));
    const debe = todos.reduce((n, c) => n + deudor(c), 0), cobrado = todos.reduce((n, c) => n + (c.cobrado || 0), 0);
    num.textContent = pesos(debe); texto.textContent = `por cobrar. Cobrado: ${pesos(cobrado)}`; orbita.cargar(todos);
    cuerpo.replaceChildren(...(todos.length ? todos.map((c) => {
      const p = proximo(c), d = deudor(c);
      return el("button", { type: "button", on: { click: () => abrir(c) } }, pagado(c), el("span", {}, el("b", { textContent: c.nombre }), el("small", { className: p && p.n <= 7 ? "ya" : "", textContent: p ? `${p.tipo} ${faltanDias(p.n)}` : "Sin fechas cargadas" })), el("em", {}, d ? pesos(d) : c.total ? "Pagado" : "", d > 0 && el("small", { textContent: "debe" })));
    }) : [el("p", { className: "ayuda", textContent: "Todavía no hay clientes. Cuando marcás una cuenta como Cerrada, aparece acá." })]));
  };
  const nuevo = () => abrir({ id: `c-${Date.now().toString(36)}`, nombre: "" });
  mostrar(sentido, secciones("clientes"), el("section", { className: "orbe caja" }, el("h1", { textContent: "Clientes" }), el("button", { type: "button", className: "redondo", attr: { "aria-label": "Nuevo cliente" }, on: { click: nuevo } }, icono("mas")), el("div", { className: "orbe-cifra" }, num, texto), orbita), cuerpo);
  if (clientela) armar(); else cuerpo.replaceChildren(el("i", { className: "cuenta-fila hueso" }));
  try { [clientela, fichas] = await Promise.all([api("clientes"), api("prospectos")]); if (history.state?.vista === "clientes") armar(); }
  catch (e) { avisar(e.message, true); }
}
function fichaCliente(c, armar) {
  const cuerpo = el("div", { className: "ficha-cuerpo" });
  const h = hoja("prospecto", cuerpo);
  const abrir = (t, href, ic = "ver") => href && el("a", { className: "b2", href, target: "_blank", rel: "noopener" }, icono(ic), t);
  const guardar_ = async (cambio, dicho) => {
    const nuevo = await api("cliente", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: c.id, nombre: c.nombre, ...cambio }) });
    c = nuevo; clientela = [...clientela.filter((x) => x.id !== c.id), c]; navigator.vibrate?.(12); avisar(dicho); armar(); pintarCliente(false);
  };
  const portada = (titulo, sub) => el("header", { className: "portada" }, el("i", { className: "luz", style: `--v:${c.total ? Math.min(1, (c.cobrado || 0) / c.total) : 0}` }), el("div", { className: "quien" }, el("div", {}, el("h2", { textContent: titulo }), sub && el("small", { textContent: sub }))),
    c.total > 0 && el("div", { className: "barra" }, el("i", { style: `--c:${Math.min(1, (c.cobrado || 0) / c.total)}` }), el("span", { textContent: `Cobrado ${pesos(c.cobrado)}` }), el("span", { textContent: `de ${pesos(c.total)}` })));
  const cobrar = () => {
    const monto = el("input", { type: "number", inputMode: "numeric", min: 1, max: deudor(c), value: deudor(c), attr: { "aria-label": "Monto cobrado" } });
    const zona = el("form", { className: "cobro", on: { submit: async (e) => { e.preventDefault(); const n = Math.round(Number(monto.value)); if (!(n > 0) || n > deudor(c)) return avisar(`Poné un monto entre $1 y ${pesos(deudor(c))}.`, true); try { await guardar_({ cobrado: (c.cobrado || 0) + n }, `Cobro anotado: ${pesos(n)}`); } catch (err) { avisar(err.message, true); } } } }, el("label", { className: "campo" }, el("span", { textContent: "Monto cobrado" }), monto), el("button", { type: "submit", className: "b1", textContent: "Anotar" }));
    return zona;
  };
  const pintarCliente = (editar) => {
    if (!editar) {
      const d = deudor(c), r = c.renueva ? enDias(c.renueva) : null, fecha_ = (t, f) => f && el("div", {}, el("dt", { textContent: t }), el("dd", {}, corta(f), el("small", { textContent: faltanDias(enDias(f)) })));
      const cobro = d > 0 && boton(`Anotar cobro`, () => { const z = cobrar(); cobro.replaceWith(z); z.querySelector("input").select(); }, "b1 grande");
      const unAnio = () => { const f = new Date(`${c.renueva}T12:00:00`); f.setFullYear(f.getFullYear() + 1); return f.toLocaleDateString("en-CA"); };
      return cuerpo.replaceChildren(...[portada(c.nombre, c.persona), cobro,
        r !== null && r <= 30 && boton("Ya renovó", async () => { if (!(await confirmar(`¿${c.nombre} renovó?`, `La próxima renovación pasa al ${corta(unAnio())}.`, "Sí, renovó"))) return; try { await guardar_({ renueva: unAnio() }, "Renovación anotada"); } catch (e) { avisar(e.message, true); } }, `${d > 0 ? "b2" : "b1"} grande`),
        (c.sitio || c.panel) && el("div", { className: "toques" }, ...[abrir("Ver tienda", c.sitio), abrir("Su panel", c.panel, "panel")].filter(Boolean)),
        (c.entrega || c.renueva) && el("dl", { className: "datos fechas" }, ...[fecha_("Entrega", c.entrega), fecha_("Renovación", c.renueva)].filter(Boolean)),
        c.nota && el("p", { className: "ojo-aviso", textContent: c.nota }),
        c.enlaces?.length && el("div", { className: "enlaces" }, ...c.enlaces.filter(([, u]) => u.startsWith("https://")).map(([t, u]) => abrir(t, u))),
        tecla("editar", "Editar datos", () => pintarCliente(true), "b2")].filter(Boolean));
    }
    const campos = [["nombre", "Nombre", "text"], ["persona", "Contacto", "text"], ["total", "Precio ($)", "number"], ["cobrado", "Cobrado ($)", "number"], ["entrega", "Entrega prometida", "date"], ["renueva", "Renovación", "date"], ["sitio", "Link de la tienda", "url"], ["panel", "Link de su panel", "url"], ["nota", "Nota (sin contraseñas)", "text"]];
    const entradas = campos.map(([k, , type]) => [k, el("input", { type, value: c[k] || "" })]), campo = (i) => el("label", { className: "campo" }, el("span", { textContent: campos[i][1] }), entradas[i][1]);
    cuerpo.replaceChildren(portada(c.nombre || "Nuevo cliente", ""), campo(0), campo(1), el("div", { className: "par" }, campo(2), campo(3)), el("div", { className: "par" }, campo(4), campo(5)), campo(6), campo(7), campo(8),
      boton("Guardar", async () => { try { await guardar_(Object.fromEntries(entradas.map(([k, e]) => [k, e.value])), "Guardado"); } catch (e) { avisar(e.message, true); } }, "b1 grande"));
  };
  pintarCliente(!c.nombre);
  return h;
}

document.querySelector("body > header")?.remove();
if (!history.state) history.replaceState({ paso: 0 }, "");
pintar();
