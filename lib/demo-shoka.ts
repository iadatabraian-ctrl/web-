/* Datos de la demo privada para SHOKA (/demo/shoka). Fotos tomadas del canal de WhatsApp de la tienda;
   precios, stock y talles son de ejemplo. */

import { pesos, waLaQuiero, type Producto, type TiendaConfig } from "@/lib/demo-tienda";

const UMBRAL = 6;

const PRODUCTOS: Producto[] = [
  { id: "boca", nombre: "Conjunto azul y blanco", descripcion: "Remera azul con short blanco. Con campera, $2.890.", composicion: "Remera y short de poliéster deportivo.", precio: 2290, foto: "/demo/shoka/boca.jpg", stock: { S: 3, M: 6, L: 4, XL: 2 } },
  { id: "alemania-negro", nombre: "Conjunto polo negro", descripcion: "Polo negro con short deportivo con cierres. Con campera y pantalón, $2.990.", composicion: "Polo de poliéster; short de tela liviana con cierres.", precio: 2290, foto: "/demo/shoka/alemania-negro.jpg", stock: { S: 2, M: 5, L: 5, XL: 3 } },
  { id: "alemania-blanco", nombre: "Conjunto polo blanco", descripcion: "Polo blanco con short negro con franjas. Con campera y pantalón, $2.990.", composicion: "Polo de poliéster; short de tela liviana con cierres.", precio: 2290, foto: "/demo/shoka/alemania-blanco.jpg", stock: { S: 0, M: 4, L: 3, XL: 2 } },
  { id: "francia-7", nombre: "Conjunto polo azul marino", descripcion: "Polo azul marino con short blanco. Con chaleco, $2.290.", composicion: "Polo de poliéster; short de tela liviana.", precio: 2290, foto: "/demo/shoka/francia-7.jpg", stock: { S: 4, M: 6, L: 2, XL: 0 } },
  { id: "espana", nombre: "Conjunto polo rojo", descripcion: "Polo rojo con short gris oscuro con cierres.", composicion: "Polo de poliéster; short de tela liviana con cierres.", precio: 2290, foto: "/demo/shoka/espana.jpg", stock: { S: 3, M: 3, L: 5, XL: 1 } },
  { id: "francia-nike", nombre: "Conjunto azul marino", descripcion: "Polo y short azul marino a tono.", composicion: "Polo y short de poliéster liviano.", precio: 2290, foto: "/demo/shoka/francia-nike.jpg", stock: { S: 1, M: 5, L: 4, XL: 3 } },
  { id: "nike-blanco", nombre: "Conjunto remera blanca y short azul", descripcion: "Remera blanca con short azul marino deportivo.", composicion: "Remera deportiva de poliéster; short de tela liviana.", precio: 2290, foto: "/demo/shoka/nike-blanco.jpg", stock: { S: 5, M: 7, L: 4, XL: 2 } },
  { id: "nike-negro", nombre: "Conjunto remera negra y short azul", descripcion: "Remera negra con short azul marino deportivo.", composicion: "Remera deportiva de poliéster; short de tela liviana.", precio: 2290, foto: "/demo/shoka/nike-negro.jpg", stock: { S: 2, M: 6, L: 3, XL: 0 } },
  { id: "jordan", nombre: "Conjunto negro con franjas", descripcion: "Remera oversize y bermuda con franjas blancas.", composicion: "Remera oversize y bermuda de algodón.", precio: 2890, foto: "/demo/shoka/jordan.jpg", stock: { S: 3, M: 4, L: 5, XL: 2 } },
  { id: "adidas-jean", nombre: "Remera + bermuda de jean", descripcion: "Remera crema con bermuda de jean. Conjunto bermuda + remera.", composicion: "Remera de algodón; bermuda de jean.", precio: 2890, foto: "/demo/shoka/adidas-jean.jpg", stock: { S: 4, M: 6, L: 5, XL: 2 } },
  { id: "gta-negro", nombre: "Conjunto estampado negro", descripcion: "Remera oversize estampada con short de cordón y franjas.", composicion: "Remera de algodón estampada; short de algodón.", precio: 2890, foto: "/demo/shoka/gta-negro.jpg", stock: { S: 3, M: 7, L: 0, XL: 2 } },
  { id: "gta-blanco", nombre: "Conjunto estampado blanco y verde", descripcion: "Remera blanca estampada con short verde y franjas.", composicion: "Remera de algodón estampada; short de algodón.", precio: 2890, foto: "/demo/shoka/gta-blanco.jpg", stock: { S: 2, M: 5, L: 4, XL: 0 } },
];

const DESDE = Math.min(...PRODUCTOS.map((p) => p.precio));

export const SHOKA: TiendaConfig = {
  slug: "shoka",
  nombre: "SHOKA",
  marca: "SHOKA",
  logo: "/demo/shoka/logo.png",
  hero: "/demo/shoka/hero.jpg",
  heroPos: "50% 26%",
  heroOscuro: true,
  acento: "#2dd4cf",
  acentoOscuro: "#0b7a75",
  eyebrow: "Nuevos ingresos",
  tituloL1: "Un conjunto",
  tituloL2: "y ya estás.",
  subtitulo: `Short y remera que ya vienen combinados, desde ${pesos(DESDE)}. Envíos por DAC al interior. Pagá con giro, transferencia, Mercado Pago o tarjeta. Desde ${UMBRAL} prendas, precio mayorista.`,
  ctaCatalogo: "Ver conjuntos",
  tituloCatalogo: "Colección",
  unidades: "conjuntos",
  tocar: "tocá uno",
  vacio: "Todavía no elegiste ningún conjunto.",
  umbral: UMBRAL,
  descuento: 0.2,
  productos: PRODUCTOS,
  pagos: [
    { id: "giro", titulo: "Giro", ayuda: "Te pasamos los datos del giro por WhatsApp y confirmás con el comprobante." },
    { id: "transf", titulo: "Transferencia", ayuda: "Te pasamos los datos de la cuenta por WhatsApp y confirmás con el comprobante." },
    { id: "mp", titulo: "Mercado Pago y tarjetas", ayuda: "Se abre el pago de Mercado Pago, con tarjeta o con cuenta. En esta demo no se cobra." },
  ],
  envios: [
    { id: "envio", titulo: "Envío por DAC al interior" },
    { id: "retiro", titulo: "Montevideo: lo coordinamos" },
  ],
  envioTexto: "Por DAC al interior y fuera de Montevideo.",
  waLaQuiero: waLaQuiero("SHOKA"),
  panel: true,
};
