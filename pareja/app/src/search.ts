import { PMTiles } from "pmtiles";
import { VectorTile } from "@mapbox/vector-tile";
import { PbfReader } from "pbf";

// Búsqueda local con datos de Overture Maps (direcciones con número y comercios) — cubre lo que OpenStreetMap no tiene en Uruguay.
const BASE = "https://overturemaps-extras-us-west-2.s3.amazonaws.com/tiles/2026-12-16.0/";
const Z = 14;
export type Hit = { label: string; sub?: string; lat: number; lng: number; kind: "place" | "addr" | "approx" | "poi" | "geo" };

const src: Record<string, PMTiles> = {};
const cache = new Map<string, Promise<any[]>>();
function tileXY(lat: number, lng: number) {
  const n = 2 ** Z, r = (lat * Math.PI) / 180;
  return [Math.floor(((lng + 180) / 360) * n), Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * n)];
}
function tileFeatures(kind: "addresses" | "places", x: number, y: number): Promise<any[]> {
  const key = `${kind}/${x}/${y}`;
  let p = cache.get(key);
  if (!p) {
    p = (async () => {
      try {
        const pm = (src[kind] ??= new PMTiles(`${BASE}${kind}.pmtiles`));
        const r = await pm.getZxy(Z, x, y); if (!r) return [];
        const vt = new VectorTile(new PbfReader(new Uint8Array(r.data)));
        const L = vt.layers[kind === "addresses" ? "address" : "place"]; if (!L) return [];
        const out: any[] = [];
        for (let i = 0; i < L.length; i++) { const f = L.feature(i); const g: any = f.toGeoJSON(x, y, Z).geometry; if (g?.type !== "Point") continue; out.push({ p: f.properties, lng: g.coordinates[0], lat: g.coordinates[1] }); }
        return out;
      } catch { cache.delete(key); return []; }
    })();
    cache.set(key, p);
  }
  return p;
}
const STOP = new Set(["calle", "av", "avda", "avenida", "dr", "doctor", "dra", "gral", "general", "ing", "ingeniero", "don", "cnel", "coronel", "de", "del", "la", "el", "los", "las", "y"]);
const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
const toks = (s: string) => norm(s).split(" ").filter((t) => t && !STOP.has(t));
const title = (s: string) => s.toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase());
const dist = (a: number, b: number, c: number, d: number) => { const R = 6371000, r = Math.PI / 180, dl = (c - a) * r, dn = (d - b) * r; const x = Math.sin(dl / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin(dn / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };

async function around(kind: "addresses" | "places", lat: number, lng: number, ring: number) {
  const [cx, cy] = tileXY(lat, lng); const jobs: Promise<any[]>[] = [];
  for (let dx = -ring; dx <= ring; dx++) for (let dy = -ring; dy <= ring; dy++) jobs.push(tileFeatures(kind, cx + dx, cy + dy));
  return (await Promise.all(jobs)).flat();
}

/** "Elías Pascal 952" → punto exacto (o el número más cercano de esa calle, marcado como aproximado). */
export async function searchAddress(q: string, lat: number, lng: number): Promise<Hit[]> {
  const m = q.match(/^(.+?)[\s,]+(\d{1,5})\b/); if (!m) return [];
  const qt = toks(m[1]); const num = parseInt(m[2], 10); if (!qt.length) return [];
  const loc = (f: any) => { try { const l = JSON.parse(f.p.address_levels ?? "[]"); return String(l[l.length - 1]?.value ?? ""); } catch { return ""; } };
  let same: any[] = [];
  // Se amplía el área (1 → 3 tiles de radio, ~7 km) hasta encontrar el número exacto.
  for (const ring of [1, 2, 3]) {
    const feats = await around("addresses", lat, lng, ring);
    same = feats.filter((f) => { const st = toks(String(f.p.street ?? "")); return st.length && qt.every((t) => st.some((s) => s.startsWith(t) || t.startsWith(s))); });
    if (same.some((f) => parseInt(f.p.number, 10) === num)) break;
  }
  const exact = same.filter((f) => parseInt(f.p.number, 10) === num).slice(0, 3).map((f): Hit => ({ label: `${title(f.p.street)} ${f.p.number}`, sub: title(loc(f)), lat: f.lat, lng: f.lng, kind: "addr" }));
  if (exact.length) return exact;
  const withN = same.map((f) => ({ f, n: parseInt(f.p.number, 10) })).filter((x) => isFinite(x.n)).sort((a, b) => Math.abs(a.n - num) - Math.abs(b.n - num));
  return withN.slice(0, 2).map(({ f }): Hit => ({ label: `${title(f.p.street)} ${f.p.number}`, sub: `${title(loc(f))} · número aproximado (pediste ${num})`, lat: f.lat, lng: f.lng, kind: "approx" }));
}

/** Comercios y sitios por nombre ("iglesia", "Fernando Olivera"). */
export async function searchPoi(q: string, lat: number, lng: number): Promise<Hit[]> {
  const qt = toks(q); if (!qt.length) return [];
  const feats = await around("places", lat, lng, 1);
  const hits = feats.map((f) => {
    const name = String(f.p["@name"] ?? ""); const nt = norm(name);
    let cat = ""; try { cat = String(JSON.parse(f.p.categories ?? "{}").primary ?? ""); } catch { }
    const hay = `${nt} ${norm(cat)}`;
    return { f, name, cat, ok: qt.every((t) => hay.includes(t)) };
  }).filter((x) => x.ok && x.name);
  hits.sort((a, b) => dist(lat, lng, a.f.lat, a.f.lng) - dist(lat, lng, b.f.lat, b.f.lng));
  return hits.slice(0, 6).map(({ f, name }): Hit => { let fr = ""; try { fr = JSON.parse(f.p.addresses ?? "[]")[0]?.freeform ?? ""; } catch { } return { label: name, sub: fr || undefined, lat: f.lat, lng: f.lng, kind: "poi" }; });
}
