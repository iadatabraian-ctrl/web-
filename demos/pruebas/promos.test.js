import assert from "node:assert/strict";
import { test } from "node:test";
import { conPromos } from "../src/promos.js";
import { PALETAS } from "../src/datos.js";
import { tiendaHtml } from "../src/paginas.js";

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

test("Casa Ruta abre con un producto en luz de estudio, con su nombre y precio; si el producto no está, vuelve la portada", () => {
  const p = (id, nombre, precio) => ({ id, nombre, precio, foto: `x/${id}.webp`, sinFondo: true, talles: [], zona: "calzado" });
  const d = { slug: "casa-ruta", nombre: "Casa Ruta", titulo: "Salí", frase: "Frase.", video: "deporte", portada: "x/y.webp", foco: [50, 50], datos: [], rubro: "deportivo", paleta: Object.keys(PALETAS)[0], logo: "", og: "", productos: [p("a", "Uno", 100), p("cc98170c1c06", "Roja", 8490)] };
  const con = tiendaHtml(d, "http://o", "http://v"), sin = tiendaHtml({ ...d, productos: d.productos.slice(0, 1) }, "http://o", "http://v");
  assert.match(con, /hero lema estudio/); assert.match(con, /class="etiqueta" data-ver="cc98170c1c06"[^>]*><small>Roja<\/small>\$\s8\.490/); assert.doesNotMatch(con, /<video|Lo nuevo de/);
  assert.match(con, /aria-label="Salí a romperla\."/); assert.match(con, /data-caen="\[\]"/); assert.match(con, /golpe\.js/); assert.doesNotMatch(sin, /golpe|data-caen/);
  assert.match(sin, /hero lema filmado/); assert.match(sin, /<video/); assert.match(sin, /Desde/);
});

test("Casa Nácar abre con el video del dije que toca el agua; si le cambian la foto o lo sacan vuelve la portada", async () => {
  const { muestra } = await import("../src/muestras.js"), d = conPromos(muestra("casa-nacar")), ver = (productos) => tiendaHtml({ ...d, productos }, "http://o", "http://v"), con = ver(d.productos);
  assert.match(con, /hero lema brillo/); assert.match(con, /brillo\.js/); assert.match(con, /portadas\/giro-dije\.mp4/); assert.match(con, /class="etiqueta" data-ver="000000000014"[^>]*><small>Dije brillante<\/small>\$\s1\.190/); assert.doesNotMatch(con, /hero-velo|Lo nuevo de/);
  for (const sin of [ver(d.productos.slice(4, 8)), ver(d.productos.map((p) => (p.id === "000000000014" ? { ...p, foto: "aaaaaaaaaaaaaaaa/000000000099.webp" } : p)))]) { assert.doesNotMatch(sin, /brillo\.js|giro-dije/); assert.match(sin, /hero-velo/); }
});
