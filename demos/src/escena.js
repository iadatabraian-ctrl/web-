/* Foto de producto con escena de revista (Workers AI). El modelo recibe la foto real y la vuelve a dibujar: puede cambiar detalles, por eso el panel la muestra al lado de la original antes de usarla. */
export const MODELO_ESCENA = "@cf/black-forest-labs/flux-2-klein-4b";
/** Por día. Cada una usa unas 110 neuronas (104,2 por la salida de hasta 1 MP y 5 por la entrada): son unas 1.100 de las 10.000 gratis diarias, que se comparten con los nombres y el bot. */
export const TOPE_ESCENAS = 10;
export const ANCHO = 880, ALTO = 1104;

const ESCENAS = [
  "top-down flat lay on a blue-grey textured concrete surface, with folded light blue denim, an open magazine and white wired earphones casually around it; palette of blue-grey and white",
  "resting on a warm sand-coloured stone block against a plaster wall, with one dried flower stem beside it; palette of sand and terracotta",
  "top-down flat lay on crumpled ivory linen, with a coffee cup, sunglasses and an instant photo of a beach around it; palette of ivory and soft brown",
  "on a light oak table next to a window, with a ceramic vase and a folded wool scarf slightly out of focus behind it; palette of oak and off-white",
];
export const CUANTAS = ESCENAS.length;
export const pedidoDeEscena = (n) => `Professional advertising product photograph. Use the exact product shown in image 0: keep its shape, proportions, colour, material, stitching, hardware, logo and lettering unchanged. Show only that product, complete and large in the frame, ${ESCENAS[n]}. Soft window light from the left, realistic contact shadows, crisp material texture, editorial styling. No people, no added text, no watermark, no other products for sale.`;

/** Una sola llamada, sin reintentos: cada intento gasta de la cuota. Devuelve los bytes de la imagen. */
export async function hacerEscena(env, foto, tipo, n) {
  const f = new FormData();
  f.append("prompt", pedidoDeEscena(n));
  f.append("input_image_0", new Blob([foto], { type: tipo }), "producto.jpg");
  f.append("width", String(ANCHO)); f.append("height", String(ALTO));
  const r = new Response(f), x = await env.AI.run(MODELO_ESCENA, { multipart: { body: r.body, contentType: r.headers.get("Content-Type") } });
  if (typeof x?.image !== "string" || !x.image) throw new Error("El modelo no devolvió una imagen");
  return Uint8Array.from(atob(x.image), (c) => c.charCodeAt(0));
}
