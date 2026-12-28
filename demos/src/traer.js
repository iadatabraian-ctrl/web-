/* Trae las fotos públicas de una tienda para armar su demo. Usa Apify con la clave guardada como secreto (APIFY_TOKEN), nunca una cuenta de Instagram.
   Todo queda en un solo archivo privado, crm/traer.json: el uso del día y los últimos perfiles, para no pagar dos veces el mismo. */
import { precioDe, tallesDe } from "./leer.js";

/** Tiendas por día. Cada una cuesta US$ 0,0026: el día más caro posible son 4 centavos. */
export const TOPE_TRAER = 15;
/** Los links de las fotos de Instagram vencen a los pocos días. */
const DURA = 2 * 86400000;
const GUARDADOS = 12, POR_PUBLICACION = 4, FOTOS = 36;
const DE_INSTAGRAM = /(^|\.)(cdninstagram\.com|fbcdn\.net)$/;

export function fotoDeInstagram(v) {
  try { const u = new URL(v); return u.protocol === "https:" && DE_INSTAGRAM.test(u.hostname) ? u.href : ""; } catch { return ""; }
}

/** "𝐋𝐚 𝐍𝐮𝐞𝐯𝐚 𝐉𝐨𝐲𝐚𝐬 | Plata 925" -> "La Nueva Joyas". Si no queda un nombre legible, sale del usuario. */
export function nombreDe(completo, cuenta) {
  const s = String(completo ?? "").normalize("NFKC").split(/\s[-–—~]\s|[|•·/]/)[0].replace(/[^\p{L}\p{N}\s&'.+-]/gu, " ").replace(/\s+/g, " ").trim().slice(0, 40).trim();
  if ((s.match(/\p{L}/gu) ?? []).length > 1) return s;
  return cuenta.replace(/[._]+/g, " ").replace(/\s(uy|uruguay)$/, "").trim().replace(/(^|\s)\p{L}/gu, (x) => x.toUpperCase()).slice(0, 40);
}

/** Del perfil completo queda solo lo que usa la demo. Los videos no sirven como foto de producto. */
export function resumir(x, ahora = Date.now()) {
  const fotos = [];
  for (const [i, p] of (Array.isArray(x.latestPosts) ? x.latestPosts : []).entries()) {
    const hijas = Array.isArray(p.childPosts) && p.childPosts.length ? p.childPosts : [p], texto = String(p.caption ?? "").slice(0, 3000);
    const suyas = hijas.filter((h) => h.type !== "Video").map((h) => fotoDeInstagram(h.displayUrl)).filter(Boolean).slice(0, POR_PUBLICACION);
    for (const u of suyas) fotos.push({ u, grupo: i, precio: precioDe(texto), talles: tallesDe(texto) });
  }
  return { cuando: ahora, nombre: nombreDe(x.fullName, x.username), logo: fotoDeInstagram(x.profilePicUrlHD || x.profilePicUrl), fotos: fotos.slice(0, FOTOS) };
}

/** Lo que recibe el celular: las fotos se piden después una por una, por su número. */
export const paraElPanel = (cuenta, r) => ({ cuenta, nombre: r.nombre, logo: !!r.logo, fotos: r.fotos.map(({ u, ...f }) => f) });

/** Suma una consulta al uso del día. Devuelve null si ya se llegó al tope. */
export function anotarUso(guardado, ahora = Date.now()) {
  const hoy = new Date(ahora).toISOString().slice(0, 10), g = guardado ?? {}, n = g.dia === hoy ? g.n : 0;
  return n >= TOPE_TRAER ? null : { dia: hoy, n: n + 1, perfiles: g.perfiles ?? {} };
}
export const vigente = (g, cuenta, ahora = Date.now()) => { const r = Object.hasOwn(g?.perfiles ?? {}, cuenta) ? g.perfiles[cuenta] : null; return r && ahora - r.cuando < DURA ? r : null; };
export function sumarPerfil(g, cuenta, r, ahora = Date.now()) {
  const otros = Object.entries(g.perfiles).filter(([k, v]) => k !== cuenta && ahora - v.cuando < DURA).sort((a, b) => b[1].cuando - a[1].cuando).slice(0, GUARDADOS - 1);
  return { ...g, perfiles: Object.fromEntries([[cuenta, r], ...otros]) };
}

/** Lee un perfil público. Nunca puede cobrar más de un centavo por consulta. Tira un error con `status` para mostrar en el panel. */
export async function leerPerfil(cuenta, clave, pedir = fetch) {
  const falla = (m, status) => Object.assign(new Error(m), { status });
  let r;
  try {
    r = await pedir("https://api.apify.com/v2/actors/apify~instagram-profile-scraper/run-sync-get-dataset-items?timeout=75&maxTotalChargeUsd=0.01&fields=username,fullName,private,error,profilePicUrl,profilePicUrlHD,latestPosts", {
      method: "POST", headers: { Authorization: `Bearer ${clave}`, "Content-Type": "application/json" }, body: JSON.stringify({ usernames: [cuenta] }), signal: AbortSignal.timeout(85000),
    });
  } catch { throw falla("Instagram tardó demasiado. Probá de nuevo en un minuto.", 504); }
  if (r.status === 401 || r.status === 403) throw falla("La clave de Apify no es válida. Revisala en Cloudflare.", 502);
  if (r.status === 402) throw falla("No queda crédito en Apify este mes. Subí las fotos a mano.", 402);
  if (!r.ok) throw falla("No pude leer esa tienda. Probá de nuevo en un minuto.", 502);
  const [x] = await r.json().catch(() => []);
  if (!x || x.error) throw falla("No encontré esa cuenta. Revisá cómo se escribe.", 404);
  if (x.private) throw falla("Esa cuenta es privada: no se pueden traer sus fotos.", 422);
  const perfil = resumir({ ...x, username: cuenta });
  if (!perfil.fotos.length) throw falla("Esa cuenta no tiene fotos en sus últimas publicaciones.", 422);
  return perfil;
}
