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
// El fondo toma un tono de la prenda que se está mirando.
const TONOS = { campera: "#ecd0bf", camisa: "#c6d5e2", poncho: "#dbd8c6", blanca: "#dcd6e6", denim: "#dfcda6", remera: "#d0d4cf", jean: "#c8d1dc", short: "#d3e0ea", zapa: "#e8caca", running: "#f3d3bd", botas: "#dccabb", cartera: "#f3d2b3", roja: "#f2c6bd", rosa: "#f1d2d9", mochila: "#c5cddf", gorra: "#d6dedc" };
const TALLES = { ropa: ["S", "M", "L", "XL"], pie: ["37", "39", "41", "43"] };

const $ = (s, d = document) => d.querySelector(s);
const plata = (n) => "$ " + n.toLocaleString("es-UY");
const de = (id) => PRODUCTOS.find((p) => p.id === id);
const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
const flecha = '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>';
const ruta = (id, grande) => `/demo-app/probador/img/${id}${grande ? "-g" : ""}.webp`;
const foto = (p, extra = "") => `<img class="ropa" src="${ruta(p.id)}" alt="" draggable="false" ${extra}>`;
const tenir = (id) => document.documentElement.style.setProperty("--f", TONOS[id] || "#cdd7d5");
const toque = () => { try { navigator.vibrate?.(8); } catch { /* sin vibración */ } };

let guardado = {};
try { guardado = JSON.parse(localStorage.getItem("probador")) || {}; } catch { /* sin memoria: arranca de cero */ }
const E = { ropa: "M", pie: "39", genero: "m", bolsa: [], ...guardado, vista: "inicio", id: null, activa: "arriba", n: 0, puesto: null, entrega: "casa", pedido: null };
E.bolsa = E.bolsa.filter((x) => de(x.id));
const guardar = () => { try { localStorage.setItem("probador", JSON.stringify({ ropa: E.ropa, pie: E.pie, genero: E.genero, bolsa: E.bolsa, sabe: E.sabe })); } catch { /* sin memoria */ } };

const talleDe = (p) => (p.zona === "extra" ? "Único" : p.zona === "calzado" ? E.pie : E.ropa);
const quedan = (p, t = talleDe(p)) => (p.stock[t] || 0) - (E.bolsa.find((x) => x.id === p.id && x.talle === t)?.cant || 0);
const opciones = (zona) => PRODUCTOS.filter((p) => p.zona === zona && p.genero.includes(E.genero) && p.stock[talleDe(p)] > 0);
const notaStock = (n) => (n <= 0 ? "No queda en tu talle" : n === 1 ? "Queda 1" : "");

function avisar(t) {
  const a = $("#aviso"); a.textContent = t; a.classList.add("si");
  clearTimeout(avisar.t); avisar.t = setTimeout(() => a.classList.remove("si"), 2600);
}

const total = () => E.bolsa.reduce((s, x) => s + de(x.id).precio * x.cant, 0);
const unidades = () => E.bolsa.reduce((s, x) => s + x.cant, 0);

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
    <section class="banda"><h2>¿No sabés con qué combinarlo?</h2><p>Probá prendas juntas y llevate solo las que te gusten.</p><button type="button" class="boton claro" data-ir="conjunto">Combinar prendas</button></section><p class="pie">Tienda de demostración de DeployUY. Productos y precios inventados.</p></div>`,

  tienda: () => `<div class="ancho">${generos()}
    <div class="saltos">${Object.entries(ZONAS).map(([z, t]) => `<button type="button" class="pastilla" data-salto="${z}">${t}</button>`).join("")}</div>
    ${Object.entries(ZONAS).map(([z, t]) => `<section class="estante" id="z-${z}"><h2>${t}</h2><ul class="grilla">${PRODUCTOS.filter((p) => p.zona === z && p.genero.includes(E.genero)).sort((a, b) => (quedan(b) > 0) - (quedan(a) > 0)).map(prenda).join("")}</ul></section>`).join("")}</div>`,

  producto: () => {
    const p = de(E.id), t = talleDe(p), n = quedan(p);
    const unico = p.zona === "extra", grupo = p.zona === "calzado" ? "pie" : "ropa";
    const g = p.genero.includes(E.genero) ? E.genero : p.genero[0];
    const con = (CONJUNTOS[g].find((c) => c.includes(p.id)) || CONJUNTOS[g][0]).map(de).filter((x) => x.zona !== p.zona);
    return `<div class="ancho"><div class="ficha"><button type="button" class="foto" data-zoom aria-label="Ampliar la foto" aria-pressed="false">${foto(p, 'id="grande"')}</button><div><h1>${p.nombre}</h1><p class="precio">${plata(p.precio)}</p>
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
      <div class="suma"><span>Total</span><strong>${plata(total())}</strong></div><button type="button" class="boton" data-ir="pago">Seguir con la compra</button></div>`;
  },

  pago: () => {
    if (!E.bolsa.length) return VISTAS.bolsa();
    const op = (v, t, n) => `<button type="button" class="elige" data-entrega="${v}" aria-pressed="${E.entrega === v}"><b>${t}</b>${n}</button>`;
    return `<div class="ancho bolsa"><h1>¿Cómo lo recibís?</h1><div class="pila" role="group" aria-label="Forma de entrega">${op("casa", "En tu casa", "Coordinás la dirección con la tienda.")}${op("agencia", "En una agencia", "Lo retirás en la que te quede cerca.")}</div>
      <div class="suma"><span>${unidades()} ${unidades() === 1 ? "producto" : "productos"}</span><strong>${plata(total())}</strong></div><p class="nota" style="margin-bottom:1rem">El envío se paga al recibir.</p><button type="button" class="boton" data-pagar>Pagar</button></div>`;
  },

  listo: () => {
    const p = E.pedido; if (!p) return VISTAS.inicio();
    return `<div class="ancho bolsa"><div class="pila-ropa" aria-hidden="true">${p.items.slice(0, 5).map((x, i) => `<img class="ropa" src="${ruta(x.id)}" alt="" style="--i:${i};--g:${[-9, 7, -4, 11, -12][i]}deg;--x:${[-26, 24, 2, -38, 38][i]}%">`).join("")}</div>
      <h1>¡Pedido listo!</h1><p>Es una demostración: no se cobró nada.</p>
      <section class="recibo"><h2>Así le llega a la tienda</h2>${p.items.map((x) => `<p><span>${x.cant > 1 ? `${x.cant} × ` : ""}${de(x.id).nombre}${x.talle === "Único" ? "" : `, talle ${x.talle}`}</span><span>${plata(de(x.id).precio * x.cant)}</span></p>`).join("")}<p><span>Entrega</span><span>${p.entrega === "casa" ? "A domicilio" : "En agencia"}</span></p><p class="fin"><span>Total</span><span>${plata(p.total)}</span></p></section>
      <button type="button" class="boton" data-ir="inicio">Volver a la tienda</button></div>`;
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
  tenir(E.puesto.arriba || E.puesto.abajo);
  pintarPanel();
}
function pintarPanel() {
  const lista = puestas(), p = E.puesto[E.activa] && de(E.puesto[E.activa]), varias = opciones(E.activa).length > 1;
  document.querySelectorAll(".cartel").forEach((c) => c.setAttribute("aria-pressed", c.dataset.s === E.activa));
  $(".panel").innerHTML = `${p ? `<div class="elegida">${varias ? `<button type="button" class="flecha" data-pasar="-1" aria-label="Anterior">${flecha}</button>` : ""}<p><b>${p.nombre}</b>${notaStock(quedan(p)) ? `<small>${quedan(p) > 0 ? "Queda 1" : "Ya está en tu bolsa"}</small>` : ""}</p>${varias ? `<button type="button" class="flecha der" data-pasar="1" aria-label="Siguiente">${flecha}</button>` : ""}</div>
    <div class="acciones"><button type="button" class="enlace" data-sacar>No la quiero</button><button type="button" class="enlace" data-producto="${p.id}">Ver detalle</button><button type="button" class="enlace" data-mandar>Mandar</button></div>` : `<p style="text-align:center;padding:.6rem 0 1rem">Tocá una prenda para cambiarla.</p>`}
    <div class="total"><strong>${plata(lista.reduce((s, x) => s + x.precio, 0))}</strong><button type="button" class="boton" data-llevar ${lista.length ? "" : "disabled"}>${lista.length === 1 ? "Agregar esta prenda" : lista.length ? `Agregar las ${lista.length}` : "Elegí una prenda"}</button></div>`;
}
const vecina = (z, paso) => { const o = opciones(z); return o[(o.findIndex((p) => p.id === E.puesto[z]) + paso + o.length) % o.length]; };
/* Cambia la prenda: la vieja sale para un lado y la nueva entra pegada atrás, desde donde la dejó el dedo. */
function pasar(z, paso, desde = 0) {
  if (opciones(z).length < 2) return;
  const viejo = $(`.hueco[data-s=${z}] .ropa`)?.cloneNode(), w = $(".mesa").clientWidth;
  E.puesto[z] = vecina(z, paso).id; E.activa = z;
  pintarMesa(); toque();
  if (quieto || !viejo) return;
  const h = $(`.hueco[data-s=${z}]`), nuevo = $(".ropa", h), x = paso * w + desde;
  h.append(viejo);
  viejo.animate([{ transform: `translateX(${desde}px) rotate(${desde / 22}deg)` }, { transform: `translateX(${-paso * w}px) rotate(${-paso * 16}deg)` }], { duration: 380, easing: "cubic-bezier(.23,1,.32,1)", fill: "forwards" }).finished.then(() => viejo.remove(), () => {});
  nuevo.animate([{ transform: `translateX(${x}px) rotate(${x / 22}deg)` }, { transform: `translateX(${-paso * 7}px) rotate(${-paso * 1.8}deg)`, offset: 0.62 }, { transform: "none" }], { duration: 520, easing: "cubic-bezier(.23,1,.32,1)" });
}
function arrastrar(h) {
  const z = h.dataset.s, img = $(".ropa", h);
  let x0 = null, dx = 0, t0 = 0, lados = [], w = 0;
  const mover = (el, x) => { el.style.transform = `translateX(${x}px) rotate(${x / 22}deg)`; };
  h.onpointerdown = (e) => { if (e.button) return; x0 = e.clientX; dx = 0; t0 = e.timeStamp; w = $(".mesa").clientWidth; h.setPointerCapture(e.pointerId); };
  h.onpointermove = (e) => {
    if (x0 === null) return;
    dx = e.clientX - x0;
    const hay = opciones(z).length > 1; if (!hay) dx /= 5;
    if (hay && !lados.length && Math.abs(dx) > 4) lados = [-1, 1].map((d) => { const v = new Image(); v.className = "ropa"; v.alt = ""; v.src = ruta(vecina(z, d).id); v.dataset.d = d; h.append(v); return v; });
    mover(img, dx); lados.forEach((v) => mover(v, v.dataset.d * w + dx));
  };
  const soltar = (e, cancela) => {
    if (x0 === null) return; x0 = null;
    lados.forEach((v) => v.remove()); lados = [];
    const rapido = Math.abs(dx) / Math.max(1, e.timeStamp - t0) > 0.35 && Math.abs(dx) > 18;
    if (!cancela && (rapido || Math.abs(dx) > w * 0.22) && opciones(z).length > 1) return pasar(z, dx < 0 ? 1 : -1, dx);
    if (dx) img.animate([{ transform: img.style.transform }, { transform: "none" }], { duration: quieto ? 0 : 300, easing: "cubic-bezier(.23,1,.32,1)" });
    img.style.transform = "";
    if (!cancela && Math.abs(dx) < 6) { E.activa = z; pintarPanel(); }
  };
  h.onpointerup = (e) => soltar(e, false); h.onpointercancel = (e) => soltar(e, true);
}
/* La primera vez, la prenda se corre sola un poco para mostrar que se desliza. */
function pista() {
  if (quieto || E.sabe) return;
  E.sabe = true; guardar();
  $(".hueco[data-s=arriba] .ropa")?.animate([{ transform: "none" }, { transform: "translateX(-42px) rotate(-3deg)" }, { transform: "translateX(14px) rotate(1deg)" }, { transform: "none" }], { duration: 900, delay: 650, easing: "cubic-bezier(.77,0,.175,1)" });
}
function mandar() {
  const ids = Object.values(E.puesto).filter(Boolean), url = `${location.origin}/demo/casa-lima?g=${E.genero}&c=${ids.join(".")}`, text = "¿Qué te parece este conjunto?";
  if (navigator.share) navigator.share({ text, url }).catch(() => {});
  else open(`https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`, "_blank", "noopener");
}

/* Foto ampliada: un toque acerca, el dedo la recorre, otro toque la aleja. */
function ampliar(b, e) {
  const img = $(".ropa", b), si = b.getAttribute("aria-pressed") !== "true", c = b.getBoundingClientRect();
  b.setAttribute("aria-pressed", si); b.setAttribute("aria-label", si ? "Alejar la foto" : "Ampliar la foto");
  if (!si) { img.style.transform = ""; b.onpointermove = null; return; }
  const limite = (v, m) => Math.max(-m, Math.min(m, v)), mx = c.width * 0.6, my = c.height * 0.6;
  let x = e.detail ? limite((c.left + c.width / 2 - e.clientX) * 1.2, mx) : 0, y = e.detail ? limite((c.top + c.height / 2 - e.clientY) * 1.2, my) : 0;
  const poner = () => { img.style.transform = `translate(${x}px,${y}px) scale(2.2)`; };
  poner();
  let ux, uy; b.dataset.movio = "";
  b.onpointerdown = (q) => { ux = q.clientX; uy = q.clientY; b.dataset.movio = ""; };
  b.onpointermove = (q) => {
    if (!q.buttons || ux === undefined) return;
    if (Math.abs(q.clientX - ux) + Math.abs(q.clientY - uy) > 3) b.dataset.movio = "1";
    x = limite(x + q.clientX - ux, mx); y = limite(y + q.clientY - uy, my); ux = q.clientX; uy = q.clientY; poner();
  };
}

/* Bolsa */
function contar() {
  const n = unidades(), c = $("#cuenta");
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
  if (E.vista !== "conjunto") tenir(E.vista === "producto" ? E.id : "");
  if (E.vista === "conjunto") { pintarMesa(); pista(); }
  if (E.vista === "producto") { const id = E.id, g = new Image(); g.src = ruta(id, true); g.decode().then(() => { if (E.id === id && $("#grande")) $("#grande").src = g.src; }, () => {}); }
  $("#talle-actual").textContent = `Talle ${E.ropa} · ${E.pie}`;
  $("[data-atras]").hidden = !["producto", "pago"].includes(E.vista);
  document.querySelectorAll("nav button").forEach((b) => (b.dataset.ir === E.vista || (E.vista === "producto" && b.dataset.ir === "tienda") || (["pago", "listo"].includes(E.vista) && b.dataset.ir === "bolsa") ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current")));
  contar();
  if (arriba) scrollTo({ top: 0, behavior: "instant" });
}
/* Cambia la vista llevando la prenda de un lugar al otro. */
function conPrenda(cambiar, destino) {
  const t = document.startViewTransition(() => { document.querySelectorAll(".ropa").forEach((g) => { g.style.viewTransitionName = ""; }); cambiar(); const g = destino(); if (g) g.style.viewTransitionName = "prenda"; });
  t.ready.catch(() => {}); // si gira el teléfono en el medio, cambia sin animación
  t.finished.finally(() => document.querySelectorAll(".ropa").forEach((g) => { g.style.viewTransitionName = ""; }));
}
function ir(vista, id = null, origen) {
  if (vista === E.vista && id === E.id) return scrollTo({ top: 0, behavior: quieto ? "auto" : "smooth" });
  if (vista === "conjunto" && E.puesto && !Object.values(E.puesto).some(Boolean)) E.puesto = null;
  try { history.replaceState({ ...history.state, y: scrollY }, ""); history.pushState({ vista, id }, ""); profundidad++; } catch { /* visor sin historial */ }
  $("#aviso").classList.remove("si");
  const cambiar = () => { E.vista = vista; E.id = id; pintar(); };
  if (origen && document.startViewTransition && !quieto) {
    origen.style.viewTransitionName = "prenda";
    conPrenda(cambiar, () => $("#grande") || $(`.hueco[data-s=${E.activa}] .ropa`));
  } else cambiar();
  $("#vista").focus({ preventScroll: true });
}
addEventListener("popstate", (e) => {
  profundidad = Math.max(0, profundidad - 1);
  const antes = E.vista === "producto" && E.id, volver = () => { E.vista = e.state?.vista || "inicio"; E.id = e.state?.id || null; pintar(false); scrollTo({ top: e.state?.y || 0, behavior: "instant" }); };
  if (!antes || !document.startViewTransition || quieto) return volver();
  $("#grande").style.viewTransitionName = "prenda";
  conPrenda(volver, () => $(`.prenda[data-producto=${antes}] .ropa`));
});
// Link compartido: abre el conjunto que armó la otra persona.
const pedido = new URLSearchParams(location.search), ids = (pedido.get("c") || "").split(".").filter(de);
if (ids.length) {
  E.genero = pedido.get("g") === "h" ? "h" : "m"; E.puesto = {};
  for (const z in ZONAS) E.puesto[z] = ids.find((i) => de(i).zona === z && de(i).genero.includes(E.genero)) || null;
  if (Object.values(E.puesto).some(Boolean)) { E.vista = "conjunto"; E.activa = Object.keys(ZONAS).find((k) => E.puesto[k]); } else E.puesto = null;
}
try { history.replaceState({ vista: E.vista, id: null }, ""); } catch { /* visor sin historial */ }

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
  else if (d.probar) { const p = de(d.probar); if (!p.genero.includes(E.genero)) E.genero = p.genero[0]; armar(CONJUNTOS[E.genero].find((c) => c.includes(p.id)) || CONJUNTOS[E.genero][0], p); ir("conjunto", null, $("#grande")); }
  else if ("otro" in d) { E.n = (E.n + 1) % CONJUNTOS[E.genero].length; armar(CONJUNTOS[E.genero][E.n]); pintarMesa(); if (!quieto) document.querySelectorAll(".hueco img").forEach((m, i) => m.animate([{ transform: `translateY(-60px) rotate(${i % 2 ? 9 : -9}deg) scale(1.12)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 360, delay: i * 50, easing: "cubic-bezier(.23,1,.32,1)", fill: "backwards" })); }
  else if (d.activar) { E.activa = d.activar; pintarPanel(); }
  else if (d.pasar) { const s = d.pasar; pasar(E.activa, Number(s)); $(`[data-pasar="${s}"]`)?.focus({ preventScroll: true }); }
  else if ("sacar" in d) { E.puesto[E.activa] = null; E.activa = Object.keys(ZONAS).find((z) => E.puesto[z]) || E.activa; pintarMesa(); }
  else if (d.poner) { E.puesto[d.poner] = opciones(d.poner)[0]?.id || null; if (!E.puesto[d.poner]) return avisar("No hay en tu talle"); E.activa = d.poner; pintarMesa(); }
  else if ("llevar" in d) { const l = puestas(); l.forEach((p) => meter(p, $(`.hueco[data-s=${p.zona}] img`))); avisar(l.length === 1 ? `${l[0].nombre} en tu bolsa` : `${l.length} prendas en tu bolsa`); pintarMesa(); }
  else if (d.quitar) { E.bolsa.splice(Number(d.quitar), 1); guardar(); pintar(false); }
  else if (d.entrega) { E.entrega = d.entrega; pintar(false); $(`[data-entrega=${d.entrega}]`).focus({ preventScroll: true }); }
  else if ("pagar" in d) { E.pedido = { items: E.bolsa, entrega: E.entrega, total: total() }; E.bolsa = []; guardar(); toque(); ir("listo"); }
  else if ("mandar" in d) mandar();
  else if ("zoom" in d) { if (b.dataset.movio) b.dataset.movio = ""; else ampliar(b, e); }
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
