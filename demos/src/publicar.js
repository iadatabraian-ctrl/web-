/* Publicaciones de @deploy.uy: se cargan y aprueban en el panel, y salen solas a su hora por la vía oficial (API de publicación de Instagram).
   Nada sale sin el toque en Aprobar. Estado en R2 privado: crm/publicaciones.json. Archivos en p/, con un nombre imposible de adivinar: Instagram los baja de /p/<archivo>.
   Permiso que necesita IG_TOKEN, además de los del bot: instagram_content_publish. */
import { avisarYa } from "./avisos.js";
import { cambiarArchivo, conexion, instagram } from "./bot.js";

const ARCHIVO = "crm/publicaciones.json", DESDE = "https://demos.deployuy.com/p/", MIN = 60000;
export const NOMBRE = /^[a-f0-9]{32}\.(jpg|mp4)$/, PESO = { jpg: 8e6, mp4: 60e6 };
/** Si no pudo salir en este rato, no sale tarde y de sorpresa: avisa. */
export const TARDE = 3 * 3600000;
const TOPE_SALIDA = 20 * MIN, TURNO = 1.5 * MIN;
const falla = (m, status = 400) => Object.assign(new Error(m), { status });
const leer = async (env) => (await (await env.R2.get(ARCHIVO))?.json()) ?? {};

/** De lo que manda el panel, solo lo válido. Un video es un reel; una foto, una publicación; varias, un carrusel. */
export function limpiarPublicacion(x, ahora = Date.now()) {
  const archivos = Array.isArray(x?.archivos) ? x.archivos : [], videos = archivos.filter((a) => String(a).endsWith(".mp4")).length;
  if (!archivos.length) throw falla("Falta la foto o el video.");
  if (!archivos.every((a) => NOMBRE.test(a)) || new Set(archivos).size !== archivos.length) throw falla("Uno de los archivos no es válido.");
  if (videos && archivos.length > 1) throw falla("El reel lleva un solo video.");
  if (archivos.length > 10) throw falla("Un carrusel lleva hasta 10 fotos.");
  const texto = String(x.texto ?? "").trim(), fecha = Number(x.fecha);
  if (texto.length > 2200) throw falla("El texto pasa de 2.200 letras.");
  if ((texto.match(/#[\p{L}\p{N}_]+/gu) ?? []).length > 30) throw falla("Instagram acepta hasta 30 hashtags.");
  if ((texto.match(/@[\w.]+/g) ?? []).length > 20) throw falla("Instagram acepta hasta 20 menciones.");
  if (!Number.isFinite(fecha)) throw falla("Falta el día y la hora.");
  if (x.aprobar === true && fecha < ahora - 5 * MIN) throw falla("Esa hora ya pasó. Elegí otra.");
  const portada = videos && /\.jpg$/.test(x.portada ?? "") && NOMBRE.test(x.portada) ? x.portada : "";
  return { tipo: videos ? "reel" : archivos.length > 1 ? "carrusel" : "foto", archivos, portada, texto, fecha, estado: x.aprobar === true ? "aprobada" : "borrador" };
}

export const listaDePublicaciones = async (env) => ({ lista: Object.values(await leer(env)).map(({ cont, hijos, turno, intentos, desde, ...p }) => p), conectado: !!(await conexion(env)) });

export async function guardarPublicacion(env, x) {
  const nueva = limpiarPublicacion(x), id = x.id ? String(x.id) : crypto.randomUUID();
  const hay = await Promise.all([...nueva.archivos, nueva.portada].filter(Boolean).map((a) => env.R2.head(`p/${a}`)));
  if (hay.some((h) => !h)) throw falla("Uno de los archivos ya no está. Subilo de nuevo.");
  const r = await cambiarArchivo(env, ARCHIVO, (todos) => {
    const antes = Object.hasOwn(todos, id) ? todos[id] : null;
    if (x.id ? !antes : Object.keys(todos).length >= 500) return null;
    if (["saliendo", "publicada"].includes(antes?.estado)) return null;
    return { nuevo: { ...todos, [id]: { id, creada: antes?.creada ?? Date.now(), ...nueva } } };
  });
  if (!r) throw falla("Ya salió o está saliendo: no se puede cambiar.", 409);
  return r.nuevo[id];
}

/** La saca del panel. Lo que ya está en Instagram queda en Instagram. */
export async function borrarPublicacion(env, id) {
  let archivos = [];
  const r = await cambiarArchivo(env, ARCHIVO, (todos) => {
    if (!Object.hasOwn(todos, id) || todos[id].estado === "saliendo") return null;
    const { [id]: fuera, ...quedan } = todos; archivos = [...fuera.archivos, fuera.portada].filter(Boolean);
    return { nuevo: quedan };
  });
  if (!r) throw falla("Está saliendo o ya no existe.", 409);
  const usados = new Set(Object.values(r.nuevo).flatMap((p) => [...p.archivos, p.portada]));
  const sobran = archivos.filter((a) => !usados.has(a)).map((a) => `p/${a}`);
  if (sobran.length) await env.R2.delete(sobran);
}

export async function subirPieza(req, env) {
  if (Number(req.headers.get("Content-Length")) > PESO.mp4) throw falla("El video pesa más de 60 MB.", 413);
  const b = await req.arrayBuffer(), v = new Uint8Array(b, 0, Math.min(12, b.byteLength));
  const ext = v[0] === 0xff && v[1] === 0xd8 && v[2] === 0xff ? "jpg" : String.fromCharCode(...v.slice(4, 8)) === "ftyp" ? "mp4" : "";
  if (!ext) throw falla("Ese archivo no es una foto ni un video MP4.");
  if (b.byteLength > PESO[ext]) throw falla(ext === "jpg" ? "La foto pesa más de 8 MB." : "El video pesa más de 60 MB.", 413);
  const archivo = `${[...crypto.getRandomValues(new Uint8Array(16))].map((n) => n.toString(16).padStart(2, "0")).join("")}.${ext}`;
  await env.R2.put(`p/${archivo}`, b, { httpMetadata: { contentType: ext === "jpg" ? "image/jpeg" : "video/mp4" } });
  return { archivo };
}

/** Archivos subidos hace más de dos días que no quedaron en ninguna publicación. */
export async function piezasSinUso(env, objetos, ahora = Date.now()) {
  const usados = new Set(Object.values(await leer(env)).flatMap((p) => [...p.archivos, p.portada]));
  return objetos.filter((o) => !usados.has(o.key.slice(2)) && ahora - o.uploaded.getTime() > 2 * 86400000).map((o) => o.key);
}

const MOTIVOS = { 2207009: "Instagram no acepta la forma de esa foto.", 2207004: "La foto pesa demasiado para Instagram.", 2207010: "El texto es demasiado largo para Instagram.", 2207026: "Instagram no acepta el formato de ese video.", 2207052: "Instagram no pudo bajar el archivo.", 2207042: "Llegaste al tope de publicaciones por día de Instagram.", 2207050: "Instagram tiene la cuenta restringida. Entrá a la app y revisá los avisos.", 2207051: "Instagram frenó la publicación por sus límites de uso." };
function motivo(e) {
  if (e.claro) return e.message;
  if (MOTIVOS[e.sub]) return MOTIVOS[e.sub];
  if (e.codigo === 190) return "La clave de Instagram ya no sirve. Hay que cargar un IG_TOKEN nuevo.";
  if ([3, 10, 200].includes(e.codigo)) return "A la clave de Instagram le falta el permiso para publicar.";
  return `Instagram no aceptó la publicación (error ${e.sub ?? e.codigo ?? "sin detalle"}).`;
}
const clara = (m) => Object.assign(new Error(m), { claro: true });
/** Sin código es un corte de conexión: se repite en la próxima pasada. */
const pasajero = (e) => !e.claro && !MOTIVOS[e.sub] && (e.codigo === undefined || e.codigo === 9007 || e.pasajero);

const crear = async (env, ig, cuerpo) => (await instagram(env, `${ig}/media`, { method: "POST", body: JSON.stringify(cuerpo) })).id;
async function listo(env, cont) {
  const x = await instagram(env, `${cont}?fields=status_code,status`);
  if (x.status_code === "ERROR") { const sub = /\d{7}/.exec(x.status ?? "")?.[0]; throw clara(MOTIVOS[sub] ?? `Instagram no pudo preparar el archivo${sub ? ` (error ${sub})` : ""}.`); }
  if (x.status_code === "EXPIRED") throw clara("Instagram tardó demasiado en preparar el archivo.");
  return x.status_code;
}

/** Un paso por pasada: preparar, esperar a que Instagram termine y publicar. Devuelve lo que cambia en la ficha. */
async function avanzar(env, ig, p, anotar) {
  if (!p.cont) {
    if (p.tipo === "reel") return { cont: await crear(env, ig, { media_type: "REELS", video_url: DESDE + p.archivos[0], ...(p.portada && { cover_url: DESDE + p.portada }), caption: p.texto, share_to_feed: true }) };
    if (p.tipo === "foto") return { cont: await crear(env, ig, { image_url: DESDE + p.archivos[0], caption: p.texto }) };
    if (!p.hijos) return { hijos: await Promise.all(p.archivos.map((a) => crear(env, ig, { image_url: DESDE + a, is_carousel_item: true }))) };
    const van = await Promise.all(p.hijos.map((h) => listo(env, h)));
    return van.every((s) => s === "FINISHED") ? { cont: await crear(env, ig, { media_type: "CAROUSEL", children: p.hijos.join(","), caption: p.texto }) } : {};
  }
  const s = await listo(env, p.cont), salio = (link = "") => ({ estado: "publicada", salio: Date.now(), link });
  // Se cortó justo al publicar y había salido: se busca el link y no se repite.
  if (s === "PUBLISHED") return salio((await instagram(env, `${ig}/media?fields=permalink,timestamp&limit=5`).catch(() => null))?.data?.find((m) => Date.parse(m.timestamp) >= p.desde - MIN)?.permalink);
  if (s !== "FINISHED") return {};
  if ((p.intentos ?? 0) >= 2) throw clara("Instagram no confirmó la publicación. Mirá tu perfil antes de volver a aprobarla.");
  await anotar({ intentos: (p.intentos ?? 0) + 1 });
  const { id } = await instagram(env, `${ig}/media_publish`, { method: "POST", body: JSON.stringify({ creation_id: p.cont }) });
  return salio((await instagram(env, `${id}?fields=permalink`).catch(() => null))?.permalink);
}

/** Pasa una vez por minuto. Cada publicación se toma por turno: dos pasadas cruzadas no la sacan dos veces. */
export async function publicar(env, ahora = Date.now()) {
  const avisar = (titulo, texto) => avisarYa(env, { titulo, texto, tag: "publicacion" }).catch((e) => console.error("aviso", e.message));
  const van = Object.values(await leer(env)).filter((p) => (p.estado === "aprobada" && p.fecha <= ahora) || (p.estado === "saliendo" && !(p.turno > ahora)));
  if (!van.length) return;
  const ig = await conexion(env);
  for (const v of van) {
    const anotar = (x) => cambiarArchivo(env, ARCHIVO, (todos) => (todos[v.id]?.estado === "saliendo" ? { nuevo: { ...todos, [v.id]: { ...todos[v.id], ...x } } } : null));
    const r = await cambiarArchivo(env, ARCHIVO, (todos) => {
      const p = todos[v.id]; if (!p || p.estado !== v.estado || p.turno !== v.turno || p.fecha !== v.fecha) return null;
      return { nuevo: { ...todos, [v.id]: { ...p, estado: "saliendo", desde: p.desde ?? ahora, turno: ahora + TURNO } } };
    });
    if (!r) continue;
    const p = r.nuevo[v.id];
    try {
      if (!ig) throw clara("Instagram no está conectado. Conectalo desde Hoy y volvé a aprobarla.");
      if (v.estado === "aprobada" && ahora - p.fecha > TARDE) throw clara("No pudo salir a su hora. Elegí otra y volvé a aprobarla.");
      if (ahora - p.desde > TOPE_SALIDA) throw clara(p.intentos ? "Instagram no confirmó la publicación. Mirá tu perfil antes de volver a aprobarla." : "Instagram tardó demasiado. Volvé a aprobarla.");
      const x = await avanzar(env, ig, p, anotar);
      await anotar({ ...x, turno: 0 });
      if (x.estado) await avisar("Salió tu publicación", "Ya está en @deploy.uy.");
    } catch (e) {
      console.error("publicar", e.message, e.sub ?? "");
      if (pasajero(e)) { await anotar({ turno: 0 }); continue; }
      await anotar({ estado: "error", error: motivo(e), turno: 0 });
      await avisar("No salió una publicación", motivo(e));
    }
  }
}
