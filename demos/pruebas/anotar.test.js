import assert from "node:assert/strict";
import { test } from "node:test";
import { alRecibir, anotarEnvio, paraQuien } from "../src/bot.js";
import { cambiar } from "../src/prospectos.js";

const H = 3600000, T = Date.UTC(2026, 11, 31, 15);
const E = {
  pasos: [{ m: "¡Hola, [nombre de la tienda]! Soy Ana. [detalle]\n\nHago tiendas. ¿Te comparto un ejemplo de tienda de [rubro]?" }, { m: "Tu demo está lista" }, { m: "-" }, { m: "-" }, { m: "Sale tanto" }],
  seguimientos: [{ m: "¿Qué te falta definir?" }, { m: "-" }, { m: "-" }, { m: "Hola, [nombre de la tienda]. Te escribí hace unos días." }],
};
const f = (cuenta, x = {}) => ({ cuenta, nombre: cuenta, rubro: "Calzado", estado: "Por contactar", empezo: "yo", quien: "", ...x });
const dato = (texto, cuando = T, igsid = "55555") => ({ texto, cuando, igsid }), hola = (n, d = "Vi sus botas.") => `¡Hola, ${n}! Soy Ana. ${d}\n\nHago tiendas. ¿Te comparto un ejemplo de tienda de calzado?`;
const lista = (...l) => Object.fromEntries(l.map((p) => [p.cuenta, p]));

test("primer mensaje: reconoce a quién fue y lo anota, con el detalle que sea", () => {
  const L = lista(f("Luna"), f("Luna Roja"), f("Sol")), d = dato(hola("Luna Roja", "Me gustó lo que escribí a mano."));
  assert.equal(paraQuien(L, d, E), "Luna Roja"); assert.equal(paraQuien(L, dato(hola("Luna")), E), "Luna");
  const p = anotarEnvio(L["Luna Roja"], d, E);
  assert.deepEqual([p.estado, p.quien, p.ultimo, p.contacto, p.igsid, p.humano, p.solo], ["Contactado", "yo", T, T, "55555", undefined, T]);
  assert.ok(alRecibir(p, dato("sí", T + H), true, T + H).espera, "el bot puede seguir la charla");
});
test("primer mensaje: si no es seguro, no adivina", () => {
  const L = lista(f("a", { nombre: "Sol" }), f("b", { nombre: "Sol" }), f("c", { nombre: "Mar", estado: "Descartado" }), f("d", { nombre: "Río", igsid: "1" }));
  for (const t of [hola("Sol"), hola("Mar"), hola("Río"), "Hola Sol, ¿cómo va?", "Feliz año, tío", ""]) assert.equal(paraQuien(L, dato(t), E), undefined, t);
});
test("copiado desde el panel: vale aunque lo hayas cambiado o se repita el nombre", () => {
  const t = "Buenas, soy Ana, vi las botas", b = cambiar(f("b", { nombre: "Sol" }), { saliendo: t }, T - H), L = lista(f("a", { nombre: "Sol" }), b);
  assert.equal(b.estado, "Por contactar"); assert.equal(paraQuien(L, dato(t), E), "b"); assert.equal(paraQuien(L, dato(t, T + 30 * H), E), undefined, "vence al día");
  const p = anotarEnvio(b, dato(t), E); assert.deepEqual([p.estado, p.humano, p.saliendo], ["Contactado", undefined, undefined]);
});
test("seguimiento: suma uno por vez y no se duplica con el toque", () => {
  const p = f("Sol", { estado: "Contactado", propuesta: true, quien: "yo", ultimo: T - 72 * H, proximo: 9 }), t = "Hola, Sol. Te escribí hace unos días.";
  assert.equal(paraQuien(lista(p), dato(t), E), "Sol");
  const q = anotarEnvio(p, dato(t), E); assert.deepEqual([q.seguimientos, q.ultimo, q.proximo, q.humano], [1, T, 0, undefined]);
  assert.equal(cambiar(q, { seguimiento: true }, T + 60000).seguimientos, 1, "el toque no suma otro");
  assert.equal(anotarEnvio(q, dato("Ah, y feliz año", T + H), E).seguimientos, 1, "seguir escribiendo es el mismo");
  assert.equal(anotarEnvio(cambiar(p, { seguimiento: true }, T - 60000), dato(t), E).seguimientos, 1, "si lo tocaste antes, tampoco");
  assert.equal(anotarEnvio(q, dato("¿Lo pudiste ver?", T + 80 * H), E).seguimientos, 2);
  assert.equal(cambiar(q, { seguimiento: true }, T + 80 * H).seguimientos, 2, "el toque de otro día sí cuenta");
});
test("contestarle no es un seguimiento; el precio y la demo cambian el estado", () => {
  const p = f("Sol", { estado: "Respondió", propuesta: true, quien: "ellos", ultimo: T - 40 * H, entro: T - 40 * H, igsid: "55555" });
  const q = anotarEnvio(p, dato("Te cuento"), E); assert.deepEqual([q.estado, q.seguimientos ?? 0, q.quien, q.humano], ["Respondió", 0, "yo", true]);
  assert.deepEqual([anotarEnvio(p, dato("Sale tanto"), E).estado, anotarEnvio(p, dato("Tu demo está lista"), E).estado], ["Precio enviado", "Demo enviada"]);
  assert.equal(anotarEnvio({ ...p, estado: "Cerrado", quien: "yo" }, dato("Gracias por la compra"), E).seguimientos ?? 0, 0);
});
