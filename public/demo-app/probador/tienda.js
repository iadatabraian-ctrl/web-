/* Modelo "Probador". Sin datos en la página muestra Casa Lima (tienda inventada, fotos de Unsplash de uso libre);
   con <script id="datos"> muestra la tienda creada desde el panel (demos/src/paginas.js). */
const D = JSON.parse(document.getElementById("datos")?.textContent ?? "null");
// Los textos del panel van dentro del HTML: sin signos que lo rompan.
const limpio = (t) => String(t).replace(/[<>"]/g, "");
const TIENDA = D ? limpio(D.nombre) : "Casa Lima", SLUG = D ? D.slug : "casa-lima";
const leerDemo = (k, v) => { try { return JSON.parse(localStorage.getItem(`demo-${SLUG}-${k}`)) ?? v; } catch { return v; } };
/* Precio y stock que se hayan tocado en el panel de ejemplo o gastado en compras anteriores. */
const cambiado = (id) => leerDemo("cambios", {})[id] ?? {};
/* Promos de ejemplo de Casa Lima (las demás salen de demos/src/promos.js). Los mismos precios están en panel.html. */
const PROMOS = {camisa: 1350, jeanancho: 1860, cartera: 1990, linoblanca: 1350, jeangris: 1590, urbanas: 2790};
/** Lo que se cambió de Casa Lima desde el panel (/demo/casa-lima/cambios.js). Si no llega, se ve la original. */
const LIMA = D ? { p: {} } : window.LIMA ?? { p: {} }, editado = (id) => (Object.hasOwn(LIMA.p, id) ? LIMA.p[id] : {});
const PRODUCTOS = D ? D.productos.map((p) => ({ ...p, nombre: limpio(p.nombre), stock: Object.fromEntries((p.talles.length ? p.talles.map(limpio) : ["Único"]).map((t) => [t, p.talles.length ? cambiado(p.id).porTalle?.[t] ?? 5 : cambiado(p.id).stock ?? 5])), precio: cambiado(p.id).precio ?? p.precio })).map((p) => ({ ...p, antes: p.antes > p.precio ? p.antes : 0 })) : [
  ["corta", "Remera corta blanca", 950, "arriba", "m", { S: 4, M: 4, L: 2, XL: 1 }],
  ["cortarosa", "Remera corta rosa", 950, "arriba", "m", { S: 3, M: 4, L: 2, XL: 1 }],
  ["cortanegra", "Remera corta negra", 950, "arriba", "m", { S: 3, M: 5, L: 3, XL: 2 }],
  ["top", "Top de morley blanco", 890, "arriba", "m", { S: 3, M: 4, L: 2, XL: 1 }],
  ["topnegro", "Top de morley negro", 890, "arriba", "m", { S: 2, M: 4, L: 3, XL: 1 }],
  ["camisa", "Camisa de lunares", 1690, "arriba", "m", { S: 3, M: 1, L: 2, XL: 0 }],
  ["poncho", "Poncho tejido", 2190, "arriba", "m", { S: 2, M: 3, L: 2, XL: 2 }],
  ["jeanancho", "Jean ancho tiro alto", 2190, "abajo", "m", { S: 3, M: 4, L: 3, XL: 1 }],
  ["jeanchupin", "Jean chupín azul", 1990, "abajo", "m", { S: 3, M: 5, L: 2, XL: 2 }],
  ["pollera", "Pollera blanca", 1490, "abajo", "m", { S: 2, M: 4, L: 3, XL: 1 }],
  ["polleraarena", "Pollera arena", 1490, "abajo", "m", { S: 3, M: 3, L: 2, XL: 1 }],
  ["short", "Short de jean", 1390, "abajo", "m", { S: 2, M: 2, L: 0, XL: 1 }],
  ["floreado", "Pantalón floreado", 1890, "abajo", "m", { S: 2, M: 3, L: 2, XL: 1 }],
  ["vestido", "Vestido de jean", 2690, "entera", "m", { S: 2, M: 3, L: 2, XL: 1 }],
  ["enterito", "Enterito corto verde", 2290, "entera", "m", { S: 2, M: 2, L: 1, XL: 1 }],
  ["blancos", "Champion blanco", 2990, "calzado", "m", { 36: 2, 37: 3, 38: 3, 39: 2 }],
  ["zapa", "Championes de lona", 2590, "calzado", "m", { 36: 2, 37: 3, 38: 2, 39: 2 }],
  ["sandalia", "Sandalia de cuero", 1990, "calzado", "m", { 35: 0, 36: 3, 37: 3, 38: 1, 39: 2 }],
  ["cartera", "Cartera de mimbre", 2490, "extra", "m", { Único: 3 }],
  ["roja", "Cartera de mano", 2790, "extra", "m", { Único: 1 }],
  ["rosa", "Cartera con cadena", 1890, "extra", "m", { Único: 4 }],
  ["vino", "Lentes color vino", 1190, "extra", "m", { Único: 3 }],
  ["lisa", "Remera lisa blanca", 890, "arriba", "h", { S: 5, M: 6, L: 4, XL: 3 }],
  ["negra", "Remera lisa negra", 890, "arriba", "h", { S: 4, M: 5, L: 3, XL: 2 }],
  ["arena", "Remera lisa arena", 890, "arriba", "h", { S: 3, M: 4, L: 4, XL: 2 }],
  ["marino", "Remera lisa azul", 890, "arriba", "h", { S: 2, M: 5, L: 4, XL: 3 }],
  ["verde", "Remera lisa verde", 890, "arriba", "h", { S: 2, M: 3, L: 3, XL: 1 }],
  ["linoblanca", "Lino manga corta", 1690, "arriba", "h", { S: 2, M: 4, L: 3, XL: 2 }],
  ["camisalino", "Lino manga larga", 1890, "arriba", "h", { S: 2, M: 3, L: 1, XL: 1 }],
  ["buzogris", "Canguro gris", 1790, "arriba", "h", { S: 3, M: 4, L: 4, XL: 2 }],
  ["buzobordo", "Canguro bordó", 1790, "arriba", "h", { S: 2, M: 3, L: 3, XL: 1 }],
  ["campera", "Campera bomber", 2890, "arriba", "h", { S: 2, M: 4, L: 3, XL: 1 }],
  ["denim", "Campera de jean", 3290, "arriba", "h", { S: 0, M: 2, L: 3, XL: 1 }],
  ["jeanoscuro", "Jean recto azul", 1990, "abajo", "h", { S: 2, M: 4, L: 3, XL: 1 }],
  ["jeanclaro", "Jean recto celeste", 1990, "abajo", "h", { S: 3, M: 4, L: 2, XL: 2 }],
  ["jeangris", "Jean recto gris", 1990, "abajo", "h", { S: 2, M: 3, L: 3, XL: 2 }],
  ["bermuda", "Bermuda arena", 1390, "abajo", "h", { S: 3, M: 4, L: 3, XL: 2 }],
  ["bermudaazul", "Bermuda azul", 1390, "abajo", "h", { S: 2, M: 5, L: 3, XL: 2 }],
  ["bermudaverde", "Bermuda verde", 1390, "abajo", "h", { S: 2, M: 3, L: 2, XL: 1 }],
  ["urbanas", "Championes beige", 3490, "calzado", "h", { 39: 2, 40: 2, 41: 3, 42: 2, 43: 1 }],
  ["mocasin", "Mocasín de cuero", 3990, "calzado", "h", { 39: 1, 40: 2, 41: 2, 42: 2, 43: 1 }],
  ["botas", "Botas de cuero", 4690, "calzado", "h", { 39: 1, 40: 1, 41: 3, 42: 2, 43: 2 }],
  ["mochila", "Mochila urbana", 2290, "extra", "h", { Único: 3 }],
  ["gorra", "Gorra lisa", 790, "extra", "h", { Único: 5 }],
  ["lentes", "Lentes de madera", 1290, "extra", "h", { Único: 4 }],
].map(([id, nombre, precio, zona, genero, stock]) => {
  const c = cambiado(id);
  const e = editado(id), rebaja = e.precio ? 0 : PROMOS[id], vale = c.precio ?? e.precio ?? rebaja ?? precio;
  if (e.talles) stock = Object.fromEntries((e.talles.length ? e.talles.map(limpio) : ["Único"]).map((t) => [t, stock[t] ?? 3]));
  return { id, nombre: e.nombre ? limpio(e.nombre) : nombre, precio: vale, antes: rebaja && vale < precio ? precio : 0, zona, genero, stock: Object.fromEntries(Object.entries(stock).map(([t, n]) => [t, (t === "Único" ? c.stock : c.porTalle?.[t]) ?? n])), sinFondo: e.foto ? e.sinFondo : true };
}).filter((p) => !editado(p.id).fuera);
// Mujer y Hombre se separan solo si la tienda marcó productos de cada uno.
const SEPARA = PRODUCTOS.some((p) => !p.genero.includes("h")) && PRODUCTOS.some((p) => !p.genero.includes("m"));
if (!SEPARA) PRODUCTOS.forEach((p) => { p.genero = "mh"; });
const ZONAS = Object.fromEntries(Object.entries({ arriba: "Parte de arriba", abajo: D ? "Parte de abajo" : "Pantalones y shorts", entera: D ? "Enterizos y conjuntos" : "Vestidos y enteritos", calzado: "Calzado", extra: "Carteras y accesorios" }).filter(([z]) => PRODUCTOS.some((p) => p.zona === z)));
// Lo que se puede combinar: un vestido o un conjunto ya viene armado.
const COMBO = Object.keys(ZONAS).filter((z) => z !== "entera"), COMBINA = COMBO.length > 1, DOS = COMBO.some((z) => z === "calzado" || z === "extra") ? "" : " dos";
/** Para una tienda del panel: el primero de cada grupo, el segundo de cada grupo, y así. */
const armados = (g) => Array.from({ length: 4 }, (_, i) => COMBO.map((z) => PRODUCTOS.filter((p) => p.zona === z && p.genero.includes(g))).filter((l) => l.length).map((l) => l[i % l.length].id));
const hayProducto = (id) => PRODUCTOS.some((p) => p.id === id);
/** Si una prenda del conjunto se quitó de la tienda, entra otra del mismo tipo que no esté ya en otro conjunto. */
const completar = (conjuntos) => Object.fromEntries(Object.entries(conjuntos).map(([g, l]) => [g, l.map((c, i) => c.map((id, j) => {
  if (hayProducto(id)) return id;
  const otras = PRODUCTOS.filter((p) => p.zona === ["arriba", "abajo", "calzado", "extra"][j] && p.genero.includes(g)), libres = otras.filter((p) => !l.flat().includes(p.id)), de = libres.length ? libres : otras;
  return de[i % de.length]?.id;
}).filter(Boolean))]));
const CONJUNTOS = D ? { m: armados("m"), h: armados("h") } : completar({
  m: [["corta", "jeanancho", "blancos", "rosa"], ["topnegro", "pollera", "zapa", "vino"], ["cortarosa", "jeanchupin", "blancos", "vino"], ["top", "polleraarena", "blancos", "rosa"]],
  h: [["marino", "bermuda", "urbanas", "lentes"], ["lisa", "jeanoscuro", "urbanas", "gorra"], ["negra", "jeanclaro", "botas", "mochila"], ["linoblanca", "jeangris", "mocasin", "lentes"]],
});
// En Casa Lima se combinan solo básicos de un mismo estilo: cualquier remera queda bien con cualquier pantalón. El resto se ve en la tienda.
const BASICOS = D ? null : new Set([...Object.values(CONJUNTOS).flat(2), "cortanegra", "sandalia", "short", "arena", "verde", "bermudaazul", "bermudaverde"]);
// El fondo toma un tono de la prenda que se está mirando.
const TONOS = { corta: "#e9d6d3", cortarosa: "#f1d9d6", cortanegra: "#e3d3d6", top: "#ead9cf", topnegro: "#dfd2dc", camisa: "#c6d5e2", poncho: "#dbd8c6", jeanancho: "#c9dbe6", jeanchupin: "#cdd3e3", pollera: "#e3d5dc", polleraarena: "#ecdcc3", short: "#d3e0ea", floreado: "#f0d5d2", vestido: "#cfdaea", enterito: "#d0d9cd", blancos: "#dde2e6", zapa: "#e8caca", sandalia: "#ecd0bf", cartera: "#f3d2b3", roja: "#f2c6bd", rosa: "#f1d2d9", vino: "#f1d2d9", lisa: "#dcd6e6", negra: "#d8d3cc", arena: "#e6d9c4", marino: "#c9d3e4", verde: "#d3dbc9", linoblanca: "#cfdcdc", camisalino: "#e0d3c0", buzogris: "#d3d7dd", buzobordo: "#e6cccd", campera: "#ecd0bf", denim: "#dfcda6", jeanoscuro: "#c8d1e2", jeanclaro: "#cfdcea", jeangris: "#d5d7da", bermuda: "#e8dccb", bermudaazul: "#cbd4e4", bermudaverde: "#d6dcc6", urbanas: "#ecd9c0", mocasin: "#ecccb4", botas: "#dccabb", mochila: "#c5cddf", gorra: "#d6dedc", lentes: "#c6d5e2" };
/* Talles por grupo: un pantalón 42 no usa el mismo talle que una remera M. */
PRODUCTOS.forEach((p) => { const t = Object.keys(p.stock); p.grupo = t[0] === "Único" ? "" : p.zona === "calzado" ? "pie" : p.zona === "abajo" && t.every((x) => /^\d/.test(x)) ? "pant" : "ropa"; });
const LETRAS = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "XXXL"];
const orden = (t) => { const i = LETRAS.indexOf(t.toUpperCase()); return i < 0 ? parseFloat(t) || 999 : i; };
const TALLES = Object.fromEntries(["ropa", "pant", "pie"].map((g) => [g, [...new Set(PRODUCTOS.filter((p) => p.grupo === g).flatMap((p) => Object.keys(p.stock)))].sort((a, b) => orden(a) - orden(b))]));
/** Los talles que usa cada género: el calzado de mujer y el de hombre no comparten numeración. */
const tallesDe = (g) => TALLES[g].filter((t) => PRODUCTOS.some((p) => p.grupo === g && p.genero.includes(E.genero) && t in p.stock));
const GRUPOS = Object.keys(TALLES).filter((g) => TALLES[g].length);
/** Talle de arranque: el que tienen más productos. */
const comun = (g, de = "mh") => TALLES[g].map((t) => [t, PRODUCTOS.filter((p) => p.grupo === g && p.stock[t] && (de === "mh" || p.genero.includes(de))).length]).sort((a, b) => b[1] - a[1])[0]?.[0];

const $ = (s, d = document) => d.querySelector(s);
const plata = (n) => "$ " + n.toLocaleString("es-UY");
const de = (id) => PRODUCTOS.find((p) => p.id === id);
const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
const flecha = '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>';
const ruta = (id, grande) => D ? D.base + de(id).foto : editado(id).foto ? LIMA.base + LIMA.p[id].foto : `/demo-app/probador/img/${id}${grande ? "-g" : ""}.webp`;
const foto = (p, extra = "") => `<img class="ropa${p.sinFondo ? "" : " con-fondo"}" src="${ruta(p.id)}" alt="" draggable="false" ${extra}>`;
const tenir = (id) => document.documentElement.style.setProperty("--f", D ? de(id)?.tono || D.fondo : editado(id).tono || TONOS[id] || "#f3ece4");
const toque = () => { try { navigator.vibrate?.(8); } catch { /* sin vibración */ } };

const MEMORIA = D ? `probador-${SLUG}` : "probador";
let guardado = {};
try { guardado = JSON.parse(localStorage.getItem(MEMORIA)) || {}; } catch { /* sin memoria: arranca de cero */ }
const E = { ropa: D ? comun("ropa") : "M", pant: comun("pant"), pie: D ? comun("pie") : "39", genero: "m", bolsa: [], ...guardado, vista: "inicio", id: null, activa: COMBO[0], n: 0, puesto: null, entrega: "casa", pedido: null };
for (const g in TALLES) if (!TALLES[g].includes(E[g])) E[g] = comun(g);
/** Cambia de género; si el talle elegido no existe para ese género, toma el que tienen más productos. */
const vestirDe = (genero) => { E.genero = genero; for (const g in TALLES) if (tallesDe(g).length && !tallesDe(g).includes(E[g])) E[g] = comun(g, genero); };
vestirDe(E.genero);
E.bolsa = E.bolsa.filter((x) => de(x.id)?.stock[x.talle]);
const guardar = () => { try { localStorage.setItem(MEMORIA, JSON.stringify({ ropa: E.ropa, pant: E.pant, pie: E.pie, genero: E.genero, bolsa: E.bolsa, sabe: E.sabe })); } catch { /* sin memoria */ } };

const talleDe = (p) => (p.grupo ? E[p.grupo] : "Único");
const quedan = (p, t = talleDe(p)) => (p.stock[t] || 0) - (E.bolsa.find((x) => x.id === p.id && x.talle === t)?.cant || 0);
const opciones = (zona) => PRODUCTOS.filter((p) => p.zona === zona && p.genero.includes(E.genero) && p.stock[talleDe(p)] > 0 && (!BASICOS || BASICOS.has(p.id)));
const notaStock = (n) => (n <= 0 ? "No queda en tu talle" : n === 1 ? "Queda 1" : "");

function avisar(t, callado) {
  const a = $("#aviso"); a.textContent = t; a.classList.toggle("voz", callado && !quieto); a.classList.add("si");
  clearTimeout(avisar.t); avisar.t = setTimeout(() => a.classList.remove("si"), 2600);
}

const total = () => E.bolsa.reduce((s, x) => s + de(x.id).precio * x.cant, 0);
const unidades = () => E.bolsa.reduce((s, x) => s + x.cant, 0);

/* Movimiento. Cada gesto muestra qué pasó con la prenda; nada tapa ni demora un botón. */
const SALE = "cubic-bezier(.23,1,.32,1)", CAE = "cubic-bezier(.3,1.35,.5,1)";
const mover = (el, cuadros, ms, extra) => (quieto || !el ? null : el.animate(cuadros, { duration: ms, easing: SALE, fill: "backwards", ...extra }));
const PESO = { arriba: [0, -150, -14, 0], abajo: [0, 130, 9, 60], extra: [120, -70, 20, 130], calzado: [130, 60, -24, 180] }; // de dónde viene, giro y turno
function apoyar(zonas = COMBO) {
  zonas.forEach((z) => { const [x, y, g, t] = PESO[z]; mover($(`.hueco[data-s=${z}] .ropa`), [{ transform: `translate(${x}px,${y}px) rotate(${g}deg) scale(1.3)`, opacity: 0 }, { opacity: 1, offset: 0.3 }, { transform: "none", opacity: 1 }], 560, { delay: t, easing: CAE }); });
  document.querySelectorAll(".cartel").forEach((c) => mover(c, [{ opacity: 0, transform: "scale(.7)" }, { opacity: 1, transform: "none" }], 240, { delay: 260 }));
}
/* Deja una copia de la prenda en el aire para que se vaya mientras la nueva ya está entrando. */
function copiaDe(img, clase = "") {
  const c = img.getBoundingClientRect(), v = img.cloneNode(), a = { width: img.offsetWidth, height: img.offsetHeight }; // medida sin el giro
  a.left = c.left + (c.width - a.width) / 2; a.top = c.top + (c.height - a.height) / 2;
  v.removeAttribute("id"); v.className = `ropa vuela ${clase}`; v.style.cssText = `left:${a.left}px;top:${a.top}px;width:${a.width}px;height:${a.height}px`;
  document.body.append(v); return v;
}
const irse = (v, cuadros, ms, extra) => v.animate(cuadros, { duration: ms, easing: "cubic-bezier(.5,0,.75,.4)", fill: "forwards", ...extra }).finished.then(() => v.remove(), () => v.remove());
function despejar(z) {
  const img = !quieto && $(`.hueco[data-s=${z}] .ropa`); if (!img) return;
  const [x, y, g] = PESO[z];
  irse(copiaDe(img), [{ transform: "none", opacity: 1 }, { transform: `translate(${(x || -190) * 1.7}px,${y * 0.8}px) rotate(${g * 2}deg)`, opacity: 0 }], 260);
}
function rodar(el, de0, a) {
  if (quieto || !el || de0 === a) return;
  const t0 = performance.now();
  const paso = (t) => { if (!el.isConnected) return; const k = Math.min(1, Math.max(0, (t - t0) / 380)); el.textContent = plata(Math.round((de0 + (a - de0) * (1 - (1 - k) ** 3)) / 10) * 10); if (k < 1) requestAnimationFrame(paso); else el.textContent = plata(a); };
  paso(t0); requestAnimationFrame(paso);
}
/* Recorrido de la prenda, siempre por el medio: sube derecho achicándose, queda un instante arriba y cae en la bolsa. */
function vuelo(x, y, alto, k) {
  const CIMA = 0.46, N = 36, cuadros = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, s = Math.min(1, t / CIMA), c = Math.max(0, (t - CIMA) / (1 - CIMA)), m = 1 - (1 - s) ** 3;
    const py = t < CIMA ? alto * (1 - (1 - s) ** 2.4) : alto + (y - alto) * c ** 2.6;
    cuadros.push({ transform: `translate(${(x * m).toFixed(1)}px,${py.toFixed(1)}px) scale(${(1 + (k - 1) * m).toFixed(3)}) rotate(${(-5 * Math.sin(Math.PI * s)).toFixed(1)}deg)` });
  }
  return cuadros;
}
/* Nombre impreso en la bolsa: el tamaño depende de la palabra más larga, y entra en dos renglones. */
const SELLO = D ? (D.logo ? `${D.base}${D.logo}` : "") : "/demo-app/portadas/logo-lima.webp";
const ROTULO = `${SELLO ? `<img class="sello" src="${SELLO}" alt="">` : ""}<b style="font-size:${Math.min(D?.logo ? 1.5 : 2, 20 / Math.max(...TIENDA.split(" ").map((w) => w.length), TIENDA.length / 2)).toFixed(2)}rem">${TIENDA}</b>`;
/* Al agregar: la prenda sube y se achica, la bolsa aparece debajo, la prenda se guarda y la bolsa se va al menú.
   No recibe toques: se puede seguir usando la tienda mientras pasa. Las prendas van entre el fondo y la cara. */
function embolsar(fotos, texto) {
  if (quieto || !fotos.length) return recibir();
  $(".entrega")?.remove();
  const c = document.createElement("div"); c.className = "entrega"; c.setAttribute("aria-hidden", "true");
  c.innerHTML = `<i class="velo"></i><div class="bolsita"><i class="asa"></i><i class="atras"></i><div class="cara">${ROTULO}<span class="etiqueta"></span></div></div>`;
  $(".etiqueta", c).textContent = texto; document.body.append(c);
  const bolsa = $(".bolsita", c), r = bolsa.getBoundingClientRect(), cara = $(".cara", c).getBoundingClientRect(), caidas = fotos.length - 1;
  mover($(".velo", c), [{ opacity: 0 }, { opacity: 1 }], 200);
  // Suben las partes de la bolsa y no el conjunto: la prenda ya está adentro del mismo bloque y se tiene que ver desde el principio.
  [".asa", ".atras", ".cara"].forEach((x) => mover($(x, c), [{ transform: "translateY(120px)", opacity: 0 }, { opacity: 1, offset: 0.4 }, { transform: "none", opacity: 1 }], 340, { delay: 180, easing: CAE }));
  const llegan = fotos.map((img, i) => {
    const o = img.getBoundingClientRect(), v = img.cloneNode(), w = img.offsetWidth, h = img.offsetHeight, k = Math.min((cara.width * 0.72) / w, (cara.height * 0.92) / h);
    v.removeAttribute("id"); v.className = "ropa cayendo"; v.style.cssText = `width:${w}px;height:${h}px;left:${o.left + (o.width - w) / 2 - r.left}px;top:${o.top + (o.height - h) / 2 - r.top}px`;
    $(".atras", c).after(v);
    const x = cara.left + cara.width / 2 - o.left - o.width / 2, y = cara.top + cara.height / 2 - o.top - o.height / 2;
    // Es la misma prenda: mientras está en el aire no queda otra en la página, y vuelve cuando la bolsa se va.
    img.animate([{ opacity: 0 }, { opacity: 0, offset: 0.8 }, { opacity: 1 }], { duration: 1450 + caidas * 110 });
    const alto = 80 + (h * k) / 2 - o.top - o.height / 2; // punto más alto: justo debajo del encabezado
    return v.animate(vuelo(x, y, alto, k), { duration: 900, delay: i * 110, fill: "both" }).finished.then(() => {
      v.remove(); toque();
      return mover($(".cara", c), [{ transform: "none" }, { transform: "scale(1.05,.9)" }, { transform: i === caidas ? "scale(.98,1.04)" : "none" }, { transform: "none" }], i === caidas ? 260 : 110)?.finished;
    });
  });
  Promise.all(llegan).then(() => {
    const n = $('nav [data-ir="bolsa"] svg').getBoundingClientRect(), x = n.left + n.width / 2 - r.left - r.width / 2, y = n.top + n.height / 2 - r.top - r.height / 2;
    $(".velo", c).animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: "forwards" });
    return bolsa.animate([{ transform: "none", easing: "ease-out" }, { transform: `translate(${-x * 0.06}px,${-Math.sign(y) * 26}px) scale(1.04)`, offset: 0.3, easing: "cubic-bezier(.55,0,.8,.5)" }, { transform: `translate(${x}px,${y}px) scale(.09) rotate(10deg)` }], { duration: 460, fill: "forwards" }).finished;
  }).then(() => { if (c.isConnected) recibir(); c.remove(); }, () => c.remove());
}
/* La puerta se abre: su color crece hasta llenar la pantalla y detrás aparecen los productos. */
let abriendo = false;
function abrir(puerta, entrar) {
  if (quieto || !puerta) return entrar();
  if (abriendo) return; abriendo = true;
  const r = puerta.getBoundingClientRect(), t = document.createElement("div"), color = getComputedStyle(puerta).backgroundColor;
  t.className = "telon"; t.style.background = color; document.body.append(t);
  puerta.querySelectorAll(".ropa").forEach((o, i) => irse(copiaDe(o, "alto"), [{ transform: `rotate(${i ? -8 : 7}deg)`, opacity: 1 }, { transform: `translate(${i ? -60 : 40}px,${i ? -90 : 30}px) rotate(${i ? -22 : 16}deg) scale(1.9)`, opacity: 0 }], 430, { easing: "cubic-bezier(.4,0,.6,1)" }));
  t.animate([{ clipPath: `inset(${r.top}px ${innerWidth - r.right}px ${innerHeight - r.bottom}px ${r.left}px round 4px)` }, { clipPath: "inset(0px 0px 0px 0px round 0px)" }], { duration: 320, easing: "cubic-bezier(.77,0,.175,1)", fill: "forwards" }).finished.then(() => {
    abriendo = false;
    if (E.vista !== "inicio") return t.remove(); // tocó otra sección mientras se abría
    entrar();
    [...document.querySelectorAll(".grilla li")].slice(0, 6).forEach((l, i) => mover(l, [{ transform: `translateY(${90 + i * 14}px) rotate(${i % 2 ? 7 : -7}deg)`, opacity: 0 }, { transform: "none", opacity: 1 }], 560, { delay: [0, 45, 100, 135, 165, 185][i] }));
    t.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, easing: "ease-out", fill: "forwards" }).finished.then(() => t.remove());
  });
}
/* Las prendas acompañan apenas la inclinación del teléfono, o el mouse. */
if (!quieto) {
  let ix = 0, iy = 0, base = null, pide = 0;
  const poner = () => { pide = 0; const r = document.documentElement.style; r.setProperty("--ix", ix.toFixed(2)); r.setProperty("--iy", iy.toFixed(2)); };
  const cap = (v) => Math.max(-1, Math.min(1, v)), pedir = () => { if (!pide) pide = requestAnimationFrame(poner); };
  addEventListener("deviceorientation", (e) => { if (e.gamma === null) return; base ??= e.beta; base += (e.beta - base) * 0.02; ix = cap(e.gamma / 28); iy = cap((e.beta - base) / 22); pedir(); });
  if (matchMedia("(hover:hover) and (pointer:fine)").matches) addEventListener("pointermove", (e) => { ix = cap(e.clientX / innerWidth * 2 - 1); iy = cap(e.clientY / innerHeight * 2 - 1); pedir(); });
}

/* Vistas */
/* Puntaje de ejemplo: sale del producto, así cada uno muestra siempre el mismo. */
const puntaje = (id) => { const h = [...String(id)].reduce((s, c) => (s * 31 + c.charCodeAt(0)) % 9973, 7); return { n: [3.6, 4.1, 4.7, 3.9, 4.4, 5, 4.2, 4.8, 3.4, 4.5, 4, 4.6][h % 12], de: 6 + (h * 7) % 83 }; };
const estrellas = (id) => { const { n, de } = puntaje(id), t = n.toFixed(1).replace(".", ","); return `<span class="estrellas" style="--v:${n * 20}%" role="img" aria-label="Puntaje de ejemplo: ${t} de 5, ${de} opiniones">${t} (${de})</span>`; };
const baja = (p) => (p.antes ? `<span class="rebaja">−${Math.round((1 - p.precio / p.antes) * 100)}%</span>` : ""), conAntes = (p) => plata(p.precio) + (p.antes ? `<s>${plata(p.antes)}</s>` : "");
const prenda = (p) => {
  const n = quedan(p);
  return `<li><button type="button" class="prenda ${n > 0 ? "" : "sin"}" data-producto="${p.id}"><span class="marco">${foto(p, D ? 'loading="lazy"' : "")}${baja(p)}</span><b>${p.nombre}</b><span class="vale">${conAntes(p)}</span>${estrellas(p.id)}${notaStock(n) ? `<span class="no">${notaStock(n)}</span>` : ""}</button></li>`;
};
const generos = () => !SEPARA ? "" : `<div class="genero" role="group" aria-label="Para quién"><button type="button" data-genero="m" aria-pressed="${E.genero === "m"}">Mujer</button><button type="button" data-genero="h" aria-pressed="${E.genero === "h"}">Hombre</button></div>`;

const conProductos = () => Object.entries(ZONAS).filter(([z]) => PRODUCTOS.some((p) => p.zona === z && p.genero.includes(E.genero)));
/* Portada: una persona usando la ropa, la frase y las entradas más buscadas. */
const PORTADA = D ? { foto: D.base + D.portada, foco: D.foco, titulo: limpio(D.titulo), texto: limpio(D.texto) } : null; // Casa Lima usa look.js
/** Mujer y Hombre si la tienda vende para los dos; si no, los dos grupos con más productos. */
function entradas() {
  if (SEPARA) return [['data-entrar="m"', "Mujer"], ['data-entrar="h"', "Hombre"]];
  const cuantos = (z) => PRODUCTOS.filter((p) => p.zona === z).length, z = Object.keys(ZONAS).sort((a, b) => cuantos(b) - cuantos(a)).slice(0, 2);
  return z.length < 2 ? [['data-ir="tienda"', "Ver productos"]] : z.map((k) => [`data-entrar="${E.genero}" data-zona="${k}"`, { arriba: "Partes de arriba", abajo: "Partes de abajo", extra: "Accesorios", entera: D ? "Conjuntos" : "Vestidos" }[k] ?? ZONAS[k]]);
}
let estreno = true; // la animación de entrada se ve una sola vez
let desvestir = () => {};
// Casa Lima: las prendas que pasan por la portada (look.js).
const ESTRELLAS = D ? null : { m: ["vestido", "floreado", "short", "enterito"], h: ["campera", "denim", "linoblanca", "buzobordo"] };
// Cada prenda de la portada: color, lado, palabra, tamaño, lugar e inclinación.
const PLANAS = {
  vestido: { fondo: "#e4312b", claro: "#f8523d", oscuro: "#b0121f", tinta: "#fff", lado: "arriba", palabra: "jean", w: 100, x: 4, y: -3, r: -4 },
  floreado: { fondo: "#ff9fbd", claro: "#ffc3d5", oscuro: "#f2719c", tinta: "#8d1230", lado: "abajo", palabra: "flores", w: 112, x: 8, r: 5 },
  short: { fondo: "#ffc21f", claro: "#ffdc62", oscuro: "#f29d00", tinta: "#1d2f6f", lado: "arriba", palabra: "verano", w: 122, r: 7 },
  enterito: { fondo: "#f3e3c8", claro: "#fff8ea", oscuro: "#d9bd92", tinta: "#c6281f", lado: "abajo", palabra: "verde", w: 116, x: 2, y: -2, r: -6 },
  campera: { fondo: "#2447d8", claro: "#4b70f5", oscuro: "#122a9c", tinta: "#fff", lado: "arriba", palabra: "abrigo", w: 108, r: 4 },
  denim: { fondo: "#ffc21f", claro: "#ffdc62", oscuro: "#f29d00", tinta: "#1d2f6f", lado: "abajo", palabra: "jean", w: 124, r: -4 },
  buzobordo: { fondo: "#ffb3c7", claro: "#ffd0dc", oscuro: "#f58aa8", tinta: "#6d1029", lado: "abajo", palabra: "buzo", w: 104, r: -4 },
  linoblanca: { fondo: "#e4312b", claro: "#f8523d", oscuro: "#b0121f", tinta: "#fff", lado: "arriba", palabra: "lino", w: 100, y: 6, r: 4 },
};
// Foto, ancho, x, y, inclinación.
const TODO = { m: [["jeanclaro", 62, 14, 60, 10], ["camisa", 74, 78, -3, 9], ["pollera", 56, 86, 64, -10], ["cortarosa", 72, 22, -5, -12], ["vestido", 66, 54, 59, -5], ["cartera", 46, 92, 30, 8], ["topnegro", 50, 55, 8, 6]], h: [["jeanclaro", 62, 14, 60, 10], ["camisalino", 74, 78, -3, 9], ["botas", 52, 86, 70, -6], ["denim", 78, 22, -5, -8], ["campera", 68, 54, 59, 4], ["mochila", 46, 92, 28, 8], ["marino", 60, 54, 8, 5]] };
function lucir() {
  desvestir(); desvestir = () => {};
  const caja = $(".vestidor"); if (!caja) return;
  const precio = $(".precio-look"), suyas = PRODUCTOS.filter((p) => p.genero.includes(E.genero)).map((p) => p.id), estrellas = [...ESTRELLAS[E.genero].filter(hayProducto), ...suyas.filter((id) => !PLANAS[id])].slice(0, 4), faltan = ESTRELLAS[E.genero].filter((id) => !hayProducto(id)), hay = estrellas.filter((id) => Object.values(de(id).stock).some((n) => n > 0));
  // La etiqueta cuelga del ojal: al cambiar de prenda da un golpe corto y se acomoda.
  const colgar = (nombre, valor) => {
    precio.innerHTML = `<i class="hilo" aria-hidden="true"></i><span class="carton"><span>${nombre}</span><b>${valor}</b></span>`;
    if (!quieto) precio.animate([{ rotate: "-15deg" }, { rotate: "4deg", offset: 0.45 }, { rotate: "-5deg", offset: 0.75 }, { rotate: "-3deg" }], { duration: 760, easing: "ease-out" });
  };
  desvestir = colorPleno(caja, { prendas: hay.length ? hay : estrellas, ruta: (id, chica) => ruta(id, !chica), final: { fondo: "#651c30", claro: "#8c2c48", oscuro: "#3f0c1b", tinta: "#fff", palabra: "todo", ropa: TODO[E.genero].filter(([id]) => hayProducto(id)) }, plana: (id) => PLANAS[id] || { ...PLANAS[faltan[estrellas.filter((x) => !PLANAS[x]).indexOf(id) % faltan.length]], palabra: "hoy" }, quieto,
    alMostrar: (id) => { if (!id) { delete caja.dataset.producto; delete precio.dataset.producto; caja.dataset.ir = precio.dataset.ir = "tienda"; caja.setAttribute("aria-label", "Ver todas las prendas"); colgar("Toda la ropa", "Ver todo"); return; } delete caja.dataset.ir; delete precio.dataset.ir; const p = de(id); caja.dataset.producto = precio.dataset.producto = id; caja.setAttribute("aria-label", `Ver ${p.nombre}, ${plata(p.precio)}`); colgar(p.nombre, plata(p.precio)); }, });
}
function portada() {
  const nueva = estreno; estreno = false;
  if (!D) return `<section class="portada look"><button type="button" class="vestidor" aria-label="Ver la prenda"></button><h1>Estrená.</h1><button type="button" class="precio-look"></button><div class="lema"><div class="entradas">${entradas().map(([d, t]) => `<button type="button" class="boton claro" ${d}>${t}</button>`).join("")}</div></div></section>`;
  return `<section class="portada${nueva ? " estreno" : ""}">${PORTADA.video ? `<video src="${PORTADA.video}.mp4" poster="${PORTADA.video}.webp" muted loop playsinline preload="none" aria-hidden="true" tabindex="-1" style="object-position:${PORTADA.foco[0]}% ${PORTADA.foco[1]}%"></video><button type="button" class="pausa-video" aria-label="Pausar video"></button>` : `<img src="${PORTADA.foto}" alt="" style="object-position:${PORTADA.foco[0]}% ${PORTADA.foco[1]}%" fetchpriority="high">`}<div class="lema"><p class="nuevo">Lo nuevo de ${TIENDA}</p><h1>${PORTADA.titulo}</h1>${PORTADA.texto ? `<p>${PORTADA.texto}</p>` : ""}<div class="entradas">${entradas().map(([d, t]) => `<button type="button" class="boton claro" ${d}>${t}</button>`).join("")}</div></div></section>`;
}
/* Sobre la portada la barra va sin fondo y con letra clara. */
const barra = () => document.body.classList.toggle("en-portada", E.vista === "inicio" && scrollY < ($(".portada")?.offsetHeight ?? 0) - 110);
addEventListener("scroll", barra, { passive: true });
/* Los conjuntos se arman solos, uno atrás del otro, mientras la sección está en pantalla.
   Si una prenda se repite en el conjunto siguiente, se queda en su lugar. */
const PAUSA = '<svg viewBox="0 0 24 24"><path d="M9 6v12M15 6v12"/></svg>', SEGUIR = '<svg viewBox="0 0 24 24"><path d="M8 5l11 7-11 7z"/></svg>';
const ENTRA = { arriba: [-75, -10, -30], abajo: [-80, 9, 24], extra: [70, -14, 36], calzado: [75, 16, -40] };
let cortar = () => {};
/** Video de portada: arranca si el teléfono no pide ahorrar datos ni reducir movimiento, y frena cuando no se ve. */
let filmParado = navigator.connection?.saveData === true || matchMedia("(prefers-reduced-motion: reduce)").matches, filmMira = null;
function filmar() {
  filmMira?.disconnect();
  const video = $(".portada video"), b = $(".pausa-video"); if (!video) return;
  let visible = false;
  const ver = () => { if (visible && !filmParado) video.play().catch(() => {}); else video.pause(); b.innerHTML = filmParado ? SEGUIR : PAUSA; b.setAttribute("aria-label", filmParado ? "Reproducir video" : "Pausar video"); };
  video.muted = true; b.onclick = () => { filmParado = !filmParado; ver(); }; ver();
  filmMira = new IntersectionObserver(([e]) => { visible = e.isIntersecting; ver(); }, { threshold: 0.15 }); filmMira.observe(video);
}
function desfile() {
  cortar();
  const caja = $(".junta"), pausa = $(".pausa");
  if (!caja || quieto) return;
  const looks = CONJUNTOS[E.genero].filter((c, i, t) => t.findIndex((x) => x.join() === c.join()) === i), prendas = () => [...caja.querySelectorAll(".ropa:not(.sale)")];
  let n = 0, reloj, visible = false, parado = false, armado = false;
  looks.flat().forEach((id) => { new Image().src = ruta(id); });
  const lejos = (o) => { const [x, y, g] = ENTRA[o.dataset.p]; return `translate(${x}vw,${y}vh) rotate(${g}deg) scale(1.2)`; };
  const entrar = (l) => l.forEach((o, i) => { const g = ENTRA[o.dataset.p][2]; o.animate([{ transform: lejos(o), easing: "cubic-bezier(.2,.8,.3,1)" }, { transform: `rotate(${g * -0.08}deg) scale(1.03)`, offset: 0.78, easing: "ease-out" }, { transform: "none" }], { duration: 780, delay: i * 130, fill: "backwards" }); });
  const seguir = () => { clearTimeout(reloj); if (visible && !parado && looks.length > 1) reloj = setTimeout(cambiar, 2900); };
  function cambiar() {
    n = (n + 1) % looks.length; const ids = looks[n], nuevas = ids.filter((id) => !prendas().some((o) => o.dataset.i === id));
    prendas().filter((o) => !ids.includes(o.dataset.i)).forEach((o, i) => { o.classList.add("sale"); o.animate([{ transform: "none" }, { transform: lejos(o) }], { duration: 420, delay: i * 50, easing: "cubic-bezier(.6,0,.9,.4)", fill: "forwards" }).finished.then(() => o.remove(), () => o.remove()); });
    caja.insertAdjacentHTML("beforeend", nuevas.map((id) => foto(de(id), `data-p="${de(id).zona}" data-i="${id}"`)).join(""));
    const l = prendas().filter((o) => nuevas.includes(o.dataset.i)); l.forEach((o) => { o.style.visibility = "hidden"; });
    Promise.all(l.map((o) => o.decode().catch(() => {}))).then(() => setTimeout(() => { l.forEach((o) => { o.style.visibility = ""; }); entrar(l); }, 260));
    if (!E.puesto) E.n = CONJUNTOS[E.genero].indexOf(ids); // "Combinar prendas" abre el conjunto que se está viendo
    seguir();
  }
  prendas().forEach((o) => { o.style.visibility = "hidden"; });
  const ojo = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !armado) { armado = true; prendas().forEach((o) => { o.style.visibility = ""; }); entrar(prendas()); }
    seguir();
  }, { threshold: 0.45 });
  ojo.observe(caja); pausa.hidden = looks.length < 2;
  pausa.onclick = () => { parado = !parado; pausa.innerHTML = parado ? SEGUIR : PAUSA; pausa.setAttribute("aria-label", parado ? "Seguir" : "Pausar"); seguir(); };
  cortar = () => { clearTimeout(reloj); ojo.disconnect(); cortar = () => {}; };
}
/* Cierre para el dueño de la tienda que está mirando su demo. */
const quiero = () => `<a class="boton" href="https://wa.me/${D.wa}?text=${encodeURIComponent(`Hola, vi la demo de la tienda para ${D.nombre} y la quiero.`)}" target="_blank" rel="noopener">Quiero esta tienda</a>`;
const cierre = () => `<section class="cierre"><p>Demostración para ${TIENDA}</p><h2>Así se vería tu tienda.</h2><p>Los precios, las promos, los talles, el stock y las estrellas son de ejemplo. Probá comprar: no se cobra nada y tus datos no salen de este teléfono.</p><div class="pila">${quiero()}<a class="boton claro" href="${location.pathname.replace(/\/$/, "")}/panel">Ver el panel del negocio</a></div><p class="pie">Demostración de DeployUY</p></section>`;

const VISTAS = {
  inicio: () => `${portada()}<div class="ancho inicio">
    <section class="seccion"><h2>Destacados</h2><ul class="grilla">${(D ? PRODUCTOS.slice(0, 4) : [...new Set(["vestido", "linoblanca", "jeanancho", "jeanoscuro", ...PRODUCTOS.map((p) => p.id)])].filter(hayProducto).slice(0, 4).map(de)).map(prenda).join("")}</ul></section>
    ${COMBINA ? `<section class="arma"><div class="fijo"><h2>¿No sabés con qué combinarlo?</h2><div class="junta${DOS}" aria-hidden="true">${CONJUNTOS[E.genero][0].map((i) => foto(de(i), `data-p="${de(i).zona}" data-i="${i}"`)).join("")}</div><button type="button" class="pausa" aria-label="Pausar" hidden>${PAUSA}</button><p>Probá prendas juntas y llevate solo las que te gusten.</p><button type="button" class="boton" data-ir="conjunto">Combinar prendas</button></div></section>` : ""}${D ? cierre() : `<p class="pie">Tienda de demostración de DeployUY. Productos, precios y estrellas inventados.</p>`}</div>`,

  tienda: () => `<div class="ancho">${generos()}
    <div class="saltos" ${conProductos().length > 1 ? "" : "hidden"}>${conProductos().map(([z, t]) => `<button type="button" class="pastilla" data-salto="${z}">${t}</button>`).join("")}</div>
    ${conProductos().map(([z, t]) => `<section class="estante" id="z-${z}"><h2>${t}</h2><ul class="grilla">${PRODUCTOS.filter((p) => p.zona === z && p.genero.includes(E.genero)).sort((a, b) => (quedan(b) > 0) - (quedan(a) > 0)).map(prenda).join("")}</ul></section>`).join("")}</div>`,

  producto: () => {
    const p = de(E.id), t = talleDe(p), n = quedan(p);
    const grupo = p.grupo, junta = COMBINA && COMBO.includes(p.zona);
    const g = p.genero.includes(E.genero) ? E.genero : p.genero[0];
    const con = !junta ? PRODUCTOS.filter((x) => x.id !== p.id && x.genero.includes(g)).slice(0, 3) : (CONJUNTOS[g].find((c) => c.includes(p.id)) || CONJUNTOS[g][0]).map(de).filter((x) => x.zona !== p.zona);
    return `<div class="ancho"><div class="ficha"><button type="button" class="foto" data-zoom aria-label="Ampliar la foto" aria-pressed="false">${foto(p, 'id="grande"')}</button><div><h1>${p.nombre}</h1><p class="precio">${conAntes(p)}${baja(p)}</p>${estrellas(p.id)}<p class="nota">${p.ejemplo ? (p.antes ? "Precio, promo y puntaje" : "Precio y puntaje") : p.antes ? "Promo y puntaje" : "Puntaje"} de ejemplo</p>
      ${!grupo ? "" : `<div class="opciones" style="margin-top:1rem" role="group" aria-label="Talle">${Object.keys(p.stock).map((x) => `<button type="button" data-talle="${x}" data-de="${grupo}" aria-pressed="${x === t}" ${p.stock[x] ? "" : "disabled"}>${x}</button>`).join("")}</div>`}
      <p class="nota">${n > 0 ? notaStock(n) : p.stock[t] === undefined ? "Elegí un talle" : "No queda más en este talle"}</p>
      <div class="pila"><button type="button" class="boton" data-sumar="${p.id}" ${n > 0 ? "" : "disabled"}>Agregar a la bolsa</button>${junta ? `<button type="button" class="boton claro" data-probar="${p.id}">Ver con qué combina</button>` : ""}</div></div></div>
      <section class="seccion" ${con.length ? "" : "hidden"}><h2>${junta ? "Queda bien con" : "También te puede gustar"}</h2><div>${con.map((x) => `<div class="junto"><button type="button" class="mini" data-producto="${x.id}" aria-label="Ver ${x.nombre}">${foto(x)}</button><button type="button" class="dato" data-producto="${x.id}"><b>${x.nombre}</b>${plata(x.precio)}</button><button type="button" class="pastilla" data-sumar="${x.id}" ${quedan(x) > 0 ? "" : "disabled"} aria-label="Agregar ${x.nombre}">${quedan(x) > 0 ? "Agregar" : "Sin talle"}</button></div>`).join("")}</div></section></div>`;
  },

  conjunto: () => {
    if (!E.puesto) armar(CONJUNTOS[E.genero][E.n]);
    return `<div class="combinar"><div class="cabeza">${generos()}<button type="button" class="pastilla" data-otro>Otra idea</button></div><div class="mesa${DOS}"></div><div class="panel"></div></div>`;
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
    return `<div class="ancho bolsa"><div class="paquete" aria-hidden="true"><i class="fondo"></i>${p.items.slice(0, 4).map((x, i) => `<img class="ropa" src="${ruta(x.id)}" alt="" style="--i:${i};--g:${[-10, 9, -3, 14][i]}deg;--x:${[-20, 21, 2, -14][i]}%">`).join("")}<div class="frente" style="--n:${Math.min(4, p.items.length)}">${ROTULO}</div></div>
      <h1>¡Pedido listo!</h1><p>Es una demostración: no se cobró nada.</p>
      <section class="recibo" style="--n:${Math.min(4, p.items.length)}"><h2>Así le llega a la tienda</h2>${p.items.map((x) => `<p><span>${x.cant > 1 ? `${x.cant} × ` : ""}${de(x.id).nombre}${x.talle === "Único" ? "" : `, talle ${x.talle}`}</span><span>${plata(de(x.id).precio * x.cant)}</span></p>`).join("")}<p><span>Entrega</span><span>${p.entrega === "casa" ? "A domicilio" : "En agencia"}</span></p><p class="fin"><span>Total</span><span>${plata(p.total)}</span></p></section>
      ${D ? `<div class="pila">${quiero()}<button type="button" class="boton claro" data-ir="inicio">Volver a la tienda</button></div>` : `<button type="button" class="boton" data-ir="inicio">Volver a la tienda</button>`}</div>`;
  },
};

/* Combinar */
function armar(ids, fija) {
  E.puesto = {};
  for (const z of COMBO) {
    const o = opciones(z), id = ids.find((i) => de(i).zona === z);
    E.puesto[z] = (o.find((p) => p.id === id) || o[0])?.id || null;
  }
  if (fija) { E.puesto[fija.zona] = fija.id; E.activa = fija.zona; }
}
const puestas = () => Object.values(E.puesto).filter(Boolean).map(de).filter((p) => quedan(p) > 0);

function pintarMesa() {
  const mesa = $(".mesa"); if (!mesa) return;
  mesa.innerHTML = COMBO.map((z) => {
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
  const suma = lista.reduce((s, x) => s + x.precio, 0), antes = Number($(".total")?.dataset.v ?? suma);
  $(".panel").innerHTML = `${p ? `<div class="elegida">${varias ? `<button type="button" class="flecha" data-pasar="-1" aria-label="Anterior">${flecha}</button>` : ""}<p><b>${p.nombre}</b>${notaStock(quedan(p)) ? `<small>${quedan(p) > 0 ? "Queda 1" : "Ya está en tu bolsa"}</small>` : ""}</p>${varias ? `<button type="button" class="flecha der" data-pasar="1" aria-label="Siguiente">${flecha}</button>` : ""}</div>
    <div class="acciones"><button type="button" class="enlace" data-sacar>No la quiero</button><button type="button" class="enlace" data-producto="${p.id}">Ver detalle</button><button type="button" class="enlace" data-mandar>Mandar</button></div>` : `<p style="text-align:center;padding:.6rem 0 1rem">Tocá una prenda para cambiarla.</p>`}
    <div class="total" data-v="${suma}"><strong>${plata(suma)}</strong><button type="button" class="boton" data-llevar ${lista.length ? "" : "disabled"}>${lista.length === 1 ? "Agregar esta prenda" : lista.length ? `Agregar las ${lista.length}` : "Elegí una prenda"}</button></div>`;
  rodar($(".total strong"), antes, suma);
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
  const ids = Object.values(E.puesto).filter(Boolean), url = `${location.origin}/demo/${SLUG}?g=${E.genero}&c=${ids.join(".")}`, text = "¿Qué te parece este conjunto?";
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
/* La bolsa del menú salta cuando la prenda llega. */
function recibir() {
  mover($('nav [data-ir="bolsa"] svg'), [{ transform: "none" }, { transform: "translateY(3px) scale(1.25,.8)" }, { transform: "translateY(-7px) scale(.92,1.12)" }, { transform: "none" }], 380);
  mover($("#cuenta"), [{ transform: "scale(.4)" }, { transform: "scale(1.35)" }, { transform: "none" }], 320); toque();
}
function meter(p) {
  const talle = talleDe(p); if (quedan(p) <= 0) return false;
  const ya = E.bolsa.find((x) => x.id === p.id && x.talle === talle);
  if (ya) ya.cant++; else E.bolsa.push({ id: p.id, talle, cant: 1 });
  guardar(); contar();
  return true;
}

/* El pedido entra al panel de ejemplo y sale del stock, igual que en la tienda real. */
function anotar(pedido) {
  const lista = leerDemo("pedidos", []), cambios = leerDemo("cambios", {});
  lista.unshift({ n: 1003 + lista.length, cuando: Date.now(), entrega: pedido.entrega === "agencia" ? "Envío a una agencia" : "Envío a domicilio", pago: "Mercado Pago", total: pedido.total, lineas: pedido.items.map((x) => ({ nombre: de(x.id).nombre, talle: x.talle === "Único" ? "" : x.talle, cant: x.cant })) });
  for (const x of pedido.items) {
    const p = de(x.id);
    p.stock[x.talle] = Math.max(0, p.stock[x.talle] - x.cant);
    cambios[x.id] = x.talle === "Único" ? { ...cambios[x.id], stock: p.stock[x.talle] } : { ...cambios[x.id], porTalle: { ...p.stock } };
  }
  try { localStorage.setItem(`demo-${SLUG}-pedidos`, JSON.stringify(lista.slice(0, 20))); localStorage.setItem(`demo-${SLUG}-cambios`, JSON.stringify(cambios)); } catch { /* sin memoria */ }
}

/* Navegación: el botón Atrás del teléfono vuelve a la pantalla anterior */
let profundidad = 0;
function pintar(arriba = true) {
  $("#vista").innerHTML = VISTAS[E.vista]();
  if (E.vista !== "conjunto") tenir(E.vista === "producto" ? E.id : "");
  if (E.vista === "inicio") desfile(); else cortar();
  filmar(); lucir();
  if (E.vista === "conjunto") { pintarMesa(); pista(); }
  if (E.vista === "producto") { const id = E.id, g = new Image(); g.src = ruta(id, true); g.decode().then(() => { if (E.id === id && $("#grande")) $("#grande").src = g.src; }, () => {}); }
  $("#talle-actual").textContent = GRUPOS.length > 2 ? "Talles" : `Talle ${GRUPOS.map((g) => E[g]).join(" · ")}`;
  $("[data-atras]").hidden = !["producto", "pago"].includes(E.vista);
  document.querySelectorAll("nav button").forEach((b) => (b.dataset.ir === E.vista || (E.vista === "producto" && b.dataset.ir === "tienda") || (["pago", "listo"].includes(E.vista) && b.dataset.ir === "bolsa") ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current")));
  contar();
  if (arriba) scrollTo({ top: 0, behavior: "instant" });
  barra();
}
/* Cambia la vista llevando la prenda de un lugar al otro. */
function conPrenda(cambiar, destino) {
  const t = document.startViewTransition(() => { document.querySelectorAll(".ropa").forEach((g) => { g.style.viewTransitionName = ""; }); cambiar(); const g = destino(); if (g) g.style.viewTransitionName = "prenda"; });
  t.ready.catch(() => {}); // si gira el teléfono en el medio, cambia sin animación
  t.finished.finally(() => document.querySelectorAll(".ropa").forEach((g) => { g.style.viewTransitionName = ""; }));
}
const ORDEN = ["inicio", "tienda", "producto", "conjunto", "bolsa", "pago", "listo"];
function ir(vista, id = null, origen, desliza = true) {
  if (vista === E.vista && id === E.id) return scrollTo({ top: 0, behavior: quieto ? "auto" : "smooth" });
  if (vista === "conjunto" && E.puesto && !Object.values(E.puesto).some(Boolean)) E.puesto = null;
  try { history.replaceState({ ...history.state, y: scrollY }, ""); history.pushState({ vista, id }, ""); profundidad++; } catch { /* visor sin historial */ }
  $("#aviso").classList.remove("si");
  const cambiar = () => { E.vista = vista; E.id = id; pintar(); };
  if (origen && document.startViewTransition && !quieto) {
    origen.style.viewTransitionName = "prenda";
    conPrenda(cambiar, () => $("#grande") || $(`.hueco[data-s=${E.activa}] .ropa`));
  } else {
    const lado = Math.sign(ORDEN.indexOf(vista) - ORDEN.indexOf(E.vista));
    cambiar();
    if (vista === "conjunto") apoyar();
    else if (desliza && vista !== "listo") mover($("#vista > *"), [{ transform: `translateX(${lado * 44}px)`, opacity: 0 }, { transform: "none", opacity: 1 }], 260);
    mover($("nav [aria-current] svg"), [{ transform: "none" }, { transform: "translateY(-5px)" }, { transform: "none" }], 280);
  }
  $("#vista").focus({ preventScroll: true });
}
addEventListener("popstate", (e) => {
  profundidad = Math.max(0, profundidad - 1);
  const antes = E.vista === "producto" && E.id, volver = () => { E.vista = e.state?.vista || "inicio"; E.id = e.state?.id || null; pintar(false); scrollTo({ top: e.state?.y || 0, behavior: "instant" }); };
  if (!antes || !document.startViewTransition || quieto) return volver();
  $("#grande").style.viewTransitionName = "prenda";
  conPrenda(volver, () => $(`.prenda[data-producto="${antes}"] .ropa`));
});
// Link compartido: abre el conjunto que armó la otra persona.
const pedido = new URLSearchParams(location.search), ids = (pedido.get("c") || "").split(".").filter(de);
if (ids.length) {
  vestirDe(pedido.get("g") === "h" ? "h" : "m"); E.puesto = {};
  for (const z of COMBO) E.puesto[z] = ids.find((i) => de(i).zona === z && de(i).genero.includes(E.genero)) || null;
  if (Object.values(E.puesto).some(Boolean)) { E.vista = "conjunto"; E.activa = COMBO.find((k) => E.puesto[k]); } else E.puesto = null;
}
try { history.replaceState({ vista: E.vista, id: null }, ""); } catch { /* visor sin historial */ }

function pintarTalles() {
  document.querySelectorAll("#talles .opciones").forEach((o) => { const g = o.dataset.grupo; o.closest("fieldset").hidden = !tallesDe(g).length; o.innerHTML = tallesDe(g).map((t) => `<button type="button" data-talle="${t}" data-de="${g}" aria-pressed="${E[g] === t}">${t}</button>`).join(""); });
}

document.addEventListener("click", (e) => {
  const b = e.target.closest("button"); if (!b) return;
  const d = b.dataset;
  if (d.ir) ir(d.ir);
  else if ("atras" in d) { if (profundidad) history.back(); else ir("tienda"); }
  else if (d.entrar) abrir(b, () => { vestirDe(d.entrar); E.puesto = null; E.n = 0; guardar(); ir("tienda", null, null, false); if (d.zona) $(`#z-${d.zona}`)?.scrollIntoView({ behavior: "instant" }); });
  else if (d.genero) { const cambia = d.genero !== E.genero, lado = d.genero === "h" ? 1 : -1; vestirDe(d.genero); E.puesto = null; E.n = 0; E.activa = COMBO[0]; guardar(); pintar(E.vista === "tienda"); $(`[data-genero=${d.genero}]`).focus({ preventScroll: true }); if (cambia) { mover($(".genero"), [{ "--tab": lado > 0 ? "0%" : "100%" }, { "--tab": lado > 0 ? "100%" : "0%" }], 280); if (E.vista === "conjunto") apoyar(); else document.querySelectorAll(".estante").forEach((x) => mover(x, [{ transform: `translateX(${lado * 70}px)`, opacity: 0 }, { transform: "none", opacity: 1 }], 340)); } }
  else if (d.salto) $(`#z-${d.salto}`).scrollIntoView({ behavior: quieto ? "auto" : "smooth" });
  else if (d.producto) ir("producto", d.producto, $("img", b.closest(".junto") || b));
  else if (d.sumar) { const p = de(d.sumar), y = scrollY; if (meter(p)) { avisar(`${p.nombre} en tu bolsa`, true); pintar(false); scrollTo({ top: y, behavior: "instant" }); const bb = $(`[data-sumar="${p.id}"]`); if (!bb.disabled) bb.focus({ preventScroll: true }); embolsar([bb.closest(".junto") ? $("img", bb.closest(".junto")) : $("#grande")], p.nombre); } }
  else if (d.probar) { const p = de(d.probar); if (!p.genero.includes(E.genero)) vestirDe(p.genero[0]); armar(CONJUNTOS[E.genero].find((c) => c.includes(p.id)) || CONJUNTOS[E.genero][0], p); ir("conjunto", null, $("#grande")); }
  else if ("otro" in d) { if (!quieto) COMBO.forEach(despejar); toque(); E.n = (E.n + 1) % CONJUNTOS[E.genero].length; armar(CONJUNTOS[E.genero][E.n]); pintarMesa(); apoyar(); }
  else if (d.activar) { E.activa = d.activar; pintarPanel(); }
  else if (d.pasar) { const s = d.pasar; pasar(E.activa, Number(s)); $(`[data-pasar="${s}"]`)?.focus({ preventScroll: true }); }
  else if ("sacar" in d) { despejar(E.activa); E.puesto[E.activa] = null; E.activa = COMBO.find((z) => E.puesto[z]) || E.activa; pintarMesa(); }
  else if (d.poner) { E.puesto[d.poner] = opciones(d.poner)[0]?.id || null; if (!E.puesto[d.poner]) return avisar("No hay en tu talle"); E.activa = d.poner; pintarMesa(); apoyar([d.poner]); }
  else if ("llevar" in d) { const l = puestas(); l.forEach((p) => meter(p)); avisar(l.length === 1 ? `${l[0].nombre} en tu bolsa` : `${l.length} prendas en tu bolsa`, true); pintarMesa(); embolsar(l.map((p) => $(`.hueco[data-s=${p.zona}] .ropa`)), l.length === 1 ? l[0].nombre : `${l.length} prendas`); }
  else if (d.quitar) {
    const antes = total(), fila = b.closest(".junto"), alto = fila.offsetHeight, i = Number(d.quitar);
    if (!quieto) irse(copiaDe($("img", fila)), [{ transform: "none", opacity: 1 }, { transform: "translate(-120px,30px) rotate(-26deg)", opacity: 0 }], 280);
    E.bolsa.splice(i, 1); guardar(); pintar(false); rodar($(".suma strong"), antes, total());
    [...document.querySelectorAll(".junto, .suma")].slice(i).forEach((x) => mover(x, [{ transform: `translateY(${alto}px)` }, { transform: "none" }], 300));
  }
  else if (d.entrega) { E.entrega = d.entrega; pintar(false); $(`[data-entrega=${d.entrega}]`).focus({ preventScroll: true }); }
  else if ("pagar" in d) { E.pedido = { items: E.bolsa, entrega: E.entrega, total: total() }; anotar(E.pedido); E.bolsa = []; guardar(); toque(); ir("listo"); }
  else if ("mandar" in d) mandar();
  else if ("zoom" in d) { if (b.dataset.movio) b.dataset.movio = ""; else ampliar(b, e); }
  else if ("talles" in d) { pintarTalles(); $("#talles").showModal(); }
  else if ("cerrar" in d) $("#talles").close();
  else if (d.talle) {
    const y = scrollY; toque(); E[d.de] = d.talle; guardar();
    if (E.puesto) { const antes = E.puesto; for (const z in antes) if (antes[z] && !opciones(z).some((p) => p.id === antes[z])) antes[z] = opciones(z)[0]?.id || null; }
    const g = $("#grande"), era = g ? TALLES[d.de].findIndex((t) => t === b.closest(".opciones").querySelector("[aria-pressed=true]")?.dataset.talle) : 0;
    pintarTalles(); pintar(false); scrollTo({ top: y, behavior: "instant" });
    if (g && $("#grande")) { const va = TALLES[d.de].indexOf(d.talle), k = 1 + (era - va) * 0.05; mover($("#grande"), [{ transform: `scale(${k})` }, { transform: `scale(${1 + (va - era) * 0.018})`, offset: 0.55 }, { transform: "none" }], 460); }
    $(`${$("#talles").open ? "#talles" : "#vista"} [data-talle="${d.talle}"]`)?.focus({ preventScroll: true });
  }
});
$("#talles").addEventListener("click", (e) => { if (e.target === e.currentTarget) e.currentTarget.close(); });
$('nav [data-ir="conjunto"]').hidden = !COMBINA;
$(".barra [data-talles]").hidden = !GRUPOS.length;
if (TIENDA.length > 13) $(".marca").classList.add("larga");
pintar();
if (D) {
  // Cuenta la visita a los 3 segundos, con el modelo del dispositivo. Los links abiertos desde el panel propio llevan #yo y no suman como apertura.
  const leer = (a, k) => { try { return a.getItem(k); } catch { return null; } }, poner = (a, k) => { try { a.setItem(k, "1"); } catch { /* sin memoria */ } };
  if (location.hash === "#yo") { poner(localStorage, `yo-${SLUG}`); poner(localStorage, "demo-yo"); history.replaceState(history.state, "", location.pathname); }
  if (!leer(sessionStorage, `v-${SLUG}`)) setTimeout(() => { if (document.visibilityState !== "visible") return; poner(sessionStorage, `v-${SLUG}`); navigator.sendBeacon(`${document.body.dataset.origen}/v/${SLUG}${leer(localStorage, "demo-yo") || leer(localStorage, `yo-${SLUG}`) ? "?yo" : ""}`); }, 3000);
}
