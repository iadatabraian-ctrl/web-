/* Promociones de ejemplo: algunos productos de cada demo se muestran con descuento. No se guardan: se calculan al mostrar la tienda y su panel.
   El precio tachado es siempre el que ya tenía el producto, y el porcentaje que se ve sale de los dos precios. */
const REBAJAS = [20, 15, 25];
export const conPromos = (d) => {
  let n = 0;
  return { ...d, productos: d.productos.map((p, i) => {
    if (i % 3 !== 1 || n >= 4) return p;
    const precio = Math.round((p.precio * (100 - REBAJAS[n % REBAJAS.length])) / 1000) * 10;
    if (precio < 50 || precio >= p.precio) return p;
    n++; return { ...p, precio, antes: p.precio };
  }) };
};
