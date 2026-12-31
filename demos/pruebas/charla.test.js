import assert from "node:assert/strict";
import { test } from "node:test";
import { charlaSegura, cierreDe, contarDe, preguntaSegura, preguntaPlazo, preguntaPrecio, redactar } from "../src/charla.js";

const F = ["Va con tu logo. Tus clientes pagan con Mercado Pago, tarjeta o transferencia. Sale $12.000: $2.000 para comenzar y $10.000 cuando te la entrego funcionando. Después, $1.000 por año de dominio y hosting, sin mensualidad.", "No trabajo con cuotas.", "Queda funcionando entre 10 y 12 días."];
const PRECIO = "Sale $12.000: $2.000 para comenzar y $10.000 cuando te la entrego funcionando. Después, $1.000 por año de dominio y hosting.";

test("charla: saluda solo si la saludaron", () => {
  assert.equal(charlaSegura(`¡Hola! ${PRECIO}`, { dijo: "Hola\nMe interesa", fuentes: F, paso: "precio" }), `¡Hola! ${PRECIO}`);
  assert.equal(charlaSegura("¡Hola! No trabajo con cuotas.", { dijo: "se puede en cuotas", fuentes: F }), "No trabajo con cuotas.");
});
test("charla: cada número va con lo mismo que en el dato", () => {
  assert.ok(charlaSegura("Queda entre 10 y 12 días", { fuentes: F }));
  for (const t of ["Son 12 cuotas", "No son 12 cuotas", "Son $10.000 para comenzar", "Sale $9.000", "Son $2.000 cuando te la entrego", "En 5 días está", "Sale 12 mil"]) assert.equal(charlaSegura(t, { fuentes: F }), "", t);
});
test("charla: no inventa, no pregunta y no deja el precio por la mitad", () => {
  for (const t of ["Hay cuotas", "Tiene mensualidad", "Te hago un descuento", "Es gratis", "Mañana la tenés", "¿Te sirve?", "Se integra con Google", "Vas a vender más", "Mirá https://x.com", "Quedate tranquilo", "Soy una persona", "Buenísimo 🙌", "", "a ".repeat(90)]) assert.equal(charlaSegura(t, { fuentes: F }), "", t);
  assert.equal(charlaSegura("Sale $12.000 con todo", { fuentes: F, paso: "precio" }), "");
});
test("charla: comenta lo que contaron sin suponer si es hombre o mujer", () => {
  assert.equal(charlaSegura("No hay problema. Las fiestas siempre son intensas.", { dijo: "perdón la demora, estuve a mil con las fiestas", fuentes: F }), "No hay problema. Las fiestas son intensas.");
  assert.equal(charlaSegura("Lo manejás vos mismo.", { fuentes: F }), "Lo manejás vos.");
});
test("charla: no contesta sobre algo que los datos no nombran", () => {
  for (const [dijo, t] of [["se conecta con zureo?", "No, no se conecta con Zureo."], ["puedo tener 500 productos?", "Sí, podés tener 500 productos."], ["hacen envíos por dac?", "Los envíos van aparte."], ["hacen factura electrónica?", "Sí, está incluido."]]) assert.equal(charlaSegura(t, { dijo, fuentes: F }), "", t);
  assert.ok(charlaSegura("Sí, con tarjeta o transferencia.", { dijo: "se puede pagar con tarjeta?", fuentes: F }));
  assert.equal(charlaSegura("No trabajo con cuotas. ¿Te armo la muestra?", { dijo: "cuotas?", fuentes: F }), "No trabajo con cuotas.");
});
test("charla: si pregunta precio y demora, contesta las dos", () => {
  const dijo = "cuánto sale y cuánto demora?"; assert.ok(preguntaPrecio(dijo) && preguntaPlazo(dijo)); assert.equal(preguntaPlazo("perdón la demora"), false);
  assert.equal(charlaSegura(PRECIO, { dijo, fuentes: F, paso: "precio" }), ""); assert.ok(charlaSegura(`${PRECIO} Queda entre 10 y 12 días.`, { dijo, fuentes: F, paso: "precio" }));
});
test("charla: la promoción va completa: para quiénes es y a cuánto pasa", () => {
  const f = [...F, "Sale $12.000 para los primeros 5 clientes; después pasa a $18.000."], p = PRECIO.replace("Sale $12.000:", "Sale $12.000 para los primeros 5 clientes; después pasa a $18.000. Son"), si = (t) => charlaSegura(t, { fuentes: f, paso: "precio" });
  assert.ok(si(p)); assert.equal(si(PRECIO), ""); assert.equal(si(p.replace("5 clientes", "3 clientes")), ""); assert.equal(si(p.replace("después pasa a", "ahora sale")), "");
});
test("charla: el precio va con la seña y el plazo", () => {
  const base = "Va con tu logo.\n\nSale $12.000 para los primeros 5 clientes; después pasa a $18.000. Se pagan $2.000 como seña de compromiso y los $10.000 restantes cuando te entrego la tienda funcionando. Más $1.000 por año de dominio y hosting, sin mensualidad.\n\nQueda funcionando entre 10 y 12 días desde que me enviás fotos y stock.\n\nTe preparo gratis una muestra con tu marca antes de que pagues nada. ¿Te interesa?", c = contarDe("precio", base), [, plata, plazo] = base.split("\n\n"), si = (t) => charlaSegura(t, { fuentes: [c], paso: "precio" });
  assert.match(c, /EL PLAZO VA CON EL PRECIO: Queda/); assert.match(c, /PALABRAS: Va con tu logo\.$/);
  assert.ok(si(`${plata}\n\n${plazo}`)); assert.equal(si(plata), "");
});
test("charla: un \"si\" condicional no es un sí", () => {
  const f = ["Si aparece un error, lo corrijo sin costo durante 30 días desde la entrega."], q = { dijo: "y si se rompe algo?", fuentes: f };
  assert.ok(charlaSegura(f[0], q)); for (const t of ["Sí, lo corrijo.", "Si, lo corrijo.", "No, lo corrijo."]) assert.equal(charlaSegura(t, q), "", t);
});
test("charla: de vos, sin modismos ni lenguaje de oficina", () => { for (const t of ["Dale, te cuento.", "Es un lío por chat.", "Mandame el logo.", "Buenísimo.", "Puede recorrerla.", "Comparta su logo.", "Es positivo que funcione.", "Te pido la seña.", "Nosotros lo corregimos."]) assert.equal(charlaSegura(t, { fuentes: F }), "", t); });
test("charla: el cierre lleva al paso que sigue", () => {
  assert.match(cierreDe({}, "precio", ""), /muestra/); assert.equal(cierreDe({ demoEnviada: true }, "precio", ""), "¿Avanzamos?");
  assert.match(cierreDe({}, "plazo", ""), /precio/); assert.equal(cierreDe({ precio: true }, "plazo", ""), "¿Avanzamos?");
  assert.equal(cierreDe({}, "caro", "Entiendo. ¿Con qué lo estás comparando? Así veo."), "¿Con qué lo estás comparando?");
});
test("charla: si la revisión no la aprueba, prueba otra vez y después no manda nada", async () => {
  let n = 0, dice = "mal"; const cupo = async () => true;
  const env = { AI: { run: async (_, q) => { n++; return { response: q.messages[0].content.startsWith("Revisás") ? `{"resultado":"${dice}"}` : '{"texto":"No trabajo con cuotas."}' }; } } };
  const x = { dijo: "cuotas?", charla: [], cierre: "¿Sigo?", datos: F.map((m) => ({ m })) };
  assert.equal(await redactar(env, cupo, x), ""); assert.equal(n, 4);
  dice = "bien"; assert.equal(await redactar(env, cupo, x), "No trabajo con cuotas.\n\n¿Sigo?");
  assert.equal(await redactar(env, async () => false, x), "");
});
test("charla: pregunta por la tienda, abierta y sin meterse con la venta", () => {
  for (const t of ["¿Hoy cómo llevás los pedidos, en el chat o los anotás aparte?", "¿Por dónde vendés más hoy?", "¿Qué es lo que más te consultan?"].map((x) => x.replace("Por dónde", "Dónde"))) assert.equal(preguntaSegura(t), t);
  for (const t of ["", "¿Te gusta?", "¿Qué te parece el precio?", "¿Cómo querés avanzar?", "¿Cuándo te preparo la muestra?", "¿Cómo maneja su tienda?", "¿Qué día podés pagar?", "¿Cómo vendés? ¿Y dónde?", "Cómo vendés", "¿Qué te hace falta para dejar la seña?"]) assert.equal(preguntaSegura(t), "", t);
});
