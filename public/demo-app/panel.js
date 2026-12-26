/* Panel privado para crear demos desde el celular. Las fotos se achican en el teléfono antes de subir. */
const PALETAS = JSON.parse(document.getElementById("paletas").textContent);
const SITIO = "https://deployuy.com/demo";
const $ = (s, r = document) => r.querySelector(s);
const app = $("#app");
const el = (t, p = {}, ...h) => { const { on = {}, attr = {}, ...r } = p; const e = Object.assign(document.createElement(t), r); for (const k in on) e.addEventListener(k, on[k]); for (const k in attr) e.setAttribute(k, attr[k]); e.append(...h.flat().filter((x) => x != null && x !== false)); return e; };
const boton = (texto, f, clase = "b2") => el("button", { type: "button", className: clase, textContent: texto, on: { click: f } });
const src = (f) => `/f/${f}`;
let t;
function avisar(m, mal = false) { const a = $("#aviso"); a.textContent = m; a.className = mal ? "ver mal" : "ver"; clearTimeout(t); t = setTimeout(() => { a.className = ""; }, mal ? 6000 : 2600); }

async function api(ruta, op = {}) {
  let r;
  try { r = await fetch(`/panel/api/${ruta}`, { ...op, redirect: "error", headers: { "X-Panel": "1", ...op.headers } }); }
  catch { throw new Error(navigator.onLine ? "Se cortó la conexión o venció tu sesión. Recargá la página: lo que cargaste queda guardado." : "No tenés internet. Lo que cargaste queda guardado."); }
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error ?? "Algo falló. Probá otra vez.");
  return d;
}
function confirmar(titulo, texto) {
  const q = $("#confirmar"); $("#q-t").textContent = titulo; $("#q-p").textContent = texto; q.showModal();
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
const subir = async (blob) => (await api(`foto?id=${F.id}`, { method: "POST", body: blob })).foto;
async function abrirArchivo(a) { try { return await createImageBitmap(a, { imageOrientation: "from-image" }); } catch { throw new Error(`No pude abrir "${a.name}". Probá con una captura de pantalla de esa foto.`); } }
async function abrirSubida(f) { const r = await fetch(src(f)); if (!r.ok) throw new Error("Esa foto ya no está. Subila de nuevo."); return createImageBitmap(await r.blob()); }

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
function recortar(foto, hayMas) {
  return new Promise((ok) => {
    const d = $("#recorte"), img = $("#r-img"), caja = $("#r-caja");
    let c = { x: 0, y: 0, w: 1, h: 1 };
    const pintar = () => Object.assign(caja.style, { left: `${c.x * 100}%`, top: `${c.y * 100}%`, width: `${c.w * 100}%`, height: `${c.h * 100}%` });
    img.src = src(foto); $("#r-todas").checked = false; $("#r-todas-l").hidden = !hayMas; pintar(); d.showModal();
    caja.onpointerdown = (e) => {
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
    const fin = (v) => { d.close(); ok(v); };
    $("#r-no").onclick = () => fin(null); d.oncancel = () => ok(null);
    $("#r-si").onclick = () => fin({ caja: { ...c }, todas: $("#r-todas").checked });
  });
}

/* ---- Borrador ---- */
let F = null;
const nuevoId = () => [...crypto.getRandomValues(new Uint8Array(8))].map((b) => b.toString(16).padStart(2, "0")).join("");
const vacia = () => ({ id: nuevoId(), slug: "", nombre: "", frase: "", datos: "Envíos a todo el país, Pagá como quieras", paleta: "bordo", logo: "", portada: "", foco: [50, 30], productos: [], desde: Date.now() });
const guardar = () => { if (F) localStorage.setItem("borrador", JSON.stringify(F)); };
function borrador() { try { const b = JSON.parse(localStorage.getItem("borrador")); return b && Date.now() - b.desde < 6 * 86400000 ? b : null; } catch { return null; } }
const tirar = () => { localStorage.removeItem("borrador"); F = null; };

/* ---- Instalar como aplicación ---- */
let instalador = null;
const instalar = boton("Instalar en el celular", async () => { instalador?.prompt(); await instalador?.userChoice; instalador = null; instalar.hidden = true; }, "b2 grande");
instalar.hidden = true;
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); instalador = e; instalar.hidden = false; });
addEventListener("appinstalled", () => { instalar.hidden = true; avisar("Instalada: buscá el ícono Demos"); });

/* ---- Lista ---- */
const dia = (ms) => new Date(ms).toLocaleDateString("es-UY", { day: "numeric", month: "short" });
async function copiar(texto) {
  try { await navigator.clipboard.writeText(texto); avisar("Link copiado"); }
  catch { avisar("No pude copiarlo. Mantené apretado el link para copiarlo.", true); }
}
async function lista() {
  F = null; scrollTo(0, 0);
  const b = borrador();
  const cuerpo = el("div", { className: "lista" }, el("p", { className: "cargando", textContent: "Cargando…" }));
  app.replaceChildren(boton("Nueva demo", async () => {
    if (borrador() && !(await confirmar("¿Empezar de cero?", "Tenés una demo sin terminar. Si empezás otra, se pierde."))) return;
    F = vacia(); guardar(); formulario();
  }, "b1 grande"), b && el("button", { type: "button", className: "seguir", on: { click: () => { F = b; formulario(); } } }, el("b", { textContent: b.slug ? "Seguir editando" : "Seguir con la que empezaste" }), el("span", { textContent: `${b.nombre || "Sin nombre"} · ${b.productos.length} productos` })) || "", cuerpo, instalar);
  try {
    const demos = await api("demos");
    if (!demos.length) return cuerpo.replaceChildren(el("p", { className: "cargando", textContent: "Todavía no creaste ninguna demo." }));
    cuerpo.replaceChildren(...demos.map(tarjeta));
  } catch (e) { cuerpo.replaceChildren(el("p", { className: "cargando", textContent: e.message }), boton("Reintentar", () => location.reload())); }
}
function tarjeta(d) {
  const link = `${SITIO}/${d.slug}`, venc = d.vence < Date.now();
  const v = d.visitas;
  return el("article", { className: "demo" }, el("img", { src: src(d.portada), alt: "", loading: "lazy" }), el("div", {},
    el("h2", { textContent: d.nombre }), el("p", { className: "link", textContent: link.replace("https://", "") }),
    el("p", { textContent: v?.n ? `Abierta ${v.n === 1 ? "1 vez" : `${v.n} veces`}, la última el ${dia(v.ultima)}` : "Todavía no la abrieron" }),
    el("p", { className: venc ? "mal" : "", textContent: `${venc ? "Venció" : "Vence"} el ${dia(d.vence)}` })),
    el("div", { className: "acciones" }, boton("Copiar link", () => copiar(link), "b1"), el("a", { className: "b2", href: `${link}#yo`, target: "_blank", textContent: "Ver" }),
      boton("Editar", async () => {
        const b = borrador();
        if (b && b.id !== d.id && !(await confirmar("¿Editar esta?", "Tenés otra demo sin terminar. Si seguís, se pierde."))) return;
        F = { ...vacia(), ...d, datos: d.datos.join(", "), productos: d.productos.map((p) => ({ foto: p.foto, sinFondo: p.sinFondo, nombre: p.nombre, precio: p.precio, talles: p.talles.join(", ") })) }; guardar(); formulario();
      }),
      boton("Renovar 15 días", async () => { try { await api(`demo/${d.slug}/renovar`, { method: "POST" }); avisar("Renovada"); lista(); } catch (e) { avisar(e.message, true); } }),
      boton("Borrar", async () => { if (!(await confirmar(`¿Borrar la demo de ${d.nombre}?`, "El link deja de funcionar y se borran las fotos. No se puede deshacer."))) return; try { await api(`demo/${d.slug}`, { method: "DELETE" }); if (borrador()?.id === d.id) tirar(); avisar("Demo borrada"); lista(); } catch (e) { avisar(e.message, true); } }, "b2 rojo")));
}

/* ---- Formulario ---- */
let subiendo = 0;
const elegirFotos = (texto, multiple, f, clase = "b2") => el("label", { className: `${clase} archivo` }, texto, el("input", { type: "file", accept: "image/*", multiple, on: { change: (e) => { const a = [...e.target.files]; e.target.value = ""; if (a.length) f(a); } } }));
const campo = (etiqueta, clave, extra = {}, ayuda) => el("label", { className: "campo" }, el("span", { textContent: etiqueta }), el("input", { value: F[clave], ...extra, on: { input: (e) => { F[clave] = e.target.value; guardar(); } } }), ayuda && el("small", { textContent: ayuda }));

function formulario() {
  scrollTo(0, 0);
  const logo = el("div", { className: "fila-foto" }), portada = el("div"), productos = el("div", { className: "productos" }), cuenta = el("p", { className: "ayuda" }), estado = el("p", { className: "ayuda", attr: { role: "status" } });
  const crear = boton(F.slug ? "Guardar cambios" : "Crear demo", enviar, "b1 grande");
  const bloquear = () => { crear.disabled = subiendo > 0; estado.textContent = subiendo ? `Subiendo ${subiendo} ${subiendo === 1 ? "foto" : "fotos"}…` : ""; };

  async function cargar(archivos, listo, opciones = []) {
    subiendo += archivos.length; bloquear();
    for (const a of archivos) {
      try { const img = await abrirArchivo(a); const blob = await achicar(img, null, ...opciones); const foto = await subir(blob); img.close?.(); listo(foto, !!blob.sinFondo); guardar(); }
      catch (e) { avisar(e.message, true); }
      subiendo--; bloquear();
    }
  }
  const verLogo = () => logo.replaceChildren(F.logo ? el("img", { src: src(F.logo), alt: "Logo", className: "redonda" }) : "", elegirFotos(F.logo ? "Cambiar logo" : "Subir logo", false, (a) => cargar(a, (f) => { F.logo = f; verLogo(); }, [400, 400])), F.logo && boton("Recortar", async () => { await recorteDe(F.logo, (f) => { F.logo = f; }); verLogo(); }), F.logo && boton("Quitar", () => { F.logo = ""; guardar(); verLogo(); }));

  function verPortada() {
    const punto = el("i"), ubicar = () => { punto.style.left = `${F.foco[0]}%`; punto.style.top = `${F.foco[1]}%`; }; ubicar();
    portada.replaceChildren(F.portada ? el("div", { className: "portada", on: { click: (e) => { const r = e.currentTarget.getBoundingClientRect(); F.foco = [Math.round(((e.clientX - r.left) / r.width) * 100), Math.round(((e.clientY - r.top) / r.height) * 100)]; ubicar(); guardar(); } } }, el("img", { src: src(F.portada), alt: "Portada" }), punto) : "",
      F.portada ? el("p", { className: "ayuda", textContent: "Tocá la cara o la prenda: esa parte siempre queda a la vista." }) : "",
      el("div", { className: "fila" }, elegirFotos(F.portada ? "Cambiar portada" : "Subir portada", false, (a) => cargar(a, (f) => { F.portada = f; F.foco = [50, 30]; verPortada(); }, [1440, 2400])), F.portada && boton("Recortar", async () => { await recorteDe(F.portada, (f) => { F.portada = f; }, 1440); verPortada(); })));
  }
  async function recorteDe(foto, poner, maxW) {
    const r = await recortar(foto, false); if (!r) return;
    try { avisar("Recortando…"); poner(await subir(await achicar(await abrirSubida(foto), r.caja, maxW))); guardar(); avisar("Listo"); } catch (e) { avisar(e.message, true); }
  }
  async function recortarProducto(p) {
    const r = await recortar(p.foto, F.productos.length > 1); if (!r) return;
    try {
      avisar("Recortando…");
      const base = await abrirSubida(p.foto), { width: w, height: h } = base;
      const tarea = async (q) => { const i = q === p ? base : await abrirSubida(q.foto); if (i.width === w && i.height === h) { const b = await achicar(i, r.caja); q.foto = await subir(b); q.sinFondo = !!b.sinFondo; } };
      await tarea(p);
      if (r.todas) for (const q of F.productos) if (q !== p) await tarea(q);
      guardar(); avisar("Listo");
    } catch (e) { guardar(); avisar(e.message, true); }
    verProductos();
  }
  function verProductos() {
    cuenta.textContent = `${F.productos.length} de 24. Mínimo 3; entre 6 y 12 queda mejor. Los 4 primeros van en grande.`;
    productos.replaceChildren(...F.productos.map((p, i) => {
      const entrada = (etiqueta, clave, extra) => el("label", { className: "campo" }, el("span", { textContent: etiqueta }), el("input", { value: p[clave], ...extra, on: { input: (e) => { p[clave] = e.target.value; guardar(); } } }));
      return el("article", { className: "prod" }, el("img", { src: src(p.foto), alt: `Producto ${i + 1}`, className: p.sinFondo ? "suelta" : "", loading: "lazy" }), el("div", {},
        entrada("Nombre", "nombre", { maxLength: 50, placeholder: `Producto ${i + 1}` }), el("div", { className: "dos" }, entrada("Precio $", "precio", { type: "number", inputMode: "numeric", min: 1 }), entrada("Talles", "talles", { placeholder: "S, M, L o 38, 39" })),
        el("div", { className: "fila" }, boton("Recortar", () => recortarProducto(p)), i > 0 && boton("Primero", () => { F.productos.splice(i, 1); F.productos.unshift(p); guardar(); verProductos(); }), boton("Quitar", () => { F.productos.splice(i, 1); guardar(); verProductos(); }, "b2 rojo"))));
    }));
  }
  const todos = { precio: "", talles: "" };
  const paraTodos = (etiqueta, clave, extra) => el("label", { className: "campo" }, el("span", { textContent: etiqueta }), el("input", { ...extra, on: { input: (e) => { todos[clave] = e.target.value; } } }));

  async function enviar() {
    if (subiendo) return;
    const faltan = F.productos.findIndex((p) => !(Number(p.precio) > 0));
    if (F.nombre.trim().length < 2) { avisar("Falta el nombre de la tienda.", true); return $("#f-nombre input").focus(); }
    if (F.productos.length < 3) return avisar("Subí al menos 3 fotos de productos.", true);
    if (faltan >= 0) { avisar(`Falta el precio del producto ${faltan + 1}.`, true); return productos.children[faltan].querySelector("input[type=number]").focus(); }
    crear.disabled = true; crear.textContent = "Guardando…";
    try {
      const og = await imagenLink();
      const r = await api("demo", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...F, og, datos: F.datos.split(",") }) });
      tirar(); creada(r);
    } catch (e) { avisar(e.message, true); crear.disabled = false; crear.textContent = F.slug ? "Guardar cambios" : "Crear demo"; }
  }

  const paletas = el("fieldset", { className: "paletas" }, el("legend", { textContent: "Colores" }), ...Object.entries(PALETAS).map(([k, p]) => el("label", {}, el("input", { type: "radio", name: "paleta", value: k, checked: F.paleta === k, on: { change: () => { F.paleta = k; guardar(); } } }), el("span", { className: "muestra", style: `background:linear-gradient(90deg,${p.p} 60%,${p.s} 60%)` }), el("span", { textContent: p.nombre }))));
  const nombre = campo("Nombre de la tienda", "nombre", { maxLength: 40, autocomplete: "off" }, F.slug ? `El link no cambia: ${SITIO.replace("https://", "")}/${F.slug}` : "Con este nombre se arma el link."); nombre.id = "f-nombre";
  app.replaceChildren(boton("Volver", () => { guardar(); lista(); }, "b2 volver"), el("h1", { textContent: F.slug ? `Editar ${F.nombre}` : "Nueva demo" }),
    el("section", {}, el("h2", { textContent: "La tienda" }), nombre, campo("Frase de portada (opcional)", "frase", { maxLength: 60, placeholder: "Lo nuevo ya está en la tienda" }), campo("Datos de la cinta", "datos", { maxLength: 160 }, "Separados por coma. Poné solo lo que la tienda dice en su Instagram."), paletas, logo),
    el("section", {}, el("h2", { textContent: "Portada" }), el("p", { className: "ayuda", textContent: "La mejor foto, vertical y con una persona si hay. Si no subís ninguna, va la del primer producto." }), portada),
    el("section", {}, el("h2", { textContent: "Productos" }), cuenta, elegirFotos("Subir fotos de productos", true, (a) => {
      const lugar = 24 - F.productos.length; if (a.length > lugar) avisar(`Entran ${lugar} más. El resto no se subió.`, true);
      cargar(a.slice(0, lugar), (foto, sinFondo) => { F.productos.push({ foto, sinFondo, nombre: "", precio: "", talles: "" }); verProductos(); });
    }, "b1"), el("p", { className: "ayuda", textContent: "Ropa: subí la foto normal. Championes y bolsos: si los recortás del fondo en la galería del celular y subís esa imagen, salen sueltos sobre el color." }), el("div", { className: "todos" }, paraTodos("Precio para todos", "precio", { type: "number", inputMode: "numeric", min: 1 }), paraTodos("Talles para todos", "talles", { placeholder: "S, M, L o 38, 39" }), boton("Completar los vacíos", () => { for (const p of F.productos) for (const k of ["precio", "talles"]) if (!p[k] && todos[k]) p[k] = todos[k]; guardar(); verProductos(); })), productos),
    el("div", { className: "pie" }, estado, crear));
  verLogo(); verPortada(); verProductos(); bloquear();
}
function creada({ link }) {
  scrollTo(0, 0);
  app.replaceChildren(el("div", { className: "listo" }, el("h1", { textContent: "Demo lista" }), el("p", { className: "link", textContent: link.replace("https://", "") }), boton("Copiar link", () => copiar(link), "b1 grande"), el("a", { className: "b2", href: `${link}#yo`, target: "_blank", textContent: "Ver cómo quedó" }), el("p", { className: "ayuda", textContent: "Revisala antes de mandarla. Los precios que cargaste se muestran como ejemplo." }), boton("Volver a mis demos", lista)));
}
lista();
