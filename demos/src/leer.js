/* Nombre y precio de cada producto: el nombre sale de la foto (Workers AI) y el precio, del texto de la publicación. */
export const MODELO = "@cf/google/gemma-4-26b-a4b-it";
/** Fotos por día. Cada consulta (nombre o ubicación) usa de 5 a 7 neuronas (medido): son hasta 2.800 de las 10.000 gratis diarias, no se llega al uso pago. */
export const TOPE = 400;

export const TIPOS = ["remera", "musculosa", "top", "camisa", "blusa", "buzo", "campera", "vestido", "conjunto", "pollera", "short", "pantalón", "jean", "calzado", "cartera", "lentes", "reloj", "joya", "perfume", "accesorio"];
const ZONA = { vestido: "entera", conjunto: "entera", pollera: "abajo", short: "abajo", pantalón: "abajo", jean: "abajo", calzado: "calzado", cartera: "extra", lentes: "extra", reloj: "extra", joya: "extra", perfume: "extra", accesorio: "extra" };

const PEDIDO = `Sos quien carga los productos de una tienda online de Uruguay. Mirá la foto y poné nombre al producto principal que se vende.
Reglas: español rioplatense, de 2 a 4 palabras, tipo de producto y su rasgo más visible (color, estampado, material o forma). Sin marcas, modelos, talles, precios ni adjetivos de venta. Usá remera, pollera, campera, buzo, short, musculosa, championes, cartera.
Ejemplos: "Camisa floreada azul", "Jean recto claro", "Championes blancos", "Cartera negra con cadena".
Respondé solo con JSON: {"nombre":"...","tipo":"..."}. El tipo es uno de: ${TIPOS.join(", ")}.`;

export const consulta = (foto) => ({
  messages: [{ role: "user", content: [{ type: "text", text: PEDIDO }, { type: "image_url", image_url: { url: foto } }] }],
  max_tokens: 200, temperature: 0.1, chat_template_kwargs: { enable_thinking: false },
});

const PEDIDO_CAJAS = `Encontrá los productos de moda que se venden en esta foto. Si la foto muestra calzado de cerca, el producto es solo el calzado: no incluyas piernas ni pantalón. Un par de zapatos es un solo producto.
Respondé solo con JSON: [{"box_2d":[y0,x0,y1,x1],"label":"..."}] con coordenadas de 0 a 1000 y label uno de: calzado, cartera, ropa, joya, lentes, otro. Como máximo 6.`;
export const consultaCajas = (foto) => ({
  messages: [{ role: "user", content: [{ type: "text", text: PEDIDO_CAJAS }, { type: "image_url", image_url: { url: foto } }] }],
  max_tokens: 400, temperature: 0, chat_template_kwargs: { enable_thinking: false },
});
/** Dónde está cada producto, en fracciones de la foto. Lo que ocupa menos de un tercio que el más grande se toma como detalle (una pulsera en una foto de botas). */
export function entenderCajas(r) {
  const texto = String(r?.choices?.[0]?.message?.content ?? r?.response ?? "");
  let lista;
  try { lista = JSON.parse(texto.match(/\[[\s\S]*\]/)?.[0] ?? ""); } catch { return []; }
  const cajas = (Array.isArray(lista) ? lista : []).slice(0, 6).flatMap((o) => {
    const v = Array.isArray(o?.box_2d) && o.box_2d.length === 4 ? o.box_2d.map((n) => Math.min(1, Math.max(0, Number(n) / 1000))) : [NaN];
    const [y0, x0, y1, x1] = v;
    return v.every(Number.isFinite) && x1 - x0 > 0.05 && y1 - y0 > 0.05 ? [{ x: x0, y: y0, w: x1 - x0, h: y1 - y0, tipo: String(o.label ?? "").toLowerCase().slice(0, 12) }] : [];
  });
  const mayor = Math.max(0, ...cajas.map((c) => c.w * c.h));
  return cajas.filter((c) => c.w * c.h > mayor / 3).sort((a, b) => a.x - b.x);
}

/** Lo que responde el modelo no se usa tal cual: solo letras, hasta cinco palabras, y un tipo de la lista. */
export function entender(r) {
  const texto = String(r?.choices?.[0]?.message?.content ?? r?.response ?? "");
  let x;
  try { x = JSON.parse(texto.match(/\{[^{}]*\}/)?.[0] ?? ""); } catch { return null; }
  const nombre = String(x.nombre ?? "").replace(/[^\p{L}\s-]/gu, " ").replace(/\s+/g, " ").trim().split(" ").slice(0, 5).join(" ").slice(0, 40).trim().replace(/ (con|de|y|en|a|sin)$/i, "");
  if (nombre.length < 3) return null;
  const tipo = TIPOS.includes(x.tipo) ? x.tipo : "";
  return { nombre: nombre[0].toUpperCase() + nombre.slice(1).toLowerCase(), tipo, zona: ZONA[tipo] ?? (tipo ? "arriba" : "") };
}

/** Precio por unidad en pesos. Se saltea lo que no es ese precio: cuotas, precio anterior, por mayor, dólares y mínimos de envío. */
export function precioDe(texto) {
  const t = String(texto).replace(/💲/gu, "$");
  for (const m of t.matchAll(/(u\$s|us\$|usd|\$\s?u|uyu|\$)?\s*(\d{1,3}(?:[.\s]\d{3})+|\d{2,6})(?:,\d{1,2})?(?![\d.]*\d)\s*(\$|pesos|uyu)?/gi)) {
    const [, antes = "", numero, despues = ""] = m;
    if (!antes && !despues) continue;
    if (/^(u\$s|us\$|usd)$/i.test(antes)) continue;
    // Contexto: lo que está escrito justo antes, en el mismo renglón.
    const previo = t.slice(0, m.index).split("\n").at(-1).slice(-28).toLowerCase();
    if (/(\d+\s*(x|cuotas( de)?|pagos( de)?)|antes:?|mayor(ista)?:?|env[ií]os?[^.]*|a partir de|m[ií]nim[ao][^.]*|superior(es)? a|seña:?)\s*$/.test(previo)) continue;
    const n = Number(numero.replace(/\D/g, ""));
    if (n >= 50 && n <= 200000) return n;
  }
  return 0;
}

const LETRAS = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "XXXL"];
export function tallesDe(texto) {
  const m = String(texto).match(/(?:talles?|n[uú]mer(?:o|os|aci[oó]n)|t\.)\s*:?\s*([^\n.]{1,60})/i);
  if (!m) return "";
  if (/^\s*[uú]nico/i.test(m[1])) return "Único";
  const lista = m[1].match(/^(?:\s|,|\/|-|y\b|al?\b|del?\b|desde\b|hasta\b|\b(?:x{0,3}[sl]|m|\d{1,2})\b)+/i)?.[0].toUpperCase() ?? "";
  const v = lista.match(/\b(?:X{0,3}[SL]|M|\d{1,2})\b/g) ?? [];
  if (v.length === 2 && /\bAL?\b|\bHASTA\b|-/.test(lista)) {
    const [a, b] = v, [i, j] = [LETRAS.indexOf(a), LETRAS.indexOf(b)];
    if (i >= 0 && j > i) return LETRAS.slice(i, j + 1).join(", ");
    if (+b > +a && b - a <= 9) return Array.from({ length: b - a + 1 }, (_, k) => +a + k).join(", ");
  }
  return [...new Set(v)].slice(0, 10).join(", ");
}
