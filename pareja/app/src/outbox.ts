// Bandeja de salida: los momentos y las fotos se guardan primero en el teléfono y se publican cuando hay internet.
// Cada momento y cada foto llevan su propio id: si se corta justo al terminar, reintentar no los duplica.
import { API, call, getToken } from "./api";

export type Pend = { id: string; who: string; at: number; title: string; note: string; taken_at: number; lat: number | null; lng: number | null; photos: { id: string; blob: Blob; sent?: boolean }[]; posted: boolean; err?: string;
  tried?: boolean; /* ya se intentó crear: el servidor puede tenerlo */ dirty?: boolean; /* editado después */ del?: boolean; /* eliminado: falta avisarle al servidor */ kill?: string[]; /* fotos borradas que quizá llegaron */ };
const DB = "near-outbox", ST = "pend";
let dbp: Promise<IDBDatabase> | null = null;
function db() { return (dbp ??= new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(ST, { keyPath: "id" }); r.onsuccess = () => ok(r.result); r.onerror = () => { dbp = null; no(r.error); }; })); }
async function tx<T>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> { const d = await db(); return new Promise<T>((ok, no) => { const t = d.transaction(ST, mode), r = f(t.objectStore(ST)); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error); }); }

export const newId = () => { const a = crypto.getRandomValues(new Uint8Array(12)); return btoa(String.fromCharCode(...a)).replace(/\+/g, "-").replace(/\//g, "_"); };
let list: Pend[] = []; let who = ""; let changed: () => void = () => { }; let published: () => Promise<void> = async () => { }; let busy = false; let again = false; let prog = ""; let ticked: () => void = () => { };
const gone = new Set<string>(); // eliminados: no vuelven a mostrarse aunque una lista vieja los traiga
const urls = new Map<string, string>(); // fotos que todavía están en el teléfono
export const pending = () => list.filter((p) => !p.del);
export const isGone = (id: string) => gone.has(id);
export const localPhoto = (id: string) => urls.get(id);
export const pendingOf = (id: string) => list.find((p) => p.id === id && !p.del);
export const progress = () => prog;
const remember = (p: Pend) => p.photos.forEach((x) => { if (!urls.has(x.id)) urls.set(x.id, URL.createObjectURL(x.blob)); });

export async function initOutbox(w: string, onChange: () => void, onPublished: () => Promise<void>, onTick: () => void) {
  who = w; changed = onChange; published = onPublished; ticked = onTick;
  try { list = (await tx("readonly", (s) => s.getAll() as IDBRequest<Pend[]>)).filter((p) => p.who === who).sort((a, b) => a.at - b.at); list.forEach((p) => { remember(p); if (p.del) gone.add(p.id); }); if (list.length) { changed(); void flush(); } } catch { list = []; }
}
const put = async (p: Pend) => { if (list.includes(p)) await tx("readwrite", (s) => s.put(p)); };
export async function add(p: Omit<Pend, "who" | "at">) {
  const old = pendingOf(p.id); if (old) { old.photos.push(...p.photos); old.err = undefined; remember(old); await put(old); changed(); void flush(); return; }
  const x: Pend = { ...p, who, at: Date.now() }; await tx("readwrite", (s) => s.put(x)); remember(x); list.push(x); changed(); void flush(); }
export async function edit(id: string, d: Partial<Pend>) {
  const p = pendingOf(id); if (!p) return;
  if (d.photos) { const keep = new Set(d.photos.map((x) => x.id)); const out = p.photos.filter((x) => x.sent && !keep.has(x.id)).map((x) => x.id); if (out.length) p.kill = [...(p.kill ?? []), ...out]; }
  Object.assign(p, d); if (p.tried && ("title" in d || "note" in d || "taken_at" in d || "lat" in d)) p.dirty = true; p.err = undefined; await put(p); changed(); void flush();
}
// Eliminar algo que está en la cola: si el servidor pudo haberlo recibido, la baja también queda en la cola.
export async function drop(id: string) {
  const p = pendingOf(id); if (!p) return; gone.add(id);
  if (p.tried || p.posted) { p.del = true; p.photos = []; p.kill = []; p.err = undefined; await put(p).catch(() => { }); } else { list = list.filter((x) => x !== p); await tx("readwrite", (s) => s.delete(id)).catch(() => { }); }
  changed(); void flush();
}
// La foto recién publicada se sigue viendo desde el teléfono un rato; después se libera la memoria.
const release = (id: string) => setTimeout(() => { const u = urls.get(id); if (u && !list.some((p) => p.photos.some((x) => x.id === id))) { urls.delete(id); URL.revokeObjectURL(u); } }, 60_000);
const T = 25_000;
class Later extends Error { } // sin red o el servidor no responde: se corta acá y se reintenta entero después
const net = (st: number) => { if (st === 0 || st >= 500 || st === 401) throw new Later(); return st; };

// "red" = sin internet: se reintenta. "no" = el servidor lo rechazó: se avisa y no se borra nada.
export async function flush() {
  if (busy) { again = true; return; } if (!list.length || !getToken()) return; busy = true; again = false; let any = false, ui = false, later = false; const w = who;
  const mine = <X>(x: X) => { if (w !== who) throw new Later(); return x; };
  const seen = new Set<Pend>(); let p: Pend | undefined;
  try {
    while ((p = list.find((x) => !seen.has(x)))) {
      seen.add(p); let bad = "";
      if (!p.del && !p.posted) {
        if (!p.tried) { p.tried = true; await put(p); }
        const r = mine(await call<any>("POST", "/api/outings", { id: p.id, title: p.title, note: p.note, taken_at: p.taken_at, lat: p.lat ?? undefined, lng: p.lng ?? undefined }, T));
        net(r.status); if (r.status !== 200) { if (!p.del) { p.err = r.data?.error ?? "No se pudo publicar"; ui = true; await put(p); continue; } }
        else { const rid = r.data.id as string; if (rid !== p.id) { await tx("readwrite", (s) => s.delete(p!.id)); if (p.del) gone.add(rid); p.id = rid; } p.posted = true; p.err = undefined; any = ui = true; await put(p); }
      }
      const failed = new Set<string>(); let n = 0;
      for (; ;) { // se vuelve a mirar después de cada paso: en el medio pudieron editarlo, borrarlo o sumarle fotos
        if (p.del) break;
        if (p.dirty) { p.dirty = false; const r = mine(await call<any>("PUT", "/api/outings/" + p.id, { title: p.title, note: p.note, taken_at: p.taken_at, lat: p.lat ?? undefined, lng: p.lng ?? undefined }, T).then((x) => { if (x.status !== 200) p!.dirty = true; return x; })); net(r.status); if (r.status !== 200) { p.dirty = false; bad = r.status === 404 ? "El momento ya no existe" : r.data?.error ?? "No se pudo editar"; } any = true; await put(p); continue; }
        const k = p.kill?.[0]; if (k) { const r = mine(await call<any>("DELETE", "/api/photos/" + k, undefined, T)); net(r.status); p.kill = p.kill!.filter((x) => x !== k); any = true; await put(p); continue; }
        const ph = p.photos.find((x) => !failed.has(x.id)); if (!ph) break;
        const total = n + p.photos.length - failed.size; n++; prog = total > 1 ? `Subiendo ${n} de ${total}` : "Subiendo"; ticked(); let st = 0;
        if (!ph.sent) { ph.sent = true; await put(p); }
        const c = new AbortController(), to = setTimeout(() => c.abort(), 90_000);
        try { st = (await fetch(`${API}/api/outings/${p.id}/photo?pid=${ph.id}`, { method: "POST", signal: c.signal, headers: { "Content-Type": "image/jpeg", authorization: `Bearer ${getToken()}` }, body: ph.blob })).status; } catch { st = 0; } clearTimeout(to);
        mine(0); net(st); if (st !== 200) { failed.add(ph.id); bad = st === 404 ? "El momento ya no existe" : "Una foto no se pudo publicar"; continue; }
        if (p.photos.includes(ph)) { p.photos = p.photos.filter((x) => x !== ph); release(ph.id); } any = true; await put(p);
      }
      if (p.del) { const r = mine(await call<any>("DELETE", "/api/outings/" + p.id, undefined, T)); net(r.status); if (r.status !== 200 && r.status !== 404) continue; any = true; }
      else if (bad) { p.err = bad; ui = true; await put(p); continue; }
      const id = p.id; list = list.filter((x) => x !== p); ui = true; await tx("readwrite", (s) => s.delete(id));
    }
  } catch (e) { later = true; if (!(e instanceof Later)) console.warn("cola", e); } finally {
    busy = false; prog = ""; if (any) await published().catch(() => { }); if (ui) changed(); ticked(); if (again && !later) void flush();
  }
}
window.addEventListener("online", () => void flush());
window.addEventListener("netchange", () => void flush());
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") void flush(); });
setInterval(() => { if (list.some((p) => !p.err)) void flush(); }, 30_000);
