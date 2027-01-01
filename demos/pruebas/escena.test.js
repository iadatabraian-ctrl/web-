import assert from "node:assert/strict";
import { test } from "node:test";
import { limpiar } from "../src/datos.js";
import servicio from "../src/index.js";
import { ALTO, ANCHO, MODELO_CATALOGO, MODELO_ESCENA, pedidoDeEscena, TIPOS_ESCENA, TOPE_CATALOGO, TOPE_ESCENAS } from "../src/escena.js";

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
  const r = await pedir("escena?con=persona&n=5&zona=calzado&quien=m");
  assert.equal(r.status, 200);
  assert.equal(r.headers.get("Content-Type"), "image/jpeg");
  assert.equal(r.headers.get("X-Quedan"), String(TOPE_ESCENAS - 1));
  assert.deepEqual(new Uint8Array(await r.arrayBuffer()), jpg);
  const [m, f] = pedidos[0];
  assert.equal(m, MODELO_ESCENA);
  assert.equal(f.get("prompt"), pedidoDeEscena({ con: "persona", n: 5 % TIPOS_ESCENA.persona, zona: "calzado", quien: "m" }));
  assert.deepEqual(new Uint8Array(await f.get("input_image_0").arrayBuffer()), jpg);
  assert.ok(ANCHO * ALTO <= 1024 * 1024 && f.get("width") === String(ANCHO));
  for (const n of ["", "-1", "x", "1.5"]) await pedir(`escena?n=${n}`);
  assert.ok(pedidos.slice(1).every(([, x]) => x.get("prompt") === pedidoDeEscena({ n: 0 })));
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

test("escena: personas adultas, y nada escrito por afuera llega al pedido", () => {
  for (let n = 0; n < TIPOS_ESCENA.persona; n++) for (const zona of ["calzado", "arriba", "abajo", "entera", "extra"]) for (const quien of ["m", "h", "mh"]) {
    const t = pedidoDeEscena({ con: "persona", n, zona, quien });
    assert.match(t, /around 30 years old, clearly an adult/); assert.doesNotMatch(t, /undefined/);
  }
  assert.equal(new Set(Array.from({ length: TIPOS_ESCENA.fondo }, (_, n) => pedidoDeEscena({ con: "fondo", n }))).size, TIPOS_ESCENA.fondo);
  assert.equal(pedidoDeEscena({ con: "persona", n: 0, zona: "constructor", quien: "a child" }), pedidoDeEscena({ con: "persona", n: 0 }));
});

test("escena: catálogo, rearma la prenda y deja los objetos como son", () => {
  const de = (zona) => pedidoDeEscena({ con: "catalogo", n: 0, zona });
  const todas = ["calzado", "arriba", "abajo", "entera", "extra"].map(de);
  assert.equal(new Set(todas).size, 5); assert.doesNotMatch(todas.join(), /undefined/);
  for (const z of ["arriba", "abajo", "entera"]) { assert.match(de(z), /Rebuild its silhouette/); assert.doesNotMatch(de(z), /keep its shape/); }
  for (const z of ["calzado", "extra"]) { assert.match(de(z), /keep its shape/); assert.doesNotMatch(de(z), /mannequin|ironed/); }
  assert.equal(de("constructor"), de("extra"));
});

test("escena: el catálogo usa el modelo grande hasta su tope y después sigue con el chico", async () => {
  const usados = [], { g, pedir } = armar(async (m) => { usados.push(m); return { image: Buffer.from(jpg).toString("base64") }; });
  g["crm/uso-escenas.json"] = JSON.stringify({ dia: new Date().toISOString().slice(0, 10), n: 1 });
  await pedir("escena?con=fondo&n=0");
  for (let i = 0; i <= TOPE_CATALOGO; i++) assert.equal((await pedir("escena?con=catalogo&zona=arriba&n=0")).status, 200);
  assert.deepEqual(usados, [MODELO_ESCENA, ...Array(TOPE_CATALOGO).fill(MODELO_CATALOGO), MODELO_ESCENA]);
});

test("escena: otro ángulo, según sea prenda u objeto", () => {
  const de = (zona) => Array.from({ length: TIPOS_ESCENA.angulo }, (_, n) => pedidoDeEscena({ con: "angulo", n, zona }));
  for (const z of ["calzado", "arriba"]) { assert.equal(new Set(de(z)).size, TIPOS_ESCENA.angulo); assert.doesNotMatch(de(z).join(), /undefined/); }
  assert.notDeepEqual(de("calzado"), de("arriba")); assert.deepEqual(de("extra"), de("calzado"));
});

test("más fotos por producto: solo de esa demo, sin repetir y hasta 5", () => {
  const id = "aaaaaaaaaaaaaaaa", f = (n, de = id) => `${de}/${String(n).padStart(12, "0")}.webp`;
  const { demo } = limpiar({ id, nombre: "Prueba", productos: [1, 2, 3].map((n) => ({ foto: f(n), precio: 100, mas: n === 1 ? [f(1), f(10), f(10), f(11, "bbbbbbbbbbbbbbbb"), "x", null, f(12), f(13), f(14), f(15), f(16)] : undefined })) });
  assert.deepEqual(demo.productos[0].mas, [10, 12, 13, 14, 15].map((n) => f(n)));
  assert.deepEqual(demo.productos[1].mas, []);
});
