/* Datos de la demo privada para Vale Indumentaria Showroom (/demo/vale). Fotos de los looks de su Instagram público (indumentaria_vale), recortadas de capturas; portada de Pexels (licencia libre, id 27091207).
   Los nombres, las descripciones, los precios, los talles, el stock, la composición y la política de mayorista son de ejemplo: el cliente debe confirmarlos.
   Se dejó afuera la foto donde se ven etiquetas de marcas de terceros. */

import { pesos, waLaQuiero, type Producto, type TiendaConfig } from "@/lib/demo-tienda";

const UMBRAL = 6;
const SML = (s: number, m: number, l: number) => ({ S: s, M: m, L: l });

const PRODUCTOS: Producto[] = [
  { id: "short-flores", nombre: "Conjunto camisa de flores y short celeste", descripcion: "Camisa amplia de manga murciélago con estampado de flores, y short celeste de tiro alto con pinzas. Se muestra con cinto blanco.", composicion: "Camisa de tela fluida; short de lino y viscosa.", precio: 2890, foto: "/demo/vale/short-flores.jpg", stock: SML(3, 5, 2) },
  { id: "top-ojalillo", nombre: "Conjunto top de ojalillo y short rayado", descripcion: "Top blanco bordado con terminación en ondas, y short celeste a rayas con volados y elástico en la cintura.", composicion: "Top de algodón; short de lino rayado.", precio: 2490, foto: "/demo/vale/top-ojalillo.jpg", stock: SML(4, 4, 3) },
  { id: "camisa-volados", nombre: "Conjunto camisa con volados y short bordado", descripcion: "Camisa blanca sin mangas con volados en los hombros, y short camel con bordado calado en el ruedo. Se muestra con cinto marrón.", composicion: "Camisa de algodón; short de gabardina bordada.", precio: 2790, foto: "/demo/vale/camisa-volados.jpg", stock: SML(2, 5, 3) },
  { id: "halter-mini", nombre: "Conjunto halter blanco y mini con volados", descripcion: "Halter blanco con breteles cruzados, y mini blanca con bordado de flores y dos volados. Se muestra con cinto metálico.", composicion: "Halter de algodón; mini de algodón bordado.", precio: 2590, foto: "/demo/vale/halter-mini.jpg", stock: SML(3, 4, 2) },
  { id: "vestido-ojalillo", nombre: "Vestido largo de ojalillo", descripcion: "Vestido largo blanco con breteles finos, escote en V y volado bordado en el ruedo.", composicion: "Algodón bordado con forro.", precio: 3290, foto: "/demo/vale/vestido-ojalillo.jpg", stock: SML(2, 3, 2) },
  { id: "halter-animal", nombre: "Conjunto halter animal print y short negro", descripcion: "Halter de tul con estampado animal para atar al cuello, y short negro deshilachado. Se muestra con cinto negro.", composicion: "Tul estampado; short de jean con elastano.", precio: 2390, foto: "/demo/vale/halter-animal.jpg", stock: SML(3, 4, 2) },
  { id: "top-perlas", nombre: "Conjunto top bordado y short de jean claro", descripcion: "Top marrón con bordado de cuentas, y short de jean claro tiro medio. Se muestra con cinto marrón.", composicion: "Top de tul bordado; short de jean con elastano.", precio: 2390, foto: "/demo/vale/top-perlas.jpg", stock: SML(4, 5, 3) },
  { id: "remera-cuero", nombre: "Conjunto remera estampada y mini símil cuero", descripcion: "Remera blanca con hombros símil cuero y estampado de corazón con lentejuelas, y mini negra con puntilla en el ruedo.", composicion: "Remera de algodón; mini símil cuero con forro.", precio: 2690, foto: "/demo/vale/remera-cuero.jpg", stock: SML(3, 4, 2) },
  { id: "vestido-rojo", nombre: "Vestido rojo con breteles de piedras", descripcion: "Vestido rojo con escote halter y breteles con piedras que se cruzan en el cuello.", composicion: "Jersey elastizado.", precio: 2990, foto: "/demo/vale/vestido-rojo.jpg", stock: SML(2, 3, 1) },
  { id: "lentejuelas", nombre: "Conjunto buzo de lentejuelas y short de satén", descripcion: "Buzo amplio de lentejuelas plateadas, y short negro de satén con puntilla en el ruedo. Se muestra con cinto metálico.", composicion: "Buzo de punto con lentejuelas; short de satén.", precio: 3190, foto: "/demo/vale/lentejuelas.jpg", stock: SML(2, 3, 2) },
  { id: "tubo-negro", nombre: "Conjunto tubo blanco y mini negra", descripcion: "Top tubo blanco con tachas en el escote, y mini negra calada. Se muestra con cinto negro.", composicion: "Top de algodón y lycra; mini de tela calada con forro.", precio: 2490, foto: "/demo/vale/tubo-negro.jpg", stock: SML(3, 4, 3) },
];

const DESDE = Math.min(...PRODUCTOS.map((p) => p.precio));

export const VALE: TiendaConfig = {
  slug: "vale",
  nombre: "Vale Indumentaria",
  marca: "VALE",
  logo: "/demo/vale/logo.png",
  hero: "/demo/vale/hero.jpg",
  heroPos: "50% 35%",
  heroOscuro: true,
  acento: "#c9a27a",
  acentoOscuro: "#7a5430",
  eyebrow: "Nuevos ingresos",
  tituloL1: "Ese vestido que",
  tituloL2: "estabas buscando.",
  subtitulo: `Conjuntos y vestidos para salir o para todos los días, desde ${pesos(DESDE).replace(" ", "\u00a0")}. Envíos a todo el país. Pagá con transferencia, Mercado Pago o tarjeta. Desde ${UMBRAL} prendas, precio mayorista.`,
  ctaCatalogo: "Ver looks",
  tituloCatalogo: "Colección",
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
    { id: "envio", titulo: "Envío a todo el país" },
    { id: "retiro", titulo: "Retiro en el showroom: lo coordinamos" },
  ],
  envioTexto: "Envíos a todo el país. Coordinamos el costo y el plazo por WhatsApp.",
  waLaQuiero: waLaQuiero("Vale Indumentaria"),
};
