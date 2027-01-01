import assert from "node:assert/strict";
import { createHash, createHmac } from "node:crypto";
import { test } from "node:test";
import servicio from "../src/index.js";
import { alEscribirVos, alRecibir as recibir, contestar, AZAR, ESPERA, armarTexto, clasificar, elegir, firmaValida, partes } from "../src/bot.js";
import { entenderIntencion } from "../src/cierre.js";
import { urgentes } from "../src/avisos.js";

/** Recibe y contesta en un paso, con la intención dada. */
const alRecibir = (p, dato, activo, intencion = clasificar(dato.texto)) => { const q = recibir(p, dato, activo, dato.cuando), manda = q.espera ? elegir(q, intencion) : undefined; return { p: manda ? contestar(q, manda, dato.cuando) : q, manda }; };
/** El reloj del bot, un minuto después. */
const minuto = async (t, env) => { const real = Date.now; const d = t.mock.method(Date, "now", () => real() + ESPERA + AZAR + 1000); try { await servicio.scheduled({ cron: "* * * * *" }, env); } finally { d.mock.restore(); } };
test("un link solo en su línea sale aparte y primero", () => {
  assert.deepEqual(partes("Este es un ejemplo.\nhttps://deployuy.com/demo/x\n\n¿Cómo cobran?"), ["https://deployuy.com/demo/x", "Este es un ejemplo.\n\n¿Cómo cobran?"]);
  assert.deepEqual(partes("Mirá https://deployuy.com/demo/x ahí"), ["Mirá https://deployuy.com/demo/x ahí"]);
  assert.deepEqual(partes("https://deployuy.com/demo/x"), ["https://deployuy.com/demo/x"]);
});

test("bot: solo un sí o un no sin dudas", () => {
  for (const t of ["Sí", "si!!", "Dale, pasala", "Hola! Sí, mandame", "ok 👍", "Bueno dale gracias", "Siii"]) assert.equal(clasificar(t), "si", t);
  for (const t of ["Claro, quiero verla", "Dale, mostrame", "mostrame", "Sí, quiero ver"]) assert.equal(clasificar(t), "ver", t);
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
test("bot: una firma ajena no pasa", async () => {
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
  poner("crm/bot.json", { activo: true, ig: { id: "99999", de: createHash("sha256").update("tk").digest("hex").slice(0, 16) } });
  const salio = []; let falla = false; const quien = { 11111: "tienda.uy", 22222: "otra.uy", 33333: "desconocida" };
  t.mock.method(globalThis, "fetch", async (u, op) => { u = String(u); assert.equal(op.headers.Authorization, "Bearer tk"); if (u.endsWith("/v27.0/99999/messages")) { if (falla) return Response.json({ error: { code: 10 } }, { status: 400 }); salio.push(JSON.parse(op.body)); return Response.json({ message_id: "m" }); } return Response.json({ username: quien[u.match(/v27\.0\/(\d+)/)[1]] }); });
  t.mock.method(console, "error", () => {});
  const aviso = (msg, firma) => { const b = JSON.stringify({ entry: [{ messaging: [msg] }] }); return servicio.fetch(new Request("https://demos.deployuy.com/ig", { method: "POST", body: b, headers: { "X-Hub-Signature-256": firma ?? `sha256=${createHmac("sha256", "sec").update(b).digest("hex")}` } }), env).then((r) => r.status); };
  const entra = (id, mid, text) => ({ sender: { id }, recipient: { id: "99999" }, timestamp: Date.now(), message: { mid, text } });

  assert.equal(await aviso(entra("11111", "a", "dale"), `sha256=${"0".repeat(64)}`), 403); assert.equal(ver().dijo, undefined);
  await Promise.all([aviso(entra("11111", "a", "Dale, pasala")), aviso(entra("11111", "a", "Dale, pasala"))]); await aviso(entra("11111", "a", "Dale, pasala"));
  assert.equal(salio.length, 0, "espera antes de contestar"); await servicio.scheduled({ cron: "* * * * *" }, env); assert.equal(salio.length, 0, "todavía no pasó el minuto");
  await Promise.all([minuto(t, env), minuto(t, env)]); await minuto(t, env);
  assert.deepEqual(salio, [{ recipient: { id: "11111" }, message: { text: "Mirá: https://deployuy.com/demo/casa-lima indumentaria" } }]);
  await aviso({ sender: { id: "99999" }, recipient: { id: "11111" }, timestamp: Date.now(), message: { mid: "e", is_echo: true, text: salio[0].message.text } });
  assert.equal(ver().humano, undefined);
  await aviso(entra("11111", "b", "Qué linda! cuánto sale?")); await minuto(t, env); assert.equal(salio.length, 1); assert.equal(ver().quien, "ellos"); assert.match(ver().dijo, /cuánto sale/);
  await aviso({ sender: { id: "99999" }, recipient: { id: "11111" }, timestamp: Date.now(), message: { mid: "f", is_echo: true, text: "Te cuento" } });
  assert.equal(ver().humano, true); assert.equal(ver().quien, "yo");
  falla = true; await aviso(entra("22222", "c", "sí")); await minuto(t, env); assert.equal(ver("otra.uy").espera, undefined); assert.equal(ver("otra.uy").quien, "ellos"); assert.equal(ver("otra.uy").bot, undefined); assert.equal(ver("otra.uy").dichas, undefined); falla = false;
  await aviso(entra("33333", "d", "sí")); await minuto(t, env); assert.equal(salio.length, 1); assert.equal(M.get("crm/prospectos.json").b.includes("33333"), false);

  const panel = (ruta, cuerpo) => servicio.fetch(new Request(`http://localhost/panel/api/${ruta}`, { method: "POST", body: JSON.stringify(cuerpo), headers: { "X-Panel": "1", Origin: "http://localhost" } }), env);
  assert.equal((await panel("responder", { cuenta: "tienda.uy", texto: "Sale tanto" })).status, 200); assert.equal(salio[1].message.text, "Sale tanto");
  poner("crm/prospectos.json", { "tienda.uy": { ...ver(), entro: Date.now() - 25 * 3600000 } }); assert.equal((await panel("responder", { cuenta: "tienda.uy", texto: "x" })).status, 409);
  const reto = (v) => servicio.fetch(new Request(`https://demos.deployuy.com/ig?hub.mode=subscribe&hub.verify_token=${v}&hub.challenge=123`), env);
  assert.equal(await (await reto("ver")).text(), "123"); assert.equal((await reto("no")).status, 403);
  assert.equal((await servicio.fetch(new Request("https://demos.deployuy.com/ig"), { ...env, IG_TOKEN: "" })).status, 404);
});

test("cierre: cada respuesta una vez, los pasos en orden y a vos te llega quien quiere demo o arrancar", () => {
  let p = ficha(); const va = (intencion, texto = "x") => { const r = alRecibir(p, { texto, igsid: "12345", cuando: Date.now() }, true, intencion); p = r.p; return r.manda; };
  assert.equal(va("si"), "ejemplo"); assert.equal(p.quien, "yo");
  assert.equal(va("incluye"), "incluye"); assert.equal(va("incluye"), undefined);
  assert.equal(va("precio"), "precio"); assert.equal(p.estado, "Precio enviado"); assert.equal(p.precio, true);
  assert.equal(va("caro"), "caro"); assert.equal(va("si"), undefined); assert.equal(p.quien, "ellos");
  assert.equal(va("arrancar"), "arrancar"); assert.equal(p.pide, "arrancar"); assert.equal(p.quien, "ellos"); assert.equal(p.estado, "Precio enviado");
  assert.equal(va("plazo"), "plazo"); assert.equal(p.pide, "arrancar"); assert.equal(p.quien, "ellos");
  assert.equal(va("pensar"), undefined, "tope por charla");
  p = ficha(); va("si"); assert.equal(va("pedidos"), "precio"); assert.equal(va("si"), "muestra"); assert.equal(p.pide, "muestra"); assert.equal(p.quien, "ellos"); assert.equal(va("pedidos"), undefined);
  p = ficha(); va("si"); assert.equal(va("ver"), "precio", "la muestra se ofrece después del precio"); assert.equal(elegir(ficha(), "pedidos"), undefined);
  p = ficha(); va("precio"); assert.equal(va("no"), undefined); assert.equal(p.estado, "Precio enviado");
  for (const x of ["despues", "otro", "toString", "__proto__"]) assert.equal(elegir(ficha(), x), undefined);
  assert.equal(elegir(ficha(), "caro"), undefined, "no contesta 'es caro' si no vio el precio");
});
test("cierre: si escribís vos el bot se calla; un mensaje aprobado no lo corta", () => {
  const e = { texto: "Te lo dejo distinto", cuando: 9 };
  assert.equal(elegir(alEscribirVos(ficha(), e), "precio"), undefined);
  assert.equal(elegir(alEscribirVos(ficha(), e, true), "precio"), "precio");
});
test("cierre: lo que diga la IA fuera de la lista no manda nada, y los textos salen completos", () => {
  for (const x of ["", "hola", '{"intencion":"descuento"}', '{"intencion":["si"]}', '{"intencion":"constructor"}']) assert.equal(entenderIntencion({ response: x }), "otro");
  assert.equal(entenderIntencion({ choices: [{ message: { content: '```json\n{"intencion":"precio"}\n```' } }] }), "precio");
  // Lunes 28/12/2026 -> miércoles, y pasado el 20 se propone el mes que sigue al próximo.
  assert.equal(armarTexto(ficha({ rubro: "Joyería" }), "[nombre de la tienda]: [rubro], stock, talles y cobro, el [día] o en [mes]", Date.UTC(2026, 11, 28, 15)), "Tienda: joyería, stock y cobro, el miércoles o en febrero");
  for (const x of ["avanzamos", "Sí, avancemos", "compartime", "dale compartímelo"]) assert.equal(clasificar(x), "si", x);
  const m = "¿Te paso un ejemplo de tienda de [rubro]?";
  assert.equal(armarTexto(ficha({ rubro: "Calzado" }), m), "¿Te paso un ejemplo de tienda de calzado?");
  // Sin rubro, o sin tienda de muestra para ese rubro, no dice "indumentaria" ni promete una que no existe.
  for (const rubro of [undefined, "", "Por confirmar", "Lentes"]) assert.equal(armarTexto(ficha({ rubro }), m), "¿Te paso un ejemplo de tienda online?");
  assert.equal(armarTexto(ficha({ rubro: "Lentes" }), "Venta de [rubro]"), "Venta de lentes");
  const n = "Online. [detalle]\n\nTengo una de ejemplo de [rubro] donde se compra.";
  assert.equal(armarTexto(ficha({ rubro: "Calzado", detalle: "Vi que hacen envíos." }), n), "Online. Vi que hacen envíos.\n\nTengo una de ejemplo de calzado donde se compra.");
  for (const rubro of ["", "Lentes"]) assert.equal(armarTexto(ficha({ rubro, detalle: "", ciudad: "Salto" }), n), "Online. \n\nTengo una de ejemplo donde se compra.");
});
test("cierre por /ig: pregunta a la IA, manda el texto aprobado y respeta el corte", async (t) => {
  const M = new Map(); let n = 0, consultas = 0, dice = "precio";
  const poner = (k, v) => M.set(k, { b: JSON.stringify(v), e: String(++n) }), ver = () => JSON.parse(M.get("crm/prospectos.json").b)["tienda.uy"];
  const R2 = { get: async (k) => { const o = M.get(k); return o ? { etag: o.e, json: async () => JSON.parse(o.b) } : null; }, put: async (k, b, op = {}) => { if (op.onlyIf && M.get(k)?.e !== op.onlyIf.etagMatches) return null; M.set(k, { b, e: String(++n) }); return {}; }, head: async () => null, list: async () => ({ objects: [] }), delete: async () => {} };
  const env = { R2, ACTIVOS: "https://x", IG_TOKEN: "tk", IG_APP_SECRET: "sec", IG_VERIFY: "ver", AI: { run: async () => { consultas++; if (dice === "falla") throw new Error("x"); return { response: `{"intencion":"${dice}"}` }; } } };
  poner("crm/prospectos.json", { "tienda.uy": ficha({ igsid: "11111" }) }); poner("crm/bot.json", { activo: true, ig: { id: "99999", de: createHash("sha256").update("tk").digest("hex").slice(0, 16) } });
  poner("crm/embudo.json", { bot: [{ m: "ej" }], pasos: [{ m: "a" }, { m: "b" }, { m: "Incluye [algo]" }, { m: "d" }, { m: "Sale tanto" }, { m: "Demora tanto" }], objeciones: [{ m: "caro" }, { m: "pensar" }] });
  const salio = []; t.mock.method(console, "error", () => {});
  t.mock.method(globalThis, "fetch", async (u, op) => { salio.push(JSON.parse(op.body).message.text); return Response.json({}); });
  const manda = (m) => { const b = JSON.stringify({ entry: [{ messaging: [m] }] }); return servicio.fetch(new Request("https://demos.deployuy.com/ig", { method: "POST", body: b, headers: { "X-Hub-Signature-256": `sha256=${createHmac("sha256", "sec").update(b).digest("hex")}` } }), env); };
  let i = 0; const entra = async (text) => { await escribe(text); await minuto(t, env); }, escribe = (text, atras = 0) => manda({ sender: { id: "11111" }, recipient: { id: "9" }, timestamp: Date.now() - atras, message: { mid: `m${i++}`, text } }), eco = (text) => manda({ sender: { id: "9" }, recipient: { id: "11111" }, timestamp: Date.now(), message: { mid: `m${i++}`, text, is_echo: true } });
  await entra("y qué valor tiene?"); assert.deepEqual(salio, ["Sale tanto"]); assert.equal(ver().estado, "Precio enviado"); assert.deepEqual(ver().charla.map((x) => x.de), ["tienda", "bot"]);
  dice = "incluye"; await entra("cómo es?"); assert.equal(salio.length, 1, "un texto con un hueco sin completar no sale"); assert.equal(ver().quien, "ellos");
  dice = "falla"; await entra("ajá"); assert.equal(salio.length, 1);
  await eco("Demora tanto"); assert.equal(ver().humano, undefined); await eco("Te hago un arreglo"); assert.equal(ver().humano, true);
  const antes = consultas; dice = "plazo"; await entra("cuándo?"); assert.equal(consultas, antes); assert.equal(salio.length, 1);
});

test("muestras: existen para cada rubro, no vencen, sus fotos están publicadas y el nombre queda reservado", async () => {
  const { existsSync } = await import("node:fs"), { MUESTRAS, fotoDeMuestra } = await import("../src/muestras.js"), { EJEMPLOS } = await import("../src/bot.js"), { slugLibre, vencida } = await import("../src/datos.js");
  for (const s of new Set(Object.values(EJEMPLOS))) { assert.equal(slugLibre(s), false); if (s === "casa-lima") continue; const d = MUESTRAS[s]; assert.ok(d.productos.length >= 15); assert.ok(d.productos.every((p) => p.sinFondo)); assert.equal(vencida(d), false); for (const p of d.productos) assert.ok(existsSync(new URL(`../../public/demo-app/${fotoDeMuestra(p.foto)}`, import.meta.url)), p.nombre); }
  const env = { ACTIVOS: "https://x/demo-app", R2: { get: async () => null, head: async () => null, put: async () => ({}), list: async () => ({ objects: [] }), delete: async () => {} } };
  const r = await servicio.fetch(new Request("https://demos.deployuy.com/d/casa-nacar"), env); assert.equal(r.status, 200); assert.match(await r.text(), /Tienda de ejemplo/);
  const f = await servicio.fetch(new Request(`https://demos.deployuy.com/f/${MUESTRAS["casa-nacar"].portada}`), env); assert.equal(f.headers.get("Location"), "https://x/demo-app/portadas/joyas-1.webp");
});

test("bot: se conecta desde el panel solo con la cuenta propia, queda apagado y una clave nueva obliga a conectar de nuevo", async (t) => {
  const M = new Map(); let cuentas = [{ id: "1", username: "ajena" }], ok = true; const pedidos = [];
  const R2 = { get: async (k) => (M.has(k) ? { etag: "e", json: async () => JSON.parse(M.get(k)) } : null), put: async (k, b) => { M.set(k, b); return {}; } };
  const env = { R2, ACTIVOS: "https://x", IG_TOKEN: "tk", IG_APP_SECRET: "sec", IG_VERIFY: "ver", DEV_SIN_LOGIN: "1" };
  t.mock.method(console, "error", () => {});
  t.mock.method(globalThis, "fetch", async (u, op) => { pedidos.push(`${op.method ?? "GET"} ${u}`); return String(u).includes("subscribed_apps") ? (ok ? Response.json({ success: true }) : Response.json({ error: { code: 100 } }, { status: 400 })) : Response.json({ data: cuentas }); });
  const va = (ruta, method = "GET", e = env) => servicio.fetch(new Request(`http://localhost/panel/api/${ruta}`, { method, headers: { "X-Panel": "1", Origin: "http://localhost" } }), e).then(async (r) => [r.status, await r.json()]);
  assert.equal((await va("bot", "GET", { ...env, IG_TOKEN: "", IG_APP_SECRET: "", IG_VERIFY: "" }))[1].faltan, null);
  assert.deepEqual((await va("bot", "GET", { ...env, IG_VERIFY: "" }))[1].faltan, ["IG_VERIFY"]);
  assert.equal((await va("bot"))[1].conectado, false);
  assert.equal((await va("bot/conectar", "POST"))[0], 502); assert.equal((await va("bot"))[1].conectado, false);
  cuentas = [{ id: "178", username: "deploy.uy" }]; ok = false; assert.match((await va("bot/conectar", "POST"))[1].error, /messages/); assert.equal((await va("bot"))[1].conectado, false);
  ok = true; const [st, b] = await va("bot/conectar", "POST"); assert.equal(st, 200); assert.equal(b.conectado, true); assert.equal(b.activo, false);
  assert.equal(pedidos.at(-1), "POST https://graph.facebook.com/v27.0/178/subscribed_apps?subscribed_fields=messages"); assert.equal(JSON.stringify([...M]).includes("tk"), false);
  assert.equal((await va("bot", "GET", { ...env, IG_TOKEN: "otra" }))[1].conectado, false);
});

test("bot: un sí después de 'qué incluye' pasa el precio, una sola vez", () => {
  const p = ficha({ charla: [{ de: "bot", t: "x", c: 1 }], dichas: ["ejemplo", "incluye"], bot: "ejemplo", estado: "Respondió" });
  assert.equal(elegir(p, "si"), "precio"); assert.equal(elegir({ ...p, precio: true }, "si"), "muestra");
});
test("bot: el precio cierra según lo que ya vio, y lo que cuentan de su tienda lo sigue Braian", () => {
  const t = "Va con tu logo y más.\n\nSale $1.\n\nTe preparo gratis una muestra con tu marca antes de que pagues nada. ¿Te interesa?", c = [{ de: "bot", t: "x", c: 1 }];
  assert.equal(armarTexto(ficha({}), t), t);
  assert.equal(armarTexto(ficha({ demoEnviada: true }), t), "Va con tu logo y más.\n\nSale $1.\n\n¿Avanzamos?");
  assert.equal(armarTexto(ficha({ dichas: ["incluye"] }), t), t.slice(t.indexOf("Sale")));
  assert.equal(armarTexto(ficha({ dichas: ["muestra"] }), t), "Va con tu logo y más.\n\nSale $1.\n\nLa muestra con tu marca la ves antes de pagar.");
  const p = ficha({ charla: c, dichas: ["precio"], precio: true, estado: "Precio enviado" });
  assert.equal(elegir(p, "si"), "muestra"); assert.equal(elegir({ ...p, demoEnviada: true }, "si"), "arrancar");
  for (const x of ["si", "instagram", "web", "no"]) assert.equal(elegir(ficha({ charla: c, dichas: ["ejemplo", "muestra"], bot: "ejemplo" }), x), undefined, x);
  assert.equal(elegir(ficha({ charla: c, dichas: ["ejemplo", "muestra"], bot: "ejemplo" }), "precio"), "precio");
});
test("bot: contesta bien en cualquier orden", () => {
  const en = (...orden) => { let p = ficha({}); return orden.map((x) => { p = { ...p, charla: [{ de: "tienda", t: "x", c: 1 }] }; const m = elegir(p, x); if (m) p = contestar(p, m, 1); return m ?? ""; }); };
  assert.deepEqual(en("precio", "ver", "si"), ["precio", "muestra", ""]);
  assert.deepEqual(en("plazo", "incluye", "precio", "caro", "ver", "ver", "arrancar"), ["plazo", "incluye", "precio", "caro", "ejemplo", "muestra", "arrancar"]);
  assert.deepEqual(en("arrancar", "precio", "incluye"), ["arrancar", "precio", "incluye"]);
  assert.equal(elegir(ficha({ demoEnviada: true, charla: [{ de: "vos", t: "x", c: 1 }] }), "ver"), undefined);
});
test("bot: junta lo que escriben seguido, no contesta mensajes viejos, se corta si te ocupás y el eco no borra 'Quiere su demo'", async (t) => {
  const M = new Map(); let n = 0;
  const poner = (k, v) => M.set(k, { b: JSON.stringify(v), e: String(++n) }), ver = () => JSON.parse(M.get("crm/prospectos.json").b)["tienda.uy"];
  const R2 = { get: async (k) => { const o = M.get(k); return o ? { etag: o.e, json: async () => JSON.parse(o.b) } : null; }, put: async (k, b, op = {}) => { if (op.onlyIf && M.get(k)?.e !== op.onlyIf.etagMatches) return null; M.set(k, { b, e: String(++n) }); return {}; }, head: async () => null, list: async () => ({ objects: [] }), delete: async () => {} };
  const env = { R2, ACTIVOS: "https://x", IG_TOKEN: "tk", IG_APP_SECRET: "sec", IG_VERIFY: "ver", DEV_SIN_LOGIN: "1" };
  const nueva = () => { poner("crm/prospectos.json", { "tienda.uy": ficha({ igsid: "11111" }) }); poner("crm/bot.json", { activo: true, ig: { id: "9", de: createHash("sha256").update("tk").digest("hex").slice(0, 16) } }); };
  poner("crm/embudo.json", { bot: [{ m: "Ejemplo" }, { m: "Chau" }, { m: "La preparamos" }, { m: "Avisado" }], pasos: [{ m: "-" }, { m: "-" }, { m: "-" }, { m: "-" }, { m: "Sale tanto" }] });
  const salio = []; t.mock.method(globalThis, "fetch", async (u, op) => { salio.push(JSON.parse(op.body).message.text); return Response.json({}); });
  let i = 0; const manda = (m) => { const b = JSON.stringify({ entry: [{ messaging: [m] }] }); return servicio.fetch(new Request("https://demos.deployuy.com/ig", { method: "POST", body: b, headers: { "X-Hub-Signature-256": `sha256=${createHmac("sha256", "sec").update(b).digest("hex")}` } }), env); };
  const escribe = (text, atras = 0) => manda({ sender: { id: "11111" }, recipient: { id: "9" }, timestamp: Date.now() - atras, message: { mid: `x${i++}`, text } }), eco = (text) => manda({ sender: { id: "9" }, recipient: { id: "11111" }, timestamp: Date.now() + 60000, message: { mid: `x${i++}`, text, is_echo: true } });
  const azar = t.mock.method(Math, "random", () => 1); nueva(); await escribe("Dale"); const h = ver().espera.h - ver().espera.c; assert.equal(h, ESPERA + AZAR); assert.ok(h + 60000 <= 3 * 60000, "nunca pasa de 3 minutos");
  { const real = Date.now, d = t.mock.method(Date, "now", () => real() + ESPERA + 60000); await servicio.scheduled({ cron: "* * * * *" }, env); d.mock.restore(); assert.equal(salio.length, 0, "respeta el rato al azar"); } azar.mock.restore();
  nueva(); await escribe("Hola!"); await escribe("Dale"); await escribe("mostrame"); await minuto(t, env); assert.deepEqual(salio, ["Ejemplo"]);
  await escribe("sí, dale"); await minuto(t, env); await escribe("sí"); await minuto(t, env); assert.deepEqual(salio, ["Ejemplo", "Sale tanto", "La preparamos"]);
  await eco("Ejemplo"); await eco("Sale tanto"); await eco("La preparamos"); assert.equal(ver().pide, "muestra"); assert.equal(ver().quien, "ellos"); assert.equal(ver().humano, undefined);
  nueva(); await escribe("sí"); await minuto(t, env); salio.length = 0; { const o = JSON.parse(M.get("crm/embudo.json").b); poner("crm/embudo.json", { ...o, pasos: [null, null, { m: "Incluye todo.\n\n¿Querés que te comparta el precio?" }].map((x) => x ?? { m: "-" }) }); poner("crm/prospectos.json", { "tienda.uy": { ...ver(), precio: true } }); }
  env.AI = { run: async () => ({ response: '{"intencion":"incluye"}' }) }; await escribe("qué trae?"); await minuto(t, env); assert.deepEqual(salio, ["Incluye todo."]); salio.push("-");
  nueva(); await escribe("Dale", 20 * 60000); await minuto(t, env); assert.equal(salio.length, 2); assert.equal(ver().quien, "ellos");
  nueva(); await escribe("Dale"); await eco("Hola, soy Braian"); await minuto(t, env); assert.equal(salio.length, 2); assert.equal(ver().humano, true);
  nueva(); await escribe("Dale"); await servicio.fetch(new Request("http://localhost/panel/api/prospecto", { method: "POST", body: JSON.stringify({ cuenta: "tienda.uy", contestado: true }), headers: { "X-Panel": "1", Origin: "http://localhost" } }), env); await minuto(t, env); assert.equal(salio.length, 2);
});

test("bot: quien escribe TIENDA sin estar en la lista entra al panel y se le pregunta qué vende", async (t) => {
  const M = new Map(); let n = 0;
  const R2 = { get: async (k) => { const o = M.get(k); return o ? { etag: o.e, json: async () => JSON.parse(o.b) } : null; }, put: async (k, b, op = {}) => { if (op.onlyIf && M.get(k)?.e !== op.onlyIf.etagMatches) return null; M.set(k, { b, e: String(++n) }); return {}; }, head: async () => null, list: async () => ({ objects: [] }), delete: async () => {} };
  const env = { R2, ACTIVOS: "https://x", IG_TOKEN: "tk", IG_APP_SECRET: "sec", IG_VERIFY: "ver" };
  const poner = (k, v) => M.set(k, { b: JSON.stringify(v), e: String(++n) }), ver = (c) => JSON.parse(M.get("crm/prospectos.json").b)[c];
  poner("crm/prospectos.json", {}); poner("crm/embudo.json", { bot: [{ m: "a" }, { m: "b" }, { m: "c" }, { m: "d" }, { m: "¿Qué vendés?" }] });
  poner("crm/bot.json", { activo: true, ig: { id: "99999", de: createHash("sha256").update("tk").digest("hex").slice(0, 16) } });
  const salio = [], quien = { 44444: "Nueva.UY", 55555: "curiosa" }; t.mock.method(console, "error", () => {});
  t.mock.method(globalThis, "fetch", async (u, op) => { u = String(u); if (u.endsWith("/messages")) { salio.push(JSON.parse(op.body).message.text); return Response.json({}); } return Response.json({ username: quien[u.match(/v27\.0\/(\d+)/)[1]] }); });
  let i = 0; const entra = async (id, text) => { const b = JSON.stringify({ entry: [{ messaging: [{ sender: { id }, recipient: { id: "99999" }, timestamp: Date.now(), message: { mid: `m${i++}`, text } }] }] }); await servicio.fetch(new Request("https://demos.deployuy.com/ig", { method: "POST", body: b, headers: { "X-Hub-Signature-256": `sha256=${createHmac("sha256", "sec").update(b).digest("hex")}` } }), env); await minuto(t, env); };

  await entra("55555", "qué linda tienda tenés"); assert.equal(ver("curiosa"), undefined); assert.equal(salio.length, 0);
  await entra("44444", "TIENDA!"); assert.deepEqual(salio, ["¿Qué vendés?"]);
  const p = ver("nueva.uy"); assert.equal(p.empezo, "ellos"); assert.equal(p.pide, "tienda"); assert.equal(p.quien, "ellos"); assert.equal(p.propuesta, undefined);
  const [aviso] = urgentes([p], {}, {}, Date.now()); assert.match(aviso.titulo, /escribió TIENDA/);
  await entra("44444", "tienda"); await entra("44444", "vendo ropa"); assert.equal(salio.length, 1, "pregunta una sola vez y después sigue la persona");
  assert.equal(ver("nueva.uy").pide, ""); assert.match(urgentes([ver("nueva.uy")], {}, {}, Date.now())[0].titulo, /te contestó/);
});
