import assert from "node:assert/strict";
import { test } from "node:test";
import { dispositivo, resumir, sumarVisita } from "../src/visitas.js";
import servicio from "../src/index.js";

const A = "Mozilla/5.0 (Linux; Android 14; 22101316G Build/UP1A.231005.007; wv) AppleWebKit/537.36", B = "Mozilla/5.0 (Linux; Android 13; SM-G981U1 Build/TP1A.220624.014; wv) AppleWebKit/537.36";
test("dispositivo: modelo cuando el navegador lo dice", () => {
  assert.equal(dispositivo(A), "Xiaomi 22101316G"); assert.equal(dispositivo(B), "Samsung SM-G981U1");
  assert.equal(dispositivo("Mozilla/5.0 (Linux; Android 10; K) AppleWebKit"), "Android");
  assert.equal(dispositivo("Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X)"), "iPhone");
  assert.equal(dispositivo("Mozilla/5.0 (Windows NT 10.0; Win64; x64)"), "Computadora con Windows");
  assert.equal(dispositivo("Mozilla/5.0 (Linux; Android 13; <img src=x> Build/1)").includes("<"), false);
  assert.equal(dispositivo(null), "Otro dispositivo");
});
test("visitas: una fila por dispositivo, los míos juntos y sin contar", () => {
  let v = { n: 3, ultima: 5 };
  v = sumarVisita(v, A, {}, 10); v = sumarVisita(v, A, {}, 20); v = sumarVisita(v, B, {}, 30); v = sumarVisita(v, B, { panel: true }, 40); v = sumarVisita(v, "x", { yo: true }, 50);
  assert.equal(v.n, 6);
  let r = resumir(v); assert.deepEqual(r.filas.map((f) => [f.quien, f.n, f.ultima]), [["Samsung SM-G981U1", 1, 40], ["Xiaomi 22101316G", 2, 20], ["Vos", 1, 50]]); assert.equal(r.filas[0].panel, 40); assert.equal(r.viejas, 3);
  r = resumir(v, ["Xiaomi 22101316G"]); assert.deepEqual(r.filas.map((f) => [f.quien, f.n, f.ultima]), [["Samsung SM-G981U1", 1, 40], ["Vos", 3, 50]]); assert.equal(r.n, 4); assert.equal(r.ultima, 40);
  assert.equal(resumir(null), null); assert.deepEqual(resumir({ n: 2, ultima: 7 }), { n: 2, ultima: 7, filas: [], viejas: 2 });
  for (let i = 0; i < 30; i++) v = sumarVisita(v, `(Linux; Android 13; Modelo${i} Build/1)`, {}, 100 + i); assert.equal(Object.keys(v.equipos).length, 12);
});
test("visitas por /v y 'Soy yo' desde el panel", async () => {
  const M = new Map(), R2 = { get: async (k) => { const o = M.get(k); return o ? { etag: "1", json: async () => JSON.parse(o) } : null; }, put: async (k, b) => (M.set(k, b), {}), head: async (k) => (M.has(k) ? {} : null), list: async () => ({ objects: [] }), delete: async () => {} };
  const env = { R2, ACTIVOS: "https://x", DEV_SIN_LOGIN: "1" }; M.set("d/una-tienda.json", "{}");
  const v = (q, ua) => servicio.fetch(new Request(`https://demos.deployuy.com/v/una-tienda${q}`, { method: "POST", headers: { "User-Agent": ua } }), env);
  assert.equal((await v("", A)).status, 204); await v("?panel", B); await v("?yo", A);
  const g = JSON.parse(M.get("v/una-tienda.json")); assert.equal(g.n, 1); assert.deepEqual(Object.keys(g.equipos).sort(), ["Samsung SM-G981U1", "Xiaomi 22101316G", "yo"]);
  const robot = new Request("https://demos.deployuy.com/v/una-tienda", { method: "POST", headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Edg/159" } }); Object.defineProperty(robot, "cf", { value: { asn: 32934 } });
  assert.equal((await servicio.fetch(robot, env)).status, 204); assert.equal(JSON.parse(M.get("v/una-tienda.json")).n, 1, "el robot de Meta no cuenta");
  const p = (x, h = { "X-Panel": "1", Origin: "http://localhost" }) => servicio.fetch(new Request("http://localhost/panel/api/equipo", { method: "POST", body: JSON.stringify(x), headers: h }), env);
  assert.equal((await p({ quien: "Xiaomi 22101316G", mio: true })).status, 200); assert.equal(M.get("crm/mis-equipos.json"), '["Xiaomi 22101316G"]');
  await p({ quien: "Xiaomi 22101316G", mio: false }); assert.equal(M.get("crm/mis-equipos.json"), "[]");
  assert.equal((await p({ quien: "yo", mio: true })).status, 400); assert.equal((await p({ quien: "a", mio: true }, {})).status, 403);
});

test("el panel muestra las tiendas de ejemplo con su rubro", async () => {
  const R2 = { get: async () => null, put: async () => ({}), head: async () => null, list: async () => ({ objects: [] }), delete: async () => {} };
  const l = await (await servicio.fetch(new Request("http://localhost/panel/api/demos"), { R2, ACTIVOS: "https://x", DEV_SIN_LOGIN: "1" })).json();
  assert.deepEqual(l.map((d) => [d.slug, d.bot, d.muestra, !!d.editada]).sort(), [["casa-anden", "calzado y carteras", true, false], ["casa-nacar", "joyería y relojería", true, false]]);
});
