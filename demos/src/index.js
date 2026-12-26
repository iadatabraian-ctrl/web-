import cuerpo from "./fuentes/archivo-cuerpo.woff2";
import medio from "./fuentes/archivo-texto.woff2";
import titulo from "./fuentes/archivo-titulo.woff2";
import gestionJs from "./cliente/gestion.js";
import panelCss from "./cliente/panel.css";
import panelJs from "./cliente/panel.js";
import tiendaCss from "./cliente/tienda.css";
import tiendaJs from "./cliente/tienda.js";
import { verificar } from "./access.js";
import { hacerSlug, idValido, limpiar, nuevoVencimiento, paraBorrar, SITIO, slugLibre, slugValido, vencida } from "./datos.js";
import { avisoHtml, gestionHtml, panelHtml, tiendaHtml } from "./paginas.js";

/* Rutas:
   /d/<slug>          tienda de demostración (se ve como deployuy.com/demo/<slug>)
   /d/<slug>/panel    panel de ejemplo de esa tienda, sin datos en el servidor
   /f/<id>/<foto>     fotos · /a/<archivo> estilos, código y letras · /v/<slug> cuenta una visita
   /panel             panel privado para crear demos (Cloudflare Access) */

const TEXTO = { "tienda.css": [tiendaCss, "text/css"], "panel.css": [panelCss, "text/css"], "tienda.js": [tiendaJs, "text/javascript"], "gestion.js": [gestionJs, "text/javascript"], "panel.js": [panelJs, "text/javascript"], "titulo.woff2": [titulo, "font/woff2"], "medio.woff2": [medio, "font/woff2"], "cuerpo.woff2": [cuerpo, "font/woff2"] };

/** Versión de los archivos según su contenido: el teléfono los guarda y solo vuelve a pedirlos si cambian. */
let version;
async function laVersion() {
  if (version) return version;
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(tiendaCss + tiendaJs + gestionJs + panelCss + panelJs));
  return (version = [...new Uint8Array(h)].slice(0, 5).map((b) => b.toString(16).padStart(2, "0")).join(""));
}

const FIJAS = { "X-Content-Type-Options": "nosniff", "Referrer-Policy": "strict-origin-when-cross-origin", "X-Robots-Tag": "noindex, nofollow" };
const html = (cuerpo, origen, status = 200, privada = false) =>
  new Response(cuerpo, {
    status,
    headers: {
      ...FIJAS,
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": privada ? "no-store" : "public, max-age=0, must-revalidate",
      "Content-Security-Policy": `default-src 'none'; script-src ${origen}; style-src ${origen} 'unsafe-inline'; font-src ${origen}; img-src ${origen} data: blob:; connect-src ${origen}; base-uri 'none'; form-action 'none'; frame-ancestors 'self'`,
    },
  });
const datos = (v, status = 200) => Response.json(v, { status, headers: { ...FIJAS, "Cache-Control": "no-store" } });

const leer = async (env, clave) => (await env.R2.get(clave))?.json() ?? null;
const demoKey = (slug) => `d/${slug}.json`;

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

async function api(req, env, url) {
  const ruta = url.pathname.slice("/panel/api/".length);
  // Solo la propia página puede escribir: un sitio ajeno no puede mandar este encabezado sin permiso.
  if (req.method !== "GET" && (req.headers.get("X-Panel") !== "1" || req.headers.get("Origin") !== url.origin)) return datos({ error: "Pedido no permitido." }, 403);

  if (ruta === "demos" && req.method === "GET") {
    const lista = await Promise.all((await todas(env)).map(async (d) => ({ ...d, visitas: await leer(env, `v/${d.slug}.json`) })));
    return datos(lista.sort((a, b) => b.creada - a.creada));
  }

  if (ruta === "foto" && req.method === "POST") {
    const id = url.searchParams.get("id") ?? "";
    if (!idValido(id)) return datos({ error: "Demo no válida." }, 400);
    if (Number(req.headers.get("Content-Length")) > 4e6) return datos({ error: "La foto pesa demasiado." }, 413);
    const b = await req.arrayBuffer();
    const t = b.byteLength > 12 && b.byteLength <= 4e6 && tipoDeFoto(b);
    if (!t) return datos({ error: "Ese archivo no es una foto válida." }, 400);
    const nombre = `${id}/${[...crypto.getRandomValues(new Uint8Array(6))].map((x) => x.toString(16).padStart(2, "0")).join("")}.${t[0]}`;
    await env.R2.put(`f/${nombre}`, b, { httpMetadata: { contentType: t[1] } });
    return datos({ foto: nombre });
  }

  if (ruta === "demo" && req.method === "POST") {
    const entrada = await req.json().catch(() => null);
    const r = limpiar(entrada);
    if (r.error) return datos(r, 400);
    // Mismo borrador enviado dos veces (doble toque o mala señal): actualiza la demo que ya se creó en vez de duplicarla.
    const editando = entrada.slug ? await leer(env, demoKey(String(entrada.slug))) : ((await todas(env)).find((d) => d.id === r.demo.id) ?? null);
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

  const m = ruta.match(/^demo\/([a-z0-9-]+)(\/renovar)?$/);
  if (m && slugValido(m[1])) {
    const d = await leer(env, demoKey(m[1]));
    if (!d) return datos({ error: "Esa demo ya no existe." }, 404);
    if (m[2] && req.method === "POST") {
      d.vence = nuevoVencimiento();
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

const servicio = {
  async fetch(req, env) {
    const url = new URL(req.url);
    const { pathname: ruta, origin } = url;
    const lee = req.method === "GET" || req.method === "HEAD";

    if (ruta === "/panel" || ruta.startsWith("/panel/")) {
      const local = env.DEV_SIN_LOGIN === "1" && url.hostname === "localhost";
      if (!local && !(await verificar(req.headers.get("Cf-Access-Jwt-Assertion"), env.ACCESS_TEAM, env.ACCESS_AUD))) return html(avisoHtml("Entrada privada", "Ingresá con tu correo para usar el panel.", origin, await laVersion()), origin, 403, true);
      if (ruta.startsWith("/panel/api/")) return api(req, env, url);
      return lee ? html(panelHtml(origin, await laVersion()), origin, 200, true) : new Response(null, { status: 405 });
    }

    if (ruta.startsWith("/v/") && req.method === "POST") {
      const slug = ruta.slice(3);
      if (slugValido(slug) && (await env.R2.head(demoKey(slug)))) {
        const v = (await leer(env, `v/${slug}.json`)) ?? { n: 0 };
        // Tope: nadie puede usar el contador para generar escrituras sin fin.
        if (v.n < 500) await env.R2.put(`v/${slug}.json`, JSON.stringify({ n: v.n + 1, ultima: Date.now() })).catch(() => {});
      }
      return new Response(null, { status: 204 });
    }
    if (!lee) return new Response(null, { status: 405 });

    if (ruta.startsWith("/a/")) {
      const a = TEXTO[ruta.slice(3)];
      if (!a) return new Response("No existe", { status: 404 });
      return new Response(a[0], { headers: { ...FIJAS, "Content-Type": a[1].startsWith("text") ? `${a[1]}; charset=utf-8` : a[1], "Cache-Control": "public, max-age=31536000, immutable", "Access-Control-Allow-Origin": "*" } });
    }

    if (ruta.startsWith("/f/")) {
      const o = /^\/f\/[a-f0-9]{16}\/[a-f0-9]{12}\.(webp|jpg)$/.test(ruta) && (await env.R2.get(ruta.slice(1)));
      if (!o) return new Response("No existe", { status: 404 });
      return new Response(o.body, { headers: { ...FIJAS, "Content-Type": o.httpMetadata.contentType, "Cache-Control": "public, max-age=1296000, immutable", ETag: o.httpEtag } });
    }

    const m = ruta.match(/^\/d\/([a-z0-9-]+)(\/panel)?\/?$/);
    if (m && slugValido(m[1])) {
      const d = await leer(env, demoKey(m[1]));
      if (d && !vencida(d)) return html((m[2] ? gestionHtml : tiendaHtml)(d, origin, await laVersion()), origin);
      return html(avisoHtml(d ? "Esta demo venció" : "No encontramos esta demo", d ? "Escribinos y la volvemos a activar." : "Revisá que el link esté completo, o escribinos.", origin, await laVersion(), true), origin, d ? 410 : 404);
    }
    if (ruta === "/") return Response.redirect("https://deployuy.com/", 302);
    return html(avisoHtml("Página no encontrada", "Revisá que el link esté completo.", origin, await laVersion(), true), origin, 404);
  },

  /** Todos los días: borra las demos vencidas hace más de 30 días y las fotos que quedaron sin demo. */
  async scheduled(_evento, env) {
    const usadas = new Set();
    for (const d of await todas(env)) {
      if (paraBorrar(d)) await borrarDemo(env, d.slug, d.id);
      else usadas.add(d.id);
    }
    const viejas = (await listar(env, "f/")).filter((o) => !usadas.has(o.key.split("/")[1]) && Date.now() - o.uploaded.getTime() > 8 * 86400000).map((o) => o.key);
    for (let i = 0; i < viejas.length; i += 900) await env.R2.delete(viejas.slice(i, i + 900));
  },
};

export default servicio;
