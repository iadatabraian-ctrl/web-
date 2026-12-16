/* Base de las demos privadas de tienda (/demo/<cliente>). Cada cliente es un objeto TiendaConfig:
   cambian fotos, productos, textos y colores; el recorrido (catálogo, ficha con zoom, carrito en pasos,
   pedido a WhatsApp) es el mismo. Los datos de cada demo son de ejemplo hasta que el cliente los confirme. */

export type Talle = string;

export type Producto = {
  id: string;
  nombre: string;
  descripcion: string;
  composicion: string; // de ejemplo: el cliente debe confirmar la real
  precio: number;
  foto: string;
  stock: Record<Talle, number>; // las claves son los talles, en el orden en que se muestran
};

export type Pago = { id: string; titulo: string; ayuda: string };
export type Envio = { id: "envio" | "retiro"; titulo: string };

export type TiendaConfig = {
  slug: string;
  nombre: string;
  marca: string; // texto junto al logo
  logo: string;
  hero: string;
  heroPos: string; // object-position de la foto de portada
  heroOscuro: boolean; // portada oscura con texto blanco, o clara con texto negro
  acento: string;
  acentoOscuro: string; // acento legible sobre blanco, para texto
  eyebrow: string;
  tituloL1: string;
  tituloL2: string;
  subtitulo: string;
  ctaCatalogo: string;
  tituloCatalogo: string;
  unidades: string; // "conjuntos", "prendas"
  tocar: string; // "tocá uno", "tocá una"
  vacio: string;
  umbral: number; // unidades desde las que rige el precio mayorista
  descuento: number; // 0.2 = 20 %
  productos: Producto[];
  pagos: Pago[];
  envios: Envio[];
  envioTexto: string;
  waLaQuiero: string;
  esquinas?: "recta"; // botones y tarjetas con esquinas poco redondeadas (por defecto, muy redondeadas)
  panel?: boolean; // si tiene demo del panel de gestión en /demo/<slug>/panel
};

/* Formato manual para evitar diferencias de Intl entre servidor y navegador. */
export function pesos(n: number): string {
  return "$ " + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

export const WA_DEPLOYUY = "59898648853";
export const waLaQuiero = (cliente: string) =>
  `https://wa.me/${WA_DEPLOYUY}?text=${encodeURIComponent(`Hola, vi la demo de la tienda para ${cliente} y la quiero.`)}`;
