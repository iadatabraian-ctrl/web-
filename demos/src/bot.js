/* Respuestas de Instagram por la vía oficial (API de Instagram con inicio de sesión de Instagram).
   El bot solo manda mensajes aprobados del embudo, cada uno una vez por chat y hasta TOPE_CHAT. Lo que no entiende queda en el panel, y si escribís vos se calla.
   Secretos en Cloudflare: IG_TOKEN, IG_APP_SECRET, IG_VERIFY. Estado en R2 privado: crm/bot.json y crm/ig-token.json (cifrado). */
import { preguntar, RESPUESTAS } from "./cierre.js";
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

export const TOPE_CHAT = 6, TOPE_IA = 300;
/** Con lo que quiere la tienda y en qué paso está, qué mensaje aprobado va. Nada = contesta una persona. */
export function elegir(p, intencion) {
  if (p.humano || p.estado === "Cerrado" || p.estado === "Descartado" || !p.propuesta) return;
  // Las charlas que ya venías llevando antes de conectar el bot siguen siendo tuyas.
  if (p.estado !== "Contactado" && !p.charla?.length) return;
  const dichas = p.dichas ?? [], paso = dichas.at(-1), vioAlgo = !!(p.demoEnviada || p.bot === "ejemplo");
  let m = intencion;
  if (m === "si") m = !vioAlgo && !paso && !p.precio ? "ejemplo" : paso === "ejemplo" ? "muestra" : paso === "plazo" ? "arrancar" : "";
  // Un "no" después de ver algo merece que lo mires vos.
  if (m === "no") m = vioAlgo || paso || p.precio ? "" : "despedida";
  if (m === "caro" && !p.precio) m = "";
  if (m === "precio" && p.precio) m = "";
  if (m === "ejemplo" && !EJEMPLOS[p.rubro]) m = "";
  return Object.hasOwn(RESPUESTAS, m) && !dichas.includes(m) && dichas.length < TOPE_CHAT ? m : undefined;
}
const CHARLA = 14;
const sumar = (p, de, texto, cuando) => [...(p.charla ?? []), { de, t: String(texto || "(foto, audio o reacción)").slice(0, 600), c: cuando }].slice(-CHARLA);

/** Qué hace un mensaje que entró: la ficha nueva y, si corresponde, qué mensaje aprobado manda el bot. */
export function alRecibir(p, { texto, igsid, cuando }, activo, intencion = clasificar(texto)) {
  const junto = p.quien === "ellos" && p.dijo ? `${p.dijo}\n` : "";
  const q = { ...p, igsid, entro: cuando, charla: sumar(p, "tienda", texto, cuando), dijo: (junto + (texto || "(mandó una foto, un audio o una reacción)")).slice(-600) };
  if (intencion === "auto") return { p: { ...cambiar({ ...p, igsid, charla: q.charla }, { automatico: true }, cuando) } };
  const manda = activo ? elegir(p, intencion) : undefined;
  // Contesta una persona. Una cuenta con demo o precio no vuelve atrás de estado.
  const vuelve = ["Contactado", "Pregunta hecha", "Descartado", "Por contactar"].includes(p.estado);
  const espera = { ...(vuelve ? cambiar(q, { estado: "Respondió" }, cuando) : { ...q, ultimo: cuando, proximo: 0, visto: false, respondio: p.respondio || !!p.propuesta }), quien: "ellos", seguimientos: 0 };
  if (!manda) return { p: espera };
  const dichas = [...(p.dichas ?? []), manda];
  // Estos dos te necesitan a vos: el bot avisa que seguís vos, y la cuenta queda primera en Hoy.
  if (manda === "muestra" || manda === "arrancar") return { p: { ...espera, dichas, pide: manda }, manda };
  const estado = { despedida: "Descartado", precio: "Precio enviado" }[manda] ?? (vuelve ? "Respondió" : p.estado);
  return { p: { ...cambiar(q, { contestado: true, estado }, cuando), dichas, ...(manda === "ejemplo" && { bot: "ejemplo" }), ...(p.pide && { pide: p.pide, quien: "ellos", dijo: q.dijo }) }, manda };
}

/** Mensaje escrito a mano en Instagram: el panel lo da por contestado y el bot no se mete más en ese chat, salvo que sea uno de los aprobados. */
export function alEscribirVos(p, { texto, cuando }, aprobado = false) {
  if (p.envie && plano(p.envie) === plano(texto)) return p;
  return { ...p, charla: sumar(p, "vos", texto, cuando), ...(!aprobado && { humano: true }), ...(p.quien === "ellos" && cuando >= (p.entro ?? 0) ? { quien: "yo", ultimo: cuando, visto: false, pide: "" } : {}) };
}

const NEGOCIO = { Calzado: "calzado", Carteras: "carteras y accesorios", Joyería: "joyería", Relojería: "relojería", Perfumería: "perfumería" };
/** Mismos reemplazos que hace el panel. */
export function armarTexto(p, m, ahora = Date.now()) {
  const local = (t, op) => new Date(t).toLocaleDateString("es-UY", { timeZone: "America/Montevideo", ...op }), semana = local(ahora, { weekday: "long" });
  const hoy = new Date(ahora - 3 * 3600000), mes = Date.UTC(hoy.getUTCFullYear(), hoy.getUTCMonth() + (hoy.getUTCDate() > 20 ? 2 : 1), 1, 12);
  let s = String(m).replaceAll("[nombre de la tienda]", p.nombre || p.cuenta).replaceAll("[detalle]", p.detalle || (p.ciudad ? `Vi que están en ${p.ciudad}.` : "")).replaceAll("[rubro]", NEGOCIO[p.rubro] ?? "indumentaria")
    .replaceAll("[día]", local(ahora + (semana === "viernes" ? 3 : 2) * 86400000, { weekday: "long" })).replaceAll("[mes]", local(mes, { month: "long" }).toLowerCase());
  if (NEGOCIO[p.rubro] && p.rubro !== "Calzado") s = s.replace("stock, talles y cobro", "stock y cobro");
  if (EJEMPLOS[p.rubro]) s = s.replaceAll("(link del ejemplo)", `${SITIO}/${EJEMPLOS[p.rubro]}`);
  if (p.demo) s = s.replaceAll("(link de la demo)", `${SITIO}/${p.demo}`);
  return s.replace(/ {2,}/g, " ").trim();
}
const incompleto = (t) => !t || /\(link |\[[^\]]+\]/.test(t) || new TextEncoder().encode(t).length > 1000;
const esAprobado = (p, texto, embudo) => { const s = plano(texto); return !!embudo && Object.values(embudo).flat().some((x) => plano(armarTexto(p, x.m)) === s); };
export const puedeResponder = (p, ahora = Date.now()) => !!p?.igsid && ahora - (p.entro ?? 0) < VENTANA;

/* ---- Firma y clave ---- */
const bytes = (s) => new TextEncoder().encode(s), aHex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
export async function firmaValida(cuerpo, firma, secreto) {
  const m = /^sha256=([a-f0-9]{64})$/.exec(firma ?? "");
  if (!m || !secreto) return false;
  const k = await crypto.subtle.importKey("raw", bytes(secreto), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
  return crypto.subtle.verify("HMAC", k, Uint8Array.from(m[1].match(/../g), (x) => parseInt(x, 16)), cuerpo);
}
const huella = async (s) => aHex(await crypto.subtle.digest("SHA-256", bytes(s))).slice(0, 16);
const candado = async (secreto) => crypto.subtle.importKey("raw", await crypto.subtle.digest("SHA-256", bytes(`ig-token:${secreto}`)), "AES-GCM", false, ["encrypt", "decrypt"]);
export async function cifrar(texto, secreto) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  return `${aHex(iv)}.${aHex(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await candado(secreto), bytes(texto)))}`;
}
export async function descifrar(v, secreto) {
  const [iv, d] = v.split(".").map((h) => Uint8Array.from(h.match(/../g), (x) => parseInt(x, 16)));
  return new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv }, await candado(secreto), d));
}

/* ---- Instagram ---- */
const JSON_ = { httpMetadata: { contentType: "application/json" } };
const FICHAS = "crm/prospectos.json", BOT = "crm/bot.json", CLAVE = "crm/ig-token.json", EMBUDO = "crm/embudo.json", USO_IA = "crm/uso-bot.json";
export const conectado = (env) => !!(env.IG_TOKEN && env.IG_APP_SECRET && env.IG_VERIFY);
const leerR2 = async (env, k) => (await env.R2.get(k))?.json() ?? null;
/** Cambia un archivo sin pisar otro guardado: si alguien escribió en el medio, se vuelve a leer y se repite. */
async function cambiarArchivo(env, k, f) {
  for (let i = 0; i < 6; i++) {
    const o = await env.R2.get(k), antes = o ? await o.json() : {}, r = await f(antes);
    if (!r) return null;
    if (await env.R2.put(k, JSON.stringify(r.nuevo), { ...JSON_, onlyIf: o ? { etagMatches: o.etag } : undefined })) return r;
  }
  throw new Error(`No se pudo guardar ${k}`);
}
/** Tope diario propio: lejos de la cuota gratis de la IA. Pasado el tope, contestás vos. */
const cupoIA = async (env) => { if (!env.AI) return false; const dia = new Date().toISOString().slice(0, 10); return !!(await cambiarArchivo(env, USO_IA, (u) => (u.dia === dia && u.n >= TOPE_IA ? null : { nuevo: { dia, n: u.dia === dia ? u.n + 1 : 1 } }))); };
const cambiarBot = (env, x) => cambiarArchivo(env, BOT, (b) => ({ nuevo: { ...b, ...x } }));
export const estadoDelBot = async (env) => { const b = (await leerR2(env, BOT)) ?? {}; return { ejemplos: EJEMPLOS, conectado: conectado(env), activo: !!b.activo, error: b.error ?? "", ultimo: b.ultimo ?? 0 }; };
export const prender = async (env, activo) => { await cambiarBot(env, { activo: activo === true }); return estadoDelBot(env); };

/** La clave dura 60 días. La renovada se guarda cifrada; si se carga una nueva en Cloudflare, manda esa. */
async function claveIG(env) {
  const g = await leerR2(env, CLAVE);
  if (g && g.de === (await huella(env.IG_TOKEN))) return descifrar(g.t, env.IG_APP_SECRET).catch(() => env.IG_TOKEN);
  return env.IG_TOKEN;
}
export async function renovarClave(env, ahora = Date.now()) {
  if (!conectado(env)) return;
  const de = await huella(env.IG_TOKEN), g = await leerR2(env, CLAVE);
  if (g?.de === de && ahora - g.cuando < 7 * 86400000) return;
  const r = await fetch(`https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=${encodeURIComponent(await claveIG(env))}`, { signal: AbortSignal.timeout(15000) }).catch(() => null);
  const x = r?.ok ? await r.json().catch(() => null) : null;
  // Una clave de menos de 24 horas todavía no se puede renovar: no es una falla si nunca se renovó.
  if (!x?.access_token) { if (g?.de === de && ahora - g.cuando > 20 * 86400000) await cambiarBot(env, { error: "La conexión con Instagram está por vencer. Hay que cargar una clave nueva." }); return; }
  await env.R2.put(CLAVE, JSON.stringify({ de, cuando: ahora, t: await cifrar(x.access_token, env.IG_APP_SECRET) }), JSON_);
}
async function instagram(env, ruta, op = {}) {
  const r = await fetch(`${API}/${ruta}`, { ...op, headers: { Authorization: `Bearer ${await claveIG(env)}`, ...(op.body && { "Content-Type": "application/json" }) }, signal: AbortSignal.timeout(12000) });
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
  const embudo = await leerR2(env, EMBUDO), r = await cambiarArchivo(env, FICHAS, (todos) => { const p = Object.hasOwn(todos, cuenta) ? todos[cuenta] : null; return puedeResponder(p) ? { nuevo: { ...todos, [cuenta]: { ...p, envie: t, pide: "", charla: sumar(p, "vos", t, Date.now()), ...(!esAprobado(p, t, embudo) && { humano: true }) } }, igsid: p.igsid } : null; });
  if (!r) throw falla("Pasaron más de 24 horas desde su último mensaje. Copialo y enviálo desde Instagram.", 409);
  try { await enviar(env, r.igsid, t); } catch (e) { console.error("responder", e.message); throw falla("Instagram no aceptó el mensaje. Copialo y enviálo desde el chat.", 502); }
}

async function procesar(env, m) {
  const eco = m.message.is_echo === true, igsid = String((eco ? m.recipient : m.sender)?.id ?? ""), mid = String(m.message.mid ?? "");
  if (!/^\d{5,30}$/.test(igsid) || !mid || m.message.is_deleted || m.message.is_self) return;
  const bot = (await leerR2(env, BOT)) ?? {};
  if (bot.vistos?.includes(mid)) return;
  const dato = { texto: String(m.message.text ?? "").slice(0, 600), igsid, cuando: Math.min(Date.now(), Number(m.timestamp) || Date.now()) };
  const fichas = (await leerR2(env, FICHAS)) ?? {};
  let cuenta = Object.values(fichas).find((p) => p.igsid === igsid)?.cuenta;
  // Solo se atiende a quien ya está en la lista. De los demás no se guarda nada.
  if (!cuenta && !eco) { const u = String((await instagram(env, `${igsid}?fields=username`)).username ?? "").toLowerCase(); if (Object.hasOwn(fichas, u)) cuenta = u; }
  if (cuenta) {
    const embudo = await leerR2(env, EMBUDO);
    // La consulta a la IA va antes de guardar, y solo si el bot podría contestar.
    let intencion = clasificar(dato.texto);
    const f = fichas[cuenta];
    if (!eco && ["otro", "saludo"].includes(intencion)) intencion = intencion === "otro" && dato.texto && bot.activo && !f.humano && f.propuesta && (await cupoIA(env)) ? await preguntar(env, dato.texto, f.charla?.findLast((x) => x.de !== "tienda")?.t ?? "").catch((e) => { console.error("ia", e.message); return "otro"; }) : "otro";
    // La ficha guarda qué va a mandar el bot antes de mandarlo: si Instagram repite el aviso, no sale dos veces.
    const r = await cambiarArchivo(env, FICHAS, (todos) => {
      const p = todos[cuenta]; if (!p || p.mid === mid) return null;
      if (eco) return { nuevo: { ...todos, [cuenta]: alEscribirVos(p, dato, esAprobado(p, dato.texto, embudo)) } };
      let x = alRecibir(p, dato, bot.activo, intencion);
      const [g, i] = RESPUESTAS[x.manda] ?? [], texto = x.manda && embudo?.[g]?.[i] ? armarTexto(p, embudo[g][i].m) : "";
      if (x.manda && incompleto(texto)) x = alRecibir(p, dato, false, intencion);
      return { nuevo: { ...todos, [cuenta]: { ...x.p, mid, ...(x.manda && { envie: texto, charla: sumar(x.p, "bot", texto, Date.now()) }) } }, manda: x.manda && texto };
    });
    if (r?.manda) {
      try { await enviar(env, igsid, r.manda); }
      catch (e) {
        console.error("bot", e.message);
        // No salió: queda como si el bot no hubiera contestado, y te toca a vos.
        await cambiarArchivo(env, FICHAS, (todos) => { const p = todos[cuenta]; return { nuevo: { ...todos, [cuenta]: { ...alRecibir(f, dato, false, intencion).p, mid, igsid, humano: p.humano, bot: f.bot } } }; });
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
