import { EJEMPLOS } from "./bot.js";
import { esc, json, losQueRotan, PALETAS, pesos, SITIO, tintaSobre } from "./datos.js";
import { fotoDeMuestra } from "./muestras.js";

const WA = "59898648853"; // WhatsApp público de DeployUY
const wa = (texto) => `https://wa.me/${WA}?text=${encodeURIComponent(texto)}`;

const flecha = '<svg aria-hidden="true" viewBox="0 0 20 20" class="ic"><path d="M4 10h12M11 5l5 5-5 5"/></svg>';
const carro = '<svg aria-hidden="true" viewBox="0 0 24 24" class="ic"><path d="M5 9h14l-1.2 11H6.2zM8.5 9C8.5 3 15.5 3 15.5 9"/></svg>';
const equis = '<svg aria-hidden="true" viewBox="0 0 20 20" class="ic"><path d="M5 5l10 10M15 5L5 15"/></svg>';

/* o: origen de este servicio (fotos) · v: carpeta pública con estilos, código y letras */
const cabeza = (o, v, { titulo, descripcion = "", css, js, og = "", url = "", color = "#ffffff", extra = "" }) => `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>${esc(titulo)}</title><meta name="robots" content="noindex,nofollow"><meta name="theme-color" content="${color}">${descripcion ? `<meta name="description" content="${esc(descripcion)}"><meta property="og:description" content="${esc(descripcion)}">` : ""}<meta property="og:title" content="${esc(titulo)}"><meta property="og:type" content="website">${url ? `<meta property="og:url" content="${esc(url)}">` : ""}${og ? `<meta property="og:image" content="${esc(og)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">` : ""}<link rel="icon" href="data:,"><link rel="preload" href="${v}/titulo.woff2" as="font" type="font/woff2" crossorigin>${extra}<style>@font-face{font-family:T;src:url(${v}/titulo.woff2) format("woff2");font-weight:700;font-display:swap}@font-face{font-family:C;src:url(${v}/medio.woff2) format("woff2");font-weight:600 700;font-display:swap}@font-face{font-family:C;src:url(${v}/cuerpo.woff2) format("woff2");font-weight:400;font-display:swap}</style><link rel="stylesheet" href="${v}/${css}">${js ? `<script defer src="${v}/${js}"></script>` : ""}</head>`;

const vars = (d) => {
  const c = PALETAS[d.paleta];
  return `--p:${c.p};--sp:${c.sp};--s:${c.s};--f:${c.f};--t:${c.t}`;
};

/** Ancho real de cada letra de la tipografía de títulos, en cincuentavos de em (a-z, A-Z, 0-9). */
const LETRAS = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
const ANCHOS = [35,35,35,35,36,21,35,35,14,14,33,14,54,35,36,35,35,22,32,22,35,32,48,34,32,30,43,43,44,44,41,37,48,46,17,34,43,35,53,46,48,40,48,44,40,39,45,41,57,43,42,40,36,33,36,36,36,36,36,34,37,36];
const ancho = (palabra) => [...palabra.normalize("NFD").replace(/[\u0300-\u036f]/g, "")].reduce((t, l) => t + (ANCHOS[LETRAS.indexOf(l)] ?? 45) / 50 - 0.04, 0);
/** Tamaño de letra para que la palabra más ancha entre en la pantalla, sea cual sea el nombre. */
const talla = (nombre, tope) => `${Math.min(tope, 88 / Math.max(...nombre.split(/\s+/).map(ancho))).toFixed(1)}cqw`;
/** Nombre corto para las letras gigantes: hasta tres palabras. */
const corto = (n) => n.split(/\s+/).slice(0, 3).join(" ").replace(/(\s+(de|del|con|y|en|la|el|para|sin|a))+$/i, "");

const logo = (d, o) => (d.logo ? `<img src="${o}/f/${d.logo}" alt="" width="44" height="44" class="logo">` : `<span aria-hidden="true" class="logo inicial">${esc(d.nombre[0].toUpperCase())}</span>`);

/** La frase como oración, para la descripción del link. */
const oracion = (t) => t.replace(/[.\s]+$/, "") + ".";

/** Grupos de la tienda Clásica. Solo para rubros de ropa y cuando hay más de uno: en joyería o relojes no dicen nada. */
const GRUPOS = { arriba: "Partes de arriba", abajo: "Partes de abajo", entera: "Conjuntos y vestidos", calzado: "Calzado", extra: "Accesorios" };
const DE_ROPA = ["mujer", "hombre", "deportivo", "noche", "infantil"];
const grupos = (d) => { const l = DE_ROPA.includes(d.rubro) ? Object.keys(GRUPOS).filter((z) => d.productos.some((p) => p.zona === z)) : []; return l.length > 1 ? l : []; };
const trazo = (x) => `<svg aria-hidden="true" viewBox="0 0 24 24" class="ic">${x}</svg>`;

/** Nombre gigante de un destacado: hasta dos renglones parejos, para que la foto no tape el final. */
function gigante(nombre) {
  const w = corto(nombre).split(/\s+/), cortes = w.map((_, i) => [w.slice(0, i).join(" "), w.slice(i).join(" ")].filter(Boolean));
  const largo = (r) => Math.max(...r.map((x) => x.length)), r = cortes.reduce((a, b) => (largo(b) < largo(a) ? b : a));
  return `<p class="gigante" style="--n:${talla("x".repeat(largo(r)), 30)};--l:${r.length}">${r.map((x) => `<span>${esc(x)}</span>`).join(" ")}</p>`;
}

/** Tiendas que abren con un producto en luz de estudio en vez de foto o video (slug: id del producto). Si el producto ya no está, vuelve la portada de siempre. */
const ESTRELLA = { "casa-ruta": {
  id: "cc98170c1c06", titulo: ["Salí a", "romperla."],
  // Los que caen antes: producto, corrimiento, tamaño, giro al caer y lado hacia el que rebota.
  caen: [["8db9b37151d8", -0.22, 0.58, -120, -1], ["000000000002", 0.24, 0.5, 110, 1], ["b4202ca833f1", -0.05, 0.62, -100, -1], ["000000000003", 0.26, 0.54, 130, 1], ["000000000005", -0.24, 0.56, -110, -1], ["c2a810da1386", 0.1, 0.6, 100, 1]],
} };
/** Tiendas que abren con una joya en 3D que cae en el agua (slug: producto, su foto y su vuelta). Si esa foto se cambió, el producto ya no está o se subió un video propio, va la portada de siempre. */
const BRILLO = { "casa-nacar": { titulo: ["Hecha para", "brillar."], joya: "000000000014", foto: "portadas/corte-dije-brillante.webp", giro: "portadas/giro-dije" } };
/** Título que se parte: cada letra por separado, y la palabra grande tres veces porque cada copia muestra un pedazo. */
const partido = ([a, b]) => { const l = (w) => [...w].map((c) => `<i>${c === " " ? "&nbsp;" : esc(c)}</i>`).join(""); return `<h1 class="golpeado" aria-label="${esc(`${a} ${b}`)}"><span class="alza" aria-hidden="true">${l(a)}</span><span class="rota" aria-hidden="true">${[1, 2, 3].map((n) => `<span class="parte p${n}">${l(b)}</span>`).join("")}</span></h1>`; };

export function tiendaHtml(d, o, v) {
  const desde = Math.min(...d.productos.map((p) => p.precio));
  const url = `${SITIO}/${d.slug}`;
  const foto = (f) => `${o}/f/${f}`;
  // El video subido desde el panel usa la foto de portada como primer cuadro; los nuestros traen la suya.
  const propio = d.video.includes("/"), [film, cuadro] = propio ? [foto(d.video), foto(d.portada)] : [`${v}/videos/${d.video}.mp4`, `${v}/videos/${d.video}.webp`];
  const pasarela = losQueRotan(d.productos), E = ESTRELLA[d.slug], estrella = d.productos.find((p) => p.id === E?.id && p.sinFondo);
  const caen = estrella ? E.caen.flatMap(([id, x, a, g, s]) => { const p = d.productos.find((q) => q.id === id && q.sinFondo); return p ? [{ foto: foto(p.foto), x, a, g, s }] : []; }) : [];
  const B = BRILLO[d.slug], gema = B && !propio && d.productos.find((p) => p.id === B.joya && fotoDeMuestra(p.foto) === B.foto), joya = gema && { id: gema.id, foto: foto(gema.foto), nombre: gema.nombre, precio: pesos(gema.precio) }, propia = estrella || joya;
  const capa = (p) => (p.escena && p.fondo ? `<div class="capa entera" style="--c:${p.fondo};--ct:${tintaSobre(p.fondo)}"><img class="fo" src="${foto(p.escena)}" alt="" loading="lazy">` : "");
  const datos = d.datos.length ? d.datos : ["Comprá online", "Pedí desde tu celular"];
  const tira = [0, 1].map(() => `<div class="tira">${[...datos, ...datos, ...datos, ...datos].map((x) => `<span>${esc(x)}</span>`).join("")}</div>`).join("");
  const publicos = { slug: d.slug, nombre: d.nombre, base: `${o}/f/`, productos: d.productos };
  return `${cabeza(o, v, { titulo: `${d.nombre} | Tienda online`, descripcion: `${oracion(d.frase)} Desde ${pesos(desde)}. Demostración hecha por DeployUY.`, css: "tienda.css?v=27", js: "tienda.js?v=20", og: d.og ? foto(d.og) : "", url, color: PALETAS[d.paleta].p, extra: `<link rel="preload" as="image" href="${estrella ? foto(estrella.foto) : joya ? joya.foto : d.video ? cuadro : foto(d.portada)}" fetchpriority="high"${joya ? " crossorigin" : ""}>${joya ? `<link rel="preload" as="font" type="font/woff2" href="${v}/brillo.woff2" crossorigin><link rel="stylesheet" href="${v}/brillo.css?v=1"><script src="${v}/brillo.js?v=1" defer></script>` : ""}${estrella ? `<link rel="preload" as="font" type="font/woff2" href="${v}/golpe.woff2" crossorigin><link rel="stylesheet" href="${v}/golpe.css?v=3"><script src="${v}/golpe.js?v=3" defer></script>` : ""}` })}
<body style="${vars(d)}" data-origen="${o}">
<header class="barra"><a href="#inicio" class="marca">${logo(d, o)}<span>${esc(d.nombre)}</span></a><span class="demo">Demo</span><button type="button" class="abrir-carrito" data-abrir="carrito" aria-label="Ver carrito">${carro}<b data-cuenta hidden>0</b></button></header>
<nav class="menu" aria-label="Secciones"><a href="#inicio" aria-current="true">${trazo('<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>')}Inicio</a><a href="#coleccion">${trazo('<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/>')}Productos</a><button type="button" data-abrir="carrito">${trazo('<path d="M5 8h14l1 12H4zM9 8V7a3 3 0 0 1 6 0v1"/>')}Carrito<b data-cuenta hidden>0</b></button></nav>
<main>
<section class="hero${d.titulo ? " lema" : ""}${estrella ? " estudio" : joya ? " brillo" : d.video ? " filmado" : ""}" id="inicio"${estrella ? ` data-caen="${esc(JSON.stringify(caen))}" data-rocas="${v}/golpe.webp"` : ""}>${estrella ? `<div class="piso"></div><button type="button" class="astro" data-ver="${estrella.id}" aria-hidden="true" tabindex="-1"><img src="${foto(estrella.foto)}" alt="" fetchpriority="high"></button>` : joya ? `<canvas class="agua" aria-hidden="true"></canvas><button type="button" class="joya" data-ver="${joya.id}" aria-hidden="true" tabindex="-1"><img src="${joya.foto}" alt="" crossorigin="anonymous"></button><canvas class="chispas" aria-hidden="true"></canvas><video class="giro" muted loop playsinline preload="auto" crossorigin="anonymous" aria-hidden="true" tabindex="-1"><source src="${v}/${B.giro}.mp4" type="video/mp4"><source src="${v}/${B.giro}.webm" type="video/webm"></video>` : d.video ? `<video class="hero-foto" src="${film}" poster="${cuadro}"${propio ? ` style="object-position:${d.foco[0]}% ${d.foco[1]}%"` : ""} muted loop playsinline preload="none" aria-hidden="true" tabindex="-1"></video>` : `<img class="hero-foto" src="${foto(d.portada)}" alt="" style="object-position:${d.foco[0]}% ${d.foco[1]}%" fetchpriority="high">`}${propia ? "" : `<div class="hero-velo"></div>`}${d.video && !propia ? `<button type="button" class="pausa pausa-video" aria-label="Pausar video" hidden></button>` : ""}
<div class="hero-texto">${d.titulo && !propia ? `<p class="hero-nuevo">Lo nuevo de ${esc(d.nombre)}</p>` : ""}${estrella ? partido(E.titulo) : joya ? `<h1 class="dorado">${B.titulo.map((x) => `<span>${esc(x)}</span>`).join(" ")}</h1>` : `<h1 style="--n:${d.titulo ? talla(d.titulo, 14.4) : talla(corto(d.nombre), 19)}">${(d.titulo || corto(d.nombre)).split(/\s+/).map((w, i) => `<span class="r"><span style="animation-delay:${0.05 + i * 0.08}s">${esc(w)}</span></span>`).join(" ")}</h1>`}${propia ? "" : `<p class="hero-frase">${esc(d.frase)}</p>`}<div class="hero-pie"><a class="boton claro" href="#coleccion">Ver la colección ${flecha}</a>${propia ? `<button type="button" class="etiqueta" data-ver="${propia.id}" aria-label="Ver ${esc(propia.nombre)}, ${estrella ? pesos(propia.precio) : propia.precio}"><small>${esc(propia.nombre)}</small>${estrella ? pesos(propia.precio) : propia.precio}</button>` : `<p class="etiqueta"><small>Desde</small>${pesos(desde)}</p>`}</div></div></section>
<div class="cinta" aria-label="${esc(datos.join(", "))}"><div aria-hidden="true" class="correa">${tira}</div></div>
<section class="pasarela" aria-label="Destacados"><div class="escena" aria-hidden="true">${pasarela.map((p, i) => `${capa(p) || `<div class="capa tono-${i % 3}">`}${gigante(p.nombre)}<div class="ficha"><div><b>${esc(p.nombre)}</b><p class="cifra" data-precio="${p.id}">${conAntes(p)}</p></div><span class="boton">Ver ${flecha}</span></div></div>`).join("")}${pasarela.map((p) => p.escena && p.fondo ? `<div class="vuelo" hidden></div>` : `<div class="vuelo${p.sinFondo ? " suelta" : ""}"><img src="${foto(p.foto)}" alt="" loading="lazy"></div>`).join("")}</div><div class="pista">${pasarela.map((p) => `<button type="button" data-ver="${p.id}" aria-label="Ver ${esc(p.nombre)}"></button>`).join("")}</div><div class="mando"><p class="puntos" aria-hidden="true">${pasarela.map(() => "<i></i>").join("")}</p><button type="button" class="pausa" aria-label="Pausar" hidden></button></div></section>
<section id="coleccion" class="coleccion"><div class="titulo"><h2>Colección</h2><p>${d.productos.length} productos</p></div>${grupos(d).length ? `<div class="filtros" role="group" aria-label="Tipo de producto">${["", ...grupos(d)].map((z) => `<button type="button" data-filtro="${z}" aria-pressed="${!z}">${z ? GRUPOS[z] : "Todo"}</button>`).join("")}</div>` : ""}<ul class="grilla">${d.productos.map((p) => `<li data-zona="${p.zona ?? ""}"><button type="button" data-ver="${p.id}"><span class="marco${p.sinFondo ? " suelto" : ""}"><img src="${foto(p.foto)}" alt="" loading="lazy">${rebaja(p)}</span><span class="nombre">${esc(p.nombre)}</span><span class="precio" data-precio="${p.id}">${conAntes(p)}</span>${estrellas(p.id)}</button></li>`).join("")}</ul><button type="button" class="boton linea mas" hidden>Ver los ${d.productos.length} productos</button></section>
<section class="cierre"><p class="chico">${Object.values(EJEMPLOS).includes(d.slug) ? "Tienda de ejemplo" : `Demostración para ${esc(d.nombre)}`}</p><h2>Así se vería tu tienda.</h2><p>Los precios, las promos, los talles, el stock y las estrellas son de ejemplo. Probá comprar: no se cobra nada y tus datos no salen de este teléfono.</p><div class="botones"><a class="boton claro" href="${esc(wa(`Hola, vi la demo de la tienda para ${d.nombre} y la quiero.`))}" target="_blank" rel="noopener">Quiero esta tienda ${flecha}</a><a class="boton linea" data-panel href="#">Ver el panel del negocio</a></div></section>
</main>
<footer><p>Demostración de <a href="https://deployuy.com" target="_blank" rel="noopener">DeployUY</a></p></footer>
<dialog id="producto" class="hoja producto" aria-labelledby="p-nombre"><button type="button" class="cerrar" data-cerrar aria-label="Cerrar">${equis}</button><div class="p-rollo"><div class="p-foto"><button type="button" id="p-zoom" aria-label="Acercar la foto"><img id="p-foto" alt=""></button><p id="p-lugar" class="p-lugar"></p></div><div class="p-datos"><h2 id="p-nombre"></h2><p id="p-precio" class="p-precio"></p><span id="p-estrellas" class="estrellas" aria-hidden="true"></span><p id="p-ejemplo" class="chico"></p><fieldset id="p-talles"><legend>Talle</legend><div class="talles"></div></fieldset><p id="p-stock" class="chico"></p><div class="p-pasar"><button type="button" class="boton linea" data-pasar="-1">Anterior</button><button type="button" class="boton linea" data-pasar="1">Siguiente</button></div><h3>También te puede gustar</h3><div id="p-otros" class="otros"></div></div></div><div class="p-comprar"><p id="p-error" class="error" role="alert"></p><button type="button" class="boton lleno" id="p-agregar">Agregar al carrito</button></div></dialog>
<dialog id="carrito" class="hoja lateral" aria-labelledby="c-titulo"><button type="button" class="cerrar" data-cerrar aria-label="Cerrar">${equis}</button><div id="c-cuerpo"></div></dialog>
<p id="aviso" role="status" class="aviso"></p>
<script type="application/json" id="datos">${json(publicos)}</script><link rel="stylesheet" href="${v}/guia.css?v=6"><script src="${v}/guia.js?v=8" defer></script></body></html>`;
}

/** Modelo Probador: prendas sin fondo que se combinan. Las pantallas las arma probador/tienda.js con estos datos. */
export function probadorHtml(d, o, v) {
  const c = PALETAS[d.paleta], url = `${SITIO}/${d.slug}`;
  const publicos = { slug: d.slug, nombre: d.nombre, base: `${o}/f/`, logo: d.logo, wa: WA, fondo: c.s, portada: d.portada, foco: d.foco, titulo: d.titulo || "Tu estilo empieza acá.", texto: d.titulo ? d.frase : "", productos: d.productos.map(({ id, foto, sinFondo, nombre, precio, antes, ejemplo, talles, zona, genero, tono }) => ({ id, foto, sinFondo, nombre, precio, antes, ejemplo, talles, zona, genero, tono })) };
  const seccion = (ir, texto, dibujo, extra = "") => `<button type="button" data-ir="${ir}"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="${dibujo}"/></svg>${texto}${extra}</button>`;
  const talles = (g, t) => `<fieldset><legend>${t}</legend><div class="opciones" data-grupo="${g}"></div></fieldset>`;
  return `${cabeza(o, v, { titulo: `${d.nombre} | Tienda online`, descripcion: `${oracion(d.frase)} Desde ${pesos(Math.min(...d.productos.map((p) => p.precio)))}. Demostración hecha por DeployUY.`, css: "probador/estilo.css?v=8", js: "probador/tienda.js?v=13", og: d.og ? `${o}/f/${d.og}` : "", url, color: c.s })}
<body class="de-panel" data-origen="${o}" style="--a:${c.p};--t:${c.t};--asa:${c.s};--asa2:color-mix(in srgb,${c.s} 68%,#000);--hondo:color-mix(in srgb,${c.p} 62%,#000)">
<header class="barra"><button type="button" class="volver" data-atras aria-label="Volver" hidden><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button><button type="button" class="marca" data-ir="inicio">${esc(d.nombre)}</button><button type="button" class="pastilla" data-talles><span id="talle-actual"></span></button></header>
<main id="vista" tabindex="-1"></main>
<nav aria-label="Secciones">${seccion("inicio", "Inicio", "M4 11l8-7 8 7v9h-5v-6H9v6H4z")}${seccion("tienda", "Productos", "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z")}${seccion("conjunto", "Combinar", "M9 4l-6 3 2 4 2-1v10h10V10l2 1 2-4-6-3c-1 2-5 2-6 0z")}${seccion("bolsa", "Bolsa", "M5 8h14l-1 12H6zM9 8c0-5 6-5 6 0", '<b id="cuenta" hidden></b>')}</nav>
<dialog id="talles" aria-labelledby="t-titulo"><h2 id="t-titulo">¿Qué talle usás?</h2><p>Te mostramos primero lo que hay para vos.</p>${talles("ropa", "Ropa")}${talles("pant", "Pantalones")}${talles("pie", "Calzado")}<button type="button" class="boton" data-cerrar>Listo</button></dialog>
<p id="aviso" role="status"></p><script type="application/json" id="datos">${json(publicos)}</script><link rel="stylesheet" href="${v}/guia.css?v=6"><script src="${v}/guia.js?v=8" defer></script></body></html>`;
}

/** Puntaje y cantidad de opiniones de ejemplo: salen del producto, así cada uno muestra siempre el mismo. */
const puntaje = (id) => { const h = [...String(id)].reduce((s, c) => (s * 31 + c.charCodeAt(0)) % 9973, 7); return { n: [3.6, 4.1, 4.7, 3.9, 4.4, 5, 4.2, 4.8, 3.4, 4.5, 4, 4.6][h % 12], de: 6 + (h * 7) % 83 }; };
const estrellas = (id) => { const { n, de } = puntaje(id), t = n.toFixed(1).replace(".", ","); return `<span class="estrellas" style="--v:${n * 20}%" role="img" aria-label="Puntaje de ejemplo: ${t} de 5, ${de} opiniones">${t} (${de})</span>`; };

/** Precio con el signo más chico, para que se lea primero el número. */
const cifra = (n) => pesos(n).replace("$", "<small>$</small>");
const baja = (p) => Math.round((1 - p.precio / p.antes) * 100);
const conAntes = (p) => cifra(p.precio) + (p.antes ? `<s>${pesos(p.antes)}</s>` : "");
const rebaja = (p) => (p.antes ? `<span class="rebaja" data-rebaja="${p.id}">−${baja(p)}%</span>` : "");

/** Panel de ejemplo que vería el dueño. Los pedidos y los cambios viven solo en el teléfono de quien prueba. */
export function gestionHtml(d, o, v) {
  const publicos = { slug: d.slug, nombre: d.nombre, base: `${o}/f/`, productos: d.productos };
  return `${cabeza(o, v, { titulo: `Panel de ${d.nombre} | Demostración`, css: "tienda.css?v=27", js: "gestion.js?v=15", color: PALETAS[d.paleta].f })}
<body class="gestion" data-origen="${o}" style="${vars(d)}">
<header class="g-barra"><a href="#" data-tienda class="marca">${logo(d, o)}<span>Panel de ${esc(d.nombre)}</span></a><a class="boton chico-b" data-tienda href="#">Ver tienda</a></header>
<main class="g-main"><p class="g-nota">Panel de demostración, con datos de ejemplo.</p>
<div role="tablist" class="solapas"><button type="button" role="tab" aria-selected="true" aria-controls="pedidos" id="t-pedidos"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l-1 12H6L5 8Zm4 0V6a3 3 0 0 1 6 0v2"/></svg>Pedidos</button><button type="button" role="tab" aria-selected="false" aria-controls="productos" id="t-productos"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/></svg>Productos</button><button type="button" role="tab" aria-selected="false" aria-controls="clientes" id="t-clientes"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5M16 4.5a3.5 3.5 0 0 1 0 6.5M18 15c1.8.7 3 2.5 3 5"/></svg>Clientes</button><button type="button" role="tab" aria-selected="false" aria-controls="mes" id="t-mes"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20V11M10 20V5M16 20v-7M2 20h20"/></svg>Mi mes</button></div>
<section id="pedidos" role="tabpanel" aria-labelledby="t-pedidos"></section><section id="productos" role="tabpanel" aria-labelledby="t-productos" hidden></section><section id="clientes" role="tabpanel" aria-labelledby="t-clientes" hidden></section><section id="mes" role="tabpanel" aria-labelledby="t-mes" hidden></section>
<a class="boton lleno" href="${esc(wa(`Hola, vi la demo de la tienda para ${d.nombre} y la quiero.`))}" target="_blank" rel="noopener">Quiero esta tienda</a></main>
<p id="aviso" role="status" class="aviso"></p><script type="application/json" id="datos">${json(publicos)}</script><link rel="stylesheet" href="${v}/guia.css?v=6"><script src="${v}/guia.js?v=8" defer></script></body></html>`;
}

export function panelHtml(o, v) {
  return `${cabeza(o, v, { titulo: "Demos | DeployUY", css: "panel.css?v=24", js: "panel.js?v=33", color: "#0a0a0a", extra: `<link rel="manifest" href="${v}/panel.webmanifest"><link rel="apple-touch-icon" href="${v}/icono-192.png">` })}
<body><header><a href="/panel" class="marca">Deploy<b>UY</b></a><span>Demos</span></header><main id="app"><p class="cargando">Cargando…</p></main>
<dialog id="recorte"><h2 id="r-t">Recortar</h2><p id="r-p"></p><div class="lienzo"><img alt="" id="r-img"><div id="r-caja"><i data-e="nw"></i><i data-e="ne"></i><i data-e="sw"></i><i data-e="se"></i></div></div><label class="tilde" id="r-todas-l"><input type="checkbox" id="r-todas"> Usar el mismo recorte en todas las capturas del mismo tamaño</label><div class="fila"><button type="button" class="b2" id="r-no">Cancelar</button><button type="button" class="b1" id="r-si">Recortar</button></div></dialog>
<dialog id="confirmar"><h2 id="q-t"></h2><p id="q-p"></p><div class="fila"><button type="button" class="b2" id="q-no">Cancelar</button><button type="button" class="b1 peligro" id="q-si">Borrar</button></div></dialog>
<p id="aviso" role="status"></p><script type="application/json" id="paletas">${json(PALETAS)}</script></body></html>`;
}

export function avisoHtml(titulo, texto, o, v, contacto = false) {
  return `${cabeza(o, v, { titulo: `${titulo} | DeployUY`, css: "panel.css" })}<body><main class="solo"><h1>${esc(titulo)}</h1><p>${esc(texto)}</p>${contacto ? `<a class="b1" href="${esc(wa("Hola, quiero ver la demo de mi tienda."))}">Escribir a DeployUY</a>` : ""}</main></body></html>`;
}
