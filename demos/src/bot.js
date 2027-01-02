/* Respuestas de Instagram por la vía oficial (API de Instagram con Unified Login).
   El bot sigue los pasos del embudo, cada uno una vez por chat y hasta TOPE_CHAT. La IA los cuenta con sus palabras leyendo la charla, y contesta preguntas sueltas, siempre con los controles de charla.js. Si no los pasa, sale el texto aprobado. Lo que no entiende queda en el panel, y si escribís vos se calla.
   Secretos en Cloudflare: IG_TOKEN, IG_APP_SECRET, IG_VERIFY. IG_APP_SECRET es la clave secreta de la app de Meta (Configuración > Básica). Estado en R2 privado: crm/bot.json. */
import { cierreDe, LIBRES, preguntaPrecio, redactar } from "./charla.js";
import { preguntar, RESPUESTAS } from "./cierre.js";
import { esDelicado } from "./libre.js";
import { cambiar, SEGUIDO, usuario } from "./prospectos.js";

export const CUENTA = "deploy.uy";
const API = "https://graph.facebook.com/v27.0", SITIO = "https://deployuy.com/demo";
/** Instagram deja contestar hasta 24 h después del último mensaje de la otra persona. Se corta un poco antes. */
export const VENTANA = 23.5 * 3600000;
/** Tienda de muestra por rubro. Sin muestra, contesta una persona. */
export const EJEMPLOS = { Indumentaria: "casa-lima", Calzado: "casa-anden", Carteras: "casa-anden", Joyería: "casa-nacar", Relojería: "casa-nacar" };

export const plano = (t) => String(t ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9ñ$?]+/g, " ").trim();
const AUTOMATICO = /gracias por (escribir|comunicar|contactar|tu mensaje|su mensaje|elegir)|en breve|a la brevedad|horarios? de atencion|mensaje automatico|(te|le) (vamos a responder|responderemos|contestaremos)|respuesta automatica/;
/** Así contesta un sistema, diga lo que diga el resto: nadie lo leyó todavía. */
const SISTEMA = /(?:chat|canal|cuenta|medio) es (?:exclusiv[oa]|solo|unicamente) para|(?:pasado|derivado|transferido) (?:su|tu) (?:mensaje|consulta)|(?:alguien|un asesor|una asesora|un agente|un representante|nuestro equipo)(?: de nuestro equipo)? (?:te|le|se) (?:\w+ )?(?:respondera|contestara|contactara|comunicara|atendera|va a (?:responder|contestar|contactar))|asistente virtual|fuera (?:de|del) horario/;
/** "Gracias por el contacto" también lo escribe una persona: con interés a la vista, no se toma como automático. */
const CORTES = /gracias por (?:el|tu|su) contacto/, INTERES = /interesa|cuanto|precio|ejemplo|mostra|contame|quiero|quisiera/;
const FUERTE = "si+|sip|dale|ok|okey|oka|claro|obvio|de una|me interesa|nos interesa|(?:avanzamos|avancemos|arrancamos)|(?:pasa|manda|mostra|envia|comparti)(?:me|nos)?(?:la|lo)?|(?:quiero|queremos|quisiera) ver(?:la|lo)?|a ver|me encantaria";
const SUAVE = "hola|buenas|buen dia|buenos dias|buenas tardes|buenas noches|gracias|muchas gracias|gss+|grs|grax|por favor|porfa|porfis|xfa|bueno|genial|perfecto|barbaro|que tal|como estas|como estan";
const ENTERO = new RegExp(`^(?:(?:${FUERTE}|${SUAVE})(?: |$))+$`), HAY_SI = new RegExp(`(?:^| )(?:${FUERTE})(?: |$)`), SALUDO = /^(?:(?:hola|buenas|buen dia|buenos dias|buenas tardes|buenas noches|que tal|como estas|como estan)(?: |$))+\??$/;
const NO = /^(?:(?:hola|buenas|gracias|muchas gracias|pero)(?: |$))*no(?: (?:muchas gracias|gracias|(?:me|nos) interesa|interesa|por ahora|por el momento|de momento|igual|igualmente|estamos interesad[oa]s|estoy interesad[oa]))*$/;

/** "si", "ver", "no", "saludo", "auto" u "otro". Ante cualquier palabra de más, "otro": contesta una persona. */
export function clasificar(texto) {
  const s = plano(texto);
  if (AUTOMATICO.test(s) || SISTEMA.test(s) || (CORTES.test(s) && !INTERES.test(s))) return "auto";
  if (NO.test(s)) return "no";
  if (SALUDO.test(s)) return "saludo";
  return !s.includes("?") && ENTERO.test(s) && HAY_SI.test(s) ? (/mostra|(?:quiero|queremos|quisiera) ver/.test(s) ? "ver" : "si") : "otro";
}

export const TOPE_CHAT = 6, TOPE_IA = 300;
/** Entre 30 segundos y 3 minutos: el bot contesta cuando la tienda dejó de escribir por ESPERA, más un rato al azar de hasta AZAR (el reloj pasa una vez por minuto). Lo que llega con más de ATRASO queda para vos. */
export const ESPERA = 30000, AZAR = 90000, ATRASO = 10 * 60000;
/** Las charlas que ya venías llevando antes de conectar el bot siguen siendo tuyas. */
const puede = (p) => !p.humano && !!p.propuesta && p.estado !== "Cerrado" && p.estado !== "Descartado" && (p.estado === "Contactado" || !!p.charla?.length);
/** Lo que pide el video: "TIENDA". Con eso entra al panel alguien que no estaba en la lista. */
const PALABRA = /^(?:(?:hola|buenas|buen dia|buenos dias|buenas tardes|buenas noches|quiero|una|la|mi) )*tiendas?(?: (?:por favor|porfa|gracias))?$/;
export const pideTienda = (texto) => PALABRA.test(plano(texto));
/** Entró sola con esa palabra y todavía no se le preguntó nada. */
const reciénLlega = (p) => p.empezo === "ellos" && !p.humano && !p.dichas?.length && p.estado === "Respondió";
/** Con lo que quiere la tienda y en qué paso está, qué mensaje aprobado va. Nada = contesta una persona. */
export function elegir(p, intencion) {
  if (reciénLlega(p)) return intencion === "no" ? undefined : "pregunta";
  if (!puede(p)) return;
  const dichas = p.dichas ?? [], paso = dichas.at(-1), vioAlgo = !!(p.demoEnviada || p.bot === "ejemplo");
  let m = intencion;
  // El orden es ejemplo, precio y muestra: la muestra a medida se ofrece solo a quien ya sabe cuánto sale.
  // Si lo pide justo después del precio, habla de la muestra que ese mensaje le ofreció, no del ejemplo.
  if (m === "ver") m = p.demoEnviada ? "" : paso === "precio" ? "muestra" : !vioAlgo ? "ejemplo" : p.precio ? "muestra" : "precio";
  // El ejemplo termina preguntando cómo toma los pedidos. Lo que conteste lleva al precio.
  if (m === "pedidos") m = paso === "ejemplo" ? "precio" : "";
  if (m === "si") m = !vioAlgo && !paso && !p.precio ? "ejemplo" : paso === "ejemplo" ? (p.precio ? "muestra" : "precio") : paso === "incluye" ? (p.precio ? (p.demoEnviada ? "arrancar" : "muestra") : "precio") : paso === "precio" ? (p.demoEnviada ? "arrancar" : "muestra") : paso === "plazo" ? (p.precio ? "arrancar" : "precio") : "";
  // Esos dos mensajes terminan preguntando cómo trabaja la tienda: lo que cuente lo sigue una persona.
  if (["muestra", "instagram"].includes(paso) && ["si", "ver", "no", "instagram", "web", "pedidos"].includes(intencion)) m = "";
  // Un "no" después de ver algo merece que lo mires vos.
  if (m === "no") m = vioAlgo || paso || p.precio ? "" : "despedida";
  if (m === "caro" && !p.precio) m = "";
  if (m === "precio" && p.precio) m = "";
  if (m === "ejemplo" && !EJEMPLOS[p.rubro]) m = "";
  return Object.hasOwn(RESPUESTAS, m) && !dichas.includes(m) && (dichas.length < TOPE_CHAT || m === "arrancar") ? m : undefined;
}
/** Preguntas sueltas que contesta por chat antes de pasártela a vos. */
export const TOPE_SUELTAS = 8;
const puedeSuelta = (p) => puede(p) && !p.pide && !["muestra", "instagram"].includes(p.dichas?.at(-1)) && (p.sueltas ?? 0) < TOPE_SUELTAS;
/** Después de una respuesta suelta, la pregunta que retoma el paso. Un "sí" a cada una lleva a donde dice. */
export function retomar(p) {
  const paso = p.dichas?.at(-1);
  if (!paso) return p.precio || p.demoEnviada || p.bot || !EJEMPLOS[p.rubro] ? "" : "¿Te comparto un ejemplo de tienda de tu rubro?";
  if (paso === "incluye" && p.precio) return p.demoEnviada ? "¿Avanzamos?" : p.dichas.includes("muestra") ? "" : "¿Te preparo la muestra con tu marca?";
  if (paso === "ejemplo" || paso === "incluye") return p.precio ? "" : "¿Querés que te comparta el precio?";
  if (paso === "plazo") return p.precio ? "" : "¿Querés que te comparta el precio?";
  return paso === "precio" ? (p.demoEnviada ? "¿Avanzamos?" : "¿Te preparo la muestra con tu marca?") : "";
}
/** La tienda quiere saber algo: lo pregunta o lo pide. */
export const pregunta = (t) => /\?/.test(t) || /(?:^| )(?:cuanto|cuando|como (?:es|hago|funciona|seria|se)|que (?:incluye|trae|es)|contame|explica(?:me|nos)|(?:quiero|queria|quisiera) saber|tengo una (?:duda|consulta|pregunta))(?: |$)/.test(plano(t));
/** Ya avisaron que lo ven o lo consultan: hasta que pregunten algo, el bot no escribe más. */
const quedoAhi = (p) => p.dichas?.at(-1) === "pensar";
/** El último mensaje del bot dejó una pregunta y esto no la contesta: no se suma otra. */
const pendiente = (p, antes, dijo) => antes.includes("?") && !(p.abierta && !pregunta(dijo));
const AJENO = /\b(?:patron|patrona|duen[oa]s?|jef[ea]s?|encargad[oa]s?|gerente|soci[oa]s?|equipo)\b|(?:paso|pasare|derivo|comento|transmito) (?:la informacion|la info|el mensaje|tu mensaje|a )/;
const DESEO = /(?:feliz|prospero|lindo|excelente|gran) (?:y prospero )?(?:ano|anio|20\d\d)|felices fiestas|feliz navidad/;
/** Solo saludan o agradecen: no aceptan, no rechazan ni preguntan nada. */
const SALUDAN = /^(?:(?:hola|buenas|buenos|buen|dias|dia|tardes|noches|muchas|muchisimas|gracias|igualmente|tambien|igual|feliz|felices|fiestas|navidad|ano|anio|nuevo|prospero|lindo|excelente|20\d\d|para|vos|ustedes|todos|ti|y|a|un|una|abrazo|saludos|te|les|deseo|deseamos|que|tengas|tengan|lo|mismo|mejor|exitos)(?: |$))+$/;
const BUENOS = /(?:que|te|les) (?:\w+ )?(?:tengas|tengan|deseo|deseamos)/;
/** Te desean un feliz año y el bot lo devuelve, una vez por charla y solo del 1 al 8 de enero: después pierde sentido. */
export function deseo(p, dijo, ahora = Date.now()) {
  const hoy = new Date(ahora - 3 * 3600000), s = plano(dijo);
  if (hoy.getUTCMonth() || hoy.getUTCDate() > 8 || !DESEO.test(s) || p.charla?.some((x) => x.de !== "tienda" && DESEO.test(plano(x.t)))) return "";
  return `¡Feliz ${hoy.getUTCFullYear()}!`;
}
/** Solo saludaron o agradecieron: se contesta con amabilidad, una vez por charla y sin preguntar nada. */
function gentileza(p, dijo, brinda) {
  const s = plano(dijo), hola = /^(?:hola|buen)/.test(s) ? "¡Hola! " : "";
  if (brinda) return `${hola}¡Muchas gracias! ${brinda}`;
  return p.cortes ? "" : DESEO.test(s) || BUENOS.test(s) ? `${hola}¡Muchas gracias, igualmente!` : quedoAhi(p) ? "¡Gracias a vos!" : "";
}
/** Antes de una pregunta va al principio; si no, cierra el mensaje. */
const conDeseo = (t, d) => (!d || !t ? t : !t.endsWith("?") ? `${t} ${d}` : t.startsWith("¡Hola!") ? t.replace("¡Hola!", `¡Hola! ${d}`) : `${d}\n\n${t}`);
/** Avisan que lo ven después: se agradece, se deja la puerta abierta y no se pregunta nada. */
export function sinApuro(dijo, aprobado) {
  const s = plano(dijo), hola = /^(?:hola|buenas|buen dia|buenos dias)/.test(s) ? "¡Hola! " : "";
  return `${hola}${AJENO.test(s) ? "Gracias por compartirlo. Cualquier duda, me escriben por este medio." : aprobado.replace(/[^.!?\n]*¿[^¿?]*\?/g, "").trim()}`;
}
const CHARLA = 14;
export const sumar = (p, de, texto, cuando) => [...(p.charla ?? []), { de, t: String(texto || "(foto, audio o reacción)").slice(0, 600), c: cuando }].sort((a, b) => a.c - b.c).slice(-CHARLA);

/** Un mensaje que entró: la ficha pasa a "te toca" y, si el bot puede seguir, queda en espera junto con lo que escriban enseguida. */
export function alRecibir(p, { texto, igsid, cuando }, activo, ahora = Date.now()) {
  const dice = texto || "(mandó una foto, un audio o una reacción)", junto = p.quien === "ellos" && p.dijo ? `${p.dijo}\n` : "";
  const q = { ...p, igsid, entro: Math.max(cuando, p.entro ?? 0), charla: sumar(p, "tienda", texto, cuando), dijo: (junto + dice).slice(-600) };
  const previo = p.charla?.at(-1);
  // Una foto pegada a un mensaje automático es parte del mismo saludo.
  if (!texto && p.automatico && previo?.de === "tienda" && Math.abs(cuando - previo.c) < 60000) return { ...p, igsid, charla: q.charla };
  if (clasificar(texto) === "auto") return cambiar({ ...p, igsid, charla: q.charla }, { automatico: true }, cuando);
  // Una cuenta con demo o precio no vuelve atrás de estado.
  const vuelve = ["Contactado", "Pregunta hecha", "Descartado", "Por contactar"].includes(p.estado);
  const ficha = { ...(vuelve ? cambiar(q, { estado: "Respondió" }, cuando) : { ...q, ultimo: cuando, proximo: 0, visto: false, respondio: p.respondio || !!p.propuesta }), quien: "ellos", seguimientos: 0 };
  // Ya contestó la pregunta: deja de figurar como recién llegada.
  if (p.pide === "tienda") ficha.pide = "";
  // Una foto, un audio o una reacción los ves vos: el bot no sabe qué dicen.
  if (!texto) delete ficha.espera;
  else if (activo && (puede(p) || reciénLlega(ficha)) && ahora - cuando < ATRASO) ficha.espera = { t: [p.espera?.t, dice].filter(Boolean).join("\n").slice(-600), c: ahora, h: ahora + ESPERA + Math.random() * AZAR };
  return ficha;
}

/** La ficha después de que el bot manda `manda`. */
export function contestar({ espera, ...p }, manda, ahora = Date.now()) {
  const dichas = [...(p.dichas ?? []), manda];
  // Estos tres te necesitan a vos: la cuenta queda primera en Hoy.
  if (manda === "pregunta") return { ...p, dichas, pide: "tienda" };
  if (manda === "muestra" || manda === "arrancar") return { ...p, dichas, pide: manda };
  const estado = { despedida: "Descartado", precio: "Precio enviado" }[manda] ?? p.estado;
  return { ...cambiar(p, { contestado: true, estado }, ahora), dichas, ...(manda === "ejemplo" && { bot: "ejemplo" }), ...(p.pide && { pide: p.pide, quien: "ellos", dijo: p.dijo }) };
}

/** Mensaje que salió de la cuenta. Si es el eco de uno del bot o del panel no cambia nada; si lo escribiste a mano, el bot no se mete más en ese chat, salvo que sea uno de los aprobados. */
export function alEscribirVos(p, { texto, cuando }, aprobado = false) {
  const s = plano(String(texto).slice(0, 600));
  if (p.charla?.some((x) => x.de !== "tienda" && Math.abs(cuando - x.c) < ATRASO && plano(x.t) === s)) return p;
  const { espera, ...q } = p;
  return { ...q, charla: sumar(p, "vos", texto, cuando), ...(!aprobado && { humano: true }), ...(p.quien === "ellos" && cuando >= (p.entro ?? 0) ? { quien: "yo", ultimo: cuando, visto: false, pide: "" } : {}) };
}

const NEGOCIO = { Calzado: "calzado", Carteras: "carteras y accesorios", Joyería: "joyería", Relojería: "relojería", Perfumería: "perfumería" };
/** Cómo se nombra el rubro en un mensaje; "" si todavía no se sabe. Igual que en el panel. */
const negocio = (r) => (!r || r === "Por confirmar" ? "" : NEGOCIO[r] ?? r.toLowerCase().replace(/\s*\(.*?\)/g, ""));
const CON_MUESTRA = "Te preparo gratis una muestra con tu marca antes de que pagues nada. ¿Te interesa?";
/** Mismos reemplazos que hace el panel. */
export function armarTexto(p, m, ahora = Date.now()) {
  const local = (t, op) => new Date(t).toLocaleDateString("es-UY", { timeZone: "America/Montevideo", ...op }), semana = local(ahora, { weekday: "long" });
  const hoy = new Date(ahora - 3 * 3600000), mes = Date.UTC(hoy.getUTCFullYear(), hoy.getUTCMonth() + (hoy.getUTCDate() > 20 ? 2 : 1), 1, 12);
  const rubro = negocio(p.rubro);
  // Sin rubro o sin tienda de muestra de ese rubro, no se promete una.
  let s = String(m).replaceAll("ejemplo de tienda de [rubro]", rubro && EJEMPLOS[p.rubro] ? `ejemplo de tienda de ${rubro}` : "ejemplo de tienda online").replaceAll("una de ejemplo de [rubro]", rubro && EJEMPLOS[p.rubro] ? `una de ejemplo de ${rubro}` : "una de ejemplo").replaceAll("[nombre de la tienda]", p.nombre || p.cuenta).replaceAll("[detalle]", p.detalle || "").replaceAll("[rubro]", rubro || "productos")
    .replaceAll("[día]", local(ahora + (semana === "viernes" ? 3 : 2) * 86400000, { weekday: "long" })).replaceAll("[mes]", local(mes, { month: "long" }).toLowerCase());
  if (rubro && !/^(indumentaria|calzado)/.test(rubro)) s = s.replace("stock, talles y cobro", "stock y cobro");
  if (rubro && !/^(indumentaria|calzado)/.test(rubro)) s = s.replace("fotos, stock y talles", "fotos y stock");
  if (EJEMPLOS[p.rubro]) s = s.replaceAll("(link del ejemplo)", `${SITIO}/${EJEMPLOS[p.rubro]}`);
  // El precio cuenta también qué incluye. Si ya se lo explicó, no se repite.
  if (p.dichas?.includes("incluye") && s.includes(CON_MUESTRA)) s = s.replace(/^[^$\n]*\n+/, "");
  // El precio cierra según lo que ya vio de su muestra.
  if (p.demoEnviada) s = s.replace(CON_MUESTRA, "¿Avanzamos?"); else if (p.dichas?.includes("muestra")) s = s.replace(CON_MUESTRA, "La muestra con tu marca la ves antes de pagar.");
  if (p.demo) s = s.replaceAll("(link de la demo)", `${SITIO}/${p.demo}`);
  return s.replace(/ {2,}/g, " ").trim();
}
export const incompleto = (t) => !t || /\(link |\[[^\]]+\]/.test(t) || new TextEncoder().encode(t).length > 1000;
const esAprobado = (p, texto, embudo) => { const s = plano(texto); return !!embudo && Object.values(embudo).flat().some((x) => plano(armarTexto(p, x.m)) === s); };

/** Los mensajes que llevan el nombre de la tienda. El detalle del medio es libre: se comparan el principio y el final. */
const esPara = (p, s, embudo) => [["pasos", 0], ["seguimientos", 3]].some(([g, i]) => {
  const m = embudo?.[g]?.[i]?.m; if (!m?.includes("[nombre de la tienda]")) return false;
  const [a, b = ""] = m.split("[detalle]").map((x) => plano(armarTexto(p, x)));
  return `${s} `.startsWith(`${a} `) && s.endsWith(b);
});
const copiado = (p, { texto, cuando }) => !!p.saliendo && cuando - p.saliendo.c < 86400000 && plano(p.saliendo.t) === plano(texto);
/** A qué tienda le escribiste por primera vez, o nada. Con dos posibles no se adivina. */
export function paraQuien(fichas, dato, embudo) {
  const s = plano(dato.texto), libres = s ? Object.values(fichas).filter((p) => !p.igsid && !["Cerrado", "Descartado"].includes(p.estado)) : [];
  const van = libres.filter((p) => copiado(p, dato)), l = van.length ? van : libres.filter((p) => esPara(p, s, embudo));
  return l.length === 1 ? l[0].cuenta : undefined;
}
/** Un mensaje tuyo que salió: anota el primer contacto, la demo, el precio o el seguimiento, igual que el toque en el panel. */
export function anotarEnvio(antes, dato, embudo) {
  const p = { ...antes, igsid: dato.igsid }, s = plano(dato.texto), panel = copiado(p, dato), abre = panel || esPara(p, s, embudo);
  const q = alEscribirVos(p, dato, abre || esAprobado(p, dato.texto, embudo));
  if (q === p) return p;
  delete q.saliendo;
  const es = (i) => !!embudo?.pasos?.[i] && plano(armarTexto(p, embudo.pasos[i].m)) === s;
  const estado = p.estado === "Por contactar" ? abre && "Contactado" : ["Cerrado", "Descartado"].includes(p.estado) ? "" : es(4) ? "Precio enviado" : es(1) ? "Demo enviada" : "";
  if (estado && estado !== p.estado) return { ...cambiar(q, { estado }, dato.cuando), solo: dato.cuando };
  const sigue = p.quien === "yo" && ["Contactado", "Respondió", "Demo enviada", "Precio enviado"].includes(p.estado) && dato.cuando - (p.ultimo ?? 0) >= SEGUIDO;
  return sigue ? { ...cambiar({ ...q, solo: 0 }, { seguimiento: true }, dato.cuando), solo: dato.cuando } : q;
}
export const puedeResponder = (p, ahora = Date.now()) => !!p?.igsid && ahora - (p.entro ?? 0) < VENTANA;

/* ---- Firma ---- */
const bytes = (s) => new TextEncoder().encode(s), aHex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
export async function firmaValida(cuerpo, firma, secreto) {
  const m = /^sha256=([a-f0-9]{64})$/.exec(firma ?? "");
  if (!m || !secreto) return false;
  const k = await crypto.subtle.importKey("raw", bytes(secreto), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
  return crypto.subtle.verify("HMAC", k, Uint8Array.from(m[1].match(/../g), (x) => parseInt(x, 16)), cuerpo);
}
const huella = async (s) => aHex(await crypto.subtle.digest("SHA-256", bytes(s))).slice(0, 16);

/* ---- Instagram ---- */
const JSON_ = { httpMetadata: { contentType: "application/json" } };
export const FICHAS = "crm/prospectos.json", BOT = "crm/bot.json", EMBUDO = "crm/embudo.json";
const USO_IA = "crm/uso-bot.json";
const SECRETOS = ["IG_TOKEN", "IG_APP_SECRET", "IG_VERIFY"], conClaves = (env) => SECRETOS.every((x) => env[x]);
export const leerR2 = async (env, k) => (await env.R2.get(k))?.json() ?? null;
/** Cambia un archivo sin pisar otro guardado: si alguien escribió en el medio, se vuelve a leer y se repite. */
export async function cambiarArchivo(env, k, f) {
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
/** La cuenta conectada vale solo para la clave con la que se conectó: si se carga otra, hay que conectar de nuevo. */
const cuentaIG = async (env, b) => (conClaves(env) && b?.ig?.de === (await huella(env.IG_TOKEN)) ? b.ig.id : "");
export const conexion = async (env) => cuentaIG(env, await leerR2(env, BOT));
export const estadoDelBot = async (env) => {
  const b = (await leerR2(env, BOT)) ?? {}, faltan = SECRETOS.filter((x) => !env[x]);
  return { ejemplos: EJEMPLOS, conectado: !!(await cuentaIG(env, b)), faltan: faltan.length < SECRETOS.length ? faltan : null, activo: !!b.activo, error: b.error ?? "", comentarios: b.comentaError ?? "", ultimo: b.ultimo ?? 0 };
};
export const prender = async (env, activo) => { await cambiarBot(env, { activo: activo === true, ...(activo !== true && { comentaDesde: 0 }) }); return estadoDelBot(env); };

export async function instagram(env, ruta, op = {}) {
  const r = await fetch(`${API}/${ruta}`, { ...op, headers: { Authorization: `Bearer ${env.IG_TOKEN}`, ...(op.body && { "Content-Type": "application/json" }) }, signal: AbortSignal.timeout(12000) });
  const x = await r.json().catch(() => ({}));
  if (r.ok) return x;
  if (r.status === 401 || x.error?.code === 190) await cambiarBot(env, { error: "Instagram se desconectó. Hay que cargar un IG_TOKEN nuevo en Cloudflare." });
  throw Object.assign(new Error(`Instagram ${r.status} ${x.error?.code ?? ""}`), { codigo: x.error?.code, sub: x.error?.error_subcode, pasajero: x.error?.is_transient === true });
}
/** Un link solo en su línea sale primero y aparte: así Instagram lo muestra como recuadro con foto. */
export function partes(texto) {
  const m = /^https?:\/\/\S+$/m.exec(texto), resto = m ? (texto.slice(0, m.index) + texto.slice(m.index + m[0].length)).replace(/\n{3,}/g, "\n\n").trim() : "";
  return resto ? [m[0], resto] : [texto];
}
/** La charla guarda cada parte como salió, para reconocer su eco y no tomarlo como escrito a mano. */
const anotar = (p, de, texto) => partes(texto).reduce((charla, t, i) => sumar({ charla }, de, t, Date.now() + i), p.charla ?? []);
const enviar = async (env, igsid, texto) => {
  const id = await cuentaIG(env, await leerR2(env, BOT)); if (!id) throw new Error("Instagram sin conectar");
  return instagram(env, `${id}/messages`, { method: "POST", body: JSON.stringify({ recipient: { id: igsid }, message: { text: texto } }) });
};
/** Se hace una vez, desde el panel: busca la cuenta de DeployUY con la clave cargada y pide que Meta avise de sus mensajes. */
export async function conectar(env) {
  const falla = (m, status = 502) => Object.assign(new Error(m), { status });
  if (!conClaves(env)) throw falla("Faltan claves en Cloudflare.", 503);
  let id;
  try { id = (await instagram(env, "me/assigned_instagram_accounts?fields=id,username")).data?.find((x) => x.username === CUENTA)?.id; }
  catch (e) { console.error("conectar", e.message); throw falla(e.codigo === 190 ? "Meta no reconoce IG_TOKEN. Generá uno nuevo y cargalo otra vez." : `Meta no dejó ver la cuenta (error ${e.codigo ?? "de conexión"}).`); }
  if (!id) throw falla(`La clave no tiene acceso a @${CUENTA}. Generala eligiendo esa cuenta.`);
  try { if ((await instagram(env, `${id}/subscribed_apps?subscribed_fields=messages`, { method: "POST" })).success !== true) throw new Error("sin confirmar"); }
  catch (e) { console.error("conectar", e.message); throw falla(`Falta activar "messages" en los webhooks de Meta (error ${e.codigo ?? "sin confirmar"}).`); }
  await cambiarBot(env, { ig: { id, de: await huella(env.IG_TOKEN) }, activo: false, error: "", comentaError: "", comentaPausa: 0, comentaDesde: 0 });
  return estadoDelBot(env);
}

/** Envío con un toque desde el panel. El texto se anota antes, para reconocer después su propio eco. */
export async function responder(env, cuenta, texto) {
  const falla = (m, status) => Object.assign(new Error(m), { status }), t = String(texto ?? "").trim();
  if (!(await cuentaIG(env, await leerR2(env, BOT)))) throw falla("Instagram no está conectado.", 503);
  if (!t || bytes(t).length > 1000) throw falla("El mensaje está vacío o es demasiado largo para enviarlo desde acá.", 400);
  const embudo = await leerR2(env, EMBUDO), r = await cambiarArchivo(env, FICHAS, (todos) => { const p = Object.hasOwn(todos, cuenta) ? todos[cuenta] : null; return puedeResponder(p) ? { nuevo: { ...todos, [cuenta]: { ...p, espera: undefined, pide: "", charla: anotar(p, "vos", t), ...(!esAprobado(p, t, embudo) && { humano: true }) } }, igsid: p.igsid } : null; });
  if (!r) throw falla("Pasaron más de 24 horas desde su último mensaje. Copialo y enviálo desde Instagram.", 409);
  try { for (const x of partes(t)) await enviar(env, r.igsid, x); } catch (e) { console.error("responder", e.message); throw falla("Instagram no aceptó el mensaje. Copialo y enviálo desde el chat.", 502); }
}

/** La tienda abrió tu mensaje. Se anota aparte: no cambia el estado, ni el orden, ni el seguimiento. */
async function leyo(env, m) {
  const igsid = String(m.sender?.id ?? ""), cuando = Math.min(Date.now(), Number(m.timestamp) || Date.now());
  if (!/^\d{5,30}$/.test(igsid)) return;
  await cambiarArchivo(env, FICHAS, (todos) => {
    const p = Object.values(todos).find((x) => x.igsid === igsid);
    return !p || p.quien !== "yo" || p.leyo >= p.ultimo ? null : { nuevo: { ...todos, [p.cuenta]: { ...p, leyo: cuando } } };
  });
}

/** Pide los avisos de lectura a una cuenta ya conectada. Si Meta todavía no los tiene activados, prueba de nuevo al otro día. */
export async function suscribirVisto(env) {
  if (!conClaves(env)) return;
  const b = await leerR2(env, BOT), hoy = new Date().toISOString().slice(0, 10);
  if (!b?.ig?.id || b.avisoVisto === true || b.avisoVisto === hoy) return;
  const ok = await instagram(env, `${b.ig.id}/subscribed_apps?subscribed_fields=messages,messaging_seen`, { method: "POST" }).then((x) => x.success === true, (e) => (console.error("visto", e.message), false));
  await cambiarBot(env, { avisoVisto: ok || hoy });
}

async function procesar(env, m) {
  const eco = m.message.is_echo === true, igsid = String((eco ? m.recipient : m.sender)?.id ?? ""), mid = String(m.message.mid ?? "");
  if (!/^\d{5,30}$/.test(igsid) || !mid || m.message.is_deleted || m.message.is_self) return;
  const bot = (await leerR2(env, BOT)) ?? {};
  if (bot.vistos?.includes(mid)) return;
  const dato = { texto: String(m.message.text ?? "").slice(0, 600), igsid, cuando: Math.min(Date.now(), Number(m.timestamp) || Date.now()) };
  const fichas = (await leerR2(env, FICHAS)) ?? {};
  let cuenta = Object.values(fichas).find((p) => p.igsid === igsid)?.cuenta;
  // Solo se atiende a quien ya está en la lista o escribe "TIENDA". De los demás no se guarda nada.
  if (!cuenta && !eco) { const u = usuario((await instagram(env, `${igsid}?fields=username`)).username); if (u && (Object.hasOwn(fichas, u) || pideTienda(dato.texto))) cuenta = u; }
  const embudo = cuenta || eco ? await leerR2(env, EMBUDO) : null;
  if (!cuenta && eco) cuenta = paraQuien(fichas, dato, embudo);
  if (cuenta) {
    await cambiarArchivo(env, FICHAS, (todos) => {
      const p = todos[cuenta] ?? (!eco && pideTienda(dato.texto) ? { cuenta, estado: "Por contactar", empezo: "ellos", nota: "Escribió TIENDA", rubro: "Por confirmar", contacto: dato.cuando } : null);
      if (!p || p.mid === mid) return null;
      return { nuevo: { ...todos, [cuenta]: eco ? anotarEnvio(p, dato, embudo) : { ...alRecibir(p, dato, bot.activo), mid } } };
    });
  }
  await cambiarArchivo(env, BOT, (b) => ({ nuevo: { ...b, ultimo: Date.now(), ...(b.error && !eco && { error: "" }), vistos: [...(b.vistos ?? []), mid].slice(-200) } }));
}

/** Si ya le pasó el precio, no se lo vuelve a ofrecer. */
const YA_TIENE = "¿Querés que te comparta el precio?";
/** Lo que se puede contestar sin que toque un paso nuevo. */
const SUELTAS = ["otro", "incluye", "plazo", "precio", "pedidos"];
/** Si el último mensaje ya cerró con esa pregunta, no se la repite. */
const cierreSuelto = (p, antes) => { const c = retomar(p); return c && !plano(antes).includes(plano(c)) ? c : ""; };
/** Pasa una vez por minuto: contesta a quien dejó de escribir. */
export async function atender(env, ahora = Date.now()) {
  if (!conClaves(env) || !(await leerR2(env, BOT))?.activo) return;
  const fichas = Object.values((await leerR2(env, FICHAS)) ?? {}).filter((p) => p.espera && ahora >= (p.espera.h ?? p.espera.c + ESPERA));
  if (!fichas.length) return;
  const embudo = await leerR2(env, EMBUDO);
  for (const f of fichas) {
    const { espera, ...sola } = f;
    let intencion = ahora - espera.c > ATRASO ? "" : reciénLlega(f) && pideTienda(espera.t) ? "" : clasificar(espera.t);
    const antes = f.charla?.findLast((x) => x.de !== "tienda")?.t ?? "", datos = embudo?.datos ?? [], cupo = () => cupoIA(env), saluda = intencion === "saludo";
    if (saluda) intencion = "";
    const solo = intencion === "otro" && SALUDAN.test(plano(espera.t)) && !espera.t.includes("?"), brinda = intencion ? deseo(f, espera.t, ahora) : "";
    if (solo) intencion = "";
    if (intencion === "otro" && (await cupo())) intencion = await preguntar(env, espera.t, antes || (f.propuesta ? armarTexto(f, embudo?.pasos?.[0]?.m ?? "") : "")).catch((e) => { console.error("ia", e.message); return ""; });
    // Se le preguntó por su tienda: ese "sí" o "no" contesta eso, no acepta ni rechaza la propuesta.
    // Un asistente automático que no se reconoció por las palabras: no se contesta, lo mirás vos.
    if (intencion === "auto") intencion = "";
    if (quedoAhi(f) && ["otro", "pedidos"].includes(intencion) && !pregunta(espera.t)) intencion = "";
    if (f.abierta && ["si", "no"].includes(intencion) && !/interesa/.test(plano(espera.t))) intencion = "otro";
    // Dos preguntas juntas, y una es el precio: va el precio y la IA suma la otra respuesta.
    if (intencion === "otro" && !f.precio && preguntaPrecio(espera.t) && !esDelicado(espera.t)) intencion = "precio";
    const armado = (p, m) => { const [g, i] = RESPUESTAS[m] ?? []; if (!m || !embudo?.[g]?.[i]) return ""; const s = armarTexto(p, p.precio ? embudo[g][i].m.replace(YA_TIENE, "") : embudo[g][i].m); return m === "pensar" ? sinApuro(espera.t, s) : s; };
    // La IA escribe el paso con sus palabras, o contesta lo que preguntaron. Solo con datos aprobados y sin temas delicados.
    const previsto = elegir(f, intencion), base = armado(f, previsto), ultima = f.charla?.findLastIndex((x) => x.de !== "tienda") ?? -1, charla = (f.charla ?? []).slice(0, ultima + 1).slice(-8);
    let propio = "", abierta = false;
    if (solo) propio = puedeSuelta(f) ? gentileza(f, espera.t, brinda) : "";
    else if (saluda && !previsto && puedeSuelta(f) && retomar(f)) propio = `¡Hola!\n\n${retomar(f)}`;
    else if (datos.length && ahora - espera.c <= ATRASO && !esDelicado(espera.t) && (previsto ? LIBRES.includes(previsto) && !incompleto(base) : SUELTAS.includes(intencion) && puedeSuelta(f) && (intencion !== "otro" || pregunta(espera.t) || antes.includes("?")))) try {
      const sabido = f.precio && embudo.pasos?.[4]?.m ? embudo.pasos[4].m.split("\n").filter((x) => x.includes("$")) : [];
      // Nunca dos preguntas sin contestar. La que es sobre su tienda va una sola vez por charla, y solo a quien preguntó algo.
      const calla = !previsto && pendiente(f, antes, espera.t);
      const cierre = previsto ? cierreDe(f, previsto, base, retomar({ ...f, dichas: [...(f.dichas ?? []), previsto] })) : calla ? "" : cierreSuelto(f, antes);
      propio = await redactar(env, cupo, { dijo: espera.t, charla, paso: previsto, base, cierre, curioso: !previsto && !calla && !f.curioso && !f.abierta && pregunta(espera.t), datos, extra: sabido });
      abierta = propio.endsWith("?") && !(cierre && propio.endsWith(cierre));
      const link = previsto && /^https?:\/\/\S+$/m.exec(base)?.[0]; if (propio && link) propio = `${link}\n\n${propio}`;
    } catch (e) { console.error("ia", e.message); }
    // Se anota antes de mandar: si dos pasadas se cruzan, o escribís vos en el medio, no sale dos veces.
    const r = await cambiarArchivo(env, FICHAS, (todos) => {
      const p = todos[f.cuenta]; if (p?.espera?.c !== espera.c) return null;
      const manda = elegir(p, intencion), suyo = propio && manda === previsto && !incompleto(propio) ? propio : armado(p, manda), deseado = solo ? suyo : conDeseo(suyo, brinda), texto = incompleto(deseado) ? suyo : deseado;
      if (!manda && !previsto && propio && puedeSuelta(p)) {
        const { espera: _, ...q } = p, t = solo ? propio : conDeseo(propio, brinda);
        return { nuevo: { ...todos, [f.cuenta]: { ...cambiar(q, { contestado: true, estado: p.estado }, Date.now()), sueltas: (p.sueltas ?? 0) + 1, abierta, ...(abierta && { curioso: true }), ...(solo && { cortes: true }), charla: anotar(q, "bot", t) } }, texto: t };
      }
      if (!manda || incompleto(texto)) return { nuevo: { ...todos, [f.cuenta]: { ...p, espera: undefined } } };
      const q = contestar(p, manda, Date.now());
      return { nuevo: { ...todos, [f.cuenta]: { ...q, abierta: abierta && suyo === propio, charla: anotar(q, "bot", texto) } }, texto };
    });
    if (!r?.texto) continue;
    let salieron = 0;
    try { for (const x of partes(r.texto)) { await enviar(env, f.igsid, x); salieron++; } }
    catch (e) {
      console.error("bot", e.message);
      if (salieron) continue; // El link ya llegó: repetirlo sería peor que dejar el texto sin salir.
      // No salió: queda como si el bot no hubiera contestado, y te toca a vos.
      await cambiarArchivo(env, FICHAS, (todos) => { const p = todos[f.cuenta]; return p ? { nuevo: { ...todos, [f.cuenta]: { ...sola, mid: p.mid, humano: p.humano } } } : null; });
    }
  }
}

/** Dirección pública a la que avisa Instagram. Sin la firma de Meta no se lee nada. */
export async function avisoDeInstagram(req, env, url) {
  const no = () => new Response(null, { status: 403 });
  if (!conClaves(env)) return new Response(null, { status: 404 });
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
    else if (m?.read) await leyo(env, m);
  return new Response("ok");
}
