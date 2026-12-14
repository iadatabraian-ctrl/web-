/* Datos y almacenamiento de la demo del panel de gestión (/demo/<cliente>/panel).
   Todo vive en el navegador (localStorage): no hay base de datos. Sirve para mostrar el recorrido completo:
   el pedido armado en la tienda demo aparece en el panel, y los cambios de stock y precio se ven en la tienda. */

import type { Producto, TiendaConfig } from "@/lib/demo-tienda";

export type Estado = "pendiente" | "confirmado" | "enviado" | "entregado" | "cancelado";
export type LineaPedido = { id: string; t: string; q: number };
export type PedidoPanel = {
  numero: number;
  creado: number; // milisegundos
  cliente: string;
  ciudad: string;
  pago: string; // id de config.pagos
  envio: string; // id de config.envios
  lineas: LineaPedido[];
  total: number;
  mayorista: boolean;
  estado: Estado;
  pagado: boolean;
};
export type Ajustes = Record<string, { precio?: number; stock?: Record<string, number> }>;

const clave = (slug: string, tipo: string) => `demo-${slug}-${tipo}`;

function leer<T>(k: string, defecto: T): T {
  try {
    const v = localStorage.getItem(k);
    return v ? (JSON.parse(v) as T) : defecto;
  } catch {
    return defecto;
  }
}
function guardar(k: string, valor: unknown) {
  try {
    localStorage.setItem(k, JSON.stringify(valor));
  } catch {
    /* sin almacenamiento (ventana privada): la demo sigue andando, solo no recuerda */
  }
}

export const leerPedidos = (slug: string) => leer<PedidoPanel[] | null>(clave(slug, "pedidos"), null);
export const guardarPedidos = (slug: string, p: PedidoPanel[]) => guardar(clave(slug, "pedidos"), p);
export const leerAjustes = (slug: string) => leer<Ajustes>(clave(slug, "ajustes"), {});
export const guardarAjustes = (slug: string, a: Ajustes) => guardar(clave(slug, "ajustes"), a);
export const leerSesion = (slug: string) => leer<boolean>(clave(slug, "sesion"), false);
export const guardarSesion = (slug: string, v: boolean) => guardar(clave(slug, "sesion"), v);

/* Los pedidos que arma la tienda quedan en una cola; el panel los toma al abrirse. */
export function encolarPedido(slug: string, p: PedidoPanel) {
  guardar(clave(slug, "cola"), [...leer<PedidoPanel[]>(clave(slug, "cola"), []), p]);
}
export function tomarCola(slug: string): PedidoPanel[] {
  const c = leer<PedidoPanel[]>(clave(slug, "cola"), []);
  if (c.length) guardar(clave(slug, "cola"), []);
  return c;
}

/* Numeración: los pedidos de ejemplo llegan hasta el #1041, así que el primero de la tienda es el #1042. */
export function proximoNumero(slug: string): number {
  const n = leer<number>(clave(slug, "num"), 1042);
  guardar(clave(slug, "num"), n + 1);
  return n;
}

export function reiniciar(slug: string) {
  try {
    for (const t of ["pedidos", "ajustes", "cola", "num"]) localStorage.removeItem(clave(slug, t));
  } catch {
    /* nada */
  }
}

export function aplicarAjustes(productos: Producto[], a: Ajustes): Producto[] {
  return productos.map((p) => {
    const x = a[p.id];
    return x ? { ...p, precio: x.precio ?? p.precio, stock: { ...p.stock, ...x.stock } } : p;
  });
}

const MIN = 60_000;

/* Pedidos de ejemplo armados con los productos de la propia tienda: cada demo muestra sus fotos. */
export function pedidosEjemplo(c: TiendaConfig): PedidoPanel[] {
  const ps = c.productos;
  const pr = (i: number) => ps[i % ps.length];
  const talle = (p: Producto) => Object.keys(p.stock).find((t) => p.stock[t] > 0) ?? Object.keys(p.stock)[0];
  const linea = (i: number, q: number): LineaPedido => ({ id: pr(i).id, t: talle(pr(i)), q });
  const total = (ls: LineaPedido[]) => {
    const sub = ls.reduce((a, l) => a + ps.find((p) => p.id === l.id)!.precio * l.q, 0);
    const un = ls.reduce((a, l) => a + l.q, 0);
    return un >= c.umbral ? { total: Math.round(sub * (1 - c.descuento)), mayorista: true } : { total: sub, mayorista: false };
  };
  const pago = (i: number) => c.pagos[i % c.pagos.length].id;
  const envio = (i: number) => c.envios[i % c.envios.length].id;
  const ahora = Date.now();
  const armar = (numero: number, minutos: number, cliente: string, ciudad: string, pg: number, ev: number, ls: LineaPedido[], estado: Estado, pagado: boolean): PedidoPanel => ({
    numero,
    creado: ahora - minutos * MIN,
    cliente,
    ciudad,
    pago: pago(pg),
    envio: envio(ev),
    lineas: ls,
    ...total(ls),
    estado,
    pagado,
  });
  return [
    armar(1041, 6, "Mauro G.", "Paysandú", 1, 0, [linea(0, 2), linea(3, 1)], "pendiente", false),
    armar(1040, 38, "Camila R.", "Montevideo", 2, 1, [linea(5, 1)], "pendiente", true),
    armar(1039, 190, "Joaquín P.", "Rivera", 0, 0, [linea(1, 3), linea(2, 3)], "confirmado", true),
    armar(1038, 1700, "Sofía L.", "Maldonado", 2, 0, [linea(6, 1), linea(7, 1)], "enviado", true),
    armar(1037, 3000, "Nicolás B.", "Colonia", 1, 0, [linea(8, 2)], "entregado", true),
    armar(1036, 4400, "Agustina F.", "Tacuarembó", 1, 0, [linea(9, 1)], "cancelado", false),
  ];
}
