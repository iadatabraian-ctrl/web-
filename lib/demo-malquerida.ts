/* Datos de la demo privada para Malquerida (/demo/malquerida). Fotos de los looks de su Instagram público (malquerida_uy), recortadas de capturas; portada de Pexels (licencia libre, id 17825002).
   Los precios, los talles, el stock, la composición y la política de mayorista son de ejemplo: el cliente debe confirmarlos.
   Se dejaron afuera las fotos con marcas de terceros visibles y la marcada como contenido de IA. */

import { pesos, waLaQuiero, type Producto, type TiendaConfig } from "@/lib/demo-tienda";

const UMBRAL = 6;
const SML = (s: number, m: number, l: number) => ({ S: s, M: m, L: l });
const JEAN = (a: number, b: number, c: number, d: number, e: number) => ({ "36": a, "38": b, "40": c, "42": d, "44": e });

const PRODUCTOS: Producto[] = [
  { id: "looks-salir", nombre: "Look halter bordó y short símil cuero", descripcion: "Halter bordó con aplique metálico en el escote y short símil cuero con hebillas y cierres.", composicion: "Top de tela satinada; short símil cuero con forro.", precio: 2190, foto: "/demo/malquerida/looks-salir.jpg", stock: SML(3, 5, 2) },
  { id: "noche-encaje", nombre: "Look top y mini de encaje, negro", descripcion: "Top con espalda descubierta y puntilla, y mini de encaje con volados y anillos metálicos.", composicion: "Poliéster y lycra; encaje elastizado.", precio: 2290, foto: "/demo/malquerida/noche-encaje.jpg", stock: SML(2, 4, 3) },
  { id: "noche-ante", nombre: "Conjunto de ante con flecos", descripcion: "Chaleco halter con cierre y botones metálicos, y falda larga con flecos, en ante marrón.", composicion: "Gamuza sintética.", precio: 2490, foto: "/demo/malquerida/noche-ante.jpg", stock: SML(2, 3, 2) },
  { id: "summer-tachas", nombre: "Look top con tachas y short de jean", descripcion: "Top con tachas y breteles para atar, y short de jean tiro bajo con botones.", composicion: "Top de neoprene; short de jean 100 % algodón.", precio: 2090, foto: "/demo/malquerida/summer-tachas.jpg", stock: SML(4, 5, 3) },
  { id: "summer-ante", nombre: "Look halter de ante y short de jean", descripcion: "Halter de ante bicolor con costura cruzada, short de jean con deshilachado y cinto marrón.", composicion: "Gamuza sintética; jean 100 % algodón.", precio: 2190, foto: "/demo/malquerida/summer-ante.jpg", stock: SML(3, 6, 2) },
  { id: "night-lino", nombre: "Look halter de lino y short de jean", descripcion: "Halter de lino con botones y punta asimétrica, short de jean claro y cinto marrón.", composicion: "Lino; jean 100 % algodón.", precio: 1990, foto: "/demo/malquerida/night-lino.jpg", stock: SML(4, 4, 3) },
  { id: "denim-atada", nombre: "Look blusa atada y short bordado", descripcion: "Blusa de manga larga para atar al frente y short beige bordado con perlas.", composicion: "Blusa de tela fluida; short bordado con forro.", precio: 2390, foto: "/demo/malquerida/denim-atada.jpg", stock: SML(2, 4, 4) },
  { id: "denim-encaje", nombre: "Look top y short de encaje, negro", descripcion: "Top con puntilla en el borde y short suelto con puntilla, para combinar con cinto de ojales.", composicion: "Poliéster y lycra; puntilla.", precio: 1890, foto: "/demo/malquerida/denim-encaje.jpg", stock: SML(5, 6, 4) },
  { id: "denim-cuero", nombre: "Look tubo bordó y short símil cuero", descripcion: "Top tubo bordó con puntilla y short símil cuero con tres hebillas por lado.", composicion: "Algodón y lycra; símil cuero.", precio: 2190, foto: "/demo/malquerida/denim-cuero.jpg", stock: SML(3, 3, 1) },
  { id: "denim-flores", nombre: "Look jean y top de flores", descripcion: "Jean de lavado medio con tajo en el ruedo y top negro de breteles con estampado de flores.", composicion: "Jean con elastano; top de tul flocado.", precio: 2490, foto: "/demo/malquerida/denim-flores.jpg", stock: JEAN(2, 4, 4, 3, 0) },
  { id: "denim-halter", nombre: "Look jean y halter blanco", descripcion: "Jean azul con costura decorativa y halter blanco con puntilla y espalda para atar.", composicion: "Jean con elastano; halter de tela satinada.", precio: 2490, foto: "/demo/malquerida/denim-halter.jpg", stock: JEAN(3, 3, 4, 2, 2) },
  { id: "western-negro", nombre: "Look corset y short con tachas, negro", descripcion: "Corset de encaje con breteles y short negro con tachas y estrellas metálicas.", composicion: "Corset de encaje con ballenas; short de gabardina.", precio: 2390, foto: "/demo/malquerida/western-negro.jpg", stock: SML(2, 4, 3) },
];

const DESDE = Math.min(...PRODUCTOS.map((p) => p.precio));

export const MALQUERIDA: TiendaConfig = {
  slug: "malquerida",
  nombre: "Malquerida",
  marca: "MALQUERIDA",
  logo: "/demo/malquerida/logo.png",
  hero: "/demo/malquerida/hero.jpg",
  heroPos: "50% 22%",
  heroOscuro: true,
  acento: "#f27fae",
  acentoOscuro: "#b0245f",
  eyebrow: "Western summer",
  tituloL1: "Hoy salís.",
  tituloL2: "¿Qué te ponés?",
  subtitulo: `Tops, shorts, jeans y conjuntos para cada salida, desde ${pesos(DESDE).replace(" ", "\u00a0")}. Desde ${UMBRAL} prendas, precio mayorista.`,
  ctaCatalogo: "Ver looks",
  tituloCatalogo: "Nuevos looks",
  unidades: "looks",
  tocar: "tocá uno",
  vacio: "Todavía no elegiste ningún look.",
  umbral: UMBRAL,
  descuento: 0.15,
  productos: PRODUCTOS,
  pagos: [
    { id: "transf", titulo: "Transferencia", ayuda: "Te pasamos los datos de la cuenta por WhatsApp y confirmás con el comprobante." },
    { id: "mp", titulo: "Mercado Pago y tarjetas", ayuda: "Se abre el pago de Mercado Pago, con tarjeta o con cuenta. En esta demo no se cobra." },
  ],
  envios: [
    { id: "envio", titulo: "Envío por DAC a todo el país" },
    { id: "retiro", titulo: "Retiro: lo coordinamos" },
  ],
  envioTexto: "Por DAC a todo el país. Coordinamos el costo y el plazo por WhatsApp.",
  waLaQuiero: waLaQuiero("Malquerida"),
};
