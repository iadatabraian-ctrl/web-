// Cápsulas: mensajes escondidos en un lugar (o para una fecha) que la otra persona descubre al llegar.
import "./capsule.css";
import { API, call, getToken } from "./api";
import { CapScene } from "./scene";
import { muted, music, setMuted, sfx, stopAll, unlock } from "./sound";

type Cap = { id: string; mine: boolean; kind: "place" | "date"; place_name: string; icon: string; lat: number | null; lng: number | null; open_at: number | null; created_at: number; unlocked_at: number | null; opened_at: number | null; text?: string; photo?: string | null; audio?: string | null; postcard?: string | null };
type Media = { id: string; url: string };
type Draft = { kind: "place" | "date"; place: string; name: string; icon: string; lat: number | null; lng: number | null; date: string; time: string; text: string; photo: Media | null; audio: Media | null; postcard: Media | null };
type Ctx = {
  root: HTMLElement; who: () => string; places: () => { id: string; name: string; icon: string; lat: number; lng: number }[]; myPos: () => { lat: number; lng: number } | null;
  weather: () => any; toast: (m: string, img?: string) => void; celebrate: (m: string) => void; mapLib: any; changed: () => void; shrink: (f: File) => Promise<Blob>; address: (lat: number, lng: number) => Promise<string>;
};
let X: Ctx; let caps: Cap[] | null = null; let mks: any[] = []; let layer: HTMLElement | null = null; let D: Draft | null = null; let pickMap: any = null; let scene: { close: () => void } | null = null; let rec: { mr: MediaRecorder; t0: number; iv: number } | null = null; let busy = false, posting = false, confirmDel = "";
export function initCapsules(c: Ctx) { X = c; }

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
const meA = () => (X.who() === "mari" ? "terrier" : "leon") as "leon" | "terrier", ptA = () => (X.who() === "mari" ? "leon" : "terrier") as "leon" | "terrier";
const meN = () => (X.who() === "mari" ? "Mari" : "Bray"), ptN = () => (X.who() === "mari" ? "Bray" : "Mari");
const url = (m: string) => `${API}/capmedia/${m}?t=${getToken()}`;
const ENV = `<svg viewBox="0 0 60 42" aria-hidden="true"><rect x="1" y="1" width="58" height="40" rx="5" fill="#F5E3C2"/><path d="M1 38 26 20h8l25 18q-1 3-5 3H6q-4 0-5-3" fill="#EBD2A6"/><path d="M3 2h54q2 1 1 3L33 25q-3 2-6 0L2 5Q1 3 3 2" fill="#FFF5E2"/><circle cx="30" cy="23" r="7.5" fill="#D2432F"/><path d="M30 27.5c-6-4-4-8 0-5.200c4-2.8 6 1.2 0 5.2" fill="#8F2314"/></svg>`;
const I = {
  photo: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4.5" width="18" height="15" rx="3"/><circle cx="8.7" cy="10" r="1.7"/><path d="m4 17 5-4.5 3.5 3 3.5-4 5 5"/></svg>`,
  mic: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><rect x="9" y="3" width="6" height="11.5" rx="3"/><path d="M5.5 11.500a6.5 6.5 0 0 0 13 0M12 18v3"/></svg>`,
  stop: `<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="2.5"/></svg>`,
  play: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.200v13.600a1 1 0 0 0 1.5.85l11-6.800a1 1 0 0 0 0-1.700l-11-6.800A1 1 0 0 0 8 5.2"/></svg>`,
  pause: `<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6.5" y="5" width="4" height="14" rx="1.3"/><rect x="13.5" y="5" width="4" height="14" rx="1.3"/></svg>`,
  brush: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M14 5v14M17 9h1.500M17 12h1.500M6 16l2.5-3 2.5 3M8 9.500h.01"/></svg>`,
  x: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>`,
  son: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.500v5h3.500L12 18.500v-13L7.5 9.500zM15.5 9a4.2 4.2 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/></svg>`,
  soff: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.500v5h3.500L12 18.500v-13L7.5 9.500zM16 9.500l5 5M21 9.500l-5 5"/></svg>`,
  del: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 7h15M9.5 7V4.500h5V7M6.5 7l1 12.500h9l1-12.500M10 11v5M14 11v5"/></svg>`,
};
const dTx = (ts: number) => new Date(ts).toLocaleDateString("es", { day: "numeric", month: "long" });
const dtTx = (ts: number) => `${dTx(ts)}, ${new Date(ts).toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit", hour12: false })}`;
const waiting = () => (caps ?? []).filter((c) => !c.mine && !c.opened_at);

// ---------- datos ----------
export async function loadCapsules() {
  if (!X) return; const r = await call<any>("GET", "/api/capsules"); if (r.status !== 200) return;
  const nv = r.data.capsules ?? []; const same = JSON.stringify(nv) === JSON.stringify(caps); caps = nv; if (same) return;
  X.changed(); banner(); if (layer?.dataset.v === "list") listView(false);
}
export function capsulesReset() { caps = null; closeLayer(); scene?.close(); document.getElementById("capban")?.remove(); }

// ---------- entradas: tarjeta, aviso y mapa ----------
export function capsuleCard() {
  const w = waiting(), hid = (caps ?? []).filter((c) => c.mine && !c.unlocked_at).length;
  const t = w.length ? [`${ptN()} te dejó una cápsula`, w[0].kind === "place" ? `La encontraste en ${w[0].place_name}.` : "Hoy es el día de abrirla.", "Abrir"] : ["Esconde un mensaje", hid ? `Tienes ${hid} ${hid === 1 ? "escondida" : "escondidas"} para ${ptN()}.` : `${ptN()} lo descubre al llegar a un lugar.`, "Crear cápsula"];
  return `<div class="nsec"><div class="nttl">Cápsulas</div><div class="capc${w.length ? " new" : ""}" data-cap="${w.length ? "play:" + w[0].id : "list"}"><div><b>${esc(t[0])}</b><em>${esc(t[1])}</em></div><button class="go" data-cap="${w.length ? "play:" + w[0].id : "new"}">${t[2]}</button><img class="pet" src="cap/${w.length ? ptA() : meA()}.png" alt=""><div class="mini-e">${ENV}</div></div></div>`;
}
function banner() {
  document.getElementById("capban")?.remove(); const w = waiting(); if (!w.length || scene) return;
  const b = document.createElement("button"); b.id = "capban"; b.className = "capban"; b.dataset.cap = "play:" + w[0].id;
  b.innerHTML = `<img src="icons/${ptA()}_peek.png" alt=""><div><b>${ptN()} te dejó algo</b><span>${esc(w[0].kind === "place" ? w[0].place_name : "Una cápsula para hoy")}</span></div><i>Abrir</i>`;
  document.getElementById("stage")?.parentElement?.appendChild(b);
}
export function capsuleBannerFor(tab: string, covered: boolean) { const b = document.getElementById("capban"); if (b) b.style.display = tab === "mapa" && !covered ? "" : "none"; }
export function drawCapsuleMarkers(map: any) {
  mks.forEach((m) => { try { m.remove(); } catch { } }); mks = []; if (!map) return;
  for (const c of caps ?? []) if (c.mine && !c.unlocked_at && c.kind === "place" && c.lat != null) {
    const e = document.createElement("div"); e.className = "capmk"; e.setAttribute("role", "button"); e.setAttribute("aria-label", `Cápsula en ${c.place_name}`); e.innerHTML = ENV; e.addEventListener("click", (ev) => { ev.stopPropagation(); listView(); });
    mks.push(new X.mapLib.Marker({ element: e, anchor: "bottom-left", offset: [10, -34] }).setLngLat([c.lng, c.lat]).addTo(map));
  }
}
export function capsuleArrived() { navigator.vibrate?.([30, 60, 30]); void loadCapsules().then(banner); }

// ---------- capa propia (no depende del redibujado del resto de la app) ----------
function mount(v: string, html: string, anim = true) {
  const old = layer; const el = document.createElement("section"); el.className = "cl"; el.dataset.v = v; el.innerHTML = html; if (!anim) el.style.animation = "none";
  X.root.appendChild(el); layer = el; old?.remove(); void hydrateVoice(el.querySelector(".vo")); return el;
}
function closeLayer() { killPick(); stopRec(false); layer?.remove(); layer = null; }
function killPick() { if (pickMap) { try { pickMap.remove(); } catch { } pickMap = null; } }
export function capsuleBack(): boolean {
  if (scene) { scene.close(); return true; }
  if (layer?.dataset.v === "form") { saveDraft(); listView(); return true; }
  if (layer) { closeLayer(); return true; } return false;
}
export const capsuleOpen = () => !!(scene || layer);

function listView(anim = true) {
  killPick(); const c = caps ?? [], rx = c.filter((x) => !x.mine), tx = c.filter((x) => x.mine);
  const ic = (x: Cap) => `<span class="ri"><img src="icons/${esc(x.icon)}.png" alt=""></span>`;
  const ttl = (x: Cap) => esc(x.kind === "place" ? x.place_name : `Para el ${dTx(x.open_at!)}`);
  const st = (x: Cap) => x.opened_at ? `La abrió el ${dtTx(x.opened_at)}` : x.unlocked_at ? "La encontró, todavía sin abrir" : x.kind === "place" ? `Escondida desde el ${dTx(x.created_at)}` : `Se abre el ${dtTx(x.open_at!)}`;
  const body = !c.length ? `<div class="emp"><img src="cap/${meA()}_cel.png" alt=""><b>Deja un mensaje donde ${ptN()} no lo espera</b><p>Elige un lugar y escribe. Cuando ${ptN()} llegue, ${meA() === "leon" ? "la foca" : "la perrita"} aparece y le entrega tu carta.</p></div>`
    : (rx.length ? `<h3>Para ti</h3>` + rx.map((x) => `<button class="rw${x.opened_at ? "" : " nw"}" data-cap="play:${x.id}">${x.opened_at ? ic(x) : `<span class="ri">${ENV}</span>`}<span class="rt"><b>${ttl(x)}</b><small>${x.opened_at ? `La abriste el ${dTx(x.opened_at)}` : "Sin abrir"}</small></span></button>`).join("") : "")
    + (tx.length ? `<h3>De ti para ${ptN()}</h3>` + tx.map((x) => `<div class="rwx"><button class="rw" data-cap="play:${x.id}">${ic(x)}<span class="rt"><b>${ttl(x)}</b><small>${st(x)}</small></span></button>${x.unlocked_at ? "" : confirmDel === x.id ? `<button class="b2" style="flex:none;min-height:44px;color:#B12E1C;font-size:14px" data-cap="delok:${x.id}">Borrar</button>` : `<button class="del" aria-label="Borrar esta cápsula" data-cap="del:${x.id}">${I.del}</button>`}</div>`).join("") : "");
  mount("list", `<header><button class="bk" data-cap="close" aria-label="Volver">‹</button><h2>Cápsulas</h2></header><div class="bd">${body}</div><footer><button class="b1" data-cap="new">Crear cápsula</button></footer>`, anim);
}

// ---------- crear ----------
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const fresh = (): Draft => ({ kind: "place", place: "", name: "", icon: "corazon", lat: null, lng: null, date: iso(new Date(Date.now() + 86400_000)), time: "09:00", text: "", photo: null, audio: null, postcard: null });
const DK = "near_cap_draft";
function saveDraft() { readForm(); try { D && D.text.trim() ? localStorage.setItem(DK, JSON.stringify({ ...D, photo: null, audio: null, postcard: null })) : localStorage.removeItem(DK); } catch { } }
export function newCapsule(placeId?: string) {
  let d0 = D ?? fresh(); if (!D) { try { const s = localStorage.getItem(DK); if (s) d0 = { ...d0, ...JSON.parse(s) }; } catch { } D = d0; }
  if (placeId) { d0.kind = "place"; choose(placeId); } formView();
}
function choose(id: string) { const p = X.places().find((x) => x.id === id); if (!D) return; if (p) Object.assign(D, { place: p.id, name: p.name, icon: p.icon, lat: p.lat, lng: p.lng }); else { const o = X.myPos() ?? X.places()[0] ?? { lat: -31.3833, lng: -57.9667 }; Object.assign(D, { place: "otro", name: "", icon: "corazon", lat: o.lat, lng: o.lng }); } }
function readForm() { if (!D || layer?.dataset.v !== "form") return; const v = (k: string) => layer!.querySelector<HTMLInputElement>("#" + k)?.value; D.text = v("cpT") ?? D.text; D.name = v("cpN") ?? D.name; D.date = v("cpD") ?? D.date; D.time = v("cpH") ?? D.time; }
function formView(anim = true) {
  const d = D!; const top = layer?.dataset.v === "form" ? layer.querySelector(".bd")!.scrollTop : 0; killPick();
  const where = d.kind === "place" ? `<div class="pls">${X.places().map((p) => `<button class="plc${d.place === p.id ? " on" : ""}" aria-pressed="${d.place === p.id}" data-cap="pl:${p.id}"><img src="icons/${p.icon}.png" alt=""><span>${esc(p.name)}</span></button>`).join("")}<button class="plc${d.place === "otro" ? " on" : ""}" aria-pressed="${d.place === "otro"}" data-cap="pl:otro"><img src="icons/pin.png" alt=""><span>Otro punto</span></button></div>${d.place === "otro" ? `<div class="cmap" id="cpM"></div><input class="fi" id="cpN" maxlength="40" placeholder="¿Cómo se llama este lugar?" value="${esc(d.name)}">` : ""}<p class="hlp">${ptN()} no ve nada hasta llegar. Se abre a menos de 100 m del punto, si comparte su ubicación.</p>`
    : `<div class="two"><input class="fi" type="date" id="cpD" aria-label="Fecha" min="${iso(new Date())}" value="${d.date}"><input class="fi" type="time" id="cpH" aria-label="Hora" value="${d.time}"></div><p class="hlp">${ptN()} no ve nada hasta ese momento.</p>`;
  const th = (m: Media | null, k: string) => m ? `<div class="th"><img src="${m.url}" alt=""><button class="rm" data-cap="rm:${k}" aria-label="Quitar">✕</button></div>` : "";
  mount("form", `<header><button class="bk" data-cap="form-back" aria-label="Volver">‹</button><h2>Nueva cápsula para ${ptN()}</h2></header><div class="bd"><h3>¿Cuándo se abre?</h3><div class="sg2"><button class="${d.kind === "place" ? "on" : ""}" aria-pressed="${d.kind === "place"}" data-cap="kind:place">Al llegar a un lugar</button><button class="${d.kind === "date" ? "on" : ""}" aria-pressed="${d.kind === "date"}" data-cap="kind:date">En una fecha</button></div>${where}
  <h3>Tu carta</h3><textarea id="cpT" maxlength="600" aria-label="Tu carta" placeholder="Escribe lo que quieres que lea…">${esc(d.text)}</textarea><div class="cnt" id="cpC">${d.text.length} de 600</div>
  <h3>Agrega algo más</h3><div class="ats"><button class="at${d.photo ? " has" : ""}" data-cap="photo">${I.photo}Foto</button><button class="at${rec ? " rec" : d.audio ? " has" : ""}" data-cap="mic">${rec ? I.stop : I.mic}<span id="cpR">${rec ? "0:00" : "Tu voz"}</span></button><button class="at${d.postcard ? " has" : ""}" data-cap="postal" ${posting ? "disabled" : ""}>${I.brush}Postal con IA</button></div>
  <div class="thumbs">${th(d.photo, "photo")}${posting ? `<div class="th wait">Dibujando la postal…</div>` : th(d.postcard, "postcard")}</div>${d.audio ? voiceHtml(d.audio.url, true) : ""}<input type="file" id="cpF" accept="image/*" hidden><div class="err" id="cpE" role="alert"></div></div><footer><button class="b2" data-cap="preview">Ver cómo queda</button><button class="b1" data-cap="send" ${busy ? "disabled" : ""}>${busy ? "Guardando…" : "Esconder"}</button></footer>`, anim);
  layer!.querySelector(".bd")!.scrollTop = top; if (d.kind === "place" && d.place === "otro") pickInit();
}
function pickInit() {
  const el = document.getElementById("cpM"), d = D!; if (!el) return;
  pickMap = new X.mapLib.Map({ container: el, style: "https://tiles.openfreemap.org/styles/liberty", center: [d.lng, d.lat], zoom: 15.5, attributionControl: false });
  const pin = document.createElement("div"); pin.className = "outpin"; pin.innerHTML = `<div class="p"></div><div class="s"></div>`; el.appendChild(pin);
  let n = 0; pickMap.on("moveend", () => { const c = pickMap.getCenter(); d.lat = c.lat; d.lng = c.lng; const k = ++n; void X.address(c.lat, c.lng).then((a) => { const i = document.getElementById("cpN") as HTMLInputElement | null; if (k === n && i && a) i.placeholder = `Por ejemplo: ${a}`; }); });
}
const err = (m: string) => { const e = document.getElementById("cpE"); if (e) { e.textContent = m; e.scrollIntoView({ block: "center", behavior: "smooth" }); } };
async function upload(b: Blob, type: string): Promise<Media | null> {
  try { const r = await fetch(`${API}/api/capsules/media`, { method: "POST", headers: { "Content-Type": type, authorization: `Bearer ${getToken()}` }, body: b }); const j = await r.json().catch(() => ({})); return r.ok && j.id ? { id: j.id, url: URL.createObjectURL(b) } : null; } catch { return null; }
}
async function pickPhoto(f: File) {
  readForm(); const b = await X.shrink(f).catch(() => null); const m = b && await upload(b, "image/jpeg"); if (!D) return; if (!m) { err("No se pudo subir la foto. Revisa tu conexión e inténtalo de nuevo."); return; }
  readForm(); D.photo = m; if (layer?.dataset.v === "form") formView(false);
}
async function toggleRec() {
  if (rec) { stopRec(true); return; } readForm();
  let st: MediaStream; try { st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); } catch { err("Near no tiene permiso para usar el micrófono. Actívalo en Ajustes del teléfono → Aplicaciones → Near → Permisos."); return; }
  if (layer?.dataset.v !== "form") { st.getTracks().forEach((t) => t.stop()); return; }
  const ty = ["audio/webm;codecs=opus", "audio/mp4"].find((t) => MediaRecorder.isTypeSupported(t)); const mr = new MediaRecorder(st, ty ? { mimeType: ty, audioBitsPerSecond: 48000 } : undefined); const ch: Blob[] = [];
  mr.ondataavailable = (e) => { if (e.data.size) ch.push(e.data); };
  mr.onstop = async () => { st.getTracks().forEach((t) => t.stop()); const keep = (mr as any).keep; if (!keep || !ch.length) return; const type = (mr.mimeType || "audio/webm").split(";")[0]; const m = await upload(new Blob(ch, { type }), type); if (!D) return; readForm(); if (m) D.audio = m; if (layer?.dataset.v === "form") formView(false); if (!m) err("No se pudo subir tu voz. Revisa tu conexión e inténtalo de nuevo."); };
  mr.start(500); const t0 = Date.now(); rec = { mr, t0, iv: window.setInterval(() => { const s = Math.floor((Date.now() - t0) / 1000); const e = document.getElementById("cpR"); if (e) e.textContent = clock(s); if (s >= 60) stopRec(true); }, 250) }; navigator.vibrate?.(20); formView(false);
}
function stopRec(keep: boolean) { if (!rec) return; clearInterval(rec.iv); (rec.mr as any).keep = keep; try { rec.mr.stop(); } catch { } rec = null; if (keep && layer?.dataset.v === "form") { readForm(); formView(false); } }
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
async function postal() {
  readForm(); const d = D!; if (d.kind === "place" && !d.place) { err("Elige primero el lugar: la postal lo dibuja."); return; }
  posting = true; formView(false); const h = d.kind === "date" ? Number(d.time.slice(0, 2)) : new Date().getHours();
  let msg = "No se pudo dibujar la postal. Inténtalo de nuevo en un rato."; let m: Media | null = null;
  try { const r = await fetch(`${API}/api/capsules/postcard`, { method: "POST", headers: { "Content-Type": "application/json", authorization: `Bearer ${getToken()}` }, body: JSON.stringify({ photo: d.photo?.id ?? null, icon: d.kind === "place" ? d.icon : "corazon", hour: h }) }); const j = await r.json().catch(() => ({})); if (r.ok) m = { id: j.id, url: url(j.id) }; else if (r.status === 429) msg = "Ya hicieron las postales de hoy. Mañana hay más."; } catch { }
  posting = false; if (!D) return; readForm(); if (m) D.postcard = m; if (layer?.dataset.v === "form") { formView(false); if (!m) err(msg); }
}
function check(): string | null {
  readForm(); const d = D!; if (rec) return "Termina de grabar tu voz antes de seguir.";
  if (d.kind === "place" && !d.place) return "Elige el lugar donde quieres esconderla."; if (d.kind === "place" && !d.name.trim()) return "Ponle un nombre a este lugar.";
  if (!d.text.trim() && !d.photo && !d.audio && !d.postcard) return "Escribe algo o agrega una foto o tu voz."; return null;
}
const when = (d: Draft) => new Date(`${d.date}T${d.time || "09:00"}:00`).getTime();
async function send() {
  const e = check(); if (e) { err(e); return; } const d = D!; if (busy) return; if (d.kind === "date" && !(when(d) > Date.now())) { err("Elige una fecha y hora que todavía no pasaron."); return; }
  busy = true; formView(false);
  const pn = ptN(); const r = await call<any>("POST", "/api/capsules", { kind: d.kind, place_name: d.name.trim(), icon: d.kind === "date" ? "regalo" : d.icon, lat: d.lat, lng: d.lng, open_at: d.kind === "date" ? when(d) : null, text: d.text.trim(), photo: d.photo?.id ?? null, audio: d.audio?.id ?? null, postcard: d.postcard?.id ?? null }); busy = false;
  if (r.status !== 200) { formView(false); err(r.data?.error ?? "No se pudo guardar. Inténtalo de nuevo."); return; }
  D = null; try { localStorage.removeItem(DK); } catch { } closeLayer(); X.celebrate("Cápsula escondida"); if (r.data?.waits) window.setTimeout(() => X.toast(`${pn} ya está ahí: se abre la próxima vez que llegue`), 2600); void loadCapsules();
}

// ---------- nota de voz ----------
function voiceHtml(src: string, rm = false) { let h = 0; for (const c of src.slice(-12)) h = (h * 31 + c.charCodeAt(0)) >>> 0; const bars = Array.from({ length: 34 }, () => { h = (h * 1103515245 + 12345) >>> 0; return `<i style="height:${22 + ((h >>> 16) % 78)}%"></i>`; }).join(""); return `<div class="vo" data-src="${esc(src)}"><button data-cap="voice" aria-label="Escuchar">${I.play}</button><div class="wv">${bars}</div><span></span>${rm ? `<button class="rm" style="width:32px;height:32px;background:#2B2822" data-cap="rm:audio" aria-label="Quitar">✕</button>` : ""}</div>`; }
const durs = new Map<string, number>();
async function hydrateVoice(v: HTMLElement | null) { // onda y duración reales
  if (!v?.dataset.src) return; try {
    const b = await (await fetch(v.dataset.src)).arrayBuffer(); const a = await new OfflineAudioContext(1, 8000, 8000).decodeAudioData(b); const x = a.getChannelData(0), bars = v.querySelectorAll<HTMLElement>(".wv i"), n = Math.floor(x.length / bars.length); const pk = Array.from(bars, (_, i) => { let m = 0; for (let k = i * n; k < (i + 1) * n; k += 4) m = Math.max(m, Math.abs(x[k])); return m; }); const mx = Math.max(.01, ...pk);
    bars.forEach((e, i) => (e.style.height = 12 + 88 * pk[i] / mx + "%")); durs.set(v.dataset.src, a.duration); v.querySelector("span")!.textContent = clock(a.duration);
  } catch { }
}
let au: HTMLAudioElement | null = null;
function stopVoice() { if (au) { au.pause(); au.onended = au.ontimeupdate = null; au = null; } document.querySelectorAll(".vo>button:first-child").forEach((b) => (b.innerHTML = I.play)); }
function playVoice(b: HTMLElement) {
  const v = b.closest<HTMLElement>(".vo")!; if (au && !au.paused && (au as any).v === v) { au.pause(); b.innerHTML = I.play; music(!!scene); return; }
  if (!au || (au as any).v !== v) { stopVoice(); au = new Audio(v.dataset.src); (au as any).v = v; const bars = v.querySelectorAll(".wv i"), sp = v.querySelector("span")!; let dur = durs.get(v.dataset.src!) ?? 0; const a = au;
    a.ontimeupdate = () => { if (!dur && isFinite(a.duration)) dur = a.duration; const k = dur ? a.currentTime / dur : 0; bars.forEach((x, i) => x.classList.toggle("on", i / bars.length < k)); sp.textContent = clock(a.currentTime); }; a.onended = () => { b.innerHTML = I.play; bars.forEach((x) => x.classList.remove("on")); music(!!scene); }; a.onerror = () => X.toast("No se pudo reproducir la nota de voz"); }
  music(false); void au.play().then(() => { b.innerHTML = I.pause; }).catch(() => { b.innerHTML = I.play; });
}

// ---------- la entrega ----------
type Show = { from: "leon" | "terrier"; fromN: string; toN: string; place: string; icon: string; kind: "place" | "date"; text: string; photo: string | null; postcard: string | null; audio: string | null; date: number; id: string | null; first: boolean; when: number };
async function play(id: string) {
  const c = (caps ?? []).find((x) => x.id === id); if (!c || scene) return; unlock();
  const r = await call<any>("GET", `/api/capsules/${id}`); if (r.status !== 200) { X.toast("No se pudo abrir la cápsula. Revisa tu conexión."); return; } const f = r.data.capsule as Cap;
  await show({ from: f.mine ? meA() : ptA(), fromN: f.mine ? meN() : ptN(), toN: f.mine ? ptN() : meN(), place: f.place_name, icon: f.icon, kind: f.kind, text: f.text ?? "", photo: f.photo ? url(f.photo) : null, postcard: f.postcard ? url(f.postcard) : null, audio: f.audio ? url(f.audio) : null, date: f.created_at, id: f.mine ? null : id, first: !f.mine && !f.opened_at, when: !f.mine && f.unlocked_at && f.opened_at ? f.opened_at : Date.now() });
}
function preview() {
  const e = check(); if (e) { err(e); return; } const d = D!; unlock(); stopVoice();
  void show({ from: meA(), fromN: meN(), toN: ptN(), place: d.kind === "place" ? d.name : "", icon: d.kind === "date" ? "regalo" : d.icon, kind: d.kind, text: d.text.trim(), photo: d.photo?.url ?? null, postcard: d.postcard?.url ?? null, audio: d.audio?.url ?? null, date: Date.now(), id: null, first: false, when: Date.now() });
}
function wx() { const w = X.weather(), c = w?.current?.weather_code ?? 1; const rain = c >= 95 ? 1 : c >= 80 ? .7 : c >= 61 ? .75 : c >= 51 ? .35 : 0; return { rain, cloud: rain ? .85 : c === 3 || c === 45 || c === 48 ? .7 : c === 2 ? .35 : c === 1 ? .18 : .05 }; }
const SEAL = (cls: string, clip: string) => `<svg class="${cls}" viewBox="0 0 100 100"><defs><radialGradient id="sg${cls}" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="#F5806A"/><stop offset=".45" stop-color="#D2432F"/><stop offset="1" stop-color="#96220F"/></radialGradient></defs><g style="clip-path:${clip}"><path fill="url(#sg${cls})" d="M50 3c9-1 15 5 23 9s16 8 19 17 1 15 4 23-2 17-8 24-11 14-20 17-15 3-24 3-17-3-24-9S7 74 4 65s0-16 0-25 6-16 13-22S41 4 50 3Z"/><circle cx="50" cy="50" r="33" fill="none" stroke="#8C1F0E" stroke-opacity=".5" stroke-width="3"/><circle cx="50.5" cy="51.5" r="33" fill="none" stroke="#FFB9A6" stroke-opacity=".45" stroke-width="1.6"/><path d="M50 70C24 53 31 32 50 43c19-11 26 10 0 27Z" fill="#A92A18"/><path d="M50 71.500C24 54.5 31 33.5 50 44.5" fill="none" stroke="#FFC3B2" stroke-opacity=".5" stroke-width="1.8"/></g></svg>`;
async function show(o: Show) {
  if (scene) return; document.getElementById("capban")?.remove(); const still = matchMedia("(prefers-reduced-motion:reduce)").matches;
  await Promise.all(["700 40px Caveat", "500 27px Caveat"].map((f) => document.fonts.load(f).catch(() => []))); if (scene) return;
  const el = document.createElement("div"); el.className = "cp"; el.dataset.s = "intro"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Cápsula");
  const h = new Date(o.when); const sc = new CapScene({ hour: h.getHours() + h.getMinutes() / 60, ...wx(), from: o.from, sign: o.kind === "place" ? o.place : "Hoy es el día", icon: o.icon, still });
  let dl = .55; const step = Math.min(.11, 6 / Math.max(1, o.text.split(/\s+/).length)); const words = o.text.split(/(\s+)/).map((w) => { if (!w.trim()) return esc(w); dl += step; return `<w style="animation-delay:${dl.toFixed(2)}s">${esc(w)}</w>`; }).join(""); const after = dl + .4;
  el.innerHTML = `<div class="veil"></div><div class="ttl"><span>${o.kind === "place" ? "Hay algo para ti en" : "Llegó el día"}</span><b>${esc(o.kind === "place" ? o.place : dTx(o.when))}</b></div><button class="cbtn x" data-k="x" aria-label="Cerrar">${I.x}</button><button class="cbtn m" data-k="m" aria-label="Sonido">${muted() ? I.soff : I.son}</button><button class="skip" data-k="skip">Ir a la carta</button>
  <div class="rays"></div><div class="stagee"><button class="env" data-k="seal" aria-label="Romper el sello y abrir la carta"><i class="e-back"></i><i class="e-let"></i><i class="e-pock"></i><i class="e-flap"></i><i class="e-seal">${SEAL("l", "polygon(0 0,52% 0,45% 24%,56% 46%,44% 70%,53% 100%,0 100%)")}${SEAL("r", "polygon(52% 0,100% 0,100% 100%,53% 100%,44% 70%,56% 46%,45% 24%)")}</i></button></div><div class="hint">Toca el sello</div>
  <div class="rd"><div class="pap"><div class="to">${esc(o.toN)}:</div>${o.text ? `<div class="tx">${words}</div>` : ""}<div class="sg" style="animation-delay:${after}s">${esc(o.fromN)}</div><div class="dt">${dTx(o.date)}</div></div>${o.audio ? voiceHtml(o.audio) : ""}${o.photo ? `<div class="pol" style="animation-delay:${Math.min(after, 1.6)}s"><img src="${o.photo}" alt="Foto de ${esc(o.fromN)}" style="animation-delay:${Math.min(after, 1.6) + .3}s"></div>` : ""}${o.postcard ? `<div class="pol b" style="animation-delay:${Math.min(after, 1.6) + .4}s"><img src="${o.postcard}" alt="Postal"><p>${esc(o.place || "Nosotros")}</p></div>` : ""}</div>
  <div class="hugt">${o.first ? "Abrazo enviado" : "Un abrazo"}</div><div class="acts"><button class="pri" data-k="hug">${o.id ? "Mandar un abrazo" : "Ver el abrazo"}</button><button data-k="x">Cerrar</button></div>`;
  X.root.appendChild(el); void hydrateVoice(el.querySelector(".vo")); const q = <T extends HTMLElement>(s: string) => el.querySelector<T>(s)!; const T: number[] = []; const at = (ms: number, f: () => void) => { T.push(window.setTimeout(f, still ? Math.min(ms, 30) : ms)); }; let dead = false, broke = false;
  const st = (s: "hero" | "read" | "hug") => { el.dataset.s = s; if (sc.ok) sc.go(s); };
  const close = () => { if (dead) return; dead = true; T.forEach(clearTimeout); stopVoice(); stopAll(); el.classList.add("bye"); scene = null; window.setTimeout(() => { if (sc.ok) sc.stop(); el.remove(); banner(); }, 460); if (o.id) void loadCapsules(); }; scene = { close };
  const breakSeal = () => {
    if (broke || el.dataset.s !== "hero") return; broke = true; el.classList.add("brk"); const env = q(".env"); env.classList.add("brk"); navigator.vibrate?.([18, 40, 28]); sfx.seal(); if (o.first && o.id) void call("POST", `/api/capsules/${o.id}/open`, {});
    at(430, () => { env.classList.remove("brk"); env.classList.add("brk2", "opn"); q(".e-seal").style.display = "none"; q(".rays").classList.add("on"); sfx.open(); if (sc.ok) sc.burst(); navigator.vibrate?.(12); }); at(2080, () => { st("read"); if (!muted()) music(true); });
  };
  el.addEventListener("click", (e) => {
    const k = (e.target as HTMLElement).closest<HTMLElement>("[data-k]")?.dataset.k; if (!k) return; e.stopPropagation();
    if (k === "x") close(); else if (k === "skip") { sc.ok ? sc.skip() : st("hero"); } else if (k === "seal") breakSeal();
    else if (k === "m") { setMuted(!muted()); q(".cbtn.m").innerHTML = muted() ? I.soff : I.son; if (el.dataset.s === "read") music(!muted()); }
    else if (k === "hug") { stopVoice(); st("hug"); navigator.vibrate?.(24); sfx.tap(); if (o.id) void call("POST", "/api/nudge", { kind: "hug" }).then((r) => { if (r.status !== 200) { const t = el.querySelector(".hugt"); if (t) t.textContent = "No se pudo enviar el abrazo"; } }); else q(".hugt").textContent = "Un abrazo"; if (o.id) q(".hugt").textContent = "Abrazo enviado"; }
  });
  const ok = await sc.init(); if (dead) return;
  if (ok) { el.prepend(sc.el); sc.onThrow = () => { if (el.dataset.s === "intro") { st("hero"); sfx.land(); navigator.vibrate?.(16); } }; sc.onLand = (k) => { if (k === "throw") sfx.toss(); else sfx.hop(); }; sc.start(); }
  else { el.style.background = "linear-gradient(180deg,#26346F,#76528C 55%,#F29A7A)"; at(1600, () => st("hero")); }
}

// ---------- toques ----------
document.addEventListener("click", (e) => {
  const t = (e.target as HTMLElement).closest<HTMLElement>("[data-cap]"); if (!t || !X) return; const [a, v = ""] = t.dataset.cap!.split(/:(.*)/s); e.stopPropagation();
  if (a === "list") { confirmDel = ""; listView(); void loadCapsules(); } else if (a === "close") closeLayer(); else if (a === "new") newCapsule(v || undefined);
  else if (a === "form-back") { saveDraft(); listView(); } else if (a === "play") void play(v); else if (a === "kind") { readForm(); D!.kind = v as any; formView(false); } else if (a === "pl") { readForm(); choose(v); formView(false); }
  else if (a === "photo") document.getElementById("cpF")?.click(); else if (a === "mic") void toggleRec(); else if (a === "postal") void postal(); else if (a === "rm") { readForm(); stopVoice(); (D as any)[v] = null; formView(false); }
  else if (a === "preview") preview(); else if (a === "send") void send(); else if (a === "voice") playVoice(t);
  else if (a === "del") { confirmDel = v; listView(false); } else if (a === "delok") { confirmDel = ""; caps = (caps ?? []).filter((x) => x.id !== v); listView(false); X.changed(); void call("DELETE", `/api/capsules/${v}`).then((r) => { if (r.status !== 200) X.toast("No se pudo borrar"); void loadCapsules(); }); }
}, true);
document.addEventListener("change", (e) => { const i = e.target as HTMLInputElement; if (i.id === "cpF" && i.files?.[0]) { const f = i.files[0]; i.value = ""; void pickPhoto(f); } });
document.addEventListener("input", (e) => { const i = e.target as HTMLTextAreaElement; if (i.id === "cpT") { const c = document.getElementById("cpC"); if (c) c.textContent = `${i.value.length} de 600`; } });
