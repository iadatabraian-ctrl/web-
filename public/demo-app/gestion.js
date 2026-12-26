/* Panel de ejemplo del negocio. Lee y escribe el mismo localStorage que la tienda: cambiar un precio acá se ve allá. */
const D = JSON.parse(document.getElementById("datos").textContent);
const $ = (s) => document.querySelector(s);
const leer = (k, v) => { try { return JSON.parse(localStorage.getItem(`demo-${D.slug}-${k}`)) ?? v; } catch { return v; } };
const guardar = (k, v) => { try { localStorage.setItem(`demo-${D.slug}-${k}`, JSON.stringify(v)); } catch { /* modo privado */ } };
const pesos = (n) => "$\u00a0" + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
const el = (t, p = {}, ...h) => { const e = Object.assign(document.createElement(t), p); e.append(...h.filter((x) => x != null)); return e; };
let t;
function avisar(m) { const a = $("#aviso"); a.textContent = m; a.classList.remove("fuera"); clearTimeout(t); t = setTimeout(() => a.classList.add("fuera"), 2400); }

const tienda = location.pathname.replace(/\/panel\/?$/, "");
document.querySelectorAll("[data-tienda]").forEach((a) => { a.href = tienda; });

const [a, b] = [D.productos[0], D.productos[1]];
const linea = (p, cant) => ({ nombre: p.nombre, talle: p.talles[0] ?? "", cant });
const EJEMPLOS = [
  { n: 1002, ejemplo: true, entrega: "Envío a domicilio", pago: "Mercado Pago", total: a.precio, estado: "Preparando", lineas: [linea(a, 1)] },
  { n: 1001, ejemplo: true, entrega: "Retiro en el local", pago: "Transferencia", total: b.precio * 2, estado: "Entregado", lineas: [linea(b, 2)] },
];
function pintarPedidos() {
  const propios = leer("pedidos", []);
  const estados = leer("estados", {});
  $("#pedidos").replaceChildren(...[...propios, ...EJEMPLOS].map((p) => {
    const estado = estados[p.n] ?? p.estado;
    return el("article", { className: `pedido ${estado === "Nuevo" ? "nuevo" : ""}` },
      el("header", {}, el("h2", { textContent: `Pedido #${p.n}` }), el("strong", { textContent: pesos(p.total) })),
      el("p", { className: "chico", textContent: p.ejemplo ? "Pedido de ejemplo" : "Lo hiciste vos recién" }),
      el("ul", {}, ...p.lineas.map((l) => el("li", { textContent: `${l.cant} × ${l.nombre}${l.talle ? `, talle ${l.talle}` : ""}` }))),
      el("p", { className: "chico", textContent: `${p.entrega} · ${p.pago}` }),
      el("div", { className: "estado", style: "margin-top:.7rem" }, ...["Nuevo", "Preparando", "Entregado"].map((x) => {
        const bt = el("button", { type: "button", textContent: x }); bt.setAttribute("aria-pressed", String(x === estado));
        bt.addEventListener("click", () => { estados[p.n] = x; guardar("estados", estados); pintarPedidos(); avisar(`Pedido #${p.n}: ${x.toLowerCase()}`); });
        return bt;
      })));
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
