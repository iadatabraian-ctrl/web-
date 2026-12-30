import assert from "node:assert/strict";
import { test } from "node:test";
import servicio from "../src/index.js";
import { ALTO, ANCHO, CUANTAS, MODELO_ESCENA, pedidoDeEscena, TOPE_ESCENAS } from "../src/escena.js";

const jpg = new Uint8Array(40); jpg.set([0xff, 0xd8, 0xff, 0xe0]);
const armar = (run) => {
  const g = {}, env = {
    DEV_SIN_LOGIN: "1", ACTIVOS: "https://v", AI: { run },
    R2: { get: async (k) => (g[k] ? { etag: "e", json: async () => JSON.parse(g[k]) } : null), put: async (k, v) => { g[k] = v; return {}; } },
  };
  const pedir = (ruta, body = jpg, e = env, h = { "X-Panel": "1", Origin: "http://localhost:3700" }) => servicio.fetch(new Request(`http://localhost:3700/panel/api/${ruta}`, { method: "POST", body, headers: h }), e);
  return { g, env, pedir };
};

test("escena: manda la foto real, descuenta del día y corta en el tope", async () => {
  const pedidos = [], { g, env, pedir } = armar(async (m, x) => { pedidos.push([m, await new Response(x.multipart.body, { headers: { "Content-Type": x.multipart.contentType } }).formData()]); return { image: Buffer.from(jpg).toString("base64") }; });
  const r = await pedir("escena?n=5");
  assert.equal(r.status, 200);
  assert.equal(r.headers.get("Content-Type"), "image/jpeg");
  assert.equal(r.headers.get("X-Quedan"), String(TOPE_ESCENAS - 1));
  assert.deepEqual(new Uint8Array(await r.arrayBuffer()), jpg);
  const [m, f] = pedidos[0];
  assert.equal(m, MODELO_ESCENA);
  assert.equal(f.get("prompt"), pedidoDeEscena(5 % CUANTAS));
  assert.deepEqual(new Uint8Array(await f.get("input_image_0").arrayBuffer()), jpg);
  assert.ok(ANCHO * ALTO <= 1024 * 1024 && f.get("width") === String(ANCHO));
  for (const n of ["", "-1", "x", "1.5"]) await pedir(`escena?n=${n}`);
  assert.ok(pedidos.slice(1).every(([, x]) => x.get("prompt") === pedidoDeEscena(0)));
  g["crm/uso-escenas.json"] = JSON.stringify({ dia: new Date().toISOString().slice(0, 10), n: TOPE_ESCENAS });
  assert.equal((await pedir("escena?n=0")).status, 429);
  assert.equal(pedidos.length, 5);
  g["crm/uso-escenas.json"] = JSON.stringify({ dia: "2020-01-01", n: TOPE_ESCENAS });
  assert.equal((await pedir("escena?n=0")).headers.get("X-Quedan"), String(TOPE_ESCENAS - 1));
  assert.equal((await pedir("escena", "no soy una foto")).status, 400);
  assert.equal((await pedir("escena", jpg, { ...env, AI: undefined })).status, 503);
  assert.equal((await pedir("escena", jpg, env, {})).status, 403);
});

test("escena: si el modelo falla avisa y no reintenta", async () => {
  for (const run of [async () => { throw new Error("x"); }, async () => ({})]) {
    let n = 0; const { pedir } = armar(async (...a) => { n++; return run(...a); });
    assert.equal((await pedir("escena?n=0")).status, 502);
    assert.equal(n, 1);
  }
});
