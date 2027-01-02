import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { test } from "node:test";
import { avisoDeInstagram } from "../src/bot.js";

test("un aviso de lectura marca la ficha sin cambiar estado ni turno", async () => {
  let datos = JSON.stringify({ a: { cuenta: "a", igsid: "55555", quien: "yo", estado: "Contactado", ultimo: 1000 }, b: { cuenta: "b", igsid: "66666", quien: "ellos", ultimo: 1000 } });
  const env = { IG_APP_SECRET: "s", IG_TOKEN: "t", IG_VERIFY: "v", R2: { get: async () => ({ etag: "1", json: async () => JSON.parse(datos), text: async () => datos }), put: async (_, x) => ((datos = String(x)), {}) } };
  const cuerpo = JSON.stringify({ entry: [{ messaging: ["55555", "66666"].map((id) => ({ sender: { id }, timestamp: 2000, read: { mid: "x" } })) }] });
  const firma = "sha256=" + createHmac("sha256", "s").update(cuerpo).digest("hex");
  const r = await avisoDeInstagram(new Request("https://x/ig", { method: "POST", body: cuerpo, headers: { "X-Hub-Signature-256": firma } }), env);
  assert.equal(r.status, 200);
  const f = JSON.parse(datos);
  assert.deepEqual([f.a.leyo, f.a.estado, f.a.quien, f.a.ultimo, f.b.leyo], [2000, "Contactado", "yo", 1000, undefined]);
});
