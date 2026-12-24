// Bandeja de salida: los momentos y las fotos se guardan primero en el teléfono y se publican cuando hay internet.
// Cada momento y cada foto llevan su propio id: si se corta justo al terminar, reintentar no los duplica.
import { API, call, getToken } from "./api";

export type Pend = { id: string; who: string; at: number; title: string; note: string; taken_at: number; lat: number | null; lng: number | null; photos: { id: string; blob: Blob }[]; posted: boolean; err?: string };
const DB = "near-outbox", ST = "pend";
let dbp: Promise<IDBDatabase> | null = null;
function db() { return (dbp ??= new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(ST, { keyPath: "id" }); r.onsuccess = () => ok(r.result); r.onerror = () => { dbp = null; no(r.error); }; })); }
async function tx<T>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> { const d = await db(); return new Promise<T>((ok, no) => { const t = d.transaction(ST, mode), r = f(t.objectStore(ST)); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error); }); }

export const newId = () => { const a = crypto.getRandomValues(new Uint8Array(12)); return btoa(String.fromCharCode(...a)).replace(/\+/g, "-").replace(/\//g, "_"); };
let list: Pend[] = []; let who = ""; let changed: () => void = () => { }; let published: () => Promise<void> = async () => { }; let busy = false; let prog = "";
const urls = new Map<string, string>(); // fotos que todavía están en el teléfono
export const pending = () => list;
export const localPhoto = (id: string) => urls.get(id);
export const pendingOf = (id: string) => list.find((p) => p.id === id);
export const progress = () => prog;
const remember = (p: Pend) => p.photos.forEach((x) => { if (!urls.has(x.id)) urls.set(x.id, URL.createObjectURL(x.blob)); });

export async function initOutbox(w: string, onChange: () => void, onPublished: () => Promise<void>) {
  who = w; changed = onChange; published = onPublished;
  try { list = (await tx("readonly", (s) => s.getAll() as IDBRequest<Pend[]>)).filter((p) => p.who === who).sort((a, b) => a.at - b.at); list.forEach(remember); if (list.length) { changed(); void flush(); } } catch { list = []; }
}
const put = async (p: Pend) => { if (list.includes(p)) await tx("readwrite", (s) => s.put(p)); };
export async function add(p: Omit<Pend, "who" | "at">) {
  const old = pendingOf(p.id); if (old) { old.photos.push(...p.photos); old.err = undefined; remember(old); await put(old); changed(); void flush(); return; }
  const x: Pend = { ...p, who, at: Date.now() }; await tx("readwrite", (s) => s.put(x)); remember(x); list.push(x); changed(); void flush(); }
export async function edit(id: string, d: Partial<Pend>) { const p = pendingOf(id); if (!p) return; Object.assign(p, d); await put(p); changed(); }
export async function drop(id: string) { list = list.filter((p) => p.id !== id); await tx("readwrite", (s) => s.delete(id)).catch(() => { }); changed(); }

// "red" = sin internet: se reintenta. "no" = el servidor lo rechazó: se avisa y no se borra nada.
export async function flush() {
  if (busy || !list.length || !getToken()) return; busy = true; let any = false;
  try {
    for (const p of [...list]) {
      const w = who;
      if (!p.posted) {
        const r = await call<any>("POST", "/api/outings", { id: p.id, title: p.title, note: p.note, taken_at: p.taken_at, lat: p.lat ?? undefined, lng: p.lng ?? undefined });
        if (w !== who) return; if (r.status === 0 || r.status >= 500 || r.status === 401) return; if (r.status !== 200) { p.err = r.data?.error ?? "No se pudo publicar"; continue; }
        const rid = r.data.id as string; if (rid !== p.id) { await tx("readwrite", (s) => s.delete(p.id)); p.id = rid; } p.posted = true; p.err = undefined; any = true; await put(p);
      }
      const total = p.photos.length; let n = 0, bad = false;
      for (const ph of [...p.photos]) {
        prog = total > 1 ? `Subiendo ${++n} de ${total}` : "Subiendo"; changed(); let st = 0;
        try { const c = new AbortController(), to = setTimeout(() => c.abort(), 90_000); const x = await fetch(`${API}/api/outings/${p.id}/photo?pid=${ph.id}`, { method: "POST", signal: c.signal, headers: { "Content-Type": "image/jpeg", authorization: `Bearer ${getToken()}` }, body: ph.blob }); clearTimeout(to); st = x.status; } catch { st = 0; }
        if (w !== who) return; if (st === 0 || st >= 500 || st === 401) return; if (st !== 200) { bad = true; p.err = st === 404 ? "El momento ya no existe" : "Una foto no se pudo publicar"; continue; }
        p.photos = p.photos.filter((x) => x.id !== ph.id); await put(p); any = true;
      }
      if (!bad && !p.photos.length) { list = list.filter((x) => x !== p); await tx("readwrite", (s) => s.delete(p.id)); }
    }
  } catch { /* se reintenta después */ } finally { busy = false; prog = ""; if (any) await published().catch(() => { }); changed(); }
}
window.addEventListener("online", () => void flush());
window.addEventListener("netchange", () => void flush());
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") void flush(); });
setInterval(() => { if (list.some((p) => !p.err)) void flush(); }, 30_000);
