/* Datos de ejemplo de la tienda de demostración (/demo/tienda).
   Marca ficticia («Norte»): nada de esto es de un cliente real. Precios, talles y stock son inventados. */

export type Talle = "S" | "M" | "L" | "XL";
export const TALLES: Talle[] = ["S", "M", "L", "XL"];

export type Estilo = "basico" | "polo" | "deportivo" | "estampado";
export type Parte = "conjunto" | "remera" | "bermuda";

export type Paleta = { nombre: string; remera: string; bermuda: string; detalle: string };

export type Producto = {
  id: string;
  nombre: string;
  parte: Parte;
  estilo: Estilo;
  precio: number;
  descripcion: string;
  paletas: Paleta[];
  stock: Record<Talle, number>;
};

/** A partir de esta cantidad total de prendas se aplica el precio mayorista. */
export const UMBRAL_MAYORISTA = 6;
export const DESCUENTO_MAYORISTA = 0.2;

export const PRODUCTOS: Producto[] = [
  {
    id: "cbasico",
    nombre: "Conjunto Básico",
    parte: "conjunto",
    estilo: "basico",
    precio: 1490,
    descripcion: "Remera y bermuda de algodón liso.",
    paletas: [
      { nombre: "Negro", remera: "#232326", bermuda: "#2f2f33", detalle: "#f1efe9" },
      { nombre: "Arena", remera: "#e6dac3", bermuda: "#c9b793", detalle: "#6b5b3e" },
      { nombre: "Verde", remera: "#7c9a86", bermuda: "#46614f", detalle: "#eef3ee" },
    ],
    stock: { S: 5, M: 3, L: 0, XL: 2 },
  },
  {
    id: "cpolo",
    nombre: "Conjunto Polo",
    parte: "conjunto",
    estilo: "polo",
    precio: 1690,
    descripcion: "Polo con cuello y bermuda a juego.",
    paletas: [
      { nombre: "Blanco", remera: "#f3f0ea", bermuda: "#222f4a", detalle: "#222f4a" },
      { nombre: "Bordó", remera: "#8c3140", bermuda: "#e7e1d6", detalle: "#e7e1d6" },
      { nombre: "Celeste", remera: "#9fbfd9", bermuda: "#2c4057", detalle: "#2c4057" },
    ],
    stock: { S: 2, M: 6, L: 4, XL: 1 },
  },
  {
    id: "cdeportivo",
    nombre: "Conjunto Deportivo",
    parte: "conjunto",
    estilo: "deportivo",
    precio: 1790,
    descripcion: "Con franjas laterales, liviano y de secado rápido.",
    paletas: [
      { nombre: "Negro y blanco", remera: "#1e1e21", bermuda: "#2a2a2e", detalle: "#f4f2ed" },
      { nombre: "Gris", remera: "#b9bbbe", bermuda: "#55585d", detalle: "#fafafa" },
      { nombre: "Azul", remera: "#3157a6", bermuda: "#1d3566", detalle: "#f4f2ed" },
    ],
    stock: { S: 4, M: 4, L: 3, XL: 0 },
  },
  {
    id: "cmontana",
    nombre: "Conjunto Montaña",
    parte: "conjunto",
    estilo: "estampado",
    precio: 1590,
    descripcion: "Estampado exclusivo en el pecho.",
    paletas: [
      { nombre: "Blanco", remera: "#f4f1ea", bermuda: "#3a4a3f", detalle: "#c2603a" },
      { nombre: "Negro", remera: "#232326", bermuda: "#2f2f33", detalle: "#e5a24a" },
    ],
    stock: { S: 3, M: 2, L: 5, XL: 3 },
  },
  {
    id: "remera",
    nombre: "Remera Oversize",
    parte: "remera",
    estilo: "basico",
    precio: 690,
    descripcion: "Corte amplio, algodón peinado.",
    paletas: [
      { nombre: "Blanco", remera: "#f4f1ea", bermuda: "#cfcabd", detalle: "#d9d4c8" },
      { nombre: "Negro", remera: "#232326", bermuda: "#2a2a2d", detalle: "#f1efe9" },
      { nombre: "Terracota", remera: "#b9694a", bermuda: "#a35f45", detalle: "#f3e4dc" },
    ],
    stock: { S: 8, M: 8, L: 6, XL: 4 },
  },
  {
    id: "bermuda",
    nombre: "Bermuda Jogger",
    parte: "bermuda",
    estilo: "basico",
    precio: 890,
    descripcion: "Con cordón y bolsillos laterales.",
    paletas: [
      { nombre: "Gris", remera: "#b7b7b7", bermuda: "#7b7e84", detalle: "#f1f1f1" },
      { nombre: "Negro", remera: "#3a3a3d", bermuda: "#2b2b2f", detalle: "#f1efe9" },
      { nombre: "Caqui", remera: "#c8bd9b", bermuda: "#a39874", detalle: "#f1ece0" },
    ],
    stock: { S: 5, M: 0, L: 5, XL: 2 },
  },
];

/** 1490 → «$ 1.490» (a mano, para que el servidor y el navegador escriban lo mismo). */
export function pesos(n: number): string {
  return "$ " + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}
