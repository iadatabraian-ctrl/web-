import { App as CapApp } from "@capacitor/app";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { Protocol as PmProtocol } from "pmtiles";
import { API, call, getToken, setToken, net } from "./api";
import { hang, hangGeo } from "./mapfx";
import { PetScene, garland, seasonFx, type Mood } from "./scene";
import { add as addPend, drop as dropPend, edit as editPend, flush as flushPend, initOutbox, isGone, localPhoto, newId, pending, pendingOf, progress } from "./outbox";
import { readExif } from "./exif";
import { searchAddress, searchPoi, type Hit } from "./search";
import { startSharing, stopSharing, setupStatus, openAppSettings, requestBattery, openAutostart, requestLocationPerm } from "./tracking";
import { Capacitor } from "@capacitor/core";
import { CapacitorUpdater } from "@capgo/capacitor-updater";
import { PushNotifications } from "@capacitor/push-notifications";

const root = document.getElementById("app")!;
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
const $ = (id: string) => document.getElementById(id);

// Huellas de edificios (Overture Maps, PMTiles): casas que OpenStreetMap no tiene en Uruguay. Solo cuadritos grises.
maplibregl.addProtocol("pmtiles", new PmProtocol().tile);
const BLD_URL = "pmtiles://https://overturemaps-extras-us-west-2.s3.amazonaws.com/tiles/2026-12-16.0/buildings.pmtiles";
function addBuildings(map: any) {
  try {
    if (map.getSource("bld")) return;
    map.addSource("bld", { type: "vector", url: BLD_URL, attribution: "Overture Maps" } as any);
    const first = (map.getStyle().layers as any[]).find((l) => l.type === "symbol");
    const before = first ? first.id : undefined;
    map.addLayer({ id: "bld-fill", type: "fill", source: "bld", "source-layer": "building", minzoom: 14.5, paint: { "fill-color": S.mapPh === "night" ? "#56627F" : "#E3E3E8", "fill-opacity": ["interpolate", ["linear"], ["zoom"], 14.5, 0, 15.5, 1] } } as any, before);
    map.addLayer({ id: "bld-line", type: "line", source: "bld", "source-layer": "building", minzoom: 15.5, paint: { "line-color": S.mapPh === "night" ? "#66738F" : "#D3D3DA", "line-width": 0.6 } } as any, before);
  } catch { }
}

const SVG = {
  dots: '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="19" r="2"/></svg>',
  gear: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#8A8065" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/></svg>',
  bell: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#FFD77A" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.268 21a2 2 0 0 0 3.464 0"/><path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"/></svg>',
  route: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="19" r="2.5"/><circle cx="18" cy="5" r="2.5"/><path d="M8.5 19H15a3.5 3.5 0 0 0 0-7H9a3.5 3.5 0 0 1 0-7h6.5"/></svg>',
  pin: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>',
  home: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5"/><path d="M9 21v-6h6v6"/></svg>',
  cam: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3Z"/><circle cx="12" cy="13" r="3.2"/></svg>',
  heart: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M20.8 6.6a5.5 5.5 0 0 0-9.8-1.5 5.5 5.5 0 1 0-8 7.4l8 8 8-8a5.5 5.5 0 0 0 1.8-5.9Z"/></svg>',
  bat: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="17" height="10" rx="2.5"/><path d="M22 10v4"/></svg>',
  check: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#4FA85B" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',
  locArrow: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#3E7BC2" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3" fill="#3E7BC2" stroke="none"/><path d="M5 12a7 7 0 0 1 14 0"/></svg>',
  pause: '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#B8B29A" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>',
  up: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V6M6 11.500 12 5.500l6 6"/></svg>',
  plus: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#4A3F2E" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  trash: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#EA5440" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>',
  clock: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#F0A93C" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  pencil: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#8A6D3A" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>',
  cal: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1F1F1F" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4.5" width="18" height="16.5" rx="2.5"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/><g fill="#1F1F1F" stroke="none"><circle cx="8" cy="13.5" r="1.1"/><circle cx="12" cy="13.5" r="1.1"/><circle cx="16" cy="13.5" r="1.1"/><circle cx="8" cy="17.3" r="1.1"/><circle cx="12" cy="17.3" r="1.1"/><circle cx="16" cy="17.3" r="1.1"/></g></svg>',
  chev: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#1F1F1F" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6"/></svg>',
  caret: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>',
  clockm: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1F1F1F" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/></svg>',
};
// Íconos rellenos solo para la barra de navegación (más presencia que los de línea).
const NAV = {
  mapa: '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a7 7 0 0 0-7 7c0 4.8 6.1 12 6.4 12.3a.8.8 0 0 0 1.2 0C13 21 19 13.8 19 9a7 7 0 0 0-7-7Zm0 9.6A2.6 2.6 0 1 1 12 6.4a2.6 2.6 0 0 1 0 5.2Z"/></svg>',
  lugares: '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M11.3 2.8 3.5 9.4A1.6 1.6 0 0 0 3 10.6V20a1.5 1.5 0 0 0 1.5 1.5H9V15h6v6.5h4.5A1.5 1.5 0 0 0 21 20v-9.4a1.6 1.6 0 0 0-.5-1.2l-7.8-6.6a1.1 1.1 0 0 0-1.4 0Z"/></svg>',
  salidas: '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" fill-rule="evenodd" clip-rule="evenodd"><path d="M9 3.5 7.3 5.6H4.3A2.3 2.3 0 0 0 2 7.9v10.2a2.3 2.3 0 0 0 2.3 2.3h15.4a2.3 2.3 0 0 0 2.3-2.3V7.9a2.3 2.3 0 0 0-2.3-2.3h-3L15 3.5H9Zm3 4.4a4.6 4.6 0 1 0 0 9.2 4.6 4.6 0 0 0 0-9.2Zm0 2.1a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5Z"/></svg>',
  fechas: '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M7 2a1 1 0 0 1 1 1v1h8V3a1 1 0 1 1 2 0v1h1a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3h1V3a1 1 0 0 1 1-1Zm13 8H4v9a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-9Z"/></svg>',
  nosotros: '<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>',
};
const ICON = (k: string) => `<img src="icons/${k}.png" alt="">`;
// Foto: la copia que todavía está en el teléfono si existe; si no, la del servidor.
const photoUrl = (ph: string) => localPhoto(ph) ?? `${API}/photo/${ph}?t=${getToken()}`;
// Los emojis guardados en fechas y planes se muestran con los mismos dibujos 3D del resto de la app.
const E3D: Record<string, string> = { "🎂": "torta", "💗": "corazon", "✈️": "avion", "🎓": "estudio", "🎄": "regalo", "⭐": "estrella", "🎆": "brindis", "🍽️": "restaurante", "🍦": "helado", "🎁": "regalo", "🏠": "casa", "🏖️": "playa", "🎵": "musica", "🎬": "cine" };
const dIcon = (e: string) => ICON(E3D[e] ?? "corazon");
const MEGRAD = "linear-gradient(135deg,#6FB1E8,#3E7BC2)";
const MEGRAD_OFF = "linear-gradient(135deg,#C9C3AE,#A8A28C)";
const PTGRAD = "linear-gradient(135deg,#F7915F,#EA5440)";
const PINKGRAD = "linear-gradient(135deg,#FFBBD8,#F074A8)";
const PLACE_ICONS = ["casa", "iglesia", "trabajo", "cafe", "restaurante", "parque", "gym", "compras", "playa", "cine", "estudio", "helado", "corazon", "pin"];
const PAIR_KEY = (import.meta as any).env?.VITE_PAIR_KEY ?? "";
// Mensaje que ve Mari la primera vez. Borrador — se puede cambiar antes de entregar.
const MARI_MSG = "Esto lo hice con mucho amor y con mucho cariño.\n\nEspero que en algún futuro esta aplicación nos sirva como recuerdo de todos los momentos lindos que pasamos juntos. Y también que funcione ahora, para que me puedas controlar. Jaja.\n\nQuiero recordar cada día que salgo contigo.\n\nNo sé todo lo que vendrá, pero quiero que esto crezca contigo, año tras año. Que cada lugar, cada foto y cada día juntos quede guardado, y que sigamos sumando muchos más.\n\nTe amo.\nBraian";

type Me = { id: string; name: string; email: string; couple_id: string | null };
type Partner = { id: string; name: string } | null;
type PLoc = { mood?: string | null; sharing: boolean; lat?: number; lng?: number; battery?: number | null; ts?: number; name?: string; paused_until?: number | null } | null;
type Place = { id: string; name: string; icon: string; lat: number; lng: number; radius: number };
type Together = { days_total?: number; days_week?: number; days_month?: number; total_seconds: number; week_seconds: number; month_seconds: number; weeks: number[]; together_now: boolean };
type Snap = { id: string; ts: number; mine: boolean; seen: boolean; react?: string };
type DateItem = { id: string; title: string; icon: string; date: string; time: string | null; repeat: number; remind_min: number | null };
type Outing = { pend?: boolean; id: string; title: string; note: string | null; taken_at: number; cover: string | null; photo_count: number; lat?: number | null; lng?: number | null };

const S = {
  emojiOpen: false, plans: null as Plan[] | null, plansOpen: false, planPick: "" as string, planForm: null as null | { title: string; cat: string; place: string; date: string; time: string; note: string; id?: string; loc: { name: string; lat?: number; lng?: number } | null; remind: number | null },
  view: "auth" as "auth" | "app",
  who: "" as string,
  tab: "mapa" as "mapa" | "salidas" | "fechas" | "nosotros",
  dates: null as DateItem[] | null,
  calY: new Date().getFullYear(),
  calM: new Date().getMonth(),
  calSel: null as string | null,
  dateF: "todas" as "todas" | "cumple" | "nuestras" | "otras",
  snaps: null as Snap[] | null,
  dateForm: null as null | { id?: string; title: string; icon: string; date: string; withTime: boolean; time: string; repeat: boolean; remind: number | null; msg?: string },
  placeSheet: null as string | null,
  placesList: false,
  pmenu: null as string | null,
  me: null as Me | null,
  partner: null as Partner,
  sharing: false,
  pausedUntil: null as number | null,
  myMood: null as string | null,
  partnerMood: null as string | null,
  settings: false,
  notifOpen: false,
  inbox: false,
  avisos: false,
  unreadAv: 0,
  ovSig: "",
  inboxItems: null as null | { id: number; kind: string; title: string; body: string; ts: number; read: number }[],
  unread: 0,
  sheetPause: false,
  addPlace: false,
  addOuting: false,
  detailPhotos: [] as string[],
  viewer: null as null | { ids: string[]; i: number; confirm: boolean; busy: boolean },
  imp: null as null | { groups: { title: string; takenAt: number; lat: number | null; lng: number | null; files: File[] }[]; busy: boolean; msg: string },
  editPlace: null as Place | null,
  editOuting: null as Outing | null,
  momAdd: false,
  salidasView: "mapa" as "lista" | "mapa", // las fotos no quedan en primera plana
  camPhoto: null as File | null,
  weeksN: 6 as 6 | 12,
  hist: null as null | { open: boolean; data: any },
  newOutingPos: null as { lat: number; lng: number } | null,
  newPlacePos: null as { lat: number; lng: number } | null,
  detailOuting: null as Outing | null,
  confirmDel: null as { kind: "place" | "outing"; id: string; name: string } | null,
  outMap: null as any,
  memMap: null as any,
  newIcon: "casa",
  ver: null as null | { mine: string; partner: string | null },
  notif: null as null | { master: boolean; hug: boolean; msg: boolean; near: boolean; places: boolean; stop: boolean; dates: boolean },
  userMoved: false,
  myPos: null as { lat: number; lng: number; accuracy: number } | null,
  partnerLoc: null as PLoc,
  places: null as Place[] | null,
  together: null as Together | null,
  outings: null as Outing[] | null,
  photosEnabled: false,
  busy: false,
  map: null as any, mapPh: "" as string,
  mkMe: null as any,
  mkPt: null as any,
  lastTab: "",
  ptAddr: "", ptAddrAt: null as null | { lat: number; lng: number },
  meAddr: "", meAddrAt: null as null | { lat: number; lng: number },
  person: null as null | { who: "me" | "pt"; addr: string; since: number; over?: boolean; tl: (Stop | Move)[] | null; saddr: Record<number, string> },
  trailOn: false,
  trail: null as null | { me: number[][]; partner: number[][] },
  tripMap: null as any,
  trips: null as null | { who: "me" | "pt"; sel: number | null; data: { me: Trip[]; pt: Trip[] } | null },
  placeMk: [] as any[],
  sock: null as WebSocket | null,
  poll: undefined as number | undefined,
  retry: undefined as number | undefined,
  toastT: undefined as number | undefined,
};

// ---------- cache local (por persona) ----------
function ckey(k: string) { return `near_c_${S.who || "x"}_${k}`; }
function cacheSet(k: string, v: unknown) { try { localStorage.setItem(ckey(k), JSON.stringify(v)); } catch { } }
function cacheGet<T>(k: string): T | null { try { const s = localStorage.getItem(ckey(k)); return s ? (JSON.parse(s) as T) : null; } catch { return null; } }
function hydrateCache() {
  const pl = cacheGet<Place[]>("places"); if (pl) S.places = pl;
  const tg = cacheGet<Together>("together"); if (tg) S.together = tg;
  const dt = cacheGet<DateItem[]>("dates"); if (dt) S.dates = dt;
  const ou = cacheGet<{ outings: Outing[]; photos: boolean }>("outings"); if (ou) { S.outings = ou.outings; S.photosEnabled = ou.photos; }
  const pc = cacheGet<PLoc>("ploc"); if (pc) S.partnerLoc = pc;
}

// ---------- esqueletos de carga ----------
function skRow() { return `<div class="skrow"><div class="sk ic"></div><div class="lines"><div class="sk l1"></div><div class="sk l2"></div></div></div>`; }
function skRows(n: number) { return Array.from({ length: n }, skRow).join(""); }
function skCard() { return `<div class="skcard"><div class="sk top"></div><div class="bd"><div class="sk b1"></div><div class="sk b2"></div></div></div>`; }
function skCards(n: number) { return Array.from({ length: n }, skCard).join(""); }
function skNosotros() { return `<div class="sk skhero"></div><div class="sk skbars"></div><div style="display:grid;grid-template-columns:repeat(2,1fr);gap:14px"><div class="sk" style="height:76px;border-radius:20px"></div><div class="sk" style="height:76px;border-radius:20px"></div></div>`; }

// ---------- helpers ----------
function haversine(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371000, toR = Math.PI / 180;
  const dLat = (b.lat - a.lat) * toR, dLng = (b.lng - a.lng) * toR;
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * toR) * Math.cos(b.lat * toR) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}
function fmtDist(m: number) {
  if (m < 1000) { const cu = Math.round(m / 100); return cu <= 0 ? "Están juntos" : `A ${Math.round(m / 10) * 10} m`; }
  return `A ${(m / 1000).toFixed(1).replace(".", ",")} km`;
}
function agoTxt(ts?: number) {
  if (!ts) return "";
  const m = Math.max(0, Math.round((Date.now() - ts) / 60000));
  if (m >= 60) { const h = Math.floor(m / 60), r = m % 60; return h >= 24 ? "hace más de 1 día" : `hace ${h} h${r ? " " + r + " min" : ""}`; }
  return m <= 0 ? "hace instantes" : m === 1 ? "hace 1 minuto" : `hace ${m} minutos`;
}
const updTxt = (ts?: number) => ts ? `Última actualización ${agoTxt(ts)}` : "";
function segToHM(s: number) {
  const tot = Math.round(s / 60); const h = Math.floor(tot / 60); const m = tot % 60;
  if (h <= 0) return `${m} min`;
  return `${h} h${m ? ` ${m} min` : ""}`;
}
function fmtDate(ts: number) {
  return new Date(ts).toLocaleDateString("es-UY", { day: "numeric", month: "short" });
}
function toast(msg: string, img?: string) {
  const old = $("nt"); if (old) old.remove();
  const t = document.createElement("div");
  t.className = "toast"; t.id = "nt"; t.innerHTML = (img ? `<img class="tan" src="icons/${img}.png" alt="">` : SVG.bell) + esc(msg);
  root.appendChild(t);
  clearTimeout(S.toastT); S.toastT = window.setTimeout(() => $("nt")?.remove(), 3500);
}
// Confirmación a pantalla completa: el animalito salta desde abajo y aparece el texto.
function celebrate(text: string, done?: () => void, img?: string) {
  const animal = img ?? (S.who === "mari" ? "terrier_cel" : "leon_cel");
  $("celebrate")?.remove();
  const el = document.createElement("div");
  el.className = "celebrate"; el.id = "celebrate";
  const hearts = [0, 1, 2, 3, 4, 5].map((i) => `<span class="cel-heart" style="--i:${i}">❤</span>`).join("");
  el.innerHTML = `<div class="cel-hearts">${hearts}</div>
  <div class="cel-inner">
    <div class="cel-animal"><img src="icons/${animal}.png" alt=""></div>
    <div class="cel-text">${esc(text)}</div>
  </div>`;
  root.appendChild(el);
  requestAnimationFrame(() => el.classList.add("show"));
  window.setTimeout(() => {
    el.classList.add("out");
    window.setTimeout(() => { el.remove(); done?.(); }, 300);
  }, 1500);
}

// Abrazo: los dos entran corriendo desde los costados y se abrazan en el medio.
function hugFx(text: string) {
  $("hugfx")?.remove(); const el = document.createElement("div"); el.id = "hugfx"; el.className = "hugfx";
  const h = Array.from({ length: 18 }, (_, i) => `<i style="--x:${((i * 47) % 100) - 50};--d:${((i * 31) % 12) / 10}s;--s:${14 + (i * 11) % 22}px;--r:${((i * 53) % 60) - 30}deg">${HEART}</i>`).join("");
  el.innerHTML = `<div class="hfs"><div class="hfr l"><img src="pets/terrier_cel.png" alt=""></div><div class="hfr r"><img src="pets/leon_cel.png" alt=""></div><div class="hfx">${h}</div><img class="hfh" src="pets/hug.png" alt=""></div><b>${esc(text)}</b>`;
  const end = () => { if (el.classList.contains("out")) return; el.classList.add("out"); setTimeout(() => el.remove(), 320); };
  el.addEventListener("click", end); root.appendChild(el);
  Promise.all(Array.from(el.querySelectorAll("img")).map((i) => i.decode().catch(() => { }))).then(() => { el.classList.add("go"); setTimeout(() => { try { navigator.vibrate?.([30, 40, 60]); } catch { } }, 950); setTimeout(end, 4200); });
}
const HEART = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 21.350 10.550 20C5.400 15.360 2 12.280 2 8.500A5.500 5.500 0 0 1 12 5.090 5.500 5.500 0 0 1 22 8.500c0 3.780-3.400 6.860-8.550 11.500Z"/></svg>';

// Transición entre pantallas: sale la actual y entra la siguiente.
function fadeOut(): Promise<void> {
  const el = root.firstElementChild as HTMLElement | null;
  if (!el) return Promise.resolve();
  el.classList.add("out");
  return new Promise((r) => window.setTimeout(r, 230));
}
let preVid: HTMLVideoElement[] = [];
function preloadVideos(files: string[]) {
  const probe = document.createElement("video");
  const ext = probe.canPlayType('video/mp4; codecs="avc1.42E01E"') ? "mp4" : "webm";
  preVid = files.map((f) => { const v = document.createElement("video"); v.preload = "auto"; v.muted = true; v.src = `${f}.${ext}`; v.load(); return v; });
}
// ---------- QUIÉN SOS ----------
function whoView(msg = "") {
  teardown(); S.view = "auth"; killMap("map"); S.mkMe = null; S.mkPt = null; S.placeMk = []; S.lastTab = "";
  root.innerHTML = `<div class="authwrap">
    <div class="authlogo">${ICON("pin")}</div>
    <h1 class="authttl">Near</h1>
    <div class="authsub">Un poco más cerca, siempre.</div>
    <button class="who" data-who="braian"><span class="wav" style="background:${MEGRAD}">B</span><span class="wtx"><b>Soy Braian</b></span></button>
    <button class="who" data-who="mari"><span class="wav" style="background:${PINKGRAD}">M</span><span class="wtx"><b>Soy Mari</b></span></button>
    <div class="amsg" id="amsg">${esc(msg)}</div>
  </div>`;
  root.querySelectorAll<HTMLButtonElement>(".who").forEach((b) => (b.onclick = () => claim(b.dataset.who!)));
}
async function claim(who: string) {
  const box = $("amsg"); if (box) box.textContent = "Entrando…";
  root.querySelectorAll<HTMLButtonElement>(".who").forEach((b) => (b.disabled = true));
  const r = await call<any>("POST", "/claim", { key: PAIR_KEY, who });
  if (r.data?.token) {
    setToken(r.data.token); S.who = who;
    if (!localStorage.getItem("near_tour_done")) { await fadeOut(); tourView(who); }
    else await home();
  } else {
    if (box) box.textContent = r.status === 0 ? "Sin conexión. Prueba de nuevo." : (r.data?.error ?? "No se pudo entrar.");
    root.querySelectorAll<HTMLButtonElement>(".who").forEach((b) => (b.disabled = false));
  }
}

// ---------- RECORRIDO ----------
// Corazones flotantes: fondo continuo (n corazones que suben y se repiten) o ráfaga única.
const HEART_COLORS = ["#F4978E", "#EA5440", "#FF7E8B", "#F9B4B0", "#D94B5B", "#FFB38A"];
function spawnHearts(host: HTMLElement | null, n: number, burst = false) {
  if (!host || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  const r = (a: number, b: number) => a + Math.random() * (b - a);
  for (let k = 0; k < n; k++) {
    const h = document.createElement("i");
    let x: number, y: number, dx: number, dy: number;
    if (burst) { // explotan desde el abrazo en todas direcciones
      const a = r(0, Math.PI * 2), d = r(120, 460); x = r(42, 58); y = r(48, 62); dx = Math.cos(a) * d; dy = Math.sin(a) * d - 60;
    } else {     // aparecen por toda la pantalla y flotan hacia cualquier lado (con tendencia a subir)
      x = r(-2, 96); y = r(-2, 96); dx = r(-90, 90); dy = r(-200, 40);
    }
    const sz = burst ? r(26, 78) : r(20, 66);
    h.style.cssText = `--x:${x.toFixed(1)}%;--y:${y.toFixed(1)}%;--s:${Math.round(sz)}px;--c:${HEART_COLORS[k % HEART_COLORS.length]};--d:${(burst ? r(2.4, 4.2) : r(3.5, 7)).toFixed(2)}s;--dl:${(burst ? r(0, 0.8) : -r(0, 7)).toFixed(2)}s;--dx:${Math.round(dx)}px;--dy:${Math.round(dy)}px;--r:${Math.round(r(-30, 30))}deg;--o:${(burst ? r(0.7, 1) : r(0.45, 0.85)).toFixed(2)}`;
    h.className = burst ? "hb" : "";
    host.appendChild(h);
  }
  if (burst) window.setTimeout(() => host.querySelectorAll("i.hb").forEach((e) => e.remove()), 6000);
}
function tourView(who: string) {
  teardown(); S.view = "auth";
  const partner = who === "braian" ? "Mari" : "Braian";
  const slides = who === "mari"
    ? [{ ic: ICON("corazon"), t: "Para ti, Mari", m: MARI_MSG }]
    : [{ ic: ICON("pin"), t: "Bienvenido a Near", m: `Tú y ${partner}, un poco más cerca, estén donde estén.` }];
  const avatarMsg = `Tú eres el león marino 🦭 y Mari es el bull terrier 🐶.`;
  if (who !== "mari") slides.push(
    { ic: `<div class="tpair"><img src="icons/leon.png" alt=""><img src="icons/terrier.png" alt=""></div>`, t: "Nosotros dos", m: avatarMsg },
  );
  else slides.push(
    { ic: "", t: "", m: "", ask: true } as any,
    { ic: "", t: "", m: "", vid: { f: "bienvenida-terrier", bg: "#F7EBD6,#F4EAD4", t1: "", t2: "Esta eres tú", at: 700 } } as any,
    { ic: "", t: "", m: "", vid: { f: "bienvenida-leon", bg: "#EFE5CF,#F2E9D5", t1: "", t2: "Este soy yo", at: 600 } } as any,
    { ic: "", t: "", m: "", vid: { f: "bienvenida-abrazo", bg: "#EDE3CD,#EDE2CE", t1: "", t2: "Estos somos nosotros juntos", at: 1500 } } as any,
  );
  if (who === "mari") preloadVideos(["bienvenida-terrier", "bienvenida-leon", "bienvenida-abrazo"]);
  let i = 0;
  const render = () => {
    const s = slides[i];
    const last = i === slides.length - 1;
    const dots = slides.map((_, k) => `<i class="${k === i ? "on" : ""}"></i>`).join("");
    if ((s as any).ask) {
      root.innerHTML = `<div class="tour vtour asktour" style="background:linear-gradient(#F6ECD6,#F3E6D1)">
        <div class="askmid"><div class="askq">?</div><div class="askt">Adivina qué avatar vas a ser tú</div></div>
        <div class="tfoot"><div class="dots">${dots}</div><button class="pbtn" id="tnext">Siguiente</button></div>
      </div>`;
      $("tnext")!.onclick = async () => { await fadeOut(); i++; render(); };
      return;
    }
    const vd = (s as any).vid as { f: string; bg: string; t1: string; t2: string; at: number } | undefined;
    if (vd) {
      const [c1, c2] = vd.bg.split(",");
      root.innerHTML = `<div class="tour vtour${vd.f === "bienvenida-leon" ? " vsm" : ""}" style="background:linear-gradient(${c1},${c2})">
        <div class="vtxt" id="vtxt">${esc(vd.t1)}</div>
        <video id="tvid" muted playsinline autoplay preload="auto" aria-hidden="true" poster="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=="><source src="${vd.f}.mp4" type="video/mp4"><source src="${vd.f}.webm" type="video/webm"></video>
        <div class="hearts" id="hrt2"></div>
        <div class="tfoot"><div class="dots">${dots}</div><button class="pbtn late" id="tnext">${last ? "Empezar" : "Siguiente"}</button></div>
      </div>`;
      const v = $("tvid") as HTMLVideoElement, tx = $("vtxt")!;
      if (vd.t1) tx.classList.add("on");
      const swap = () => { tx.classList.remove("on"); window.setTimeout(() => { tx.textContent = vd.t2; tx.classList.add("on"); }, 260); };
      let t = window.setTimeout(swap, vd.at + 1500);
      v.addEventListener("playing", () => { v.classList.add("rdy"); clearTimeout(t); t = window.setTimeout(swap, Math.max(0, vd.at - v.currentTime * 1000)); }, { once: true });
      const reveal = () => $("tnext")?.classList.add("on");
      v.addEventListener("ended", reveal, { once: true });
      const tr = window.setTimeout(reveal, 9000);
      v.addEventListener("loadeddata", () => v.classList.add("rdy"), { once: true }); window.setTimeout(() => v.classList.add("rdy"), 1500);
      v.play().catch(() => {});
      $("tnext")!.onclick = async () => { clearTimeout(t); clearTimeout(tr); await fadeOut(); if (last) finishTour(); else { i++; render(); } };
      return;
    }
    const letter = who === "mari" && i === 0;
    root.innerHTML = `<div class="tour${letter ? " letter" : ""}">
      ${letter ? `<div class="hearts" id="hrt"></div>` : ""}
      <div class="tcard${letter ? " paper" : ""}">
        ${letter ? "" : `<div class="tbig">${s.ic}</div>`}
        <div class="ttl">${esc(s.t)}</div>
        <div class="tmsg">${esc(s.m)}</div>
      </div>
      <div class="tfoot">
        <div class="dots">${dots}</div>
        <button class="pbtn" id="tnext">${last ? "Empezar" : "Siguiente"}</button>
        ${last ? "" : `<button class="tskip" id="tskip">Saltar</button>`}
      </div>
    </div>`;
    if (who === "mari" && i === 0) spawnHearts($("hrt"), 80);
    $("tnext")!.onclick = async () => { await fadeOut(); if (last) finishTour(); else { i++; render(); } };
    const sk = $("tskip"); if (sk) sk.onclick = async () => { await fadeOut(); finishTour(); };
  };
  render();
}
async function finishTour() {
  localStorage.setItem("near_tour_done", "1");
  await home();
}

// ---------- PERMISOS OBLIGATORIOS ----------
async function setupState() {
  let loc = false, bat = false, notif = false;
  try { const st = await setupStatus(); loc = st.location; bat = st.battery; } catch {}
  try { notif = (await PushNotifications.checkPermissions()).receive === "granted"; } catch {}
  const auto = !!localStorage.getItem("near_autostart");
  return { loc, bat, notif, auto, ok: loc && bat && notif && auto };
}
function setupView() {
  teardown(); S.view = "auth";
  const draw = async () => {
    if (S.view !== "auth") return;
    const st = await setupState();
    const row = (done: boolean, act: string, t: string, m: string, btn: string) => `<div class="srow${done ? " ok" : ""}">
      <div class="sck">${done ? "✓" : ""}</div>
      <div class="stx"><b>${t}</b><span>${m}</span></div>
      ${done ? "" : `<button class="sbtn" data-s="${act}">${btn}</button>`}</div>`;
    root.innerHTML = `<div class="tour"><div class="tcard setup">
      <div class="ttl">Antes de empezar</div>
      <div class="tmsg" style="margin-bottom:14px">Para que Near comparta bien tu ubicación con la app cerrada, hacen falta estos 4 permisos.</div>
      ${row(st.loc, "loc", "Ubicación: Permitir siempre", "Si no, se corta al minimizar la app.", "Activar")}
      ${row(st.notif, "notif", "Notificaciones", "Avisos de llegadas y salidas.", "Activar")}
      ${row(st.bat, "bat", "Batería sin restricciones", "Evita que Android cierre la app.", "Activar")}
      ${row(st.auto, "auto", "Inicio automático y candado", "Activa Inicio automático y, en recientes, bloquea Near con el candado.", "Abrir ajustes")}
      </div><div class="tfoot"><button class="pbtn" id="sgo" ${st.ok ? "" : "disabled"}>Continuar</button></div></div>`;
    $("sgo")!.onclick = () => { if (st.ok) home(); };
    root.querySelectorAll<HTMLButtonElement>("[data-s]").forEach((b) => (b.onclick = async () => {
      const k = b.dataset.s;
      if (k === "loc") { await requestLocationPerm(); const n = await setupStatus(); if (!n.location) await openAppSettings(); toast("Elige Permisos → Ubicación → Permitir siempre"); }
      else if (k === "notif") { const r = await PushNotifications.requestPermissions(); if (r.receive !== "granted") await openAppSettings(); }
      else if (k === "bat") await requestBattery();
      else if (k === "auto") { await openAutostart(); localStorage.setItem("near_autostart", "1"); }
      draw();
    }));
  };
  const onVis = () => { if (document.visibilityState === "visible") draw(); };
  document.addEventListener("visibilitychange", onVis);
  draw();
}

async function home() {
  // Con internet lento no se espera más de 3 s: se abre con lo guardado y /api/me sigue en segundo plano.
  const r = await Promise.race([call<any>("GET", "/api/me"), new Promise<{ status: number; data: any }>((ok) => setTimeout(() => { net.off = true; ok({ status: 0, data: {} }); }, 3000))]);
  if (r.status === 401) { setToken(null); return whoView(); }
  if (r.status === 0) {
    // Sin internet y sin copia de /api/me: se usa la identidad guardada para abrir igual con lo último que hay.
    const snap = (() => { try { return JSON.parse(localStorage.getItem("near_me") || "null"); } catch { return null; } })();
    if (!snap?.me) return whoView("Sin conexión. Prueba de nuevo.");
    r.status = 200; r.data = snap;
  } else if (r.status === 200 && r.data?.me) { try { localStorage.setItem("near_me", JSON.stringify({ me: r.data.me, partner: r.data.partner ?? null })); } catch { } }
  S.me = r.data.me; S.partner = r.data.partner ?? null;
  S.who = r.data.me?.id === "near-mari" ? "mari" : "braian";
  if (Capacitor.isNativePlatform() && !(await setupState()).ok) return setupView();
  if (net.off) loadSharing(); else await loadSharing();
  appView();
  initPush(); loadVersions(); loadInbox(false); otaCheck();
  initViewportVar();
}

// Teclado: reposiciona los overlays al área realmente visible usando VisualViewport,
// así el input nunca queda tapado por el teclado (sin depender del resize nativo).
let vvInited = false;
function initViewportVar() {
  if (vvInited) return;
  const vv = window.visualViewport;
  if (!vv) return;
  vvInited = true;
  const upd = () => {
    document.documentElement.style.setProperty("--vvh", vv.height + "px");
    document.documentElement.style.setProperty("--vvt", vv.offsetTop + "px");
  };
  vv.addEventListener("resize", upd);
  vv.addEventListener("scroll", upd);
  upd();
  // Al enfocar un campo dentro de un panel, lo centra cuando terminó de abrir el teclado.
  document.addEventListener("focusin", (e) => {
    const el = e.target as HTMLElement;
    if (!el.matches("input, textarea") || !el.closest(".psheet")) return;
    setTimeout(() => el.scrollIntoView({ block: "center", behavior: "smooth" }), 320);
  });
}

// Notificaciones push (solo en la app Android). Pide permiso, registra el token
// del dispositivo en el Worker y, si no está disponible, no hace nada.
let pushInited = false;
async function initPush() {
  if (pushInited || !Capacitor.isNativePlatform()) return;
  pushInited = true;
  try {
    let perm = await PushNotifications.checkPermissions();
    if (perm.receive === "prompt" || perm.receive === "prompt-with-rationale") {
      perm = await PushNotifications.requestPermissions();
    }
    if (perm.receive !== "granted") { pushInited = false; return; }
    await PushNotifications.addListener("registration", (t) => {
      call("POST", "/api/push/register", { token: t.value }).catch(() => {});
    });
    await PushNotifications.addListener("registrationError", () => {});
    // Canal propio con el "ting" de Near (Android no permite cambiar el sonido de un canal ya creado: por eso el id lleva versión).
    try { await PushNotifications.createChannel({ id: "near_ting_v1", name: "Avisos de Near", description: "Abrazos, avisos, llegadas y fechas", importance: 4, visibility: 1, sound: "near_ting.ogg", vibration: true }); } catch { }
    await PushNotifications.register();
  } catch { pushInited = false; }
}

async function loadSharing() {
  const r = await call<any>("GET", "/api/sharing");
  const mine = r.data?.mine;
  S.sharing = !!mine?.enabled && !(mine?.paused_until && mine.paused_until > Date.now());
  S.pausedUntil = mine?.paused_until && mine.paused_until > Date.now() ? mine.paused_until : null;
  S.myMood = mine?.mood ?? null;
  if (S.sharing) startSharing((m) => toast(m), onOwnPoint).catch(() => {});
  startOwnWatch();
}
function logout() {
  teardown(); stopSharing().catch(() => {});
  call("PUT", "/api/sharing", { enabled: false }).catch(() => {});
  setToken(null); whoView();
}

// ---------- APP SHELL ----------
// El estado de conexión se avisa solo con la barra "Sin conexión" (offbar); ya no hay cartel en la cabecera.
function chipHtml() { return ""; }
function paintOffline() {
  const b = $("offbar"); if (b) b.style.display = net.off || !navigator.onLine ? "block" : "none";
  const chip = $("chip");
  if (chip) { const h = document.createElement("div"); h.innerHTML = chipHtml(); const nc = h.firstElementChild as HTMLElement; if (nc.outerHTML !== chip.outerHTML) chip.replaceWith(nc); }
}
window.addEventListener("netchange", paintOffline);
window.addEventListener("offline", paintOffline);
window.addEventListener("online", () => { paintOffline(); bgRender(); });
function appView() {
  teardown(); S.view = "app";
  root.innerHTML = `
    <div class="hdr">
      <div class="brand"><div class="logo">${ICON("pin")}</div>Near</div>
      <div class="hgroup">${chipHtml()}<button class="gear bellb" data-act="open-avisos" aria-label="Avisos"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#3B372F" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/></svg>${S.unreadAv > 0 ? `<i class="ubadge av">${S.unreadAv > 9 ? "9+" : S.unreadAv}</i>` : ""}</button><button class="gear bellb" data-act="open-inbox" aria-label="Mensajes"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#3B372F" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>${chatBadge()}</button><button class="gear" data-act="open-settings">${SVG.gear}</button></div>
    </div>
    <div id="offbar" style="display:none">Sin conexión</div>
    <div id="stage"></div>
    <input type="file" id="camFile" accept="image/*" capture="environment" hidden><input type="file" id="impFiles" accept="image/*" multiple hidden><input type="file" id="addPhotos" accept="image/*" multiple hidden><input type="file" id="snapCam" accept="image/*" capture="environment" hidden>
    <nav id="nav">
      <button data-tab="mapa"><img class="nic" id="nicMap" src="icons/leon_pin.png" alt=""><span>Mapa</span></button>
      <button data-tab="salidas"><img class="nic" id="nicMom" src="icons/terrier_cam.png" alt=""><span>Momentos</span></button>
      <button data-tab="fechas"><img class="nic" src="icons/calendario.png" alt=""><span>Fechas</span></button>
      <button data-tab="nosotros"><span class="nface"><img src="icons/leon.png" alt=""><img src="icons/terrier.png" alt=""></span><span>Nosotros</span></button>
    </nav>`;
  { const a = S.who === "mari" ? "terrier" : "leon"; $("nicMap")!.setAttribute("src", `icons/${a}_pin.png`); $("nicMom")!.setAttribute("src", `icons/${a}_cam.png`); } // cada uno ve su propio personaje
  hydrateCache();
  paintOffline();
  renderTab();
  loadPlaces(); loadTogether(); loadOutings(); loadPlans(); loadDates(); loadSnaps();
  void initOutbox(S.who, () => { if (S.tab === "salidas") bgRender(); }, async () => { await loadOutings(); const o = S.detailOuting; if (o) { const f = allOutings().find((x) => x.id === o.id); if (f) S.detailOuting = f; } }, paintQueue);
  window.setTimeout(() => { if (S.view === "app") (petScene ??= new PetScene()).preload(); }, 2500);
  if (S.partner) { tick(); connectWs(); S.poll = window.setInterval(tick, 60000); }
}

const TABS = ["mapa", "salidas", "fechas", "nosotros"];
function killMap(k: "map" | "outMap" | "memMap") { if (S[k]) { try { S[k].remove(); } catch { } S[k] = null; } }
// Datos que llegan solos (red, cola…): no se redibuja encima de alguien que está escribiendo o eligiendo; al cerrar la hoja se ve lo nuevo.
function bgRender() {
  if (S.view !== "app" || S.addOuting || S.editOuting || S.imp || S.viewer || S.momAdd || S.addPlace || S.editPlace || S.dateForm || S.planForm || S.inbox || S.confirmDel) return;
  const a = document.activeElement as HTMLElement | null; if (a && /^(INPUT|TEXTAREA)$/.test(a.tagName) && a.closest("#stage")) return;
  const q = "#stage .screen.scroll", y = document.querySelector(q)?.scrollTop ?? 0; renderTab(); const n = document.querySelector(q); if (n && y) n.scrollTop = y;
}
const bgKeep = () => { const q = "#stage .screen.scroll", y = document.querySelector(q)?.scrollTop ?? 0; renderTab(); const n = document.querySelector(q); if (n && y) n.scrollTop = y; };
// Avance de la subida: solo cambia el texto, sin redibujar la pantalla.
function paintQueue() {
  const q = document.querySelector(".outq"); if (q) { const h = document.createElement("div"); h.innerHTML = queueBar(); const n = h.firstElementChild; if (n && n.outerHTML !== q.outerHTML) q.replaceWith(n); }
  const o = S.detailOuting, d = document.querySelector<HTMLElement>(".mdet2 .offn"); if (o && d) { const t = pendTx(o.id); if (t) d.textContent = t; else d.remove(); }
}
function renderTab() {
  const stage = $("stage"); if (!stage) return;
  // El mapa principal se conserva entre pestañas (evita recargar los tiles y el parpadeo).
  killMap("outMap"); killMap("memMap");
  stage.classList.toggle("still", S.lastTab === S.tab); S.lastTab = S.tab;
  // Si solo se vuelve a dibujar lo mismo (llegaron datos, cambió el contador…), las hojas no repiten su animación de entrada: evita el pestañeo doble.
  const ovSig = [S.settings, S.inbox, S.emojiOpen, S.avisos, S.plansOpen, S.planForm ? "pf" : "", S.placesList, S.placeSheet, S.sheetPause, S.momAdd, S.addPlace, S.editPlace, S.dateForm, S.addOuting, S.editOuting, S.detailOuting?.id, S.imp, S.viewer, S.person?.who, S.trips ? "t" + (S.trips.sel ?? "") : "", S.hist, S.confirmDel].map((x) => (x ? String(typeof x === "object" ? "o" : x) : "")).join("|");
  stage.classList.toggle("noanim", ovSig === S.ovSig && /[^|]/.test(ovSig)); S.ovSig = ovSig;
  if (S.tab === "mapa") stage.innerHTML = mapaScreen();
  else if (S.tab === "salidas") stage.innerHTML = salidasScreen();
  else if (S.tab === "fechas") stage.innerHTML = fechasScreen();
  else stage.innerHTML = nosotrosScreen();
  stage.insertAdjacentHTML("beforeend", (S.settings ? settingsOverlay() : "") + (S.inbox ? inboxOverlay() : "") + (S.avisos ? avisosOverlay() : "") + (S.plansOpen ? plansOverlay() : "") + (S.planForm ? planFormOverlay() : "") + (S.placesList ? placesListOverlay() : "") + (S.placeSheet ? placeSheetOverlay() : "") + (S.sheetPause ? pauseOverlay() : "") + (S.addPlace || S.editPlace ? addPlaceOverlay() : "") + (S.dateForm ? dateFormOverlay() : "") + (S.addOuting || S.editOuting ? addOutingOverlay() : "") + (S.detailOuting ? outingDetailOverlay() : "") + (S.momAdd ? momAddOverlay() : "") + (S.imp ? importOverlay() : "") + (S.viewer ? viewerOverlay() : "") + (S.person ? personOverlay() : "") + (S.trips ? tripsOverlay() : "") + (S.hist ? histOverlay() : "") + (S.confirmDel ? confirmDelOverlay() : ""));
  if (S.inbox) { const l = document.querySelector<HTMLElement>(".inlist"); if (l) { const nd = l.querySelector<HTMLElement>(".newdiv"); l.scrollTop = nd ? Math.max(0, nd.offsetTop - 70) : l.scrollHeight; } }
  const idx = TABS.indexOf(S.tab);
  $("nav")!.querySelectorAll("button").forEach((b, i) => (b.className = (i === idx ? "on" : "")));
  { // Nosotros: la cara de los dos; se abrazan cuando están cerca.
    const nb = $("nav")!.querySelector<HTMLElement>('[data-tab="nosotros"]'); const tg = petMood() === "together";
    const html = `<span class="nface${tg ? " tg" : ""}"><img src="icons/leon${tg ? "_hug" : ""}.png" alt=""><img src="icons/terrier${tg ? "_hug" : ""}.png" alt=""></span><span>Nosotros</span>`;
    if (nb && nb.dataset.f !== String(tg)) { nb.innerHTML = html; nb.dataset.f = String(tg); }
  }
  $("nav")!.style.display = stage.querySelector(".ovl,.viewer,.tripfull") ? "none" : "";
  mountScene(stage); if (!stage.classList.contains("still")) enterFx(stage);
  const chip = $("chip");
  if (chip) { const h = document.createElement("div"); h.innerHTML = chipHtml(); const nc = h.firstElementChild as HTMLElement; if (nc.outerHTML !== chip.outerHTML) chip.replaceWith(nc); }
  if (S.person) paintPerson();
  if (S.trips) { closeTripMap(); setTimeout(paintTrips, 0); }
  if (S.tab === "salidas" || S.placesList || S.placeSheet) setTimeout(fillAddrs, 0);
  if (S.tab === "mapa") setTimeout(initMap, 0);
  if (S.tab === "salidas" && S.salidasView === "mapa") setTimeout(initMemMap, 0);
  if (S.addOuting || S.editOuting) setTimeout(initOutMap, 0);
  if (S.addPlace || S.editPlace) setTimeout(initPlaceMap, 0);
}

// Detalles con movimiento que se disparan al entrar a una pantalla.
function enterFx(stage: HTMLElement) {
  if (calm) return; const n = stage.querySelector<HTMLElement>(".dhn:not(.w)"), t = n?.firstChild, to = Number(t?.textContent); if (!t || !(to > 1)) return;
  const t0 = performance.now(), from = Math.max(0, to - 24); const f = (now: number) => { if (!n!.isConnected) return; const k = Math.min(1, Math.max(0, (now - t0) / 750)); t.textContent = String(Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3)))); if (k < 1) requestAnimationFrame(f); }; t.textContent = String(from); requestAnimationFrame(f);
}
// ---------- MAPA ----------
// ¿La otra persona cae dentro de alguno de los lugares guardados?
function placeAt(lat: number, lng: number): Place | null {
  for (const pl of S.places ?? []) {
    if (haversine({ lat, lng }, { lat: pl.lat, lng: pl.lng }) <= (pl.radius || 150)) return pl;
  }
  return null;
}
// Distancia de la otra persona respecto de ti, en palabras.
function distTo(lat: number, lng: number): string {
  if (!S.myPos) return "Compartiendo ubicación";
  const m = haversine(S.myPos, { lat, lng });
  if (m < 120) return "Muy cerca de ti";
  if (m < 1000) { return `A ${Math.round(m / 10) * 10} m de ti`; }
  return `A ${(m / 1000).toFixed(1).replace(".", ",")} km de ti`;
}
// ---------- DIRECCIONES (vía nuestro Worker → OpenStreetMap; cada punto se consulta una sola vez) ----------
type Addr = { short: string; name: string };
const addrMem = new Map<string, Addr>();
const addrBusy = new Map<string, Promise<Addr | null>>();
let addrChain: Promise<unknown> = Promise.resolve();
function addrKey(lat: number, lng: number) { return lat.toFixed(4) + "," + lng.toFixed(4); }
function addrLabel(a: Addr | null) { return !a ? "" : (a.name && !a.short.startsWith(a.name) ? (a.short ? a.name + " · " + a.short : a.name) : (a.short || a.name)); }
function addrOf(lat: number, lng: number): Promise<Addr | null> {
  const k = addrKey(lat, lng);
  const m = addrMem.get(k) ?? cacheGet<Addr>("a:" + k);
  if (m) { addrMem.set(k, m); return Promise.resolve(m); }
  const b = addrBusy.get(k); if (b) return b;
  // En fila: el servicio público pide como máximo ~1 consulta por segundo.
  const pr = (addrChain = addrChain.then(async () => {
    const r = await call<any>("GET", `/api/geocode/reverse?lat=${lat}&lng=${lng}`);
    if (!r.data?.c) await new Promise((res) => setTimeout(res, 1000));
    if (r.status !== 200 || !(r.data?.short || r.data?.name)) return null;
    const a: Addr = { short: r.data.short ?? "", name: r.data.name ?? "" }; addrMem.set(k, a); cacheSet("a:" + k, a); return a;
  }).catch(() => null).finally(() => addrBusy.delete(k))) as Promise<Addr | null>;
  addrBusy.set(k, pr); return pr;
}
function refreshAddrs() {
  const upd = (pos: { lat: number; lng: number } | null, at: "ptAddrAt" | "meAddrAt", txt: "ptAddr" | "meAddr", el: string, prefix: string) => {
    if (!pos) { S[txt] = ""; S[at] = null; return; }
    if (S[at] && haversine(S[at]!, pos) < 40) return;
    S[at] = { lat: pos.lat, lng: pos.lng };
    addrOf(pos.lat, pos.lng).then((a) => { if (!S[at] || S[at]!.lat !== pos.lat) return; S[txt] = a ? (a.short || a.name) : ""; const e = $(el); if (e) e.textContent = S[txt] ? prefix + S[txt] : ""; });
  };
  const p = S.partnerLoc;
  upd(p?.sharing && p.lat != null ? { lat: p.lat, lng: p.lng! } : null, "ptAddrAt", "ptAddr", "ptAddr", "");
  upd(S.myPos, "meAddrAt", "meAddr", "meAddr", " · ");
}
async function fillAddrs() {
  for (const el of Array.from(document.querySelectorAll<HTMLElement>("[data-paddr]"))) {
    const pl = (S.places ?? []).find((x) => x.id === el.dataset.paddr); if (!pl) continue;
    const a = await addrOf(pl.lat, pl.lng); if (a && el.isConnected) el.textContent = `${addrLabel(a)} · ${pl.radius} m`;
  }
  for (const el of Array.from(document.querySelectorAll<HTMLElement>("[data-oaddr]"))) {
    const [la, lo] = (el.dataset.oaddr ?? "").split(",").map(Number); if (!isFinite(la)) continue;
    const a = await addrOf(la, lo); if (a && el.isConnected) el.textContent = addrLabel(a);
  }
}
// Buscador de direcciones de los formularios (Nuevo lugar / Nueva salida).
function addrSearchHtml() { return `<div class="srch"><input class="field" id="addrQ" placeholder="Buscar dirección o lugar (ej: 18 de Julio 1200)" autocomplete="off" maxlength="100"><div class="srchres" id="addrRes"></div></div>`; }
let pickT = 0;
function pickAddrUpdate(lat: number, lng: number) {
  clearTimeout(pickT);
  pickT = window.setTimeout(async () => { const a = await addrOf(lat, lng); const e = $("pickAddr"); if (e) e.textContent = a ? "Dirección: " + addrLabel(a) : ""; }, 500);
}
// ---------- LÍNEA DE TIEMPO (paradas y tramos en movimiento, a partir de los puntos del recorrido) ----------
type Stop = { kind: "stop"; from: number; to: number; lat: number; lng: number };
type Move = { kind: "move"; from: number; to: number; m: number; pts?: number[][] };
type Trip = { from: number; to: number; m: number; pts: number[][] };
function buildTimeline(pts0: number[][]): (Stop | Move)[] {
  const pts = cleanTrail(pts0);
  const items: (Stop | Move)[] = []; const n = pts.length;
  const d = (a: number[], b: number[]) => haversine({ lat: a[1], lng: a[2] }, { lat: b[1], lng: b[2] });
  let i = 0, moveFrom = -1, moveM = 0;
  const flush = (toTs: number) => { if (moveFrom >= 0 && toTs - moveFrom >= 60_000) items.push({ kind: "move", from: moveFrom, to: toTs, m: moveM }); moveFrom = -1; moveM = 0; };
  while (i < n) {
    let j = i; while (j + 1 < n && d(pts[i], pts[j + 1]) <= 70) j++;
    if (j > i && pts[j][0] - pts[i][0] >= 8 * 60_000) {
      flush(pts[i][0]);
      items.push({ kind: "stop", from: pts[i][0], to: pts[j][0], lat: pts[i][1], lng: pts[i][2] });
      moveFrom = pts[j][0]; moveM = j + 1 < n ? d(pts[j], pts[j + 1]) : 0; i = j + 1;
    } else {
      if (moveFrom < 0) { moveFrom = pts[i][0]; moveM = 0; }
      if (i + 1 < n) { if (pts[i + 1][0] - pts[i][0] > TRAIL_GAP_MS) flush(pts[i][0]); else moveM += d(pts[i], pts[i + 1]); }
      i++;
    }
  }
  if (n) flush(pts[n - 1][0]);
  for (const it of items) if (it.kind === "move") it.pts = pts.filter((p) => p[0] >= it.from && p[0] <= it.to);
  return items;
}
const hhmm = (ms: number) => new Date(ms).toLocaleTimeString("es-UY", { hour: "2-digit", minute: "2-digit", hour12: false });
function durTxt(ms: number) { const m = Math.max(1, Math.round(ms / 60000)); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60 ? (m % 60) + " min" : ""}`.trim(); }
const mTxt = (m: number) => m < 1000 ? Math.round(m) + " m" : (m / 1000).toFixed(1).replace(".", ",") + " km";
// ---------- Hace cuánto está en un lugar ----------
// Camina hacia atrás por el recorrido mientras los puntos sigan dentro del radio (el del lugar guardado, o 100 m).
// Tolera hasta 2 puntos sueltos fuera (error de GPS/antenas) si duran menos de 8 min, para que un salto no reinicie el contador.
function stayInfo(who: "me" | "pt"): { since: number; over: boolean; place: Place | null } | null {
  const loc = personLoc(who); if (!loc || !S.trail) return null;
  if (who === "pt" && S.partnerLoc?.ts && Date.now() - S.partnerLoc.ts > 6 * 60000) return null; // ubicación vieja: no se afirma nada
  const pts = who === "me" ? S.trail.me : S.trail.partner; if (!pts.length) return null;
  const pl = placeAt(loc.lat, loc.lng);
  const radius = pl ? Math.max(pl.radius, 75) : 100;
  let k = -1, out = 0, reachedStart = true;
  for (let i = pts.length - 1; i >= 0; i--) {
    const inside = haversine(loc, { lat: pts[i][1], lng: pts[i][2] }) <= radius;
    if (inside) { k = i; out = 0; }
    else if (k === -1) { if (++out > 2) return null; } // el último punto ya está lejos: todavía no hay historial en este lugar
    else if (++out > 2 || pts[k][0] - pts[i][0] > 8 * 60000) { reachedStart = false; break; }
  }
  if (k < 0) return null;
  const over = reachedStart && k === 0 && Date.now() - pts[0][0] > 23 * 3600_000;
  return { since: pts[k][0], over, place: pl };
}
function stayTxt(who: "me" | "pt"): string {
  const st = stayInfo(who); if (!st) return "";
  const ms = Date.now() - st.since;
  if (ms < 5 * 60000) return "";
  return st.over ? "Ahí hace más de 24 h" : `Ahí hace ${durTxt(ms)}`;
}

// ---------- RUTA: una sola, la más rápida; el medio se elige solo por la velocidad ----------
let routeTo: { lat: number; lng: number; name: string } | null = null, routeFrom: { lat: number; lng: number } | null = null, routeTimer = 0, routeBusy = false;
function routeMode(): "foot" | "bike" | "car" {
  const k = rideKmh("me");
  if (k >= 22) return "car";
  if (k >= 12) return "bike";
  return "foot";
}
const MODE_TX = { foot: "A pie", bike: "En bici", car: "En auto o moto" };
function clearRoute() {
  routeTo = null; clearInterval(routeTimer); routeTimer = 0;
  $("rtcard")?.remove();
  const src = S.map?.getSource && S.map.getSource("route"); if (src) (src as any).setData({ type: "FeatureCollection", features: [] });
}
async function showRoute(dest: { lat: number; lng: number }, name: string) {
  const me = personLoc("me");
  if (!me) { toast("Esperando tu ubicación…"); return; }
  routeTo = { ...dest, name };
  if (S.tab !== "mapa") { S.tab = "mapa"; renderTab(); }
  else renderTab();
  for (let i = 0; i < 30 && !(S.map && S.map.isStyleLoaded()); i++) await new Promise((r) => setTimeout(r, 100));
  await drawRoute(true);
  clearInterval(routeTimer);
  routeTimer = window.setInterval(() => { const m = personLoc("me"); if (!routeTo || !m) return; if (!routeFrom || distM(m, routeFrom) > 60) void drawRoute(false); }, 20000);
}
function distM(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371000, r = Math.PI / 180, dl = (b.lat - a.lat) * r, dg = (b.lng - a.lng) * r;
  const x = Math.sin(dl / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dg / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}
async function drawRoute(fit: boolean) {
  const me = personLoc("me"); const to = routeTo; if (!me || !to || routeBusy) return;
  routeBusy = true;
  try {
    let mode = routeMode(); if (rideKmh("me") === 0 && distM(me, to) > 4000) mode = "car";
    const r = await call<any>("GET", `/api/route?fl=${me.lat}&fg=${me.lng}&tl=${to.lat}&tg=${to.lng}&mode=${mode}`);
    if (!routeTo) return;
    if (r.status !== 200 || !r.data?.coords) { fallbackRoute(to); return; }
    routeFrom = me;
    const map = S.map; if (!map) return;
    const geo = { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: r.data.coords } };
    let src = map.getSource("route") as any;
    if (!src) {
      map.addSource("route", { type: "geojson", data: geo } as any);
      map.addLayer({ id: "route-w", type: "line", source: "route", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#FFFFFF", "line-width": 9 } });
      map.addLayer({ id: "route", type: "line", source: "route", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#2F6FE4", "line-width": 5.5 } });
    } else src.setData(geo);
    const km = r.data.distance >= 1000 ? (r.data.distance / 1000).toFixed(1).replace(".", ",") + " km" : r.data.distance + " m";
    const min = Math.max(1, Math.round(r.data.duration / 60)); const tm = min >= 60 ? Math.floor(min / 60) + " h " + (min % 60) + " min" : min + " min";
    let card = $("rtcard");
    if (!card) {
      card = document.createElement("div"); card.id = "rtcard"; card.className = "spcard"; $("app")?.appendChild(card);
      card.addEventListener("click", (e) => { const k = (e.target as HTMLElement).getAttribute("data-rt"); if (k === "x") clearRoute(); else if (k === "g" && routeTo) window.open(`https://www.google.com/maps/dir/?api=1&destination=${routeTo.lat},${routeTo.lng}&travelmode=${mode === "car" ? "driving" : mode === "bike" ? "bicycling" : "walking"}`, "_blank"); });
    }
    card.innerHTML = `<div class="spt">${MODE_TX[r.data.mode as keyof typeof MODE_TX] ?? "Ruta"} · ${tm} · ${km}</div><div class="sps">Hasta ${esc(to.name)}. La ruta más rápida.</div><div class="spb"><button type="button" data-rt="x">Cerrar</button></div>`;
    if (fit) { const b = new maplibregl.LngLatBounds(r.data.coords[0], r.data.coords[0]); for (const c of r.data.coords) b.extend(c); map.fitBounds(b, { padding: { top: 120, bottom: 260, left: 40, right: 40 }, duration: 700, maxZoom: 17 }); }
  } finally { routeBusy = false; }
}
function fallbackRoute(_to: { lat: number; lng: number }) { clearRoute(); toast("No se pudo calcular la ruta. Inténtalo de nuevo en un momento."); }
function personLoc(who: "me" | "pt"): { lat: number; lng: number } | null {
  if (who === "me") return S.myPos ? { lat: S.myPos.lat, lng: S.myPos.lng } : null;
  const p = S.partnerLoc; return p?.sharing && p.lat != null ? { lat: p.lat, lng: p.lng! } : null;
}
function personOverlay() {
  const pp = S.person!; const isMe = pp.who === "me";
  const name = isMe ? "Tú" : (S.partner?.name ?? "La otra persona");
  const loc = personLoc(pp.who); const pl = loc ? placeAt(loc.lat, loc.lng) : null;
  const p = S.partnerLoc;
  const status0 = isMe ? (S.sharing ? "En vivo" : S.pausedUntil ? "En pausa" : "Sin compartir") : (p?.sharing ? updTxt(p.ts) : (p?.paused_until && p.paused_until > Date.now() ? "En pausa" : "No comparte ahora"));
  const rk = rideKmh(isMe ? "me" : "pt");
  const status = rk ? `En movimiento · ${rk} km/h` : status0;
  const dot = (isMe ? S.sharing : !!p?.sharing) ? "#4FA85B" : "#B8B29A";
  const bat = !isMe && p?.sharing && p.battery != null ? `<div class="pst"><b>${p.battery}%</b><span>Batería</span></div>` : "";
  const dist = !isMe && loc && S.myPos ? `<div class="pst"><b>${mTxt(haversine(S.myPos, loc))}</b><span>De distancia</span></div>` : "";
  const place = pl ? `<div class="pst"><b>${esc(pl.name)}</b><span>Lugar guardado</span></div>` : "";
  const route = !isMe && loc ? `<button class="tlink" data-act="person-route">Cómo llegar</button>` : "";
  const moods = isMe ? `<div class="ptit">Mi estado de ánimo</div><div class="moods">${([["", "Normal"], ["hug", "Cariñoso"], ["peek", "Curioso"], ["sleep", "Con sueño"]] as const).map(([k, l]) => `<button class="mood${(S.myMood ?? "") === k ? " on" : ""}" data-mood="${k}"><img src="icons/${myAnimal()}${k ? "_" + k : ""}.png" alt=""><span>${l}</span></button>`).join("")}</div>` : "";
  const hug = !isMe ? `<button class="opt hugbtn" data-act="send-hug"><img src="icons/${myAnimal()}_hug.png" alt="">Mandarle un abrazo</button>` : "";
  const g = S.who === "mari" ? "lista" : "listo";
  const quick = !isMe ? `<div class="ptit">Dejar un mensaje</div><div class="qrow"><input id="qmsg" class="qin" maxlength="80" placeholder="Escribe un mensaje…" autocomplete="off"><button type="button" class="qsend" data-act="send-msg">Enviar</button></div>` : "";
  return `<div class="ovl" data-act="close-person"><div class="psheet">
    <div class="phead"><div class="av" style="background:${isMe ? MEGRAD : PTGRAD}"><img class="an" src="icons/${isMe ? myAnimal() : ptAnimal()}${rk ? "_moto" : ""}.png" alt=""><span class="s" style="background:${dot}"></span></div><div><div class="pnm">${esc(name)}</div><div class="psub">${esc(status)}</div></div></div>
    <div class="pcard"><div class="pnow"><div class="pn1">${loc ? "Ahora está en" : "Sin ubicación"}</div><div class="pn2" id="pAddr">Buscando dirección…</div><div class="pn3" id="pSince"></div></div>
    ${bat || dist || place ? `<div class="pline">${[place ? esc(pl!.name) : "", p?.sharing && !isMe && p.battery != null ? p.battery + "% batería" : "", dist ? mTxt(haversine(S.myPos!, loc!)) : ""].filter(Boolean).join(" · ")}</div>` : ""}</div>
    <button class="plink" data-act="person-trail"><span>Recorrido de hoy</span><i>›</i></button>
    <div class="ptl" id="pTl" style="display:none"></div>
    ${moods}
    ${hug}
    ${quick}
    ${route}
    <button class="cancel" data-act="close-person">Cerrar</button>
  </div></div>`;
}
function paintPerson() {
  const pp = S.person; if (!pp) return;
  const a = $("pAddr"); if (a) a.textContent = pp.addr || "Buscando dirección…";
  const s = $("pSince"); if (s) s.textContent = pp.since ? (pp.over ? "Ahí hace más de 24 h" : `Ahí hace ${durTxt(Date.now() - pp.since)} · desde las ${hhmm(pp.since)}`) : "";
  const tl = $("pTl"); if (!tl) return;
  if (pp.tl === null) { tl.innerHTML = `<div class="pload">Cargando recorrido…</div>`; return; }
  if (!pp.tl.length) { tl.innerHTML = `<div class="pload">Todavía no hay paradas ni tramos en las últimas 24 h.</div>`; return; }
  tl.innerHTML = [...pp.tl].reverse().slice(0, 12).map((it) => it.kind === "stop"
    ? `<div class="tli"><div class="tld"></div><div class="tlb"><b>${esc(pp.saddr[it.from] ?? "Parada")}</b><span>${hhmm(it.from)} – ${hhmm(it.to)} · ${durTxt(it.to - it.from)}</span></div></div>`
    : `<div class="tli mv"><div class="tld"></div><div class="tlb"><b>En movimiento</b><span>${hhmm(it.from)} – ${hhmm(it.to)} · ${durTxt(it.to - it.from)} · ${mTxt(it.m)}</span></div></div>`).join("");
}
async function openPerson(who: "me" | "pt") {
  const pp = { who, addr: "", since: 0, over: false, tl: null as (Stop | Move)[] | null, saddr: {} as Record<number, string> };
  S.person = pp; renderTab();
  const loc = personLoc(who);
  if (loc) addrOf(loc.lat, loc.lng).then((a) => { if (S.person !== pp) return; pp.addr = addrLabel(a) || "Dirección no disponible"; paintPerson(); });
  else { pp.addr = who === "me" ? "Todavía no tengo tu ubicación" : "No está compartiendo su ubicación"; paintPerson(); }
  const r = await call<any>("GET", "/api/trail");
  if (S.person !== pp) return;
  if (r.status === 200) S.trail = { me: r.data?.me ?? [], partner: r.data?.partner ?? [] };
  const pts: number[][] = r.status === 200 ? ((who === "me" ? r.data?.me : r.data?.partner) ?? []) : [];
  pp.tl = buildTimeline(pts);
  { const st = stayInfo(who); if (st && Date.now() - st.since >= 5 * 60_000) { pp.since = st.since; pp.over = st.over; } }
  paintPerson();
  for (const st of pp.tl.filter((x): x is Stop => x.kind === "stop").slice(-8).reverse()) {
    if (S.person !== pp) return;
    pp.saddr[st.from] = addrLabel(await addrOf(st.lat, st.lng)) || "Parada"; paintPerson();
  }
}

// ---------- RECORRIDOS (viajes de las últimas 24 h, cada uno con su mapa) ----------
function emptyPet(text: string) { return `<div class="pload emp"><img src="icons/${myAnimal()}_sleep.png" alt=""><span>${text}</span></div>`; }
function tripsOf(pts: number[][]): Trip[] {
  return buildTimeline(pts)
    .filter((x): x is Move => x.kind === "move" && x.m >= 150 && x.to - x.from >= 2 * 60_000 && (x.pts?.length ?? 0) > 1)
    .map((x) => ({ from: x.from, to: x.to, m: x.m, pts: x.pts! })).reverse();
}
const tripLbl: Record<string, string> = {};
const ptKey = (p: number[]) => p[1].toFixed(4) + "," + p[2].toFixed(4);
async function pointLabel(p: number[]): Promise<string> {
  const k = ptKey(p); if (tripLbl[k]) return tripLbl[k];
  const pl = placeAt(p[1], p[2]);
  if (pl) return (tripLbl[k] = pl.name);
  const a = addrLabel(await addrOf(p[1], p[2]));
  if (a) tripLbl[k] = a;   // si no hubo dirección (sin internet) no se guarda, se reintenta después
  return a || "Punto del recorrido";
}
function tripsOverlay() {
  const T = S.trips!; const col = T.who === "me" ? "#3E7BC2" : "#EA5440";
  const ptName = S.partner?.name ?? "Mari";
  if (T.sel !== null && T.data) {
    const t = T.data[T.who][T.sel];
    if (t) return `<div class="tripfull" id="tripfull">
      <div id="tmap"></div>
      <button class="tback" data-act="trip-back">‹ Recorridos</button>
      <div class="tinfo"><b id="tTitle">…</b><span>${hhmm(t.from)} – ${hhmm(t.to)} · ${durTxt(t.to - t.from)} · ${mTxt(t.m)}</span></div></div>`;
  }
  const list = T.data ? T.data[T.who] : null;
  const body = list === null ? `<div class="pload">Cargando recorridos…</div>`
    : !list.length ? `${emptyPet("No hay recorridos en las últimas 24 h. Aparecen cuando hay un traslado de más de 150 m.")}`
    : list.map((t, i) => `<button class="tcardx" data-trip="${i}"><div class="tmini" data-mi="${i}"></div><div class="ttx"><b data-tl="${i}">Recorrido</b><span>${hhmm(t.from)} – ${hhmm(t.to)} · ${durTxt(t.to - t.from)} · ${mTxt(t.m)}</span></div></button>`).join("");
  return `<div class="ovl" data-act="close-trips"><div class="psheet" style="max-height:92%">
    <div class="ptit" style="font-size:20px">Recorridos</div>
    ${list && list.length ? `<div class="tsum"><div><b>${mTxt(list.reduce((a, t) => a + t.m, 0))}</b><span>Recorridos hoy</span></div><div><b>${durTxt(list.reduce((a, t) => a + (t.to - t.from), 0))}</b><span>En movimiento</span></div><div><b>${list.length}</b><span>Traslados</span></div></div>` : ""}
    <div class="segx"><button class="${T.who === "me" ? "on" : ""}" data-trips-who="me">Tú</button><button class="${T.who === "pt" ? "on" : ""}" data-trips-who="pt">${esc(ptName)}</button></div>
    <div class="tlist">${body}</div>
    <button class="cancel" data-act="close-trips">Cerrar</button>
  </div></div>`;
}
async function paintTrips() {
  const T = S.trips; if (!T || !T.data) return;
  if (T.sel !== null) {
    const t = T.data[T.who][T.sel]; if (!t) return;
    const col = T.who === "me" ? "#3E7BC2" : "#EA5440";
    const map = new maplibregl.Map({ container: "tmap", style: "https://tiles.openfreemap.org/styles/liberty", center: [t.pts[0][2], t.pts[0][1]], zoom: 14, attributionControl: { compact: true } as any });
    S.tripMap = map;
    map.on("load", () => {
      const coords = t.pts.map((p) => [p[2], p[1]]);
      map.addSource("trip", { type: "geojson", data: { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: coords } } } as any);
      map.addLayer({ id: "trip-w", type: "line", source: "trip", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#fff", "line-width": 8 } });
      map.addLayer({ id: "trip", type: "line", source: "trip", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": col, "line-width": 4.5 } });
      const dot = (c: string) => { const d = document.createElement("div"); d.style.cssText = `width:16px;height:16px;border-radius:50%;background:${c};border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.3)`; return d; };
      new maplibregl.Marker({ element: dot("#4FA85B") }).setLngLat(coords[0] as any).addTo(map);
      new maplibregl.Marker({ element: dot("#EA5440") }).setLngLat(coords[coords.length - 1] as any).addTo(map);
      void snapLine(coords, t.pts.map((p) => p[0])).then((ls) => { const src = map.getSource("trip") as any; if (ls && src) src.setData({ type: "FeatureCollection", features: ls.map((l) => ({ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: l } })) }); });
      const b = new maplibregl.LngLatBounds(coords[0] as any, coords[0] as any); coords.forEach((c) => b.extend(c as any));
      map.fitBounds(b, { padding: { top: 90, bottom: 190, left: 50, right: 50 }, maxZoom: 17, animate: false });
    });
    const [a, z] = [await pointLabel(t.pts[0]), await pointLabel(t.pts[t.pts.length - 1])];
    const el = $("tTitle"); if (el && S.trips === T && T.sel !== null) el.textContent = `${a} → ${z}`;
    return;
  }
  const list = T.data[T.who];
  const col = T.who === "me" ? "#3E7BC2" : "#EA5440";
  const io = new IntersectionObserver((ents) => {
    for (const en of ents) {
      const el = en.target as HTMLElement; const i = Number(el.dataset.mi); const t = list[i]; if (!t) continue;
      if (en.isIntersecting && !miniMaps.has(i)) {
        const m = new maplibregl.Map({ container: el, style: "https://tiles.openfreemap.org/styles/liberty", interactive: false, attributionControl: false, center: [t.pts[0][2], t.pts[0][1]], zoom: 13 });
        miniMaps.set(i, m);
        m.on("load", () => {
          const coords = t.pts.map((p) => [p[2], p[1]]);
          m.addSource("t", { type: "geojson", data: { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: coords } } } as any);
          m.addLayer({ id: "tw", type: "line", source: "t", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#fff", "line-width": 7 } });
          m.addLayer({ id: "tl", type: "line", source: "t", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": col, "line-width": 4 } });
          void snapLine(coords, t.pts.map((p) => p[0])).then((ls) => { const src = m.getSource("t") as any; if (ls && src) src.setData({ type: "FeatureCollection", features: ls.map((l) => ({ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: l } })) }); });
          const mk = (c: string, p: number[]) => { const d = document.createElement("div"); d.style.cssText = `width:13px;height:13px;border-radius:50%;background:${c};border:2.5px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.3)`; new maplibregl.Marker({ element: d }).setLngLat([p[2], p[1]]).addTo(m); };
          mk("#4FA85B", t.pts[0]); mk("#EA5440", t.pts[t.pts.length - 1]);
          const b = new maplibregl.LngLatBounds(coords[0] as any, coords[0] as any); coords.forEach((c) => b.extend(c as any));
          m.fitBounds(b, { padding: 28, maxZoom: 17, animate: false });
        });
      } else if (!en.isIntersecting && miniMaps.has(i) && Math.abs(en.boundingClientRect.top) > 1200) { try { miniMaps.get(i)!.remove(); } catch { } miniMaps.delete(i); }
    }
  }, { root: document.querySelector(".tlist"), rootMargin: "200px" });
  document.querySelectorAll(".tmini").forEach((e) => io.observe(e));
  miniIO = io;
  for (let i = 0; i < list.length; i++) {
    const t = list[i];
    const a = await pointLabel(t.pts[0]), z = await pointLabel(t.pts[t.pts.length - 1]);
    if (S.trips !== T || T.sel !== null) return;
    const el = document.querySelector(`[data-tl="${i}"]`); if (el) el.textContent = `${a} → ${z}`;
  }
}
async function openTrips(who: "me" | "pt") {
  const T = { who, sel: null as number | null, data: null as null | { me: Trip[]; pt: Trip[] } };
  S.trips = T; renderTab();
  const r = await call<any>("GET", "/api/trail");
  if (S.trips !== T) return;
  const me: number[][] = r.status === 200 ? r.data?.me ?? [] : [], pt: number[][] = r.status === 200 ? r.data?.partner ?? [] : [];
  T.data = { me: tripsOf(me), pt: tripsOf(pt) };
  renderTab();
}
const miniMaps = new Map<number, any>(); let miniIO: IntersectionObserver | null = null;
function closeTripMap() {
  if (miniIO) { miniIO.disconnect(); miniIO = null; }
  miniMaps.forEach((m) => { try { m.remove(); } catch { } }); miniMaps.clear(); if (S.tripMap) { try { S.tripMap.remove(); } catch { } S.tripMap = null; } }
// Ubicación "vieja": desde 3 min sin datos se muestra atenuada y como "Última vez hace…" para no hacerla pasar por actual.
const STALE_MS = 3 * 60_000;
// ---------- Qué está haciendo la otra persona, en una frase útil ----------
const ptHist: { lat: number; lng: number; ts: number }[] = []; let eta = { at: 0, min: 0, busy: false };
function notePt() {
  const p = S.partnerLoc; if (!p?.sharing || p.lat == null || !p.ts) return; const l = ptHist[ptHist.length - 1];
  if (l && p.ts <= l.ts) return; ptHist.push({ lat: p.lat, lng: p.lng!, ts: p.ts }); while (ptHist.length > 40 || (ptHist[0] && p.ts - ptHist[0].ts > 8 * 60000)) ptHist.shift();
  if (S.tab === "nosotros" && !document.querySelector("#stage .ovl")) { const b = document.querySelector(".petbot b"); if (b && petMood() !== "together") { const x = ptLine().main; b.textContent = `${S.partner?.name ?? "La otra persona"}: ${x.charAt(0).toLowerCase() + x.slice(1)}`; } }
}
// Minutos hasta ti si se está acercando. El GPS no sabe a dónde va: por eso el texto dice que se acerca, nunca que viene a verte.
function comingMin(): number {
  const me = personLoc("me"), n = ptHist.length; if (!me || n < 3) return 0; const z = ptHist[n - 1]; if (Date.now() - z.ts > 150_000) return 0;
  const w = ptHist.filter((h) => z.ts - h.ts <= 5 * 60000), a = w[0], dz = haversine(me, z), da = haversine(me, a), dt = (z.ts - a.ts) / 1000; if (w.length < 3 || dt < 40 || dz < 150) return 0;
  if (da - dz < Math.max(120, da * .08) || haversine(me, ptHist[n - 2]) < dz - 20) return 0;
  let path = 0; for (let i = 1; i < w.length; i++) path += haversine(w[i - 1], w[i]); if ((da - dz) / Math.max(1, path) < .45) return 0; // da vueltas o pasa de largo
  const v = Math.max(1, path / dt), m = Math.max(1, Math.round(dz * 1.3 / v / 60));
  if (Date.now() - eta.at > 75_000 && !eta.busy) { eta.busy = true; const k = v * 3.6; void call<any>("GET", `/api/route?fl=${z.lat}&fg=${z.lng}&tl=${me.lat}&tg=${me.lng}&mode=${k >= 18 ? "car" : k >= 9 ? "bike" : "foot"}`).then((r) => { eta = { at: Date.now(), min: r.status === 200 && r.data?.duration ? Math.max(1, Math.round(r.data.duration / 60)) : 0, busy: false }; const mini = document.querySelector(".mini"); if (mini) mini.innerHTML = miniHtml(); }); }
  return eta.min && Date.now() - eta.at < 90_000 ? Math.max(1, Math.round(eta.min - (Date.now() - eta.at) / 60000)) : m;
}
function sinceTx(ms: number) { const d = new Date(ms), n = new Date(); const y = new Date(n.getTime() - 86400_000); return d.toDateString() === n.toDateString() ? `desde las ${hhmm(ms)}` : d.toDateString() === y.toDateString() ? `desde ayer a las ${hhmm(ms)}` : `desde hace ${durTxt(n.getTime() - ms)}`; }
function ptLine(): { main: string; icon: string; full: boolean } {
  const p = S.partnerLoc; if (!p?.sharing || p.lat == null) return { main: "", icon: "", full: false };
  const old = !!p.ts && Date.now() - p.ts > STALE_MS, m = old ? 0 : comingMin(); if (m) return { main: m <= 4 ? `Está cerca, a unos ${m} min de ti` : `Se está acercando, ${distTo(p.lat, p.lng!).replace(/^A /, "a ")}`, icon: "", full: true };
  const rk = old ? 0 : rideKmh("pt"); if (rk) return { main: `En camino, a ${rk} km/h`, icon: "", full: true };
  const pl = placeAt(p.lat, p.lng!), st = stayInfo("pt"), long = st && Date.now() - st.since >= 5 * 60000;
  if (pl) return { main: `${old ? "Estaba en" : "En"} ${pl.name}${st?.over ? " hace más de un día" : long && !old ? " " + sinceTx(st!.since) : ""}`, icon: pl.icon, full: true };
  const h = moveHist.pt; if (!old && h && h.speed > .6 && Date.now() - h.moveTs < 90_000) return { main: "Caminando" + (S.myPos ? ", " + distTo(p.lat, p.lng!).replace(/^A /, "a ") : ""), icon: "", full: true };
  const d = S.myPos ? distTo(p.lat, p.lng!) : ""; return { main: old ? (d ? "Última vez, " + d.charAt(0).toLowerCase() + d.slice(1) : "Sin datos nuevos") : d || "Compartiendo en vivo", icon: "", full: false };
}
function miniHtml() {
  const ptName = S.partner?.name ?? "La otra persona";
  const p = S.partnerLoc;
  const sharing = !!(p?.sharing && p.lat != null);
  const ptDot = sharing ? "#4FA85B" : "#B8B29A";
  // Línea principal: DÓNDE está la otra persona (lo útil, estilo Life360).
  const st0 = ptLine(); let where = st0.main; const whereIcon = st0.icon ? `<img class="wic" src="icons/${st0.icon}.png" alt="">` : "";
  if (!sharing) {
    where = p?.paused_until && p.paused_until > Date.now() ? "Está en pausa" : "No comparte ahora";
  }
  const stay = sharing && !st0.full ? stayTxt("pt") : "";
  const stale = sharing && !!p!.ts && Date.now() - p!.ts > STALE_MS;
  const sub = sharing ? updTxt(p!.ts).replace("Última actualización", "Actualizado") : "";
  let extra = ""; if (sharing) { const c = where.search(/, (a \d|muy cerca)| desde (las|ayer|hace) /); if (c > 0) { extra = where.slice(c).replace(/^,? /, "").replace(/^./, (x) => x.toUpperCase()); where = where.slice(0, c); } }
  const ptBat = sharing && p!.battery != null ? `<div class="bat" style="color:${p!.battery <= 15 ? "#EA5440" : "#4FA85B"}">${SVG.bat}${p!.battery}%</div>` : "";
  // Tu propio estado, en una línea discreta.
  const meDot = S.sharing ? "#4FA85B" : "#B8B29A";
  const meSub = S.sharing ? (rideKmh("me") ? `En movimiento · ${rideKmh("me")} km/h` : "Estás compartiendo en vivo") : (S.pausedUntil ? "Estás en pausa" : "No estás compartiendo");
  return `<div class="mcard pt${stale ? " stale" : ""}" data-act="person-pt">
      <div class="av" style="background:${PTGRAD}">${petIcon(ptAnimal() + (sharing && rideKmh("pt") ? "_moto" : sharing && p?.mood ? "_" + p.mood : ""))}<span class="s" style="background:${ptDot}"></span></div>
      <div class="big"><div class="n">${esc(ptName)}</div><div class="where">${whereIcon}${esc(where)}</div>${extra ? `<div class="stay">${esc(extra)}</div>` : ""}${sharing ? `<div class="addr" id="ptAddr">${esc(S.ptAddr)}</div>` : ""}${stay ? `<div class="stay">${esc(stay)}</div>` : ""}${sub ? `<div class="sub">${esc(sub)}</div>` : ""}</div>
      ${ptBat}
    </div>
    <div class="meline" data-act="person-me"><span class="medot" style="background:${meDot}"></span><span>Tú · ${esc(meSub)}${S.sharing && stayTxt("me") ? " · " + esc(stayTxt("me")) : ""}<span id="meAddr">${S.meAddr ? " · " + esc(S.meAddr) : ""}</span></span></div>`;
}
function mapaScreen() {
  const xm = isXmas();
  return `<div class="screen${xm ? " xm" : ""}">
    <div id="map"></div>${xm ? `<div class="mgar${mapPhase() === "night" ? " dk" : ""}">${garland()}</div>` : ""}
    <button class="rbtn rfr" data-act="refresh-live" id="rfrbtn" aria-label="Actualizar ubicación"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 1 0-2.3 6.3M20 5v6h-6"/></svg></button>
    <button class="rbtn addpl" data-act="add-place" aria-label="Agregar un lugar">${SVG.plus}</button>
    <div class="trailinfo" id="trailinfo" style="display:none"></div>
    <div class="sheet">${xm ? `<div class="mtree" aria-hidden="true"><img src="pets/tree.png" alt=""><img class="l" src="pets/tree_l.png" alt=""></div>` : ""}<div class="grab"></div><div class="mini">${miniHtml()}</div></div>
  </div>`;
}
// Quién es qué animal: tú y la otra persona, según con qué perfil entraste.
function myAnimal() { return S.who === "mari" ? "terrier" : "leon"; }
function ptAnimal() { return S.who === "mari" ? "leon" : "terrier"; }
// Estado del animalito según lo que hace: caminando, durmiendo (de noche y quieto) o cansado (batería baja).
const moveHist: Record<string, { lat: number; lng: number; ts: number; moveTs: number; speed: number; kmh: number; ride: boolean }> = {};
const RIDE_ON = 10, RIDE_OFF = 7; // km/h: desde 10 cuenta como "en movimiento" (vehículo/bici); baja de 7 para volver a normal
function isMoving(key: string, lat: number, lng: number, ts: number): boolean {
  const h = moveHist[key];
  if (!h) { moveHist[key] = { lat, lng, ts, moveTs: 0, speed: 0, kmh: 0, ride: false, hits: 0 } as any; return false; }
  const d = haversine({ lat: h.lat, lng: h.lng }, { lat, lng });
  const dt = (ts - h.ts) / 1000;
  // Un salto entre dos fixes casi simultáneos (por ejemplo el último punto guardado y el primero del GPS al abrir la app) NO es velocidad:
  // se necesitan ≥5 s entre muestras, y el vehículo exige 2 muestras seguidas rápidas.
  if (d > 20 && dt >= 5) {
    h.speed = d / dt; h.moveTs = ts; h.lat = lat; h.lng = lng; h.ts = ts;
    const inst = h.speed * 3.6;
    if (inst < 150) { h.kmh = h.kmh ? h.kmh * 0.5 + inst * 0.5 : inst; (h as any).hits = inst >= RIDE_ON ? ((h as any).hits ?? 0) + 1 : 0; }
    h.ride = h.ride ? h.kmh >= RIDE_OFF : (h.kmh >= RIDE_ON && ((h as any).hits ?? 0) >= 2);
  } else if (d > 20 && dt < 5) {
    // Muestra demasiado pegada a la anterior: solo se actualiza la posición de referencia, sin calcular velocidad.
    h.lat = lat; h.lng = lng; h.ts = ts;
  }
  if (Date.now() - h.moveTs > 45_000) { h.ride = false; h.kmh = 0; (h as any).hits = 0; }
  return h.speed > 0.6 && Date.now() - h.moveTs < 90_000;
}
// Velocidad suavizada (km/h) si va "en movimiento" (≥10 km/h sostenido); 0 si no.
function rideKmh(key: string): number { const h = moveHist[key]; return h?.ride ? Math.round(h.kmh) : 0; }
type PetSt = "" | "walk" | "sleep" | "tired" | "ride" | "hug" | "peek";
// Prioridad: moto; luego el ánimo elegido; luego batería baja; luego caminando / de noche.
function petState(moving: boolean, battery?: number | null, ride = 0, mood?: string | null): PetSt {
  if (ride > 0) return "ride";
  if (mood === "hug" || mood === "peek" || mood === "sleep") return mood; // lo que elegiste manda sobre la batería baja
  if (battery != null && battery <= 15) return "tired";
  if (moving) return "walk";
  const hr = new Date().getHours();
  return hr >= 23 || hr < 6 ? "sleep" : "";
}
// Color del círculo en su parte baja (donde se pega la colita): interpola el degradado de 135° al 75 %.
function gradBottom(grad: string): string {
  const c = grad.match(/#[0-9a-fA-F]{6}/g); if (!c || c.length < 2) return "#EA5440";
  const h = (x: string) => [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16));
  const a = h(c[0]), b = h(c[c.length - 1]);
  return "#" + a.map((v, i) => Math.round(v * 0.25 + b[i] * 0.75).toString(16).padStart(2, "0")).join("");
}
// En Navidad las mascotas usan el dibujo con gorrito puesto en la cabeza (en la moto van con casco).
const petIcon = (n: string) => { const x = isXmas() && !n.endsWith("_moto"); return `<img class="an${x ? " xi" : ""}" src="icons/${x ? "x_" : ""}${n}.png" alt="">`; };
function markerEl(animal: string, grad: string, badge: string, ring: boolean, st: PetSt = "", kmh = 0) {
  // Cada estado tiene su dibujo y su animación: camina a saltitos, va en moto con la calle pasando, duerme con su "z".
  if (st === "sleep" || st === "tired" || st === "hug" || st === "peek") { animal = animal + "_" + st; badge = ""; }
  if (st === "ride") { animal = animal + "_moto"; badge = ""; }
  const d = document.createElement("div"); d.className = "mk" + (st === "walk" || st === "ride" || st === "sleep" ? " " + st : ""); d.style.setProperty("--pc", gradBottom(grad));
  const fx = st === "sleep" ? `<div class="zz" aria-hidden="true"><i>z</i><i>z</i><i>z</i></div>` : st === "hug" ? `<div class="mhe">${HEART}</div>` : "";
  d.innerHTML = `<div class="face" style="background:${grad}">${ring ? '<span class="ring"></span>' : ""}<span class="clip">${st === "walk" || st === "ride" ? `<span class="road"></span>` : ""}${petIcon(animal)}</span>${badge ? `<div class="badge">${badge}</div>` : ""}${fx}</div><div class="tail"></div>${st === "ride" ? `<div class="spd">${kmh} km/h</div>` : ""}`;
  return d;
}
function placeEl(icon: string, name: string, id = "") {
  const d = document.createElement("div"); d.className = "placemk"; d.style.setProperty("--pc", "#FFF4E3");
  if (id) d.addEventListener("click", (e) => { e.stopPropagation(); S.placeSheet = id; S.pmenu = null; renderTab(); });
  d.innerHTML = `<div class="plabel">${esc(name)}</div><div class="face"><img src="icons/${icon}.png" alt=""></div><div class="tail"></div>`;
  return d;
}
function initMap() {
  const el = $("map"); if (!el) return;
  if (S.map && S.mapPh !== mapPhase() && !net.off) { killMap("map"); S.mkMe = S.mkPt = null; S.placeMk = []; } // cambió la luz afuera: mapa nuevo de día, atardecer o noche
  if (S.map) { // reutilizo el mapa ya cargado
    el.replaceWith(S.map.getContainer()); S.map.resize(); drawPlaceMarkers(); refreshMarkers(false); paintTrail(false); return;
  }
  S.mapPh = mapPhase(); el.className = S.mapPh;
  const lc = S.myPos ?? { lat: -34.9078, lng: -56.1881 };
  const map = new maplibregl.Map({ container: "map", style: `https://tiles.openfreemap.org/styles/${S.mapPh === "night" ? "fiord" : "liberty"}`, center: [lc.lng, lc.lat], zoom: 13, attributionControl: false as any });
  map.addControl(new maplibregl.AttributionControl({ compact: true }), "top-left"); foldAttr(map);
  S.map = map; S.userMoved = false;
  // Si movés o hacés zoom vos, el mapa deja de reencuadrarse solo hasta que toques "Actualizar".
  for (const ev of ["dragstart", "zoomstart", "rotatestart", "pitchstart"]) map.on(ev as any, (e: any) => { if (e?.originalEvent) S.userMoved = true; });
  { // Mantener apretado un punto del mapa: nuevo lugar ahí.
    let lp: number | undefined; const clr = () => { if (lp) { clearTimeout(lp); lp = undefined; } };
    map.on("touchstart", (e: any) => { clr(); if (e.points && e.points.length > 1) return; lp = window.setTimeout(() => { lp = undefined; S.newPlacePos = { lat: e.lngLat.lat, lng: e.lngLat.lng }; S.addPlace = true; S.editPlace = null; try { navigator.vibrate?.(25); } catch { } renderTab(); }, 650); });
    for (const ev of ["touchend", "touchmove", "touchcancel", "dragstart", "zoomstart"]) map.on(ev as any, clr);
  }
  const zcls = () => { const z = map.getZoom(); const c = map.getContainer(); c.classList.toggle("mz-far", z < 14); c.classList.toggle("mz-mid", z >= 14 && z < 16); };
  map.on("zoom", zcls); map.on("load", zcls);
  map.on("style.load", () => { // sin esperar a que bajen todas las calles
    if (map.getSource("link")) return; addBuildings(map);
    for (const [k, col] of [["me", "#3E7BC2"], ["pt", "#EA5440"]] as const) {
      map.addSource("trail-" + k, { type: "geojson", data: trailGeo(k) } as any);
      map.addLayer({ id: "trail-" + k + "-w", type: "line", source: "trail-" + k, layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#FFFFFF", "line-width": 7, "line-opacity": 0.9 } });
      map.addLayer({ id: "trail-" + k, type: "line", source: "trail-" + k, layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": col, "line-width": 4 } });
    }
    const nt = S.mapPh === "night", xm = isXmas(), ln = { "line-cap": "round", "line-join": "round" } as any;
    map.addSource("link", { type: "geojson", data: lineData() } as any);
    map.addLayer({ id: "link-w", type: "line", source: "link", filter: ["==", ["geometry-type"], "LineString"], layout: ln, paint: { "line-color": "#FFFFFF", "line-width": xm ? 4 : 6, "line-opacity": nt ? .22 : xm ? .55 : .85 } } as any);
    map.addLayer({ id: "link", type: "line", source: "link", filter: ["==", ["geometry-type"], "LineString"], layout: xm ? ln : {}, paint: xm ? { "line-color": nt ? "#10152F" : "#3E4A36", "line-width": 1.6 } : { "line-color": "#EA5440", "line-width": 2.6, "line-dasharray": [1, 2.2] } } as any);
    if (xm) {
      const pt = ["==", ["geometry-type"], "Point"];
      map.addLayer({ id: "bulb-g", type: "circle", source: "link", filter: pt, paint: { "circle-color": ["get", "c"], "circle-radius": nt ? 13 : 9, "circle-blur": 1, "circle-opacity": .6, "circle-opacity-transition": { duration: 500 }, "circle-translate": [0, 4] } } as any);
      map.addLayer({ id: "bulb", type: "circle", source: "link", filter: pt, paint: { "circle-color": ["get", "c"], "circle-radius": 4.2, "circle-stroke-width": 1.2, "circle-stroke-color": "rgba(255,255,255,.75)", "circle-opacity-transition": { duration: 500 }, "circle-translate": [0, 4] } } as any);
      map.on("zoomend", () => (map.getSource("link") as any)?.setData(lineData()));
    }
    runLink();
    drawPlaceMarkers();
    refreshMarkers();
    locateOnce(); if (routeTo) void drawRoute(false);
  });
  new ResizeObserver(() => S.map && S.map.resize()).observe(el);
}
// ---- Recorrido de hoy (últimas 24 h) ----
const TRAIL_GAP_MS = 15 * 60_000; // si hay un hueco mayor (pausa, sin señal) se corta la línea
// Descarta saltos imposibles (>50 m/s ≈ 180 km/h respecto del último punto válido): son errores del GPS/antenas.
function cleanTrail(pts: number[][]): number[][] {
  const out: number[][] = [];
  for (const p of pts) {
    const l = out[out.length - 1];
    if (l) {
      const dt = Math.max(1, (p[0] - l[0]) / 1000);
      if (haversine({ lat: l[1], lng: l[2] }, { lat: p[1], lng: p[2] }) / dt > 50) continue;
    }
    out.push(p);
  }
  // Quieto con ruido de GPS: los puntos que quedan a ≤60 m del primero se colapsan en un solo punto fijo (sin zigzags).
  const res: number[][] = []; const n = out.length; let i = 0;
  const dd = (a: number[], b: number[]) => haversine({ lat: a[1], lng: a[2] }, { lat: b[1], lng: b[2] });
  while (i < n) {
    let j = i; while (j + 1 < n && dd(out[i], out[j + 1]) <= 60) j++;
    if (j > i && (j - i >= 2 || out[j][0] - out[i][0] >= 240_000)) {
      let la = 0, lo = 0; for (let k = i; k <= j; k++) { la += out[k][1]; lo += out[k][2]; }
      la /= j - i + 1; lo /= j - i + 1;
      res.push([out[i][0], la, lo], [out[j][0], la, lo]); i = j + 1;
    } else { res.push(out[i]); i++; }
  }
  return res;
}

// ---------- Recorridos pegados a las calles ----------
const snapCache = new Map<string, number[][][]>();
const snapPending = new Set<string>();
function modeOfPts(pts: number[][]): "foot" | "bike" | "car" {
  if (pts.length < 2) return "foot";
  let m = 0; for (let i = 1; i < pts.length; i++) m += haversine({ lat: pts[i - 1][1], lng: pts[i - 1][0] }, { lat: pts[i][1], lng: pts[i][0] });
  const dt = Math.max(1, (pts[pts.length - 1][2] - pts[0][2]) / 1000);
  const kmh = (m / dt) * 3.6;
  return kmh >= 22 ? "car" : kmh >= 12 ? "bike" : "foot";
}
/** Devuelve el trazo pegado a las calles (o null si el servicio no pudo). coords = [lng,lat]; ts = marcas de tiempo (ms) para elegir el medio. */
async function snapLine(coords: number[][], ts: number[]): Promise<number[][][] | null> {
  if (coords.length < 2) return null;
  const key = `${coords.length}|${coords[0]}|${coords[coords.length - 1]}`;
  const hit = snapCache.get(key); if (hit) return hit;
  const mode = modeOfPts(coords.map((c, i) => [c[0], c[1], ts[i] ?? 0]));
  const out: number[][][] = [];
  for (let i = 0; i < coords.length - 1; i += 79) {
    const chunk = coords.slice(i, Math.min(coords.length, i + 80));
    if (chunk.length < 2) break;
    const r = await call<any>("POST", "/api/match", { coords: chunk, mode });
    if (r.status === 200 && r.data?.lines?.length) out.push(...r.data.lines); else out.push(chunk);
  }
  snapCache.set(key, out); return out;
}
function trailSegs(pts0: number[][]): number[][][] {
  const pts = cleanTrail(pts0);
  const segs: number[][][] = []; let cur: number[][] = []; let lastTs = 0;
  for (const [ts, lat, lng] of pts) {
    if (cur.length && ts - lastTs > TRAIL_GAP_MS) { if (cur.length > 1) segs.push(cur); cur = []; }
    cur.push([lng, lat]); (cur as any).ts = ((cur as any).ts ?? []).concat(ts); lastTs = ts;
  }
  if (cur.length > 1) segs.push(cur);
  return segs;
}
function trailGeo(k: "me" | "pt"): any {
  const pts = S.trailOn && S.trail ? (k === "me" ? S.trail.me : S.trail.partner) : [];
  const segs = trailSegs(pts);
  const feats: any[] = [];
  for (const c of segs) {
    const key = `${c.length}|${c[0]}|${c[c.length - 1]}`;
    const sn = snapCache.get(key);
    if (sn) for (const l of sn) feats.push({ type: "Feature", geometry: { type: "LineString", coordinates: l }, properties: {} });
    else { feats.push({ type: "Feature", geometry: { type: "LineString", coordinates: c }, properties: {} }); if (c.length >= 4 && !snapPending.has(key)) { snapPending.add(key); void snapLine(c, (c as any).ts ?? []).then((r) => { snapPending.delete(key); if (r) paintTrail(false); }); } }
  }
  return { type: "FeatureCollection", features: feats };
}
function trailKm(pts: number[][]) {
  let m = 0; for (const s of trailSegs(pts)) for (let i = 1; i < s.length; i++) m += haversine({ lat: s[i - 1][1], lng: s[i - 1][0] }, { lat: s[i][1], lng: s[i][0] });
  return m;
}
function paintTrail(fit: boolean) {
  const info = $("trailinfo"); const btn = $("trailbtn");
  if (btn) btn.className = "trailbtn" + (S.trailOn ? " on" : "");
  if (S.map) for (const k of ["me", "pt"] as const) { const src = S.map.getSource && S.map.getSource("trail-" + k); if (src) (src as any).setData(trailGeo(k)); }
  if (!info) return;
  if (!S.trailOn || !S.trail) { info.style.display = "none"; return; }
  const mine = trailKm(S.trail.me), theirs = trailKm(S.trail.partner);
  const km = (m: number) => m < 1000 ? Math.round(m) + " m" : (m / 1000).toFixed(1).replace(".", ",") + " km";
  const none = !S.trail.me.length && !S.trail.partner.length;
  info.innerHTML = none ? "Todavía no hay recorrido en las últimas 24 h." : `<span class="td" style="background:#3E7BC2"></span>Tú ${km(mine)}<span class="td" style="background:#EA5440;margin-left:10px"></span>${esc(S.partnerLoc?.name ?? "Mari")} ${km(theirs)}`;
  info.style.display = "block";
  if (fit && S.map) {
    const all = [...S.trail.me, ...S.trail.partner];
    if (all.length > 1) { const b = new maplibregl.LngLatBounds([all[0][2], all[0][1]], [all[0][2], all[0][1]]); for (const p of all) b.extend([p[2], p[1]]); S.map.fitBounds(b, { padding: { top: 130, bottom: 270, left: 50, right: 50 }, maxZoom: 16, animate: true }); }
  }
}
async function toggleTrail() {
  if (S.trailOn) { S.trailOn = false; paintTrail(false); fitView(); return; }
  S.trailOn = true; const btn = $("trailbtn"); if (btn) btn.className = "trailbtn on";
  const r = await call<any>("GET", "/api/trail");
  S.trail = r.status === 200 ? { me: r.data?.me ?? [], partner: r.data?.partner ?? [] } : { me: [], partner: [] };
  paintTrail(true);
}
function drawPlaceMarkers() {
  if (!S.map) return;
  S.placeMk.forEach((m) => { try { m.remove(); } catch { } }); S.placeMk = [];
  for (const pl of S.places ?? []) {
    const m = new maplibregl.Marker({ element: placeEl(pl.icon, pl.name, pl.id), anchor: "bottom" }).setLngLat([pl.lng, pl.lat]).addTo(S.map);
    S.placeMk.push(m);
  }
}
const isXmas = () => seasonFx(new Date()).xmas;
function linkCurve() { const p = S.partnerLoc; return S.myPos && p?.sharing && p.lat != null ? hang(S.myPos, { lat: p.lat!, lng: p.lng! }) : null; }
function lineData(): any {
  const f = linkCurve(); let n = 0;
  if (f && S.map && isXmas()) { let L = 0, q = S.map.project(f(0)); for (let i = 1; i <= 10; i++) { const r = S.map.project(f(i / 10)); L += Math.hypot(r.x - q.x, r.y - q.y); q = r; } n = Math.max(3, Math.min(40, Math.round(L / 21))); }
  return hangGeo(f, n);
}
// Vida de la línea: un corazón la recorre de una mascota a la otra y, en Navidad, las lucecitas titilan (más rápido si la otra persona está viniendo).
let heartMk: any = null, linkT = 0, linkI = 0, linkS = 0;
function runLink() {
  if (linkT || calm) return; const d = document.createElement("div"); d.className = "lkh"; d.innerHTML = HEART; let last = 0;
  const step = (now: number) => {
    if (!S.map) { heartMk = null; linkT = 0; return; } linkT = requestAnimationFrame(step); if (document.hidden || S.tab !== "mapa" || now - last < 32) return; last = now;
    const f = linkCurve(), P = 5200, u = (now % P) / 2900, go = !!f && u < 1 && petMood() !== "together";
    if (go) { const e = u * u * (3 - 2 * u), t = Math.floor(now / P) % 2 && !comingMin() ? e : 1 - e; if (!heartMk || heartMk._map !== S.map) { try { heartMk?.remove(); } catch { } heartMk = new maplibregl.Marker({ element: d }).setLngLat(f!(t)).addTo(S.map); } heartMk.setLngLat(f!(t)); d.firstElementChild && ((d.firstElementChild as HTMLElement).style.transform = `scale(${Math.sin(Math.PI * u) ** .5})`); }
    d.style.visibility = go ? "" : "hidden";
    if (now - linkS > (comingMin() ? 260 : 700) && S.map.getLayer("bulb")) { linkS = now; linkI++; const o = (lo: number, hi: number) => ["match", ["%", ["+", ["get", "i"], linkI], 3], 0, lo, hi]; try { S.map.setPaintProperty("bulb", "circle-opacity", o(.45, 1)); S.map.setPaintProperty("bulb-g", "circle-opacity", o(.08, S.mapPh === "night" ? .85 : .6)); } catch { } }
  };
  linkT = requestAnimationFrame(step);
}
// Barra de distancia: las dos mascotas se acercan a medida que se acercan; a menos de 100 m se juntan.
function distBar(d: number) {
  const p = Math.min(1, Math.max(0, Math.log(Math.max(d, 100) / 100) / Math.log(50)));
  const together = d < 100;
  const w = together ? 0 : Math.round(34 + p * 96);
  return `<img class="da" src="icons/${ptAnimal()}${together ? "_hug" : ""}.png" alt=""><span class="dl${together ? " tg" : ""}" style="width:${w}px"><b>${together ? "Juntos" : (d < 1000 ? Math.round(d / 10) * 10 + " m" : (d / 1000).toFixed(1).replace(".", ",") + " km")}</b></span><img class="da" src="icons/${myAnimal()}${together ? "_hug" : ""}.png" alt="">`;
}
// Actualiza la mascota sin volver a crearla: así su animación no se corta con cada dato nuevo.
function putMk(k: "mkMe" | "mkPt", d: HTMLElement, pos: { lat: number; lng: number }, who: "me" | "pt", stale: boolean) {
  const to: [number, number] = [pos.lng, pos.lat]; const sig = d.innerHTML.replace(/\d+ km\/h/, "") + d.className;
  if (!S[k]) {
    d.dataset.sig = sig; d.classList.toggle("stale", stale); d.style.cursor = "pointer"; d.addEventListener("click", (ev) => { ev.stopPropagation(); openPerson(who); });
    S[k] = new maplibregl.Marker({ element: d, anchor: "bottom" }).setLngLat(to).addTo(S.map); return;
  }
  const el: HTMLElement = S[k].getElement(), old = S[k].getLngLat();
  if (el.dataset.sig !== sig) { el.dataset.sig = sig; el.innerHTML = d.innerHTML; for (const c of ["walk", "ride", "sleep"]) el.classList.toggle(c, d.classList.contains(c)); el.style.setProperty("--pc", d.style.getPropertyValue("--pc")); }
  else { const a = el.querySelector(".spd"), b = d.querySelector(".spd"); if (a && b) a.textContent = b.textContent; }
  el.classList.toggle("stale", stale);
  if (!glide(S[k], old, to)) S[k].setLngLat(to);
}
function refreshMarkers(fit = true) {
  if (!S.map || !S.map.getContainer()) return;
  if (S.myPos) {
    const grad = S.sharing ? MEGRAD : MEGRAD_OFF;
    const badge = S.sharing ? SVG.locArrow : SVG.pause;
    putMk("mkMe", markerEl(myAnimal(), grad, badge, false, S.sharing ? petState(isMoving("me", S.myPos.lat, S.myPos.lng, Date.now()), null, rideKmh("me"), S.myMood) : "", rideKmh("me")), S.myPos, "me", false);
  }
  const p = S.partnerLoc;
  if (p?.sharing && p.lat != null) {
    putMk("mkPt", markerEl(ptAnimal(), PTGRAD, SVG.check, true, petState(isMoving("pt", p.lat!, p.lng!, p.ts ?? Date.now()), p.battery, rideKmh("pt"), p.mood), rideKmh("pt")), { lat: p.lat!, lng: p.lng! }, "pt", !!p.ts && Date.now() - p.ts > STALE_MS);
  } else if (S.mkPt) { try { S.mkPt.remove(); } catch { } S.mkPt = null; }
  const src = S.map.getSource && S.map.getSource("link"); if (src) (src as any).setData(lineData());
  const dc = $("distchip");
  if (dc) { if (S.myPos && p?.sharing && p.lat != null) { dc.innerHTML = distBar(haversine(S.myPos, { lat: p.lat!, lng: p.lng! })); dc.style.display = "flex"; } else dc.style.display = "none"; }
  const nc = $("notechip"); if (nc) nc.style.display = S.myPos ? "block" : "none";
  const mini = document.querySelector(".mini"); if (mini) mini.innerHTML = miniHtml();
  refreshAddrs();
  if (fit && !S.userMoved) fitView();
  antLine(); meetFx();
}
const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
// Los puntos de la línea avanzan hacia ti solo mientras la otra persona se está acercando.
const ANT = [[0, 1.6, 1.6], [.4, 1.6, 1.2], [.8, 1.6, .8], [1.2, 1.6, .4], [0, 0, 1.6, 1.6], [0, .4, 1.6, 1.2], [0, .8, 1.6, .8], [0, 1.2, 1.6, .4]];
let antT = 0, antI = 0;
function antLine() {
  const on = !calm && !isXmas() && comingMin() > 0; if (!on) { if (antT) { clearInterval(antT); antT = 0; try { if (!isXmas()) S.map?.setPaintProperty("link", "line-dasharray", [1, 2.2]); } catch { } } return; }
  if (antT) return; antT = window.setInterval(() => { if (document.hidden || S.tab !== "mapa" || !S.map?.getLayer?.("link")) return; if (!comingMin()) { antLine(); return; } antI = (antI + ANT.length - 1) % ANT.length; try { S.map.setPaintProperty("link", "line-dasharray", ANT[antI]); } catch { } }, 90);
}
// Al encontrarse, las dos mascotas saltan una vez y salen corazones.
let wasTg: boolean | null = null;
function meetFx() {
  const tg = petMood() === "together"; if (wasTg === false && tg && S.mkMe && S.mkPt) {
    for (const k of ["mkMe", "mkPt"] as const) { const el: HTMLElement = S[k].getElement(); el.classList.add("meet"); const h = document.createElement("div"); h.className = "meeth"; h.innerHTML = Array.from({ length: 5 }, (_, i) => `<i style="--x:${(i - 2) * 16}px;--d:${i * .09}s">${HEART}</i>`).join(""); el.append(h); setTimeout(() => { el.classList.remove("meet"); h.remove(); }, 2600); } try { navigator.vibrate?.([25, 40, 45]); } catch { } }
  wasTg = tg;
}
// Movimiento suave: en vez de saltar, el marcador se desliza desde su posición anterior (entre 3 m y 2 km) en ~0,8 s.
function glide(mk: any, from: { lng: number; lat: number } | null, to: [number, number]): boolean {
  if (!from) return false;
  const dx = (to[0] - from.lng) * 111320 * Math.cos(to[1] * Math.PI / 180), dy = (to[1] - from.lat) * 110540;
  const d = Math.hypot(dx, dy); if (d < 3 || d > 2000) return false;
  const id = (mk._gl = (mk._gl ?? 0) + 1), t0 = performance.now(), DUR = 1600;
  const step = (now: number) => {
    if (mk._gl !== id) return; const k = Math.min(1, (now - t0) / DUR), e = 1 - Math.pow(1 - k, 3);
    try { mk.setLngLat([from.lng + (to[0] - from.lng) * e, from.lat + (to[1] - from.lat) * e]); } catch { return; }
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step); return true;
}
function fitView() {
  if (!S.map) return;
  const p = S.partnerLoc;
  if (S.myPos && p?.sharing && p.lat != null) {
    const b = new maplibregl.LngLatBounds([S.myPos.lng, S.myPos.lat], [S.myPos.lng, S.myPos.lat]); b.extend([p.lng!, p.lat!]);
    S.map.fitBounds(b, { padding: { top: 200, bottom: 260, left: 70, right: 70 }, maxZoom: 16, animate: false });
  } else if (S.myPos) S.map.easeTo({ center: [S.myPos.lng, S.myPos.lat - 0.004], zoom: 15, duration: 0 });
}
function locateOnce() {
  if (!("geolocation" in navigator)) return;
  navigator.geolocation.getCurrentPosition(
    (pos) => onOwnPoint({ lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: pos.coords.accuracy }),
    () => { }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 },
  );
}
// Ubicación propia en vivo: GPS directo mientras la app está abierta + refresco completo al volver o al tocar "Actualizar".
let ownWatch: number | null = null; let ownAt = 0;
function startOwnWatch() {
  if (ownWatch != null || !("geolocation" in navigator)) return;
  ownWatch = navigator.geolocation.watchPosition((pos) => {
    // Ruido del GPS (sobre todo bajo techo): se ignoran fixes imprecisos y movimientos más chicos que el propio error del fix.
    const acc = pos.coords.accuracy, np = { lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: acc };
    if (acc > 50 && S.myPos) return;
    if (S.myPos && Date.now() - ownAt < 45_000 && haversine(S.myPos, np) < Math.max(15, acc * 0.9)) return;
    ownAt = Date.now();
    onOwnPoint(np);
  }, () => { }, { enableHighAccuracy: true, maximumAge: 2000, timeout: 20000 });
}
function stopOwnWatch() { if (ownWatch != null) { navigator.geolocation.clearWatch(ownWatch); ownWatch = null; } }
let refreshing = false;
async function refreshLive(manual = false) {
  if (!S.me || refreshing) return; refreshing = true;
  const btn = $("rfrbtn"); if (btn) { btn.textContent = "…"; btn.setAttribute("disabled", ""); }
  try {
    net.off = false;
    stopOwnWatch(); startOwnWatch();
    if (S.sharing) startSharing((m) => toast(m), onOwnPoint).catch(() => { });
    if (!S.sock) connectWs();
    await Promise.race([
      new Promise<void>((ok) => navigator.geolocation?.getCurrentPosition((p) => { ownAt = Date.now(); onOwnPoint({ lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy }); if (S.map && S.myPos) S.map.easeTo({ center: [p.coords.longitude, p.coords.latitude], duration: 400 }); ok(); }, () => ok(), { enableHighAccuracy: true, maximumAge: 0, timeout: 8000 }) ?? ok()),
      new Promise<void>((ok) => setTimeout(ok, 9000)),
    ]);
    if (manual) { S.userMoved = false; fitView(); }
    trailAt = 0; await tick();
    if (manual) toast("Ubicación actualizada");
  } finally { refreshing = false; const b = $("rfrbtn"); if (b) { b.textContent = "↻"; b.removeAttribute("disabled"); } }
}
if (Capacitor.isNativePlatform()) CapApp.addListener("appStateChange", (st) => { if (st.isActive) { refreshLive(false); loadInbox(false); if (S.view === "app") loadSnaps(); } else stopOwnWatch(); });
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") refreshLive(false); });
let ownDrawAt = 0; let ownDrawPos: { lat: number; lng: number } | null = null;
function onOwnPoint(p: { lat: number; lng: number; accuracy: number }) {
  const prev = ownDrawPos; S.myPos = p;
  if (prev && Date.now() - ownDrawAt < 4000 && haversine(prev, p) < 4) return;
  ownDrawAt = Date.now(); ownDrawPos = { lat: p.lat, lng: p.lng };
  if (S.tab === "mapa" && S.map) refreshMarkers();
}

// ---------- realtime ----------
async function tick() {
  const r = await call<any>("GET", "/api/partner/location");
  if (r.status !== 200) return;
  const d = r.data;
  S.partnerLoc = d?.sharing ? { sharing: true, lat: d.lat, lng: d.lng, battery: d.battery, ts: d.ts, name: d.name, mood: d.mood ?? null } : { sharing: false, name: d?.name, paused_until: d?.paused_until ?? null };
  cacheSet("ploc", S.partnerLoc); notePt();
  if (S.tab === "mapa" && S.map) { if (S.mapPh !== mapPhase() && !net.off && !document.querySelector("#stage .ovl")) renderTab(); else refreshMarkers(); }
  // El recorrido (24 h) se refresca cada ~4 min para calcular "hace cuánto está ahí".
  if (Date.now() - trailAt > 240_000) {
    trailAt = Date.now();
    const t = await call<any>("GET", "/api/trail");
    if (t.status === 200) { S.trail = { me: t.data?.me ?? [], partner: t.data?.partner ?? [] }; const mini = document.querySelector(".mini"); if (mini && S.tab === "mapa") mini.innerHTML = miniHtml(); }
  }
}
let trailAt = 0;
let hugAt = 0;
function connectWs() {
  const t = getToken(); if (!t) return;
  try {
    const sock = new WebSocket(API.replace(/^http/, "ws") + "/ws", ["pareja", t]); S.sock = sock;
    sock.onmessage = (e) => {
      const m = JSON.parse(String(e.data));
      if (m.type === "mood") { S.partnerMood = m.mood ?? null; if (S.partnerLoc) S.partnerLoc = { ...S.partnerLoc, mood: S.partnerMood }; if (S.tab === "mapa") { if (S.map) refreshMarkers(false); bgRender(); } }
      else if (m.type === "loc") { S.partnerLoc = { sharing: true, lat: m.lat, lng: m.lng, battery: m.battery, ts: m.ts, name: S.partner?.name, mood: S.partnerLoc?.mood ?? S.partnerMood }; cacheSet("ploc", S.partnerLoc); notePt(); if (S.tab === "mapa" && S.map) refreshMarkers(); }
      else if (m.type === "stopped") { S.partnerLoc = { sharing: false, name: S.partner?.name }; cacheSet("ploc", S.partnerLoc); if (S.tab === "mapa" && S.map) refreshMarkers(); toast(`${S.partner?.name ?? "La otra persona"} dejó de compartir su ubicación`, ptAnimal() + "_sleep"); }
      else if (m.type === "arrival") toast(`${S.partner?.name ?? "La otra persona"} llegó a ${m.place}`, ptAnimal() + "_peek");
      else if (m.type === "msg") { loadInbox(S.inbox, "chat"); celebrate(`${m.from ?? S.partner?.name ?? "Alguien"}: ${m.text}`, undefined, ptAnimal()); }
      else if (m.type === "nudge") { loadInbox(S.inbox, "chat"); hugFx(`${m.from ?? S.partner?.name ?? "Alguien"} te mandó un abrazo`); }
      else if (m.type === "snap") { loadSnaps(); toast(`${m.from ?? S.partner?.name ?? "Alguien"} te mandó una foto`, ptAnimal() + "_cam"); try { navigator.vibrate?.(30); } catch { } }
      else if (m.type === "snapseen") loadSnaps();
      else if (m.type === "snapreact") { loadSnaps(); toast(`${m.from ?? S.partner?.name ?? "Alguien"} reaccionó ${m.e} a tu foto`, ptAnimal()); }
      else if (m.type === "departure") toast(`${S.partner?.name ?? "La otra persona"} salió de ${m.place}`, ptAnimal());
    };
    sock.onclose = () => { S.sock = null; S.retry = window.setTimeout(connectWs, 5000); };
  } catch { }
}
function teardown() {
  stopOwnWatch();
  clearInterval(S.poll); clearTimeout(S.retry);
  if (S.sock) { S.sock.onclose = null; try { S.sock.close(); } catch { } S.sock = null; }
}

// ---------- LUGARES ----------
async function loadPlaces() {
  const r = await call<any>("GET", "/api/places");
  if (r.status === 200) { const nv = r.data.places ?? []; const same = JSON.stringify(nv) === JSON.stringify(S.places); S.places = nv; cacheSet("places", S.places); if (same) return; if (S.tab === "mapa" && S.map) drawPlaceMarkers(); else if (S.placesList || S.placeSheet) renderTab(); }
}
// Estado vacío amistoso con una ilustración temática del animal del usuario.
// kind: "pin" (Lugares), "cam" (Salidas) o "juntos" (Nosotros, los dos).
function emptyState(kind: "pin" | "cam" | "juntos", title: string, sub: string) {
  const animal = S.who === "mari" ? "terrier" : "leon";
  const img = kind === "juntos" ? "juntos" : `${animal}_${kind}`;
  if (kind === "juntos") return `<div class="empty empty-j"><div class="empty-an empty-juntos"><img src="icons/juntos.png" alt=""></div></div>`;
  return `<div class="empty"><div class="empty-an empty-${kind}"><img src="icons/${img}.png" alt=""></div><div class="empty-t">${esc(title)}</div><div class="empty-s">${esc(sub)}</div></div>`;
}
// Pantalla vacía con la mascota de cada uno.
function petEmpty(pose: string, title: string, sub: string) {
  return `<div class="pem"><div class="pemi"><img src="icons/${myAnimal()}_${pose}.png" alt=""></div><b>${esc(title)}</b><span>${esc(sub)}</span></div>`;
}
function scrHead(title: string, sub: string) {
  return `<div class="scrh"><div class="scrh-t">${esc(title)}</div><div class="scrh-s">${esc(sub)}</div></div>`;
}

// ---------- FECHAS (calendario) ----------
const DATE_ICONS = ["🎂", "💗", "✈️", "🎓", "⭐", "🎆", "🍽️", "🎁", "🏖️", "🎵"];
const REMINDS: [number | null, string][] = [[null, "Sin aviso"], [0, "A la hora"], [15, "15 min antes"], [60, "1 hora antes"], [180, "3 horas antes"], [1440, "1 día antes"]];
const MESES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const isoOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const parseIso = (s: string) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
async function loadDates() {
  const r = await call<any>("GET", "/api/dates");
  if (r.status === 200) { const nv = r.data.dates ?? []; const same = JSON.stringify(nv) === JSON.stringify(S.dates); S.dates = nv; cacheSet("dates", nv); if (!same && (S.tab === "fechas" || S.tab === "nosotros") && !S.dateForm) bgRender(); dayParty(); }
}
// ¿Cae la fecha en ese día (considerando repetición anual)?
function dateHits(d: DateItem, iso: string) {
  if (d.date === iso) return true;
  return !!d.repeat && d.date.slice(5) === iso.slice(5) && iso > d.date;
}
// Próxima ocurrencia (día local) desde hoy.
function nextOccur(d: DateItem): Date | null {
  const today = parseIso(isoOf(new Date())); const base = parseIso(d.date);
  if (!d.repeat) return base >= today ? base : null;
  let o = new Date(today.getFullYear(), base.getMonth(), base.getDate());
  if (o < today) o = new Date(today.getFullYear() + 1, base.getMonth(), base.getDate());
  return o;
}
const daysTo = (o: Date) => Math.round((o.getTime() - parseIso(isoOf(new Date())).getTime()) / 86400000);
const daysTxt = (n: number) => (n === 0 ? "Hoy" : n === 1 ? "Mañana" : n + " días");
const fmtDayF = (o: Date) => `${DIAS[o.getDay()].slice(0, 3).replace(/^./, (c) => c.toUpperCase())} ${o.getDate()} ${MESES[o.getMonth()].slice(0, 3).toLowerCase()}`;
function fechasScreen() {
  const head = `<div class="mhead"><div class="scrh-t">Fechas</div></div>`;
  const all = S.dates ?? [];
  const ups = all.map((d) => ({ d, o: nextOccur(d) })).filter((x) => x.o).sort((a, b) => a.o!.getTime() - b.o!.getTime()) as { d: DateItem; o: Date }[];
  const nx = ups[0];
  const nextCard = nx ? nextDateCard(nx.d, nx.o) : S.dates !== null ? `<div class="dhero empty0"><div class="dhx">${petsStill()}</div><div class="dht"><b>¿Qué viene?</b><span>Agrega un cumpleaños, un viaje o esa cena pendiente.</span></div></div>` : "";
  // Calendario del mes (semana desde lunes)
  const first = new Date(S.calY, S.calM, 1); const lead = (first.getDay() + 6) % 7; const nd = new Date(S.calY, S.calM + 1, 0).getDate();
  const todayIso = isoOf(new Date());
  let cells = '<i></i>'.repeat(lead);
  for (let day = 1; day <= nd; day++) {
    const iso = `${S.calY}-${String(S.calM + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    const ev = all.filter((d) => dateHits(d, iso));
    cells += `<button class="dc${iso === todayIso ? " today" : ""}${iso === S.calSel ? " sel" : ""}${ev.length ? " has" : ""}" data-cal="${iso}"><span>${day}</span>${ev.length ? `<b>${dIcon(ev[0].icon)}</b>` : ""}</button>`;
  }
  const cal = `<div class="calcard"><div class="calh"><button class="calnav" data-act="cal-prev">‹</button><b>${MESES[S.calM]} ${S.calY}</b><button class="calnav" data-act="cal-next">›</button></div>
    <div class="calwd"><i>L</i><i>M</i><i>X</i><i>J</i><i>V</i><i>S</i><i>D</i></div><div class="calg">${cells}</div></div>`;
  const row = (d: DateItem, o: Date | null, sub: string) => `<button class="card drow" data-edit-date="${d.id}"><div class="dic">${dIcon(d.icon)}</div><div class="big"><div class="n">${esc(d.title)}</div><div class="m">${sub}</div></div>${o ? `<span class="dcnt">${daysTxt(daysTo(o))}</span>` : ""}</button>`;
  let list = "";
  if (S.calSel) {
    const dt = parseIso(S.calSel); const ev = all.filter((d) => dateHits(d, S.calSel!));
    const outs = (S.outings ?? []).filter((o) => isoOf(new Date(o.taken_at)) === S.calSel);
    list = `<div class="dlt">${DIAS[dt.getDay()]} ${dt.getDate()} de ${MESES[dt.getMonth()].toLowerCase()}</div>` +
      ev.map((d) => row(d, nextOccur(d), `${d.time ?? "Todo el día"}${d.repeat ? " · cada año" : ""}${d.remind_min != null ? " · aviso " + (REMINDS.find((r) => r[0] === d.remind_min)?.[1] ?? "").toLowerCase() : ""}`)).join("") +
      outs.map((o) => `<div class="card drow" style="background:#FFF4EA"><div class="dic">${ICON(myAnimal() + "_cam")}</div><div class="big"><div class="n">${esc(o.title)}</div><div class="m">Momento de ese día · ${o.photo_count} fotos</div></div></div>`).join("") +
      (!ev.length && !outs.length ? `<div class="dempty">No hay nada este día.</div>` : "") +
      `<button class="addbtn" data-act="add-date">${SVG.plus} Agregar fecha este día</button>`;
  } else if (ups.length) {
    const F: [typeof S.dateF, string, (d: DateItem) => boolean][] = [["todas", "Todas", () => true], ["cumple", "Cumpleaños", (d) => d.icon === "🎂"], ["nuestras", "Nuestras", ours], ["otras", "Otras", (d) => d.icon !== "🎂" && !ours(d)]];
    const n = (f: (d: DateItem) => boolean) => ups.filter((x) => f(x.d)).length, sel = F.find((x) => x[0] === S.dateF)!, l = ups.filter((x) => sel[2](x.d));
    list = `<div class="dfs">${F.map(([k, t, f]) => `<button class="rchip${k === S.dateF ? " s" : ""}" data-datef="${k}">${t}<em>${n(f)}</em></button>`).join("")}</div>`; let mo = "";
    for (const { d, o } of l) { const k = `${MESES[o.getMonth()]}${o.getFullYear() === new Date().getFullYear() ? "" : " " + o.getFullYear()}`; if (k !== mo) { mo = k; list += `<div class="dlt">${k}</div>`; } list += row(d, o, `${fmtDayF(o)}${d.time ? " · " + d.time : ""}${d.repeat ? " · cada año" : ""}`); }
    if (!l.length) list += `<div class="dempty">${S.dateF === "nuestras" ? "Marca una fecha con el corazón y aparece aquí." : "No hay fechas de este tipo."}</div>`;
  }
  return `<div class="screen scroll">${head}${nextCard}${cal}<div class="dlist">${list}</div><div style="height:90px"></div><button class="dfab" data-act="add-date" aria-label="Nueva fecha">+</button></div>`;
}
// Próxima fecha: cuenta regresiva grande con su dibujo.
function nextDateCard(d: DateItem, o: Date) {
  const n = daysTo(o);
  const big = n === 0 ? "¡Es hoy!" : n === 1 ? "Mañana" : String(n);
  return `<button class="dhero${n === 0 ? " today" : ""}" data-act="${n === 0 && ours(d) ? "party" : "date-open"}" data-id="${d.id}"><div class="dht"><span>${n > 1 ? "Faltan" : n === 1 ? "Ya casi" : "Llegó el día"}</span><div class="dhn${n > 1 ? "" : " w"}">${big}${n > 1 ? `<small>días</small>` : ""}</div><b>${esc(d.title)}</b><span>${fmtDayF(o)}${d.time ? " · " + d.time : ""}</span></div><div class="dhi">${dIcon(d.icon)}</div></button>`;
}
// El calendario es de uso general (cumpleaños de otra gente, trámites…): solo lo marcado con el corazón es de ustedes dos.
const ours = (d: DateItem) => d.icon === "💗";
const petsStill = () => `<img src="pets/leon.png" alt=""><img src="pets/terrier.png" alt="">`;
// El día de la fecha: festejo a pantalla completa, una sola vez por fecha (se puede repetir tocando la tarjeta).
function dayParty(force?: string) {
  const iso = isoOf(new Date()); if (S.view !== "app" || $("party")) return;
  const d = (S.dates ?? []).find((x) => (force ? x.id === force : ours(x) && dateHits(x, iso) && !localStorage.getItem(`near_party_${x.id}_${iso}`))); if (!d) return;
  if (!force && document.querySelector("#stage .ovl,#stage .viewer")) return;
  localStorage.setItem(`near_party_${d.id}_${iso}`, "1");
  const cols = ["#EA5440", "#FFC23E", "#4FA85B", "#6FB1E8", "#F7A6C1"];
  const conf = Array.from({ length: 46 }, (_, i) => `<i style="left:${(i * 41 + 7) % 100}%;background:${cols[i % 5]};animation-delay:${((i * 37) % 30) / 10}s;animation-duration:${2.8 + ((i * 13) % 20) / 10}s;--r:${(i * 97) % 360}deg"></i>`).join("");
  const el = document.createElement("div"); el.id = "party"; el.className = "party";
  el.innerHTML = `<div class="pconf" aria-hidden="true">${conf}</div><div class="pin1">${dIcon(d.icon)}<span>Hoy es el día</span><b>${esc(d.title)}</b></div><div class="ppets"><img src="pets/leon_cel.png" alt=""><img src="pets/terrier_cel.png" alt=""></div><button class="opt">A festejar</button>`;
  el.querySelector("button")!.addEventListener("click", () => { el.classList.add("out"); setTimeout(() => el.remove(), 260); });
  root.appendChild(el); try { navigator.vibrate?.([20, 60, 20]); } catch { }
}
function syncDateForm() {
  const f = S.dateForm; if (!f) return;
  const g = (id: string) => ($(id) as HTMLInputElement | null)?.value;
  const t = g("dfName"); if (t !== undefined) f.title = t;
  const d = g("dfDate"); if (d) f.date = d;
  const tm = g("dfTime"); if (tm) f.time = tm;
}
function dateFormOverlay() {
  const f = S.dateForm!;
  const icons = DATE_ICONS.map((k) => `<button class="demo${k === f.icon ? " s" : ""}" data-df-icon="${k}">${dIcon(k)}</button>`).join("");
  const rem = REMINDS.map(([v, l]) => `<button class="rchip${f.remind === v ? " s" : ""}" data-df-remind="${v ?? ""}">${v === 0 && !f.withTime ? "Ese día 9:00" : v === 1440 && !f.withTime ? "Día antes 9:00" : l}</button>`).join("");
  return `<div class="ovl" data-act="close-date-form"><div class="psheet fixfoot"><div class="psbody">
    <div style="font-size:19px;font-weight:800">${f.id ? "Editar fecha" : "Nueva fecha"}</div>
    <input class="field" id="dfName" placeholder="Nombre (Cumpleaños, Viaje, Cena…)" maxlength="40" value="${esc(f.title)}">
    <div class="demos">${icons}</div>
    ${f.icon === "💗" ? `<div class="offn">Con el corazón, esta fecha también aparece en Nosotros y ese día se festeja.</div>` : ""}
    <div class="dfrow"><span>Fecha</span><input class="field" id="dfDate" type="date" value="${f.date}"></div>
    <div class="setrow" data-act="df-time"><div style="font-weight:800;font-size:15px">Poner hora <span style="font-weight:600;font-size:12.5px;color:#8A8065">(opcional)</span></div><div class="sw${f.withTime ? " on" : ""}"><i></i></div></div>
    ${f.withTime ? `<div class="dfrow"><span>Hora</span><input class="field" id="dfTime" type="time" value="${f.time}"></div>` : ""}
    <div class="setrow" data-act="df-repeat"><div style="font-weight:800;font-size:15px">Se repite cada año</div><div class="sw${f.repeat ? " on" : ""}"><i></i></div></div>
    <div style="font-size:13px;font-weight:800;color:#8A8065;margin:2px 2px -4px">Avisarnos</div>
    <div class="rchips">${rem}</div>
    <div class="amsg" style="text-align:left;color:#EA5440">${f.msg ?? ""}</div>
    ${f.id ? `<button class="cancel" data-act="del-date" style="color:#EA5440">Eliminar fecha</button>` : ""}
    </div><div class="psfoot"><button class="cancel" data-act="close-date-form">Cancelar</button><button class="opt" data-act="save-date">${f.id ? "Guardar cambios" : "Guardar fecha"}</button></div>
  </div></div>`;
}
async function saveDate() {
  syncDateForm(); const f = S.dateForm; if (!f) return;
  if (!f.title.trim()) { f.msg = "Pon un nombre."; renderTab(); return; }
  if (!f.date) { f.msg = "Elige la fecha."; renderTab(); return; }
  const body = { title: f.title.trim(), icon: f.icon, date: f.date, time: f.withTime ? f.time : null, repeat: f.repeat, remind_min: f.remind, tz: new Date().getTimezoneOffset() };
  f.msg = "Guardando…"; renderTab();
  const r = f.id ? await call<any>("PUT", "/api/dates/" + f.id, body) : await call<any>("POST", "/api/dates", body);
  if (r.status === 200) { const d = parseIso(f.date); S.calY = d.getFullYear(); S.calM = d.getMonth(); S.calSel = f.date; S.dateForm = null; await loadDates(); renderTab(); celebrate("Fecha guardada"); }
  else { f.msg = r.data?.error ?? "No se pudo guardar."; renderTab(); }
}
async function delDate() {
  const f = S.dateForm; if (!f?.id) return;
  const r = await call<any>("DELETE", "/api/dates/" + f.id);
  if (r.status === 200) { S.dateForm = null; await loadDates(); renderTab(); } else { f.msg = "No se pudo eliminar."; renderTab(); }
}

function pmenuHtml(id: string, inline = false) {
  return `<button class="pmore" data-act="pmenu" data-pm="${id}" aria-label="Más opciones">${SVG.dots}</button>` +
    (S.pmenu === id && !inline ? `<div class="pmenu"><button data-edit-place="${id}">Editar</button><button class="red" data-del-place="${id}">Eliminar</button></div>` : "");
}
function placeSheetOverlay() {
  const p = (S.places ?? []).find((x) => x.id === S.placeSheet); if (!p) return "";
  return `<div class="ovl" data-act="close-place-sheet"><div class="psheet">
    <div class="lugar up" style="padding:0;position:relative"><div class="ic">${ICON(p.icon)}</div><div class="big" style="flex:1;min-width:0"><div class="n" style="font-size:18px;font-weight:800">${esc(p.name)}</div><div class="m" data-paddr="${p.id}" style="font-size:12.5px;color:#8A8065">Avisa al llegar · ${p.radius} m</div></div>${pmenuHtml(p.id, true)}</div>
    <button class="opt" data-edit-place="${p.id}">Editar lugar</button>
    ${S.pmenu === p.id ? `<button class="cancel" data-del-place="${p.id}" style="color:#EA5440">Eliminar lugar</button>` : ""}
    <button class="cancel" data-act="close-place-sheet">Cerrar</button>
  </div></div>`;
}
function placesListOverlay() {
  const pl = S.places ?? [];
  const rows = pl.length ? pl.map((p) => `<div class="card lugar" data-edit-place="${p.id}" style="position:relative"><div class="ic">${ICON(p.icon)}</div><div class="big" style="flex:1;min-width:0"><div class="n">${esc(p.name)}</div><div class="m" data-paddr="${p.id}">Avisa al llegar · ${p.radius} m</div></div>${pmenuHtml(p.id)}</div>`).join("")
    : `<div style="font-size:13.5px;color:#8A8065;padding:8px 2px">Todavía no hay lugares. Usa “+ Lugar” en el mapa, o mantén apretado un punto del mapa.</div>`;
  return `<div class="ovl" data-act="close-places"><div class="psheet full" style="max-height:80vh;overflow:auto">
    <div style="font-size:19px;font-weight:800">Mis lugares</div>
    <div style="font-size:13.5px;color:#8A8065;line-height:1.4">Avisamos cuando ${esc(S.partner?.name ?? "la otra persona")} llega o sale de estos lugares.</div>
    ${rows}
    <button class="opt" data-act="add-place">${SVG.plus} Agregar un lugar</button>
    <button class="cancel" data-act="close-places">Cerrar</button>
  </div></div>`;
}
function addPlaceOverlay() {
  const ed = S.editPlace;
  const sel = ed ? ed.icon : S.newIcon;
  const grid = PLACE_ICONS.map((k) => `<button class="iconopt${k === sel ? " sel" : ""}" data-pick-icon="${k}"><img src="icons/${k}.png" alt=""></button>`).join("");
  const closeAct = ed ? "close-edit-place" : "close-add-place";
  return `<div class="ovl" data-act="${closeAct}"><div class="psheet fixfoot"><div class="psbody">
    <div style="font-size:19px;font-weight:800">${ed ? "Editar lugar" : "Nuevo lugar"}</div>
    <div style="font-size:13.5px;color:#8A8065;line-height:1.4">${ed ? "Cambia el nombre, el ícono o mueve el punto en el mapa." : "Pon un nombre, elige un ícono y ajusta el punto en el mapa (puedes marcar un lugar donde no estás)."}</div>
    <input class="field" id="placeName" placeholder="Nombre (Casa, Iglesia, Trabajo…)" maxlength="40" value="${ed ? esc(ed.name) : ""}">
    <div class="iconpick">${grid}</div>
    ${addrSearchHtml()}
    <div style="font-size:13px;color:#8A8065;margin-top:2px">¿Dónde queda? Arrastra el mapa para ajustar el punto.</div>
    <div class="outmap" id="placeMap"></div>
    <div class="pickaddr" id="pickAddr"></div>
    <div class="amsg" id="placeMsg" style="text-align:left;color:#EA5440"></div>
    </div><div class="psfoot"><button class="cancel" data-act="${closeAct}">Cancelar</button><button class="opt" data-act="${ed ? "update-place" : "save-place"}">${ed ? "Guardar cambios" : "Guardar lugar"}</button></div>
  </div></div>`;
}

// ---------- NOSOTROS ----------
async function loadTogether() {
  const r = await call<any>("GET", "/api/together?weeks=" + S.weeksN);
  if (r.status === 200) { const same = JSON.stringify(r.data) === JSON.stringify(S.together); S.together = r.data; cacheSet("together", S.together); if (!same && S.tab === "nosotros") bgRender(); }
}

// ---------- HISTORIAL JUNTOS ----------
function histOverlay() {
  const d = S.hist!.data;
  const dayTxt = (ms: number) => { const dt = new Date(ms), t0 = new Date(); const same = (a: Date, b: Date) => a.toDateString() === b.toDateString(); const y = new Date(); y.setDate(y.getDate() - 1); return same(dt, t0) ? "Hoy" : same(dt, y) ? "Ayer" : dt.toLocaleDateString("es-UY", { weekday: "long", day: "numeric", month: "long" }); };
  let body = "";
  if (d === null) body = `<div class="pload">Cargando…</div>`;
  else {
    const items: any[] = [...(d.now ? [{ live: true, start: d.now.start, end: Date.now(), seconds: Math.round((Date.now() - d.now.start) / 1000), lat: d.now.lat, lng: d.now.lng }] : []), ...d.sessions];
    if (!items.length) body = emptyPet("Todavía no hay momentos juntos. Se registran cuando están a menos de 100 m por 5 minutos o más.");
    let last = "";
    items.forEach((it, i) => {
      const day = dayTxt(it.start);
      if (day !== last) { body += `<div class="hday">${esc(day)}</div>`; last = day; }
      const pl = it.lat != null ? placeAt(it.lat, it.lng) : null;
      body += `<div class="tli"><div class="tld"${it.live ? ' style="background:#4FA85B"' : ""}></div><div class="tlb"><b${it.lat != null && !pl ? ` data-hloc="${it.lat},${it.lng}"` : ""}>${it.live ? "Ahora juntos · " : ""}${pl ? esc(pl.name) : it.lat != null ? "Buscando lugar…" : "Juntos"}</b><span>${hhmm(it.start)} – ${it.live ? "ahora" : hhmm(it.end)} · ${durTxt(it.seconds * 1000)}</span></div></div>`;
    });
  }
  return `<div class="ovl" data-act="close-hist"><div class="psheet" style="max-height:88%"><div class="ptit" style="font-size:16px">Historial juntos</div><div class="hlist">${body}</div><button class="cancel" data-act="close-hist">Cerrar</button></div></div>`;
}
async function openHist() {
  const H = { open: true, data: null as any }; S.hist = H; renderTab();
  const r = await call<any>("GET", "/api/together/sessions");
  if (S.hist !== H) return;
  H.data = r.status === 200 ? r.data : { sessions: [], now: null };
  renderTab();
  for (const el of Array.from(document.querySelectorAll<HTMLElement>("[data-hloc]"))) {
    if (S.hist !== H) return;
    const [la, lo] = el.dataset.hloc!.split(",").map(Number);
    const a = addrLabel(await addrOf(la, lo)); if (el.isConnected) el.textContent = (el.textContent?.startsWith("Ahora") ? "Ahora juntos · " : "") + (a || "Juntos");
  }
}

// ---------- Planes ----------
type Plan = { id: string; title: string; cat: string; place_id: string | null; when_ts: number | null; note: string; done: number; done_at: number | null; created_by: string; place?: { name: string; lat?: number; lng?: number } | null; remind_min?: number | null };
const PCAT: Record<string, [string, string]> = { comer: ["restaurante", "Comer"], salir: ["parque", "Salir"], viaje: ["avion", "Viaje"], peli: ["cine", "Peli"], otro: ["globo", "Otro"] };
async function loadPlans() {
  const r = await call<any>("GET", "/api/plans");
  if (r.status === 200) { const nv: Plan[] = r.data.plans ?? []; const same = JSON.stringify(nv) === JSON.stringify(S.plans); S.plans = nv; cacheSet("plans", nv); if (!same && (S.tab === "nosotros" || S.plansOpen)) bgRender(); }
}
function planWhen(ts: number | null) {
  if (!ts) return ""; const d = new Date(ts), n = new Date(); const dn = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
  const hm = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; const t0 = new Date(n.getFullYear(), n.getMonth(), n.getDate()).getTime(); const dd = Math.floor((new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() - t0) / 86400_000);
  const day = dd === 0 ? "Hoy" : dd === 1 ? "Mañana" : `${dn[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1}`; return d.getHours() === 0 && d.getMinutes() === 0 ? day : `${day} ${hm}`;
}
function plansCard() {
  const pl = S.plans; if (pl === null) return `<div class="dcd pl"><div class="sk" style="height:96px;border-radius:14px"></div></div>`;
  const pend = pl.filter((p) => !p.done), next = pend[0];
  const body = next ? `<b>${esc(next.title)}</b><span>${next.when_ts ? planWhen(next.when_ts) : "Sin fecha"}</span>` : `<b>Sin planes</b><span>Agreguen el primero</span>`;
  return `<button class="dcd pl" data-act="${pl.length ? "open-plans" : "plan-new"}"><i class="dut">Planes${pend.length > 1 ? `<em>${pend.length}</em>` : ""}</i><span class="dui">${ICON(next ? PCAT[next.cat]?.[0] ?? "globo" : "globo")}</span>${body}</button>`;
}
// ---------- INSTANTÁNEAS: viven en una esquina del chat, se ven una sola vez y se reacciona con un toque ----------
const REACTS = ["❤️", "😂", "😍", "😮", "🔥"];
// Las ya abiertas se recuerdan en el teléfono hasta que el servidor confirme: sin red no vuelven a aparecer.
const openedSnaps = new Set<string>((() => { try { return JSON.parse(localStorage.getItem("near_snapseen") || "[]"); } catch { return []; } })());
const saveOpened = () => { try { localStorage.setItem("near_snapseen", JSON.stringify([...openedSnaps])); } catch { } };
const newSnaps = () => (S.snaps ?? []).filter((x) => !x.mine && !x.seen && !openedSnaps.has(x.id));
async function markSeen(id: string) { openedSnaps.add(id); saveOpened(); const r = await call("POST", `/api/snap/${id}/seen`); if (r.status === 200) { openedSnaps.delete(id); saveOpened(); S.snaps = (S.snaps ?? []).filter((x) => x.id !== id); } }
async function loadSnaps() {
  for (const id of [...openedSnaps]) await markSeen(id);
  const q = await call<any>("GET", "/api/snaps"); if (q.status !== 200 || !Array.isArray(q.data?.snaps)) return;
  S.snaps = q.data.snaps; paintSnap(); void loadThumbs();
}
// Fotos sin abrir, bajadas para la miniatura (bajarlas no las da por vistas). Se sueltan cuando ya no hacen falta.
const snapUrl = new Map<string, string>();
const sentWait = () => (S.snaps ?? []).filter((x) => x.mine && !x.seen);
const cornerSnaps = () => { const n = newSnaps(); return n.length ? n : sentWait().slice(-1); };
async function getSnap(id: string) { // url local, "" si ya no existe
  const had = snapUrl.get(id); if (had) return had;
  const r = await fetch(`${API}/snap/${id}?t=${encodeURIComponent(getToken() ?? "")}`); if (r.status === 404) return ""; if (!r.ok) throw new Error("snap");
  const b = await r.blob(); const again = snapUrl.get(id); if (again) return again; const u = URL.createObjectURL(b); snapUrl.set(id, u); return u;
}
async function loadThumbs() {
  const l = cornerSnaps().slice(0, 2); for (const [id, u] of snapUrl) if (id !== openId && !(S.snaps ?? []).some((x) => x.id === id && !x.seen)) { URL.revokeObjectURL(u); snapUrl.delete(id); }
  for (const x of l) if (!snapUrl.has(x.id)) { try { if (await getSnap(x.id)) paintSnap(); } catch { } }
}
let openId = "";
function snapChip() {
  const nw = newSnaps().length, l = cornerSnaps(), sent = (S.snaps ?? []).filter((x) => x.mine).pop();
  const pic = (x: Snap | undefined, c: string) => x ? `<span class="${c}">${snapUrl.has(x.id) ? `<img src="${snapUrl.get(x.id)}" alt="">` : ""}</span>` : "";
  const th = l.length ? `<button class="snt${nw ? " new" : ""}" data-act="snap-open" aria-label="${nw ? "Ver la foto que te mandaron" : "Ver la foto que mandaste"}">${pic(l[1], "b")}${pic(l[0], "f")}<em>${nw ? nw : "✓"}</em></button>` : "";
  const st = !l.length && sent ? `<em class="st">${sent.react || "✓✓"}</em>` : "";
  return `<div class="snc" id="snc">${th}<button class="snadd${l.length ? " sm" : ""}" data-act="snap-cam" aria-label="Mandar una instantánea"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="5"/><path d="M12 9v6M9 12h6"/></svg>${l.length ? "" : "<b>Instantánea</b>"}${st}</button></div>`;
}
// Se actualizan solo la esquina del chat y el globito de mensajes: no se redibuja lo que se está escribiendo.
function paintSnap() {
  const c = $("snc"); if (c) c.outerHTML = snapChip();
  const b = document.querySelector<HTMLElement>('.bellb[data-act="open-inbox"]'); if (b) { b.querySelector(".ubadge")?.remove(); b.insertAdjacentHTML("beforeend", chatBadge()); }
}
const chatBadge = () => { const n = S.unread + newSnaps().length; return n > 0 ? `<i class="ubadge">${n > 9 ? "9+" : n}</i>` : ""; };
function snapCardEl() { ($("snap") as any)?.onclose?.(); $("snap")?.remove(); const el = document.createElement("div"); el.id = "snap"; el.className = "snapv"; root.appendChild(el); return el; }
// La cámara se ve dentro del mismo recuadro donde después aparece la foto. Si el teléfono no la deja usar así, se ofrece la cámara normal.
let snapFace: "environment" | "user" = "environment";
async function snapCamera() {
  const el = snapCardEl(); let st: MediaStream | null = null, alive = true, busy = false;
  const off = () => { st?.getTracks().forEach((t) => t.stop()); st = null; }, vis = () => { if (document.hidden) close(); };
  const end = () => { alive = false; off(); document.removeEventListener("visibilitychange", vis); (el as any).onclose = null; }, close = () => { end(); el.remove(); };
  (el as any).onclose = close; document.addEventListener("visibilitychange", vis);
  el.innerHTML = `<div class="sncard"><video playsinline muted autoplay></video><div class="snw"></div></div><p>Se ve una sola vez</p><div class="sncam"><button class="sni" data-k="no" aria-label="Cerrar">×</button><button class="snsh" data-k="shot" aria-label="Sacar la foto" disabled></button><button class="sni" data-k="flip" aria-label="Cambiar de cámara"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 0 0-14-4.5L4 9M4 4v5h5M4 13a8 8 0 0 0 14 4.5l2-2.5M20 20v-5h-5"/></svg></button></div>`;
  const v = el.querySelector("video")!, sh = el.querySelector<HTMLButtonElement>(".snsh")!, card = el.querySelector(".sncard")!;
  const start = async () => {
    off(); sh.disabled = true; card.classList.remove("live"); busy = true;
    try {
      const m = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: snapFace, width: { ideal: 1920 }, height: { ideal: 1440 } } });
      if (!alive) { m.getTracks().forEach((t) => t.stop()); return; } st = m; v.srcObject = m; await v.play().catch(() => { }); if (!alive) return;
      card.classList.toggle("mir", snapFace === "user"); card.classList.add("live"); sh.disabled = false;
    } catch (e: any) {
      if (!alive) return; const no = e?.name === "NotAllowedError"; card.classList.add("live"); el.querySelector("p")!.textContent = no ? "Permite el uso de la cámara en los ajustes del teléfono, o elige la foto desde aquí." : "No se pudo abrir la cámara aquí.";
      el.querySelector(".sncam")!.outerHTML = `<div class="snrow"><button class="sng" data-k="no">Cancelar</button><button data-k="sys">Otra cámara</button></div>`;
    } finally { busy = false; }
  };
  el.addEventListener("click", (e) => {
    const k = (e.target as HTMLElement).closest<HTMLElement>("[data-k]")?.dataset.k; if (!k) return;
    if (k === "no") { close(); return; } if (k === "sys") { close(); $("snapCam")?.click(); return; } if (busy) return;
    if (k === "flip") { snapFace = snapFace === "user" ? "environment" : "user"; void start(); return; }
    const w = v.videoWidth, h = v.videoHeight; if (!w || !h) return; busy = true; const cw = Math.min(w, h * .75), ch = cw / .75, z = Math.min(1, 1600 / ch), c = document.createElement("canvas"); c.width = Math.round(cw * z); c.height = Math.round(ch * z);
    const g = c.getContext("2d")!; if (snapFace === "user") { g.translate(c.width, 0); g.scale(-1, 1); } g.drawImage(v, (w - cw) / 2, (h - ch) / 2, cw, ch, 0, 0, c.width, c.height); v.pause(); card.classList.add("flash"); try { navigator.vibrate?.(18); } catch { }
    c.toBlob((b) => { if (!alive) return; end(); if (b) void snapPreview(new File([b], "i.jpg", { type: "image/jpeg" }), true); else el.remove(); }, "image/jpeg", .9);
  });
  if (!navigator.mediaDevices?.getUserMedia) { close(); $("snapCam")?.click(); return; } await start();
}
async function snapPreview(f: File, again = false) {
  let blob: Blob; try { blob = await shrinkImage(f); } catch { toast("No se pudo leer la foto"); return; }
  const url = URL.createObjectURL(blob), el = snapCardEl(); let busy = false; if (again) el.classList.add("still");
  el.innerHTML = `<div class="sncard"><img src="${url}" alt=""></div><p>Se ve una sola vez</p><div class="snrow"><button class="sng" data-k="no">${again ? "Repetir" : "Cancelar"}</button><button data-k="ok">Enviar</button></div>`;
  el.addEventListener("click", async (e) => {
    const k = (e.target as HTMLElement).closest<HTMLElement>("[data-k]"); if (!k || busy) return; if (k.dataset.k === "no") { el.remove(); URL.revokeObjectURL(url); if (again) void snapCamera(); return; }
    busy = true; k.textContent = "Enviando…"; const c = new AbortController(), to = setTimeout(() => c.abort(), 60_000); let ok = false;
    try { ok = (await fetch(`${API}/api/snap`, { method: "POST", signal: c.signal, headers: { Authorization: `Bearer ${getToken()}`, "Content-Type": "image/jpeg" }, body: blob })).ok; } catch { } clearTimeout(to);
    if (ok) { el.classList.add("snout"); setTimeout(() => { el.remove(); URL.revokeObjectURL(url); }, 380); void loadSnaps(); if (!$("snc")) toast("Instantánea enviada", myAnimal() + "_cam"); } else { busy = false; k.textContent = "Reintentar"; const p = el.querySelector("p"); if (p) p.textContent = "No se pudo enviar. Revisa tu internet."; }
  });
}
// Al abrir una recibida se da por vista y se borra del servidor; la propia se puede mirar mientras no la abran.
async function openSnap() {
  const x = cornerSnaps()[0]; if (!x || openId) return; const el = snapCardEl(); openId = x.id; let ready = false;
  el.innerHTML = `<div class="sncard"><div class="snw"></div></div>`;
  const close = () => { el.remove(); openId = ""; if (ready && !x.mine) { const u = snapUrl.get(x.id); if (u) URL.revokeObjectURL(u); snapUrl.delete(x.id); } paintSnap(); void loadThumbs(); };
  (el as any).onclose = close;
  el.addEventListener("click", (e) => {
    const k = (e.target as HTMLElement).closest<HTMLElement>("[data-k]")?.dataset.k;
    if (k === "cam") { close(); void snapCamera(); return; }
    if (k && ready) { el.style.pointerEvents = "none"; void call("POST", `/api/snap/${x.id}/react`, { e: k }).then((r) => { if (r.status !== 200) toast("No se pudo enviar la reacción"); }); for (let i = 0; i < 7; i++) { const s = document.createElement("i"); s.className = "snfly"; s.textContent = k; s.style.cssText = `left:${22 + i * 9}%;animation-delay:${i * 50}ms;font-size:${24 + (i * 7) % 18}px`; el.appendChild(s); } setTimeout(() => { if (!el.isConnected) return; close(); if (newSnaps().length) void openSnap(); }, 850); return; }
    close(); if (ready && !x.mine && newSnaps().length) void openSnap();
  });
  try {
    const url = await getSnap(x.id); if (!el.isConnected) return;
    if (!url) { close(); toast(x.mine ? "Ya la vio" : "Esa foto ya no está"); void loadSnaps(); return; } ready = true;
    const name = esc(S.partner?.name ?? "La otra persona");
    el.innerHTML = `<div class="sncard"><img src="${url}" alt="Instantánea"></div>${x.mine ? `<p>${name} todavía no la abrió</p>` : `<div class="snre">${REACTS.map((e) => `<button data-k="${e}">${e}</button>`).join("")}<button class="snb" data-k="cam" aria-label="Responder con otra foto">${SVG.plus}</button></div>`}`;
    if (!x.mine) { void markSeen(x.id); paintSnap(); }
  } catch { if (el.isConnected) { close(); toast("Sin internet. La foto sigue ahí."); } }
}
function plansOverlay() {
  const pl = S.plans ?? []; const places = S.places ?? [];
  const row = (p: Plan) => { const w = planPlace(p), sub = [p.when_ts ? planWhen(p.when_ts) : "", p.note].filter(Boolean).map(esc).join(" · "); return `<div class="plrow${p.done ? " dn" : ""}${S.planPick === p.id ? " pick" : ""}"><button class="plck" data-act="plan-done" data-id="${p.id}" aria-label="Marcar hecho">${p.done ? "✓" : ""}</button><span class="pli">${ICON(PCAT[p.cat]?.[0] ?? "globo")}</span><div class="plb" data-act="plan-edit" data-id="${p.id}"><b>${esc(p.title)}</b>${sub ? `<span>${sub}</span>` : ""}${w ? `<span class="plw">${PIN}${esc(w.name)}</span>` : ""}${p.remind_min != null && !p.done ? `<span class="plw r">${BELL}${remTx(p.remind_min, allDay(p.when_ts))}</span>` : ""}</div>${w?.lat != null && !p.done ? `<button class="plgo" data-act="plan-go" data-id="${p.id}">Ir</button>` : ""}<button class="plx" data-act="plan-del" data-id="${p.id}" aria-label="Borrar">×</button></div>`; };
  const next = pl.filter((p) => !p.done && p.when_ts), ideas = pl.filter((p) => !p.done && !p.when_ts), done = pl.filter((p) => p.done);
  const grp = (t: string, a: Plan[]) => a.length ? `<div class="plg">${t}</div>${a.map(row).join("")}` : "";
  const empty = !pl.length ? petEmpty("peek", "Todavía no hay planes", "Anoten lo que tengan ganas de hacer: una peli, una comida, un viaje.") : "";
  return `<div class="ovl" data-act="close-plans"><div class="psheet full sfull"><div class="shead"><button class="sback" data-act="close-plans" aria-label="Volver">‹</button><div style="font-size:19px;font-weight:800;flex:1">Planes</div><button class="padd" data-act="plan-new">+ Nuevo</button></div><button class="pdice" data-act="plan-pick">${ICON("estrella")}¿Qué hacemos hoy?</button><div class="inlist" style="max-height:none;flex:1;gap:0;justify-content:flex-start">${empty}${grp("Próximos", next)}${grp("Ideas", ideas)}${grp("Hechos", done)}</div></div></div>`;
}
const PIN = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round"><path d="M12 21s7-6.3 7-11.5A7 7 0 0 0 5 9.5C5 14.7 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.3"/></svg>';
const BELL = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 21h4"/></svg>';
const allDay = (ts: number | null) => { if (!ts) return true; const d = new Date(ts); return !d.getHours() && !d.getMinutes(); };
const PREM: [number | null, string, string][] = [[null, "Sin aviso", "Sin aviso"], [0, "A la hora", "Ese día 9:00"], [15, "15 min antes", ""], [60, "1 hora antes", ""], [180, "3 horas antes", ""], [1440, "1 día antes", "Día antes 9:00"]];
const remTx = (m: number, day: boolean) => { const r = PREM.find((x) => x[0] === m); return r ? (day && r[2]) || r[1] : `${m} min antes`; };
function planPlace(p: Plan) { const x = p.place_id ? (S.places ?? []).find((q) => q.id === p.place_id) : null; return x ? { name: x.name, lat: x.lat as number | undefined, lng: x.lng as number | undefined } : p.place ?? null; }
function planFormOverlay() {
  const f = S.planForm!, sv = f.place ? (S.places ?? []).find((x) => x.id === f.place) : null, nm = sv?.name ?? f.loc?.name ?? "";
  const chips = Object.entries(PCAT).map(([k, [ic, tx]]) => `<button type="button" class="pchip${f.cat === k ? " on" : ""}" data-act="plan-cat" data-k="${k}">${ICON(ic)}${tx}</button>`).join("");
  const rem = f.date ? `<div class="pll">Recordatorio para los dos</div><div class="pchips">${PREM.filter((r) => f.time || r[2]).map((r) => `<button type="button" class="pchip${f.remind === r[0] ? " on" : ""}" data-act="plan-rem" data-k="${r[0] ?? ""}">${f.time ? r[1] : r[2]}</button>`).join("")}</div>` : `<div class="pll">Elige el día para poder ponerle recordatorio</div>`;
  return `<div class="ovl" data-act="close-planform"><div class="psheet" data-keep="1"><div style="font-size:19px;font-weight:800;margin-bottom:12px">${f.id ? "Editar plan" : "Nuevo plan"}</div><input id="plTitle" class="pin" placeholder="¿Qué quieren hacer?" maxlength="80" value="${esc(f.title)}"><div class="pchips">${chips}</div><div class="plpl"><button type="button" class="pin" data-act="plan-place">${PIN}<span${nm ? "" : ' class="ph"'}>${nm ? esc(nm) : "¿Dónde? Cualquier lugar"}</span></button>${nm ? `<button type="button" class="plx" data-act="plan-noplace" aria-label="Quitar lugar">×</button>` : ""}</div><div class="prow2"><input id="plDate" type="date" class="pin" value="${esc(f.date)}"><input id="plTime" type="time" class="pin" value="${esc(f.time)}"></div>${rem}<input id="plNote" class="pin" placeholder="Nota (opcional)" maxlength="200" value="${esc(f.note)}"><button class="gnew" style="width:100%;margin-top:12px;padding:13px" data-act="plan-save">${f.id ? "Guardar cambios" : "Guardar plan"}</button></div></div>`;
}
function readPlanForm() {
  const f = S.planForm; if (!f) return; const v = (id: string) => (document.getElementById(id) as HTMLInputElement | null)?.value ?? "";
  const had = !!f.date, ht = !!f.time; f.title = v("plTitle"); f.date = v("plDate"); f.time = v("plTime"); f.note = v("plNote");
  if (f.date && (!had || !!f.time !== ht) && (f.remind != null || !had)) f.remind = f.time ? 60 : 0; if (!f.date) f.remind = null; // al poner fecha queda con aviso; se puede sacar
}
function planPickToday() {
  const pool = (S.plans ?? []).filter((p) => !p.done); if (!pool.length) { toast("Primero agreguen algún plan."); return; }
  const p = pool[Math.floor(Math.random() * pool.length)]; S.planPick = p.id; renderTab();
  toast(p.title, PCAT[p.cat]?.[0] ?? "globo");
}

const dayTxt = (n: number) => n === 1 ? "1 día" : `${n} días`;
// ---------- Escena viva de Nosotros ----------
let petScene: PetScene | null = null;
// Salida y puesta del sol del lugar donde estás (hora local), para que el cielo y el mapa cambien cuando cambia afuera.
function sunTimes(): { rise: number; set: number } {
  const l = personLoc("me") ?? personLoc("pt") ?? { lat: -31.38, lng: -57.96 }, d = new Date(), n = Math.floor((d.getTime() - new Date(d.getFullYear(), 0, 0).getTime()) / 86400_000), R = Math.PI / 180;
  const dec = -23.44 * Math.cos(2 * Math.PI / 365 * (n + 10)) * R, B = 2 * Math.PI * (n - 81) / 364, eot = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);
  const c = Math.max(-1, Math.min(1, (Math.sin(-.83 * R) - Math.sin(l.lat * R) * Math.sin(dec)) / (Math.cos(l.lat * R) * Math.cos(dec)))), H = Math.acos(c) / R / 15, noon = 12 - l.lng / 15 - eot / 60 - d.getTimezoneOffset() / 60;
  return { rise: noon - H, set: noon + H };
}
const nowH = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60; };
function skyHour() { const h = nowH(), { rise, set } = sunTimes(); return h >= rise && h <= set ? 6.5 + (h - rise) / (set - rise) * 12.7 : h > set ? Math.min(23.9, 19.2 + (h - set) * 1.4) : Math.max(.01, 6.5 - (rise - h) * 1.1); }
function mapPhase(): "day" | "dusk" | "night" { const h = nowH(), { rise, set } = sunTimes(); return h > set + .5 || h < rise - .4 ? "night" : h > set - .9 || h < rise + .6 ? "dusk" : "day"; }
function petMood(): Mood {
  const a = personLoc("me"), b = personLoc("pt"); if (!a || !b) return "near"; const fresh = !!S.partnerLoc?.ts && Date.now() - S.partnerLoc.ts < STALE_MS; // un dato viejo no alcanza para decir que están juntos
  const d = haversine(a, b); return fresh && (d < 100 || (d < 400 && S.together?.together_now)) ? "together" : d > 1500 ? "far" : "near";
}
function mountScene(stage: HTMLElement) {
  const host = stage.querySelector<HTMLElement>("#petHost");
  if (!host || stage.querySelector(".ovl,.viewer")) { petScene?.stop(); if (host && petScene) host.prepend(petScene.el); return; }
  petScene ??= new PetScene();
  const h = new Date().getHours(), cloud = [.1, .3, .18, .45, .24, .38, .14][new Date().getDate() % 7]; // nubes decorativas: cambian de un día a otro, no son el clima real
  petScene.set({ me: myAnimal(), mood: petMood(), hour: skyHour(), cloud, rain: 0, sleep: (h >= 23 || h < 6) && !seasonFx(new Date()).fire, fx: seasonFx(new Date()) }); // con fuegos artificiales no duermen
  host.prepend(petScene.el); petScene.start();
}
function nosotrosScreen() {
  const t = S.together; const ptName = S.partner?.name ?? "La otra persona";
  const mood = petMood(), a = personLoc("me"), b = personLoc("pt");
  const line = mood === "together" ? "Están juntos ahora" : b ? ptLine().main : `${ptName} no comparte ahora`;
  const far = mood !== "together" && a && b && !/ km| m /.test(line + " ") ? `<span>${mTxt(haversine(a, b))} entre ustedes</span>` : "";
  const pend = !net.off && t ? "" : net.off ? `<span>Sin conexión: el tiempo juntos se suma al volver</span>` : "";
  const hero = `<div class="petcard" id="petHost"><div class="petfb"><img src="pets/leon.png" alt=""><img src="pets/terrier.png" alt=""></div>
    <button class="pettop" data-act="open-hist"><span>Tú y ${esc(ptName)}</span><b>${t ? (t.days_total != null ? dayTxt(t.days_total) : segToHM(t.total_seconds)) + " juntos" : "…"}</b>${t && t.days_total != null ? `<span>${segToHM(t.total_seconds)} en total ›</span>` : ""}</button>
    <div class="petbot"><b>${esc(mood === "together" ? line : b ? `${ptName}: ${line.charAt(0).toLowerCase() + line.slice(1)}` : line)}</b>${far}${pend}</div></div>`;
  return `<div class="screen scroll">${hero}${plansCard()}<div style="height:8px;flex:none"></div></div>`;
}

// ---------- SALIDAS ----------
async function loadOutings() {
  const r = await call<any>("GET", "/api/outings");
  if (r.status === 200) { const nv = r.data.outings ?? []; const same = JSON.stringify(nv) === JSON.stringify(S.outings) && S.photosEnabled === !!r.data.photos_enabled; S.outings = nv; S.photosEnabled = !!r.data.photos_enabled; cacheSet("outings", { outings: S.outings, photos: S.photosEnabled }); if (!same && S.tab === "salidas") bgRender(); }
}
// Lo publicado más lo que todavía espera internet, en una sola lista.
function allOutings(): Outing[] {
  const l = (S.outings ?? []).filter((o) => !isGone(o.id)).map((o) => { const p = pendingOf(o.id); return p ? { ...o, ...(p.dirty ? { title: p.title, note: p.note, taken_at: p.taken_at, lat: p.lat, lng: p.lng } : {}), pend: true, cover: o.cover ?? p.photos[0]?.id ?? null, photo_count: o.photo_count + p.photos.length } : o; });
  for (const p of pending()) if (!l.some((o) => o.id === p.id)) { if (p.posted && !p.photos.length) continue; l.push({ id: p.id, pend: true, title: p.title || "Momento", note: p.note, taken_at: p.taken_at, lat: p.lat, lng: p.lng, cover: p.photos[0]?.id ?? null, photo_count: p.photos.length }); }
  return l.sort((a, b) => b.taken_at - a.taken_at);
}
const pendTx = (id: string) => { const p = pendingOf(id); return !p ? "" : p.err ? p.err : progress() && !net.off ? progress() + "…" : "Se publica al volver internet"; };
function queueBar(): string {
  const wait = pending().length; const err = pending().find((p) => p.err);
  return wait ? `<button class="outq" data-act="out-retry"><i class="${progress() && !net.off ? "spin" : ""}"></i><span><b>${wait === 1 ? "1 momento guardado en tu teléfono" : `${wait} momentos guardados en tu teléfono`}</b>${esc(err ? err.err! + " · toca para reintentar" : progress() && !net.off ? progress() + "…" : "Se publica solo cuando haya internet")}</span></button>` : "";
}
function salidasScreen() {
  const l = allOutings(), mapOn = S.salidasView === "mapa";
  const head = `<div class="mhead"><div class="scrh-t">Momentos</div><div class="seg2"><button class="${mapOn ? "on" : ""}" data-view="mapa">Mapa</button><button class="${mapOn ? "" : "on"}" data-view="lista">Fotos</button></div></div>`;
  const fab = `<button class="fab" data-act="mom-add" aria-label="Nuevo momento">${SVG.plus}</button>`;
  if (S.outings === null && !l.length) return `<div class="screen scroll">${head}${skCards(2)}</div>${fab}`;
  if (!l.length) return `<div class="screen scroll">${head}${petEmpty("cam", "Su álbum empieza aquí", "Saquen una foto o suban las que ya tienen. También funciona sin internet.")}<button class="addbtn" data-act="mom-add">${SVG.plus} Primer momento</button></div>`;
  if (mapOn) return `<div class="screen mapfill">${head}${queueBar()}<div class="memmap" id="memMap"></div></div>${fab}`;
  const bar = queueBar();
  let html = "", month = "", open = false, k = 0;
  for (const o of l) {
    const d = new Date(o.taken_at), key = `${MESES[d.getMonth()]} ${d.getFullYear()}`;
    if (key !== month) { if (open) html += `</div>`; const n = l.filter((x) => { const e = new Date(x.taken_at); return e.getMonth() === d.getMonth() && e.getFullYear() === d.getFullYear(); }).reduce((s, x) => s + x.photo_count, 0); html += `<div class="mmon"><b>${MESES[d.getMonth()]}</b><span>${d.getFullYear()}${n ? ` · ${n} ${n === 1 ? "foto" : "fotos"}` : ""}</span></div><div class="mgrid">`; month = key; open = true; k = 0; }
    const big = k === 0 && !!o.cover; k++;
    html += `<button class="msq${o.cover ? "" : " noimg"}${big ? " big" : ""}" data-open-outing="${o.id}">${o.cover ? `<img src="${photoUrl(o.cover)}" alt="" loading="lazy" decoding="async">` : `<div class="mh">${ICON("corazon")}</div>`}${o.pend ? `<span class="mwait">${SVG.up}</span>` : ""}${o.photo_count > 1 ? `<span class="mcnt">${o.photo_count}</span>` : ""}<span class="mtt"><b>${esc(o.title)}</b><i>${d.getDate()} ${MESES[d.getMonth()].slice(0, 3).toLowerCase()}</i></span></button>`;
  }
  return `<div class="screen scroll">${head}${bar}${html}</div><div style="height:86px"></div></div>${fab}`;
}
function momAddOverlay() {
  const a = myAnimal(); const row = (act: string, ic: string, t: string, s: string) => `<button class="mopt" data-act="${act}">${ICON(ic)}<span><b>${t}</b>${s}</span></button>`;
  return `<div class="ovl" data-act="close-mom-add"><div class="psheet"><div class="ptit" style="font-size:19px">Nuevo momento</div>
    ${S.photosEnabled || net.off ? row("camera", a + "_cam", "Sacar una foto", "Con la cámara, ahora") + row("import-photos", "corazon", "Subir fotos", "Las ordeno por día y lugar") : ""}
    ${row("add-outing", "libro", "Escribir un recuerdo", "Con o sin fotos")}
    ${net.off ? `<div class="offn">Sin internet: se guarda en tu teléfono y se publica solo al volver la conexión.</div>` : ""}
    <button class="cancel" data-act="close-mom-add">Cancelar</button></div></div>`;
}
// Mapa de recuerdos: un globito con foto por cada salida ubicada.
function memMarkerEl(o: Outing) {
  const d = document.createElement("div"); d.className = "memmk"; d.dataset.openOuting = o.id;
  const inner = o.cover
    ? `<div class="face" style="background-image:url('${photoUrl(o.cover)}')"></div>`
    : `<div class="face noimg">${ICON("corazon")}</div>`;
  d.innerHTML = `${inner}<div class="tail"></div>`;
  return d;
}
// El crédito del mapa se muestra al abrir y después queda en el botón "i".
const foldAttr = (map: any) => map.once("load", () => setTimeout(() => { try { map.getContainer().querySelector(".maplibregl-ctrl-attrib")?.classList.remove("maplibregl-compact-show"); } catch { } }, 4000));
function initMemMap() {
  const el = $("memMap"); if (!el) return;
  killMap("memMap");
  const pts = allOutings().filter((o) => o.lat != null && o.lng != null);
  const center: [number, number] = pts.length ? [pts[0].lng!, pts[0].lat!] : (S.myPos ? [S.myPos.lng, S.myPos.lat] : [-56.1881, -34.9078]);
  const map = new maplibregl.Map({ container: "memMap", style: "https://tiles.openfreemap.org/styles/liberty", center, zoom: 13, attributionControl: false as any });
  map.addControl(new maplibregl.AttributionControl({ compact: true }), "top-left"); foldAttr(map);
  S.memMap = map;
  map.on("load", () => {
    const b = new maplibregl.LngLatBounds();
    for (const o of pts) {
      new maplibregl.Marker({ element: memMarkerEl(o), anchor: "bottom" }).setLngLat([o.lng!, o.lat!]).addTo(map);
      b.extend([o.lng!, o.lat!]);
    }
    if (pts.length >= 2) map.fitBounds(b, { padding: 70, maxZoom: 15, animate: false });
    else if (pts.length === 1) map.easeTo({ center: [pts[0].lng!, pts[0].lat!], zoom: 15, duration: 0 });
  });
  new ResizeObserver(() => S.memMap && S.memMap.resize()).observe(el);
}
async function loadDetailPhotos(id: string) {
  const p = pendingOf(id), loc = p?.photos.map((x) => x.id) ?? []; let ids: string[] = [];
  if (!p || p.posted) { const r = await call<any>("GET", `/api/outings/${id}/photos`); if (r.status === 200) ids = (r.data?.photos ?? []).map((x: any) => x.id); else if (!loc.length) return; }
  if (S.detailOuting?.id === id) { S.detailPhotos = [...ids, ...loc.filter((x) => !ids.includes(x))]; renderTab(); }
}
function openOuting(id: string, src?: HTMLElement) {
  const o = allOutings().find((x) => x.id === id); if (!o) return; const im = src?.querySelector<HTMLElement>("img,.face"), a = im?.getBoundingClientRect();
  S.detailOuting = o; S.detailPhotos = []; bgKeep(); if (o.cover && a?.width) growPhoto(a, photoUrl(o.cover), im!.classList.contains("face")); setTimeout(fillAddrs, 0); if (o.photo_count > 0) loadDetailPhotos(id);
}
// La foto crece desde su lugar hasta el detalle.
function growPhoto(a: DOMRect, url: string, round: boolean) {
  const card = document.querySelector<HTMLElement>(".mcard2"), ph = card?.querySelector<HTMLElement>(".mphoto"); if (calm || !card || !ph) return;
  card.style.animation = "none"; const b = ph.getBoundingClientRect(), g = document.createElement("div"); g.className = "grow"; g.style.backgroundImage = `url('${url}')`; root.appendChild(g);
  const box = (r: DOMRect, rad: string) => ({ left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px", borderRadius: rad }); card.animate([{ opacity: 0 }, { opacity: 0, offset: .55 }, { opacity: 1 }], { duration: 340 });
  g.animate([box(a, round ? "50%" : "20px"), box(b, "28px 28px 0 0")], { duration: 320, easing: "cubic-bezier(.22,.8,.25,1)", fill: "forwards" }).onfinish = () => g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 90 }).onfinish = () => g.remove(); setTimeout(() => g.remove(), 900);
}
// Cambia de foto sin redibujar toda la pantalla (evita el parpadeo del fondo).
function viewerGo(d: number) {
  const v = S.viewer; if (!v || v.ids.length < 2 || viewerAnim) return;
  const n = v.ids.length; v.i = (v.i + d + n) % n;
  const needBar = v.confirm; v.confirm = false;
  if (needBar) { renderTab(); return; }
  const cur = document.querySelector<HTMLElement>(".viewer .vimg"), cnt = document.querySelector<HTMLElement>(".viewer .vcnt");
  if (!cur) { renderTab(); return; }
  if (cnt) cnt.textContent = `${v.i + 1} / ${n}`;
  const url = photoUrl(v.ids[v.i]);
  // Foto entrante: se desliza desde el costado mientras la actual sale hacia el otro (sin redibujar la pantalla).
  const nxt = document.createElement("div"); nxt.className = "vimg";
  nxt.style.cssText = `background-image:url('${url}');transform:translateX(${d * 100}%)`;
  cur.after(nxt); viewerAnim = true;
  let started = false;
  const run = () => {
    if (started) return; started = true;
    void nxt.offsetWidth;
    cur.style.transition = nxt.style.transition = "transform .28s cubic-bezier(.22,.8,.25,1)";
    cur.style.transform = `translateX(${-d * 100}%)`; nxt.style.transform = "translateX(0)";
    window.setTimeout(() => { cur.remove(); viewerAnim = false; }, 300);
  };
  const im = new Image(); im.onload = run; im.onerror = run; im.src = url; window.setTimeout(run, 600);
  const o = v.ids[(v.i + d + n) % n]; const pre = new Image(); pre.src = photoUrl(o);
}
let viewerAnim = false; let addTo: Outing | null = null;
function viewerOverlay() {
  const v = S.viewer!; const id = v.ids[v.i];
  const nav = v.ids.length > 1 ? `<button class="vnav l" data-act="viewer-prev" aria-label="Anterior">‹</button><button class="vnav r" data-act="viewer-next" aria-label="Siguiente">›</button>` : "";
  const bar = v.confirm
    ? `<div class="vconf"><span>¿Borrar esta foto?</span><button data-act="viewer-del-yes">${v.busy ? "Borrando…" : "Borrar"}</button><button class="g" data-act="viewer-del-no">Cancelar</button></div>`
    : `<button class="vbtn" data-act="viewer-del" aria-label="Borrar foto">${SVG.trash}</button>`;
  const quiet = (v as any).shown ? " noanim" : ""; (v as any).shown = true;
  return `<div class="viewer${quiet}"><div class="vtop"><button class="vbtn" data-act="viewer-close" aria-label="Cerrar">✕</button><div class="vcnt">${v.i + 1} / ${v.ids.length}</div>${bar}</div><div class="vimg" style="background-image:url('${photoUrl(id)}')"></div>${nav}</div>`;
}
async function viewerDelete() {
  const v = S.viewer; if (!v || v.busy) return;
  v.busy = true; renderTab();
  const id = v.ids[v.i]; const pq = pending().find((x) => x.photos.some((y) => y.id === id));
  if (pq) await editPend(pq.id, { photos: pq.photos.filter((y) => y.id !== id) });
  const r = pq ? { status: 200 } : await call<any>("DELETE", "/api/photos/" + id);
  if (r.status === 200) {
    v.ids.splice(v.i, 1); S.detailPhotos = S.detailPhotos.filter((x) => x !== id);
    await loadOutings(); const o = S.detailOuting; if (o) { const fresh = allOutings().find((x) => x.id === o.id); if (fresh) S.detailOuting = fresh; }
    if (!v.ids.length) S.viewer = null; else { v.i = Math.min(v.i, v.ids.length - 1); v.confirm = false; v.busy = false; }
  } else { v.busy = false; v.confirm = false; }
  renderTab();
}
function outingDetailOverlay() {
  const o = S.detailOuting!;
  const photo = o.cover
    ? `<div class="mphoto" data-view-photo="0" style="background-image:url('${photoUrl(o.cover)}')"></div>`
    : `<div class="mphoto noimg"><div class="mh">${ICON("corazon")}</div></div>`;
  const gal = S.detailPhotos.length > 1 ? `<div class="gal">${S.detailPhotos.map((id, i) => `<div class="gph${i === 0 ? " cov" : ""}" data-pid="${id}" data-view-photo="${i}" style="background-image:url('${photoUrl(id)}')"></div>`).join("")}</div>` : "";
  const addp = S.photosEnabled ? `<button class="maddp" data-act="add-photos" id="addPhotosBtn">+ Fotos</button>` : "";
  return `<div class="ovl mdetovl" data-act="close-detail"><div class="mcard2">${photo}
    <button class="mclose" data-act="close-detail" aria-label="Cerrar">‹</button>${addp}
    <div class="mdet2">
    <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px"><div style="font-size:19px;font-weight:800">${esc(o.title)}</div><div style="font-size:13px;color:#8A8065;white-space:nowrap">${fmtDate(o.taken_at)}</div></div>
    ${o.note ? `<div class="note2" style="font-size:14px;line-height:1.35;color:#5A5040">${esc(o.note)}</div>` : ""}
    ${o.lat != null ? `<div style="font-size:12.5px;color:#8A8065;display:inline-flex;align-items:center;gap:5px">${SVG.pin.replace("currentColor", "#EA5440").replace('width="22" height="22"', 'width="14" height="14"')} <span data-oaddr="${o.lat},${o.lng}">Guardada en el mapa de recuerdos</span></div>` : ""}
    ${o.pend ? `<div class="offn">${esc(pendTx(o.id))}</div>` : ""}${gal}${S.detailPhotos.length > 1 ? `<div class="ghint">Mantén presionada una foto y arrástrala al inicio: será la portada</div>` : ""}<div class="amsg" id="addPhotosMsg" style="text-align:left;color:#8A8065"></div>
    <div class="mact">${o.lat != null ? `<button class="opt" data-act="detail-map">Ver en mapa</button>` : ""}<button class="sec2" data-edit-outing="${o.id}">Editar</button><button class="sec2 rmv" data-del-outing="${o.id}">Eliminar</button></div>
  </div></div></div>`;
}

const fmtDay = (ms: number) => new Date(ms).toLocaleDateString("es-UY", { day: "numeric", month: "short" }).replace(".", "");
async function onImportFiles(files: File[]) {
  const list = files.filter((f) => f.type.startsWith("image/")).slice(0, 40);
  if (!list.length) return; S.momAdd = false;
  S.imp = { groups: [], busy: true, msg: "Leyendo fotos…" }; renderTab();
  const info = await Promise.all(list.map(async (f) => ({ f, ex: await readExif(f) })));
  const byDay = new Map<string, { takenAt: number; pts: { lat: number; lng: number }[]; files: File[] }>();
  for (const { f, ex } of info) {
    const ts = ex.takenAt ?? f.lastModified ?? Date.now();
    const d = new Date(ts); const k = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    const g = byDay.get(k) ?? { takenAt: ts, pts: [], files: [] };
    g.files.push(f); if (ex.lat != null && ex.lng != null) g.pts.push({ lat: ex.lat, lng: ex.lng });
    g.takenAt = Math.min(g.takenAt, ts); byDay.set(k, g);
  }
  const groups = [...byDay.values()].sort((a, b) => b.takenAt - a.takenAt).map((g) => ({
    title: "Momento del " + fmtDay(g.takenAt), takenAt: g.takenAt, files: g.files,
    lat: g.pts.length ? g.pts.reduce((s, p) => s + p.lat, 0) / g.pts.length : null,
    lng: g.pts.length ? g.pts.reduce((s, p) => s + p.lng, 0) / g.pts.length : null,
  }));
  S.imp = { groups, busy: false, msg: "" }; renderTab();
}
function importOverlay() {
  const im = S.imp!;
  const rows = im.groups.map((g, i) => `<div class="improw"><input class="field" data-imp-title="${i}" maxlength="80" value="${esc(g.title)}"><div class="impmeta">${g.files.length} ${g.files.length === 1 ? "foto" : "fotos"} · ${fmtDay(g.takenAt)} · ${g.lat != null ? "lugar detectado" : "sin lugar (lo pones después)"}</div></div>`).join("");
  return `<div class="ovl" data-act="close-import"><div class="psheet">
    <div style="font-size:17px;font-weight:800">Subir fotos</div>
    <div style="font-size:12.5px;color:#8A8065">Agrupé por día. Puedes editar los títulos.</div>
    <div class="implist">${rows || ""}</div>
    <div class="amsg" style="text-align:left">${esc(im.msg)}</div>
    <button class="opt" data-act="confirm-import" ${im.busy ? "disabled" : ""}>${im.busy ? "Un momento…" : "Crear " + im.groups.length + (im.groups.length === 1 ? " momento" : " momentos")}</button>
    <button class="cancel" data-act="close-import">Cancelar</button>
  </div></div>`;
}
async function confirmImport() {
  const im = S.imp; if (!im || im.busy) return;
  im.busy = true; let done = 0, failed = 0;
  for (const g of im.groups) {
    im.msg = `Guardando ${++done} de ${im.groups.length}…`; const m = document.querySelector(".psheet .amsg"); if (m) m.textContent = im.msg;
    try { const { out, bad } = await toBlobs(g.files); failed += bad; if (out.length) await addPend({ id: newId(), title: g.title.trim() || "Momento", note: "", taken_at: g.takenAt, lat: g.lat, lng: g.lng, photos: out, posted: false }); } catch { failed += g.files.length; }
  }
  S.imp = null; renderTab(); celebrate(failed ? `Listo, ${failed} ${failed === 1 ? "foto falló" : "fotos fallaron"}` : savedTx());
}
function nowLocal(ms = Date.now()) { const d = new Date(ms); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); }
function addOutingOverlay() {
  const ed = S.editOuting;
  // En edición no mostramos el selector de foto (las fotos se gestionan aparte).
  const photoRow = !ed && S.photosEnabled
    ? `<input type="file" id="outPhoto" accept="image/*" multiple style="display:none"><button class="cancel" data-act="pick-photo" id="pickBtn">${S.camPhoto ? "Agregar más fotos (opcional)" : "Elegir fotos (opcional)"}</button><div id="photoName" style="font-size:12.5px;color:#8A8065;text-align:center"></div>`
    : "";
  const closeAct = ed ? "close-edit-outing" : "close-add-outing";
  return `<div class="ovl" data-act="${closeAct}"><div class="psheet fixfoot"><div class="psbody">
    <div style="font-size:19px;font-weight:800">${ed ? "Editar momento" : "Nuevo momento"}</div>
    <input class="field" id="outTitle" placeholder="Título (Tarde de café, Cena…)" maxlength="80" value="${ed ? esc(ed.title) : ""}">
    <textarea class="field" id="outNote" placeholder="Una nota (opcional)" maxlength="300">${ed && ed.note ? esc(ed.note) : ""}</textarea>
    <div style="font-size:12.5px;color:#8A8065;margin-bottom:-4px">Fecha y hora</div><input class="field" type="datetime-local" id="outWhen" value="${nowLocal(ed ? ed.taken_at : undefined)}">
    ${!ed && S.camPhoto ? `<img class="campv" id="camPv" alt="">` : ""}
    ${photoRow}
    ${addrSearchHtml()}
    <div style="font-size:13px;color:#8A8065;margin-top:2px">¿Dónde fue? Arrastra el mapa para ajustar el punto.</div>
    <div class="outmap" id="outMap"></div>
    <div class="pickaddr" id="pickAddr"></div>
    <div class="amsg" id="outMsg" style="text-align:left;color:#EA5440"></div>
    </div><div class="psfoot"><button class="cancel" data-act="${closeAct}">Cancelar</button><button class="opt" data-act="${ed ? "update-outing" : "save-outing"}">${ed ? "Guardar cambios" : "Guardar"}</button></div>
  </div></div>`;
}
// Mini-mapa del formulario: un pin fijo al centro; arrastrar el mapa mueve el punto.

// Herramientas de los mapas de formulario: vista satélite, "estoy aquí" y punto azul en vivo.
function addMapTools(map: any, el: HTMLElement, opts: { follow: boolean; move: (lat: number, lng: number) => void }) {
  const bar = document.createElement("div"); bar.className = "maptools";
  bar.innerHTML = `<button type="button" class="mt sat" aria-label="Vista satélite">🛰️</button><button type="button" class="mt here" aria-label="Estoy aquí">◎</button>`;
  el.appendChild(bar);
  const dot = document.createElement("div"); dot.className = "livedot";
  let live: { lat: number; lng: number } | null = S.myPos ? { lat: S.myPos.lat, lng: S.myPos.lng } : null;
  let mk: any = null; let follow = opts.follow; let satOn = false;
  const paint = () => { if (!live) return; if (!mk) mk = new maplibregl.Marker({ element: dot }).setLngLat([live.lng, live.lat]).addTo(map); else mk.setLngLat([live.lng, live.lat]); };
  const ensureSat = () => {
    if (!map.getSource("sat")) {
      map.addSource("sat", { type: "raster", tiles: ["https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"], tileSize: 256, maxzoom: 19, attribution: "Esri" } as any);
      map.addLayer({ id: "sat", type: "raster", source: "sat", layout: { visibility: "none" } });
    }
  };
  const doSat = () => { ensureSat(); satOn = !satOn; map.setLayoutProperty("sat", "visibility", satOn ? "visible" : "none"); bar.querySelector(".sat")!.classList.toggle("on", satOn); if (satOn && map.getZoom() < 18) map.easeTo({ zoom: 18, duration: 400 }); };
  bar.querySelector(".sat")!.addEventListener("click", () => { if (map.isStyleLoaded()) doSat(); else map.once("load", doSat); });
  const go = (lat: number, lng: number) => { map.easeTo({ center: [lng, lat], zoom: Math.max(map.getZoom(), 17), duration: 500 }); opts.move(lat, lng); };
  bar.querySelector(".here")!.addEventListener("click", () => { follow = true; if (live) go(live.lat, live.lng); else navigator.geolocation?.getCurrentPosition((p) => go(p.coords.latitude, p.coords.longitude)); });
  map.on("dragstart", () => { follow = false; });
  if (map.loaded()) paint(); else map.on("load", paint);
  let wid: number | null = null;
  if ("geolocation" in navigator) wid = navigator.geolocation.watchPosition((p) => {
    if (S.outMap !== map) { if (wid != null) navigator.geolocation.clearWatch(wid); return; }
    live = { lat: p.coords.latitude, lng: p.coords.longitude }; paint();
    if (follow) { map.easeTo({ center: [live.lng, live.lat], duration: 600 }); opts.move(live.lat, live.lng); }
  }, () => {}, { enableHighAccuracy: true, maximumAge: 5000 });
}
function initOutMap() {
  const el = $("outMap"); if (!el) return;
  killMap("outMap");
  // Al editar arrancamos en el punto ya guardado; al crear, en tu ubicación.
  const start: [number, number] = S.newOutingPos ? [S.newOutingPos.lng, S.newOutingPos.lat] : (S.myPos ? [S.myPos.lng, S.myPos.lat] : [-56.1881, -34.9078]);
  S.newOutingPos = { lat: start[1], lng: start[0] };
  const map = new maplibregl.Map({ container: "outMap", style: "https://tiles.openfreemap.org/styles/liberty", center: start, zoom: 15, maxZoom: 20, attributionControl: false as any });
  S.outMap = map;
  const pin = document.createElement("div"); pin.className = "outpin"; pin.innerHTML = `<div class="p">${SVG.pin.replace("currentColor", "#fff")}</div><div class="s"></div>`; el.appendChild(pin);
  const sync = () => { const c = map.getCenter(); S.newOutingPos = { lat: c.lat, lng: c.lng }; pickAddrUpdate(c.lat, c.lng); };
  map.on("moveend", sync);
  addMapTools(map, el, { follow: !!S.camPhoto && !S.editOuting, move: (la, lo) => { S.newOutingPos = { lat: la, lng: lo }; pickAddrUpdate(la, lo); } });
  map.on("load", () => {
    addBuildings(map);
    if (!S.editOuting && !S.myPos && "geolocation" in navigator) navigator.geolocation.getCurrentPosition((p) => { map.easeTo({ center: [p.coords.longitude, p.coords.latitude], zoom: 15, duration: 0 }); sync(); }, () => { }, { enableHighAccuracy: true, timeout: 12000 });
  });
  new ResizeObserver(() => S.outMap && S.outMap.resize()).observe(el);
}
// Mini-mapa del formulario de lugares: pin fijo al centro, arrastrar el mapa mueve el punto.
function initPlaceMap() {
  const el = $("placeMap"); if (!el) return;
  killMap("outMap");
  const start: [number, number] = S.newPlacePos ? [S.newPlacePos.lng, S.newPlacePos.lat] : (S.myPos ? [S.myPos.lng, S.myPos.lat] : [-56.1881, -34.9078]);
  S.newPlacePos = { lat: start[1], lng: start[0] };
  const map = new maplibregl.Map({ container: "placeMap", style: "https://tiles.openfreemap.org/styles/liberty", center: start, zoom: 15, maxZoom: 20, attributionControl: false as any });
  S.outMap = map;
  const pin = document.createElement("div"); pin.className = "outpin"; pin.innerHTML = `<div class="p">${SVG.pin.replace("currentColor", "#fff")}</div><div class="s"></div>`; el.appendChild(pin);
  const sync = () => { const c = map.getCenter(); S.newPlacePos = { lat: c.lat, lng: c.lng }; pickAddrUpdate(c.lat, c.lng); };
  map.on("moveend", sync);
  addMapTools(map, el, { follow: false, move: (la, lo) => { S.newPlacePos = { lat: la, lng: lo }; pickAddrUpdate(la, lo); } });
  map.on("load", () => {
    addBuildings(map);
    if (!S.editPlace && !S.myPos && "geolocation" in navigator) navigator.geolocation.getCurrentPosition((p) => { map.easeTo({ center: [p.coords.longitude, p.coords.latitude], zoom: 15, duration: 0 }); sync(); }, () => { }, { enableHighAccuracy: true, timeout: 12000 });
  });
  new ResizeObserver(() => S.outMap && S.outMap.resize()).observe(el);
}

// Confirmación antes de borrar algo (lugar o salida).
function confirmDelOverlay() {
  const c = S.confirmDel!;
  const what = c.kind === "place" ? "el lugar" : "la salida";
  return `<div class="ovl cfovl" data-act="confirm-no"><div class="confirm">
    <div class="cf-ic">${SVG.trash}</div>
    <div class="cf-t">¿Borrar ${what}?</div>
    <div class="cf-s">“${esc(c.name)}” se va a eliminar. Esto no se puede deshacer.</div>
    <button class="opt cf-del" data-act="confirm-yes">Sí, borrar</button>
    <button class="cancel" data-act="confirm-no">Cancelar</button>
  </div></div>`;
}

// ---------- overlays sharing ----------
function pauseOverlay() {
  return `<div class="ovl" data-act="close-pause"><div class="psheet">
    <div style="font-size:19px;font-weight:800">Pausar mi ubicación</div>
    <div style="font-size:14px;color:#8A8065;line-height:1.45">${esc(S.partner?.name ?? "La otra persona")} va a ver que estás en pausa. Vuelves a compartir cuando quieras.</div>
    <button class="opt" data-pause="30">30 minutos</button>
    <button class="opt" data-pause="120">2 horas</button>
    <button class="opt" data-pause="720">Hasta más tarde</button>
    <button class="cancel" data-act="close-pause">Cancelar</button>
  </div></div>`;
}
const INBOX_ICON: Record<string, string> = { my_hug: "corazon", my_msg: "corazon", hug: "corazon", msg: "corazon", near: "pin", places: "casa", stop: "globo", dates: "calendario" };
function inboxWhen(ts: number) {
  const d = new Date(ts), n = new Date();
  const hm = d.toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit" });
  if (d.toDateString() === n.toDateString()) return "Hoy " + hm;
  const y = new Date(n.getTime() - 86400_000);
  if (d.toDateString() === y.toDateString()) return "Ayer " + hm;
  return d.toLocaleDateString("es", { day: "numeric", month: "short" }) + " " + hm;
}
const CHAT_KINDS = ["msg", "hug", "my_msg", "my_hug"];
const EMOJIS = "😀😂🥹😍🥰😘😎🤗😴🥺😭😡🤔🙄😅🤣😉😋🤤🥳🫶❤️🧡💛💚💙💜🩷💕💖💗💘💝🔥✨🎉🎂🍕🍔🍦🍫☕🍻🌙☀️🌧️🐶🦭🐾👍👏🙏💪👀💤🫂😮‍💨".match(/\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic})*/gu) ?? [];
function chatName() { return S.who === "mari" ? "Bray" : "Mari"; }
function chatDay(ts: number) { const d = new Date(ts), n = new Date(); if (d.toDateString() === n.toDateString()) return "Hoy"; if (d.toDateString() === new Date(n.getTime() - 86400_000).toDateString()) return "Ayer"; return d.toLocaleDateString("es", { weekday: "short", day: "numeric", month: "short" }); }
function inboxOverlay() {
  const it = S.inboxItems;
  const hm = (ts: number) => new Date(ts).toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit", hour12: false });
  const bub = (m: any) => {
    const mine = m.kind.startsWith("my_"); const hug = m.kind.endsWith("hug"); const body = String(m.body ?? "");
    const img = body.startsWith("img:") ? body.slice(4) : "";
    const src = img.startsWith("blob:") || img.startsWith("data:") ? img : img ? `${API}/chatphoto/${img}?t=${getToken()}` : "";
    const inner = img ? `<img class="bimg" src="${src}" alt="Foto" loading="lazy">` : `<span class="btx">${hug ? "🤗 Abrazo" : esc(body)}</span>`;
    return `<div class="bub ${mine ? "me" : "her"}${img ? " pic" : ""}">${inner}<span class="bts">${hm(m.ts)}</span></div>`;
  };
  let list = "";
  if (it === null) list = `<div class="sempty">Cargando…</div>`;
  else {
    const a = it.filter((m) => CHAT_KINDS.includes(m.kind)).reverse();
    if (!a.length) list = `<div class="sempty">Aún no hay mensajes. Escribe algo abajo.</div>`;
    let nd = false, lastDay = "";
    for (const m of a) {
      const dd = chatDay(m.ts); if (dd !== lastDay) { lastDay = dd; list += `<div class="dsep"><span>${esc(dd)}</span></div>`; }
      if (!nd && !m.read && !m.kind.startsWith("my_")) { nd = true; list += `<div class="newdiv"><span>Mensajes nuevos</span></div>`; }
      list += bub(m);
    }
  }
  const av = S.who === "mari" ? "leon" : "terrier";
  const emo = S.emojiOpen ? `<div class="emopan">${EMOJIS.map((e) => `<button type="button" data-act="chat-emo" data-e="${e}">${e}</button>`).join("")}</div>` : "";
  const hearts = Array.from({ length: 16 }, (_, i) => `<i class="fh" style="left:${(i * 37 + 8) % 96}%;font-size:${12 + (i * 7) % 16}px;animation-delay:${-(i * 1.7) % 14}s;animation-duration:${11 + (i * 3) % 9}s">${i % 3 === 0 ? "🧡" : i % 3 === 1 ? "❤️" : "🩷"}</i>`).join("");
  return `<div class="ovl" data-act="close-inbox"><div class="psheet full sfull chatbg"><div class="fhearts" aria-hidden="true">${hearts}</div><div class="chead"><button class="sback" data-act="close-inbox" aria-label="Volver">‹</button><div class="cav"><img src="icons/${av}.png" alt=""></div><div class="cnm">${chatName()}</div>${snapChip()}</div><div class="inlist" style="max-height:none;flex:1">${list}</div>${emo}<div class="chatbar"><button type="button" class="cib" data-act="chat-emoji" aria-label="Emojis"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="9.2"/><path d="M8 14.2c1 1.6 2.4 2.4 4 2.4s3-.8 4-2.4"/><circle cx="9" cy="9.8" r=".6" fill="currentColor"/><circle cx="15" cy="9.8" r=".6" fill="currentColor"/></svg></button><input id="chatIn" maxlength="500" placeholder="Mensaje" autocomplete="off"><button type="button" class="cib" data-act="chat-attach" aria-label="Enviar foto"><svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20.5 11.5l-8 8a5 5 0 0 1-7-7l8.5-8.5a3.4 3.4 0 0 1 4.8 4.8l-8.4 8.4a1.8 1.8 0 0 1-2.5-2.5l7.6-7.6"/></svg></button><button type="button" class="cib" data-act="chat-cam" aria-label="Sacar foto"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8.5h3l1.6-2.5h6.8L17 8.5h3a1 1 0 0 1 1 1V18a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9.5a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.4" r="3.6"/></svg></button><button class="chsend" data-act="chat-send" aria-label="Enviar">➤</button></div><input type="file" id="chatFile" accept="image/*" style="display:none"><input type="file" id="chatCam" accept="image/*" capture="environment" style="display:none"></div></div>`;
}
function avisosOverlay() {
  const it = S.inboxItems;
  const day = (ts: number) => { const d = new Date(ts), n = new Date(); if (d.toDateString() === n.toDateString()) return "Hoy"; if (d.toDateString() === new Date(n.getTime() - 86400_000).toDateString()) return "Ayer"; return d.toLocaleDateString("es", { weekday: "long", day: "numeric", month: "short" }); };
  let list = "";
  if (it === null) list = `<div class="sempty">Cargando…</div>`;
  else {
    const a = it.filter((m) => !CHAT_KINDS.includes(m.kind));
    if (!a.length) list = petEmpty("sleep", "Todo tranquilo", "Aquí van a aparecer las llegadas, las salidas y los recordatorios de fechas.");
    let last = "";
    for (const m of a) { const dd = day(m.ts); if (dd !== last) { last = dd; list += `<div class="avday">${esc(dd)}</div>`; } list += `<div class="avrow${m.read ? "" : " unr"}"><div class="inic">${m.kind === "stop" ? ICON(ptAnimal() + "_sleep") : ICON(INBOX_ICON[m.kind] ?? "estrella")}</div><div class="intx"><div class="int">${esc(m.body)}</div></div><div class="avw">${esc(new Date(m.ts).toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit" }))}</div></div>`; }
  }
  return `<div class="ovl" data-act="close-avisos"><div class="psheet full sfull"><div class="shead"><button class="sback" data-act="close-avisos" aria-label="Volver">‹</button><div style="font-size:19px;font-weight:800">Avisos</div></div><div class="inlist" style="max-height:none;flex:1;gap:4px">${list}</div></div></div>`;
}
async function sendChat() {
  const inp = $("chatIn") as HTMLInputElement | null; const text = (inp?.value ?? "").replace(/[ \t]+/g, " ").trim(); if (!text) return;
  if (Date.now() - hugAt < 2_000) { toast("Espera unos segundos"); return; }
  hugAt = Date.now();
  S.inboxItems = [{ id: -Date.now(), kind: "my_msg", title: "Tú", body: text, ts: Date.now(), read: 1 }, ...(S.inboxItems ?? [])];
  renderTab();
  const r = await call("POST", "/api/msg", { text });
  if (r.status !== 200) toast("No se pudo enviar");
}
async function shrinkImage(f: File): Promise<Blob> {
  const url = URL.createObjectURL(f);
  try {
    const img = await new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error("img")); i.src = url; });
    const k = Math.min(1, 1600 / Math.max(img.width, img.height)); const cv = document.createElement("canvas"); cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
    cv.getContext("2d")!.drawImage(img, 0, 0, cv.width, cv.height);
    return await new Promise<Blob>((ok, no) => cv.toBlob((b) => (b ? ok(b) : no(new Error("blob"))), "image/jpeg", 0.82));
  } finally { URL.revokeObjectURL(url); }
}
async function sendChatPhoto(f: File) {
  if (Date.now() - hugAt < 1_500) { toast("Espera unos segundos"); return; }
  hugAt = Date.now();
  try {
    const blob = await shrinkImage(f); const local = URL.createObjectURL(blob);
    S.inboxItems = [{ id: -Date.now(), kind: "my_msg", title: "Tú", body: "img:" + local, ts: Date.now(), read: 1 }, ...(S.inboxItems ?? [])]; renderTab();
    const res = await fetch(`${API}/api/msg/photo`, { method: "POST", headers: { Authorization: `Bearer ${getToken()}`, "Content-Type": "image/jpeg" }, body: blob });
    if (!res.ok) toast("No se pudo enviar la foto");
  } catch { toast("No se pudo enviar la foto"); }
}
async function loadInbox(openIt: boolean, scope: "chat" | "avisos" = "chat") {
  const r = await call<any>("GET", "/api/inbox");
  if (r.status !== 200) return;
  const nu = r.data.unread ?? 0, na = r.data.unread_av ?? 0; const changed = nu !== S.unread || na !== S.unreadAv; S.unread = nu; S.unreadAv = na;
  if (openIt) {
    S.inboxItems = r.data.items ?? [];
    if (S.inbox || S.avisos) renderTab();
    const pend = scope === "chat" ? S.unread : S.unreadAv;
    if (pend > 0) call("POST", "/api/inbox/read", { scope }).then(() => { if (scope === "chat") S.unread = 0; else S.unreadAv = 0; });
  } else if (changed && S.view === "app" && !S.person && !S.settings && !S.addPlace && !S.editPlace && !S.dateForm) bgRender();
}
// ---------- actualización por aire (solo la parte web; lo nativo va por APK) ----------
// Al abrir: confirma que esta versión arrancó bien (si no, el plugin vuelve solo a la anterior),
// revisa si hay una versión nueva, la baja en segundo plano y la deja lista para el próximo arranque.
// Se confirma al arrancar sin importar la pantalla: si esta versión rompiera el arranque, no se confirma y el plugin vuelve a la anterior.
if (Capacitor.isNativePlatform()) setTimeout(() => { CapacitorUpdater.notifyAppReady().catch(() => { }); }, 3000);
const otaLog = (m: string) => { try { localStorage.setItem("near_ota", m); } catch { } if (S.settings) renderTab(); };
async function otaCheck(manual = false) {
  if (!Capacitor.isNativePlatform()) return;
  try {
    const info = await CapApp.getInfo();
    const cur = await CapacitorUpdater.current();
    otaLog("Buscando actualizaciones…");
    const r = await call<{ version?: string; url?: string; minNative?: number }>("GET", "/api/ota/latest");
    if (r.status !== 200 || !r.data) { otaLog("No se pudo consultar si hay actualización (servidor: " + r.status + "). Se reintenta al abrir la app."); return; }
    const m = r.data;
    if (!m.version || !m.url) { otaLog("No hay actualizaciones nuevas"); return; }
    if (m.version === cur.bundle.version) { otaLog("Todo al día · versión " + m.version); return; }
    if ((m.minNative ?? 0) > Number(info.build)) { otaLog("Esta actualización necesita instalar la app nueva (APK)"); return; }
    otaLog("Descargando actualización " + m.version + "…");
    const b = await CapacitorUpdater.download({ url: m.url, version: m.version });
    await CapacitorUpdater.next({ id: b.id });
    otaLog("Actualización " + m.version + " descargada · se aplica al cerrar y volver a abrir la app");
    if (manual) await CapacitorUpdater.set({ id: b.id }).catch(() => { });
  } catch (e: any) { otaLog("Falló la actualización. Detalle: " + String(e?.message ?? e).slice(0, 260)); }
}
async function loadVersions() {
  let mine = "web";
  try { if (Capacitor.isNativePlatform()) { mine = (await CapApp.getInfo()).version; const cb = (await CapacitorUpdater.current()).bundle.version; if (cb && cb !== "builtin") mine += " · " + cb; } } catch { }
  S.ver = { mine, partner: S.ver?.partner ?? null };
  if (S.settings) renderTab();
  try {
    if (mine !== "web") await call("PUT", "/api/app-version", { version: mine });
    const r = await call<any>("GET", "/api/app-version");
    if (r.status === 200) { S.ver = { mine, partner: r.data?.partner?.version ?? null }; if (S.settings) renderTab(); }
  } catch { }
}
function settingsOverlay() {
  const on = S.sharing;
  return `<div class="ovl" data-act="close-settings"><div class="psheet full sfull">
    <div class="shead"><button class="sback" data-act="close-settings" aria-label="Volver">‹</button><div style="font-size:19px;font-weight:800">Ajustes y privacidad</div></div>
    <div class="setrow" data-act="toggle"><div style="min-width:0"><div style="font-weight:800;font-size:15px">Compartir mi ubicación</div><div style="font-size:12.5px;color:#8A8065;margin-top:1px">${on ? (S.partner?.name ?? "La otra persona") + " te ve en vivo" : "Sin compartir · nadie te ve ahora"}</div></div><div class="sw${on ? " on" : ""}"><i></i></div></div>
    <div class="setrow" data-act="open-places"><div style="min-width:0"><div style="font-weight:800;font-size:15px">Mis lugares</div><div style="font-size:12.5px;color:#8A8065;margin-top:1px">${(S.places ?? []).length ? (S.places ?? []).length + " guardados" : "Casa, trabajo, favoritos"} · editar o eliminar</div></div><span style="font-size:20px;color:#B8B29A">›</span></div>
    <div style="font-size:13px;font-weight:800;color:#8A8065;margin:6px 2px 0">Avisos (notificaciones)</div>
    ${(() => { const n = S.notif ?? { master: true, hug: true, msg: true, near: true, places: true, stop: true, dates: true }; const row = (k: string, t: string, sub: string, dis = false) => `<div class="setrow${dis ? " dis" : ""}" data-nk="${k}"><div style="min-width:0"><div style="font-weight:800;font-size:15px">${t}</div><div style="font-size:12.5px;color:#8A8065;margin-top:1px">${sub}</div></div><div class="sw${(n as any)[k] ? " on" : ""}"><i></i></div></div>`; const d = !n.master; const keys = ["hug", "msg", "near", "places", "stop", "dates"]; const onN = keys.filter((k) => (n as any)[k]).length; const list = row("hug", "Abrazos", "Cuando te mandan un abrazo", d) + row("msg", "Avisos escritos", "“Ya estoy lista”, “Estoy afuera”…", d) + row("near", "Estamos cerca", "Cuando están a menos de 100 m", d) + row("places", "Llegadas y salidas", "Cuando llega o sale de un lugar guardado", d) + row("stop", "Dejó de compartir", "Cuando apaga su ubicación", d) + row("dates", "Fechas", "Recordatorios del calendario", d); return row("master", "Todos los avisos", n.master ? "Prendidos" : "Apagados · no te llega ninguno") + `<div class="setrow${d ? " dis" : ""}" data-act="toggle-notif-list"><div style="min-width:0"><div style="font-weight:800;font-size:15px">Elegir qué avisos recibir</div><div style="font-size:12.5px;color:#8A8065;margin-top:1px">${onN} de ${keys.length} prendidos</div></div><span class="chev${S.notifOpen ? " open" : ""}">›</span></div>` + (S.notifOpen ? `<div class="sublist">${list}</div>` : ""); })()}
    <div style="font-size:13px;font-weight:800;color:#8A8065;margin:6px 2px 0">Versión de la app</div>
    <div class="setrow" style="cursor:default"><div style="min-width:0"><div style="font-weight:800;font-size:15px">Mi versión: ${esc(S.ver?.mine ?? "…")}</div><div style="font-size:12.5px;color:#8A8065;margin-top:1px">${esc(S.partner?.name ?? "La otra persona")}: ${esc(S.ver ? (S.ver.partner ?? "aún no reportó") : "…")}</div></div></div>
    <div class="setrow" data-act="ota-now"><div style="min-width:0"><div style="font-weight:800;font-size:15px">Buscar actualización</div><div style="font-size:12.5px;color:#8A8065;margin-top:1px">${esc(localStorage.getItem("near_ota") ?? "Toca para buscar ahora")}</div></div></div>
    <div style="font-size:13px;font-weight:800;color:#8A8065;margin:6px 2px 0">Cómo funciona</div>
    <div class="priv"><div class="pic" style="background:linear-gradient(150deg,#E4F6DD,#C9ECBD)"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#3E8A4B" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg></div><div class="tx">Los dos se ven igual. Nadie activa la ubicación del otro.</div></div>
    <div class="priv"><div class="pic" style="background:linear-gradient(150deg,#FFF0CE,#FFDF9E)">${SVG.bell}</div><div class="tx">Si dejas de compartir, a ${esc(S.partner?.name ?? "la otra persona")} le aparece que no compartes. Nada a escondidas.</div></div>
    <button class="cancel" data-act="close-settings">Cerrar</button>
  </div></div>`;
}

// ---------- buscador del mapa ----------
let searchMk: any = null;
function clearSearchPin() { if (searchMk) { try { searchMk.remove(); } catch { } searchMk = null; } document.getElementById("spcard")?.remove(); }
function showSearchHit(h: Hit) {
  if (!S.map) return; clearSearchPin(); S.userMoved = true;
  const el = document.createElement("div"); el.className = "outpin spin"; el.innerHTML = `<div class="p">${SVG.pin.replace("currentColor", "#fff")}</div><div class="s"></div>`;
  searchMk = new maplibregl.Marker({ element: el, anchor: "bottom" }).setLngLat([h.lng, h.lat]).addTo(S.map);
  S.map.flyTo({ center: [h.lng, h.lat], zoom: Math.max(S.map.getZoom(), 17.5), duration: 700 });
  const card = document.createElement("div"); card.id = "spcard"; card.className = "spcard";
  card.innerHTML = `<div class="spt">${esc(h.label)}</div>${h.sub ? `<div class="sps">${esc(h.sub)}</div>` : ""}<div class="spb"><button type="button" data-sp="save">Guardar como lugar</button><button type="button" data-sp="go">Cómo llegar</button><button type="button" data-sp="x" class="g">Cerrar</button></div>`;
  $("stage")?.appendChild(card);
  card.addEventListener("click", (e) => {
    const k = (e.target as HTMLElement).getAttribute("data-sp"); if (!k) return;
    if (k === "x") clearSearchPin();
    else if (k === "go") { clearSearchPin(); void showRoute({ lat: h.lat, lng: h.lng }, h.label); }
    else if (k === "save") { clearSearchPin(); S.newPlacePos = { lat: h.lat, lng: h.lng }; S.addPlace = true; S.editPlace = null; renderTab(); }
  });
}
function openSearch(pick?: (h: Hit) => void) {
  if (document.getElementById("srchovl")) return;
  const c = S.map?.getCenter?.(); const lat = c?.lat ?? S.myPos?.lat ?? -31.3833, lng = c?.lng ?? S.myPos?.lng ?? -57.9667;
  const o = document.createElement("div"); o.id = "srchovl"; o.className = "srchovl";
  o.innerHTML = `<div class="srchbar"><input id="sq" class="sqin" placeholder="Dirección, comercio o lugar…" autocomplete="off" enterkeyhint="search"><button type="button" class="sqx" id="sqx">Cancelar</button></div><div id="sres" class="sres">${pick ? "" : `<div class="sempty">Prueba con “Elías Pascal 952”, “iglesia” o el nombre de un comercio.</div>`}</div>`;
  ($("stage") ?? document.body).appendChild(o);
  const inp = $("sq") as HTMLInputElement, box = $("sres")!; setTimeout(() => inp.focus(), 50);
  const close = () => o.remove();
  $("sqx")!.onclick = close;
  let tm: number | undefined, seq = 0;
  // Al elegir dónde es un plan: arriba se puede usar tal cual lo escrito ("la casa de Juan") y sin escribir salen los lugares guardados.
  const own: Hit[] = pick ? (S.places ?? []).map((p) => ({ label: p.name, sub: "Lugar guardado", lat: p.lat, lng: p.lng, kind: "place" as const })) : [];
  const render = (hits: Hit[], loading: boolean, q: string) => {
    const free = pick && q ? 1 : 0; if (free) hits = [{ label: q, sub: "Usar tal como lo escribí", lat: NaN, lng: NaN, kind: "geo" }, ...hits]; else if (pick) hits = own;
    if (!hits.length) { box.innerHTML = `<div class="sempty">${loading ? "Buscando…" : q.length < 3 ? "Escribe al menos 3 letras." : "Sin resultados. Prueba con la calle y el número, o solo el nombre."}</div>`; return; }
    box.innerHTML = hits.map((h, i) => `<button type="button" class="sr" data-i="${i}"><span class="si">${h.kind === "place" ? "⭐" : h.kind === "poi" ? "🏪" : h.kind === "approx" ? "≈" : "📍"}</span><span class="st"><b>${esc(h.label)}</b>${h.sub ? `<i>${esc(h.sub)}</i>` : ""}</span></button>`).join("") + (loading ? `<div class="sempty">Buscando más…</div>` : "");
    box.querySelectorAll<HTMLButtonElement>(".sr").forEach((b) => (b.onclick = () => { const h = hits[+b.dataset.i!]; close(); if (pick) pick(h); else showSearchHit(h); }));
  };
  if (pick) render([], false, ""); inp.oninput = () => {
    clearTimeout(tm); const q = inp.value.trim(); const my = ++seq;
    if (q.length < 3) { render([], false, q); return; }
    tm = window.setTimeout(async () => {
      const acc: Hit[] = []; const push = (hs: Hit[], done: boolean) => { if (my !== seq) return; for (const h of hs) if (!acc.some((a) => Math.hypot(a.lat - h.lat, a.lng - h.lng) < 0.0002 && a.kind !== "approx" && h.kind !== "approx" || (a.label === h.label && a.sub === h.sub))) acc.push(h); render(acc, !done, q); };
      const nq = q.toLowerCase();
      const mine: Hit[] = (S.places ?? []).filter((p) => p.name.toLowerCase().includes(nq)).slice(0, 3).map((p) => ({ label: p.name, sub: "Lugar guardado", lat: p.lat, lng: p.lng, kind: "place" as const }));
      push(mine, false);
      let pending = 3; const fin = () => { if (--pending === 0) push([], true); };
      searchAddress(q, lat, lng).then((h) => push(h.filter((x) => x.kind === "addr"), false)).catch(() => { }).finally(fin);
      searchPoi(q, lat, lng).then((h) => push(h, false)).catch(() => { }).finally(fin);
      call<any>("GET", `/api/geocode/search?q=${encodeURIComponent(q)}&lat=${lat.toFixed(3)}&lng=${lng.toFixed(3)}`).then((r) => { if (r.status === 200) push((r.data?.results ?? []).map((x: any) => ({ label: String(x.label).replace(/ \(sin número exacto\)$/, ""), sub: /sin número exacto/.test(x.label) ? "Sin número exacto" : undefined, lat: x.lat, lng: x.lng, kind: "geo" as const })), false); }).catch(() => { }).finally(fin);
    }, 350);
  };
}

// ---------- acciones ----------
async function sendQuick(text: string) {
  text = text.trim(); if (!text) { toast("Escribe un mensaje"); return; }
  if (Date.now() - hugAt < 5_000) { toast("Espera unos segundos"); return; }
  hugAt = Date.now(); S.person = null; renderTab();
  const r = await call("POST", "/api/msg", { text });
  toast(r.status === 200 ? `Aviso enviado a ${S.partner?.name ?? "la otra persona"}` : "No se pudo enviar", myAnimal());
}
async function setSharing(enabled: boolean, pauseMin = 0) {
  S.sharing = enabled && !pauseMin;
  S.pausedUntil = pauseMin ? Date.now() + pauseMin * 60000 : null;
  await call("PUT", "/api/sharing", { enabled, pause_minutes: pauseMin });
  if (enabled && !pauseMin) await startSharing((m) => toast(m), onOwnPoint);
  else { await stopSharing(); if (pauseMin) toast(`Le avisamos a ${S.partner?.name ?? "la otra persona"} que pausaste`); }
  renderTab();
}
async function savePlace() {
  const name = (($("placeName") as HTMLInputElement)?.value || "").trim();
  const msg = $("placeMsg");
  if (!name) { if (msg) msg.textContent = "Pon un nombre."; return; }
  const pos = S.newPlacePos ?? S.myPos;
  if (!pos) { if (msg) msg.textContent = "Mueve el mapa al lugar que quieres guardar."; return; }
  if (msg) msg.textContent = "Guardando…";
  const r = await call<any>("POST", "/api/places", { name, icon: S.newIcon, lat: pos.lat, lng: pos.lng });
  if (r.status === 200) { S.addPlace = false; S.newPlacePos = null; await loadPlaces(); renderTab(); celebrate("Lugar guardado"); }
  else if (msg) msg.textContent = r.data?.error ?? "No se pudo guardar.";
}
async function updatePlace() {
  const ed = S.editPlace; if (!ed) return;
  const name = (($("placeName") as HTMLInputElement)?.value || "").trim();
  const msg = $("placeMsg");
  if (!name) { if (msg) msg.textContent = "Pon un nombre."; return; }
  const pos = S.newPlacePos ?? { lat: ed.lat, lng: ed.lng };
  if (msg) msg.textContent = "Guardando…";
  const r = await call<any>("PUT", "/api/places/" + ed.id, { name, icon: S.newIcon, lat: pos.lat, lng: pos.lng, radius: ed.radius });
  if (r.status === 200) { S.editPlace = null; S.newPlacePos = null; await loadPlaces(); renderTab(); celebrate("Lugar actualizado"); }
  else if (msg) msg.textContent = r.data?.error ?? "No se pudo guardar.";
}
async function delPlace(id: string) {
  await call("DELETE", "/api/places/" + id);
  await loadPlaces(); renderTab();
}
function resizeImage(file: File): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const max = 1280; let { width, height } = img;
      if (width > max || height > max) { if (width > height) { height = Math.round(height * max / width); width = max; } else { width = Math.round(width * max / height); height = max; } }
      const cv = document.createElement("canvas"); cv.width = width; cv.height = height;
      cv.getContext("2d")!.drawImage(img, 0, 0, width, height);
      cv.toBlob((b) => b ? resolve(b) : reject(new Error("no se pudo procesar")), "image/jpeg", 0.82);
    };
    img.onerror = () => reject(new Error("imagen inválida"));
    img.src = URL.createObjectURL(file);
  });
}
// Todo pasa primero por el teléfono (bandeja de salida): así funciona igual con o sin internet.
async function toBlobs(files: File[], onProgress?: (i: number) => void) {
  const out: { id: string; blob: Blob }[] = []; let bad = 0, i = 0;
  for (const f of files) { onProgress?.(++i); try { out.push({ id: newId(), blob: await resizeImage(f) }); } catch { bad++; } }
  return { out, bad };
}
const savedTx = () => net.off ? "Guardado. Se publica al volver internet" : "Recuerdo guardado";
async function saveOuting() {
  const title0 = (($("outTitle") as HTMLInputElement)?.value || "").trim();
  const note = (($("outNote") as HTMLTextAreaElement)?.value || "").trim();
  const msg = $("outMsg");
  if (S.busy) return; S.busy = true;
  if (msg) msg.textContent = "Guardando…";
  const pos = S.newOutingPos ?? S.myPos;
  const whenV = ($("outWhen") as HTMLInputElement | null)?.value; const when = whenV ? new Date(whenV).getTime() : NaN;
  const taken = isFinite(when) ? when : Date.now(), title = title0 || "Momento del " + fmtDay(taken);
  const files = [...(S.camPhoto ? [S.camPhoto] : []), ...Array.from(($("outPhoto") as HTMLInputElement)?.files ?? [])].slice(0, 30);
  try {
    const { out, bad } = await toBlobs(files, (i) => { if (msg && files.length > 1) msg.textContent = `Preparando foto ${i} de ${files.length}…`; });
    await addPend({ id: newId(), title, note, taken_at: taken, lat: pos?.lat ?? null, lng: pos?.lng ?? null, photos: out, posted: false });
    S.addOuting = false; S.newOutingPos = null; S.camPhoto = null; S.tab = "salidas"; renderTab(); celebrate(bad ? `Guardado, pero ${bad} ${bad === 1 ? "foto no se pudo leer" : "fotos no se pudieron leer"}` : savedTx());
  } catch { if (msg) msg.textContent = "No se pudo guardar en el teléfono. ¿Queda espacio libre?"; } finally { S.busy = false; }
}
async function updateOuting() {
  const ed = S.editOuting; if (!ed) return;
  const whenV = ($("outWhen") as HTMLInputElement | null)?.value, w = whenV && whenV !== nowLocal(ed.taken_at) ? new Date(whenV).getTime() : NaN, taken_at = isFinite(w) ? w : ed.taken_at;
  let title = (($("outTitle") as HTMLInputElement)?.value || "").trim();
  const note = (($("outNote") as HTMLTextAreaElement)?.value || "").trim();
  const msg = $("outMsg");
  if (!title) { if (msg) msg.textContent = "Pon un título."; return; }
  if (title === "Momento del " + fmtDay(ed.taken_at)) title = "Momento del " + fmtDay(taken_at); // el título automático sigue a la fecha
  if (S.busy) return; S.busy = true;
  if (msg) msg.textContent = "Guardando…";
  const pos = S.newOutingPos ?? (ed.lat != null ? { lat: ed.lat, lng: ed.lng! } : S.myPos);
  const pq = pendingOf(ed.id);
  if (pq) await editPend(ed.id, { title, note, taken_at, lat: pos?.lat ?? null, lng: pos?.lng ?? null });
  const r = pq ? { status: 200, data: null as any } : await call<any>("PUT", "/api/outings/" + ed.id, { title, note, taken_at, lat: pos?.lat, lng: pos?.lng });
  S.busy = false;
  if (r.status === 200) { S.editOuting = null; S.newOutingPos = null; await loadOutings(); renderTab(); celebrate("Momento actualizado"); }
  else if (msg) msg.textContent = r.data?.error ?? "No se pudo.";
}
async function delOuting(id: string) {
  if (pendingOf(id)) await dropPend(id);
  else { const r = await call("DELETE", "/api/outings/" + id); if (r.status !== 200 && r.status !== 404) toast(net.off ? "Para eliminarlo hace falta internet" : "No se pudo eliminar"); }
  await loadOutings(); renderTab();
}

// Arrastrar una foto al inicio de la galería = portada. Se activa con pulsación larga.
let dragEnd = 0;
{
  let el: HTMLElement | null = null, timer = 0, drag = false, sx = 0;
  const reset = () => { clearTimeout(timer); if (el) { el.style.transform = ""; el.style.zIndex = ""; el.classList.remove("lift"); } el = null; drag = false; };
  document.addEventListener("pointerdown", (e) => {
    const g = (e.target as HTMLElement).closest(".gph") as HTMLElement | null;
    if (!g || !g.dataset.pid || g.classList.contains("cov")) return;
    el = g; sx = e.clientX; drag = false;
    timer = window.setTimeout(() => { drag = true; el?.classList.add("lift"); navigator.vibrate?.(12); }, 380);
  });
  document.addEventListener("pointermove", (e) => {
    if (!el) return;
    if (!drag) { if (Math.abs(e.clientX - sx) > 10) clearTimeout(timer); return; }
    el.style.transform = `translateX(${e.clientX - sx}px) scale(1.12)`; el.style.zIndex = "5";
  });
  document.addEventListener("touchmove", (e) => { if (drag) e.preventDefault(); }, { passive: false });
  const up = async (e: PointerEvent) => {
    if (!el) return; const wasDrag = drag; const pid = el.dataset.pid!;
    const first = el.parentElement?.querySelector<HTMLElement>(".gph.cov");
    const toStart = wasDrag && first && e.clientX < first.getBoundingClientRect().right;
    reset();
    if (wasDrag) dragEnd = Date.now();
    if (toStart && S.detailOuting) {
      const o = S.detailOuting;
      S.detailPhotos = [pid, ...S.detailPhotos.filter((x) => x !== pid)]; o.cover = pid;
      const lo = (S.outings ?? []).find((x) => x.id === o.id); if (lo) lo.cover = pid;
      renderTab();
      const r = await call<any>("POST", `/api/photos/${pid}/cover`, {});
      if (r.status !== 200) toast("No se pudo cambiar la portada");
    }
  };
  document.addEventListener("pointerup", up); document.addEventListener("pointercancel", () => reset());
}

document.addEventListener("change", (e) => { const el = e.target as HTMLInputElement; if ((el?.id === "chatFile" || el?.id === "chatCam") && el.files?.[0]) { void sendChatPhoto(el.files[0]); el.value = ""; } });
document.addEventListener("keydown", (e) => { if (e.key === "Enter" && (e.target as HTMLElement)?.id === "chatIn") { e.preventDefault(); sendChat(); } });
// ---------- eventos ----------
document.addEventListener("click", (e) => {
  const t = (e.target as HTMLElement).closest("[data-act],[data-nk],[data-qm],[data-tab],[data-pause],[data-mood],[data-pm],[data-cal],[data-datef],[data-edit-date],[data-df-icon],[data-df-remind],[data-del-place],[data-del-outing],[data-edit-place],[data-edit-outing],[data-pick-icon],[data-view],[data-open-outing],[data-view-photo],[data-geo],[data-trips-who],[data-trip]") as HTMLElement | null;
  if (!t) return;
  // El fondo del overlay cierra solo si se toca el fondo mismo, no un campo o botón de adentro.
  if (t.classList.contains("ovl") && e.target !== t) return;
  const tab = t.getAttribute("data-tab");
  if (tab) { if (tab !== S.tab) { tabHist.push(S.tab); if (tabHist.length > 12) tabHist.shift(); } S.tab = tab as any; renderTab(); if (tab === "fechas") loadDates(); if (tab === "nosotros") loadTogether(); if (tab === "salidas") loadOutings(); if (tab === "lugares") loadPlaces(); return; }
  const mood = t.getAttribute("data-mood"); if (mood !== null) { S.myMood = mood || null; call("PUT", "/api/mood", { mood: mood || null }).catch(() => {}); if (S.map) refreshMarkers(false); renderTab(); toast(mood ? "Estado cambiado" : "Estado normal", myAnimal() + (mood ? "_" + mood : "")); return; }
  const view = t.getAttribute("data-view"); if (view) { S.salidasView = view as any; renderTab(); return; }
  const oo = t.getAttribute("data-open-outing"); if (oo) { openOuting(oo, t); return; }
  const pause = t.getAttribute("data-pause"); if (pause) { S.sheetPause = false; setSharing(true, parseInt(pause, 10)); return; }
  const pm = t.getAttribute("data-pm"); if (pm) { S.pmenu = S.pmenu === pm ? null : pm; renderTab(); return; }
  const df = t.getAttribute("data-datef"); if (df) { S.dateF = df as any; const y = document.querySelector<HTMLElement>(".dfs")?.scrollLeft ?? 0; bgKeep(); const n = document.querySelector(".dfs"); if (n) n.scrollLeft = y; return; }
  const cd = t.getAttribute("data-cal"); if (cd) { S.calSel = S.calSel === cd ? null : cd; renderTab(); return; }
  const ed = t.getAttribute("data-edit-date"); if (ed) { const d = (S.dates ?? []).find((x) => x.id === ed); if (d) { S.dateForm = { id: d.id, title: d.title, icon: d.icon, date: d.date, withTime: !!d.time, time: d.time ?? "20:00", repeat: !!d.repeat, remind: d.remind_min }; renderTab(); } return; }
  const dfi = t.getAttribute("data-df-icon"); if (dfi && S.dateForm) { syncDateForm(); S.dateForm.icon = dfi; renderTab(); return; }
  const dfr = t.getAttribute("data-df-remind"); if (dfr !== null && S.dateForm) { syncDateForm(); S.dateForm.remind = dfr === "" ? null : Number(dfr); renderTab(); return; }
  const dp = t.getAttribute("data-del-place"); if (dp) { S.pmenu = null; S.placeSheet = null; const pl = (S.places ?? []).find((x) => x.id === dp); S.confirmDel = { kind: "place", id: dp, name: pl?.name ?? "este lugar" }; renderTab(); return; }
  const dou = t.getAttribute("data-del-outing"); if (dou) { const o = (S.outings ?? []).find((x) => x.id === dou) ?? S.detailOuting; S.confirmDel = { kind: "outing", id: dou, name: o?.title ?? "esta salida" }; renderTab(); return; }
  const epl = t.getAttribute("data-edit-place"); if (epl) { const pl = (S.places ?? []).find((x) => x.id === epl); if (pl) { S.pmenu = null; S.placeSheet = null; S.placesList = false; S.editPlace = pl; S.addPlace = false; S.newIcon = pl.icon; S.newPlacePos = { lat: pl.lat, lng: pl.lng }; renderTab(); } return; }
  const tw = t.getAttribute("data-trips-who"); if (tw && S.trips) { S.trips.who = tw as any; renderTab(); return; }
  const tr = t.getAttribute("data-trip"); if (tr !== null && S.trips) { S.trips.sel = Number(tr); renderTab(); return; }
  const geo = t.getAttribute("data-geo");
  if (geo) { const [la, lo] = geo.split(",").map(Number); if (S.outMap) S.outMap.jumpTo({ center: [lo, la], zoom: 17 }); const box = $("addrRes"); if (box) box.innerHTML = ""; const q = $("addrQ") as HTMLInputElement | null; if (q) q.value = t.textContent ?? ""; return; }
  const vp = t.getAttribute("data-view-photo");
  if (vp != null && Date.now() - dragEnd < 400) return;
  if (vp != null) { const ids = S.detailPhotos.length ? S.detailPhotos.slice() : (S.detailOuting?.cover ? [S.detailOuting.cover] : []); if (ids.length) { S.viewer = { ids, i: Math.min(+vp, ids.length - 1), confirm: false, busy: false }; renderTab(); } return; }
  const eou = t.getAttribute("data-edit-outing"); if (eou) { const o = (S.outings ?? []).find((x) => x.id === eou) ?? S.detailOuting; if (o) { S.editOuting = o; S.addOuting = false; S.detailOuting = null; S.newOutingPos = o.lat != null ? { lat: o.lat, lng: o.lng! } : null; renderTab(); } return; }
  const pi = t.getAttribute("data-pick-icon"); if (pi) { S.newIcon = pi; document.querySelectorAll(".iconopt").forEach((b) => b.classList.remove("sel")); t.classList.add("sel"); return; }
  const nk = t.getAttribute("data-nk");
  if (nk) { const cur = S.notif ?? { master: true, hug: true, msg: true, near: true, places: true, stop: true, dates: true }; const nv = { ...cur, [nk]: !(cur as any)[nk] }; S.notif = nv; renderTab(); call("PUT", "/api/notif", { [nk]: (nv as any)[nk] }).then((r) => { if (r.status === 200) S.notif = r.data; else { S.notif = cur; renderTab(); toast("No se pudo guardar"); } }); return; }
  const qm = t.getAttribute("data-qm");
  if (qm) { sendQuick(qm); return; }
  const act = t.getAttribute("data-act");
  if (act === "send-msg") { const i = $("qmsg") as HTMLInputElement | null; if (i) sendQuick(i.value); return; }
  if (act === "ota-now") { otaCheck(true); return; }
  if (act === "open-inbox") { S.inbox = true; S.inboxItems = null; renderTab(); loadInbox(true, "chat"); loadSnaps(); return; }
  if (act === "close-inbox") { S.inbox = false; renderTab(); loadInbox(false); return; }
  if (act === "chat-emoji") { S.emojiOpen = !S.emojiOpen; const v = ($("chatIn") as HTMLInputElement | null)?.value ?? ""; renderTab(); const i = $("chatIn") as HTMLInputElement | null; if (i) i.value = v; return; }
  if (act === "chat-emo") { const i = $("chatIn") as HTMLInputElement | null; if (i) { i.value += (t as HTMLElement).dataset.e ?? ""; i.focus(); } return; }
  if (act === "chat-attach") { ($("chatFile") as HTMLInputElement | null)?.click(); return; }
  if (act === "chat-cam") { ($("chatCam") as HTMLInputElement | null)?.click(); return; }
  if (act === "snap-cam") { void snapCamera(); return; }
  if (act === "snap-open") { void openSnap(); return; }
  if (act === "open-plans") { S.plansOpen = true; S.planPick = ""; renderTab(); loadPlans(); return; }
  if (act === "close-plans") { S.plansOpen = false; renderTab(); return; }
  if (act === "plan-new") { S.planForm = { title: "", cat: "salir", place: "", date: "", time: "", note: "", loc: null, remind: null }; renderTab(); return; }
  if (act === "plan-edit") { const p = (S.plans ?? []).find((x) => x.id === (t as HTMLElement).dataset.id); if (!p) return; const d = p.when_ts ? new Date(p.when_ts) : null, dd = allDay(p.when_ts); S.planForm = { id: p.id, title: p.title, cat: p.cat, place: p.place_id ?? "", date: d ? isoOf(d) : "", time: d && !dd ? `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}` : "", note: p.note, loc: p.place ?? null, remind: p.remind_min ?? null }; renderTab(); return; }
  if (act === "plan-go") { const p = (S.plans ?? []).find((x) => x.id === (t as HTMLElement).dataset.id), w = p && planPlace(p); if (w?.lat != null) { S.plansOpen = false; void showRoute({ lat: w.lat, lng: w.lng! }, w.name); } return; }
  if (act === "plan-place") { readPlanForm(); openSearch((h) => { const f = S.planForm; if (!f) return; const sv = h.kind === "place" ? (S.places ?? []).find((x) => x.lat === h.lat && x.lng === h.lng) : null; f.place = sv?.id ?? ""; f.loc = sv ? null : { name: h.label, ...(Number.isFinite(h.lat) ? { lat: h.lat, lng: h.lng } : {}) }; renderTab(); }); return; }
  if (act === "plan-noplace") { readPlanForm(); S.planForm!.place = ""; S.planForm!.loc = null; renderTab(); return; }
  if (act === "plan-rem") { readPlanForm(); const k = (t as HTMLElement).dataset.k; S.planForm!.remind = k ? +k : null; renderTab(); return; }
  if (act === "close-planform") { S.planForm = null; renderTab(); return; }
  if (act === "plan-cat") { readPlanForm(); S.planForm!.cat = (t as HTMLElement).dataset.k ?? "otro"; renderTab(); return; }
  if (act === "plan-save") {
    readPlanForm(); const f = S.planForm!; if (!f.title.trim()) { toast("Escribe qué quieren hacer."); return; }
    const when = f.date ? new Date(`${f.date}T${f.time || "00:00"}:00`).getTime() : null;
    if (when && f.remind != null && (f.time ? when : when + 86400_000) < Date.now()) { toast("Esa fecha ya pasó. Cámbiala o quita el recordatorio."); return; }
    S.planForm = null; renderTab();
    call<any>(f.id ? "PUT" : "POST", "/api/plans" + (f.id ? `/${f.id}` : ""), { title: f.title, cat: f.cat, place_id: f.place || null, place: f.loc, when_ts: when, note: f.note, remind_min: when ? f.remind : null, all_day: !f.time, hour: f.time }).then((r) => { if (r.status !== 200) { toast(r.data?.error ?? "No se pudo guardar. Revisa tu internet."); if (!S.planForm) { S.planForm = f; renderTab(); } } loadPlans(); }); return;
  }
  if (act === "plan-done") { const id = (t as HTMLElement).dataset.id!; const p = (S.plans ?? []).find((x) => x.id === id); if (p) { p.done = p.done ? 0 : 1; renderTab(); call<any>("PATCH", `/api/plans/${id}`, { done: !!p.done }).then(() => loadPlans()); } return; }
  if (act === "plan-del") { const id = (t as HTMLElement).dataset.id!; S.plans = (S.plans ?? []).filter((x) => x.id !== id); renderTab(); call<any>("DELETE", `/api/plans/${id}`).then(() => loadPlans()); return; }
  if (act === "plan-pick") { planPickToday(); return; }
  if (act === "open-game") { window.open((t as HTMLElement).dataset.url ?? "https://bonk.io", "_blank"); return; }
  if (act === "open-avisos") { S.avisos = true; S.inboxItems = null; renderTab(); loadInbox(true, "avisos"); return; }
  if (act === "close-avisos") { S.avisos = false; renderTab(); loadInbox(false); return; }
  if (act === "open-settings") { S.settings = true; renderTab(); loadVersions(); call<any>("GET", "/api/notif").then((r) => { if (r.status === 200) { S.notif = r.data; if (S.settings) renderTab(); } }); }
  else if (act === "close-settings") { S.settings = false; renderTab(); }
  else if (act === "chat-send") { sendChat(); }
  else if (act === "chip-info") { toast(`Compartiendo en vivo con ${S.partner?.name ?? "la otra persona"}`); }
  else if (act === "toggle-notif-list") { S.notifOpen = !S.notifOpen; renderTab(); }
  else if (act === "open-pause") { S.settings = false; S.sheetPause = true; renderTab(); }
  else if (act === "close-pause") { S.sheetPause = false; renderTab(); }
  else if (act === "toggle") { S.settings = false; setSharing(!S.sharing); }
  else if (act === "logout") logout();
  else if (act === "cal-prev" || act === "cal-next") { S.calM += act === "cal-next" ? 1 : -1; if (S.calM > 11) { S.calM = 0; S.calY++; } if (S.calM < 0) { S.calM = 11; S.calY--; } bgKeep(); if (!calm) document.querySelector(".calg")?.animate([{ transform: `translateX(${act === "cal-next" ? 44 : -44}px)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 260, easing: "cubic-bezier(.2,.8,.2,1)" }); }
  else if (act === "add-date") { const d = S.calSel ?? isoOf(new Date()); S.dateForm = { title: "", icon: "🎂", date: d, withTime: false, time: "20:00", repeat: false, remind: 1440 }; renderTab(); }
  else if (act === "close-date-form") { S.dateForm = null; renderTab(); }
  else if (act === "df-time") { syncDateForm(); if (S.dateForm) S.dateForm.withTime = !S.dateForm.withTime; renderTab(); }
  else if (act === "df-repeat") { syncDateForm(); if (S.dateForm) S.dateForm.repeat = !S.dateForm.repeat; renderTab(); }
  else if (act === "save-date") saveDate();
  else if (act === "del-date") delDate();
  else if (act === "open-places") { S.settings = false; S.placesList = true; S.pmenu = null; renderTab(); }
  else if (act === "close-places") { S.placesList = false; S.pmenu = null; renderTab(); }
  else if (act === "close-place-sheet") { S.placeSheet = null; S.pmenu = null; renderTab(); }
  else if (act === "pmenu") { /* manejado arriba */ }
  else if (act === "refresh-live") { refreshLive(true); }
  else if (act === "open-search") { openSearch(); }
  else if (act === "add-place") { S.placesList = false; S.addPlace = true; S.editPlace = null; S.newPlacePos = null; renderTab(); }
  else if (act === "close-add-place") { S.addPlace = false; S.newPlacePos = null; renderTab(); }
  else if (act === "save-place") savePlace();
  else if (act === "update-place") updatePlace();
  else if (act === "close-edit-place") { S.editPlace = null; S.newPlacePos = null; renderTab(); }
  else if (act === "mom-add") { S.momAdd = true; renderTab(); }
  else if (act === "close-mom-add") { S.momAdd = false; renderTab(); }
  else if (act === "out-retry") { for (const p of pending()) p.err = undefined; if (net.off) toast("Sin internet por ahora. Tus momentos están a salvo en el teléfono."); void flushPend(); }
  else if (act === "party") dayParty(t.getAttribute("data-id")!);
  else if (act === "date-open") { const d = (S.dates ?? []).find((x) => x.id === t.getAttribute("data-id")), o = d && nextOccur(d); if (o) { S.calY = o.getFullYear(); S.calM = o.getMonth(); S.calSel = isoOf(o); } S.tab = "fechas"; renderTab(); }
  else if (act === "add-outing") { S.momAdd = false; S.addOuting = true; S.editOuting = null; S.newOutingPos = null; renderTab(); }
  else if (act === "close-add-outing") { S.addOuting = false; S.newOutingPos = null; S.camPhoto = null; renderTab(); }
  else if (act === "save-outing") saveOuting();
  else if (act === "update-outing") updateOuting();
  else if (act === "close-edit-outing") { S.editOuting = null; S.newOutingPos = null; renderTab(); }
  else if (act === "close-detail") { S.detailOuting = null; renderTab(); }
  else if (act === "detail-map") { S.detailOuting = null; S.salidasView = "mapa"; renderTab(); }
  else if (act === "confirm-yes") { const c = S.confirmDel; S.confirmDel = null; if (c?.kind === "place") delPlace(c.id); else if (c) { S.detailOuting = null; delOuting(c.id); } }
  else if (act === "confirm-no") { S.confirmDel = null; renderTab(); }
  else if (act === "toggle-trail") toggleTrail();
  else if (act === "person-pt") openPerson("pt");
  else if (act === "person-me") openPerson("me");
  else if (act === "close-person") { S.person = null; renderTab(); }
  else if (act === "person-trail") { const w = S.person!.who; S.person = null; openTrips(w); }
  else if (act === "open-trips") openTrips("pt");
  else if (act === "open-hist") openHist();
  else if (act === "send-hug") {
    if (Date.now() - hugAt < 20_000) { toast("Espera unos segundos para mandar otro abrazo"); return; }
    hugAt = Date.now(); S.person = null; renderTab();
    call("POST", "/api/nudge", { kind: "hug" }).then((r) => { if (r.status === 200) hugFx(`Abrazo enviado a ${S.partner?.name ?? "la otra persona"}`); else { hugAt = 0; toast(net.off ? "Sin internet: no se pudo enviar" : "No se pudo enviar", myAnimal() + "_hug"); } });
  }
  else if (act === "close-hist") { S.hist = null; renderTab(); }
  else if (act === "close-trips") { closeTripMap(); S.trips = null; renderTab(); }
  else if (act === "trip-back") { if (S.trips) { closeTripMap(); S.trips.sel = null; renderTab(); } }
  else if (act === "person-route") { const l = personLoc("pt"); if (l) { S.person = null; void showRoute(l, S.partner?.name ?? "la otra persona"); } }
  else if (act === "viewer-close") { S.viewer = null; renderTab(); }
  else if (act === "viewer-next" && S.viewer) viewerGo(1);
  else if (act === "viewer-prev" && S.viewer) viewerGo(-1);
  else if (act === "viewer-del" && S.viewer) { S.viewer.confirm = true; renderTab(); }
  else if (act === "viewer-del-no" && S.viewer) { S.viewer.confirm = false; renderTab(); }
  else if (act === "viewer-del-yes") viewerDelete();
  else if (act === "add-photos") { addTo = S.detailOuting; $("addPhotos")?.click(); }
  else if (act === "import-photos") $("impFiles")?.click();
  else if (act === "camera") $("camFile")?.click();
  else if (act === "close-import") { S.imp = null; renderTab(); }
  else if (act === "confirm-import") confirmImport();
  else if (act === "pick-photo") $("outPhoto")?.click();
});
// Con el teclado abierto, subo el campo enfocado a la vista (Android achica la pantalla).
document.addEventListener("focusin", (e) => {
  const el = e.target as HTMLElement;
  if (!el || (el.tagName !== "INPUT" && el.tagName !== "TEXTAREA")) return;
  if (!el.closest(".psheet")) return;
  window.setTimeout(() => { try { el.scrollIntoView({ block: "center", behavior: "smooth" }); } catch { } }, 280);
});
// Botón/gesto "atrás" de Android: cierra lo que esté arriba; si no hay nada, vuelve al mapa; en el mapa minimiza (no cierra) la app.
const tabHist: string[] = [];
function handleBack() {
  const full = $("party") ?? $("hugfx") ?? $("snap"); if (full) { if ((full as any).onclose) (full as any).onclose(); else full.remove(); return; }
  const stage = $("stage");
  if (S.view === "app" && stage) {
    const vw = document.querySelector<HTMLElement>('.viewer [data-act="viewer-close"]'); if (vw) { vw.click(); return; }
    if (S.trips && S.trips.sel !== null) { document.querySelector<HTMLElement>('[data-act="trip-back"]')?.click(); return; }
    const ovls = stage.querySelectorAll<HTMLElement>(".ovl[data-act]");
    if (ovls.length) { ovls[ovls.length - 1].click(); return; }
    // Sin capas abiertas: vuelve a la pestaña donde estabas antes (y, si no hay, al mapa).
    if (S.tab !== "mapa" || tabHist.length) {
      const prev = tabHist.pop() ?? "mapa";
      S.tab = (prev === S.tab ? "mapa" : prev) as any; renderTab();
      if (S.tab === "fechas") loadDates(); if (S.tab === "nosotros") loadTogether(); if (S.tab === "salidas") loadOutings();
      return;
    }
  }
  CapApp.minimizeApp().catch(() => {});
}
if (Capacitor.isNativePlatform()) CapApp.addListener("backButton", handleBack);
let swipeX = 0;
document.addEventListener("touchstart", (e) => { if ((e.target as HTMLElement).closest?.(".viewer")) swipeX = e.touches[0].clientX; }, { passive: true });
document.addEventListener("touchend", (e) => {
  if (!S.viewer || !(e.target as HTMLElement).closest?.(".viewer")) return;
  const dx = e.changedTouches[0].clientX - swipeX; if (Math.abs(dx) < 50 || S.viewer.ids.length < 2) return;
  viewerGo(dx < 0 ? 1 : -1);
});
let srchT = 0;
document.addEventListener("input", (e) => {
  const el = e.target as HTMLInputElement; if (el.id !== "addrQ") return;
  clearTimeout(srchT); const q = el.value.trim(); const box = $("addrRes");
  if (q.length < 3) { if (box) box.innerHTML = ""; return; }
  srchT = window.setTimeout(async () => {
    const pos = S.myPos; const r = await call<any>("GET", `/api/geocode/search?q=${encodeURIComponent(q)}${pos ? `&lat=${pos.lat.toFixed(2)}&lng=${pos.lng.toFixed(2)}` : ""}`);
    const b2 = $("addrRes"); if (!b2) return;
    const list = (r.data?.results ?? []) as { label: string; lat: number; lng: number }[];
    b2.innerHTML = list.length ? list.map((x) => `<button type="button" data-geo="${x.lat},${x.lng}">${esc(x.label)}</button>`).join("") : `<div class="srchnone">Sin resultados</div>`;
  }, 650);
});
document.addEventListener("change", (e) => { const id = (e.target as HTMLElement).id; if ((id === "plDate" || id === "plTime") && S.planForm) { readPlanForm(); renderTab(); } }); // la fecha habilita el recordatorio
document.addEventListener("input", (e) => { const el = e.target as HTMLInputElement; const i = el.getAttribute?.("data-imp-title"); if (i != null && S.imp) S.imp.groups[+i].title = el.value; });
document.addEventListener("change", async (e) => {
  if ((e.target as HTMLElement).id === "snapCam") { const inp = e.target as HTMLInputElement, f = inp.files?.[0]; inp.value = ""; if (f) void snapPreview(f); return; }
  if ((e.target as HTMLElement).id === "addPhotos") {
    const inp = e.target as HTMLInputElement; const fs = Array.from(inp.files ?? []).slice(0, 30); inp.value = "";
    const o = S.detailOuting ?? addTo; if (!o || !fs.length) return;
    const m = $("addPhotosMsg");
    if (m) m.textContent = "Guardando…";
    const { out, bad } = await toBlobs(fs);
    if (out.length) await addPend({ id: o.id, title: o.title, note: o.note ?? "", taken_at: o.taken_at, lat: o.lat ?? null, lng: o.lng ?? null, photos: out, posted: true });
    const fresh = allOutings().find((x) => x.id === o.id); if (fresh) S.detailOuting = fresh;
    renderTab(); await loadDetailPhotos(o.id);
    if (bad) toast(`${bad} ${bad === 1 ? "foto no se pudo leer" : "fotos no se pudieron leer"}`);
    return;
  }
  if ((e.target as HTMLElement).id === "camFile") {
    const inp = e.target as HTMLInputElement; const f = inp.files?.[0]; inp.value = ""; if (!f) return;
    S.momAdd = false; S.camPhoto = f; S.addOuting = true; S.editOuting = null;
    S.newOutingPos = S.myPos ? { lat: S.myPos.lat, lng: S.myPos.lng } : null;
    renderTab();
    const pv = $("camPv") as HTMLImageElement | null; if (pv) pv.src = URL.createObjectURL(f);
    // Nombre sugerido: el lugar guardado o la dirección actual (editable).
    const pos = S.newOutingPos;
    if (pos) { const pl = placeAt(pos.lat, pos.lng); const set = (v: string) => { const t = $("outTitle") as HTMLInputElement | null; if (t && !t.value && v) t.value = v; }; if (pl) set(pl.name); else addrOf(pos.lat, pos.lng).then((a) => set(addrLabel(a))); }
    return;
  }
  if ((e.target as HTMLElement).id === "impFiles") { const inp = e.target as HTMLInputElement; const fs = Array.from(inp.files ?? []); inp.value = ""; onImportFiles(fs); return; }
  if ((e.target as HTMLElement).id === "outPhoto") {
    const cnt = (($("outPhoto") as HTMLInputElement).files || []).length;
    const n = $("photoName"); if (n) n.textContent = cnt ? (cnt === 1 ? "1 foto lista" : cnt + " fotos listas") : "";
  }
});


// ---------- Arrastrar hacia abajo para actualizar (pestañas con scroll) ----------
let ptrBusy = false;
async function refreshCurrent() {
  if (ptrBusy) return; ptrBusy = true;
  try {
    await Promise.all([loadSharing(), S.tab === "salidas" ? loadOutings() : S.tab === "fechas" ? loadDates() : S.tab === "nosotros" ? loadTogether() : loadPlaces(), tick()]);
  } catch { /* sin red: se queda lo guardado */ }
  ptrBusy = false;
}
(() => {
  let y0 = 0, el: HTMLElement | null = null, pulling = false, dy = 0;
  const ind = document.createElement("div"); ind.className = "ptr"; ind.innerHTML = "↻"; document.body.appendChild(ind);
  const reset = (go: boolean) => {
    ind.style.transition = "transform .25s, opacity .25s";
    if (go) { ind.classList.add("spin"); ind.style.transform = "translateY(70px)"; refreshCurrent().finally(() => setTimeout(() => { ind.classList.remove("spin"); ind.style.transform = "translateY(0)"; ind.style.opacity = "0"; }, 500)); }
    else { ind.style.transform = "translateY(0)"; ind.style.opacity = "0"; }
  };
  document.addEventListener("touchstart", (e) => {
    pulling = false; el = null; dy = 0;
    if (S.view !== "app" || S.viewer || S.momAdd || S.settings || S.inbox || S.avisos || S.plansOpen || S.planForm || S.addPlace || S.editPlace || S.addOuting || S.editOuting || S.dateForm || S.placesList || S.placeSheet || S.person || S.detailOuting || S.trips) return;
    const sc = (e.target as HTMLElement).closest<HTMLElement>(".screen.scroll");
    if (sc && sc.scrollTop <= 0) { el = sc; y0 = e.touches[0].clientY; }
  }, { passive: true });
  document.addEventListener("touchmove", (e) => {
    if (!el) return;
    dy = e.touches[0].clientY - y0;
    if (dy > 12 && el.scrollTop <= 0) { pulling = true; ind.style.transition = "none"; ind.style.opacity = String(Math.min(1, dy / 80)); ind.style.transform = `translateY(${Math.min(dy, 110) * 0.6}px) rotate(${dy * 3}deg)`; }
    else if (dy < 0) { pulling = false; }
  }, { passive: true });
  document.addEventListener("touchend", () => { if (pulling) reset(dy > 80); el = null; pulling = false; });
})();

async function boot() { if (getToken()) await home(); else whoView(); }
boot();
