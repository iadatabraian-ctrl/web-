/* Quien comenta "TIENDA" en una publicación de @deploy.uy recibe un solo mensaje privado, el aprobado en el embudo ("pregunta"), y entra al panel.
   Los comentarios se leen una vez por minuto: que Meta los avise al instante exige su acceso avanzado. Meta permite un privado por comentario, hasta 7 días después.
   Permiso que necesita IG_TOKEN, además de los del bot: instagram_manage_comments. */
import { avisarYa } from "./avisos.js";
import { armarTexto, BOT, cambiarArchivo, conexion, CUENTA, EMBUDO, FICHAS, incompleto, instagram, leerR2, pideTienda, sumar } from "./bot.js";
import { RESPUESTAS } from "./cierre.js";
import { cambiar, usuario } from "./prospectos.js";

/** Privados por pasada: un pico de comentarios sale de a poco. */
export const POR_MINUTO = 5;
const VENCE = 6.5 * 86400000, PAUSA = 3600000, DICE = "Comentó TIENDA";

/** Una cuenta que nadie atendió todavía: la única que recibe el privado. Con las demás seguís vos. */
const sinCharla = (p) => !p || (p.estado === "Por contactar" && !p.propuesta && !p.humano && !p.igsid && !p.charla?.length);
const nueva = (cuenta, ahora) => ({ cuenta, rubro: "Por confirmar", nota: DICE, contacto: ahora });
/** La ficha cuando el privado va a salir: queda esperando a que cuente qué vende. */
export const alPreguntar = (p, cuenta, texto, ahora) => ({ ...cambiar({ ...nueva(cuenta, ahora), ...p, estado: "Por contactar", empezo: "ellos" }, { estado: "Pregunta hecha" }, ahora), dichas: ["pregunta"], charla: sumar({}, "bot", texto, ahora) });
/** La ficha cuando te toca a vos: queda primera en Hoy. */
export const teToca = (p, cuenta, ahora) => {
  const q = { ...nueva(cuenta, ahora), empezo: "ellos", estado: "Por contactar", ...p }, vuelve = ["Por contactar", "Pregunta hecha", "Contactado", "Descartado"].includes(q.estado);
  return { ...(vuelve ? cambiar(q, { estado: "Respondió" }, ahora) : { ...q, ultimo: ahora, proximo: 0, visto: false }), quien: "ellos", dijo: DICE, pide: "tienda" };
};

export async function revisarComentarios(env, ahora = Date.now()) {
  const bot = await leerR2(env, BOT); if (!bot?.activo || bot.comentaPausa > ahora) return;
  const ig = await conexion(env); if (!ig) return;
  const anotar = (x) => cambiarArchivo(env, BOT, (b) => ({ nuevo: { ...b, ...x } }));
  // Solo desde que se prende: los comentarios viejos ya los viste vos.
  if (!bot.comentaDesde) return anotar({ comentaDesde: ahora });
  let publicaciones;
  try { publicaciones = (await instagram(env, `${ig}/media?fields=id,comments.limit(50){id,text,username,timestamp}&limit=12`)).data ?? []; }
  catch (e) {
    console.error("comentarios", e.message);
    // Sin el permiso no tiene sentido insistir cada minuto.
    if (e.codigo && !e.pasajero) await anotar({ comentaPausa: ahora + PAUSA, comentaError: [3, 10, 200].includes(e.codigo) ? "A la clave le falta el permiso de comentarios" : `Instagram no dejó leer los comentarios (error ${e.codigo})` });
    return;
  }
  if (bot.comentaError) await anotar({ comentaError: "", comentaPausa: 0 });
  const desde = Math.max(bot.comentaDesde, ahora - VENCE), vistos = new Set(bot.comentados ?? []);
  const van = publicaciones.flatMap((m) => m.comments?.data ?? []).map((c) => ({ id: String(c.id), texto: c.text, cuenta: usuario(c.username), cuando: Date.parse(c.timestamp) }))
    .filter((c) => c.cuenta && c.cuenta !== CUENTA && c.cuando >= desde && !vistos.has(c.id) && pideTienda(c.texto)).sort((a, b) => a.cuando - b.cuando).slice(0, POR_MINUTO);
  if (!van.length) return;
  const [grupo, i] = RESPUESTAS.pregunta, aprobado = (await leerR2(env, EMBUDO))?.[grupo]?.[i]?.m;
  for (const c of van) {
    // Se anota antes de mandar: dos pasadas cruzadas no le escriben dos veces.
    if (!(await cambiarArchivo(env, BOT, (b) => (b.comentados?.includes(c.id) ? null : { nuevo: { ...b, comentados: [...(b.comentados ?? []), c.id].slice(-500) } })))) continue;
    const r = await cambiarArchivo(env, FICHAS, (todos) => {
      const p = Object.hasOwn(todos, c.cuenta) ? todos[c.cuenta] : undefined;
      // Comentó en dos publicaciones y ya recibió la pregunta: no hay nada que sumar.
      if (p?.estado === "Pregunta hecha" && p.dichas?.includes("pregunta")) return null;
      const texto = sinCharla(p) && aprobado ? armarTexto(p ?? { cuenta: c.cuenta }, aprobado) : "", sale = !incompleto(texto);
      return { nuevo: { ...todos, [c.cuenta]: sale ? alPreguntar(p, c.cuenta, texto, ahora) : teToca(p, c.cuenta, ahora) }, texto: sale ? texto : "" };
    });
    if (!r) continue;
    let salio = false;
    if (r.texto) try {
      const x = await instagram(env, `${ig}/messages`, { method: "POST", body: JSON.stringify({ recipient: { comment_id: c.id }, message: { text: r.texto } }) });
      salio = true;
      // Con este número se reconoce su respuesta cuando escriba.
      if (/^\d{5,30}$/.test(x.recipient_id ?? "")) await cambiarArchivo(env, FICHAS, (todos) => (todos[c.cuenta] ? { nuevo: { ...todos, [c.cuenta]: { ...todos[c.cuenta], igsid: String(x.recipient_id) } } } : null));
    } catch (e) {
      console.error("privado", e.message);
      if (!salio) await cambiarArchivo(env, FICHAS, (todos) => (todos[c.cuenta]?.estado === "Pregunta hecha" ? { nuevo: { ...todos, [c.cuenta]: { ...teToca({ ...todos[c.cuenta], dichas: [], charla: [] }, c.cuenta, ahora) } } } : null));
    }
    await avisarYa(env, { titulo: `${c.cuenta} comentó TIENDA`, texto: salio ? "El bot le escribió por privado." : "No salió el privado. Escribile vos.", tag: c.cuenta }).catch((e) => console.error("aviso", e.message));
  }
}
