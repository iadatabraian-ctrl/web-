// Demo con datos inventados. Fotos de Unsplash, de uso libre.
const PRODUCTOS = [
  ["campera", "Campera bomber", 2890, "arriba", "mh", { S: 2, M: 4, L: 3, XL: 1 }],
  ["camisa", "Camisa de lunares", 1690, "arriba", "m", { S: 3, M: 1, L: 2, XL: 0 }],
  ["poncho", "Poncho tejido", 2190, "arriba", "m", { S: 2, M: 3, L: 2, XL: 2 }],
  ["blanca", "Remera lisa", 890, "arriba", "mh", { S: 5, M: 6, L: 4, XL: 3 }],
  ["denim", "Campera de jean", 3290, "arriba", "h", { S: 0, M: 2, L: 3, XL: 1 }],
  ["remera", "Remera estampada", 990, "arriba", "h", { S: 2, M: 4, L: 1, XL: 2 }],
  ["jean", "Jean recto", 1990, "abajo", "mh", { S: 3, M: 3, L: 2, XL: 2 }],
  ["short", "Short de jean", 1390, "abajo", "m", { S: 2, M: 2, L: 0, XL: 1 }],
  ["zapa", "Championes de lona", 2590, "calzado", "mh", { 37: 2, 39: 3, 41: 2, 43: 1 }],
  ["running", "Championes deportivos", 3490, "calzado", "mh", { 37: 1, 39: 2, 41: 2, 43: 0 }],
  ["botas", "Botas de cuero", 4690, "calzado", "mh", { 37: 1, 39: 1, 41: 3, 43: 2 }],
  ["cartera", "Cartera de mimbre", 2490, "extra", "m", { Único: 3 }],
  ["roja", "Cartera de mano", 2790, "extra", "m", { Único: 1 }],
  ["rosa", "Cartera con cadena", 1890, "extra", "m", { Único: 4 }],
  ["mochila", "Mochila urbana", 2290, "extra", "h", { Único: 3 }],
  ["gorra", "Gorra lisa", 790, "extra", "mh", { Único: 5 }],
].map(([id, nombre, precio, zona, genero, stock]) => ({ id, nombre, precio, zona, genero, stock }));
const ZONAS = { arriba: "Parte de arriba", abajo: "Pantalones y shorts", calzado: "Calzado", extra: "Carteras y accesorios" };
const CONJUNTOS = {
  m: [["campera", "jean", "zapa", "cartera"], ["poncho", "jean", "botas", "roja"], ["camisa", "short", "running", "rosa"]],
  h: [["denim", "jean", "botas", "mochila"], ["campera", "jean", "zapa", "gorra"], ["remera", "jean", "running", "mochila"]],
};
const TALLES = { ropa: ["S", "M", "L", "XL"], pie: ["37", "39", "41", "43"] };

const $ = (s, d = document) => d.querySelector(s);
const plata = (n) => "$ " + n.toLocaleString("es-UY");
const de = (id) => PRODUCTOS.find((p) => p.id === id);
const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
const flecha = '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>';
const foto = (p, extra = "") => `<img class="ropa" src="img/${p.id}.webp" alt="" draggable="false" ${extra}>`;

let guardado = {};
try { guardado = JSON.parse(localStorage.getItem("probador")) || {}; } catch { /* sin memoria: arranca de cero */ }
const E = { ropa: "M", pie: "39", genero: "m", bolsa: [], ...guardado, vista: "inicio", id: null, activa: "arriba", n: 0, puesto: null };
E.bolsa = E.bolsa.filter((x) => de(x.id));
const guardar = () => { try { localStorage.setItem("probador", JSON.stringify({ ropa: E.ropa, pie: E.pie, genero: E.genero, bolsa: E.bolsa })); } catch { /* sin memoria */ } };

const talleDe = (p) => (p.zona === "extra" ? "Único" : p.zona === "calzado" ? E.pie : E.ropa);
const quedan = (p, t = talleDe(p)) => (p.stock[t] || 0) - (E.bolsa.find((x) => x.id === p.id && x.talle === t)?.cant || 0);
const opciones = (zona) => PRODUCTOS.filter((p) => p.zona === zona && p.genero.includes(E.genero) && p.stock[talleDe(p)] > 0);
const notaStock = (n) => (n <= 0 ? "No queda en tu talle" : n === 1 ? "Queda 1" : "");

function avisar(t) {
  const a = $("#aviso"); a.textContent = t; a.classList.add("si");
  clearTimeout(avisar.t); avisar.t = setTimeout(() => a.classList.remove("si"), 2600);
}

/* Vistas */
const prenda = (p) => {
  const n = quedan(p);
  return `<li><button type="button" class="prenda ${n > 0 ? "" : "sin"}" data-producto="${p.id}"><span class="marco">${foto(p)}</span><b>${p.nombre}</b><span>${plata(p.precio)}</span>${notaStock(n) ? `<span class="no">${notaStock(n)}</span>` : ""}</button></li>`;
};
const generos = () => `<div class="genero" role="group" aria-label="Para quién"><button type="button" data-genero="m" aria-pressed="${E.genero === "m"}">Mujer</button><button type="button" data-genero="h" aria-pressed="${E.genero === "h"}">Hombre</button></div>`;

const VISTAS = {
  inicio: () => `<div class="ancho inicio"><h1>¿Qué estás buscando?</h1>
    <div class="puertas"><button type="button" class="puerta m" data-entrar="m">${foto(de("poncho"))}${foto(de("roja"))}<span>Mujer<small>Ver productos</small></span></button>
    <button type="button" class="puerta h" data-entrar="h">${foto(de("campera"))}${foto(de("mochila"))}<span>Hombre<small>Ver productos</small></span></button></div>
    <section class="seccion"><h2>Destacados</h2><ul class="grilla">${["camisa", "botas", "cartera", "remera"].map((i) => prenda(de(i))).join("")}</ul></section>
    <section class="banda"><h2>¿No sabés con qué combinarlo?</h2><p>Probá prendas juntas y llevate solo las que te gusten.</p><button type="button" class="boton claro" data-ir="conjunto">Combinar prendas</button></section></div>`,

  tienda: () => `<div class="ancho">${generos()}
    <div class="saltos">${Object.entries(ZONAS).map(([z, t]) => `<button type="button" class="pastilla" data-salto="${z}">${t}</button>`).join("")}</div>
    ${Object.entries(ZONAS).map(([z, t]) => `<section class="estante" id="z-${z}"><h2>${t}</h2><ul class="grilla">${PRODUCTOS.filter((p) => p.zona === z && p.genero.includes(E.genero)).sort((a, b) => (quedan(b) > 0) - (quedan(a) > 0)).map(prenda).join("")}</ul></section>`).join("")}</div>`,

  producto: () => {
    const p = de(E.id), t = talleDe(p), n = quedan(p);
    const unico = p.zona === "extra", grupo = p.zona === "calzado" ? "pie" : "ropa";
    const g = p.genero.includes(E.genero) ? E.genero : p.genero[0];
    const con = (CONJUNTOS[g].find((c) => c.includes(p.id)) || CONJUNTOS[g][0]).map(de).filter((x) => x.zona !== p.zona);
    return `<div class="ancho"><div class="ficha"><div class="foto">${foto(p, 'id="grande"')}</div><div><h1>${p.nombre}</h1><p class="precio">${plata(p.precio)}</p>
      ${unico ? "" : `<div class="opciones" style="margin-top:1rem" role="group" aria-label="Talle">${TALLES[grupo].map((x) => `<button type="button" data-talle="${x}" data-de="${grupo}" aria-pressed="${x === t}" ${p.stock[x] ? "" : "disabled"}>${x}</button>`).join("")}</div>`}
      <p class="nota">${n > 0 ? notaStock(n) : "No queda más en este talle"}</p>
      <div class="pila"><button type="button" class="boton" data-sumar="${p.id}" ${n > 0 ? "" : "disabled"}>Agregar a la bolsa</button><button type="button" class="boton claro" data-probar="${p.id}">Ver con qué combina</button></div></div></div>
      <section class="seccion"><h2>Queda bien con</h2><div>${con.map((x) => `<div class="junto"><button type="button" class="mini" data-producto="${x.id}" aria-label="Ver ${x.nombre}">${foto(x)}</button><button type="button" class="dato" data-producto="${x.id}"><b>${x.nombre}</b>${plata(x.precio)}</button><button type="button" class="pastilla" data-sumar="${x.id}" ${quedan(x) > 0 ? "" : "disabled"} aria-label="Agregar ${x.nombre}">${quedan(x) > 0 ? "Agregar" : "Sin talle"}</button></div>`).join("")}</div></section></div>`;
  },

  conjunto: () => {
    if (!E.puesto) armar(CONJUNTOS[E.genero][E.n]);
    return `<div class="combinar"><div class="cabeza">${generos()}<button type="button" class="pastilla" data-otro>Otra idea</button></div><div class="mesa"></div><div class="panel"></div></div>`;
  },

  bolsa: () => {
    if (!E.bolsa.length) return `<div class="ancho bolsa"><h1>Tu bolsa está vacía</h1><button type="button" class="boton" data-ir="tienda">Ver productos</button></div>`;
    return `<div class="ancho bolsa"><h1>Tu bolsa</h1>${E.bolsa.map((x, i) => { const p = de(x.id); return `<div class="junto"><button type="button" class="mini" data-producto="${p.id}" aria-label="Ver ${p.nombre}">${foto(p)}</button><button type="button" class="dato" data-producto="${p.id}"><b>${p.nombre}</b>${x.talle === "Único" ? "" : `Talle ${x.talle} · `}${x.cant > 1 ? `${x.cant} × ` : ""}${plata(p.precio)}</button><button type="button" class="pastilla" data-quitar="${i}" aria-label="Quitar ${p.nombre}">Quitar</button></div>`; }).join("")}
      <div class="suma"><span>Total</span><strong>${plata(E.bolsa.reduce((s, x) => s + de(x.id).precio * x.cant, 0))}</strong></div><button type="button" class="boton" data-pagar>Finalizar pedido</button></div>`;
  },
};

/* Combinar */
function armar(ids, fija) {
  E.puesto = {};
  for (const z in ZONAS) {
    const o = opciones(z), id = ids.find((i) => de(i).zona === z);
    E.puesto[z] = (o.find((p) => p.id === id) || o[0])?.id || null;
  }
  if (fija) { E.puesto[fija.zona] = fija.id; E.activa = fija.zona; }
}
const puestas = () => Object.values(E.puesto).filter(Boolean).map(de).filter((p) => quedan(p) > 0);

function pintarMesa() {
  const mesa = $(".mesa"); if (!mesa) return;
  mesa.innerHTML = Object.keys(ZONAS).map((z) => {
    const p = E.puesto[z] && de(E.puesto[z]);
    if (!p) return `<button type="button" class="hueco vacio" data-s="${z}" data-poner="${z}">Sumar ${z === "calzado" ? "calzado" : z === "extra" ? "accesorio" : z === "arriba" ? "parte de arriba" : "pantalón"}</button>`;
    const n = quedan(p);
    return `<div class="hueco" data-s="${z}">${foto(p)}</div><button type="button" class="cartel" data-s="${z}" data-activar="${z}" aria-pressed="${E.activa === z}" aria-label="${p.nombre}, ${plata(p.precio)}">${n > 0 ? plata(p.precio) : "En tu bolsa"}</button>`;
  }).join("");
  mesa.querySelectorAll(".hueco:not(.vacio)").forEach(arrastrar);
  pintarPanel();
}
function pintarPanel() {
  const lista = puestas(), p = E.puesto[E.activa] && de(E.puesto[E.activa]), varias = opciones(E.activa).length > 1;
  document.querySelectorAll(".cartel").forEach((c) => c.setAttribute("aria-pressed", c.dataset.s === E.activa));
  $(".panel").innerHTML = `${p ? `<div class="elegida">${varias ? `<button type="button" class="flecha" data-pasar="-1" aria-label="Anterior">${flecha}</button>` : ""}<p><b>${p.nombre}</b>${notaStock(quedan(p)) ? `<small>${quedan(p) > 0 ? "Queda 1" : "Ya está en tu bolsa"}</small>` : ""}</p>${varias ? `<button type="button" class="flecha der" data-pasar="1" aria-label="Siguiente">${flecha}</button>` : ""}</div>
    <div class="acciones"><button type="button" class="enlace" data-sacar>No la quiero</button><button type="button" class="enlace" data-producto="${p.id}">Ver detalle</button></div>` : `<p style="text-align:center;padding:.6rem 0 1rem">Tocá una prenda para cambiarla.</p>`}
    <div class="total"><strong>${plata(lista.reduce((s, x) => s + x.precio, 0))}</strong><button type="button" class="boton" data-llevar ${lista.length ? "" : "disabled"}>${lista.length === 1 ? "Agregar esta prenda" : lista.length ? `Agregar las ${lista.length}` : "Elegí una prenda"}</button></div>`;
}
function pasar(z, paso, desde = 0) {
  const o = opciones(z); if (o.length < 2) return;
  const i = o.findIndex((p) => p.id === E.puesto[z]);
  const viejo = $(`.hueco[data-s=${z}] img`)?.cloneNode();
  E.puesto[z] = o[(i + paso + o.length) % o.length].id; E.activa = z;
  pintarMesa();
  if (quieto || !viejo) return;
  const h = $(`.hueco[data-s=${z}]`), nuevo = $("img", h), w = innerWidth;
  h.append(viejo);
  viejo.animate([{ transform: `translateX(${desde}px) rotate(${desde / 22}deg)` }, { transform: `translateX(${-paso * w}px) rotate(${-paso * 16}deg)` }], { duration: 300, easing: "cubic-bezier(.4,0,.7,.4)", fill: "forwards" }).finished.then(() => viejo.remove(), () => {});
  nuevo.animate([{ transform: `translateX(${paso * w * 0.8}px) rotate(${paso * 14}deg)` }, { transform: `translateX(${-paso * 7}px) rotate(${-paso * 1.5}deg)`, offset: 0.72 }, { transform: "none" }], { duration: 460, easing: "cubic-bezier(.23,1,.32,1)" });
}
function arrastrar(h) {
  let x0 = null, dx = 0; const img = $("img", h);
  h.onpointerdown = (e) => { if (e.button) return; x0 = e.clientX; dx = 0; h.setPointerCapture(e.pointerId); };
  h.onpointermove = (e) => {
    if (x0 === null) return;
    dx = e.clientX - x0; if (opciones(h.dataset.s).length < 2) dx /= 5;
    img.style.transform = `translateX(${dx}px) rotate(${dx / 22}deg)`;
  };
  const soltar = (cancela) => {
    if (x0 === null) return; x0 = null;
    const z = h.dataset.s;
    if (!cancela && Math.abs(dx) > 45 && opciones(z).length > 1) return pasar(z, dx < 0 ? 1 : -1, dx);
    if (dx) img.animate([{ transform: img.style.transform }, { transform: "none" }], { duration: quieto ? 0 : 260, easing: "cubic-bezier(.23,1,.32,1)" });
    img.style.transform = "";
    if (!cancela && Math.abs(dx) < 6) { E.activa = z; pintarPanel(); }
  };
  h.onpointerup = () => soltar(false); h.onpointercancel = () => soltar(true);
}

/* Bolsa */
function contar() {
  const n = E.bolsa.reduce((s, x) => s + x.cant, 0), c = $("#cuenta");
  c.textContent = n; c.hidden = !n;
}
function meter(p, desde) {
  const talle = talleDe(p); if (quedan(p) <= 0) return false;
  const ya = E.bolsa.find((x) => x.id === p.id && x.talle === talle);
  if (ya) ya.cant++; else E.bolsa.push({ id: p.id, talle, cant: 1 });
  guardar(); contar();
  if (desde && !quieto) {
    const a = desde.getBoundingClientRect(), b = $('nav [data-ir="bolsa"] svg').getBoundingClientRect(), v = desde.cloneNode();
    v.removeAttribute("id"); v.className = "ropa vuela"; v.style.cssText = `left:${a.left}px;top:${a.top}px;width:${a.width}px;height:${a.height}px`;
    document.body.append(v);
    const x = b.left + b.width / 2 - a.left - a.width / 2, y = b.top + b.height / 2 - a.top - a.height / 2;
    v.animate([{ transform: "none" }, { transform: `translate(${x * 0.45}px,${y * 0.35 - 40}px) scale(.6) rotate(-6deg)`, offset: 0.45 }, { transform: `translate(${x}px,${y}px) scale(.06)`, opacity: 0.6 }], { duration: 620, easing: "cubic-bezier(.5,0,.3,1)" }).finished.then(() => v.remove(), () => v.remove());
  }
  return true;
}

/* Navegación: el botón Atrás del teléfono vuelve a la pantalla anterior */
let profundidad = 0;
function pintar(arriba = true) {
  $("#vista").innerHTML = VISTAS[E.vista]();
  if (E.vista === "conjunto") pintarMesa();
  $("#talle-actual").textContent = `Talle ${E.ropa} · ${E.pie}`;
  $("[data-atras]").hidden = E.vista !== "producto";
  document.querySelectorAll("nav button").forEach((b) => (b.dataset.ir === E.vista || (E.vista === "producto" && b.dataset.ir === "tienda") ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current")));
  contar();
  if (arriba) scrollTo({ top: 0, behavior: "instant" });
}
function ir(vista, id = null, origen) {
  if (vista === E.vista && id === E.id) return scrollTo({ top: 0, behavior: quieto ? "auto" : "smooth" });
  try { history.replaceState({ ...history.state, y: scrollY }, ""); history.pushState({ vista, id }, ""); profundidad++; } catch { /* visor sin historial */ }
  const cambiar = () => { E.vista = vista; E.id = id; pintar(); };
  if (origen && document.startViewTransition && !quieto) {
    origen.style.viewTransitionName = "prenda";
    document.startViewTransition(() => { cambiar(); const g = $("#grande"); if (g) g.style.viewTransitionName = "prenda"; }).finished.finally(() => { const g = $("#grande"); if (g) g.style.viewTransitionName = ""; });
  } else cambiar();
  $("#vista").focus({ preventScroll: true });
}
addEventListener("popstate", (e) => {
  profundidad = Math.max(0, profundidad - 1);
  E.vista = e.state?.vista || "inicio"; E.id = e.state?.id || null; pintar(false);
  scrollTo({ top: e.state?.y || 0, behavior: "instant" });
});
try { history.replaceState({ vista: "inicio", id: null }, ""); } catch { /* visor sin historial */ }

function pintarTalles() {
  document.querySelectorAll("#talles .opciones").forEach((o) => { const g = o.dataset.grupo; o.innerHTML = TALLES[g].map((t) => `<button type="button" data-talle="${t}" data-de="${g}" aria-pressed="${E[g] === t}">${t}</button>`).join(""); });
}

document.addEventListener("click", (e) => {
  const b = e.target.closest("button"); if (!b) return;
  const d = b.dataset;
  if (d.ir) ir(d.ir);
  else if ("atras" in d) { if (profundidad) history.back(); else ir("tienda"); }
  else if (d.entrar) { E.genero = d.entrar; E.puesto = null; E.n = 0; guardar(); ir("tienda"); }
  else if (d.genero) { E.genero = d.genero; E.puesto = null; E.n = 0; E.activa = "arriba"; guardar(); pintar(E.vista === "tienda"); $(`[data-genero=${d.genero}]`).focus({ preventScroll: true }); }
  else if (d.salto) $(`#z-${d.salto}`).scrollIntoView({ behavior: quieto ? "auto" : "smooth" });
  else if (d.producto) ir("producto", d.producto, $("img", b.closest(".junto") || b));
  else if (d.sumar) { const p = de(d.sumar), y = scrollY; if (meter(p, b.closest(".junto") ? $("img", b.closest(".junto")) : $("#grande"))) { avisar(`${p.nombre} en tu bolsa`); pintar(false); scrollTo({ top: y, behavior: "instant" }); $(`[data-sumar=${p.id}]:not([disabled])`)?.focus({ preventScroll: true }); } }
  else if (d.probar) { const p = de(d.probar); if (!p.genero.includes(E.genero)) E.genero = p.genero[0]; armar(CONJUNTOS[E.genero].find((c) => c.includes(p.id)) || CONJUNTOS[E.genero][0], p); ir("conjunto"); }
  else if ("otro" in d) { E.n = (E.n + 1) % CONJUNTOS[E.genero].length; armar(CONJUNTOS[E.genero][E.n]); pintarMesa(); if (!quieto) document.querySelectorAll(".hueco img").forEach((m, i) => m.animate([{ transform: "translateY(-24px) scale(1.04)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 360, delay: i * 50, easing: "cubic-bezier(.23,1,.32,1)", fill: "backwards" })); }
  else if (d.activar) { E.activa = d.activar; pintarPanel(); }
  else if (d.pasar) { const s = d.pasar; pasar(E.activa, Number(s)); $(`[data-pasar="${s}"]`)?.focus({ preventScroll: true }); }
  else if ("sacar" in d) { E.puesto[E.activa] = null; E.activa = Object.keys(ZONAS).find((z) => E.puesto[z]) || E.activa; pintarMesa(); }
  else if (d.poner) { E.puesto[d.poner] = opciones(d.poner)[0]?.id || null; if (!E.puesto[d.poner]) return avisar("No hay en tu talle"); E.activa = d.poner; pintarMesa(); }
  else if ("llevar" in d) { const l = puestas(); l.forEach((p) => meter(p, $(`.hueco[data-s=${p.zona}] img`))); avisar(l.length === 1 ? `${l[0].nombre} en tu bolsa` : `${l.length} prendas en tu bolsa`); pintarMesa(); }
  else if (d.quitar) { E.bolsa.splice(Number(d.quitar), 1); guardar(); pintar(false); }
  else if ("pagar" in d) avisar("Es una demo: acá seguiría el envío y el pago.");
  else if ("talles" in d) { pintarTalles(); $("#talles").showModal(); }
  else if ("cerrar" in d) $("#talles").close();
  else if (d.talle) {
    const y = scrollY; E[d.de] = d.talle; guardar();
    if (E.puesto) { const antes = E.puesto; for (const z in antes) if (antes[z] && !opciones(z).some((p) => p.id === antes[z])) antes[z] = opciones(z)[0]?.id || null; }
    pintarTalles(); pintar(false); scrollTo({ top: y, behavior: "instant" });
    $(`${$("#talles").open ? "#talles" : "#vista"} [data-talle="${d.talle}"]`)?.focus({ preventScroll: true });
  }
});
$("#talles").addEventListener("click", (e) => { if (e.target === e.currentTarget) e.currentTarget.close(); });
pintar();
