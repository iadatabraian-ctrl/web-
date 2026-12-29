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
  { n: 1002, ejemplo: true, cliente: "Ana", entrega: "Envío a domicilio", pago: "Transferencia", total: a.precio + c.precio, lineas: [linea(a, 1), linea(c, 1)] },
  { n: 1001, ejemplo: true, cliente: "Martín", entrega: "Envío a domicilio", pago: "Mercado Pago", total: b.precio * 2, lineas: [linea(b, 2)] },
];
const ESTADOS = { pendiente: "Esperando pago", enviar: "Para enviar", enviado: "Enviados" };
const boton = (texto, clase, f) => { const e = el("button", { type: "button", className: clase, textContent: texto }); e.addEventListener("click", f); return e; };
const hace = (ms) => { const m = Math.round((Date.now() - ms) / 60000); return m < 1 ? "Recién" : m < 60 ? `Hace ${m} min` : m < 1440 ? `Hace ${Math.floor(m / 60)} h` : new Date(ms).toLocaleDateString("es-UY"); };
let ver = "todos";
function pintarPedidos() {
  const estados = leer("estados", {}), codigos = leer("codigos", {});
  // Con Mercado Pago el pedido ya entra pago; la transferencia la confirma el negocio.
  const todos = [...leer("pedidos", []), ...EJEMPLOS].map((p) => ({ ...p, estado: ESTADOS[estados[p.n]] ? estados[p.n] : p.pago === "Mercado Pago" ? "enviar" : "pendiente" }));
  const cuantos = (k) => todos.filter((p) => k === "todos" || p.estado === k).length;
  const porEnviar = cuantos("enviar"), globo = $("#t-pedidos .globo") ?? $("#t-pedidos").appendChild(el("i", { className: "globo" }));
  globo.textContent = porEnviar; globo.hidden = !porEnviar;
  const pasar = (p, x, dicho) => { estados[p.n] = x; guardar("estados", estados); pintarPedidos(); avisar(dicho); };
  const filtros = el("div", { className: "cuentas-p" }, ...["todos", ...Object.keys(ESTADOS)].map((k) => {
    const bt = boton("", "", () => { ver = k; pintarPedidos(); });
    bt.append(el("b", { textContent: cuantos(k) }), ESTADOS[k] ?? "Todos");
    bt.setAttribute("aria-pressed", String(ver === k));
    return bt;
  }));
  // Lo que hay que despachar va arriba; lo enviado queda al final.
  const orden = ["enviar", "pendiente", "enviado"];
  const lista = todos.filter((p) => ver === "todos" || p.estado === ver).sort((x, y) => orden.indexOf(x.estado) - orden.indexOf(y.estado) || y.n - x.n);
  $("#pedidos").replaceChildren(filtros, ...(lista.length ? lista : [null]).map((p) => {
    if (!p) return el("p", { className: "chico", textContent: "No hay pedidos en este estado." });
    const retiro = p.entrega === "Retiro en el local";
    const sello = p.estado === "enviado" ? (retiro ? "Listo para retirar" : "Enviado") : p.estado === "enviar" ? (retiro ? "Para preparar" : "Para enviar") : "Esperando pago";
    const codigo = !retiro && p.estado === "enviar" && el("input", { type: "text", maxLength: 40, placeholder: "Código de seguimiento DAC (opcional)", ariaLabel: "Código de seguimiento de DAC" });
    return el("article", { className: `pedido ${p.estado}` },
      el("header", {}, el("h2", { textContent: `Pedido #${p.n}` }), el("span", { className: "sello", textContent: sello })),
      el("p", { className: "chico", textContent: p.ejemplo ? "Pedido de ejemplo" : `${hace(p.cuando)} · lo hiciste vos` }),
      el("div", { className: "cliente" }, el("div", {}, el("b", { textContent: p.cliente ? `${p.cliente} (ejemplo)` : "Tu cliente" }), el("span", { textContent: "099 000 000" }), el("span", { textContent: retiro ? "Retira en el local" : "Calle de ejemplo 1234, Montevideo" })),
        boton("WhatsApp", "boton linea", () => avisar("En tu tienda, acá se abre el chat con tu cliente"))),
      el("ul", {}, ...p.lineas.map((l) => {
        const foto = D.productos.find((x) => x.nombre === l.nombre)?.foto;
        return el("li", {}, foto ? el("img", { src: D.base + foto, alt: "", loading: "lazy" }) : el("span"), el("div", {}, el("b", { textContent: l.nombre }), el("span", { textContent: l.talle ? `Talle ${l.talle}` : "Talle único" })), el("strong", { textContent: `× ${l.cant}` }));
      })),
      el("dl", {}, ...[["Entrega", p.entrega], ["Pago", p.pago], codigos[p.n] && ["Seguimiento DAC", codigos[p.n]], ["Total", pesos(p.total)]].filter(Boolean).map(([k, v]) => el("div", {}, el("dt", { textContent: k }), el("dd", { textContent: v })))),
      codigo,
      p.estado === "pendiente" && boton("Confirmar que cobré", "boton lleno", () => pasar(p, "enviar", `Pedido #${p.n}: pago confirmado`)),
      p.estado === "enviar" && boton(retiro ? "Avisar que está listo" : "Marcar como enviado", "boton lleno", () => {
        if (codigo && codigo.value.trim()) { codigos[p.n] = codigo.value.trim(); guardar("codigos", codigos); }
        pasar(p, "enviado", "En tu tienda, acá se le avisa a tu cliente");
      }),
      p.estado === "enviado" && boton("Deshacer", "deshacer", () => pasar(p, "enviar", `Pedido #${p.n}: volvió a la lista`)));
  }));
}
function pintarProductos() {
  const cambios = leer("cambios", {});
  $("#productos").replaceChildren(...D.productos.map((p) => {
    const v = { precio: p.precio, stock: p.stock ?? 5, ...cambios[p.id] };
    v.porTalle = Object.fromEntries(p.talles.map((t) => [t, v.porTalle?.[t] ?? p.porTalle?.[t] ?? 5]));
    const salvar = () => { cambios[p.id] = v; guardar("cambios", cambios); };
    const precio = el("input", { type: "number", inputMode: "numeric", min: 1, value: v.precio });
    precio.addEventListener("change", () => { v.precio = precio.value = Math.min(9999999, Math.max(1, Math.round(Number(precio.value)) || 0)); salvar(); avisar("Guardado: ya se ve en la tienda"); });
    const contador = (nombre, leerN, ponerN) => {
      const n = el("output"), caja = el("div", { className: "contador" }, el("span", { textContent: nombre }));
      const pintar = () => { n.textContent = leerN() || "Agotado"; caja.classList.toggle("agotado", !leerN()); };
      const mover = (d) => { ponerN(Math.max(0, Math.min(999, leerN() + d))); salvar(); pintar(); };
      const menos = boton("−", "", () => mover(-1)), mas = boton("+", "", () => mover(1));
      menos.ariaLabel = `Uno menos de ${p.nombre}, ${nombre}`; mas.ariaLabel = `Uno más de ${p.nombre}, ${nombre}`;
      caja.append(menos, n, mas); pintar();
      return caja;
    };
    return el("article", { className: "fila-p" }, el("img", { src: D.base + p.foto, alt: "", loading: "lazy" }),
      el("div", {}, el("b", { textContent: p.nombre }), el("label", { className: "precio" }, "Precio", precio)),
      el("div", { className: "stock" }, ...(p.talles.length ? p.talles.map((t) => contador(`Talle ${t}`, () => v.porTalle[t], (x) => { v.porTalle[t] = x; })) : [contador("Stock", () => v.stock, (x) => { v.stock = x; })])));
  }));
}
const solapas = [...document.querySelectorAll("[role=tab]")];
solapas.forEach((s, i) => {
  s.addEventListener("click", () => solapas.forEach((x) => { const si = x === s; x.setAttribute("aria-selected", String(si)); x.tabIndex = si ? 0 : -1; document.getElementById(x.getAttribute("aria-controls")).hidden = !si; }));
  s.addEventListener("keydown", (e) => { if (e.key === "ArrowRight" || e.key === "ArrowLeft") { const o = solapas[1 - i]; o.click(); o.focus(); } });
});
pintarPedidos(); pintarProductos();

// Anota que se miró el panel, como la tienda anota la visita.
setTimeout(() => {
  try {
    if (document.visibilityState !== "visible" || sessionStorage.getItem(`p-${D.slug}`)) return;
    sessionStorage.setItem(`p-${D.slug}`, "1");
    navigator.sendBeacon(`${document.body.dataset.origen}/v/${D.slug}?panel${localStorage.getItem("demo-yo") || leer("yo", 0) || localStorage.getItem(`yo-${D.slug}`) ? "&yo" : ""}`);
  } catch { /* modo privado */ }
}, 3000);
