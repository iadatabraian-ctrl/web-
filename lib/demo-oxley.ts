/* Datos de la demo privada para Oxley Indumentaria (/demo/oxley). Fotos de las prendas de su Instagram público (oxley_ind), recortadas de capturas; portada de Pexels (licencia libre, id 3819965).
   Los nombres, las descripciones, los precios, los talles, el stock, la composición y la política de mayorista son de ejemplo: el cliente debe confirmarlos.
   En los textos no se nombra ninguna marca de terceros: las fotos muestran las prendas tal como las publica el cliente, y su autenticidad no está verificada. */

import { pesos, waLaQuiero, type Producto, type TiendaConfig } from "@/lib/demo-tienda";

const UMBRAL = 6;
const MLXL = (m: number, l: number, xl: number) => ({ M: m, L: l, XL: xl });
const SML = (s: number, m: number, l: number) => ({ S: s, M: m, L: l });
const JEAN = (a: number, b: number, c: number, d: number) => ({ "38": a, "40": b, "42": c, "44": d });

const PRODUCTOS: Producto[] = [
  { id: "conjunto-estampado", nombre: "Conjunto negro con estampado grande", descripcion: "Remera y short negros con estampado en relieve que ocupa el frente. Se muestra con gorra a tono.", composicion: "Algodón peinado.", precio: 2890, foto: "/demo/oxley/conjunto-estampado.jpg", stock: MLXL(4, 5, 3) },
  { id: "conjunto-bicolor", nombre: "Conjunto bicolor negro y blanco", descripcion: "Remera con paneles laterales blancos y short con cordón y bolsillos con cierre. Se muestra con gorra blanca.", composicion: "Algodón con lycra.", precio: 3090, foto: "/demo/oxley/conjunto-bicolor.jpg", stock: MLXL(3, 4, 2) },
  { id: "conjunto-vivo-rosa", nombre: "Conjunto negro con vivo rosa", descripcion: "Remera y pantalón largo con cordón y vivo rosa a lo largo. Se muestra con gorra negra.", composicion: "Algodón frisado.", precio: 3190, foto: "/demo/oxley/conjunto-vivo-rosa.jpg", stock: MLXL(2, 4, 2) },
  { id: "conjunto-azul", nombre: "Conjunto remera negra y short azul de red", descripcion: "Remera negra con estampado de letras en azul y short de red deportiva con vivos en el ruedo. Se muestra con gorra celeste.", composicion: "Remera de algodón; short de poliéster.", precio: 2990, foto: "/demo/oxley/conjunto-azul.jpg", stock: MLXL(3, 3, 2) },
  { id: "conjunto-rojo-fuego", nombre: "Conjunto remera roja y short estampado", descripcion: "Remera roja con estampado al frente y short con estampado de rayos en rojo y negro.", composicion: "Remera de algodón; short de poliéster.", precio: 2990, foto: "/demo/oxley/conjunto-rojo-fuego.jpg", stock: MLXL(2, 4, 3) },
  { id: "conjunto-blanco-rojo", nombre: "Conjunto remera blanca y short rojo", descripcion: "Remera blanca con estampado en rojo y negro, y short rojo con vivos negros en el ruedo. Se muestra con gorra roja.", composicion: "Remera de algodón; short de poliéster.", precio: 2890, foto: "/demo/oxley/conjunto-blanco-rojo.jpg", stock: MLXL(4, 3, 2) },
  { id: "polo-negro", nombre: "Polo negro con vivo blanco", descripcion: "Polo de piqué negro con vivo blanco cruzado en el pecho y estampado grande en la espalda.", composicion: "Piqué de algodón.", precio: 2490, foto: "/demo/oxley/polo-negro.jpg", stock: MLXL(3, 5, 4) },
  { id: "polo-azul", nombre: "Polo azul marino con vivo blanco", descripcion: "Polo de piqué azul marino con vivo blanco cruzado en el pecho y estampado grande en la espalda.", composicion: "Piqué de algodón.", precio: 2490, foto: "/demo/oxley/polo-azul.jpg", stock: MLXL(4, 4, 2) },
  { id: "raglan-rosa", nombre: "Remera raglan rosa con estampado y short de jean", descripcion: "Remera ajustada rosa con mangas grises y estampado bordado en el pecho, y short de jean claro con botamanga.", composicion: "Remera de algodón y lycra; short de jean con elastano.", precio: 1790, foto: "/demo/oxley/raglan-rosa.jpg", stock: SML(4, 5, 3) },
  { id: "raglan-rostro", nombre: "Remera raglan con estampado de rostro", descripcion: "Remera ajustada blanca con mangas marrones y estampado de rostro al frente, con short de jean claro.", composicion: "Remera de algodón y lycra; short de jean con elastano.", precio: 1790, foto: "/demo/oxley/raglan-rostro.jpg", stock: SML(3, 4, 4) },
  { id: "top-rosa-volados", nombre: "Remera rosa y blanca con mangas con volado", descripcion: "Remera de morley acanalado en blanco y rosa, con mangas con volado y ruedo ondulado, y short de jean claro.", composicion: "Morley de algodón; short de jean con elastano.", precio: 1690, foto: "/demo/oxley/top-rosa-volados.jpg", stock: SML(5, 4, 3) },
  { id: "jean-lavado", nombre: "Jean negro lavado, corte chupín", descripcion: "Jean negro con lavado desteñido y corte chupín.", composicion: "Jean con elastano.", precio: 3290, foto: "/demo/oxley/jean-lavado.jpg", stock: JEAN(3, 4, 4, 2) },
  { id: "jean-pintado", nombre: "Jean negro con pintura y roturas", descripcion: "Jean negro con detalles pintados en blanco y roturas en las piernas.", composicion: "Jean con elastano.", precio: 3490, foto: "/demo/oxley/jean-pintado.jpg", stock: JEAN(2, 3, 3, 0) },
  { id: "jean-strass", nombre: "Jean negro con strass y parches", descripcion: "Jean negro recto con strass en toda la tela y parches desflecados.", composicion: "Jean con elastano.", precio: 3490, foto: "/demo/oxley/jean-strass.jpg", stock: JEAN(2, 3, 2, 2) },
];

const DESDE = Math.min(...PRODUCTOS.map((p) => p.precio));

export const OXLEY: TiendaConfig = {
  slug: "oxley",
  nombre: "Oxley Indumentaria",
  marca: "OXLEY",
  logo: "/demo/oxley/logo.png",
  hero: "/demo/oxley/hero.jpg",
  heroPos: "50% 30%",
  heroOscuro: true,
  esquinas: "recta",
  acento: "#c08a5a",
  acentoOscuro: "#6b3f24",
  eyebrow: "Nuevos ingresos",
  tituloL1: "Lo que te ponés",
  tituloL2: "siempre, renovado.",
  subtitulo: `Conjuntos, remeras y jeans para todos los días, desde ${pesos(DESDE).replace(" ", "\u00a0")}. Envíos a todo el país. Pagá con transferencia, Mercado Pago o tarjeta. Desde ${UMBRAL} prendas, precio mayorista.`,
  ctaCatalogo: "Ver prendas",
  tituloCatalogo: "Colección",
  unidades: "prendas",
  tocar: "tocá una",
  vacio: "Todavía no elegiste ninguna prenda.",
  umbral: UMBRAL,
  descuento: 0.15,
  productos: PRODUCTOS,
  pagos: [
    { id: "transf", titulo: "Transferencia", ayuda: "Te pasamos los datos de la cuenta por WhatsApp y confirmás con el comprobante." },
    { id: "mp", titulo: "Mercado Pago y tarjetas", ayuda: "Se abre el pago de Mercado Pago, con tarjeta o con cuenta. En esta demo no se cobra." },
  ],
  envios: [
    { id: "envio", titulo: "Envío a todo el país" },
    { id: "retiro", titulo: "Retiro en el local: lo coordinamos" },
  ],
  envioTexto: "Envíos a todo el país. Coordinamos el costo y el plazo por WhatsApp.",
  waLaQuiero: waLaQuiero("Oxley Indumentaria"),
};
