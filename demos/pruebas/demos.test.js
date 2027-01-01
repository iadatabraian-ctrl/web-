import { cliente } from "../src/clientes.js";
import assert from "node:assert/strict";
import { test } from "node:test";
import { verificar } from "../src/access.js";
import { cambiar, editarEmbudo, usuario, celular } from "../src/prospectos.js";
import { esc, hacerSlug, json, limpiar, losQueRotan, paraBorrar, slugLibre, tintaSobre, vencida } from "../src/datos.js";
import { tiendaHtml } from "../src/paginas.js";
import { anotarUso, fotoDeInstagram, leerPerfil, nombreDe, paraElPanel, resumir, sumarPerfil, TOPE_TRAER, vigente } from "../src/traer.js";
import servicio from "../src/index.js";

const id = "0123456789abcdef";
const foto = (n) => `${id}/${String(n).padStart(12, "0")}.webp`;
const base = () => ({ id, nombre: "Tienda Ñandú & Co", productos: [1, 2, 3].map((n) => ({ foto: foto(n), nombre: "x", precio: 990, talles: "S, M, M" })) });

test("el link sale del nombre y no pisa demos existentes", () => {
  assert.equal(hacerSlug("Tienda Ñandú & Co."), "tienda-nandu-y-co");
  assert.equal(slugLibre("shoka"), false);
  assert.equal(slugLibre("../x"), false);
});
test("limpia y completa los datos", () => {
  const { demo } = limpiar(base());
  assert.deepEqual(demo.productos[0].talles, ["S", "M"]);
  assert.equal(demo.portada, foto(1));
  assert.equal(limpiar({ ...base(), paleta: "constructor" }).demo.paleta, "bordo");
});
test("rechaza lo que falta y las fotos de otra demo", () => {
  assert.ok(limpiar(null).error);
  assert.ok(limpiar({ ...base(), nombre: "" }).error);
  assert.ok(limpiar({ ...base(), productos: base().productos.map((p) => ({ ...p, precio: "" })) }).error);
  assert.ok(limpiar({ ...base(), productos: base().productos.map((p) => ({ ...p, foto: p.foto.replace("0123", "ffff") })) }).error);
});
test("vence y se borra a los 30 días de vencida", () => {
  const d = { vence: 1000 };
  assert.equal(vencida(d, 1001), true);
  assert.equal(paraBorrar(d, 1001), false);
  assert.equal(paraBorrar(d, 1001 + 30 * 86400000), true);
});
test("el texto no puede inyectar código", () => {
  assert.equal(esc(`<img src=x onerror="a">`).includes("<"), false);
  assert.equal(json({ a: "</script>" }).includes("</"), false);
});
test("Access: solo pasa un token firmado, vigente y de esta aplicación", async () => {
  const alg = { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" };
  const par = () => crypto.subtle.generateKey({ ...alg, modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]) }, true, ["sign", "verify"]);
  const [a, b] = [await par(), await par()];
  const claves = { keys: [{ ...(await crypto.subtle.exportKey("jwk", a.publicKey)), kid: "k" }] };
  const u = (x) => Buffer.from(typeof x === "string" ? x : JSON.stringify(x)).toString("base64url");
  const token = async (p, k = a.privateKey, h = { alg: "RS256", kid: "k" }) => { const t = `${u(h)}.${u({ iss: "https://t", aud: ["aud"], exp: 2000, ...p })}`; return `${t}.${Buffer.from(await crypto.subtle.sign(alg.name, k, new TextEncoder().encode(t))).toString("base64url")}`; };
  const v = (t, aud = "aud") => verificar(t, "t", aud, { claves, ahora: 1e6 });
  assert.equal(await v(await token({})), true);
  assert.equal(await v(await token({ exp: 10 })), false);
  assert.equal(await v(await token({ aud: ["otra"] })), false);
  assert.equal(await v(await token({ iss: "https://otro" })), false);
  assert.equal(await v(await token({}, b.privateKey)), false);
  assert.equal(await v(await token({}, a.privateKey, { alg: "none", kid: "k" })), false);
  assert.equal(await v(await token({}), ""), false);
  assert.equal(await v(undefined), false);
});

test("prospectos: limpia el usuario y registra los cambios de estado", () => {
  assert.equal(usuario("https://www.instagram.com/Tienda.uy/?hl=es"), "tienda.uy");
  assert.equal(usuario("@a b"), "");
  const nuevo = cambiar(null, { cuenta: "tienda" }, 1);
  assert.equal(nuevo.estado, "Por contactar");
  assert.equal(cambiar(nuevo, { destacado: true }, 2).destacado, true);
  const r = cambiar(cambiar(nuevo, { estado: "Contactado" }, 2), { estado: "Respondió" }, 3);
  assert.deepEqual([r.contacto, r.ultimo, r.quien, r.respondio], [2, 3, "ellos", true]);
  assert.deepEqual([cambiar(r, { visto: true }, 4).quien, cambiar({ ...r, visto: true }, { estado: "Cerrado" }, 4).visto], ["yo", false]);
  assert.deepEqual([cambiar({ ...r, quien: "yo" }, { seguimiento: true }, 4).seguimientos, cambiar({ ...r, quien: "ellos" }, { seguimiento: true }, 4).seguimientos], [1, 0]);
  assert.equal(cambiar(r, { estado: "inventado" }, 4).estado, "Respondió");
  assert.deepEqual([cambiar(r, { seguimiento: true }, 5).quien, cambiar(r, { estado: "Por contactar" }, 6).respondio], ["yo", false]);
});

test("prospectos: solo cuenta como respuesta la que contesta la propuesta", () => {
  const paso = (p, ...cambios) => cambios.reduce((q, x, i) => cambiar(q, x, i + 2), p), nueva = cambiar(null, { cuenta: "tienda" }, 1);
  const pregunta = paso(nueva, { estado: "Pregunta hecha" }, { estado: "Respondió" });
  assert.deepEqual([!!pregunta.propuesta, !!pregunta.respondio], [false, false]);
  const siguio = paso(pregunta, { estado: "Contactado" });
  assert.deepEqual([siguio.propuesta, !!siguio.respondio, paso(siguio, { estado: "Respondió" }).respondio], [true, false, true]);
  const auto = paso(nueva, { estado: "Contactado" }, { estado: "Respondió" }, { automatico: true });
  assert.deepEqual([auto.estado, auto.respondio, auto.automatico, auto.quien], ["Contactado", false, true, "yo"]);
  assert.equal(paso(pregunta, { automatico: true }).estado, "Pregunta hecha");
  assert.equal(paso(nueva, { estado: "Contactado" }, { estado: "Demo enviada" }).respondio, true);
});

test("cliente: limpia links, fechas y montos", () => {
  const c = cliente(null, { id: "emy", nombre: " EMY ", sitio: "https://emy.com", panel: "javascript:alert(1)", renueva: "25/11", total: "-5", cobrado: "2000" });
  assert.deepEqual(c, { id: "emy", nombre: "EMY", sitio: "https://emy.com", panel: "", renueva: "", total: 0, cobrado: 2000 });
  assert.equal(cliente(c, { id: "emy", nota: "x" }).sitio, "https://emy.com");
});

test("modelo Probador: guarda tipo, público y tono, y descarta lo inválido", async () => {
  const { probadorHtml } = await import("../src/paginas.js");
  const productos = base().productos;
  Object.assign(productos[0], { zona: "calzado", genero: "h", tono: "#aabbcc", original: foto(9), nombre: "</script><b>" });
  Object.assign(productos[1], { zona: "otra", genero: "x", tono: "red;}", original: "ffff456789abcdef/000000000009.webp" });
  const { demo } = limpiar({ ...base(), modelo: "probador", productos });
  assert.equal(demo.modelo, "probador");
  const datos = ({ zona, genero, tono, original }) => [zona, genero, tono, original];
  assert.deepEqual(datos(demo.productos[0]), ["calzado", "h", "#aabbcc", foto(9)]);
  assert.deepEqual(datos(demo.productos[1]), ["arriba", "mh", "", ""]);
  assert.equal(limpiar({ ...base(), modelo: "x" }).demo.modelo, "clasica");
  const pagina = probadorHtml({ ...demo, slug: "x" }, "https://o", "https://v");
  assert.equal(pagina.match(/<\/script>/g).length, 3); // datos, tienda y recorrido guiado
  assert.equal(pagina.includes(foto(9)), false);
});

test("portada con frase: guarda título, texto y rubro, y escapa lo escrito", () => {
  const id = "a".repeat(16), foto = (n) => `${id}/${String(n).repeat(12)}.webp`;
  const base = { id, nombre: "Nina", productos: [1, 2, 3].map((n) => ({ foto: foto(n), precio: 100 })) };
  const { demo } = limpiar({ ...base, titulo: "Tu <b>estilo</b>", frase: "x".repeat(200), rubro: "calzado" });
  assert.equal(demo.rubro, "calzado");
  assert.equal(limpiar({ ...base, video: "deporte" }).demo.video, "deporte");
  assert.equal(limpiar({ ...base, video: "../x" }).demo.video, "");
  assert.equal(demo.frase.length, 160);
  const html = tiendaHtml({ ...demo, slug: "nina" }, "https://o", "https://v");
  assert.ok(html.includes('class="hero lema"') && html.includes("Lo nuevo de Nina") && !html.includes("<b>estilo"));
  // Las demos anteriores no tienen título: siguen mostrando el nombre de la tienda.
  const vieja = limpiar(base).demo;
  assert.equal(limpiar({ ...base, rubro: "<x>" }).demo.rubro, "");
  assert.ok(tiendaHtml({ ...vieja, slug: "nina" }, "https://o", "https://v").includes('class="hero" id="inicio"'));
});

test("embudo: solo cambia el texto de un mensaje que existe", () => {
  const e = { pasos: [{ t: "1", m: "a" }] };
  assert.equal(editarEmbudo(e, { grupo: "pasos", i: 0, m: " b " }).pasos[0].m, "b");
  for (const x of [null, { grupo: "pasos", i: 1, m: "b" }, { grupo: "__proto__", i: 0, m: "b" }, { grupo: "pasos", i: 0, m: "  " }]) assert.equal(editarEmbudo(e, x), undefined);
});
test("rotan los elegidos, o los cuatro primeros, y la foto entera reemplaza al producto flotando", () => {
  const p = [1, 2, 3, 4, 5].map((n) => ({ foto: foto(n), nombre: `Bota ${n}`, precio: 990 }));
  assert.equal(losQueRotan(limpiar({ ...base(), productos: p }).demo.productos).length, 4);
  p[4] = { ...p[4], rota: true, sinFondo: true, escena: foto(9), fondo: "#e8dcd0" };
  const { demo } = limpiar({ ...base(), productos: p });
  assert.deepEqual(losQueRotan(demo.productos).map((x) => x.nombre), ["Bota 5"]);
  const pagina = tiendaHtml({ ...demo, slug: "x" }, "https://a", "https://b");
  assert.ok(pagina.includes('class="capa entera" style="--c:#e8dcd0;--ct:#17120f"'));
  assert.equal(limpiar({ ...base(), productos: p.map((x) => ({ ...x, escena: "../x", fondo: "red" })) }).demo.productos[4].escena, "");
  assert.equal(tintaSobre("#3a2418"), "#ffffff");
});

test("contestado: anota la respuesta y el paso enviado en un solo guardado", () => {
  const antes = { cuenta: "x", estado: "Contactado", propuesta: true, quien: "yo", contacto: 1, ultimo: 1, seguimientos: 1, proximo: 99 };
  const p = cambiar(antes, { contestado: true, estado: "Precio enviado" }, 50);
  assert.deepEqual([p.estado, p.respondio, p.precio, p.quien, p.ultimo, p.seguimientos, p.proximo], ["Precio enviado", true, true, "yo", 50, 0, 0]);
  const q = cambiar(antes, { contestado: true }, 50);
  assert.deepEqual([q.estado, q.respondio, q.quien], ["Respondió", true, "yo"]);
  // Quien ya tenía precio no retrocede de etapa por contestar.
  assert.equal(cambiar({ ...antes, estado: "Precio enviado" }, { contestado: true }, 50).estado, "Precio enviado");
});

test("otro día: guarda la fecha y un movimiento nuevo la borra", () => {
  const p = cambiar({ cuenta: "x", estado: "Por contactar" }, { proximo: 500 });
  assert.equal(p.proximo, 500);
  assert.equal(cambiar(p, { nota: "hola" }).proximo, 500);
  assert.equal(cambiar(p, { estado: "Contactado" }).proximo, 0);
});

test("celular: acepta formato uruguayo e internacional", () => {
  assert.deepEqual(["099 123 456", "+598 99 123 456", "hola", "123"].map(celular), ["59899123456", "59899123456", "", ""]);
});

test("traer: queda solo lo que usa la demo y nunca una dirección ajena", () => {
  const cdn = (n) => `https://scontent-x.cdninstagram.com/${n}.jpg`;
  assert.equal(fotoDeInstagram("https://cdninstagram.com.malo.uy/a.jpg"), "");
  assert.equal(fotoDeInstagram("http://169.254.169.254/"), "");
  const r = resumir({ username: "tienda.uy", fullName: "𝐋𝐚 𝐍𝐮𝐞𝐯𝐚 | Plata 925", profilePicUrlHD: cdn("logo"), latestPosts: [
    { type: "Sidecar", caption: "Remera $990\nTalles S al L", displayUrl: cdn(1), childPosts: [{ type: "Image", displayUrl: cdn(1) }, { type: "Video", displayUrl: cdn(2) }, { type: "Image", displayUrl: "https://malo.uy/3.jpg" }] },
    { type: "Video", displayUrl: cdn(4) }, { type: "Image", caption: "Nuevo", displayUrl: cdn(5), childPosts: [] }] });
  assert.equal(r.nombre, "La Nueva");
  assert.deepEqual(r.fotos.map((f) => [f.u, f.grupo, f.precio, f.talles]), [[cdn(1), 0, 990, "S, M, L"], [cdn(5), 2, 0, ""]]);
  assert.equal(JSON.stringify(paraElPanel("tienda.uy", r)).includes("https:"), false);
  assert.equal(nombreDe("🅓🅔🅔", "dee_dee.uy"), "Dee Dee");
});
test("traer: tope diario, y la misma tienda no se paga dos veces", () => {
  const hoy = Date.UTC(2027, 0, 5, 12);
  let g = null;
  for (let i = 0; i < TOPE_TRAER; i++) g = anotarUso(g, hoy);
  assert.equal(anotarUso(g, hoy), null);
  assert.equal(anotarUso(g, hoy + 86400000).n, 1);
  g = sumarPerfil(g, "a", { cuando: hoy }, hoy);
  assert.ok(vigente(g, "a", hoy + 3600000));
  assert.equal(vigente(g, "a", hoy + 3 * 86400000), null);
  assert.equal(vigente(g, "constructor", hoy), null);
});
test("traer: avisa sin crédito, cuenta privada o inexistente, y limita el gasto", async () => {
  const con = (status, cuerpo) => async (u, op) => { assert.match(u, /maxTotalChargeUsd=0\.01/); assert.equal(u.includes("clave"), false); assert.equal(op.headers.Authorization, "Bearer clave"); return new Response(JSON.stringify(cuerpo), { status }); };
  const status = (s, c) => leerPerfil("a", "clave", con(s, c)).then(() => 200, (e) => e.status);
  assert.equal(await status(402, {}), 402);
  assert.equal(await status(201, [{ error: "not_found" }]), 404);
  assert.equal(await status(201, [{ private: true }]), 422);
  assert.equal(await status(201, []), 404);
});

test("Casa Lima: guarda solo los cambios, los publica sin la foto de origen y vuelve a la original", async () => {
  const ID = "0000000000000006", F = `${ID}/aaaaaaaaaaaa.webp`, O = `${ID}/bbbbbbbbbbbb.webp`;
  const g = { "d/casa-lima.json": JSON.stringify({ id: ID, slug: "casa-lima", nombre: "Casa Lima", fija: true, vence: 4102444800000 }) };
  const env = { DEV_SIN_LOGIN: "1", ACTIVOS: "https://v", R2: { get: async (k) => (g[k] ? { etag: "e", json: async () => JSON.parse(g[k]) } : null), put: async (k, v) => { g[k] = v; return {}; } } };
  const mandar = (cambios, h = { "X-Panel": "1", Origin: "http://localhost:3700" }) => servicio.fetch(new Request("http://localhost:3700/panel/api/lima", { method: "POST", headers: h, body: JSON.stringify({ cambios }) }), env);
  const ver = async () => (await servicio.fetch(new Request("http://localhost:3700/d/casa-lima/cambios.js"), env)).text();
  assert.equal(await ver(), 'window.LIMA={"base":"http://localhost:3700/f/","p":{}};');
  assert.equal((await mandar({}, {})).status, 403);
  assert.equal((await mandar(null)).status, 200);
  const r = await mandar({ campera: { nombre: "</script>Bomber", precio: "3100", talles: "M, L, M", foto: F, original: O, sinFondo: true, tono: "red" }, lisa: { foto: "../x", precio: -1 }, "__proto__x": { precio: 1 }, denim: { talles: "", fuera: "si" }, short: { fuera: true } });
  assert.deepEqual((await r.json()).cambios, { campera: { nombre: "</script>Bomber", precio: 3100, talles: ["M", "L"], foto: F, sinFondo: true, original: O, tono: "" }, denim: { talles: [] }, short: { fuera: true } });
  const js = await ver();
  assert.doesNotMatch(js, /<\/script|bbbbbbbbbbbb/); assert.match(js, /"precio":3100/);
  assert.equal(JSON.parse(g["d/casa-lima.json"]).fija, true);
  await mandar({}); assert.match(await ver(), /"p":\{\}/);
});
