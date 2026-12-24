// Línea que une a las dos mascotas en el mapa: cuelga como una guirnalda.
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
