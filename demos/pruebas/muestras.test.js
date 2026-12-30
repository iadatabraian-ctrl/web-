import assert from "node:assert/strict";
import { test } from "node:test";
import servicio from "../src/index.js";
import { limpiar, SIEMPRE } from "../src/datos.js";
import { MUESTRAS } from "../src/muestras.js";

function almacen() {
  const M = new Map(), bytes = async (b) => new Uint8Array(await new Response(b).arrayBuffer());
  const ficha = (o) => ({ size: o.b.length, httpEtag: '"e"', httpMetadata: o.m });
  return { M, R2: {
    get: async (k, op) => { const o = M.get(k); if (!o) return null; const b = op?.range ? o.b.slice(op.range.offset, op.range.offset + op.range.length) : o.b; return { ...ficha(o), body: b, json: async () => JSON.parse(new TextDecoder().decode(b)) }; },
    head: async (k) => (M.has(k) ? ficha(M.get(k)) : null),
    put: async (k, b, op) => { M.set(k, { b: await bytes(b), m: op?.httpMetadata }); return {}; },
    list: async ({ prefix }) => ({ objects: [...M.keys()].filter((k) => k.startsWith(prefix)).map((key) => ({ key, uploaded: new Date() })) }),
    delete: async (k) => { for (const x of [k].flat()) M.delete(x); },
  } };
}
const armar = () => {
  const { M, R2 } = almacen(), env = { R2, ACTIVOS: "https://x/demo-app", DEV_SIN_LOGIN: "1" };
  const pide = (ruta, op = {}) => servicio.fetch(new Request(`http://localhost${ruta}`, op), env);
  const panel = (ruta, method = "GET", body) => pide(`/panel/api/${ruta}`, { method, body: body && (body instanceof Uint8Array ? body : JSON.stringify(body)), headers: { "X-Panel": "1", Origin: "http://localhost" } });
  return { M, pide, panel };
};

test("muestras: se editan desde el panel con el mismo link, no vencen, no se borran y vuelven a la original", async () => {
  const { M, pide, panel } = armar(), d = MUESTRAS["casa-nacar"];
  assert.equal((await panel("demo", "POST", { ...d, id: "0".repeat(16), productos: [] })).status, 400);
  assert.equal((await panel("demo", "POST", { ...MUESTRAS["casa-anden"], slug: "casa-nacar" })).status, 404, "no se pisa una con los datos de otra");
  const r = await panel("demo", "POST", { ...d, nombre: "Casa Perla" }); assert.equal(r.status, 200); assert.equal((await r.json()).slug, "casa-nacar");
  const g = await (await panel("demos")).json(), una = g.filter((x) => x.slug === "casa-nacar");
  assert.equal(g.length, 2); assert.equal(una.length, 1); assert.deepEqual([una[0].nombre, una[0].editada, una[0].muestra, una[0].vence, una[0].bot], ["Casa Perla", true, true, SIEMPRE, "joyería y relojería"]);
  assert.match(await (await pide("/d/casa-nacar")).text(), /Casa Perla[^]*Tienda de ejemplo/);
  assert.equal((await panel("demo/casa-nacar", "DELETE")).status, 409); assert.ok(M.has("d/casa-nacar.json"));
  assert.equal((await panel("demo/casa-nacar/original", "POST")).status, 200); assert.match(await (await pide("/d/casa-nacar")).text(), /Casa Nácar/);
  assert.equal((await panel("demo/otra/original", "POST")).status, 404);
});

test("video propio: se guarda por lo que es, se entrega por partes y solo sirve para su demo", async () => {
  const { pide, panel } = armar(), id = MUESTRAS["casa-nacar"].id, mp4 = new Uint8Array(100); mp4.set([0, 0, 0, 24, 102, 116, 121, 112]);
  assert.equal((await panel(`video?id=${id}`, "POST", new Uint8Array(50))).status, 400);
  assert.equal((await panel(`video?id=${id}`, "POST", new Uint8Array(6e6 + 1))).status, 413);
  assert.equal((await panel("video?id=x", "POST", mp4)).status, 400);
  const { video } = await (await panel(`video?id=${id}`, "POST", mp4)).json(); assert.match(video, new RegExp(`^${id}/[a-f0-9]{12}\\.mp4$`));
  const parte = async (Range) => { const r = await pide(`/f/${video}`, { headers: Range ? { Range } : {} }); return [r.status, r.headers.get("Content-Range"), (await r.arrayBuffer()).byteLength]; };
  assert.deepEqual(await parte(), [200, null, 100]); assert.deepEqual(await parte("bytes=0-1"), [206, "bytes 0-1/100", 2]);
  assert.deepEqual(await parte("bytes=90-"), [206, "bytes 90-99/100", 10]); assert.deepEqual(await parte("bytes=100-"), [416, "bytes */100", 0]);
  await panel("demo", "POST", { ...MUESTRAS["casa-nacar"], video });
  const r = await pide("/d/casa-nacar"), t = await r.text(); assert.ok(t.includes(`src="http://localhost/f/${video}"`)); assert.match(r.headers.get("Content-Security-Policy"), /media-src http:\/\/localhost https:\/\/x\/demo-app\/;/);
  assert.equal(limpiar({ ...MUESTRAS["casa-anden"], video }).demo.video, ""); assert.equal(limpiar({ ...MUESTRAS["casa-anden"], video: "../x" }).demo.video, "");
});

test("el link viejo de Casa Ruta lleva al nuevo, también en el panel", async () => {
  const { default: w } = await import("../src/index.js"), env = { R2: { get: async () => null, head: async () => null }, ACTIVOS: "http://v" };
  for (const p of ["", "/panel"]) { const r = await w.fetch(new Request(`http://localhost/d/nike${p}`), env); assert.equal(r.status, 302); assert.equal(r.headers.get("Location"), `https://deployuy.com/demo/casa-ruta${p}`); }
});
