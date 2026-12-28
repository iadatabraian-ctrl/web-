/* Respuestas de Instagram por la vía oficial (API de Instagram con inicio de sesión de Instagram).
   El bot escribe una sola vez por chat, y solo ante un "sí" o un "no" que no dejan dudas. Todo lo demás queda en el panel para contestar a mano.
   Secretos en Cloudflare: IG_TOKEN, IG_APP_SECRET, IG_VERIFY. Estado en R2 privado: crm/bot.json y crm/ig-token.json (cifrado). */
import { cambiar } from "./prospectos.js";

const API = "https://graph.instagram.com/v24.0", SITIO = "https://deployuy.com/demo";
/** Instagram deja contestar hasta 24 h después del último mensaje de la otra persona. Se corta un poco antes. */
export const VENTANA = 23.5 * 3600000;
/** Tienda de muestra por rubro. Sin muestra, contesta una persona. */
export const EJEMPLOS = { Indumentaria: "casa-lima", Calzado: "casa-anden", Carteras: "casa-anden", Joyería: "casa-nacar", Relojería: "casa-nacar" };

export const plano = (t) => String(t ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9ñ$?]+/g, " ").trim();
const AUTOMATICO = /gracias por (escribir|comunicar|contactar|tu mensaje|su mensaje|elegir)|en breve|a la brevedad|horarios? de atencion|mensaje automatico|(te|le) (vamos a responder|responderemos|contestaremos)|respuesta automatica/;
const FUERTE = "si+|sip|dale|ok|okey|oka|claro|obvio|de una|me interesa|nos interesa|(?:pasa|manda|mostra|envia)(?:me|nos)?(?:la|lo)?|(?:quiero|queremos|quisiera) ver(?:la|lo)?|a ver|me encantaria";
const SUAVE = "hola|buenas|buen dia|buenos dias|buenas tardes|buenas noches|gracias|muchas gracias|por favor|porfa|bueno|genial|perfecto|barbaro|que tal|como estas|como estan";
const ENTERO = new RegExp(`^(?:(?:${FUERTE}|${SUAVE})(?: |$))+$`), HAY_SI = new RegExp(`(?:^| )(?:${FUERTE})(?: |$)`), SALUDO = /^(?:(?:hola|buenas|buen dia|buenos dias|buenas tardes|buenas noches|que tal|como estas|como estan)(?: |$))+\??$/;
const NO = /^(?:(?:hola|buenas|gracias|muchas gracias|pero)(?: |$))*no(?: (?:muchas gracias|gracias|(?:me|nos) interesa|interesa|por ahora|por el momento|de momento|igual|igualmente|estamos interesad[oa]s|estoy interesad[oa]))*$/;

/** "si", "no", "saludo", "auto" u "otro". Ante cualquier palabra de más, "otro": contesta una persona. */
export function clasificar(texto) {
  const s = plano(texto);
  if (AUTOMATICO.test(s)) return "auto";
  if (NO.test(s)) return "no";
  if (SALUDO.test(s)) return "saludo";
  return !s.includes("?") && ENTERO.test(s) && HAY_SI.test(s) ? "si" : "otro";
}

/** Qué hace un mensaje que entró: la ficha nueva y, si corresponde, qué manda el bot ("ejemplo" o "despedida"). */
export function alRecibir(p, { texto, igsid, cuando }, activo) {
  const clase = clasificar(texto), junto = p.quien === "ellos" && p.dijo ? `${p.dijo}\n` : "";
  const q = { ...p, igsid, entro: cuando, dijo: (junto + (texto || "(mandó una foto, un audio o una reacción)")).slice(-600) };
  const esperando = p.propuesta && !p.demoEnviada && !p.precio && (p.estado === "Contactado" || (p.estado === "Respondió" && p.saludo === true));
  if (clase === "auto") return { p: { ...cambiar({ ...p, igsid }, { automatico: true }, cuando) } };
  const puede = activo && esperando && !p.bot && !p.humano;
  if (puede && clase === "no") return { p: { ...cambiar(q, { contestado: true, estado: "Descartado" }, cuando), bot: "despedida", saludo: false }, manda: "despedida" };
  if (puede && clase === "si" && EJEMPLOS[p.rubro]) return { p: { ...cambiar({ ...q, estado: "Contactado" }, { estado: "Respondió" }, cuando), quien: "yo", bot: "ejemplo", saludo: false }, manda: "ejemplo" };
  // Contesta una persona. Una cuenta con demo o precio no vuelve atrás de estado.
  const vuelve = ["Contactado", "Pregunta hecha", "Descartado", "Por contactar"].includes(p.estado);
  const r = vuelve ? cambiar(q, { estado: "Respondió" }, cuando) : { ...q, ultimo: cuando, proximo: 0, visto: false, respondio: p.respondio || !!p.propuesta };
  return { p: { ...r, quien: "ellos", seguimientos: 0, saludo: clase === "saludo" && (esperando || p.estado === "Contactado") } };
}

/** Mensaje escrito a mano en Instagram: el panel lo da por contestado y el bot no se mete más en ese chat. */
export function alEscribirVos(p, { texto, cuando }) {
  if (p.envie && plano(p.envie) === plano(texto)) return p;
  return { ...p, humano: true, saludo: false, ...(p.quien === "ellos" && cuando >= (p.entro ?? 0) ? { quien: "yo", ultimo: cuando, visto: false } : {}) };
}

export const armarTexto = (p, m) => String(m).replaceAll("[nombre de la tienda]", p.nombre || p.cuenta).replaceAll("[rubro]", String(p.rubro ?? "").toLowerCase()).replaceAll("(link del ejemplo)", `${SITIO}/${EJEMPLOS[p.rubro]}`);
export const puedeResponder = (p, ahora = Date.now()) => !!p?.igsid && ahora - (p.entro ?? 0) < VENTANA;

/* ---- Firma y clave ---- */
const bytes = (s) => new TextEncoder().encode(s), hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
export async function firmaValida(cuerpo, firma, secreto) {
  const m = /^sha256=([a-f0-9]{64})$/.exec(firma ?? "");
  if (!m || !secreto) return false;
  const k = await crypto.subtle.importKey("raw", bytes(secreto), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
  return crypto.subtle.verify("HMAC", k, Uint8Array.from(m[1].match(/../g), (x) => parseInt(x, 16)), cuerpo);
}
const huella = async (s) => hex(await crypto.subtle.digest("SHA-256", bytes(s))).slice(0, 16);
const candado = async (secreto) => crypto.subtle.importKey("raw", await crypto.subtle.digest("SHA-256", bytes(`ig-token:${secreto}`)), "AES-GCM", false, ["encrypt", "decrypt"]);
export async function cifrar(texto, secreto) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  return `${hex(iv)}.${hex(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await candado(secreto), bytes(texto)))}`;
}
export async function descifrar(v, secreto) {
  const [iv, d] = v.split(".").map((h) => Uint8Array.from(h.match(/../g), (x) => parseInt(x, 16)));
  return new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv }, await candado(secreto), d));
}

/* ---- Instagram ---- */
const JSON_ = { httpMetadata: { contentType: "application/json" } };
const CRM = "crm/prospectos.json", BOT = "crm/bot.json", CLAVE = "crm/ig-token.json";
export const conectado = (env) => !!(env.IG_TOKEN && env.IG_APP_SECRET && env.IG_VERIFY);
const leer = async (env, k) => (await env.R2.get(k))?.json() ?? null;
/** Cambia un archivo sin pisar otro guardado: si alguien escribió en el medio, se vuelve a leer y se repite. */
async function cambiarArchivo(env, k, f) {
  for (let i = 0; i < 6; i++) {
    const o = await env.R2.get(k), antes = o ? await o.json() : {}, r = await f(antes);
    if (!r) return null;
    if (await env.R2.put(k, JSON.stringify(r.nuevo), { ...JSON_, onlyIf: o ? { etagMatches: o.etag } : undefined })) return r;
  }
  throw new Error(`No se pudo guardar ${k}`);
}
const cambiarBot = (env, x) => cambiarArchivo(env, BOT, (b) => ({ nuevo: { ...b, ...x } }));
export const estadoDelBot = async (env) => { const b = (await leer(env, BOT)) ?? {}; return { ejemplos: EJEMPLOS, conectado: conectado(env), activo: !!b.activo, error: b.error ?? "", ultimo: b.ultimo ?? 0 }; };
export const prender = async (env, activo) => { await cambiarBot(env, { activo: activo === true }); return estadoDelBot(env); };

/** La clave dura 60 días. La renovada se guarda cifrada; si se carga una nueva en Cloudflare, manda esa. */
async function clave(env) {
  const g = await leer(env, CLAVE);
  if (g && g.de === (await huella(env.IG_TOKEN))) return descifrar(g.t, env.IG_APP_SECRET).catch(() => env.IG_TOKEN);
  return env.IG_TOKEN;
}
export async function renovarClave(env, ahora = Date.now()) {
  if (!conectado(env)) return;
  const de = await huella(env.IG_TOKEN), g = await leer(env, CLAVE);
  if (g?.de === de && ahora - g.cuando < 7 * 86400000) return;
  const r = await fetch(`https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=${encodeURIComponent(await clave(env))}`, { signal: AbortSignal.timeout(15000) }).catch(() => null);
  const x = r?.ok ? await r.json().catch(() => null) : null;
  // Una clave de menos de 24 horas todavía no se puede renovar: no es una falla si nunca se renovó.
  if (!x?.access_token) { if (g?.de === de && ahora - g.cuando > 20 * 86400000) await cambiarBot(env, { error: "La conexión con Instagram está por vencer. Hay que cargar una clave nueva." }); return; }
  await env.R2.put(CLAVE, JSON.stringify({ de, cuando: ahora, t: await cifrar(x.access_token, env.IG_APP_SECRET) }), JSON_);
}
async function instagram(env, ruta, op = {}) {
  const r = await fetch(`${API}/${ruta}`, { ...op, headers: { Authorization: `Bearer ${await clave(env)}`, ...(op.body && { "Content-Type": "application/json" }) }, signal: AbortSignal.timeout(12000) });
  const x = await r.json().catch(() => ({}));
  if (r.ok) return x;
  if (r.status === 401 || x.error?.code === 190) await cambiarBot(env, { error: "Instagram se desconectó. Hay que cargar una clave nueva." });
  throw new Error(`Instagram ${r.status} ${x.error?.code ?? ""}`);
}
const enviar = (env, igsid, texto) => instagram(env, "me/messages", { method: "POST", body: JSON.stringify({ recipient: { id: igsid }, message: { text: texto } }) });

/** Envío con un toque desde el panel. El texto se anota antes, para reconocer después su propio eco. */
export async function responder(env, cuenta, texto) {
  const falla = (m, status) => Object.assign(new Error(m), { status }), t = String(texto ?? "").trim();
  if (!conectado(env)) throw falla("Instagram no está conectado.", 503);
  if (!t || bytes(t).length > 1000) throw falla("El mensaje está vacío o es demasiado largo para enviarlo desde acá.", 400);
  const r = await cambiarArchivo(env, CRM, (todos) => { const p = Object.hasOwn(todos, cuenta) ? todos[cuenta] : null; return puedeResponder(p) ? { nuevo: { ...todos, [cuenta]: { ...p, envie: t, humano: true } }, igsid: p.igsid } : null; });
  if (!r) throw falla("Pasaron más de 24 horas desde su último mensaje. Copialo y enviálo desde Instagram.", 409);
  try { await enviar(env, r.igsid, t); } catch (e) { console.error("responder", e.message); throw falla("Instagram no aceptó el mensaje. Copialo y enviálo desde el chat.", 502); }
}

async function procesar(env, m) {
  const eco = m.message.is_echo === true, igsid = String((eco ? m.recipient : m.sender)?.id ?? ""), mid = String(m.message.mid ?? "");
  if (!/^\d{5,30}$/.test(igsid) || !mid || m.message.is_deleted || m.message.is_self) return;
  const bot = (await leer(env, BOT)) ?? {};
  if (bot.vistos?.includes(mid)) return;
  const dato = { texto: String(m.message.text ?? "").slice(0, 600), igsid, cuando: Math.min(Date.now(), Number(m.timestamp) || Date.now()) };
  const fichas = (await leer(env, CRM)) ?? {};
  let cuenta = Object.values(fichas).find((p) => p.igsid === igsid)?.cuenta;
  // Solo se atiende a quien ya está en la lista. De los demás no se guarda nada.
  if (!cuenta && !eco) { const u = String((await instagram(env, `${igsid}?fields=username`)).username ?? "").toLowerCase(); if (Object.hasOwn(fichas, u)) cuenta = u; }
  if (cuenta) {
    // La ficha guarda qué va a mandar el bot antes de mandarlo: si Instagram repite el aviso, no sale dos veces.
    const r = await cambiarArchivo(env, CRM, async (todos) => {
      const p = todos[cuenta]; if (!p || p.mid === mid) return null;
      if (eco) return { nuevo: { ...todos, [cuenta]: alEscribirVos(p, dato) } };
      const x = alRecibir(p, dato, bot.activo), textos = x.manda && (await leer(env, "crm/embudo.json"))?.bot, m_ = textos?.[x.manda === "ejemplo" ? 0 : 1]?.m;
      if (x.manda && !m_) { const s = alRecibir(p, dato, false); return { nuevo: { ...todos, [cuenta]: { ...s.p, mid } } }; }
      const envie = x.manda ? armarTexto(p, m_) : p.envie;
      return { nuevo: { ...todos, [cuenta]: { ...x.p, mid, ...(envie && { envie }) } }, manda: x.manda && envie };
    });
    if (r?.manda) {
      try { await enviar(env, igsid, r.manda); }
      catch (e) {
        console.error("bot", e.message);
        // No salió: vuelve a tu lista como si el bot no existiera.
        await cambiarArchivo(env, CRM, (todos) => ({ nuevo: { ...todos, [cuenta]: { ...todos[cuenta], estado: "Respondió", quien: "ellos", bot: "falló" } } }));
      }
    }
  }
  await cambiarArchivo(env, BOT, (b) => ({ nuevo: { ...b, ultimo: Date.now(), ...(b.error && !eco && { error: "" }), vistos: [...(b.vistos ?? []), mid].slice(-200) } }));
}

/** Dirección pública a la que avisa Instagram. Sin la firma de Meta no se lee nada. */
export async function avisoDeInstagram(req, env, url) {
  const no = () => new Response(null, { status: 403 });
  if (!conectado(env)) return new Response(null, { status: 404 });
  if (req.method === "GET") {
    const q = url.searchParams, reto = q.get("hub.challenge") ?? "";
    return q.get("hub.mode") === "subscribe" && (await huella(q.get("hub.verify_token") ?? "")) === (await huella(env.IG_VERIFY)) && /^[\w-]{1,200}$/.test(reto) ? new Response(reto, { headers: { "Content-Type": "text/plain" } }) : no();
  }
  if (req.method !== "POST") return new Response(null, { status: 405 });
  if (Number(req.headers.get("Content-Length")) > 3e5) return new Response(null, { status: 413 });
  const cuerpo = await req.arrayBuffer();
  if (cuerpo.byteLength > 3e5 || !(await firmaValida(cuerpo, req.headers.get("X-Hub-Signature-256"), env.IG_APP_SECRET))) return no();
  let x; try { x = JSON.parse(new TextDecoder().decode(cuerpo)); } catch { return new Response(null, { status: 400 }); }
  // Si algo falla se responde 500 y Instagram lo manda de nuevo.
  for (const e of Array.isArray(x?.entry) ? x.entry : []) for (const m of Array.isArray(e.messaging) ? e.messaging : []) if (m?.message) await procesar(env, m);
  return new Response("ok");
}
