import assert from "node:assert/strict";
import { test } from "node:test";
import servicio, { insistir } from "../src/index.js";
import { entender, entenderCajas, MODELO, precioDe, tallesDe, TOPE } from "../src/leer.js";

test("precio: toma el de la unidad y se saltea lo que no lo es", () => {
  for (const [t, n] of [
    ["Camisa lino $1.890", 1890], ["$ 1890", 1890], ["1890 pesos", 1890], ["$U 2.490,00", 2490], ["💲990", 990], ["UYU 1 290", 1290], ["890$", 890],
    ["Antes $2.500\nAhora $1.990", 1990], ["antes: $2000 ahora: $1500", 1500], ["3 cuotas de $700 o $1.990 contado", 1990], ["3x $700, contado $1.900", 1900],
    ["Mayorista $900 / Minorista $1.390", 1390], ["Envío gratis a partir de $3.000. Vale $1.200", 1200], ["Envíos $250. Remera $790", 790],
    ["Consultas al 099 123 456", 0], ["U$S 45", 0], ["Talle 38 al 42", 0], ["Nueva temporada 2026", 0], ["", 0], ["$5", 0],
  ]) assert.equal(precioDe(t), n, t);
});

test("talles: listas, rangos y único", () => {
  for (const [t, n] of [["Talles: S, M y L", "S, M, L"], ["talle S al XL", "S, M, L, XL"], ["Talles 36 al 39", "36, 37, 38, 39"], ["Talle único", "Único"], ["Numeración 38/39/40", "38, 39, 40"], ["Talles S M L\nEnvíos a todo el país", "S, M, L"], ["Remera de algodón", ""], ["Talles disponibles", ""]]) assert.equal(tallesDe(t), n, t);
});

test("nombre: limpia la respuesta del modelo y no acepta cualquier cosa", () => {
  const r = (content) => entender({ choices: [{ message: { content } }] });
  assert.deepEqual(r('```json\n{"nombre":"camisa Floreada AZUL","tipo":"camisa"}\n```'), { nombre: "Camisa floreada azul", tipo: "camisa", zona: "arriba" });
  assert.deepEqual(entender({ response: '{"nombre":"Championes blancos","tipo":"calzado"}' }), { nombre: "Championes blancos", tipo: "calzado", zona: "calzado" });
  assert.equal(r('{"nombre":"<img src=x>","tipo":"x"}').nombre, "Img src x");
  assert.equal(r("No puedo ver la foto"), null);
  assert.equal(r('{"nombre":"","tipo":"camisa"}'), null);
  assert.equal(entender(undefined), null);
});

test("ruta de nombres: usa el modelo, cuenta el uso y corta en el tope gratis", async () => {
  const jpg = new Uint8Array(40); jpg.set([0xff, 0xd8, 0xff, 0xe0]);
  const guardado = {}, pedidos = [];
  const env = {
    DEV_SIN_LOGIN: "1", ACTIVOS: "https://v",
    R2: { get: async (k) => (guardado[k] ? { json: async () => JSON.parse(guardado[k]) } : null), put: async (k, v) => { guardado[k] = v; } },
    AI: { run: async (m, x) => { pedidos.push([m, x]); return { choices: [{ message: { content: '{"nombre":"Jean negro roto","tipo":"jean"}' } }] }; } },
  };
  const pedir = (ruta, body, e = env) => servicio.fetch(new Request(`http://localhost:3700/panel/api/${ruta}`, { method: "POST", body, headers: { "X-Panel": "1", Origin: "http://localhost:3700" } }), e, {});
  const r = await pedir("nombre", jpg);
  assert.deepEqual(await r.json(), { nombre: "Jean negro roto", tipo: "jean", zona: "abajo" });
  assert.equal(pedidos[0][0], MODELO);
  assert.equal(pedidos[0][1].messages[0].content[1].image_url.url, `data:image/jpeg;base64,${Buffer.from(jpg).toString("base64")}`);
  assert.equal(JSON.parse(guardado["crm/uso-nombres.json"]).n, 1);
  guardado["crm/uso-nombres.json"] = JSON.stringify({ dia: new Date().toISOString().slice(0, 10), n: TOPE });
  assert.equal((await pedir("nombre", jpg)).status, 429);
  assert.equal(pedidos.length, 1);
  assert.equal((await pedir("nombre", "hola, no soy una foto")).status, 400);
  assert.equal((await pedir("nombre", jpg, { ...env, AI: undefined })).status, 503);
  assert.deepEqual(await (await pedir("texto", "Jean $1.990\nTalles 36 al 38")).json(), { precio: 1990, talles: "36, 37, 38" });
});

test("ubicación: fracciones válidas, sin detalles chicos ni basura", () => {
  const r = (content) => entenderCajas({ choices: [{ message: { content } }] });
  // Respuesta real para una foto de zuecos con una pulsera.
  const c = r('```json\n[{"box_2d":[557,121,724,744],"label":"calzado"},{"box_2d":[431,789,637,1000],"label":"calzado"},{"box_2d":[285,717,383,923],"label":"joya"}]\n```');
  assert.deepEqual(c.map((x) => x.tipo), ["calzado", "calzado"]);
  assert.ok(Math.abs(c[0].x - 0.121) < 1e-9 && Math.abs(c[0].h - 0.167) < 1e-9);
  for (const t of ["", "no sé", "[]", '[{"box_2d":[0,0,10,10]}]', '[{"box_2d":["a",0,1,1]}]', "{}"]) assert.deepEqual(r(t), [], t);
});

test("errores pasajeros: repite, y corta cuando no tiene sentido repetir", async () => {
  let n = 0;
  assert.equal(await insistir(async () => { if (++n < 3) throw new Error("10001"); return "ok"; }, undefined, [0, 0, 0]), "ok");
  n = 0;
  await assert.rejects(insistir(async () => { n++; throw new Error("cupo"); }, () => true, [0, 0, 0]));
  assert.equal(n, 1);
  n = 0;
  await assert.rejects(insistir(async () => { n++; throw new Error("10001"); }, undefined, [0, 0]));
  assert.equal(n, 3);
});

test("si el almacenamiento no responde, el panel recibe un aviso claro y no una página de error", async () => {
  let n = 0;
  const env = { DEV_SIN_LOGIN: "1", ACTIVOS: "https://a", R2: { get: async () => { n++; throw new Error("get: 10001"); } } };
  const r = await servicio.fetch(new Request("http://localhost/panel/api/embudo"), env);
  assert.equal(r.status, 503); assert.match((await r.json()).error, /sigue guardado/); assert.equal(n, 4);
});
