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
function contar() { const n = carrito.reduce((s, l) => s + l.cant, 0); const b = $("[data-cuenta]"); b.textContent = n; b.hidden = !n; guardar("carrito", carrito); }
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

// Destacados: cada producto llega girando, se acomoda y sigue girando apenas mientras lo tapa el siguiente.
// Va por código y no con animation-timeline: el panel recorta lo que sobra, y eso deja quieta la animación por CSS.
function girar() {
  const zona = $(".pasarela"); if (!zona || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const limitar = (x, a, b) => Math.min(b, Math.max(a, x));
  const llegada = (x, a, b) => 1 - (1 - limitar((x - a) / (b - a), 0, 1)) ** 3;
  const paneles = [...zona.querySelectorAll(".panel")].map((e, i) => ({ foto: $(".panel-foto", e), nombre: $(".gigante", e), lado: i % 2 ? 1 : -1, fuerza: $(".suelta", e) ? 1 : 0.35 }));
  let cuadro = 0, actual = null;
  const pintar = () => {
    const meta = -zona.getBoundingClientRect().top, alto = innerHeight, h = paneles[0].foto.parentElement.offsetHeight, paso = paneles.length > 1 ? (zona.offsetHeight - h) / (paneles.length - 1) : h;
    actual = actual === null ? meta : actual + (meta - actual) * 0.18;
    if (Math.abs(meta - actual) < 0.4) actual = meta;
    paneles.forEach(({ foto, nombre, lado, fuerza }, i) => {
      const x = (actual - i * paso) / h; if (x < -1.1 || x > 1.4) return;
      const l = llegada(x, -0.95, 0.1), sigue = limitar(x, 0, 1.25);
      foto.style.transform = `translate3d(0,${((1 - l) * 0.3 * alto - sigue * 0.06 * alto).toFixed(1)}px,0) rotate(${(lado * fuerza * (l * 36 - 30 + sigue * 13)).toFixed(2)}deg) scale(${(0.74 + l * 0.26 + sigue * 0.05).toFixed(4)})`;
      nombre.style.transform = `translate3d(${((1 - l) * 34 - sigue * 2).toFixed(2)}cqw,0,0)`;
    });
    cuadro = actual === meta ? 0 : requestAnimationFrame(pintar);
  };
  const mover = () => { if (!cuadro) cuadro = requestAnimationFrame(pintar); };
  new IntersectionObserver(([e]) => { removeEventListener("scroll", mover); if (e.isIntersecting) addEventListener("scroll", mover, { passive: true }); mover(); }, { rootMargin: "20% 0px" }).observe(zona);
  addEventListener("resize", mover);
}
girar();

// Cuenta la visita a los 3 segundos, sin guardar quién es. Los links abiertos desde el panel propio llevan #yo y no suman.
if (location.hash === "#yo") { guardar("yo", 1); history.replaceState(null, "", location.pathname); }
if (!leer("yo", 0) && !sessionStorage.getItem(`v-${D.slug}`)) setTimeout(() => { if (document.visibilityState !== "visible") return; sessionStorage.setItem(`v-${D.slug}`, "1"); navigator.sendBeacon(`${document.body.dataset.origen}/v/${D.slug}`); }, 3000);
