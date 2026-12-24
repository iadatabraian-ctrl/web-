// Aspecto propio del mapa: colores según la luz del día, casitas con volumen y la línea que une a las dos mascotas.
export type Phase = "day" | "dusk" | "night";
type Pal = { land: string; town: string; green: string; wood: string; water: string; river: string; edge: string; road: string; mainEdge: string; main: string; path: string; text: string; halo: string; wtext: string; house: string; lit: string };
export const PAL: Record<Phase, Pal> = {
  day: { land: "#EEF0DA", town: "#F8F3E4", green: "#C3DFA2", wood: "#A8CF8B", water: "#8FCDEB", river: "#7FC3E6", edge: "#DDD3BD", road: "#FFFFFF", mainEdge: "#EBC487", main: "#FFE6AE", path: "#EADFC9", text: "#6B6250", halo: "#FFFDF6", wtext: "#3F86AD", house: "#F4E7D3", lit: "#EFCDB4" },
  dusk: { land: "#F3DFC8", town: "#FBEBD8", green: "#D3CB92", wood: "#BDBB82", water: "#A9B6DC", river: "#9DABD6", edge: "#E3C5A8", road: "#FFFAF1", mainEdge: "#E99A5C", main: "#FFC987", path: "#EFD6BA", text: "#74553F", halo: "#FFF3E4", wtext: "#5D6BA6", house: "#EDC8A5", lit: "#FFDC98" },
  night: { land: "#28305A", town: "#2E3765", green: "#2B4A5A", wood: "#274353", water: "#1A2350", river: "#33447F", edge: "#262D55", road: "#4C578C", mainEdge: "#4A3F6B", main: "#8A7299", path: "#3E487A", text: "#C8CEEE", halo: "#232A50", wtext: "#7F93D6", house: "#434E85", lit: "#F2CB7C" },
};
export function tuneMap(map: any, ph: Phase) {
  const c = PAL[ph], set = (id: string, k: string, v: any) => { try { map.setPaintProperty(id, k, v); } catch { } };
  for (const l of map.getStyle().layers as any[]) {
    const s = l["source-layer"] ?? "", id = l.id as string;
    if (l.type === "background") set(id, "background-color", c.land);
    else if (l.type === "raster") { try { map.setLayoutProperty(id, "visibility", "none"); } catch { } }
    else if (l.type === "fill") {
      if (s === "water") set(id, "fill-color", c.water);
      else if (/residential/.test(id)) { set(id, "fill-color", c.town); set(id, "fill-opacity", 1); }
      else if (/wood/.test(id)) set(id, "fill-color", c.wood);
      else if (s === "park" || /grass|pitch|track|cemetery/.test(id)) { set(id, "fill-color", c.green); set(id, "fill-outline-color", c.green); }
      else if (/school|hospital/.test(id)) set(id, "fill-color", c.town);
      else if (s === "building") set(id, "fill-opacity", 0);
    } else if (l.type === "fill-extrusion") { try { map.setLayoutProperty(id, "visibility", "none"); } catch { } }
    else if (l.type === "line") {
      if (s === "waterway") set(id, "line-color", c.river);
      else if (s === "park") set(id, "line-opacity", 0);
      else if (s === "transportation" && !/rail/.test(id)) {
        const big = /motorway|trunk|secondary|major|_link/.test(id);
        set(id, "line-color", /path|pier/.test(id) ? c.path : /casing/.test(id) ? (big ? c.mainEdge : c.edge) : big ? c.main : c.road);
      }
    }
    else if (id === "poi_transit") { try { map.setLayoutProperty(id, "visibility", "none"); } catch { } }
    else if (l.type === "symbol") { const w = s === "waterway" || s === "water_name"; set(id, "text-color", w ? c.wtext : c.text); set(id, "text-halo-color", c.halo); set(id, "text-halo-width", 1.6); }
  }
}
// Casitas con volumen. De noche, una de cada tres tiene la luz prendida.
export function houseLayer(ph: Phase): any {
  const c = PAL[ph], h = ["to-number", ["get", "height"], 0];
  return { id: "bld-3d", type: "fill-extrusion", source: "bld", "source-layer": "building", minzoom: 14.5, paint: {
    "fill-extrusion-color": ["case", ["==", ["%", ["to-number", ["coalesce", ["id"], ["length", ["to-string", ["get", "id"]]]], 1], ph === "day" ? 4 : 7], 0], c.lit, c.house],
    "fill-extrusion-height": ["interpolate", ["linear"], ["zoom"], 14.5, 0, 15.5, ["case", [">", h, 0], h, 5]], "fill-extrusion-opacity": ph === "night" ? .92 : .96, "fill-extrusion-vertical-gradient": true } };
}
type P = { lat: number; lng: number };
// Curva que cuelga entre los dos, como una guirnalda. t va de 0 (tú) a 1 (la otra persona).
export function hang(a: P, b: P): (t: number) => [number, number] {
  const k = Math.cos(a.lat * Math.PI / 180), dx = (b.lng - a.lng) * k, dy = b.lat - a.lat, s = dx > 0 ? 1 : -1, q = .52;
  const cx = (a.lng + b.lng) / 2 + s * dy * q / k, cy = (a.lat + b.lat) / 2 - s * dx * q;
  return (t) => { const u = 1 - t; return [u * u * a.lng + 2 * u * t * cx + t * t * b.lng, u * u * a.lat + 2 * u * t * cy + t * t * b.lat]; };
}
export const BULB = ["#FF5B4D", "#FFC93F", "#5BD06B", "#5AB6FF", "#FF8FC2"];
export function hangGeo(f: ((t: number) => [number, number]) | null, bulbs: number): any {
  const ft: any[] = []; if (f) {
    ft.push({ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: Array.from({ length: 41 }, (_, i) => f(i / 40)) } });
    for (let i = 0; i < bulbs; i++) ft.push({ type: "Feature", properties: { i, c: BULB[i % 5] }, geometry: { type: "Point", coordinates: f((i + 1) / (bulbs + 1)) } });
  }
  return { type: "FeatureCollection", features: ft };
}
