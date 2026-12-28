import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { test } from "node:test";
import servicio from "../src/index.js";
import { alRecibir, cifrar, clasificar, descifrar, firmaValida } from "../src/bot.js";

test("bot: solo un sí o un no sin dudas", () => {
  for (const t of ["Sí", "si!!", "Dale, pasala", "Hola! Sí, mandame", "ok 👍", "Claro, quiero verla", "Bueno dale gracias", "Siii"]) assert.equal(clasificar(t), "si", t);
  for (const t of ["No", "no gracias", "Hola, no me interesa", "Gracias pero no", "No, por ahora no"]) assert.equal(["no", "otro"].includes(clasificar(t)), true, t);
  assert.equal(clasificar("no gracias"), "no");
  for (const t of ["Sí, pero ya tengo web", "sí? cuánto sale", "Cuánto cuesta?", "ok pero no tengo plata", "gracias", "👍", "", "si claro como no", "no sé, contame", "dale y de dónde sos", "ok, ¿es gratis?"]) assert.equal(clasificar(t), "otro", t);
  assert.equal(clasificar("¡Hola! Gracias por escribirnos, en breve te respondemos. Sí hacemos envíos"), "auto");
  assert.equal(clasificar("Hola buenas tardes"), "saludo");
});

const ficha = (x = {}) => ({ cuenta: "tienda.uy", nombre: "Tienda", rubro: "Indumentaria", estado: "Contactado", quien: "yo", propuesta: true, contacto: 1, ultimo: 1, ...x });
test("bot: una sola vez por chat y nunca sobre una persona, una demo o un rubro sin muestra", () => {
  const va = (p, texto, activo = true) => alRecibir(p, { texto, igsid: "12345", cuando: 5 }, activo);
  assert.equal(va(ficha(), "dale").manda, "ejemplo");
  for (const p of [ficha({ bot: "ejemplo" }), ficha({ humano: true }), ficha({ estado: "Demo enviada", demoEnviada: true }), ficha({ estado: "Precio enviado", precio: true }), ficha({ rubro: "Por confirmar" }), ficha({ estado: "Respondió" })]) { const r = va(p, "dale"); assert.equal(r.manda, undefined); assert.equal(r.p.quien, "ellos"); }
  assert.equal(va(ficha(), "dale", false).manda, undefined);
  assert.equal(va(ficha({ estado: "Precio enviado", precio: true }), "no gracias").p.estado, "Precio enviado");
  const h = va(ficha(), "Hola!"); assert.equal(h.manda, undefined); assert.equal(va(h.p, "sí, pasala").manda, "ejemplo");
  assert.equal(va(ficha(), "Gracias por comunicarte").p.estado, "Contactado");
  assert.equal(va(ficha(), "no gracias").p.estado, "Descartado");
});
test("bot: la clave guardada no se lee sin el secreto, y una firma ajena no pasa", async () => {
  const c = await cifrar("clave", "s"); assert.equal(c.includes("clave"), false); assert.equal(await descifrar(c, "s"), "clave"); await assert.rejects(descifrar(c, "otro"));
  const b = new TextEncoder().encode("{}"), f = `sha256=${createHmac("sha256", "s").update("{}").digest("hex")}`;
  assert.equal(await firmaValida(b, f, "s"), true); assert.equal(await firmaValida(b, f, "x"), false); assert.equal(await firmaValida(b, f, ""), false); assert.equal(await firmaValida(b, "", "s"), false);
});

test("bot: recorrido completo por /ig, con aviso repetido, eco, envío manual y falla de Instagram", async (t) => {
  const M = new Map(); let n = 0;
  const R2 = { get: async (k) => { const o = M.get(k); return o ? { etag: o.e, json: async () => JSON.parse(o.b) } : null; }, put: async (k, b, op = {}) => { if (op.onlyIf && M.get(k)?.e !== op.onlyIf.etagMatches) return null; M.set(k, { b, e: String(++n) }); return {}; }, head: async () => null, list: async () => ({ objects: [] }), delete: async () => {} };
  const env = { R2, ACTIVOS: "https://x", IG_TOKEN: "tk", IG_APP_SECRET: "sec", IG_VERIFY: "ver", DEV_SIN_LOGIN: "1" };
  const poner = (k, v) => M.set(k, { b: JSON.stringify(v), e: String(++n) }), ver = (c = "tienda.uy") => JSON.parse(M.get("crm/prospectos.json").b)[c];
  poner("crm/prospectos.json", { "tienda.uy": ficha(), "otra.uy": ficha({ cuenta: "otra.uy" }) });
  poner("crm/embudo.json", { bot: [{ m: "Mirá: (link del ejemplo) [rubro]" }, { m: "¡Gracias!" }] });
  poner("crm/bot.json", { activo: true });
  const salio = []; let falla = false; const quien = { 11111: "tienda.uy", 22222: "otra.uy", 33333: "desconocida" };
  t.mock.method(globalThis, "fetch", async (u, op) => { u = String(u); assert.equal(op.headers.Authorization, "Bearer tk"); if (u.includes("/me/messages")) { if (falla) return Response.json({ error: { code: 10 } }, { status: 400 }); salio.push(JSON.parse(op.body)); return Response.json({ message_id: "m" }); } return Response.json({ username: quien[u.match(/v24\.0\/(\d+)/)[1]] }); });
  t.mock.method(console, "error", () => {});
  const aviso = (msg, firma) => { const b = JSON.stringify({ entry: [{ messaging: [msg] }] }); return servicio.fetch(new Request("https://demos.deployuy.com/ig", { method: "POST", body: b, headers: { "X-Hub-Signature-256": firma ?? `sha256=${createHmac("sha256", "sec").update(b).digest("hex")}` } }), env).then((r) => r.status); };
  const entra = (id, mid, text) => ({ sender: { id }, recipient: { id: "99999" }, timestamp: Date.now(), message: { mid, text } });

  assert.equal(await aviso(entra("11111", "a", "dale"), `sha256=${"0".repeat(64)}`), 403); assert.equal(ver().dijo, undefined);
  await Promise.all([aviso(entra("11111", "a", "Dale, pasala")), aviso(entra("11111", "a", "Dale, pasala"))]); await aviso(entra("11111", "a", "Dale, pasala"));
  assert.deepEqual(salio, [{ recipient: { id: "11111" }, message: { text: "Mirá: https://deployuy.com/demo/casa-lima indumentaria" } }]);
  await aviso({ sender: { id: "99999" }, recipient: { id: "11111" }, timestamp: Date.now(), message: { mid: "e", is_echo: true, text: salio[0].message.text } });
  assert.equal(ver().humano, undefined);
  await aviso(entra("11111", "b", "Qué linda! cuánto sale?")); assert.equal(salio.length, 1); assert.equal(ver().quien, "ellos"); assert.match(ver().dijo, /cuánto sale/);
  await aviso({ sender: { id: "99999" }, recipient: { id: "11111" }, timestamp: Date.now(), message: { mid: "f", is_echo: true, text: "Te cuento" } });
  assert.equal(ver().humano, true); assert.equal(ver().quien, "yo");
  falla = true; await aviso(entra("22222", "c", "sí")); assert.equal(ver("otra.uy").quien, "ellos"); assert.equal(ver("otra.uy").bot, "falló"); falla = false;
  await aviso(entra("33333", "d", "sí")); assert.equal(salio.length, 1); assert.equal(M.get("crm/prospectos.json").b.includes("33333"), false);

  const panel = (ruta, cuerpo) => servicio.fetch(new Request(`http://localhost/panel/api/${ruta}`, { method: "POST", body: JSON.stringify(cuerpo), headers: { "X-Panel": "1", Origin: "http://localhost" } }), env);
  assert.equal((await panel("responder", { cuenta: "tienda.uy", texto: "Sale tanto" })).status, 200); assert.equal(salio[1].message.text, "Sale tanto");
  poner("crm/prospectos.json", { "tienda.uy": { ...ver(), entro: Date.now() - 25 * 3600000 } }); assert.equal((await panel("responder", { cuenta: "tienda.uy", texto: "x" })).status, 409);
  const reto = (v) => servicio.fetch(new Request(`https://demos.deployuy.com/ig?hub.mode=subscribe&hub.verify_token=${v}&hub.challenge=123`), env);
  assert.equal(await (await reto("ver")).text(), "123"); assert.equal((await reto("no")).status, 403);
  assert.equal((await servicio.fetch(new Request("https://demos.deployuy.com/ig"), { ...env, IG_TOKEN: "" })).status, 404);
});
