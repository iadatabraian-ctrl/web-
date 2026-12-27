/* Tienda de demostración. Carrito, pedidos y cambios viven en localStorage: nada de lo que se escribe sale del teléfono. */
const D = JSON.parse(document.getElementById("datos").textContent);
const $ = (s, r = document) => r.querySelector(s);
const leer = (k, v) => { try { return JSON.parse(localStorage.getItem(`demo-${D.slug}-${k}`)) ?? v; } catch { return v; } };
const guardar = (k, v) => { try { localStorage.setItem(`demo-${D.slug}-${k}`, JSON.stringify(v)); } catch { /* modo privado: sigue sin guardar */ } };
const pesos = (n) => "$\u00a0" + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
const el = (t, p = {}, ...h) => { const e = Object.assign(document.createElement(t), p); e.append(...h.filter((x) => x != null)); return e; };

// Precio y stock pueden venir cambiados desde el panel de ejemplo.
let cambios = leer("cambios", {});
const producto = (id) => { const p = D.productos.find((x) => x.id === id); return p && { ...p, stock: 5, ...cambios[id] }; };
function pintarPrecios() { document.querySelectorAll("[data-precio]").forEach((n) => { const p = producto(n.dataset.precio); n.textContent = p.stock > 0 ? pesos(p.precio) : `${pesos(p.precio)} · Agotado`; }); }

let carrito = leer("carrito", []).filter((l) => producto(l.id));
let t;
function avisar(m) { const a = $("#aviso"); a.textContent = m; a.classList.remove("fuera"); clearTimeout(t); t = setTimeout(() => a.classList.add("fuera"), 2600); }
function contar() { const n = carrito.reduce((s, l) => s + l.cant, 0); document.querySelectorAll("[data-cuenta]").forEach((b) => { b.textContent = n; b.hidden = !n; }); guardar("carrito", carrito); }
const enCarrito = (id) => carrito.filter((l) => l.id === id).reduce((s, l) => s + l.cant, 0);
const total = () => carrito.reduce((s, l) => s + producto(l.id).precio * l.cant, 0);

/** Productos con stock para sugerir, empezando por los que siguen al último de la lista `fuera`. */
function otros(fuera, n) {
  const i = D.productos.findIndex((p) => p.id === fuera.at(-1)) + 1;
  return [...D.productos.slice(i), ...D.productos.slice(0, i)].filter((p) => !fuera.includes(p.id) && producto(p.id).stock > 0).slice(0, n).map((p) => {
    const b = el("button", { type: "button" }, el("span", { className: p.sinFondo ? "marco suelto" : "marco" }, el("img", { src: D.base + p.foto, alt: "" })), el("span", { className: "nombre", textContent: p.nombre }), el("span", { className: "precio", textContent: pesos(producto(p.id).precio) }));
    b.dataset.ver = p.id;
    return b;
  });
}

// Ficha
const zoom = $("#p-zoom");
function acercar(si, x = 0.5, y = 0.5) {
  zoom.classList.toggle("cerca", si); zoom.setAttribute("aria-label", si ? "Alejar la foto" : "Acercar la foto");
  if (si) { zoom.scrollLeft = zoom.scrollWidth * x - zoom.clientWidth / 2; zoom.scrollTop = zoom.scrollHeight * y - zoom.clientHeight / 2; }
}
zoom.addEventListener("click", (e) => { const r = zoom.getBoundingClientRect(); acercar(!zoom.classList.contains("cerca"), e.detail ? (e.clientX - r.left) / r.width : 0.5, e.detail ? (e.clientY - r.top) / r.height : 0.5); });
function pasar(n) { const i = D.productos.findIndex((p) => p.id === actual.id); verProducto(D.productos.at((i + n) % D.productos.length).id); }
document.querySelectorAll("[data-pasar]").forEach((b) => b.addEventListener("click", () => pasar(Number(b.dataset.pasar))));
let toque;
zoom.addEventListener("touchstart", (e) => { toque = e.touches.length === 1 && !zoom.classList.contains("cerca") ? e.touches[0] : null; }, { passive: true });
zoom.addEventListener("touchend", (e) => { if (!toque) return; const f = e.changedTouches[0], dx = f.clientX - toque.clientX; if (Math.abs(dx) > 50 && Math.abs(dx) > 2 * Math.abs(f.clientY - toque.clientY)) { e.preventDefault(); pasar(dx < 0 ? 1 : -1); } });
let actual;
function verProducto(id) {
  actual = producto(id);
  acercar(false);
  $("#p-foto").src = D.base + actual.foto; $("#p-foto").alt = actual.nombre;
  $(".p-foto").classList.toggle("suelto", !!actual.sinFondo);
  $("#p-lugar").textContent = `${D.productos.findIndex((p) => p.id === id) + 1} de ${D.productos.length}`;
  $("#p-otros").replaceChildren(...otros([id], 3));
  $("#p-nombre").textContent = actual.nombre; $("#p-precio").textContent = pesos(actual.precio); $("#p-error").textContent = "";
  $("#p-talles").hidden = !actual.talles.length;
  $("#p-talles .talles").replaceChildren(...actual.talles.map((x) => el("label", {}, el("input", { type: "radio", name: "talle", value: x }), el("span", { textContent: x }))));
  const hay = actual.stock > 0;
  $("#p-stock").textContent = hay ? "Stock de ejemplo" : "Sin stock";
  $("#p-agregar").disabled = !hay; $("#p-agregar").textContent = hay ? `Agregar · ${pesos(actual.precio)}` : "Agotado";
  if (!$("#producto").open) $("#producto").showModal();
  $("#producto").scrollTop = 0; $(".p-rollo").scrollTop = 0; $(".p-datos").scrollTop = 0;
}
$("#p-agregar").addEventListener("click", () => {
  const talle = $("#p-talles input:checked")?.value ?? "";
  if (actual.talles.length && !talle) { $("#p-error").textContent = "Elegí un talle."; return; }
  if (enCarrito(actual.id) >= actual.stock) { $("#p-error").textContent = "No hay más stock de este producto."; return; }
  const l = carrito.find((x) => x.id === actual.id && x.talle === talle);
  if (l) l.cant++; else carrito.push({ id: actual.id, talle, cant: 1 });
  contar(); $("#producto").close(); verCarrito();
});

// Carrito
const cuerpo = $("#c-cuerpo");
const titulo = (x) => el("h2", { id: "c-titulo", textContent: x });
const boton = (x, f, clase = "boton lleno") => { const b = el("button", { type: "button", className: clase, textContent: x }); b.addEventListener("click", f); return b; };
function verCarrito() { pintarCarrito(); if (!$("#carrito").open) $("#carrito").showModal(); }
function pintarCarrito() {
  if (!carrito.length) return cuerpo.replaceChildren(titulo("Tu carrito"), el("p", { textContent: "Todavía no elegiste nada." }), boton("Ver la colección", () => { $("#carrito").close(); $("#coleccion").scrollIntoView(); }));
  cuerpo.replaceChildren(titulo("Tu carrito"), el("div", {}, ...carrito.map((l) => {
    const p = producto(l.id);
    const mover = (n) => { if (n > 0 && enCarrito(l.id) >= p.stock) return avisar("No hay más stock"); l.cant += n; if (l.cant < 1) carrito = carrito.filter((x) => x !== l); contar(); pintarCarrito(); };
    const menos = boton("−", () => mover(-1), ""); menos.setAttribute("aria-label", `Quitar uno de ${p.nombre}`);
    const mas = boton("+", () => mover(1), ""); mas.setAttribute("aria-label", `Sumar uno de ${p.nombre}`);
    return el("div", { className: "linea-c" }, el("img", { src: D.base + p.foto, alt: "", className: p.sinFondo ? "suelta" : "" }), el("div", {}, el("b", { textContent: p.nombre }), l.talle ? el("span", { className: "chico", textContent: `Talle ${l.talle}` }) : null, el("div", {}, el("span", { className: "cant" }, menos, el("span", { textContent: l.cant }), mas))), el("span", { textContent: pesos(p.precio * l.cant) }));
  })), sugerencia(), el("p", { className: "total" }, el("span", { textContent: "Total" }), el("span", { textContent: pesos(total()) })), boton("Continuar", pintarPago));
}
function sugerencia() {
  const [b] = otros(carrito.map((l) => l.id), 1);
  if (!b) return null;
  b.classList.add("sugerencia"); b.append(el("span", { className: "ver", textContent: "Ver" }));
  b.addEventListener("click", () => $("#carrito").close());
  return el("div", {}, el("h3", { textContent: "Completá tu pedido" }), b);
}
function pintarPago() {
  const grupo = (nombre, t2, ops) => el("fieldset", {}, el("legend", { textContent: t2 }), ...ops.map((o, i) => el("label", { className: "opcion" }, el("input", { type: "radio", name: nombre, value: o, checked: i === 0 }), o)));
  const valor = (n) => $(`input[name=${n}]:checked`, cuerpo).value;
  cuerpo.replaceChildren(titulo("Entrega y pago"), grupo("entrega", "¿Cómo lo recibís?", ["Envío a domicilio", "Retiro en el local"]), grupo("pago", "¿Cómo pagás?", ["Mercado Pago", "Transferencia"]), el("p", { className: "chico", textContent: "Es una demostración: no se cobra nada y no pedimos tus datos." }), el("p", { className: "total" }, el("span", { textContent: "Total" }), el("span", { textContent: pesos(total()) })),
    boton("Hacer el pedido", () => {
      const pedidos = leer("pedidos", []);
      const n = 1003 + pedidos.length;
      pedidos.unshift({ n, cuando: Date.now(), entrega: valor("entrega"), pago: valor("pago"), total: total(), estado: "Nuevo", lineas: carrito.map((l) => ({ nombre: producto(l.id).nombre, talle: l.talle, cant: l.cant })) });
      guardar("pedidos", pedidos.slice(0, 20)); carrito = []; contar(); pintarListo(n);
    }), boton("Volver", pintarCarrito, "boton linea"));
}
function pintarListo(n) {
  const ir = el("a", { className: "boton lleno", href: rutaPanel, textContent: "Ver cómo le llega al negocio" });
  cuerpo.replaceChildren(titulo(`Pedido #${n} recibido`), el("p", { textContent: "En la tienda real, tu cliente recibe la confirmación y el pedido aparece en tu panel." }), ir, boton("Seguir mirando", () => $("#carrito").close(), "boton linea"));
  cuerpo.scrollTop = 0; ir.focus();
}

const rutaPanel = `${location.pathname.replace(/\/$/, "")}/panel`;
document.querySelectorAll("[data-panel]").forEach((a) => { a.href = rutaPanel; });
document.addEventListener("click", (e) => {
  const v = e.target.closest("[data-ver]"); if (v) return verProducto(v.dataset.ver);
  if (e.target.closest("[data-abrir]")) return verCarrito();
  if (e.target.closest("[data-cerrar]")) return e.target.closest("dialog").close();
  if (e.target.tagName === "DIALOG") { const r = e.target.getBoundingClientRect(); if (e.clientY < r.top || e.clientX < r.left || e.clientX > r.right || e.clientY > r.bottom) e.target.close(); }
});
addEventListener("pageshow", () => { cambios = leer("cambios", {}); pintarPrecios(); });
pintarPrecios(); contar();

// Destacados: pasan solos, de a uno, y también con el dedo. La foto llega girando y se acomoda.
const TRAZO = (d) => `<svg aria-hidden="true" viewBox="0 0 24 24" class="ic"><path d="${d}"/></svg>`, PAUSA = TRAZO("M9 6v12M15 6v12"), SEGUIR = TRAZO("M8 5l11 7-11 7z");
function destacados() {
  const pista = $(".pista"), pausa = $(".pausa"), puntos = [...document.querySelectorAll(".puntos i")], n = puntos.length, quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (n < 2) { $(".mando").hidden = true; return; }
  let reloj, visible = false, parado = quieto, cuadro = 0;
  if (!quieto) { // el primero se repite al final, así la vuelta no retrocede
    const copia = pista.firstElementChild.cloneNode(true); copia.inert = true; pista.append(copia);
    pausa.hidden = false; pausa.innerHTML = PAUSA;
  }
  const paneles = [...pista.children].map((e, i) => ({ e, foto: $(".panel-foto", e), nombre: $(".gigante", e), base: i % 2 ? 2.5 : -2.5, fuerza: $(".suelta", e) ? 26 : 10 }));
  const pintar = () => {
    cuadro = 0; const w = pista.clientWidth;
    if (!quieto && pista.scrollLeft >= n * w - 1) pista.scrollTo({ left: 0, behavior: "instant" });
    const x = pista.scrollLeft / w;
    puntos.forEach((p, i) => p.classList.toggle("va", i === Math.round(x) % n));
    if (!quieto) paneles.forEach(({ foto, nombre, base, fuerza }, i) => {
      const d = Math.max(-1, Math.min(1, i - x));
      foto.style.transform = `translate3d(${(d * 16).toFixed(2)}%,0,0) rotate(${(base + d * fuerza).toFixed(2)}deg) scale(${(1 - Math.abs(d) * 0.16).toFixed(3)})`;
      nombre.style.transform = `translate3d(${(d * 42).toFixed(2)}%,0,0)`;
    });
  };
  const seguir = (espera = 3600) => { clearTimeout(reloj); if (visible && !parado) reloj = setTimeout(() => { pista.scrollTo({ left: (Math.round(pista.scrollLeft / pista.clientWidth) + 1) * pista.clientWidth, behavior: "smooth" }); seguir(); }, espera); };
  pista.addEventListener("scroll", () => { cuadro ||= requestAnimationFrame(pintar); }, { passive: true });
  pista.addEventListener("pointerdown", () => clearTimeout(reloj)); // si lo mueve la persona, espera más antes de seguir
  for (const ev of ["pointerup", "pointercancel", "touchend"]) pista.addEventListener(ev, () => seguir(7000), { passive: true });
  pausa.addEventListener("click", () => { parado = !parado; pausa.innerHTML = parado ? SEGUIR : PAUSA; pausa.setAttribute("aria-label", parado ? "Seguir" : "Pausar"); seguir(900); });
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; seguir(); }, { threshold: 0.5 }).observe(pista);
  addEventListener("resize", pintar); pintar();
}
destacados();

// Colección: primero 6 productos, el resto con un toque. Los filtros muestran todos los de ese tipo.
const TOPE = 6, items = [...document.querySelectorAll(".grilla li")], mas = $(".mas");
let filtro = "", todos = items.length <= TOPE + 2;
function filtrar() {
  const van = items.filter((l) => !filtro || l.dataset.zona === filtro), corta = !filtro && !todos;
  items.forEach((l) => { l.hidden = !van.includes(l) || (corta && van.indexOf(l) >= TOPE); });
  mas.hidden = !corta; $(".titulo p").textContent = `${van.length} ${van.length === 1 ? "producto" : "productos"}`;
}
mas.addEventListener("click", () => { todos = true; filtrar(); $("button", items[TOPE]).focus({ preventScroll: true }); });
document.querySelectorAll("[data-filtro]").forEach((b) => b.addEventListener("click", () => { filtro = b.dataset.filtro; document.querySelectorAll("[data-filtro]").forEach((x) => x.setAttribute("aria-pressed", x === b)); filtrar(); }));
filtrar();

// El menú marca dónde está la persona.
const enlaces = [...document.querySelectorAll(".menu a")];
new IntersectionObserver(([e]) => { const i = e.isIntersecting || e.boundingClientRect.top < 0 ? 1 : 0; enlaces.forEach((a, j) => (i === j ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"))); }, { rootMargin: "0px 0px -45% 0px" }).observe($("#coleccion"));

// Cuenta la visita a los 3 segundos, sin guardar quién es. Los links abiertos desde el panel propio llevan #yo y no suman.
if (location.hash === "#yo") { guardar("yo", 1); history.replaceState(null, "", location.pathname); }
if (!leer("yo", 0) && !sessionStorage.getItem(`v-${D.slug}`)) setTimeout(() => { if (document.visibilityState !== "visible") return; sessionStorage.setItem(`v-${D.slug}`, "1"); navigator.sendBeacon(`${document.body.dataset.origen}/v/${D.slug}`); }, 3000);
