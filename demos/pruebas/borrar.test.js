import assert from "node:assert/strict";
import { test } from "node:test";
import servicio from "../src/index.js";

test("panel: borra un lead entero, sin tocar a los demás ni a un cliente", async () => {
  let b = JSON.stringify({ luna: { cuenta: "luna", estado: "Contactado" }, sol: { cuenta: "sol", estado: "Cerrado" } }), e = 1, choca = false;
  const env = { DEV_SIN_LOGIN: "1", R2: { get: async () => ({ etag: String(e), json: async () => JSON.parse(b) }), put: async (_, x, op) => { if (choca || op.onlyIf?.etagMatches !== String(e)) return null; b = x; e++; return {}; } } };
  const pide = async (c, h = { "X-Panel": "1", Origin: "http://localhost" }) => (await servicio.fetch(new Request(`http://localhost/panel/api/prospecto/${c}`, { method: "DELETE", headers: h }), env, { waitUntil() {} })).status;
  assert.equal(await pide("luna", {}), 403); assert.equal(await pide("nadie"), 404); assert.equal(await pide("__proto__"), 404); assert.equal(await pide("sol"), 409);
  choca = true; assert.equal(await pide("luna"), 409); choca = false;
  assert.deepEqual(Object.keys(JSON.parse(b)), ["luna", "sol"]);
  assert.equal(await pide("luna"), 200); assert.deepEqual(Object.keys(JSON.parse(b)), ["sol"]);
});
