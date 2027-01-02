/* Avisos en el celular (Web Push), solo cuando hace falta una persona: quieren arrancar o su muestra, contestaron
   y el bot no sigue, o Instagram se desconectó. Y uno por día con los seguimientos. Va cifrado, sin lo que escribió la tienda.
   Las claves se generan solas la primera vez y quedan en R2 privado: crm/avisos.json. */
const AVISOS = "crm/avisos.json", CRM_AVISOS = "crm/prospectos.json", BOT_AVISOS = "crm/bot.json", DIA_MS = 86400000, UY = 3 * 3600000, HORA = 16, PAUSA = 15 * 60000;
const SERVICIOS = /^https:\/\/(fcm\.googleapis\.com|[a-z0-9.-]+\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9.-]+\.notify\.windows\.com)\//;
const bytes = (t) => new TextEncoder().encode(t);
const a64 = (b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const de64 = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const juntos = (...p) => { const r = new Uint8Array(p.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of p) { r.set(x, i); i += x.length; } return r; };

/** Cuándo le toca el próximo seguimiento a una cuenta, o 0. Igual que en el panel. */
export function vence(p) {
  if (["Por contactar", "Pregunta hecha", "Cerrado", "Descartado"].includes(p.estado) || p.quien === "ellos") return 0;
  const n = p.seguimientos || 0, sinRespuesta = p.estado === "Contactado" || p.dichas?.at(-1) === "pensar";
  if (n >= (sinRespuesta ? 1 : 2) || !p.ultimo) return 0;
  return p.proximo || p.ultimo + (n ? 7 : sinRespuesta ? 3 : 2) * DIA_MS;
}
/** El texto del aviso, o "" si hoy no hay nada. */
export function resumenDelDia(todos, ahora = Date.now()) {
  const inicio = Math.floor((ahora - UY) / DIA_MS) * DIA_MS + UY;
  const fechas = todos.map(vence).filter((t) => t && t < inicio + DIA_MS), viejos = fechas.filter((t) => t < inicio).length;
  const esperan = todos.filter((p) => p.quien === "ellos" && !["Por contactar", "Cerrado", "Descartado"].includes(p.estado)).length;
  return [esperan && `${esperan} ${esperan === 1 ? "tienda espera" : "tiendas esperan"} tu respuesta`, fechas.length && `${fechas.length} ${fechas.length === 1 ? "seguimiento" : "seguimientos"} para hoy${viejos ? `, ${viejos} ${viejos === 1 ? "atrasado" : "atrasados"}` : ""}`].filter(Boolean).join(". ");
}

async function hkdf(sal, clave, info, largo) {
  const k = await crypto.subtle.importKey("raw", clave, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt: sal, info }, k, largo * 8));
}
/** Cifra el aviso para un solo dispositivo (RFC 8291). */
export async function cifrar(texto, { p256dh, auth }) {
  const suya = de64(p256dh), par = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const mia = new Uint8Array(await crypto.subtle.exportKey("raw", par.publicKey)), sal = crypto.getRandomValues(new Uint8Array(16));
  const publica = await crypto.subtle.importKey("raw", suya, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const comun = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: publica }, par.privateKey, 256));
  const base = await hkdf(de64(auth), comun, juntos(bytes("WebPush: info\0"), suya, mia), 32);
  const llave = await crypto.subtle.importKey("raw", await hkdf(sal, base, bytes("Content-Encoding: aes128gcm\0"), 16), "AES-GCM", false, ["encrypt"]);
  const iv = await hkdf(sal, base, bytes("Content-Encoding: nonce\0"), 12);
  const cifrado = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, llave, juntos(bytes(texto), new Uint8Array([2]))));
  return juntos(sal, new Uint8Array([0, 0, 16, 0, mia.length]), mia, cifrado);
}
async function permiso(claves, destino, ahora) {
  const parte = (o) => a64(bytes(JSON.stringify(o)));
  const t = `${parte({ typ: "JWT", alg: "ES256" })}.${parte({ aud: new URL(destino).origin, exp: Math.floor(ahora / 1000) + 12 * 3600, sub: "https://deployuy.com" })}`;
  const k = await crypto.subtle.importKey("jwk", claves.privada, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  return `vapid t=${t}.${a64(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, k, bytes(t)))}, k=${claves.publica}`;
}
async function guardado(env) {
  const o = await env.R2.get(AVISOS);
  if (o) return o.json();
  const par = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign"]);
  const g = { publica: a64(await crypto.subtle.exportKey("raw", par.publicKey)), privada: await crypto.subtle.exportKey("jwk", par.privateKey), equipos: [], dia: "" };
  await guardarAvisos(env, g);
  return g;
}
const guardarAvisos = (env, g) => env.R2.put(AVISOS, JSON.stringify(g), { httpMetadata: { contentType: "application/json" } });
/** Manda a cada dispositivo y olvida los que ya no existen. Devuelve cuántos lo recibieron. */
async function mandarAviso(g, aviso, ahora, pedir) {
  let bien = 0; const quedan = [];
  for (const e of g.equipos) {
    let estado = 0;
    try {
      const r = await pedir(e.endpoint, { method: "POST", redirect: "manual", headers: { Authorization: await permiso(g, e.endpoint, ahora), "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream", TTL: "21600", Urgency: "high" }, body: await cifrar(JSON.stringify(aviso), e) });
      estado = r.status;
    } catch (err) { console.error("aviso", err.message); }
    if (estado >= 200 && estado < 300) bien++; else console.error("aviso", estado);
    if (estado !== 404 && estado !== 410) quedan.push(e);
  }
  g.equipos = quedan;
  return bien;
}

/** /panel/api/avisos: GET da la clave pública; POST suma, quita o prueba este dispositivo. */
export async function avisosDelPanel(env, x, ahora = Date.now(), pedir = (...a) => fetch(...a)) {
  const g = await guardado(env);
  if (!x) return { clave: g.publica, hora: HORA };
  const { endpoint, p256dh, auth } = x;
  if (typeof endpoint !== "string" || endpoint.length > 1000 || !SERVICIOS.test(endpoint)) return { error: "Este navegador no permite avisos." };
  g.equipos = g.equipos.filter((e) => e.endpoint !== endpoint);
  if (!x.quitar) {
    if (!/^[\w-]{87}$/.test(p256dh) || !/^[\w-]{22}$/.test(auth)) return { error: "Este navegador no permite avisos." };
    const nuevo = { endpoint, p256dh, auth }, otros = g.equipos;
    g.equipos = [nuevo];
    const bien = await mandarAviso(g, { titulo: "Avisos activados", texto: "Te aviso solo cuando te necesita una tienda.", tag: "prueba" }, ahora, pedir);
    g.equipos = [...otros.slice(-4), ...(bien ? [nuevo] : [])];
    await guardarAvisos(env, g);
    return bien ? { ok: true } : { error: "No se pudo mandar el aviso de prueba. Probá de nuevo." };
  }
  await guardarAvisos(env, g);
  return { ok: true };
}
/** Lo que no puede esperar. Cada mensaje de una tienda avisa una sola vez, y nunca más de uno cada 15 minutos por tienda, salvo que pida arrancar. */
export function urgentes(todos, bot, vistos = {}, ahora = Date.now()) {
  const salen = [];
  for (const p of todos) {
    // Con `espera` todavía puede contestar el bot. Pasadas 24 horas Instagram ya no deja contestar desde acá: queda en Hoy.
    if (p.quien !== "ellos" || p.espera || !p.entro || ahora - p.entro > DIA_MS || ["Cerrado", "Descartado"].includes(p.estado)) continue;
    const antes = vistos[p.cuenta], pide = p.pide || "";
    if (antes && (antes.e === p.entro || ahora - antes.a < PAUSA) && antes.p === pide) continue;
    const nombre = p.nombre || p.cuenta;
    vistos[p.cuenta] = { e: p.entro, a: ahora, p: pide };
    salen.push({ titulo: pide === "arrancar" ? `${nombre} quiere arrancar` : pide === "muestra" ? `${nombre} quiere su muestra` : pide === "tienda" ? `${nombre} escribió TIENDA` : `${nombre} te contestó`, texto: pide === "tienda" ? "El bot le preguntó qué vende. Seguila vos." : pide ? "Seguila vos: está primera en Hoy." : "El bot no sigue esta charla. Contestale vos.", tag: p.cuenta });
  }
  for (const [c, x] of Object.entries(vistos)) if (ahora - x.a > 2 * DIA_MS) delete vistos[c];
  if (bot?.error && vistos["*"]?.p !== bot.error) salen.push({ titulo: "Instagram se desconectó", texto: "El bot no está contestando. Abrí el panel.", tag: "instagram" });
  if (bot?.error) vistos["*"] = { a: ahora, p: bot.error }; else delete vistos["*"];
  return salen;
}
/** Corre cada minuto. Lo urgente sale en el momento; el resumen, una vez por día a partir de las 16:00 de Uruguay. */
export async function avisosDelMinuto(env, ahora = Date.now(), pedir = (...a) => fetch(...a)) {
  const o = await env.R2.get(AVISOS), g = o && (await o.json());
  if (!g?.equipos.length) return;
  const leer = async (k) => (await env.R2.get(k))?.json(), todos = Object.values((await leer(CRM_AVISOS)) ?? {});
  g.vistos ??= {};
  const salen = urgentes(todos, await leer(BOT_AVISOS), g.vistos, ahora);
  const local = new Date(ahora - UY), dia = local.toISOString().slice(0, 10);
  if (local.getUTCHours() === HORA && local.getUTCMinutes() < 10 && g.dia !== dia) {
    g.dia = dia;
    const texto = resumenDelDia(todos, ahora);
    if (texto) salen.push({ titulo: "Seguimientos de hoy", texto, tag: "seguimientos" });
    else await guardarAvisos(env, g);
  }
  if (!salen.length) return;
  // Se anota antes de mandar: si algo falla en el medio, mejor perder uno que repetirlo.
  await guardarAvisos(env, g);
  const antes = g.equipos.length;
  for (const a of salen) await mandarAviso(g, a, ahora, pedir);
  if (g.equipos.length !== antes) await guardarAvisos(env, g);
}
/** Un aviso suelto: una publicación que salió o que falló. */
export async function avisarYa(env, aviso, ahora = Date.now(), pedir = (...a) => fetch(...a)) {
  const g = await (await env.R2.get(AVISOS))?.json();
  if (g?.equipos.length) await mandarAviso(g, aviso, ahora, pedir);
}
/** Lo que corre en el celular al llegar un aviso. */
export const oyente = (icono) => `self.addEventListener("install",()=>self.skipWaiting());self.addEventListener("activate",(e)=>e.waitUntil(self.clients.claim()));
self.addEventListener("push",(e)=>{let d={};try{d=e.data.json()}catch{}e.waitUntil(self.registration.showNotification(d.titulo||"DeployUY",{body:d.texto||"",icon:${JSON.stringify(icono)},tag:d.tag||"panel",renotify:true}))});
self.addEventListener("notificationclick",(e)=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:"window",includeUncontrolled:true}).then((v)=>{const c=v.find((w)=>new URL(w.url).pathname.startsWith("/panel"));return c?c.focus():self.clients.openWindow("/panel")}))});`;
