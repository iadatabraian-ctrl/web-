import assert from "node:assert/strict";
import test from "node:test";
import servicio from "../src/index.js";
import { mcp } from "../src/mcp.js";

const almacen = () => {
  const M = new Map(); let n = 0;
  return { M, get: async (k) => { const o = M.get(k); return o ? { etag: o.e, json: async () => JSON.parse(o.b) } : null; }, put: async (k, b, op = {}) => { if (op.onlyIf && M.get(k)?.e !== op.onlyIf.etagMatches) return null; M.set(k, { b, e: String(++n) }); return {}; } };
};

test("conector: sin el login no entra; lee, anota sin pisar y agrega", async () => {
  const R2 = almacen(), env = { R2, ACCESS_TEAM: "t", ACCESS_AUD_MCP: "" };
  assert.equal((await servicio.fetch(new Request("https://demos.deployuy.com/mcp", { method: "POST" }), env)).status, 403);
  await R2.put("crm/prospectos.json", JSON.stringify({ "tienda.uy": { cuenta: "tienda.uy", estado: "Contactado", empezo: "yo", propuesta: true, nota: "vio", igsid: "123", espera: { c: 1 } } }));
  const pedir = (method, params, headers = {}) => mcp(new Request("https://demos.deployuy.com/mcp", { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }) }), env, Date.parse("2026-12-30T12:00:00-03:00"));
  const usar = async (name, args) => { const r = (await (await pedir("tools/call", { name, arguments: args })).json()).result; return r.isError ? r.content[0].text : JSON.parse(r.content[0].text); };
  const ver = () => JSON.parse(R2.M.get("crm/prospectos.json").b);
  assert.equal((await pedir("tools/list", {}, { Origin: "https://otro.com" })).status, 403);
  assert.equal((await (await pedir("tools/list")).json()).result.tools.length, 6);
  assert.equal((await usar("ver", { cuenta: "@tienda.uy" })).igsid, undefined);
  await usar("anotar", { cuenta: "tienda.uy", nota: "pidió precio", estado: "Precio enviado", proximo: "2027-01-02" });
  const p = ver()["tienda.uy"];
  assert.equal(p.nota, "vio · pidió precio"); assert.equal(p.estado, "Precio enviado"); assert.equal(p.proximo, Date.parse("2027-01-02T09:00:00-03:00")); assert.equal(p.espera, undefined);
  assert.equal((await usar("resumen", {})).precio_enviado, 1);
  assert.match(await usar("anotar", { cuenta: "tienda.uy", estado: "Por contactar" }), /no se puede/);
  assert.match(await usar("agregar", { cuenta: "tienda.uy" }), /ya está/);
  await usar("agregar", { cuenta: "nueva.uy", nombre: "Nueva", rubro: "Calzado" });
  assert.equal(ver()["nueva.uy"].estado, "Por contactar"); assert.equal(ver()["nueva.uy"].nombre, "Nueva");
  assert.equal((await usar("buscar", { texto: "nueva" })).encontradas, 1);
  assert.equal(JSON.parse(R2.M.get("crm/mcp-cambios.json").b)[0].antes.estado, "Contactado");
});
