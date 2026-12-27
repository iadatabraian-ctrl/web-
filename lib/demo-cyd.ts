/* Datos de la demo privada para C&D Indumentaria (/demo/cyd). Fotos de su Instagram público (cyd.uruguay); portada de Pexels (licencia libre, id 8387147).
   Los precios $9.000 y $10.000 salen de sus publicaciones donde se ven; el resto, los talles, el stock y la
   composición son de ejemplo y el cliente debe confirmarlos. Se evitaron las prendas con marcas de terceros. */

import { pesos, waLaQuiero, type Producto, type TiendaConfig } from "@/lib/demo-tienda";

const UMBRAL = 6;
const T26 = (a: number, b: number, c: number, d: number, e: number) => ({ "2": a, "3": b, "4": c, "5": d, "6": e });
const SML = (s: number, m: number, l: number) => ({ S: s, M: m, L: l });

const PRODUCTOS: Producto[] = [
  { id: "pijama", nombre: "Pijama short y top", descripcion: "Top de breteles y short con volado, en lila con mariposas, blanco y rosa.", composicion: "Algodón y lycra, tela canalé.", precio: 10000, foto: "/demo/cyd/pijama.jpg", stock: SML(4, 6, 3) },
  { id: "baby-tee", nombre: "Baby tee estampada", descripcion: "Remera corta ajustada en negro, con estampado en relieve.", composicion: "Algodón peinado.", precio: 9000, foto: "/demo/cyd/baby-tee.jpg", stock: SML(5, 7, 2) },
  { id: "leopardo", nombre: "Musculosa animal print", descripcion: "Musculosa holgada con escote en V, para talles amplios.", composicion: "Viscosa y lycra, tela fresca.", precio: 10000, foto: "/demo/cyd/leopardo.jpg", stock: T26(3, 5, 4, 2, 1) },
  { id: "tie-dye", nombre: "Musculosa tie dye azul", descripcion: "Musculosa canalé con estampa tie dye en azul y crudo.", composicion: "Algodón y lycra, tela canalé.", precio: 10000, foto: "/demo/cyd/tie-dye.jpg", stock: T26(2, 4, 5, 3, 0) },
  { id: "animal-print", nombre: "Musculosa estampa vaca", descripcion: "Musculosa canalé con estampa de vaca en negro, marrón y rojo.", composicion: "Algodón y lycra, tela canalé.", precio: 10000, foto: "/demo/cyd/animal-print.jpg", stock: T26(4, 4, 3, 2, 2) },
  { id: "brillo-verde", nombre: "Musculosa con brillo, verde", descripcion: "Musculosa con cuello desbocado y brillo fino, en verde agua.", composicion: "Poliéster con lúrex.", precio: 10000, foto: "/demo/cyd/brillo-verde.jpg", stock: SML(3, 5, 4) },
  { id: "brillo-rosa", nombre: "Musculosa con brillo, rosa", descripcion: "Musculosa con cuello desbocado y brillo fino, en rosa y rosa pálido.", composicion: "Poliéster con lúrex.", precio: 10000, foto: "/demo/cyd/brillo-rosa.jpg", stock: SML(2, 6, 3) },
  { id: "capita", nombre: "Capita de tul con brillo", descripcion: "Capita suelta de tul con brillos, en rosa, negro, crema y marrones.", composicion: "Tul elastizado con strass.", precio: 10000, foto: "/demo/cyd/capita.jpg", stock: { Único: 9 } },
  { id: "mini-bordada", nombre: "Mini bordada", descripcion: "Mini de tul con lentejuelas y puntilla, en beige, bordó, marrón y negro.", composicion: "Tul bordado con forro.", precio: 10000, foto: "/demo/cyd/mini-bordada.jpg", stock: SML(3, 4, 2) },
  { id: "palazo", nombre: "Palazo Hawái", descripcion: "Pantalón palazo de tela texturada con estampa de hojas, tiro alto con elástico.", composicion: "Poliéster texturado.", precio: 10000, foto: "/demo/cyd/palazo.jpg", stock: T26(2, 5, 4, 3, 2) },
  { id: "bermuda", nombre: "Bermuda baggy de jean", descripcion: "Bermuda larga de jean con lavado claro. Del 36 al 48.", composicion: "Jean 100 % algodón.", precio: 10000, foto: "/demo/cyd/bermuda.jpg", stock: { "36": 2, "38": 4, "40": 5, "42": 4, "44": 3, "46": 2, "48": 0 } },
  { id: "rayadas", nombre: "Remera rayada dama", descripcion: "Remera canalé a rayas, en verde, rosa, bordó, negro y blanco.", composicion: "Algodón y lycra, tela canalé.", precio: 9000, foto: "/demo/cyd/rayadas.jpg", stock: SML(4, 6, 5) },
];

const DESDE = Math.min(...PRODUCTOS.map((p) => p.precio));

export const CYD: TiendaConfig = {
  slug: "cyd",
  nombre: "C&D Indumentaria",
  marca: "C&D",
  logo: "/demo/cyd/logo.png",
  hero: "/demo/cyd/hero.jpg",
  heroPos: "50% 30%",
  heroOscuro: false,
  acento: "#f06aa0",
  acentoOscuro: "#b0245f",
  eyebrow: "Nuevos ingresos",
  tituloL1: "Cómoda en casa,",
  tituloL2: "lista para salir.",
  subtitulo: `Musculosas, pijamas, minis y más desde ${pesos(DESDE)}, por unidad o por mayor. Desde ${UMBRAL} prendas, precio mayorista.`,
  ctaCatalogo: "Ver prendas",
  tituloCatalogo: "Nuevos ingresos",
  unidades: "prendas",
  tocar: "tocá una",
  vacio: "Todavía no elegiste ninguna prenda.",
  umbral: UMBRAL,
  descuento: 0.2,
  productos: PRODUCTOS,
  pagos: [
    { id: "transf", titulo: "Transferencia", ayuda: "Te pasamos los datos de la cuenta por WhatsApp y confirmás con el comprobante." },
    { id: "mp", titulo: "Mercado Pago y tarjetas", ayuda: "Se abre el pago de Mercado Pago, con tarjeta o con cuenta. En esta demo no se cobra." },
  ],
  envios: [
    { id: "envio", titulo: "Envío a domicilio" },
    { id: "retiro", titulo: "Retiro: lo coordinamos" },
  ],
  envioTexto: "Envíos a domicilio. Coordinamos el costo y el plazo por WhatsApp.",
  waLaQuiero: waLaQuiero("C&D Indumentaria"),
};
