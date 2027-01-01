import assert from "node:assert/strict";
import { createHash, createHmac } from "node:crypto";
import { test } from "node:test";
import servicio from "../src/index.js";
import { revisarComentarios } from "../src/comentarios.js";

const MIN = 60000;
function banco(t, fichas = {}, { texto = "¿Qué vendés?" } = {}) {
  const M = new Map(); let n = 0;
  const R2 = { get: async (k) => { const o = M.get(k); return o ? { etag: o.e, json: async () => JSON.parse(o.b) } : null; }, put: async (k, b, op = {}) => { if (op.onlyIf && M.get(k)?.e !== op.onlyIf.etagMatches) return null; M.set(k, { b, e: String(++n) }); return {}; }, head: async () => null, list: async () => ({ objects: [] }), delete: async () => {} };
  const env = { R2, ACTIVOS: "https://x", IG_TOKEN: "tk", IG_APP_SECRET: "sec", IG_VERIFY: "ver" }, poner = (k, v) => M.set(k, { b: JSON.stringify(v), e: String(++n) }), ver = (k) => JSON.parse(M.get(k).b), ahora = Date.now();
  poner("crm/prospectos.json", fichas); poner("crm/embudo.json", { bot: [{ m: "a" }, { m: "b" }, { m: "c" }, { m: "d" }, ...(texto ? [{ m: texto }] : [])] });
  poner("crm/bot.json", { activo: true, comentaDesde: ahora - 60 * MIN, ig: { id: "99999", de: createHash("sha256").update("tk").digest("hex").slice(0, 16) } });
  const ig = { salio: [], lecturas: 0, comentarios: [], leer: null, mandar: null };
  t.mock.method(console, "error", () => {});
  t.mock.method(globalThis, "fetch", async (u, op) => {
    u = String(u); if (u.includes("/99999/media?")) { ig.lecturas++; return ig.leer?.() ?? Response.json({ data: [{ id: "m1", comments: { data: ig.comentarios } }, { id: "m2" }] }); }
    if (u.endsWith("/99999/messages")) { const r = ig.mandar?.(); if (r) return r; ig.salio.push(JSON.parse(op.body)); return Response.json({ recipient_id: "44444", message_id: "x" }); }
    return Response.json({ username: "nueva.uy" });
  });
  const comenta = (id, username, text, atras = MIN) => ig.comentarios.push({ id, username, text, timestamp: new Date(ahora - atras).toISOString() });
  return { env, poner, ver, ig, comenta, ahora, pasa: (x = 0) => revisarComentarios(env, ahora + x), ficha: (c) => ver("crm/prospectos.json")[c] };
}

test("comentarios: TIENDA recibe un solo privado y entra al panel; lo demás no", async (t) => {
  const b = banco(t); b.comenta("c1", "Nueva.UY", "TIENDA 🙌"); b.comenta("c2", "curiosa", "qué linda tienda!"); b.comenta("c3", "deploy.uy", "TIENDA"); b.comenta("c4", "vieja", "tienda", 90 * MIN); b.comenta("c5", "nueva.uy", "tienda");
  await Promise.all([b.pasa(), b.pasa()]); await b.pasa(MIN);
  assert.deepEqual(b.ig.salio, [{ recipient: { comment_id: "c1" }, message: { text: "¿Qué vendés?" } }]);
  const p = b.ficha("nueva.uy"); assert.deepEqual([p.estado, p.quien, p.empezo, p.igsid, p.nota, p.dichas], ["Pregunta hecha", "yo", "ellos", "44444", "Comentó TIENDA", ["pregunta"]]); assert.deepEqual(Object.keys(b.ver("crm/prospectos.json")), ["nueva.uy"]);
  // Contesta por privado: te toca a vos y el bot no repite la pregunta.
  const c = JSON.stringify({ entry: [{ messaging: [{ sender: { id: "44444" }, recipient: { id: "9" }, timestamp: Date.now(), message: { mid: "r1", text: "Vendo ropa" } }] }] });
  await servicio.fetch(new Request("https://demos.deployuy.com/ig", { method: "POST", body: c, headers: { "X-Hub-Signature-256": `sha256=${createHmac("sha256", "sec").update(c).digest("hex")}` } }), b.env);
  assert.deepEqual([b.ficha("nueva.uy").quien, b.ficha("nueva.uy").dijo, b.ficha("nueva.uy").espera], ["ellos", "Vendo ropa", undefined]);
});

test("comentarios: con una charla empezada seguís vos; si estaba sin contactar, sale el privado", async (t) => {
  const b = banco(t, { conocida: { cuenta: "conocida", estado: "Precio enviado", propuesta: true, precio: true, quien: "yo", empezo: "yo", nota: "x" }, lista: { cuenta: "lista", nombre: "Lista", estado: "Por contactar", empezo: "yo", rubro: "Calzado", nota: "buena" } });
  b.comenta("c1", "conocida", "tienda"); b.comenta("c2", "lista", "Tienda"); await b.pasa();
  assert.equal(b.ig.salio.length, 1); assert.equal(b.ig.salio[0].recipient.comment_id, "c2");
  assert.deepEqual([b.ficha("conocida").estado, b.ficha("conocida").quien, b.ficha("conocida").pide], ["Precio enviado", "ellos", "tienda"]); assert.deepEqual([b.ficha("lista").nota, b.ficha("lista").rubro, b.ficha("lista").estado], ["buena", "Calzado", "Pregunta hecha"]);
});

test("comentarios: si el privado no sale o falta el texto aprobado, te toca a vos y no se repite", async (t) => {
  const b = banco(t); b.comenta("c1", "nueva", "tienda"); b.ig.mandar = () => Response.json({ error: { code: 10 } }, { status: 400 }); await b.pasa(); await b.pasa(MIN); assert.deepEqual([b.ficha("nueva").quien, b.ficha("nueva").pide, b.ficha("nueva").estado, b.ficha("nueva").charla], ["ellos", "tienda", "Respondió", []]);
  b.ig.mandar = null; b.poner("crm/embudo.json", { bot: [] }); b.comenta("c2", "otra", "tienda"); await b.pasa(2 * MIN); assert.equal(b.ficha("otra").pide, "tienda"); assert.equal(b.ig.salio.length, 0);
});

test("comentarios: sin permiso avisa en el panel y espera una hora; apagado no lee", async (t) => {
  const b = banco(t); b.ig.leer = () => Response.json({ error: { code: 10 } }, { status: 400 }); await b.pasa(); await b.pasa(MIN); assert.equal(b.ig.lecturas, 1); assert.match(b.ver("crm/bot.json").comentaError, /permiso/);
  b.ig.leer = null; await b.pasa(61 * MIN); assert.equal(b.ig.lecturas, 2); assert.equal(b.ver("crm/bot.json").comentaError, "");
  b.poner("crm/bot.json", { ...b.ver("crm/bot.json"), activo: false }); await b.pasa(70 * MIN); assert.equal(b.ig.lecturas, 2);
  b.comenta("c1", "nueva", "tienda"); b.poner("crm/bot.json", { ...b.ver("crm/bot.json"), activo: true, comentaDesde: 0 }); await b.pasa(71 * MIN); await b.pasa(72 * MIN); assert.equal(b.ig.salio.length, 0);
});
