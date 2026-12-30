import assert from "node:assert/strict";
import { test } from "node:test";
import { avisosDelMinuto, avisosDelPanel, cifrar, resumenDelDia, urgentes, vence } from "../src/avisos.js";

const b64 = (b) => Buffer.from(b).toString("base64url"), DIA = 86400000;
// Miércoles 30/12/2026, 16:00 de Uruguay.
const CUATRO = Date.UTC(2026, 11, 30, 19), ayer = CUATRO - DIA;
const f = (x) => ({ cuenta: "a", estado: "Contactado", quien: "yo", ultimo: CUATRO - 10 * DIA, ...x });

test("seguimientos: cuándo vencen y qué dice el aviso", () => {
  assert.equal(vence(f({ ultimo: ayer })), ayer + 3 * DIA);
  assert.equal(vence(f({ proximo: 7 })), 7);
  for (const x of [{ seguimientos: 1 }, { estado: "Descartado" }, { estado: "Por contactar" }, { quien: "ellos" }]) assert.equal(vence(f(x)), 0);
  assert.equal(vence(f({ estado: "Demo enviada", seguimientos: 1, ultimo: ayer })), ayer + 7 * DIA);
  assert.equal(resumenDelDia([], CUATRO), "");
  assert.equal(resumenDelDia([f({ proximo: ayer }), f({ proximo: CUATRO + 3600000 }), f({ proximo: CUATRO + DIA }), f({ estado: "Respondió", quien: "ellos" })], CUATRO), "1 tienda espera tu respuesta. 2 seguimientos para hoy, 1 atrasado");
});

async function celular() {
  const par = await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]), auth = crypto.getRandomValues(new Uint8Array(16)), pub = new Uint8Array(await crypto.subtle.exportKey("raw", par.publicKey));
  const hk = async (salt, k, info, n) => new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, await crypto.subtle.importKey("raw", k, "HKDF", false, ["deriveBits"]), n * 8));
  return { p256dh: b64(pub), auth: b64(auth), async abrir(m) {
    const sal = m.slice(0, 16), otra = m.slice(21, 86), publica = await crypto.subtle.importKey("raw", otra, { name: "ECDH", namedCurve: "P-256" }, false, []);
    const base = await hk(auth, new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: publica }, par.privateKey, 256)), Buffer.concat([Buffer.from("WebPush: info\0"), pub, otra]), 32);
    const k = await crypto.subtle.importKey("raw", await hk(sal, base, Buffer.from("Content-Encoding: aes128gcm\0"), 16), "AES-GCM", false, ["decrypt"]);
    const t = Buffer.from(await crypto.subtle.decrypt({ name: "AES-GCM", iv: await hk(sal, base, Buffer.from("Content-Encoding: nonce\0"), 12) }, k, m.slice(86)));
    assert.equal(t.at(-1), 2); return t.subarray(0, -1).toString();
  } };
}
test("aviso: el celular puede abrir lo cifrado", async () => { const c = await celular(); assert.equal(await c.abrir(await cifrar("¡Hola!", c)), "¡Hola!"); });

test("aviso: prueba al activar, uno por día a las 16, y olvida los celulares que ya no están", async () => {
  const caja = new Map([["crm/prospectos.json", JSON.stringify({ a: f({ proximo: ayer }) })]]);
  const env = { R2: { get: async (k) => (caja.has(k) ? { json: async () => JSON.parse(caja.get(k)) } : null), put: async (k, v) => { caja.set(k, v); return {}; } } };
  const c = await celular(), salen = []; let estado = 201;
  const pedir = async (url, o) => { salen.push([url, o]); return { status: estado }; };
  const { clave } = await avisosDelPanel(env, null);
  assert.match(clave, /^[\w-]{87}$/);
  assert.ok((await avisosDelPanel(env, { endpoint: "https://malo.test/x", ...c }, CUATRO, pedir)).error);
  assert.equal(salen.length, 0);
  const endpoint = "https://fcm.googleapis.com/fcm/send/uno";
  assert.deepEqual(await avisosDelPanel(env, { endpoint, p256dh: c.p256dh, auth: c.auth }, CUATRO, pedir), { ok: true });
  assert.match(await c.abrir(salen[0][1].body), /Avisos activados/);
  const [, t, firma, k] = /^vapid t=([\w-]+\.[\w-]+)\.([\w-]+), k=([\w-]+)$/.exec(salen[0][1].headers.Authorization);
  assert.equal(k, clave);
  assert.ok(await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, await crypto.subtle.importKey("raw", Buffer.from(k, "base64url"), { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]), Buffer.from(firma, "base64url"), Buffer.from(t)));
  await avisosDelMinuto(env, CUATRO - 60000, pedir); assert.equal(salen.length, 1);
  await avisosDelMinuto(env, CUATRO, pedir); await avisosDelMinuto(env, CUATRO + 60000, pedir); assert.equal(salen.length, 2);
  assert.match(await c.abrir(salen[1][1].body), /1 seguimiento para hoy, 1 atrasado/);
  estado = 410; await avisosDelMinuto(env, CUATRO + DIA, pedir); await avisosDelMinuto(env, CUATRO + 2 * DIA, pedir); assert.equal(salen.length, 3);
});

test("avisos: solo lo urgente, y una vez", () => {
  const v = {}, p = f({ nombre: "Uno", estado: "Respondió", quien: "ellos", entro: CUATRO - 60000 }), ver = (x, t = CUATRO, b) => urgentes([x], b, v, t).map((a) => a.titulo);
  assert.deepEqual(ver({ ...p, espera: { t: "hola" } }), []);
  assert.deepEqual(ver({ ...p, quien: "yo" }), []);
  assert.deepEqual(ver({ ...p, entro: CUATRO - 2 * DIA }), []);
  assert.deepEqual(ver(p), ["Uno te contestó"]);
  assert.deepEqual(ver(p, CUATRO + 60000), []);
  // Escribe tres veces seguidas: no suena tres veces. Si pide arrancar, sí.
  assert.deepEqual(ver({ ...p, entro: CUATRO + 60000 }, CUATRO + 120000), []);
  assert.deepEqual(ver({ ...p, entro: CUATRO + 60000, pide: "arrancar" }, CUATRO + 180000), ["Uno quiere arrancar"]);
  assert.deepEqual(ver({ ...p, entro: CUATRO + 60000, pide: "arrancar" }, CUATRO + 3600000), []);
  assert.deepEqual(ver({ ...p, quien: "yo" }, CUATRO, { error: "x" }), ["Instagram se desconectó"]);
  assert.deepEqual(ver({ ...p, quien: "yo" }, CUATRO, { error: "x" }), []);
});
