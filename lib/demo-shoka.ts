/* Datos de la demo privada para SHOKA (/demo/shoka). Fotos tomadas del canal de WhatsApp de la tienda;
   precios, stock y talles son de ejemplo. */

export type Talle = "S" | "M" | "L" | "XL";
export const TALLES: Talle[] = ["S", "M", "L", "XL"];

export const UMBRAL_MAYORISTA = 6;
export const DESCUENTO_MAYORISTA = 0.2;

export type Producto = {
  id: string;
  nombre: string;
  descripcion: string;
  composicion: string; // de ejemplo: SHOKA debe confirmar la real
  precio: number;
  foto: string;
  stock: Record<Talle, number>;
};

export const PRODUCTOS: Producto[] = [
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

/* Formato manual para evitar diferencias de Intl entre servidor y navegador. */
export function pesos(n: number): string {
  return "$ " + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}
