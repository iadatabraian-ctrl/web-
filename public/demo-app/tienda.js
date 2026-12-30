/* Tienda de demostración. Carrito, pedidos y cambios viven en localStorage: nada de lo que se escribe sale del teléfono. */
const D = JSON.parse(document.getElementById("datos").textContent);
const $ = (s, r = document) => r.querySelector(s);
const leer = (k, v) => { try { return JSON.parse(localStorage.getItem(`demo-${D.slug}-${k}`)) ?? v; } catch { return v; } };
const guardar = (k, v) => { try { localStorage.setItem(`demo-${D.slug}-${k}`, JSON.stringify(v)); } catch { /* modo privado: sigue sin guardar */ } };
const pesos = (n) => "$\u00a0" + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
/** Precio con el signo más chico, para que se lea primero el número. */
const cifra = (n) => [el("small", { textContent: "$" }), pesos(n).slice(1)];
/** Precio y, si está en promo, el de antes tachado. */
const conAntes = (p) => [...cifra(p.precio), ...(p.antes ? [el("s", { textContent: pesos(p.antes) })] : [])];
const baja = (p) => `−${Math.round((1 - p.precio / p.antes) * 100)}%`;
const el = (t, p = {}, ...h) => { const e = Object.assign(document.createElement(t), p); e.append(...h.filter((x) => x != null)); return e; };

// Precio y stock pueden venir cambiados desde el panel de ejemplo.
let cambios = leer("cambios", {});
const producto = (id) => {
  const p = D.productos.find((x) => x.id === id);
  if (!p) return;
  const c = { stock: 5, ...cambios[id] }, porTalle = Object.fromEntries(p.talles.map((t) => [t, c.porTalle?.[t] ?? 5]));
  const precio = c.precio ?? p.precio;
  return { ...p, ...c, antes: p.antes > precio ? p.antes : 0, porTalle, stock: p.talles.length ? Object.values(porTalle).reduce((s, n) => s + n, 0) : c.stock };
};
/** Cuántas unidades quedan de ese talle (o del producto, si no lleva talles). */
const quedan = (p, talle) => (p.talles.length ? p.porTalle[talle] ?? 0 : p.stock);
const enLinea = (id, talle) => carrito.find((l) => l.id === id && l.talle === talle)?.cant ?? 0;
function pintarPrecios() { document.querySelectorAll("[data-precio]").forEach((n) => { const p = producto(n.dataset.precio); n.replaceChildren(...conAntes(p), ...(p.stock > 0 ? [] : [el("em", { textContent: "Agotado" })])); });
  document.querySelectorAll("[data-rebaja]").forEach((n) => { const p = producto(n.dataset.rebaja); n.hidden = !p.antes; if (p.antes) n.textContent = baja(p); }); }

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
    const b = el("button", { type: "button" }, el("span", { className: p.sinFondo ? "marco suelto" : "marco" }, el("img", { src: D.base + p.foto, alt: "" })), el("span", { className: "nombre", textContent: p.nombre }), el("span", { className: "precio" }, ...conAntes(producto(p.id))));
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
zoom.addEventListener("touchend", (e) => { if (!toque) return; const f = e.changedTouches[0], dx = f.clientX - toque.clientX; if (Math.abs(dx) > 50 && Math.abs(dx) > 2 * Math.abs(f.clientY - toque.clientY)) { e.preventDefault(); const n = dx < 0 ? 1 : -1; if (fotosDe(actual)[vista + n]) verFoto(vista + n); else pasar(n); } });
let actual, vista = 0;
const fotosDe = (p) => [p.foto, ...(p.mas ?? [])];
/** Otra foto del mismo producto. La principal puede no tener fondo; las demás siempre van enteras. */
function verFoto(i) {
  vista = i; acercar(false);
  $("#p-foto").src = D.base + fotosDe(actual)[i];
  $(".p-foto").classList.toggle("suelto", !i && !!actual.sinFondo);
  document.querySelectorAll(".p-fotos button").forEach((b, j) => b.setAttribute("aria-pressed", String(i === j)));
}
function verProducto(id) {
  actual = producto(id);
  $(".p-fotos")?.remove(); $("#p-foto").alt = actual.nombre;
  if (actual.mas?.length) $(".p-foto").append(el("div", { className: "p-fotos" }, ...fotosDe(actual).map((f, i) => el("button", { type: "button", ariaLabel: `Foto ${i + 1}`, onclick: () => verFoto(i) }, el("img", { src: D.base + f, alt: "" })))));
  verFoto(0);
  $("#p-lugar").textContent = `${D.productos.findIndex((p) => p.id === id) + 1} de ${D.productos.length}`;
  $("#p-otros").replaceChildren(...otros([id], 3));
  $("#p-nombre").textContent = actual.nombre; $("#p-precio").replaceChildren(...conAntes(actual), ...(actual.antes ? [el("span", { className: "rebaja", textContent: baja(actual) })] : [])); { const e = document.querySelector(`.grilla [data-ver="${actual.id}"] .estrellas`), p = $("#p-estrellas"); p.style.setProperty("--v", e?.style.getPropertyValue("--v") || "100%"); p.textContent = e?.textContent ?? ""; } $("#p-ejemplo").textContent = `${[actual.ejemplo && "precio", actual.antes && "promo"].filter(Boolean).map((x) => `${x}, `).join("").replace(/, $/, " y ")}puntaje de ejemplo`.replace(/^./, (x) => x.toUpperCase()); $("#p-error").textContent = "";
  $("#p-talles").hidden = !actual.talles.length;
  $("#p-talles .talles").replaceChildren(...actual.talles.map((x) => el("label", {}, el("input", { type: "radio", name: "talle", value: x, disabled: !quedan(actual, x) }), el("span", { textContent: x }))));
  const hay = actual.stock > 0;
  $("#p-stock").textContent = hay ? "Stock de ejemplo" : "Sin stock";
  $("#p-agregar").disabled = !hay; $("#p-agregar").textContent = hay ? `Agregar · ${pesos(actual.precio)}` : "Agotado";
  if (!$("#producto").open) $("#producto").showModal();
  $("#producto").scrollTop = 0; $(".p-rollo").scrollTop = 0; $(".p-datos").scrollTop = 0;
}
$("#p-agregar").addEventListener("click", () => {
  const talle = $("#p-talles input:checked")?.value ?? "";
  if (actual.talles.length && !talle) { $("#p-error").textContent = "Elegí un talle."; return; }
  if (enLinea(actual.id, talle) >= quedan(actual, talle)) { $("#p-error").textContent = talle ? "No hay más stock de ese talle." : "No hay más stock de este producto."; return; }
  const l = carrito.find((x) => x.id === actual.id && x.talle === talle);
  if (l) l.cant++; else carrito.push({ id: actual.id, talle, cant: 1 });
  if (!BOLSA.includes(D.slug)) { contar(); $("#producto").close(); verCarrito(); return; }
  embolsar($("#p-foto"), talle ? `Talle ${talle} · ${pesos(actual.precio)}` : pesos(actual.precio));
});

/* Bolsa de las tiendas de ejemplo, igual que en Casa Lima: la foto sube, cae en la bolsa y la bolsa va al carrito. */
const BOLSA = ["casa-anden", "casa-nacar", "casa-ruta"];
const vuelo = (x, y, alto, k) => Array.from({ length: 37 }, (_, i) => {
  const CIMA = 0.46, t = i / 36, s = Math.min(1, t / CIMA), c = Math.max(0, (t - CIMA) / (1 - CIMA)), m = 1 - (1 - s) ** 3;
  const py = t < CIMA ? alto * (1 - (1 - s) ** 2.4) : alto + (y - alto) * c ** 2.6;
  return { transform: `translate(${(x * m).toFixed(1)}px,${py.toFixed(1)}px) scale(${(1 + (k - 1) * m).toFixed(3)}) rotate(${(-5 * Math.sin(Math.PI * s)).toFixed(1)}deg)` };
});
const icono = () => [...document.querySelectorAll('[data-abrir="carrito"]')].find((b) => b.getClientRects().length);
function embolsar(img, texto) {
  const sin = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const o = img.getBoundingClientRect(), foto = img.cloneNode(), w = img.offsetWidth, h = img.offsetHeight;
  $("#producto").close();
  const recibir = () => {
    contar();
    if (!sin) icono()?.animate([{ transform: "none" }, { transform: "scale(1.25)" }, { transform: "none" }], { duration: 320, easing: "ease-out" });
    avisar("Agregado al carrito");
  };
  if (sin || !w || !h) return recibir();
  guardar("carrito", carrito);
  $(".entrega")?.remove();
  const c = el("div", { className: "entrega", ariaHidden: "true" }), logo = $(".marca img.logo");
  c.innerHTML = '<i class="velo"></i><div class="bolsita"><i class="asa"></i><i class="atras"></i><div class="cara"><b></b><span class="etiqueta"></span></div></div>';
  if (logo) $(".cara", c).prepend(el("img", { className: "sello", src: logo.src, alt: "" }));
  $("b", c).textContent = D.nombre; $(".etiqueta", c).textContent = texto; document.body.append(c);
  const bolsa = $(".bolsita", c), r = bolsa.getBoundingClientRect(), cara = $(".cara", c).getBoundingClientRect();
  const sube = { duration: 340, delay: 180, easing: "cubic-bezier(.3,1.35,.5,1)", fill: "backwards" };
  $(".velo", c).animate([{ opacity: 0 }, { opacity: 1 }], 200);
  [".asa", ".atras", ".cara"].forEach((x) => $(x, c).animate([{ transform: "translateY(120px)", opacity: 0 }, { opacity: 1, offset: 0.4 }, { transform: "none", opacity: 1 }], sube));
  const k = Math.min((cara.width * 0.72) / w, (cara.height * 0.92) / h);
  foto.removeAttribute("id"); foto.alt = ""; foto.className = "cayendo";
  foto.style.cssText = `width:${w}px;height:${h}px;left:${o.left + (o.width - w) / 2 - r.left}px;top:${o.top + (o.height - h) / 2 - r.top}px`;
  $(".atras", c).after(foto);
  const x = cara.left + cara.width / 2 - o.left - o.width / 2, y = cara.top + cara.height / 2 - o.top - o.height / 2;
  const alto = 80 + (h * k) / 2 - o.top - o.height / 2; // punto más alto: justo debajo del encabezado
  foto.animate(vuelo(x, y, alto, k), { duration: 900, fill: "both" }).finished.then(() => {
    foto.remove();
    return $(".cara", c).animate([{ transform: "none" }, { transform: "scale(1.05,.9)" }, { transform: "scale(.98,1.04)" }, { transform: "none" }], 260).finished;
  }).then(() => {
    const n = icono()?.getBoundingClientRect(); if (!n) return;
    const dx = n.left + n.width / 2 - r.left - r.width / 2, dy = n.top + n.height / 2 - r.top - r.height / 2;
    $(".velo", c).animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: "forwards" });
    return bolsa.animate([{ transform: "none", easing: "ease-out" }, { transform: `translate(${-dx * 0.06}px,${-Math.sign(dy) * 26}px) scale(1.04)`, offset: 0.3, easing: "cubic-bezier(.55,0,.8,.5)" }, { transform: `translate(${dx}px,${dy}px) scale(.09) rotate(10deg)` }], { duration: 460, fill: "forwards" }).finished;
  }).then(() => { if (c.isConnected) recibir(); c.remove(); }, () => c.remove());
}

// Carrito
const cuerpo = $("#c-cuerpo");
const titulo = (x) => el("h2", { id: "c-titulo", textContent: x });
const boton = (x, f, clase = "boton lleno") => { const b = el("button", { type: "button", className: clase, textContent: x }); b.addEventListener("click", f); return b; };
function verCarrito() { pintarCarrito(); if (!$("#carrito").open) $("#carrito").showModal(); }
function pintarCarrito() {
  if (!carrito.length) return cuerpo.replaceChildren(titulo("Tu carrito"), el("p", { textContent: "Todavía no elegiste nada." }), boton("Ver la colección", () => { $("#carrito").close(); $("#coleccion").scrollIntoView(); }));
  cuerpo.replaceChildren(titulo("Tu carrito"), el("div", {}, ...carrito.map((l) => {
    const p = producto(l.id);
    const mover = (n) => { if (n > 0 && l.cant >= quedan(p, l.talle)) return avisar("No hay más stock"); l.cant += n; if (l.cant < 1) carrito = carrito.filter((x) => x !== l); contar(); pintarCarrito(); };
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
      // Lo vendido sale del stock, como en la tienda real.
      cambios = leer("cambios", {});
      for (const l of carrito) {
        const p = producto(l.id), c = { ...cambios[l.id] };
        if (p.talles.length) c.porTalle = { ...p.porTalle, [l.talle]: Math.max(0, quedan(p, l.talle) - l.cant) };
        else c.stock = Math.max(0, p.stock - l.cant);
        cambios[l.id] = c;
      }
      guardar("cambios", cambios); pintarPrecios();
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
  const v = e.target.closest("[data-ver]"); if (v) return abrirDesde(v);
  if (e.target.closest("[data-abrir]")) return verCarrito();
  if (e.target.closest("[data-cerrar]")) return e.target.closest("dialog").close();
  if (e.target.tagName === "DIALOG") { const r = e.target.getBoundingClientRect(); if (e.clientY < r.top || e.clientX < r.left || e.clientX > r.right || e.clientY > r.bottom) e.target.close(); }
});
addEventListener("pageshow", () => { cambios = leer("cambios", {}); pintarPrecios(); });
pintarPrecios(); contar();

// Destacados: un escenario de una pantalla. El dedo (o el reloj) mueve la pista transparente y su posición dirige todo:
// el color del producto que entra se abre en círculo, su nombre sube letra por letra detrás y la foto cruza girando por delante.
const TRAZO = (d) => `<svg aria-hidden="true" viewBox="0 0 24 24" class="ic"><path d="${d}"/></svg>`, PAUSA = TRAZO("M9 6v12M15 6v12"), SEGUIR = TRAZO("M8 5l11 7-11 7z");
const limitar = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), suave = (x) => 1 - (1 - limitar(x)) ** 3;
/** Tono del fondo: baja la luz hasta que el texto blanco se lea bien encima (los verdes y amarillos son los que más brillan). */
function fondoDe(h, s, l) {
  for (;; l--) {
    const a = (s / 100) * Math.min(l, 100 - l) / 100, f = (n) => { const k = (n + h / 30) % 12, v = l / 100 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
    if (l < 12 || 0.2126 * f(0) + 0.7152 * f(8) + 0.0722 * f(4) < 0.25) return `hsl(${h} ${s}% ${l}%)`;
  }
}
/** Matiz y saturación (0-360, 0-100) de un color #rrggbb. */
function matizDeColor(hex) {
  const v = /^#([0-9a-f]{6})$/i.exec(hex.trim()); if (!v) return [0, 0];
  const [r, g, b] = [0, 2, 4].map((k) => parseInt(v[1].slice(k, k + 2), 16) / 255), M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m; if (!d) return [0, 0];
  const h = M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [Math.round(h * 60), Math.round((d / (1 - Math.abs(M + m - 1))) * 100)];
}
/** Matiz del producto, solo en fotos sin fondo. Si es blanco, negro o gris no hay matiz y queda el color de la marca. */
async function matizDe(url) {
  const i = new Image(); i.crossOrigin = "anonymous"; i.src = url; await i.decode();
  const c = document.createElement("canvas"), x = c.getContext("2d"); c.width = c.height = 48; x.drawImage(i, 0, 0, 48, 48);
  const p = x.getImageData(0, 0, 48, 48).data, h = new Array(36).fill(0); let vistos = 0;
  for (let k = 0; k < p.length; k += 4) {
    if (p[k + 3] < 200) continue; vistos++;
    const [r, g, b] = [p[k], p[k + 1], p[k + 2]], M = Math.max(r, g, b), d = M - Math.min(r, g, b); if (M < 50 || d / M < 0.4) continue;
    const m = M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4; h[Math.floor(m * 6) % 36] += d / 255;
  }
  const mejor = h.indexOf(Math.max(...h)); return h[mejor] > vistos * 0.05 ? mejor * 10 + 5 : null;
}
function destacados() {
  const zona = $(".pasarela"), escena = $(".escena"), pista = $(".pista"), pausa = $(".mando .pausa"), puntos = [...document.querySelectorAll(".puntos i")], n = puntos.length, ids = [...pista.children].map((b) => b.dataset.ver), quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let reloj, visible = false, parado = quieto, cuadro = 0, viaje = 0, primera = true, desde = 0;
  escena.querySelectorAll(".gigante span").forEach((w) => w.replaceChildren(...[...w.textContent].map((l) => el("i", { textContent: l }))));
  if (n > 1 && !quieto) { // el primero se repite al final, así la vuelta no retrocede
    const capas = escena.querySelectorAll(".capa"), copia = pista.firstElementChild.cloneNode(true); copia.inert = true;
    capas[n - 1].after(capas[0].cloneNode(true)); escena.append($(".vuelo").cloneNode(true)); pista.append(copia);
    pausa.hidden = false; pausa.innerHTML = PAUSA;
  }
  $(".mando").hidden = n < 2;
  const capas = [...escena.querySelectorAll(".capa")].map((e) => ({ e, letras: [...e.querySelectorAll("i")], ficha: $(".ficha", e), precio: $(".cifra", e), entera: $(".fo", e) }));
  const vuelos = [...escena.querySelectorAll(".vuelo")].map((e) => ({ e, giro: e.classList.contains("suelta") ? 1 : 0.22 }));
  // Si dos destacados tienen el mismo color (una joyería, todo dorado), cada repetición toma otro tono cercano para que el fondo cambie igual.
  const VARIANTES = [[0, 80, 46, 22], [-22, 72, 34, 15], [16, 46, 30, 12], [-38, 55, 36, 17]];
  const iluminar = (i, h, sat, la, lb) => [i, ...(i ? [] : [n])].forEach((k) => {
    const c = capas[k]; if (!c || c.entera) return;
    c.e.classList.add("propio"); c.e.style.setProperty("--a", fondoDe(h, sat, la)); c.e.style.setProperty("--b", fondoDe(h, sat + 2, lb));
  });
  // Arranca con el color de la marca; si el producto tiene color propio, después toma ese.
  const [mh, ms] = matizDeColor(getComputedStyle(zona).getPropertyValue("--p"));
  ids.forEach((_, i) => iluminar(i, mh, Math.min(ms, 80), [42, 36, 48][i % 3], [22, 17, 25][i % 3]));
  Promise.all(ids.map((id) => D.productos.find((p) => p.id === id)).map((p) => (p.sinFondo && !p.escena ? matizDe(D.base + p.foto).catch(() => null) : null))).then((matices) => {
    const usados = [];
    matices.forEach((m, i) => {
      if (m === null) return;
      const [dh, sat, la, lb] = VARIANTES[usados.filter((x) => Math.abs(x - m) <= 20).length % VARIANTES.length], h = (m + dh + 360) % 360;
      usados.push(m);
      iluminar(i, h, sat, la, lb);
    });
  });
  const pintar = () => {
    cuadro = 0; const w = pista.clientWidth, r = zona.getBoundingClientRect(), alto = innerHeight;
    if (!quieto && n > 1 && pista.scrollLeft >= n * w - 1) pista.scrollLeft = 0;
    const x = quieto ? Math.round(pista.scrollLeft / w) : pista.scrollLeft / w, llega = quieto ? 0 : limitar(r.top / alto, 0, 1), sale = quieto ? 0 : limitar(-r.top / alto, 0, 1);
    puntos.forEach((p, i) => p.classList.toggle("va", i === Math.round(x) % n));
    capas.forEach(({ e, letras, ficha, precio, entera }, i) => {
      const p = i ? limitar(x - i + 1) : 1; e.style.visibility = p > 0 && x < i + 1 ? "" : "hidden"; if (p <= 0 || x >= i + 1) return;
      e.style.clipPath = p < 1 ? `circle(${(p * 128).toFixed(1)}% at 88% 58%)` : "";
      const t = i ? p : 1 - llega * 1.25; letras.forEach((l, j) => { l.style.transform = `translate3d(0,${((1 - suave(t * 1.9 - 0.45 - j * 0.045)) * 115).toFixed(1)}%,0)`; });
      ficha.style.opacity = limitar(t * 3 - 2);
      // Foto entera: se acerca mientras llega y se corre apenas cuando la tapa la siguiente.
      if (entera) entera.style.transform = `translate3d(${(limitar(x - i) * -7).toFixed(2)}%,0,0) scale(${(1.2 - suave(t) * 0.18).toFixed(4)})`;
      // El precio sube junto con el producto que llega y se asienta con él.
      precio.style.transform = `translate3d(0,${((1 - suave(t * 2.2 - 1.2)) * 70).toFixed(1)}%,0)`;
    });
    vuelos.forEach(({ e, giro }, i) => {
      const d = i - x; e.style.visibility = Math.abs(d) < 1 ? "" : "hidden"; if (Math.abs(d) >= 1) return;
      const a = Math.abs(d), v = d > 0 ? 1 : 0.62;
      e.style.transform = `translate3d(${(d * 104).toFixed(2)}cqw,${((d > 0 ? a * 9 : -a * 20) + llega * 26 - sale * 12).toFixed(2)}svh,0) rotate(${(giro * (-14 + d * 95 * v - llega * 75 + sale * 34)).toFixed(2)}deg) scale(${(1 + (d > 0 ? a * 0.55 : -a * 0.5) - llega * 0.25).toFixed(4)})`;
    });
  };
  const mover = () => { cuadro ||= requestAnimationFrame(pintar); };
  const frenar = () => { clearTimeout(reloj); if (viaje) { cancelAnimationFrame(viaje); viaje = 0; pista.style.scrollSnapType = ""; } };
  function avanzar() { // más lento que un desplazamiento del navegador, para que se vea el giro
    primera = false;
    const a = pista.scrollLeft, w = pista.clientWidth, b = (Math.round(a / w) + 1) * w, t0 = performance.now(); pista.style.scrollSnapType = "none";
    const paso = (t) => { const k = limitar((t - t0) / 575); pista.scrollLeft = a + (b - a) * (k < 0.5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2); if (k < 1) viaje = requestAnimationFrame(paso); else { viaje = 0; pista.style.scrollSnapType = ""; seguir(); } };
    viaje = requestAnimationFrame(paso);
  }
  const seguir = (espera = primera ? 800 : 1700) => { clearTimeout(reloj); if (visible && !parado && n > 1) reloj = setTimeout(avanzar, espera); };
  pista.addEventListener("scroll", mover, { passive: true }); addEventListener("resize", mover);
  pista.addEventListener("pointerdown", () => { frenar(); desde = pista.scrollLeft; });
  // Espera más solo si la persona pasó de producto. Bajar por la página también toca esta zona, y ahí sigue a su ritmo.
  for (const ev of ["pointerup", "touchend", "touchcancel"]) pista.addEventListener(ev, () => seguir(Math.abs(pista.scrollLeft - desde) > 8 ? 3500 : undefined), { passive: true });
  pausa.addEventListener("click", () => { parado = !parado; frenar(); if (parado) pista.scrollTo({ left: Math.round(pista.scrollLeft / pista.clientWidth) * pista.clientWidth }); pausa.innerHTML = parado ? SEGUIR : PAUSA; pausa.setAttribute("aria-label", parado ? "Seguir" : "Pausar"); seguir(700); });
  new IntersectionObserver(([e]) => { removeEventListener("scroll", mover); if (e.isIntersecting) addEventListener("scroll", mover, { passive: true }); mover(); }, { rootMargin: "20% 0px" }).observe(zona);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) seguir(); else clearTimeout(reloj); }, { threshold: 0.6 }).observe(zona);
  pintar();
}
destacados();

/** Video de portada: arranca si el teléfono no pide ahorrar datos ni reducir movimiento, y frena cuando no se ve. */
function filmar() {
  const video = $("video.hero-foto"), b = $(".pausa-video"); if (!video) return;
  let parado = navigator.connection?.saveData === true || matchMedia("(prefers-reduced-motion: reduce)").matches, visible = false;
  const ver = () => { if (visible && !parado) video.play().catch(() => {}); else video.pause(); b.innerHTML = parado ? SEGUIR : PAUSA; b.setAttribute("aria-label", parado ? "Reproducir video" : "Pausar video"); };
  b.hidden = false; b.addEventListener("click", () => { parado = !parado; ver(); });
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; ver(); }, { threshold: 0.15 }).observe(video);
}
filmar();

/** La foto que se toca viaja hasta la ficha del producto. */
function abrirDesde(b) {
  const foto = b.closest(".pista") ? [...document.querySelectorAll(".vuelo")].filter((v) => v.style.visibility !== "hidden").at(0)?.firstElementChild : $("img", b), abrir = () => verProducto(b.dataset.ver);
  if (!foto || !document.startViewTransition || $("dialog[open]") || matchMedia("(prefers-reduced-motion: reduce)").matches) return abrir();
  foto.style.viewTransitionName = "producto"; document.documentElement.classList.add("viaja");
  const t = document.startViewTransition(() => { foto.style.viewTransitionName = ""; abrir(); $("#p-foto").style.viewTransitionName = "producto"; return $("#p-foto").decode().catch(() => {}); });
  t.ready.catch(() => {}); t.finished.finally(() => { $("#p-foto").style.viewTransitionName = ""; document.documentElement.classList.remove("viaja"); });
}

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

// Cuenta la visita a los 3 segundos, con el modelo del dispositivo. Los links abiertos desde el panel propio llevan #yo y no suman como apertura.
// La marca vale para todas las demos abiertas en este navegador.
const esMio = () => { try { return !!localStorage.getItem("demo-yo"); } catch { return false; } };
if (location.hash === "#yo") { guardar("yo", 1); try { localStorage.setItem("demo-yo", "1"); } catch { /* modo privado */ } history.replaceState(null, "", location.pathname); }
if (!sessionStorage.getItem(`v-${D.slug}`)) setTimeout(() => { if (document.visibilityState !== "visible") return; sessionStorage.setItem(`v-${D.slug}`, "1"); navigator.sendBeacon(`${document.body.dataset.origen}/v/${D.slug}${esMio() || leer("yo", 0) ? "?yo" : ""}`); }, 3000);
