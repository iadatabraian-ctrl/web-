import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import servicio from "../src/index.js";
import { limpiarPublicacion, piezasSinUso, publicar, TARDE } from "../src/publicar.js";

const A = (n, ext = "jpg") => `${String(n).repeat(32)}.${ext}`, MIN = 60000;
function banco(t) {
  const M = new Map(); let n = 0;
  const R2 = {
    get: async (k) => { const o = M.get(k); return o ? { etag: o.e, body: o.b, json: async () => JSON.parse(o.b) } : null; },
    head: async (k) => { const o = M.get(k); return o ? { size: o.b.byteLength ?? o.b.length, httpEtag: o.e, httpMetadata: o.m } : null; },
    put: async (k, b, op = {}) => { if (op.onlyIf && M.get(k)?.e !== op.onlyIf.etagMatches) return null; M.set(k, { b, e: String(++n), m: op.httpMetadata }); return {}; },
    delete: async (k) => { for (const x of [k].flat()) M.delete(x); }, list: async ({ prefix }) => ({ objects: [...M.keys()].filter((k) => k.startsWith(prefix)).map((key) => ({ key, uploaded: new Date(0) })) }),
  };
  const env = { R2, ACTIVOS: "https://x", IG_TOKEN: "tk", IG_APP_SECRET: "s", IG_VERIFY: "v", DEV_SIN_LOGIN: "1" };
  M.set("crm/bot.json", { b: JSON.stringify({ ig: { id: "99", de: createHash("sha256").update("tk").digest("hex").slice(0, 16) } }), e: "b" });
  const ig = { pedidos: [], estado: "FINISHED", falla: null, c: 0 };
  t.mock.method(globalThis, "fetch", async (u, op) => {
    const ruta = String(u).split("/v27.0/")[1], cuerpo = op.body && JSON.parse(op.body); assert.equal(op.headers.Authorization, "Bearer tk");
    ig.pedidos.push([ruta, cuerpo]); const f = ig.falla?.(ruta); if (f) return f;
    if (ruta === "99/media") return Response.json({ id: `c${++ig.c}` });
    if (ruta === "99/media_publish") { ig.estado = "PUBLISHED"; return Response.json({ id: "m1" }); }
    if (ruta.startsWith("99/media?")) return Response.json({ data: [{ permalink: "https://www.instagram.com/p/hallada/", timestamp: new Date().toISOString() }] });
    return Response.json(ruta.startsWith("m1?") ? { permalink: "https://www.instagram.com/p/x/" } : { status_code: ig.estado });
  });
  t.mock.method(console, "error", () => {});
  const api = async (ruta, method, body) => { const r = await servicio.fetch(new Request(`http://localhost/panel/api/${ruta}`, { method, body, headers: { "X-Panel": "1", Origin: "http://localhost" } }), env); return [r.status, await r.json()]; };
  const todas = () => Object.values(JSON.parse(M.get("crm/publicaciones.json").b));
  return { M, env, ig, api, todas, veces: (r) => ig.pedidos.filter(([x]) => x === r).length };
}
const foto = new Uint8Array([0xff, 0xd8, 0xff, ...Array(20).fill(0)]), mp4 = new Uint8Array([0, 0, 0, 24, 102, 116, 121, 112, ...Array(20).fill(0)]);

test("publicar: qué se acepta", () => {
  const f = Date.now() + MIN, ok = (x) => limpiarPublicacion({ fecha: f, texto: "", ...x });
  assert.equal(ok({ archivos: [A(1)] }).tipo, "foto"); assert.equal(ok({ archivos: [A(1), A(2)] }).tipo, "carrusel");
  assert.deepEqual([ok({ archivos: [A(1, "mp4")], portada: A(2) }).tipo, ok({ archivos: [A(1, "mp4")], portada: A(2) }).portada], ["reel", A(2)]);
  assert.equal(ok({ archivos: [A(1)], aprobar: "si" }).estado, "borrador");
  for (const x of [{}, { archivos: [] }, { archivos: ["../crm/bot.json"] }, { archivos: [A(1), A(1)] }, { archivos: [A(1, "mp4"), A(2)] }, { archivos: [A(1)], texto: "a".repeat(2201) }, { archivos: [A(1)], texto: "#a ".repeat(31) }, { archivos: [A(1)], fecha: "x" }, { archivos: [A(1)], fecha: f - 20 * MIN, aprobar: true }]) assert.throws(() => ok(x), { status: 400 });
});

test("publicar: un reel sin aprobar no sale; aprobado sale una sola vez, aunque se crucen pasadas", async (t) => {
  const b = banco(t), [, v] = await b.api("pieza", "POST", mp4), [, p] = await b.api("pieza", "POST", foto);
  assert.equal((await b.api("pieza", "POST", new Uint8Array(30)))[0], 400);
  const baja = await servicio.fetch(new Request(`https://demos.deployuy.com/p/${v.archivo}`, { headers: { Range: "bytes=0-3" } }), b.env); assert.equal(baja.status, 206); assert.equal(baja.headers.get("Content-Type"), "video/mp4");
  assert.equal((await servicio.fetch(new Request("https://demos.deployuy.com/p/bot.json"), b.env)).status, 404);
  const fecha = Date.now() + MIN, cuerpo = { archivos: [v.archivo], portada: p.archivo, texto: "Hola", fecha };
  const [, g] = await b.api("publicacion", "POST", JSON.stringify(cuerpo)); await publicar(b.env, fecha + MIN); assert.equal(b.ig.pedidos.length, 0);
  await b.api("publicacion", "POST", JSON.stringify({ ...cuerpo, id: g.id, aprobar: true })); await publicar(b.env, fecha - 1); assert.equal(b.ig.pedidos.length, 0);
  await Promise.all([publicar(b.env, fecha), publicar(b.env, fecha)]);
  assert.deepEqual(b.ig.pedidos, [["99/media", { media_type: "REELS", video_url: `https://demos.deployuy.com/p/${v.archivo}`, cover_url: `https://demos.deployuy.com/p/${p.archivo}`, caption: "Hola", share_to_feed: true }]]);
  assert.equal((await b.api("publicacion", "POST", JSON.stringify({ ...cuerpo, id: g.id })))[0], 409); assert.equal((await b.api(`publicacion/${g.id}`, "DELETE"))[0], 409);
  b.ig.estado = "IN_PROGRESS"; await publicar(b.env, fecha + MIN); assert.equal(b.veces("99/media_publish"), 0);
  b.ig.estado = "FINISHED"; await Promise.all([publicar(b.env, fecha + 2 * MIN), publicar(b.env, fecha + 2 * MIN)]); await publicar(b.env, fecha + 9 * MIN);
  assert.equal(b.veces("99/media_publish"), 1); assert.equal(b.todas()[0].estado, "publicada"); assert.match(b.todas()[0].link, /\/p\/x/);
  const [, l] = await b.api("publicaciones", "GET"); assert.equal(l.conectado, true); assert.equal(l.lista[0].cont, undefined);
  await b.api(`publicacion/${g.id}`, "DELETE"); assert.equal(b.M.has(`p/${v.archivo}`), false); assert.equal(b.M.has(`p/${p.archivo}`), false);
});

const cargada = async (b, n, x = {}) => { const archivos = []; for (let i = 0; i < n; i++) archivos.push((await b.api("pieza", "POST", foto))[1].archivo); return (await b.api("publicacion", "POST", JSON.stringify({ archivos, texto: "T", fecha: Date.now(), aprobar: true, ...x })))[1]; };
test("publicar: el carrusel respeta el orden", async (t) => {
  const b = banco(t), p = await cargada(b, 3), a = Date.now() + 1000; for (let i = 0; i < 4; i++) await publicar(b.env, a + i * MIN);
  const c = b.ig.pedidos.filter(([r]) => r === "99/media").map(([, x]) => x); assert.deepEqual(c.slice(0, 3).map((x) => x.image_url.split("/p/")[1]), p.archivos); assert.equal(c[0].is_carousel_item, true);
  assert.deepEqual(c[3], { media_type: "CAROUSEL", children: "c1,c2,c3", caption: "T" }); assert.equal(b.todas()[0].estado, "publicada");
});

test("publicar: si se corta al publicar pero salió, no se repite", async (t) => {
  const b = banco(t); await cargada(b, 1); const a = Date.now() + 1000;
  b.ig.falla = (r) => { if (r === "99/media_publish") { b.ig.estado = "PUBLISHED"; throw new TypeError("corte"); } };
  await publicar(b.env, a); await publicar(b.env, a + MIN); assert.equal(b.todas()[0].estado, "saliendo"); await publicar(b.env, a + 2 * MIN);
  assert.equal(b.veces("99/media_publish"), 1); assert.match(b.todas()[0].link, /hallada/);
});

test("publicar: si nunca confirma, prueba dos veces y avisa", async (t) => {
  const b = banco(t); await cargada(b, 1); const a = Date.now() + 1000; b.ig.falla = (r) => { if (r === "99/media_publish") throw new TypeError("corte"); };
  for (let i = 0; i < 6; i++) await publicar(b.env, a + i * MIN); assert.equal(b.veces("99/media_publish"), 2); assert.match(b.todas()[0].error, /Mirá tu perfil/);
});

test("publicar: fallas claras, sin repetir ni salir tarde", async (t) => {
  const b = banco(t), a = Date.now() + 1000, error = () => b.todas().at(-1);
  await cargada(b, 1); b.ig.falla = () => Response.json({ error: { code: 10 } }, { status: 400 }); await publicar(b.env, a); await publicar(b.env, a + MIN); assert.equal(error().estado, "error"); assert.match(error().error, /falta el permiso/); assert.equal(b.ig.pedidos.length, 1);
  await cargada(b, 1); b.ig.falla = () => Response.json({ error: { code: 36003, error_subcode: 2207009 } }, { status: 400 }); await publicar(b.env, a); assert.match(error().error, /forma/);
  b.ig.falla = null; b.ig.pedidos.length = 0; await cargada(b, 1); await publicar(b.env, a + TARDE + MIN); assert.match(error().error, /a su hora/); assert.equal(b.ig.pedidos.length, 0);
  const p = error(), [s, otra] = await b.api("publicacion", "POST", JSON.stringify({ ...p, fecha: Date.now(), aprobar: true })); assert.equal(s, 200); assert.equal(otra.error, undefined); for (let i = 0; i < 3; i++) await publicar(b.env, a + i * MIN); assert.equal(error().estado, "publicada");
  await cargada(b, 1); b.env.IG_TOKEN = "otra"; await publicar(b.env, a); assert.match(error().error, /no está conectado/);
});

test("publicar: la limpieza no toca lo que está en uso", async (t) => {
  const b = banco(t), p = await cargada(b, 1); await b.api("pieza", "POST", foto);
  const sobran = await piezasSinUso(b.env, (await b.env.R2.list({ prefix: "p/" })).objects); assert.equal(sobran.length, 1); assert.notEqual(sobran[0], `p/${p.archivos[0]}`);
  await servicio.scheduled({ cron: "17 7 * * *" }, b.env); assert.equal(b.M.has(`p/${p.archivos[0]}`), true); assert.equal(b.M.has(sobran[0]), false);
});
