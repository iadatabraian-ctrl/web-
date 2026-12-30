/* Tiendas de muestra por rubro: las ve cualquier prospecto. La versión original vive en el código, así no vencen ni se borran.
   Al editarlas desde el panel se guarda una copia en R2 (d/<slug>.json), que tiene prioridad; «Volver a la original» borra esa copia.
   Productos recortados de fotos de Pexels, sin marcas a la vista (public/demo-app/portadas/LEEME.md). Casa Lima es aparte. */
import { limpiar, SIEMPRE } from "./datos.js";

// Si cambian las fotos, cambia también el id: el navegador guarda para siempre a qué foto lleva cada dirección.
const TIENDAS = {
  "casa-nacar": { id: "ca5a00000003aca0", nombre: "Casa Nácar", titulo: "Brillo para todos los días", frase: "Anillos, aros y relojes para usar y regalar.", rubro: "joyas", paleta: "noche", portada: "joyas-1", foco: [45, 35], datos: ["Aros", "Anillos", "Relojes", "Para regalar"],
    p: [["corte-anillo-serpiente", "Anillo serpiente", 1190], ["corte-argolla", "Argolla dorada", 890], ["corte-reloj-malla", "Reloj de malla plateada", 2690], ["corte-pulsera-cruzada", "Pulsera cruzada", 1390], ["corte-argolla-plata", "Argolla ancha", 990], ["corte-argolla-trenza", "Argolla trenzada", 890], ["corte-aro-calado", "Aro calado", 1090], ["corte-argolla-acero", "Argolla de acero", 790], ["corte-aros-hoja", "Aros hoja dorados", 990], ["corte-aros-conc", "Aros concha", 890], ["corte-aros-azules", "Aros con piedra azul", 1090], ["corte-reloj-metal", "Reloj de acero negro", 3190], ["corte-pulsera-rombos", "Pulsera de rombos", 1790], ["corte-dije-brillante", "Dije brillante", 1190], ["corte-dije-sol", "Dije sol", 1290]] },
  "casa-anden": { id: "ca5a000000010de0", nombre: "Casa Andén", titulo: "Cuero para todo el año", frase: "Botas y carteras que combinan entre sí.", rubro: "calzado", paleta: "chocolate", portada: "botas-3", video: "borcegos", foco: [55, 60], datos: ["Botas", "Carteras", "Del 35 al 40", "Comprá online"],
    p: [["corte-cartera-mano", "Cartera de mano", 3490], ["corte-bota-taco", "Bota de taco fino", 4290, 1], ["corte-cartera-hebilla", "Cartera con hebilla", 2990], ["corte-bota-otono", "Bota con apliques", 4990, 1], ["corte-cartera-negra", "Bandolera negra", 2690], ["corte-bota-marfil", "Botineta marfil", 3990, 1], ["corte-monedero", "Monedero de cuero", 1190], ["corte-bota-hebilla", "Botineta con hebilla", 4190, 1], ["corte-bolso-viaje", "Bolso de fin de semana", 3790], ["corte-botineta", "Botineta con gamuza", 3590, 1], ["corte-mochila-tejida", "Mochila tejida", 2890], ["corte-zueco", "Zueco con tachas", 3290, 1], ["corte-sandalia-plata", "Sandalia plateada", 2990, 1], ["corte-bota-motera", "Bota de caña corta", 4590, 1], ["corte-zapato", "Zapato acordonado", 3690, 1], ["corte-mula-roja", "Mule roja", 2790, 1]] },
};
// Zapatillas agregadas a la demo de Nike: el resto de esa tienda se armó desde el panel y vive en R2.
const archivos = Object.fromEntries(["n-fuerza", "n-pino", "n-vapor", "n-polen", "n-morada"].map((n, i) => [`688d85a3531160d7/${String(i + 1).padStart(12, "0")}.webp`, `corte-${n}`]));
// Los logos de las tiendas de ejemplo también viven en las portadas publicadas.
const logo = (id, n) => { const k = `${id}/0000000000ff.webp`; archivos[k] = n; return k; };
logo("688d85a3531160d7", "logo-ruta");
export const MUESTRAS = Object.fromEntries(Object.entries(TIENDAS).map(([slug, t]) => {
  // Cada foto recibe un nombre con el mismo formato que las subidas; /f/ la busca en las portadas publicadas.
  const foto = (n) => { const i = t.p.findIndex((x) => x[0] === n), k = `${t.id}/${String(i + 1).padStart(12, "0")}.webp`; archivos[k] = n; return k; };
  const r = limpiar({ ...t, logo: logo(t.id, `logo-${slug.replace("casa-", "")}`), portada: foto(t.portada), productos: t.p.map(([n, nombre, precio, bota], i) => ({ foto: foto(n), nombre, precio, ejemplo: true, sinFondo: true, talles: bota ? ["35", "36", "37", "38", "39", "40"] : [], zona: bota ? "calzado" : "extra", rota: i < 4 })) });
  return [slug, { ...r.demo, slug, creada: 0, vence: SIEMPRE }];
}));
export const fotoDeMuestra = (k) => (Object.hasOwn(archivos, k) ? `portadas/${archivos[k]}.webp` : "");
export const muestra = (slug) => (Object.hasOwn(MUESTRAS, slug) ? MUESTRAS[slug] : null);
/** Para la lista del panel: las guardadas y, de las que nadie editó, la original. */
export const conMuestras = (guardadas) => [...guardadas.map((d) => (muestra(d.slug) ? { ...d, muestra: true, editada: true, panel: true } : d)), ...Object.values(MUESTRAS).filter((m) => !guardadas.some((d) => d.slug === m.slug)).map((m) => ({ ...m, muestra: true, panel: true }))];
