import assert from "node:assert/strict";
import { test } from "node:test";
import { conPromos } from "../src/promos.js";

const de = (n, precio = 1690) => conPromos({ slug: "x", productos: Array.from({ length: n }, (_, i) => ({ id: String(i), precio })) }).productos;
test("promos: algunos productos, nunca todos, y el tachado es el precio que ya tenía", () => {
  for (const n of [3, 6, 12, 24]) {
    const con = de(n).filter((p) => p.antes);
    assert.ok(con.length >= 1 && con.length <= 4 && con.length < n / 2);
    for (const p of con) { assert.equal(p.antes, 1690); assert.ok(p.precio < p.antes && p.precio % 10 === 0); }
  }
  assert.equal(de(3, 20).filter((p) => p.antes).length, 0);
  assert.deepEqual(de(24), de(24));
});
test("promos: en la página se ven el tachado y el porcentaje solo en los productos con promo", async () => {
  const { muestra } = await import("../src/muestras.js"), { tiendaHtml, gestionHtml } = await import("../src/paginas.js");
  const d = conPromos(muestra("casa-anden")), con = d.productos.filter((p) => p.antes), html = tiendaHtml(d, "https://o", "https://v");
  const grilla = html.slice(html.indexOf('class="grilla"'));
  assert.equal(grilla.split("<s>").length - 1, con.length); assert.equal(html.split("data-rebaja=").length - 1, con.length);
  assert.ok(gestionHtml(d, "https://o", "https://v").includes(`"antes":${con[0].antes}`));
});
