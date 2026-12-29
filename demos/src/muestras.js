/* Tiendas de muestra por rubro: las ve cualquier prospecto. Viven en el código, así no vencen ni se borran desde el panel.
   Fotos de Pexels sin marcas a la vista (public/demo-app/portadas/LEEME.md). Casa Lima es aparte. */
import { limpiar } from "./datos.js";

const TIENDAS = {
  "casa-nacar": { id: "ca5a00000000aca0", nombre: "Casa Nácar", titulo: "Brillo para todos los días", frase: "Collares, aros y relojes para usar y regalar.", rubro: "joyas", paleta: "noche", portada: "joyas-1", foco: [45, 35], datos: ["Aros", "Collares", "Relojes", "Para regalar"],
    p: [["joyas-5", "Collar de eslabones y perlas", 1690], ["joyas-2", "Collar de cadena doble", 1490], ["relojes-2", "Reloj de malla dorada", 2890], ["joyas-4", "Gargantilla con piedra verde", 2190], ["joyas-3", "Aros de cadena", 890], ["relojes-4", "Reloj de malla plateada", 2690], ["relojes-1", "Reloj negro", 3190], ["joyas-1", "Collar de eslabones gruesos", 1590]] },
  "casa-anden": { id: "ca5a0000000a0de0", nombre: "Casa Andén", titulo: "Cuero para todo el año", frase: "Botas y carteras que combinan entre sí.", rubro: "calzado", paleta: "chocolate", portada: "botas-3", foco: [55, 60], datos: ["Botas", "Carteras", "Del 35 al 40", "Comprá online"],
    p: [["calzado-4", "Bota caña media", 4290, 1], ["carteras-1", "Cartera con dos bolsillos", 3290], ["calzado-5", "Bota texana marrón", 3990, 1], ["carteras-2", "Cartera de hombro", 2890], ["botas-3", "Botineta bordó", 3790, 1], ["botas-5", "Botineta con gamuza", 3590, 1], ["carteras-5", "Bolso grande marrón", 3490], ["carteras-3", "Bolso redondo", 3190]] },
};
const archivos = {};
export const MUESTRAS = Object.fromEntries(Object.entries(TIENDAS).map(([slug, t]) => {
  // Cada foto recibe un nombre con el mismo formato que las subidas; /f/ la busca en las portadas publicadas.
  const foto = (n) => { const i = t.p.findIndex((x) => x[0] === n), k = `${t.id}/${String(i + 1).padStart(12, "0")}.webp`; archivos[k] = n; return k; };
  const r = limpiar({ ...t, portada: foto(t.portada), productos: t.p.map(([n, nombre, precio, bota], i) => ({ foto: foto(n), nombre, precio, ejemplo: true, talles: bota ? ["35", "36", "37", "38", "39", "40"] : [], zona: bota ? "calzado" : "extra", rota: i < 4 })) });
  return [slug, { ...r.demo, slug, creada: 0, vence: Infinity }];
}));
export const fotoDeMuestra = (k) => (Object.hasOwn(archivos, k) ? `portadas/${archivos[k]}.webp` : "");
export const muestra = (slug) => (Object.hasOwn(MUESTRAS, slug) ? MUESTRAS[slug] : null);
/** Para la lista del panel: se ven y se comparten, no se editan ni vencen. */
export const paraElListado = () => Object.values(MUESTRAS).map(({ slug, nombre, paleta, portada, foco }) => ({ slug, nombre, paleta, portada, foco, fija: true, panel: true, creada: 0, vence: 0 }));
