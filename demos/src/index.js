import { verificar } from "./access.js";
import { hacerSlug, idValido, limpiarCambios, limpiar, nuevoVencimiento, paraBorrar, SITIO, slugLibre, slugValido, vencida } from "./datos.js";
import { cliente } from "./clientes.js";
import { hacerEscena, MODELO_CATALOGO, MODELO_ESCENA, TOPE_CATALOGO, TOPE_ESCENAS } from "./escena.js";
import { consulta, consultaCajas, entender, entenderCajas, MODELO, precioDe, tallesDe, TOPE } from "./leer.js";
import { cambiar, editarEmbudo, usuario } from "./prospectos.js";
import { anotarUso, leerPerfil, paraElPanel, sumarPerfil, vigente } from "./traer.js";
import { conMuestras, fotoDeMuestra, muestra } from "./muestras.js";
import { deMeta, resumir, sumarVisita } from "./visitas.js";
import { mcp } from "./mcp.js";
import { avisosDelMinuto, avisosDelPanel, oyente } from "./avisos.js";
import { atender, avisoDeInstagram, cambiarArchivo, conectar, EJEMPLOS, estadoDelBot, prender, responder, suscribirVisto } from "./bot.js";
import { revisarComentarios } from "./comentarios.js";
import { borrarPublicacion, guardarPublicacion, listaDePublicaciones, NOMBRE, piezasSinUso, publicar, subirPieza } from "./publicar.js";
import { conPromos } from "./promos.js";
import { avisoHtml, gestionHtml, panelHtml, probadorHtml, tiendaHtml } from "./paginas.js";

/* Rutas:
   /d/<slug>          tienda de demostración (se ve como deployuy.com/demo/<slug>)
   /d/<slug>/panel    panel de ejemplo de esa tienda, sin datos en el servidor
   /f/<id>/<archivo>  fotos y videos de portada · /v/<slug> cuenta una visita y desde qué dispositivo (src/visitas.js)
   /p/<archivo>       piezas de las publicaciones, para que Instagram las baje (src/publicar.js)
   /ig                avisos de Instagram, solo con la firma de Meta (src/bot.js)
   /panel             panel privado para crear demos (Cloudflare Access)
   /mcp               consultar y anotar el CRM desde un chat (Cloudflare Access, src/mcp.js)
   Los estilos, el código del navegador y las letras están en deployuy.com/demo-app (variable ACTIVOS). */

// Identifica la regla de Access de /mcp; no es secreto. Va acá para publicar sin tocar las variables del Worker.
const AUD_MCP = "d25f616b4bfd6a76b32f37f61e066dcb818b5fae1547be22247018ea85a5a4b9";
const FIJAS = { "X-Content-Type-Options": "nosniff", "Referrer-Policy": "strict-origin-when-cross-origin", "X-Robots-Tag": "noindex, nofollow" };
const paginaHtml = (activos) => (cuerpo, origen, status = 200, privada = false) =>
  new Response(cuerpo, {
    status,
    headers: {
      ...FIJAS,
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": privada ? "no-store" : "public, max-age=0, must-revalidate",
      "Content-Security-Policy": `default-src 'none'; script-src ${activos}/; style-src ${activos}/ 'unsafe-inline'; font-src ${activos}/; img-src ${origen} ${activos}/ data: blob:; media-src ${origen} ${activos}/${privada ? " blob:" : ""}; manifest-src ${activos}/;${privada ? ` worker-src ${origen};` : ""} connect-src ${origen}${privada ? ` ${activos}/` : ""}; base-uri 'none'; form-action 'none'; frame-ancestors 'self'`,
    },
  });
const datos = (v, status = 200) => Response.json(v, { status, headers: { ...FIJAS, "Cache-Control": "no-store" } });

/** Cloudflare a veces devuelve un error interno pasajero: se repite antes de avisar. `cortar` marca los que no se arreglan repitiendo. */
export async function insistir(f, cortar = () => false, esperas = [250, 800, 1800]) {
  for (let i = 0; ; i++) {
    try { return await f(); } catch (e) {
      if (i >= esperas.length || cortar(e)) throw e;
      await new Promise((ok) => setTimeout(ok, esperas[i]));
    }
  }
}
const firme = (r2) => Object.fromEntries(["get", "put", "head", "list", "delete"].map((k) => [k, (...a) => insistir(() => r2[k](...a))]));

const leer = async (env, clave) => (await env.R2.get(clave))?.json() ?? null;
const demoKey = (slug) => `d/${slug}.json`;
/** La demo guardada; si es una de ejemplo que nadie editó, la original del código. */
const demoDe = async (env, slug) => (await leer(env, demoKey(slug))) ?? muestra(slug);
/** Links que cambiaron de nombre: el viejo lleva al nuevo. */
const MUDADAS = { nike: "casa-ruta" };
const CRM = "crm/prospectos.json";
const CLIENTES = "crm/clientes.json";
const EQUIPOS = "crm/mis-equipos.json";
const USO = "crm/uso-nombres.json", USO_ESCENAS = "crm/uso-escenas.json";
const TRAIDAS = "crm/traer.json", LIMA = "casa-lima";

async function listar(env, prefix, extra = {}) {
  const todo = [];
  let cursor;
  do {
    const r = await env.R2.list({ prefix, cursor, ...extra });
    todo.push(...r.objects);
    cursor = r.truncated ? r.cursor : undefined;
  } while (cursor);
  return todo;
}

const todas = async (env) => (await Promise.all((await listar(env, "d/")).map((o) => leer(env, o.key)))).filter(Boolean);

async function borrarDemo(env, slug, id) {
  const fotos = idValido(id) ? (await listar(env, `f/${id}/`)).map((o) => o.key) : [];
  await env.R2.delete([demoKey(slug), `v/${slug}.json`]);
  for (let i = 0; i < fotos.length; i += 900) await env.R2.delete(fotos.slice(i, i + 900));
}

/** Primeros bytes del archivo: se guarda por lo que es, no por lo que dice ser. */
function tipoDeFoto(b) {
  const v = new Uint8Array(b, 0, 12);
  if (v[0] === 0xff && v[1] === 0xd8 && v[2] === 0xff) return ["jpg", "image/jpeg"];
  if (String.fromCharCode(...v.slice(0, 4)) === "RIFF" && String.fromCharCode(...v.slice(8, 12)) === "WEBP") return ["webp", "image/webp"];
  return null;
}

/** Igual que las fotos: por sus primeros bytes. */
function tipoDeVideo(b) {
  const v = new Uint8Array(b, 0, 12);
  if (String.fromCharCode(...v.slice(4, 8)) === "ftyp") return ["mp4", "video/mp4"];
  if (v[0] === 0x1a && v[1] === 0x45 && v[2] === 0xdf && v[3] === 0xa3) return ["webm", "video/webm"];
  return null;
}
const PESO_VIDEO = 6e6;
const nombreNuevo = (id, ext) => `${id}/${[...crypto.getRandomValues(new Uint8Array(6))].map((x) => x.toString(16).padStart(2, "0")).join("")}.${ext}`;

/** "joyería y relojería": para qué rubros manda el bot esta tienda. */
const rubrosDe = (slug) => Object.keys(EJEMPLOS).filter((r) => EJEMPLOS[r] === slug).join(" y ").toLowerCase();

async function api(req, env, url) {
  const ruta = url.pathname.slice("/panel/api/".length);
  // Solo la propia página puede escribir: un sitio ajeno no puede mandar este encabezado sin permiso.
  if (req.method !== "GET" && (req.headers.get("X-Panel") !== "1" || req.headers.get("Origin") !== url.origin)) return datos({ error: "Pedido no permitido." }, 403);

  if (ruta === "demos" && req.method === "GET") {
    const mios = (await leer(env, EQUIPOS)) ?? [];
    // `bot`: el rubro para el que la manda el bot, si es una de ejemplo.
    const lista = await Promise.all(conMuestras(await todas(env)).map(async (d) => ({ ...d, bot: rubrosDe(d.slug), visitas: resumir(await leer(env, `v/${d.slug}.json`), mios) })));
    return datos(lista.sort((a, b) => b.creada - a.creada));
  }

  // "Soy yo": ese modelo de teléfono es tuyo en todas las demos.
  if (ruta === "equipo" && req.method === "POST") {
    const x = await req.json().catch(() => null), quien = typeof x?.quien === "string" ? x.quien.slice(0, 60) : "";
    if (!quien || quien === "yo" || typeof x.mio !== "boolean") return datos({ error: "Ese dispositivo no es válido." }, 400);
    const otros = ((await leer(env, EQUIPOS)) ?? []).filter((q) => q !== quien);
    await env.R2.put(EQUIPOS, JSON.stringify((x.mio ? [...otros, quien] : otros).slice(-20)), { httpMetadata: { contentType: "application/json" } });
    return datos({ ok: true });
  }

  if (ruta === "prospectos" && req.method === "GET") return datos(Object.values((await leer(env, CRM)) ?? {}));

  if (ruta === "prospecto" && req.method === "POST") {
    const x = await req.json().catch(() => null);
    const cuenta = usuario(x?.cuenta);
    if (!cuenta) return datos({ error: "Ese usuario de Instagram no es válido." }, 400);
    const o = await env.R2.get(CRM);
    const todos = o ? await o.json() : {};
    const antes = Object.hasOwn(todos, cuenta) ? todos[cuenta] : null;
    if (x.nueva && antes) return datos({ error: "Esa cuenta ya está en la lista." }, 409);
    todos[cuenta] = cambiar(antes, { ...x, cuenta });
    // Si otro guardado entró en el medio no se pisa: se avisa para repetir.
    const ok = await env.R2.put(CRM, JSON.stringify(todos), { httpMetadata: { contentType: "application/json" }, onlyIf: o ? { etagMatches: o.etag } : undefined });
    if (!ok) return datos({ error: "Se guardó otro cambio al mismo tiempo. Probá otra vez." }, 409);
    return datos(todos[cuenta]);
  }

  // Borrar un lead: se va la ficha entera, con la charla guardada. Un cliente no se borra desde acá.
  if (ruta.startsWith("prospecto/") && req.method === "DELETE") {
    const cuenta = usuario(ruta.slice(10)), o = await env.R2.get(CRM), todos = o ? await o.json() : {};
    if (!cuenta || !Object.hasOwn(todos, cuenta)) return datos({ error: "Esa cuenta ya no está en la lista." }, 404);
    if (todos[cuenta].estado === "Cerrado") return datos({ error: "Es un cliente: cambiale el estado antes de borrarlo." }, 409);
    delete todos[cuenta];
    if (!(await env.R2.put(CRM, JSON.stringify(todos), { httpMetadata: { contentType: "application/json" }, onlyIf: { etagMatches: o.etag } }))) return datos({ error: "Se guardó otro cambio al mismo tiempo. Probá otra vez." }, 409);
    return datos({ ok: true });
  }

  if (ruta === "avisos") {
    const r = await avisosDelPanel(env, req.method === "POST" ? (await req.json().catch(() => null)) ?? {} : null);
    return datos(r, r.error ? 400 : 200);
  }
  if (ruta === "bot" && req.method === "GET") return datos(await estadoDelBot(env));
  if (ruta === "bot" && req.method === "POST") return datos(await prender(env, (await req.json().catch(() => null))?.activo));
  if (ruta === "bot/conectar" && req.method === "POST") {
    try { return datos(await conectar(env)); } catch (e) { if (!e.status) throw e; return datos({ error: e.message }, e.status); }
  }
  if (ruta === "responder" && req.method === "POST") {
    const x = await req.json().catch(() => null);
    try { await responder(env, usuario(x?.cuenta), x?.texto); return datos({ ok: true }); }
    catch (e) { if (!e.status) throw e; return datos({ error: e.message }, e.status); }
  }

  // Publicaciones de @deploy.uy: se cargan acá y salen a su hora solo si están aprobadas.
  if (ruta === "publicaciones" && req.method === "GET") return datos(await listaDePublicaciones(env));
  if (ruta === "pieza" || ruta === "publicacion" || ruta.startsWith("publicacion/")) try {
    if (ruta === "pieza" && req.method === "POST") return datos(await subirPieza(req, env));
    if (ruta === "publicacion" && req.method === "POST") return datos(await guardarPublicacion(env, await req.json().catch(() => null)));
    if (ruta.startsWith("publicacion/") && req.method === "DELETE") { await borrarPublicacion(env, ruta.slice(12)); return datos({ ok: true }); }
  } catch (e) { if (!e.status) throw e; return datos({ error: e.message }, e.status); }

  // Nombre, logo y últimas fotos públicas de una tienda, para no subirlas a mano.
  if (ruta === "traer" && req.method === "POST") {
    const cuenta = usuario((await req.json().catch(() => null))?.cuenta);
    if (!cuenta) return datos({ error: "Ese usuario de Instagram no es válido." }, 400);
    const g = await leer(env, TRAIDAS), ya = vigente(g, cuenta);
    if (ya) return datos(paraElPanel(cuenta, ya));
    if (!env.APIFY_TOKEN) return datos({ error: "Falta conectar Apify en Cloudflare. Mientras tanto, subí las fotos a mano." }, 503);
    const uso = anotarUso(g), json = { httpMetadata: { contentType: "application/json" } };
    if (!uso) return datos({ error: "Llegaste al tope de tiendas por hoy. Subí las fotos a mano." }, 429);
    // Se anota antes de pedir: si algo falla después, igual cuenta.
    await env.R2.put(TRAIDAS, JSON.stringify(uso), json);
    try {
      const perfil = await leerPerfil(cuenta, env.APIFY_TOKEN);
      await env.R2.put(TRAIDAS, JSON.stringify(sumarPerfil(uso, cuenta, perfil)), json);
      return datos(paraElPanel(cuenta, perfil));
    } catch (e) {
      if (!e.status) throw e;
      console.error("traer", e.status, e.message);
      return datos({ error: e.message }, e.status);
    }
  }

  // Una de esas fotos. Se pide por número: el servidor nunca abre una dirección que mande el navegador.
  const t = ruta.match(/^traida\/([a-z0-9._]{1,30})\/(logo|\d{1,2})$/);
  if (t && req.method === "GET") {
    const r = vigente(await leer(env, TRAIDAS), t[1]), u = t[2] === "logo" ? r?.logo : r?.fotos[t[2]]?.u;
    if (!u) return datos({ error: "Esa foto ya no está. Traé la tienda de nuevo." }, 404);
    const f = await fetch(u, { redirect: "error", signal: AbortSignal.timeout(20000) }).catch(() => null);
    const b = f?.ok && Number(f.headers.get("Content-Length")) < 25e6 ? await f.arrayBuffer() : null, tipo = b?.byteLength > 12 && tipoDeFoto(b);
    if (!tipo) return datos({ error: "Instagram no entregó esa foto." }, 502);
    const cabeceras = { ...FIJAS, "Cache-Control": "private, max-age=86400" };
    // Vienen de hasta 4096 px. Si no se puede achicar, va la original y la achica el teléfono.
    try {
      const chica = await env.IMAGES.input(new Blob([b]).stream()).transform({ width: 1080, fit: "scale-down" }).output({ format: "image/webp" });
      return new Response(chica.response().body, { headers: { ...cabeceras, "Content-Type": "image/webp" } });
    } catch (e) {
      console.error("traida", e.code, e.message);
      return new Response(b, { headers: { ...cabeceras, "Content-Type": tipo[1] } });
    }
  }

  // Los mensajes del embudo llevan precio: viven en el almacén privado, no en el código.
  if (ruta === "embudo" && req.method === "GET") return datos((await leer(env, "crm/embudo.json")) ?? {});

  // Lectura de los chats, cuenta por cuenta. Nombra tiendas: también vive solo en el almacén privado.
  if (ruta === "analisis" && req.method === "GET") return datos((await leer(env, "crm/analisis.json")) ?? {});

  if (ruta === "embudo" && req.method === "POST") {
    const x = await req.json().catch(() => null);
    const o = await env.R2.get("crm/embudo.json");
    const nuevo = o && editarEmbudo(await o.json(), x);
    if (!nuevo) return datos({ error: "El mensaje no puede quedar vacío ni pasar de 2000 letras." }, 400);
    const ok = await env.R2.put("crm/embudo.json", JSON.stringify(nuevo), { httpMetadata: { contentType: "application/json" }, onlyIf: { etagMatches: o.etag } });
    if (!ok) return datos({ error: "Se guardó otro cambio al mismo tiempo. Probá otra vez." }, 409);
    return datos(nuevo);
  }

  if (ruta === "clientes" && req.method === "GET") return datos(Object.values((await leer(env, CLIENTES)) ?? {}));

  if (ruta === "cliente" && req.method === "POST") {
    const x = await req.json().catch(() => null);
    const id = String(x?.id ?? "");
    if (!/^[a-z0-9._-]{1,40}$/.test(id)) return datos({ error: "Cliente no válido." }, 400);
    const o = await env.R2.get(CLIENTES);
    const todos = o ? await o.json() : {};
    todos[id] = cliente(Object.hasOwn(todos, id) ? todos[id] : null, { ...x, id });
    if (!todos[id].nombre) return datos({ error: "Falta el nombre." }, 400);
    const ok = await env.R2.put(CLIENTES, JSON.stringify(todos), { httpMetadata: { contentType: "application/json" }, onlyIf: o ? { etagMatches: o.etag } : undefined });
    if (!ok) return datos({ error: "Se guardó otro cambio al mismo tiempo. Probá otra vez." }, 409);
    return datos(todos[id]);
  }

  if (ruta === "foto" && req.method === "POST") {
    const id = url.searchParams.get("id") ?? "";
    if (!idValido(id)) return datos({ error: "Demo no válida." }, 400);
    if (Number(req.headers.get("Content-Length")) > 4e6) return datos({ error: "La foto pesa demasiado." }, 413);
    const b = await req.arrayBuffer();
    const t = b.byteLength > 12 && b.byteLength <= 4e6 && tipoDeFoto(b);
    if (!t) return datos({ error: "Ese archivo no es una foto válida." }, 400);
    const nombre = nombreNuevo(id, t[0]);
    await env.R2.put(`f/${nombre}`, b, { httpMetadata: { contentType: t[1] } });
    return datos({ foto: nombre });
  }

  // Video de portada: llega ya achicado y sin sonido desde el teléfono.
  if (ruta === "video" && req.method === "POST") {
    const id = url.searchParams.get("id") ?? "";
    if (!idValido(id)) return datos({ error: "Demo no válida." }, 400);
    if (Number(req.headers.get("Content-Length")) > PESO_VIDEO) return datos({ error: "El video pesa demasiado. Probá con uno más corto." }, 413);
    const b = await req.arrayBuffer();
    if (b.byteLength > PESO_VIDEO) return datos({ error: "El video pesa demasiado. Probá con uno más corto." }, 413);
    const t = b.byteLength > 12 && tipoDeVideo(b);
    if (!t) return datos({ error: "Ese archivo no es un video válido." }, 400);
    const nombre = nombreNuevo(id, t[0]);
    await env.R2.put(`f/${nombre}`, b, { httpMetadata: { contentType: t[1] } });
    return datos({ video: nombre });
  }

  // Devuelve la foto sin fondo; el teléfono la termina de preparar y la sube como cualquier otra.
  if (ruta === "recorte" && req.method === "POST") {
    if (Number(req.headers.get("Content-Length")) > 4e6) return datos({ error: "La foto pesa demasiado." }, 413);
    const b = await req.arrayBuffer();
    if (!(b.byteLength > 12 && b.byteLength <= 4e6 && tipoDeFoto(b))) return datos({ error: "Ese archivo no es una foto válida." }, 400);
    try {
      const r = await insistir(() => env.IMAGES.input(new Blob([b]).stream()).transform({ segment: "foreground" }).output({ format: "image/webp" }), (e) => e.code === 9422);
      return new Response(r.response().body, { headers: { ...FIJAS, "Content-Type": "image/webp", "Cache-Control": "no-store" } });
    } catch (e) {
      console.error("recorte", e.code, e.message);
      return e.code === 9422 ? datos({ error: "Se usaron los 5.000 recortes gratis del mes. La foto queda con fondo." }, 429) : datos({ error: e.code === 9529 ? "El quitafondos está ocupado. Probá de nuevo en un minuto." : "No pude quitar el fondo de esa foto." }, 502);
    }
  }

  // Foto con escena de revista. El teléfono manda la foto de hasta 504 px (el modelo pide menos de 512) y decide si usa el resultado.
  if (ruta === "escena" && req.method === "POST") {
    if (Number(req.headers.get("Content-Length")) > 4e5) return datos({ error: "La foto pesa demasiado." }, 413);
    const b = await req.arrayBuffer(), t = b.byteLength > 12 && b.byteLength <= 4e5 && tipoDeFoto(b);
    if (!t) return datos({ error: "Ese archivo no es una foto válida." }, 400);
    if (!env.AI) return datos({ error: "La IA de fotos todavía no está activada." }, 503);
    const q = url.searchParams, pedido = { con: q.get("con"), n: Number(q.get("n")), zona: q.get("zona"), quien: q.get("quien") }, dia = new Date().toISOString().slice(0, 10);
    const uso = await cambiarArchivo(env, USO_ESCENAS, (u) => { const [van, c] = u.dia === dia ? [u.n, u.c ?? 0] : [0, 0]; return van >= TOPE_ESCENAS ? null : { nuevo: { dia, n: van + 1, c: pedido.con === "catalogo" ? c + 1 : c } }; });
    if (!uso) return datos({ error: `Ya usaste las ${TOPE_ESCENAS} fotos con IA de hoy. Se renuevan a las 21:00.` }, 429);
    try {
      const foto = await hacerEscena(env, b, t[1], pedido, pedido.con === "catalogo" && uso.nuevo.c <= TOPE_CATALOGO ? MODELO_CATALOGO : MODELO_ESCENA);
      return new Response(foto, { headers: { ...FIJAS, "Content-Type": foto[0] === 0x89 ? "image/png" : "image/jpeg", "Cache-Control": "no-store", "X-Quedan": String(TOPE_ESCENAS - uso.nuevo.n) } });
    } catch (e) {
      console.error("escena", e.message);
      return datos({ error: "La IA no pudo hacer esa foto. Probá de nuevo en un minuto." }, 502);
    }
  }

  // Nombre sugerido y ubicación del producto en la foto. El teléfono manda la foto ya achicada.
  if ((ruta === "nombre" || ruta === "ubicar") && req.method === "POST") {
    const esNombre = ruta === "nombre";
    if (Number(req.headers.get("Content-Length")) > 4e5) return datos({ error: "La foto pesa demasiado." }, 413);
    const b = await req.arrayBuffer();
    if (!(b.byteLength > 12 && b.byteLength <= 4e5 && tipoDeFoto(b))) return datos({ error: "Ese archivo no es una foto válida." }, 400);
    if (!env.AI) return datos({ error: "La lectura de fotos todavía no está activada." }, 503);
    const hoy = new Date().toISOString().slice(0, 10), o = await env.R2.get(USO), uso = o ? await o.json() : {}, n = uso.dia === hoy ? uso.n : 0;
    if (n >= TOPE) return datos({ error: esNombre ? "Se llegó al tope gratis de nombres por hoy. Escribilos a mano." : "Se llegó al tope gratis de fotos por hoy. Recortá a mano." }, 429);
    await env.R2.put(USO, JSON.stringify({ dia: hoy, n: n + 1 }), { httpMetadata: { contentType: "application/json" } });
    try {
      const foto = `data:${tipoDeFoto(b)[1]};base64,${btoa(new Uint8Array(b).reduce((s, x) => s + String.fromCharCode(x), ""))}`;
      const r = await insistir(() => env.AI.run(MODELO, (esNombre ? consulta : consultaCajas)(foto)));
      if (!esNombre) return datos({ cajas: entenderCajas(r) });
      const x = entender(r);
      return x ? datos(x) : datos({ error: "No reconocí el producto de esa foto. Escribí el nombre." }, 422);
    } catch (e) {
      console.error(ruta, e.message);
      return datos({ error: esNombre ? "No pude leer esa foto. Escribí el nombre." : "No pude ubicar el producto en esa foto." }, 502);
    }
  }

  if (ruta === "texto" && req.method === "POST") {
    const t = (await req.text()).slice(0, 3000);
    return datos({ precio: precioDe(t), talles: tallesDe(t) });
  }

  if (ruta === "demo" && req.method === "POST") {
    const entrada = await req.json().catch(() => null);
    const r = limpiar(entrada);
    if (r.error) return datos(r, 400);
    // Mismo borrador enviado dos veces (doble toque o mala señal): actualiza la demo que ya se creó en vez de duplicarla.
    const editando = entrada.slug ? await demoDe(env, String(entrada.slug)) : ((await todas(env)).find((d) => d.id === r.demo.id) ?? null);
    if (entrada.slug && (!editando || editando.id !== r.demo.id)) return datos({ error: "Esa demo ya no existe." }, 404);
    let slug = editando?.slug;
    if (!slug) {
      const base = hacerSlug(r.demo.nombre) || "tienda";
      for (let i = 1; i < 30 && !slug; i++) {
        const s = i === 1 ? base : `${base}-${i}`;
        if (slugLibre(s) && !(await env.R2.head(demoKey(s)))) slug = s;
      }
      if (!slug) return datos({ error: "No encontré un link libre para ese nombre." }, 409);
    }
    const demo = { ...r.demo, slug, creada: editando?.creada ?? Date.now(), vence: editando?.vence ?? nuevoVencimiento() };
    await env.R2.put(demoKey(slug), JSON.stringify(demo), { httpMetadata: { contentType: "application/json" } });
    return datos({ slug, link: `${SITIO}/${slug}` });
  }

  // Casa Lima: solo los cambios sobre la original. Sin cambios, vuelve a ser la original.
  if (ruta === "lima" && req.method === "POST") {
    const d = await leer(env, demoKey(LIMA)), x = await req.json().catch(() => null);
    if (!d) return datos({ error: "No encontré Casa Lima." }, 404);
    if (!x || typeof x.cambios !== "object") return datos({ error: "No llegaron los cambios. Probá de nuevo." }, 400);
    const cambios = limpiarCambios(d.id, x.cambios);
    await env.R2.put(demoKey(LIMA), JSON.stringify({ ...d, cambios }), { httpMetadata: { contentType: "application/json" } });
    return datos({ cambios });
  }

  const m = ruta.match(/^demo\/([a-z0-9-]+)(\/renovar)?$/);
  const original = ruta.match(/^demo\/([a-z0-9-]+)\/original$/)?.[1];
  if (original && req.method === "POST") {
    if (!muestra(original)) return datos({ error: "Esa demo no tiene una versión original." }, 404);
    await env.R2.delete(demoKey(original)); // las fotos subidas quedan sin uso y las borra la limpieza diaria
    return datos({ ok: true });
  }
  if (m && slugValido(m[1])) {
    if (muestra(m[1]) && req.method === "DELETE") return datos({ error: "La manda el bot: no se puede borrar." }, 409);
    const d = await leer(env, demoKey(m[1]));
    if (!d) return datos({ error: "Esa demo ya no existe." }, 404);
    if (m[2] && req.method === "POST") {
      d.vence = Math.max(d.vence, nuevoVencimiento()); // una genérica no vence: renovar no la acorta
      await env.R2.put(demoKey(d.slug), JSON.stringify(d), { httpMetadata: { contentType: "application/json" } });
      return datos({ vence: d.vence });
    }
    if (!m[2] && req.method === "DELETE") {
      await borrarDemo(env, d.slug, d.id);
      return datos({ ok: true });
    }
  }
  return datos({ error: "No existe." }, 404);
}

/** Los videos se piden por partes: el iPhone no los reproduce si el servidor no sabe responder así. */
async function video(req, env, clave) {
  const h = await env.R2.head(clave);
  if (!h) return new Response("No existe", { status: 404 });
  const cabeceras = { ...FIJAS, "Content-Type": h.httpMetadata.contentType, "Cache-Control": "public, max-age=1296000, immutable", "Access-Control-Allow-Origin": "*", "Accept-Ranges": "bytes", ETag: h.httpEtag };
  const p = req.headers.get("Range")?.match(/^bytes=(\d+)-(\d*)$/), desde = p ? Number(p[1]) : 0, hasta = Math.min(p?.[2] ? Number(p[2]) : Infinity, h.size - 1);
  if (p && (desde >= h.size || hasta < desde)) return new Response(null, { status: 416, headers: { ...cabeceras, "Content-Range": `bytes */${h.size}` } });
  const largo = hasta - desde + 1;
  if (p) Object.assign(cabeceras, { "Content-Range": `bytes ${desde}-${hasta}/${h.size}` });
  cabeceras["Content-Length"] = String(largo);
  const o = req.method === "HEAD" ? null : await env.R2.get(clave, p ? { range: { offset: desde, length: largo } } : undefined);
  return new Response(o?.body ?? null, { status: p ? 206 : 200, headers: cabeceras });
}

const servicio = {
  async fetch(req, entorno) {
    const env = { ...entorno, R2: firme(entorno.R2) };
    const url = new URL(req.url);
    const { pathname: ruta, origin } = url;
    const html = paginaHtml(env.ACTIVOS);
    const lee = req.method === "GET" || req.method === "HEAD";

    if (ruta === "/panel" || ruta.startsWith("/panel/")) {
      const local = env.DEV_SIN_LOGIN === "1" && url.hostname === "localhost";
      if (!local && !(await verificar(req.headers.get("Cf-Access-Jwt-Assertion"), env.ACCESS_TEAM, env.ACCESS_AUD))) return html(avisoHtml("Entrada privada", "Ingresá con tu correo para usar el panel.", origin, env.ACTIVOS), origin, 403, true);
      if (ruta.startsWith("/panel/api/")) return api(req, env, url).catch((e) => {
        console.error(ruta, e.message);
        return datos({ error: "El servidor no respondió. Lo que cargaste sigue guardado: tocá de nuevo." }, 503);
      });
      if (ruta === "/panel/avisos.js") return new Response(oyente(`${env.ACTIVOS}/icono-192.png`), { headers: { ...FIJAS, "Content-Type": "text/javascript; charset=utf-8", "Cache-Control": "no-cache", "Service-Worker-Allowed": "/panel" } });
      return lee ? html(panelHtml(origin, env.ACTIVOS), origin, 200, true) : new Response(null, { status: 405 });
    }

    if (ruta === "/mcp") {
      const local = env.DEV_SIN_LOGIN === "1" && url.hostname === "localhost";
      if (!local && !(await verificar(req.headers.get("Cf-Access-Jwt-Assertion"), env.ACCESS_TEAM, env.ACCESS_AUD_MCP ?? AUD_MCP))) return new Response(null, { status: 403 });
      return mcp(req, env);
    }

    if (ruta.startsWith("/p/") && lee) return NOMBRE.test(ruta.slice(3)) ? video(req, env, ruta.slice(1)) : new Response("No existe", { status: 404 });

    if (ruta === "/ig") return avisoDeInstagram(req, env, url).catch((e) => { console.error("ig", e.message); return new Response(null, { status: 500 }); });

    if (ruta.startsWith("/v/") && req.method === "POST") {
      const slug = MUDADAS[ruta.slice(3)] ?? ruta.slice(3);
      if (!deMeta(req) && slugValido(slug) && (muestra(slug) || (await env.R2.head(demoKey(slug))))) {
        const v = sumarVisita(await leer(env, `v/${slug}.json`), req.headers.get("User-Agent"), { yo: url.searchParams.has("yo"), panel: url.searchParams.has("panel") });
        // Tope: nadie puede usar el contador para generar escrituras sin fin.
        if (v.t <= 1000) await env.R2.put(`v/${slug}.json`, JSON.stringify(v)).catch(() => {});
      }
      return new Response(null, { status: 204 });
    }
    if (!lee) return new Response(null, { status: 405 });

    // Ícono del dominio: es el que muestra el conector del CRM en el chat.
    if (ruta === "/favicon.ico") return Response.redirect(`${env.ACTIVOS}/icono-192.png`, 302);

    if (ruta.startsWith("/f/")) {
      const deMuestra = fotoDeMuestra(ruta.slice(3));
      // Con permiso de lectura entre sitios: tienda.js lee el color de la foto y sin esto el navegador corta la redirección.
      if (deMuestra) return new Response(null, { status: 301, headers: { Location: `${env.ACTIVOS}/${deMuestra}`, "Access-Control-Allow-Origin": "*" } });
      if (/^\/f\/[a-f0-9]{16}\/[a-f0-9]{12}\.(mp4|webm)$/.test(ruta)) return video(req, env, ruta.slice(1));
      const o = /^\/f\/[a-f0-9]{16}\/[a-f0-9]{12}\.(webp|jpg)$/.test(ruta) && (await env.R2.get(ruta.slice(1)));
      if (!o) return new Response("No existe", { status: 404 });
      return new Response(o.body, { headers: { ...FIJAS, "Content-Type": o.httpMetadata.contentType, "Cache-Control": "public, max-age=1296000, immutable", "Access-Control-Allow-Origin": "*", ETag: o.httpEtag } });
    }

    // Lo que se editó de Casa Lima. Va como código para que la tienda lo tenga antes de dibujarse; si algo falla, queda la original.
    if (ruta === `/d/${LIMA}/cambios.js`) {
      const p = (await leer(env, demoKey(LIMA)).catch(() => null))?.cambios ?? {};
      const publico = Object.fromEntries(Object.entries(p).map(([k, { original, ...c }]) => [k, c]));
      const js = JSON.stringify({ base: `${origin}/f/`, p: publico }).replace(/</g, "\\u003c");
      return new Response(`window.LIMA=${js};`, { headers: { ...FIJAS, "Content-Type": "text/javascript; charset=utf-8", "Cache-Control": "no-cache" } });
    }

    const m = ruta.match(/^\/d\/([a-z0-9-]+)(\/panel)?\/?$/);
    if (m && Object.hasOwn(MUDADAS, m[1])) return Response.redirect(`${SITIO}/${MUDADAS[m[1]]}${m[2] ?? ""}`, 302);
    if (m && slugValido(m[1])) {
      const d = await demoDe(env, m[1]);
      if (d?.fija) return Response.redirect(`${SITIO}/${d.slug}${m[2] ?? ""}`, 302);
      if (d && !vencida(d)) return html((m[2] ? gestionHtml : d.modelo === "probador" ? probadorHtml : tiendaHtml)(conPromos(d), origin, env.ACTIVOS), origin);
      return html(avisoHtml(d ? "Esta demo venció" : "No encontramos esta demo", d ? "Escribinos y la volvemos a activar." : "Revisá que el link esté completo, o escribinos.", origin, env.ACTIVOS, true), origin, d ? 410 : 404);
    }
    if (ruta === "/") return Response.redirect("https://deployuy.com/", 302);
    return html(avisoHtml("Página no encontrada", "Revisá que el link esté completo.", origin, env.ACTIVOS, true), origin, 404);
  },

  /** Cada minuto: respuestas del bot, comentarios con TIENDA y publicaciones aprobadas. Todos los días: borra las demos vencidas hace más de 30 días y las fotos que quedaron sin demo. */
  async scheduled(evento, entorno) {
    const env = { ...entorno, R2: firme(entorno.R2) };
    if (evento.cron === "* * * * *") return Promise.all([atender(env), suscribirVisto(env).catch((e) => console.error("visto", e.message)), revisarComentarios(env).catch((e) => console.error("comentarios", e.message)), publicar(env).catch((e) => console.error("publicar", e.message)), avisosDelMinuto(env).catch((e) => console.error("aviso", e.message))]);
    const usadas = new Set();
    for (const d of await todas(env)) {
      if (paraBorrar(d)) await borrarDemo(env, d.slug, d.id);
      else usadas.add(d.id);
    }
    const viejas = (await listar(env, "f/")).filter((o) => !usadas.has(o.key.split("/")[1]) && Date.now() - o.uploaded.getTime() > 8 * 86400000).map((o) => o.key);
    viejas.push(...(await piezasSinUso(env, await listar(env, "p/"))));
    for (let i = 0; i < viejas.length; i += 900) await env.R2.delete(viejas.slice(i, i + 900));
  },
};

export default servicio;
