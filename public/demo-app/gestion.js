/* Panel de ejemplo del negocio. Lee y escribe el mismo localStorage que la tienda: cambiar un precio acá se ve allá. */
const D = JSON.parse(document.getElementById("datos").textContent);
// Casa Lima: lo que se cambió desde el panel de DeployUY. Las fotos nuevas llegan con su dirección completa.
for (const p of window.LIMA ? D.productos : []) {
  const e = Object.hasOwn(LIMA.p, p.id) ? LIMA.p[p.id] : {};
  if (e.nombre) p.nombre = e.nombre; if (e.foto) p.foto = LIMA.base + e.foto; if (e.precio) { p.precio = e.precio; delete p.antes; }
  if (e.talles) { p.porTalle = Object.fromEntries(e.talles.map((t) => [t, p.porTalle?.[t] ?? 3])); p.talles = e.talles; }
}
if (window.LIMA) D.productos = D.productos.filter((p) => !(Object.hasOwn(LIMA.p, p.id) && LIMA.p[p.id].fuera));
const dirFoto = (f) => (/^https?:/.test(f) ? f : D.base + f);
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
const ESTADOS = { pendiente: "Para cobrar", enviar: "Pendientes", enviado: "Enviados" };
const estadoDe = (p, estados) => (ESTADOS[estados[p.n]] ? estados[p.n] : p.pago === "Mercado Pago" ? "enviar" : "pendiente");
/** Los de hoy: los dos de ejemplo y los que se hagan en la demo. */
function hoy() {
  const estados = leer("estados", {}), medianoche = new Date().setHours(0, 0, 0, 0);
  const l = [...leer("pedidos", []).filter((p) => p.cuando >= medianoche), ...EJEMPLOS];
  return { vendido: l.filter((p) => estadoDe(p, estados) !== "pendiente").reduce((n, p) => n + p.total, 0) };
}
const boton = (texto, clase, f) => { const e = el("button", { type: "button", className: clase, textContent: texto }); e.addEventListener("click", f); return e; };
const hace = (ms) => { const m = Math.round((Date.now() - ms) / 60000); return m < 1 ? "Recién" : m < 60 ? `Hace ${m} min` : m < 1440 ? `Hace ${Math.floor(m / 60)} h` : new Date(ms).toLocaleDateString("es-UY"); };
let ver = "", abiertos = new Set();
const WA = "M4 20l1.3-3.8A8 8 0 1 1 8 18.8L4 20Zm5-11c0 3 3 6 6 6l1-1.5-2-1-1 .8c-1-.4-2-1.4-2.4-2.4l.8-1-1-2L9 9Z";
function pintarPedidos() {
  const estados = leer("estados", {}), codigos = leer("codigos", {});
  // Con Mercado Pago el pedido ya entra pago; la transferencia la confirma el negocio.
  const todos = [...leer("pedidos", []), ...EJEMPLOS].map((p) => ({ ...p, estado: estadoDe(p, estados) }));
  const cuantos = (k) => todos.filter((p) => p.estado === k).length;
  const porEnviar = cuantos("enviar"), globo = $("#t-pedidos .globo") ?? $("#t-pedidos").appendChild(el("i", { className: "globo" }));
  globo.textContent = porEnviar; globo.hidden = !porEnviar;
  ver ||= Object.keys(ESTADOS).find(cuantos) ?? "pendiente";
  const pasar = (p, x, dicho) => { estados[p.n] = x; guardar("estados", estados); pintarPedidos(); avisar(dicho); };
  const tramos = el("div", { className: "tramos" }, ...Object.entries(ESTADOS).map(([k, t]) => {
    const bt = boton(t, "", () => { ver = k; pintarPedidos(); });
    bt.append(el("i", { textContent: cuantos(k) })); bt.setAttribute("aria-pressed", String(ver === k));
    return bt;
  }));
  const lista = todos.filter((p) => p.estado === ver).sort((x, y) => y.n - x.n);
  $("#pedidos").replaceChildren(el("p", { className: "vendido-hoy" }, "Vendiste hoy", el("strong", { textContent: pesos(hoy().vendido) })), tramos, ...(lista.length ? lista : [null]).map((p) => {
    if (!p) return el("p", { className: "chico", textContent: "No hay pedidos acá." });
    const retiro = p.entrega === "Retiro en el local";
    const sello = p.estado === "enviado" ? (retiro ? "Entregado" : "Enviado") : p.estado === "enviar" ? "Pendiente" : "Para cobrar";
    const codigo = !retiro && p.estado === "enviar" && el("input", { type: "text", maxLength: 40, placeholder: "Código de seguimiento DAC (opcional)", ariaLabel: "Código de seguimiento de DAC", value: codigos[p.n] ?? "" });
    codigo && codigo.addEventListener("input", () => { codigos[p.n] = codigo.value.trim(); guardar("codigos", codigos); });
    const fotoDe = (l) => { const f = D.productos.find((x) => x.nombre === l.nombre)?.foto; return f ? el("img", { src: dirFoto(f), alt: "", loading: "lazy" }) : el("span"); };
    const detalle = el("details", { open: abiertos.has(p.n) }, el("summary", { textContent: "Ver detalle" }),
      el("ul", {}, ...p.lineas.map((l) => el("li", {}, fotoDe(l), el("div", {}, el("b", { textContent: l.nombre }), el("span", { textContent: l.talle ? `Talle ${l.talle}` : "Talle único" })), el("strong", { textContent: `× ${l.cant}` })))),
      el("dl", {}, ...[["Pedido", `#${p.n}`], ["Entrega", p.entrega], !retiro && ["Dirección", "Calle de ejemplo 1234"], ["Celular", "099 000 000"], ["Pago", p.pago], p.estado === "enviado" && codigos[p.n] && ["Seguimiento DAC", codigos[p.n]]].filter(Boolean).map(([k, v]) => el("div", {}, el("dt", { textContent: k }), el("dd", { textContent: v })))),
      codigo);
    detalle.addEventListener("toggle", () => { abiertos[detalle.open ? "add" : "delete"](p.n); detalle.firstChild.textContent = detalle.open ? "Ocultar detalle" : "Ver detalle"; });
    // Un solo botón grande: lo que toca ahora.
    const accion = p.estado === "pendiente" ? boton("Listo, ya cobré", "boton lleno", () => pasar(p, "enviar", `Cobrado. Pasó a Pendientes`))
      : p.estado === "enviar" ? boton(retiro ? "Avisar que está listo" : "Marcar enviado", "boton lleno", () => pasar(p, "enviado", "En tu tienda, acá se le avisa a tu cliente"))
      : boton("Deshacer", "boton linea", () => pasar(p, "enviar", "Volvió a Pendientes"));
    const wa = boton("", "wa", () => avisar("En tu tienda, acá se abre el chat con tu cliente"));
    wa.ariaLabel = "Escribirle por WhatsApp";
    const icono = document.createElementNS("http://www.w3.org/2000/svg", "svg"), trazo = document.createElementNS("http://www.w3.org/2000/svg", "path");
    icono.setAttribute("viewBox", "0 0 24 24"); trazo.setAttribute("d", WA); icono.append(trazo); wa.append(icono);
    return el("article", { className: `pedido ${p.estado}` },
      el("header", {}, fotoDe(p.lineas[0]), el("div", {}, el("h2", { textContent: p.cliente ? `${p.cliente} (ejemplo)` : "Tu cliente" }), el("span", { textContent: `${p.ejemplo ? "Hoy" : hace(p.cuando)} · ${p.pago === "Transferencia" ? "transferencia" : p.pago}` })),
        el("div", {}, el("strong", { textContent: pesos(p.total) }), el("em", { textContent: sello }))),
      el("div", { className: "hacer" }, accion, wa), detalle);
  }));
}
function pintarProductos() {
  const cambios = leer("cambios", {});
  $("#productos").replaceChildren(...D.productos.map((p) => {
    const v = { precio: p.precio, stock: p.stock ?? 5, ...cambios[p.id] };
    v.porTalle = Object.fromEntries(p.talles.map((t) => [t, v.porTalle?.[t] ?? p.porTalle?.[t] ?? 5]));
    // Cerrado se ven nombre, precio y cuánto queda; los ajustes van adentro.
    const valor = el("strong"), queda = el("span");
    const resumen = () => {
      const n = p.talles.length ? p.talles.reduce((s, t) => s + v.porTalle[t], 0) : v.stock;
      valor.replaceChildren(pesos(v.precio), ...(p.antes > v.precio ? [el("s", { textContent: pesos(p.antes) })] : [])); queda.textContent = n ? `${n} en stock` : "Agotado"; queda.classList.toggle("agotado", !n);
    };
    const salvar = () => { cambios[p.id] = v; guardar("cambios", cambios); resumen(); };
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
    resumen();
    return el("details", { className: "fila-p", name: "producto" },
      el("summary", {}, el("img", { src: dirFoto(p.foto), alt: "", loading: "lazy" }), el("div", {}, el("b", { textContent: p.nombre }), valor, queda)),
      el("label", { className: "precio" }, "Precio", precio),
      el("div", { className: "stock" }, ...(p.talles.length ? p.talles.map((t) => contador(`Talle ${t}`, () => v.porTalle[t], (x) => { v.porTalle[t] = x; })) : [contador("Stock", () => v.stock, (x) => { v.stock = x; })])));
  }));
}
/* Cómo va el mes: cifras de ejemplo armadas con los productos de la tienda. Lo que se compra en la demo suma al día de hoy. */
const suma = (l, f = (x) => x) => l.reduce((n, x) => n + f(x), 0);
const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
const svg = (t, p = {}) => { const e = document.createElementNS("http://www.w3.org/2000/svg", t); for (const [k, v] of Object.entries(p)) e.setAttribute(k, v); return e; };
function subir(nodo, hasta, formato) {
  if (quieto) return void (nodo.textContent = formato(hasta));
  const desde = performance.now(), paso = (t) => { const x = Math.min(1, (t - desde) / 900); nodo.textContent = formato(hasta * (1 - (1 - x) ** 3)); if (x < 1) requestAnimationFrame(paso); };
  requestAnimationFrame(paso);
}
/** 30 días con forma de venta real (fines de semana más altos), que suman `total`. */
function dias(total, fase, subida) {
  const hoy = new Date();
  const pesosDia = Array.from({ length: 30 }, (_, i) => { const d = new Date(hoy - (29 - i) * 864e5).getDay(); return (1 + 0.3 * Math.sin(i * 1.7 + fase) + 0.18 * Math.sin(i * 0.6 + fase * 2) + (d === 5 || d === 6 ? 0.45 : 0)) * (1 + subida * (i / 29)); });
  const k = total / suma(pesosDia);
  return pesosDia.map((x) => x * k);
}
function grafico(actual, anterior) {
  const W = 320, H = 132, tope = Math.max(...actual, ...anterior) * 1.08;
  const x = (i) => (i * W) / 29, y = (v) => H - (v / tope) * (H - 8);
  const linea = (l) => l.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join("");
  const lienzo = svg("svg", { viewBox: `-6 0 ${W + 12} ${H}`, role: "img", "aria-label": "Ventas por día, últimos 30 días contra los 30 anteriores" });
  const guia = svg("line", { y1: 0, y2: H, class: "guia" }), punto = svg("circle", { r: 5, class: "punto" });
  lienzo.append(svg("path", { d: `${linea(actual)}L${W} ${H}L0 ${H}Z`, class: "area" }), svg("path", { d: linea(anterior), class: "antes" }), svg("path", { d: linea(actual), class: "ahora", pathLength: 1 }), guia, punto);
  const lectura = el("p", { className: "lectura" });
  const fecha = (i) => (i === 29 ? "Hoy" : new Date(Date.now() - (29 - i) * 864e5).toLocaleDateString("es-UY", { weekday: "short", day: "numeric", month: "short" }));
  const marcar = (i) => {
    guia.setAttribute("x1", x(i)); guia.setAttribute("x2", x(i)); punto.setAttribute("cx", x(i)); punto.setAttribute("cy", y(actual[i]));
    lectura.replaceChildren(el("span", { textContent: fecha(i) }), el("b", { textContent: pesos(actual[i]) }));
  };
  const tocar = (e) => { const r = lienzo.getBoundingClientRect(); marcar(Math.max(0, Math.min(29, Math.round((((e.clientX - r.left) / r.width) * (W + 12) - 6) / (W / 29))))); };
  lienzo.addEventListener("pointerdown", tocar); lienzo.addEventListener("pointermove", tocar);
  marcar(29);
  return el("div", { className: "grafico" }, lectura, lienzo, el("div", { className: "claves" }, el("span", { textContent: "Este período" }), el("span", { className: "c-antes", textContent: "30 días anteriores" })));
}
function pintarMes() {
  const estados = leer("estados", {}), cambios = leer("cambios", {});
  const pedidosTuyos = leer("pedidos", []).map((p) => ({ ...p, estado: estados[p.n] ?? (p.pago === "Mercado Pago" ? "enviar" : "pendiente") }));
  const tuyos = pedidosTuyos.filter((p) => p.estado !== "pendiente");
  const ventas = D.productos.slice(0, 12).map((p, i) => ({ p, u: [11, 9, 7, 6, 5, 4, 4, 3, 3, 2, 2, 1][i] }));
  const base = suma(ventas, (x) => x.p.precio * x.u);
  for (const l of tuyos.flatMap((p) => p.lineas)) { const v = ventas.find((x) => x.p.nombre === l.nombre); if (v) v.u += l.cant; }
  const actual = dias(base, 1, 0.45), anterior = dias(base * 0.82, 3.4, 0.1);
  actual[29] = hoy().vendido;
  const total = suma(actual), antes = suma(anterior), cambio = Math.round((total / antes - 1) * 100), pedidos = Math.round(suma(ventas, (x) => x.u) / 1.4);
  const porEnviar = [...leer("pedidos", []), ...EJEMPLOS].filter((p) => (estados[p.n] ?? (p.pago === "Mercado Pago" ? "enviar" : "pendiente")) === "enviar").length;
  const cifra = el("strong"), nPedidos = el("b"), promedio = el("b");
  const dato = (n, t, extra = {}) => el(extra.al ? "button" : "div", extra.al ? { type: "button", onclick: extra.al } : {}, n, el("span", { textContent: t }));
  const bloque = (titulo, ...h) => el("article", { className: "bloque" }, el("h2", { textContent: titulo }), ...h);
  const puestos = [...ventas].sort((x, y) => y.u - x.u).slice(0, 3);
  const podio = el("ol", { className: "podio" }, ...puestos.map((x, i) => {
    const barra = el("i"); barra.style.setProperty("--w", `${Math.round((x.u / puestos[0].u) * 100)}%`);
    return el("li", {}, el("figure", {}, el("img", { src: dirFoto(x.p.foto), alt: "", loading: "lazy" }), el("em", { textContent: i + 1 })),
      el("div", {}, el("b", { textContent: x.p.nombre }), el("span", { textContent: `${x.u} vendidos · ${pesos(x.u * x.p.precio)}` }), el("div", { className: "medida" }, barra)));
  }));
  const stock = (p) => { const v = cambios[p.id] ?? {}; return p.talles.length ? suma(p.talles, (t) => v.porTalle?.[t] ?? p.porTalle?.[t] ?? 5) : v.stock ?? p.stock ?? 5; };
  const faltan = D.productos.filter((p) => stock(p) <= 2).slice(0, 5);
  $("#mes").replaceChildren(
    el("article", { className: "portada-mes" }, el("span", { textContent: "Vendido en los últimos 30 días" }), cifra,
      el("p", {}, el("mark", { textContent: `${cambio >= 0 ? "▲" : "▼"} ${Math.abs(cambio)}%` }), ` contra los 30 días anteriores`), grafico(actual, anterior)),
    el("div", { className: "datos-mes" }, dato(nPedidos, "Pedidos"), dato(promedio, "Promedio por pedido"),
      dato(el("b", { textContent: porEnviar }), "Pendientes ›", { al: () => { ver = "enviar"; pintarPedidos(); $("#t-pedidos").click(); scrollTo(0, 0); } }),
      dato(el("b", { textContent: pesos(Math.max(...actual)) }), "Tu mejor día")),
    bloque("Lo que más sale", podio),
    bloque("Se están agotando", faltan.length
      ? el("ul", { className: "faltan" }, ...faltan.map((p) => el("li", {}, el("img", { src: dirFoto(p.foto), alt: "", loading: "lazy" }), el("b", { textContent: p.nombre }), el("span", { textContent: stock(p) ? `Quedan ${stock(p)}` : "Agotado" }))))
      : el("p", { className: "chico", textContent: "Nada por ahora. Cuando a un producto le queden 2 o menos, aparece acá." })),
    el("p", { className: "chico", textContent: "Cifras de ejemplo, no son ventas reales." }));
  subir(cifra, total, pesos); subir(nPedidos, pedidos, (n) => Math.round(n)); subir(promedio, total / pedidos, pesos);
}
/* Clientes: qué compró cada uno. Los de ejemplo se arman con los productos de la tienda; el que compra en la demo aparece primero. */
const NOMBRES = ["Ana", "Martín", "Lucía", "Sofía", "Diego", "Valentina", "Camila", "Joaquín", "Florencia"];
const COMPRAS = [[2, 19, 48], [1, 33], [4, 12, 30, 61], [9], [41], [6, 27], [52, 88], [34], [3, 15, 22]];
let quienes = "todos", abierto = "";
function clientes() {
  const compra = (i, hace) => ({ hace, lineas: [linea(D.productos[i % D.productos.length], 1)] });
  const ejemplos = NOMBRES.map((nombre, i) => ({ nombre: `${nombre} (ejemplo)`, compras: COMPRAS[i].map((hace, k) => compra(i * 2 + k, hace)) }));
  // Los dos pedidos de ejemplo son la última compra de Ana y de Martín.
  EJEMPLOS.forEach((p) => { const c = ejemplos.find((x) => x.nombre.startsWith(p.cliente)); c.compras[0] = { hace: c.compras[0].hace, lineas: p.lineas }; });
  const tuyos = leer("pedidos", []).map((p) => ({ hace: Math.floor((Date.now() - p.cuando) / 864e5), lineas: p.lineas, total: p.total }));
  const precio = (l) => (D.productos.find((x) => x.nombre === l.nombre)?.precio ?? 0) * l.cant;
  return [...(tuyos.length ? [{ nombre: "Tu cliente", compras: tuyos }] : []), ...ejemplos].map((c) => {
    const compras = c.compras.map((x) => ({ ...x, total: x.total ?? suma(x.lineas, precio) })).sort((a, b) => a.hace - b.hace);
    return { ...c, compras, total: suma(compras, (x) => x.total), ultima: compras[0].hace };
  });
}
const hacia = (d) => (d < 1 ? "hoy" : d === 1 ? "ayer" : `hace ${d} días`);
function pintarClientes() {
  const todos = clientes(), GRUPOS = { todos: ["Todos", () => true], vuelven: ["Vuelven", (c) => c.compras.length > 1], dormidos: ["Para saludar", (c) => c.ultima > 30] };
  const lista = todos.filter(GRUPOS[quienes][1]).sort((a, b) => (quienes === "dormidos" ? b.ultima - a.ultima : b.total - a.total));
  const filtros = el("div", { className: "cuentas-p tres" }, ...Object.entries(GRUPOS).map(([k, [t, f]]) => {
    const bt = boton("", "", () => { quienes = k; pintarClientes(); });
    bt.append(el("b", { textContent: todos.filter(f).length }), t); bt.setAttribute("aria-pressed", String(quienes === k));
    return bt;
  }));
  const foto = (n) => { const f = D.productos.find((x) => x.nombre === n)?.foto; return f ? el("img", { src: dirFoto(f), alt: "", loading: "lazy" }) : el("span"); };
  $("#clientes").replaceChildren(filtros, ...lista.map((c) => {
    const ficha = el("details", { className: "cliente-f", open: abierto === c.nombre },
      el("summary", {}, el("i", { textContent: c.nombre[0] }), el("span", {}, el("b", { textContent: c.nombre }), el("small", { textContent: `${c.compras.length} ${c.compras.length === 1 ? "compra" : "compras"} · última ${hacia(c.ultima)}` })), el("strong", { textContent: pesos(c.total) })),
      ...c.compras.map((x) => el("div", { className: "compra" }, el("small", { textContent: `Compró ${hacia(x.hace)} · ${pesos(x.total)}` }), ...x.lineas.map((l) => el("p", {}, foto(l.nombre), el("span", { textContent: `${l.cant} × ${l.nombre}${l.talle ? `, talle ${l.talle}` : ""}` }))))),
      boton("Escribirle por WhatsApp", "boton lleno", () => avisar(c.ultima > 30 ? "En tu tienda, se abre el chat para avisarle lo nuevo" : "En tu tienda, acá se abre su chat")));
    ficha.addEventListener("toggle", () => { if (ficha.open) abierto = c.nombre; });
    return ficha;
  }), el("p", { className: "chico", textContent: "Clientes de ejemplo, no son personas reales." }));
}
const solapas = [...document.querySelectorAll("[role=tab]")];
solapas.forEach((s, i) => {
  s.addEventListener("click", () => { if (s.id === "t-mes") pintarMes(); if (s.id === "t-clientes") pintarClientes(); scrollTo(0, 0); });
  s.addEventListener("click", () => solapas.forEach((x) => { const si = x === s; x.setAttribute("aria-selected", String(si)); x.tabIndex = si ? 0 : -1; document.getElementById(x.getAttribute("aria-controls")).hidden = !si; }));
  s.addEventListener("keydown", (e) => { if (e.key === "ArrowRight" || e.key === "ArrowLeft") { const o = solapas[(i + (e.key === "ArrowRight" ? 1 : solapas.length - 1)) % solapas.length]; o.click(); o.focus(); } });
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
