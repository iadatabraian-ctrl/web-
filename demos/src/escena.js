/* Foto de producto con escena de revista (Workers AI). El modelo recibe la foto real y la vuelve a dibujar: puede cambiar detalles, por eso el panel la muestra al lado de la original antes de usarla. */
export const MODELO_ESCENA = "@cf/black-forest-labs/flux-2-klein-4b";
/** El modelo grande, para dejar una prenda lista para catálogo: tiene que rearmarle la forma, y el chico la copia. Usa unas 1.400 neuronas por foto: con 4 por día quedan para los nombres y el bot. Después siguen con el chico. */
export const MODELO_CATALOGO = "@cf/black-forest-labs/flux-2-klein-9b", TOPE_CATALOGO = 4;
/** Por día, en total. Con el modelo chico cada una usa unas 110 neuronas (104,2 por la salida de hasta 1 MP y 5 por la entrada): son hasta 6.300 de las 10.000 gratis diarias, que se comparten con los nombres y el bot. */
export const TOPE_ESCENAS = 10;
export const ANCHO = 880, ALTO = 1104;

const FONDOS = [
  "top-down flat lay on a blue-grey textured concrete surface, with folded light blue denim, an open magazine and white wired earphones casually around it; palette of blue-grey and white",
  "on a sand-coloured stone block in front of a curved plaster arch, hard late-afternoon sun drawing the shadow of a palm leaf on the wall; palette of sand and terracotta",
  "top-down flat lay on crumpled ivory linen, with a coffee cup, sunglasses and an instant photo of a beach around it; palette of ivory and soft brown",
  "on stacked geometric blocks against a seamless paper backdrop, everything in one single bold colour that contrasts with the product, crisp studio light",
  "on a light oak table next to a window, with a ceramic vase and a folded wool scarf slightly out of focus behind it; palette of oak and off-white",
  "on wet dark slate with water droplets and a soft reflection, a narrow beam of light crossing the frame, dramatic moody background",
];
const MOMENTOS = [
  "walking down a sunny city street with old stone facades, golden hour light, background softly out of focus",
  "laughing at an outdoor cafe table, warm morning light, background softly out of focus",
  "strolling along a riverside promenade at sunset, light breeze, background softly out of focus",
  "relaxed at home next to a large bright window with plants, soft daylight",
];
const QUIEN = { m: "a woman around 30 years old", h: "a man around 30 years old", mh: "a person around 30 years old" };
/** Ángulos que salen de una sola foto. La espalda y la suela no están: no se ven, y la IA las tendría que inventar. */
const CAMARAS = {
  objeto: ["three-quarter view, the camera turned about 40 degrees to the side", "clean side profile view at product height", "high angle looking down at about 45 degrees", "extreme close-up of the material, seams and hardware already visible in image 0, shallow depth of field"],
  prenda: ["laid flat and neatly arranged, seen straight from above", "on a wooden hanger, three-quarter view, the camera turned about 35 degrees to the side", "neatly folded, seen from a 45 degree angle", "extreme close-up of the fabric texture and the seams already visible in image 0, shallow depth of field"],
};
/** Cómo se usa cada tipo de producto y qué encuadre lo deja en primer plano. */
const USO = {
  calzado: "wearing the footwear on both feet, low camera angle, the footwear closest to the camera and in sharp focus",
  arriba: "wearing the garment, framed from the hips up",
  abajo: "wearing the garment, framed from the waist down to the feet",
  entera: "wearing the garment, full body in frame",
  extra: "wearing or holding the product the way it is normally used, framed close so the product is large and in sharp focus",
};
const PIEZA = { calzado: "footwear", arriba: "upper-body garment", abajo: "trousers, shorts or skirt", entera: "full-length garment or matching set", extra: "product" };
/** Cómo tiene que quedar armada cada prenda. Se dice lo que se quiere ver: pedirle que mantenga la forma hace que copie también las arrugas y la caída. */
const ARMADA = {
  arriba: "The neckline is clean and centred, the shoulders are level and well defined, both sleeves are mirror images hanging at the same angle with crisp even cuffs, the side seams run straight down and the bottom hem is one straight horizontal line.",
  abajo: "The waistband is straight, level and gently open, both legs are mirror images of the same width and length, with straight clean side seams and level even hems.",
  entera: "The neckline is clean and centred, the shoulders are level, the waist is well defined, both sides are mirror images and the skirt or legs fall straight and evenly to a level hem.",
};
export const TIPOS_ESCENA = { persona: MOMENTOS.length, fondo: FONDOS.length, angulo: CAMARAS.objeto.length };
const elegida = (o, k, si) => (Object.hasOwn(o, k) ? o[k] : o[si]);
const FIEL = "Use the exact product shown in image 0: keep its shape, proportions, colour, material, stitching, hardware, logo and lettering unchanged.";
/** Todo sale de listas propias: del pedido solo llegan claves, nunca texto. Las personas son siempre adultas e inventadas. */
export const pedidoDeEscena = ({ con, n, zona, quien }) => {
  const i = Number.isInteger(n) && n >= 0 ? n : 0;
  if (con === "angulo") return `Professional e-commerce product photograph from a new camera angle. ${FIEL} Show only that product, ${CAMARAS[zona === "calzado" || zona === "extra" ? "objeto" : "prenda"][i % CAMARAS.objeto.length]}. Do not add parts, pockets, prints or details that are not in image 0. Seamless light warm grey studio backdrop, soft even light, realistic contact shadow. No people, no props, no added text, no watermark.`;
  if (con === "catalogo") {
    const pieza = elegida(PIEZA, zona, "extra"), fin = "If a person, a hand, a hanger or another garment appears in image 0, leave it out and complete the part it was covering. The product is complete, centred and large in the frame, with a small margin on every side. Soft even studio light. Plain flat uniform mid grey background, no shadow, no props, no added text, no watermark.";
    return Object.hasOwn(ARMADA, zona)
      ? `Re-photograph the ${pieza} from image 0 as a brand new, perfectly pressed garment for a premium online store catalog. It is worn by an invisible ghost mannequin, seen straight from the front, filled out with a firm, structured, three-dimensional shape. Rebuild its silhouette: ${ARMADA[zona]} The fabric is smooth, taut and freshly steam-ironed, with the creases, folds, sagging and twisted outline of image 0 removed; only soft natural shading gives it volume. It is still the same garment: same colour, same fabric with its real visible weave, same type of neckline, same sleeve or leg length, same closures, pockets, seams, prints, logos and lettering. ${fin}`
      : `Professional e-commerce catalog photograph. Take only the ${pieza} shown in image 0 and prepare it for a professional catalog. ${FIEL} Clean, well lit, standing in its natural position, three-quarter view. Realistic material texture. ${fin}`;
  }
  return con === "persona"
    ? `Candid lifestyle advertising photograph. ${FIEL} Show ${elegida(QUIEN, quien, "mh")}, clearly an adult, genuinely enjoying the moment, ${elegida(USO, zona, "extra")}, ${MOMENTOS[i % MOMENTOS.length]}. The person is dressed in simple neutral everyday clothes that do not compete with the product, in a relaxed, modest, non-revealing pose. Natural skin and hands, correct anatomy, realistic light and shadows. The product is the hero of the image. No added text, no watermark, no other logos.`
    : `Professional advertising product photograph. ${FIEL} Show only that product, complete and large in the frame, ${FONDOS[i % FONDOS.length]}. Realistic contact shadows, crisp material texture, editorial styling. No people, no added text, no watermark, no other products for sale.`;
};

/** Una sola llamada, sin reintentos: cada intento gasta de la cuota. Devuelve los bytes de la imagen. */
export async function hacerEscena(env, foto, tipo, pedido, modelo = MODELO_ESCENA) {
  const f = new FormData();
  f.append("prompt", pedidoDeEscena(pedido));
  f.append("input_image_0", new Blob([foto], { type: tipo }), "producto.jpg");
  f.append("width", String(ANCHO)); f.append("height", String(ALTO));
  const r = new Response(f), x = await env.AI.run(modelo, { multipart: { body: r.body, contentType: r.headers.get("Content-Type") } });
  if (typeof x?.image !== "string" || !x.image) throw new Error("El modelo no devolvió una imagen");
  return Uint8Array.from(atob(x.image), (c) => c.charCodeAt(0));
}
