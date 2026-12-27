import test from "node:test";
import assert from "node:assert/strict";
import { evaluar, filtrar } from "../herramientas/filtrar-tiendas.mjs";

const op = { minimo: 7000, hoy: Date.parse("2026-12-27T12:00:00Z") };
const tienda = (x = {}) => ({ username: "tienda.uy", followersCount: 9000, biography: "Ropa de mujer. Envíos a todo el país", latestPosts: [{ timestamp: "2026-12-20T10:00:00Z", caption: "" }], ...x });
const motivo = (x) => evaluar(tienda(x), op).motivo;

test("pasa una tienda uruguaya activa, con envíos y sin web", () => assert.equal(evaluar(tienda(), op).pasa, true));
test("cada filtro descarta por su motivo", () => {
  assert.equal(motivo({ followersCount: 6999 }), "pocos seguidores");
  assert.equal(motivo({ private: true }), "privada");
  assert.equal(motivo({ username: "tienda", biography: "Ropa. Envíos a todo el país. Buenos Aires" }), "de otro país");
  assert.equal(motivo({ latestPosts: [{ timestamp: "2026-12-01T10:00:00Z" }] }), "sin publicar hace poco");
  assert.equal(motivo({ latestPosts: [] }), "sin publicar hace poco");
  assert.equal(motivo({ externalUrl: "https://tienda.com.uy" }), "ya tiene web");
  assert.equal(motivo({ latestPosts: [{ timestamp: "2026-12-20T10:00:00Z", caption: "Envío gratis en toda la web" }] }), "nombra una web en los posteos");
  assert.equal(motivo({ biography: "Ropa de mujer" }), "no menciona envíos");
  assert.equal(motivo({ biography: "Electrónica. Envíos a todo el país" }), "otro rubro");
});
test("WhatsApp no cuenta como web y una lista de links queda para revisar", () => {
  assert.equal(evaluar(tienda({ externalUrl: "https://wa.me/598" }), op).pasa, true);
  assert.deepEqual(evaluar(tienda({ externalUrl: "https://linktr.ee/x" }), op).revisarLink, ["linktr.ee"]);
  assert.equal(evaluar(tienda({ externalUrls: [{ url: "https://maps.apple/p/x" }, { url: "https://www.google.com/maps" }] }), op).pasa, true);
  assert.equal(motivo({ externalUrl: "https://notiktok.com" }), "ya tiene web");
});
test("reconoce las formas en que se escribe el envío a todo el país", () => {
  for (const t of ["Envios a todo uy", "Envíos a todo🇺🇾", "🚚 a todo el Uruguay", "Enviamos al interior", "Recibí en todo #uruguay", "𝐄𝐧𝐯í𝐨𝐬 𝐚 𝐭𝐨𝐝𝐨 🇺🇾"]) assert.equal(evaluar(tienda({ biography: `Ropa. ${t}` }), op).pasa, true, t);
});
test("no repite cuentas del panel ni de la misma búsqueda", () => {
  const r = filtrar([tienda(), tienda({ username: "Otra.uy" }), tienda({ username: "otra.uy" })], op, ["TIENDA.uy"]);
  assert.deepEqual([r.pasan.length, r.motivos.repetida], [1, 2]);
});

test("reconoce los rubros pedidos y descarta los demás", () => {
  const de = (biography) => { const r = evaluar(tienda({ biography: `${biography}. Envíos a todo el país` }), { ...op, rubros: ["Joyería", "Relojes", "Lentes", "Perfumería", "Carteras"] }); return r.rubro ?? r.motivo; };
  assert.deepEqual(["Joyas en plata 925", "Relojes originales", "Lentes de sol", "Perfumes árabes", "Carteras de cuero", "Muebles a medida"].map(de), ["Joyería", "Relojes", "Lentes", "Perfumería", "Carteras", "otro rubro"]);
});
