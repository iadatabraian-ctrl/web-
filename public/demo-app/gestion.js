/* Panel de ejemplo del negocio. Lee y escribe el mismo localStorage que la tienda: cambiar un precio acá se ve allá. */
const D = JSON.parse(document.getElementById("datos").textContent);
const $ = (s) => document.querySelector(s);
const leer = (k, v) => { try { return JSON.parse(localStorage.getItem(`demo-${D.slug}-${k}`)) ?? v; } catch { return v; } };
const guardar = (k, v) => { try { localStorage.setItem(`demo-${D.slug}-${k}`, JSON.stringify(v)); } catch { /* modo privado */ } };
const pesos = (n) => "$\u00a0" + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
const el = (t, p = {}, ...h) => { const e = Object.assign(document.createElement(t), p); e.append(...h.filter((x) => x != null && x !== false)); return e; };
let t;
function avisar(m) { const a = $("#aviso"); a.textContent = m; a.classList.remove("fuera"); clearTimeout(t); t = setTimeout(() => a.classList.add("fuera"), 2400); }

const tienda = location.pathname.replace(/\/panel\/?$/, "");
document.querySelectorAll("[data-tienda]").forEach((a) => { a.href = tienda; });

const [a, b, c] = [0, 1, 2].map((i) => D.productos[i % D.productos.length]);
const linea = (p, cant) => ({ nombre: p.nombre, talle: p.talles[0] ?? "", cant });
const EJEMPLOS = [
  { n: 1002, ejemplo: true, entrega: "Envío a domicilio", pago: "Mercado Pago", total: a.precio + c.precio, estado: "Nuevo", lineas: [linea(a, 1), linea(c, 1)] },
  { n: 1001, ejemplo: true, entrega: "Retiro en el local", pago: "Transferencia", total: b.precio * 2, estado: "Preparando", lineas: [linea(b, 2)] },
];
/* Cada estado con su nombre en la lista y el único paso que sigue. */
const ESTADOS = { Nuevo: ["Nuevos", "Empezar a preparar", "Preparando"], Preparando: ["En preparación", "Marcar como entregado", "Entregado"], Entregado: ["Entregados"] };
const boton = (texto, clase, f) => { const e = el("button", { type: "button", className: clase, textContent: texto }); e.addEventListener("click", f); return e; };
const hace = (ms) => { const m = Math.round((Date.now() - ms) / 60000); return m < 1 ? "Recién" : m < 60 ? `Hace ${m} min` : m < 1440 ? `Hace ${Math.floor(m / 60)} h` : new Date(ms).toLocaleDateString("es-UY"); };
let ver = "Todos";
function pintarPedidos() {
  const estados = leer("estados", {});
  const todos = [...leer("pedidos", []), ...EJEMPLOS].map((p) => ({ ...p, estado: estados[p.n] ?? p.estado }));
  const cuantos = (k) => todos.filter((p) => k === "Todos" || p.estado === k).length;
  const pasar = (p, x) => { estados[p.n] = x; guardar("estados", estados); pintarPedidos(); avisar(`Pedido #${p.n}: ${x.toLowerCase()}`); };
  const filtros = el("div", { className: "cuentas-p" }, ...["Todos", ...Object.keys(ESTADOS)].map((k) => {
    const bt = boton("", "", () => { ver = k; pintarPedidos(); });
    bt.append(el("b", { textContent: cuantos(k) }), k === "Todos" ? "Todos" : ESTADOS[k][0]);
    bt.setAttribute("aria-pressed", String(ver === k));
    return bt;
  }));
  // Lo que falta hacer va arriba; lo entregado queda al final.
  const orden = Object.keys(ESTADOS);
  const lista = todos.filter((p) => ver === "Todos" || p.estado === ver).sort((x, y) => orden.indexOf(x.estado) - orden.indexOf(y.estado) || y.n - x.n);
  $("#pedidos").replaceChildren(filtros, ...(lista.length ? lista : [null]).map((p) => {
    if (!p) return el("p", { className: "chico", textContent: "No hay pedidos en este estado." });
    const [, accion, sigue] = ESTADOS[p.estado];
    const atras = orden[orden.indexOf(p.estado) - 1];
    return el("article", { className: `pedido ${p.estado.toLowerCase()}` },
      el("header", {}, el("h2", { textContent: `Pedido #${p.n}` }), el("span", { className: "sello", textContent: p.estado })),
      el("p", { className: "chico", textContent: p.ejemplo ? "Pedido de ejemplo" : `${hace(p.cuando)} · lo hiciste vos` }),
      el("ul", {}, ...p.lineas.map((l) => {
        const foto = D.productos.find((x) => x.nombre === l.nombre)?.foto;
        return el("li", {}, foto ? el("img", { src: D.base + foto, alt: "", loading: "lazy" }) : el("span"), el("div", {}, el("b", { textContent: l.nombre }), el("span", { textContent: l.talle ? `Talle ${l.talle}` : "Talle único" })), el("strong", { textContent: `× ${l.cant}` }));
      })),
      el("dl", {}, ...[["Entrega", p.entrega], ["Pago", p.pago], ["Total", pesos(p.total)]].map(([k, v]) => el("div", {}, el("dt", { textContent: k }), el("dd", { textContent: v })))),
      accion && boton(accion, "boton lleno", () => pasar(p, sigue)),
      atras && boton(`Volver a ${atras.toLowerCase()}`, "deshacer", () => pasar(p, atras)));
  }));
}
function pintarProductos() {
  const cambios = leer("cambios", {});
  $("#productos").replaceChildren(...D.productos.map((p) => {
    const v = { precio: p.precio, stock: 5, ...cambios[p.id] };
    const campo = (nombre, clave, max) => {
      const i = el("input", { type: "number", inputMode: "numeric", min: 0, max, value: v[clave] });
      i.addEventListener("change", () => { const n = Math.min(max, Math.max(clave === "precio" ? 1 : 0, Math.round(Number(i.value)) || 0)); i.value = n; v[clave] = n; cambios[p.id] = v; guardar("cambios", cambios); avisar("Guardado: ya se ve en la tienda"); });
      return el("label", {}, nombre, i);
    };
    return el("article", { className: "fila-p" }, el("img", { src: D.base + p.foto, alt: "", loading: "lazy" }), el("div", {}, el("b", { textContent: p.nombre }), el("div", { className: "controles" }, campo("Precio", "precio", 9999999), campo("Stock", "stock", 999))));
  }));
}
const solapas = [...document.querySelectorAll("[role=tab]")];
solapas.forEach((s, i) => {
  s.addEventListener("click", () => solapas.forEach((x) => { const si = x === s; x.setAttribute("aria-selected", String(si)); x.tabIndex = si ? 0 : -1; document.getElementById(x.getAttribute("aria-controls")).hidden = !si; }));
  s.addEventListener("keydown", (e) => { if (e.key === "ArrowRight" || e.key === "ArrowLeft") { const o = solapas[1 - i]; o.click(); o.focus(); } });
});
pintarPedidos(); pintarProductos();
