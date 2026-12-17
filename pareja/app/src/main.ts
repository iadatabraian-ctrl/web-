import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { API, call, getToken, setToken } from "./api";
import { startSharing, stopSharing } from "./tracking";

const root = document.getElementById("app")!;
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
const $ = (id: string) => document.getElementById(id);

// ---------- SVG icons ----------
const SVG = {
  gear: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#8A8065" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/></svg>',
  bell: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#FFD77A" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.268 21a2 2 0 0 0 3.464 0"/><path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"/></svg>',
  pin: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>',
  home: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5"/><path d="M9 21v-6h6v6"/></svg>',
  cam: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3Z"/><circle cx="12" cy="13" r="3.2"/></svg>',
  heart: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M20.8 6.6a5.5 5.5 0 0 0-9.8-1.5 5.5 5.5 0 1 0-8 7.4l8 8 8-8a5.5 5.5 0 0 0 1.8-5.9Z"/></svg>',
  bat: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="17" height="10" rx="2.5"/><path d="M22 10v4"/></svg>',
  check: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#4FA85B" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>',
  locArrow: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#3E7BC2" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3" fill="#3E7BC2" stroke="none"/><path d="M5 12a7 7 0 0 1 14 0"/></svg>',
  pause: '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#B8B29A" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>',
};
const ICON = (k: string) => `<img src="icons/${k}.png" alt="">`;
const MEGRAD = "linear-gradient(135deg,#6FB1E8,#3E7BC2)";
const MEGRAD_OFF = "linear-gradient(135deg,#C9C3AE,#A8A28C)";
const PTGRAD = "linear-gradient(135deg,#FFD77A,#F0A93C)";

// ---------- estado ----------
type Me = { id: string; name: string; email: string; couple_id: string | null };
type Partner = { id: string; name: string } | null;
type PLoc = { sharing: boolean; lat?: number; lng?: number; battery?: number | null; ts?: number; name?: string; paused_until?: number | null } | null;
const S = {
  view: "auth" as "auth" | "pair" | "app",
  tab: "mapa" as "mapa" | "lugares" | "salidas" | "nosotros",
  me: null as Me | null,
  partner: null as Partner,
  sharing: false,
  pausedUntil: null as number | null,
  settings: false,
  sheetPause: false,
  myPos: null as { lat: number; lng: number; accuracy: number } | null,
  partnerLoc: null as PLoc,
  map: null as any,
  mkMe: null as any,
  mkPt: null as any,
  sock: null as WebSocket | null,
  poll: undefined as number | undefined,
  retry: undefined as number | undefined,
  toastT: undefined as number | undefined,
};

// ---------- helpers ----------
function haversine(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371000, toR = Math.PI / 180;
  const dLat = (b.lat - a.lat) * toR, dLng = (b.lng - a.lng) * toR;
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * toR) * Math.cos(b.lat * toR) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}
function fmtDist(m: number) {
  if (m < 1000) { const cu = Math.round(m / 100); return cu <= 0 ? "Están juntos" : `A ${Math.round(m / 10) * 10} m · ~${cu === 1 ? "1 cuadra" : cu + " cuadras"}`; }
  return `A ${(m / 1000).toFixed(1).replace(".", ",")} km`;
}
function agoTxt(ts?: number) {
  if (!ts) return "";
  const m = Math.max(0, Math.round((Date.now() - ts) / 60000));
  return m <= 0 ? "recién" : m === 1 ? "hace 1 min" : `hace ${m} min`;
}
function toast(msg: string) {
  const old = $("nt"); if (old) old.remove();
  const t = document.createElement("div");
  t.className = "toast"; t.id = "nt"; t.innerHTML = SVG.bell + esc(msg);
  root.appendChild(t);
  clearTimeout(S.toastT); S.toastT = window.setTimeout(() => $("nt")?.remove(), 2800);
}

// ---------- AUTH ----------
function authView(msg = "") {
  teardown();
  S.view = "auth";
  root.innerHTML = `<div class="authwrap">
    <div class="authlogo">${ICON("pin")}</div>
    <h1 class="authttl">Near</h1>
    <div class="authsub">Vos y tu persona, cerca.<br>Entrá o creá tu cuenta para empezar.</div>
    <input class="fld" id="n" placeholder="Tu nombre (solo al crear cuenta)">
    <input class="fld" id="e" type="email" inputmode="email" autocapitalize="none" placeholder="Email">
    <input class="fld" id="p" type="password" placeholder="Contraseña (mínimo 8)">
    <div class="amsg" id="amsg">${esc(msg)}</div>
    <button class="pbtn" id="login">Entrar</button>
    <button class="pbtn sec" id="reg">Crear cuenta</button>
  </div>`;
  const val = (id: string) => (($(id) as HTMLInputElement).value || "").trim();
  const go = async (path: string, needName: boolean) => {
    const box = $("amsg")!;
    if (needName && !val("n")) { box.textContent = "Poné tu nombre."; return; }
    if (!val("e") || !val("p")) { box.textContent = "Completá email y contraseña."; return; }
    if (path.includes("register") && val("p").length < 8) { box.textContent = "La contraseña necesita 8 caracteres o más."; return; }
    box.textContent = "Conectando…";
    (document.querySelectorAll(".pbtn") as NodeListOf<HTMLButtonElement>).forEach((b) => (b.disabled = true));
    const r = await call<any>("POST", path, { email: val("e"), password: val("p"), name: val("n") });
    if (r.data?.token) { setToken(r.data.token); await home(); }
    else { box.textContent = r.data?.error ?? "No se pudo. Probá de nuevo."; (document.querySelectorAll(".pbtn") as NodeListOf<HTMLButtonElement>).forEach((b) => (b.disabled = false)); }
  };
  $("login")!.onclick = () => go("/auth/login", false);
  $("reg")!.onclick = () => go("/auth/register", true);
}

// ---------- PAIR ----------
function pairView(msg = "") {
  teardown();
  S.view = "pair";
  root.innerHTML = `<div class="authwrap">
    <div class="authlogo">${ICON("corazon")}</div>
    <h1 class="authttl">Conectá con tu persona</h1>
    <div class="authsub">Uno genera un código y el otro lo escribe. Vence en 48 h y sirve una sola vez.</div>
    <button class="pbtn" id="gen">Generar mi código</button>
    <div class="code" id="code" style="display:none"></div>
    <div style="text-align:center;font-size:13px;color:#8A8065;margin:2px">— o —</div>
    <input class="fld" id="c" placeholder="Código de la otra persona" autocapitalize="characters">
    <button class="pbtn sec" id="join">Vincular con ese código</button>
    <div class="amsg" id="amsg">${esc(msg)}</div>
    <button class="pbtn sec" id="re">Ya me vincularon · actualizar</button>
    <button class="pbtn sec" id="out" style="margin-top:4px">Salir</button>
  </div>`;
  $("gen")!.onclick = async () => {
    const r = await call<any>("POST", "/api/invite", {});
    const el = $("code")!;
    if (r.data?.code) { el.textContent = r.data.code; el.style.display = "block"; $("amsg")!.textContent = "Pasale este código a tu persona."; }
    else $("amsg")!.textContent = r.data?.error ?? "No se pudo generar.";
  };
  $("join")!.onclick = async () => {
    const code = (($("c") as HTMLInputElement).value || "").trim().toUpperCase();
    if (!code) { $("amsg")!.textContent = "Escribí el código."; return; }
    const r = await call<any>("POST", "/api/join", { code });
    if (r.status === 200) await home(); else $("amsg")!.textContent = r.data?.error ?? "Código inválido.";
  };
  $("re")!.onclick = () => home();
  $("out")!.onclick = logout;
}

async function home() {
  const r = await call<any>("GET", "/api/me");
  if (r.status === 401) { setToken(null); return authView(); }
  if (r.status === 0) return authView(r.data?.error ?? "Sin conexión.");
  S.me = r.data.me; S.partner = r.data.partner ?? null;
  if (!S.partner) return pairView();
  await loadSharing();
  appView();
}

async function loadSharing() {
  const r = await call<any>("GET", "/api/sharing");
  const mine = r.data?.mine;
  S.sharing = !!mine?.enabled && !(mine?.paused_until && mine.paused_until > Date.now());
  S.pausedUntil = mine?.paused_until && mine.paused_until > Date.now() ? mine.paused_until : null;
  // Si ya estaba compartiendo, reanuda el tracking al abrir.
  if (S.sharing) startSharing((m) => toast(m), onOwnPoint).catch(() => {});
}

function logout() {
  teardown();
  stopSharing().catch(() => {});
  call("PUT", "/api/sharing", { enabled: false }).catch(() => {});
  setToken(null);
  authView();
}

// ---------- APP SHELL ----------
function chipHtml() {
  const live = S.sharing;
  const bg = live ? "linear-gradient(150deg,#ECF7E6,#D8EFCE)" : "linear-gradient(150deg,#F3EFE2,#E4DCC6)";
  const col = live ? "#2E6B37" : "#8A8065";
  const dot = live ? "#4FA85B" : "#B8B29A";
  const txt = live ? "En vivo" : "En pausa";
  return `<button class="chip" id="chip" style="background:${bg};color:${col}" data-act="open-settings"><span class="dot"><i style="background:${dot}"></i></span>${txt}</button>`;
}
function appView() {
  teardown();
  S.view = "app";
  root.innerHTML = `
    <div class="hdr">
      <div class="brand"><div class="logo">${ICON("pin")}</div>Near</div>
      <div class="hgroup">${chipHtml()}<button class="gear" data-act="open-settings">${SVG.gear}</button></div>
    </div>
    <div id="stage"></div>
    <nav id="nav">
      <div class="pill" id="pill"><i></i></div>
      <button data-tab="mapa">${SVG.pin}<span>Mapa</span></button>
      <button data-tab="lugares">${SVG.home}<span>Lugares</span></button>
      <button data-tab="salidas">${SVG.cam}<span>Salidas</span></button>
      <button data-tab="nosotros">${SVG.heart}<span>Nosotros</span></button>
    </nav>`;
  renderTab();
  if (S.partner) { tick(); connectWs(); S.poll = window.setInterval(tick, 60000); }
}

const TABS = ["mapa", "lugares", "salidas", "nosotros"];
function renderTab() {
  const stage = $("stage")!;
  if (S.tab !== "mapa" && S.map) { try { S.map.remove(); } catch { } S.map = null; S.mkMe = null; S.mkPt = null; }
  if (S.tab === "mapa") stage.innerHTML = mapaScreen();
  else if (S.tab === "lugares") stage.innerHTML = lugaresScreen();
  else if (S.tab === "salidas") stage.innerHTML = salidasScreen();
  else stage.innerHTML = nosotrosScreen();
  stage.insertAdjacentHTML("beforeend", (S.settings ? settingsOverlay() : "") + (S.sheetPause ? pauseOverlay() : ""));
  // nav pill + estado
  const idx = TABS.indexOf(S.tab);
  const pill = $("pill"); if (pill) pill.style.transform = `translateX(calc(${idx} * 100%))`;
  const btns = $("nav")!.querySelectorAll("button");
  btns.forEach((b, i) => (b.className = i === idx ? "on" : ""));
  const chip = $("chip");
  if (chip) { const h = document.createElement("div"); h.innerHTML = chipHtml(); const nc = h.firstElementChild as HTMLElement; chip.replaceWith(nc); }
  if (S.tab === "mapa") setTimeout(initMap, 0);
}

// ---------- MAPA ----------
function miniHtml() {
  const meName = S.me?.name ?? "Vos";
  const ptName = S.partner?.name ?? "Tu persona";
  const meGrad = S.sharing ? MEGRAD : MEGRAD_OFF;
  const meDot = S.sharing ? "#4FA85B" : "#B8B29A";
  const meSub = S.sharing ? "Compartiendo en vivo" : (S.pausedUntil ? "En pausa" : "No estás compartiendo");
  const p = S.partnerLoc;
  const ptSub = p?.sharing ? `En vivo · ${agoTxt(p.ts)}` : `${ptName} no comparte ahora`;
  const ptDot = p?.sharing ? "#4FA85B" : "#B8B29A";
  const ptBat = p?.sharing && p.battery != null ? `<div class="bat" style="color:#4FA85B">${SVG.bat}${p.battery}%</div>` : "";
  return `<div class="mcard"><div class="av sm" style="background:${PTGRAD}">${esc((ptName[0] || "?").toUpperCase())}<span class="s" style="background:${ptDot}"></span></div><div class="big"><div class="n">${esc(ptName)}</div><div class="m">${esc(ptSub)}</div></div>${ptBat}</div>
    <div class="mcard"><div class="av sm" style="background:${meGrad}">${esc((meName[0] || "?").toUpperCase())}<span class="s" style="background:${meDot}"></span></div><div class="big"><div class="n">Vos</div><div class="m">${esc(meSub)}</div></div></div>`;
}
function mapaScreen() {
  return `<div class="screen">
    <div id="map"></div>
    <div class="distchip" id="distchip" style="display:none"></div>
    <div class="notechip" id="notechip" style="display:none">Ubicaciones reales por GPS</div>
    <div class="sheet"><div class="grab"></div><div class="mini">${miniHtml()}</div></div>
  </div>`;
}
function markerEl(letter: string, grad: string, badge: string, ring: boolean) {
  const d = document.createElement("div");
  d.className = "mk";
  d.innerHTML = `<div class="face" style="background:${grad}">${ring ? '<span class="ring"></span>' : ""}${esc(letter)}<div class="badge">${badge}</div></div><div class="tail"></div>`;
  return d;
}
function initMap() {
  const el = $("map"); if (!el) return;
  if (S.map) { try { S.map.remove(); } catch { } S.map = null; }
  // Mapa vectorial limpio (estilo "positron": gris claro, calles con nombre, sin numeración de casas).
  const map = new maplibregl.Map({ container: "map", style: "https://tiles.openfreemap.org/styles/positron", center: [-56.1881, -34.9078], zoom: 13, attributionControl: { compact: true } as any });
  S.map = map;
  map.on("load", () => {
    map.addSource("link", { type: "geojson", data: lineData() } as any);
    map.addLayer({ id: "link-w", type: "line", source: "link", paint: { "line-color": "#FFFFFF", "line-width": 5, "line-opacity": 0.8 } });
    map.addLayer({ id: "link", type: "line", source: "link", paint: { "line-color": "#E0553F", "line-width": 2.4, "line-dasharray": [1, 2.2] } });
    refreshMarkers();
    locateOnce(true);
  });
  new ResizeObserver(() => S.map && S.map.resize()).observe(el);
}
function lineData(): any {
  const feats: any[] = [];
  if (S.myPos && S.partnerLoc?.sharing && S.partnerLoc.lat != null) {
    feats.push({ type: "Feature", geometry: { type: "LineString", coordinates: [[S.myPos.lng, S.myPos.lat], [S.partnerLoc.lng, S.partnerLoc.lat]] } });
  }
  return { type: "FeatureCollection", features: feats };
}
function refreshMarkers() {
  if (!S.map || !S.map.getContainer()) return;
  const meName = (S.me?.name?.[0] || "V").toUpperCase();
  const ptName = (S.partner?.name?.[0] || "?").toUpperCase();
  // yo
  if (S.myPos) {
    const grad = S.sharing ? MEGRAD : MEGRAD_OFF;
    const badge = S.sharing ? SVG.locArrow : SVG.pause;
    if (S.mkMe) { try { S.mkMe.remove(); } catch { } }
    S.mkMe = new maplibregl.Marker({ element: markerEl(meName, grad, badge, false), anchor: "bottom" }).setLngLat([S.myPos.lng, S.myPos.lat]).addTo(S.map);
  }
  // partner
  const p = S.partnerLoc;
  if (p?.sharing && p.lat != null) {
    if (S.mkPt) { try { S.mkPt.remove(); } catch { } }
    S.mkPt = new maplibregl.Marker({ element: markerEl(ptName, PTGRAD, SVG.check, true), anchor: "bottom" }).setLngLat([p.lng!, p.lat!]).addTo(S.map);
  } else if (S.mkPt) { try { S.mkPt.remove(); } catch { } S.mkPt = null; }
  // línea + distancia
  const src = S.map.getSource && S.map.getSource("link");
  if (src) (src as any).setData(lineData());
  const dc = $("distchip");
  if (dc) {
    if (S.myPos && p?.sharing && p.lat != null) { dc.textContent = fmtDist(haversine(S.myPos, { lat: p.lat!, lng: p.lng! })); dc.style.display = "block"; }
    else dc.style.display = "none";
  }
  const nc = $("notechip"); if (nc) nc.style.display = S.myPos ? "block" : "none";
  const mini = document.querySelector(".mini"); if (mini) mini.innerHTML = miniHtml();
  fitView();
}
function fitView() {
  if (!S.map) return;
  const p = S.partnerLoc;
  if (S.myPos && p?.sharing && p.lat != null) {
    const b = new maplibregl.LngLatBounds([S.myPos.lng, S.myPos.lat], [S.myPos.lng, S.myPos.lat]);
    b.extend([p.lng!, p.lat!]);
    S.map.fitBounds(b, { padding: { top: 120, bottom: 260, left: 70, right: 70 }, maxZoom: 16, animate: false });
  } else if (S.myPos) {
    S.map.easeTo({ center: [S.myPos.lng, S.myPos.lat - 0.004], zoom: 15, duration: 0 });
  }
}
function locateOnce(center: boolean) {
  if (!("geolocation" in navigator)) return;
  navigator.geolocation.getCurrentPosition(
    (pos) => { onOwnPoint({ lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: pos.coords.accuracy }); },
    () => { },
    { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 },
  );
}
function onOwnPoint(p: { lat: number; lng: number; accuracy: number }) {
  S.myPos = p;
  if (S.tab === "mapa" && S.map) refreshMarkers();
}

// ---------- partner realtime ----------
async function tick() {
  const r = await call<any>("GET", "/api/partner/location");
  if (r.status !== 200) return;
  const d = r.data;
  S.partnerLoc = d?.sharing ? { sharing: true, lat: d.lat, lng: d.lng, battery: d.battery, ts: d.ts, name: d.name } : { sharing: false, name: d?.name, paused_until: d?.paused_until ?? null };
  if (S.tab === "mapa" && S.map) refreshMarkers();
  else if (S.view === "app") { /* sheet se actualiza al volver a mapa */ }
}
function connectWs() {
  const t = getToken(); if (!t) return;
  try {
    const sock = new WebSocket(API.replace(/^http/, "ws") + "/ws", ["pareja", t]);
    S.sock = sock;
    sock.onmessage = (e) => {
      const m = JSON.parse(String(e.data));
      if (m.type === "loc") { S.partnerLoc = { sharing: true, lat: m.lat, lng: m.lng, battery: m.battery, ts: m.ts, name: S.partner?.name }; if (S.tab === "mapa" && S.map) refreshMarkers(); }
      else if (m.type === "stopped") { S.partnerLoc = { sharing: false, name: S.partner?.name }; if (S.tab === "mapa" && S.map) refreshMarkers(); if (S.tab === "mapa") { const sheet = $("stage"); if (sheet && S.view === "app") renderTab(); } toast(`${S.partner?.name ?? "Tu persona"} pausó su ubicación`); }
    };
    sock.onclose = () => { S.sock = null; S.retry = window.setTimeout(connectWs, 5000); };
  } catch { }
}
function teardown() {
  clearInterval(S.poll); clearTimeout(S.retry);
  if (S.sock) { S.sock.onclose = null; try { S.sock.close(); } catch { } S.sock = null; }
}

// ---------- LUGARES / SALIDAS / NOSOTROS (ejemplo; datos reales en próximas etapas) ----------
const EX = '<div style="font-size:11px;font-weight:800;color:#B07A2E;background:linear-gradient(150deg,#FFF3DF,#FFE6BE);padding:7px 12px;border-radius:999px;display:inline-flex;align-items:center;gap:6px;align-self:flex-start">Ejemplo · se activa en la próxima etapa</div>';
const PLACES: [string, string, string][] = [["casa", "Casa", "Tu lugar"], ["trabajo", "Trabajo", "Lun a vie"], ["cafe", "Café de siempre", "Favorito"], ["iglesia", "Iglesia", "Domingos"], ["gym", "Gimnasio", "Cerca"]];
function lugaresScreen() {
  const rows = PLACES.map((p) => `<div class="card lugar"><div class="ic">${ICON(p[0])}</div><div class="big"><div class="n">${p[1]}</div><div class="m">${p[2]}</div></div><button class="edit">${SVG.gear}</button></div>`).join("");
  return `<div class="screen scroll">${EX}<div style="font-size:13px;color:#8A8065;line-height:1.45;padding:0 4px">Pronto vas a poder marcar tus lugares (casa, iglesia, trabajo) tocando el mapa, y aparecen acá con su ícono.</div>${rows}</div>`;
}
const SAL: [string, string, string, string, string][] = [
  ["linear-gradient(135deg,#FFD77A,#F0A93C)", "Tarde de café", "15 dic", "Nos quedamos charlando hasta tarde.", "2 h 10 min"],
  ["linear-gradient(135deg,#8FD89B,#4FA85B)", "Caminata", "12 dic", "Vuelta por el parque al atardecer.", "1 h 25 min"],
  ["linear-gradient(135deg,#FF9FB5,#E5486E)", "Cena", "6 dic", "Salida de aniversario.", "3 h 05 min"],
];
function calendar() {
  let cells = ""; const lead = 1, out = [6, 12], today = 17;
  for (let i = 0; i < 35; i++) { const num = i - lead + 1, ok = num >= 1 && num <= 31; const cls = ok && num === today ? "cal-day today" : "cal-day"; cells += `<div class="cal-cell"><div class="${cls}">${ok ? num : ""}${ok && out.indexOf(num) > -1 ? '<span class="d"></span>' : ""}</div></div>`; }
  const wd = "LMMJVSD".split("").map((x) => `<div style="text-align:center;font-size:11px;font-weight:800;color:#A79F82">${x}</div>`).join("");
  return `<div class="card" style="padding:18px"><div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px"><div style="font-size:17px;font-weight:800">Diciembre 2026</div><div style="display:flex;align-items:center;gap:6px;font-size:12px;font-weight:700;color:#8A8065"><span style="width:8px;height:8px;border-radius:50%;background:#E0553F"></span>2 salidas</div></div><div class="cal-grid" style="margin-bottom:6px">${wd}</div><div class="cal-grid">${cells}</div></div>`;
}
function salidasScreen() {
  const cards = SAL.map((s) => `<div class="card salida"><div class="ph" style="background:${s[0]}"><div class="g"></div><span>Foto de ejemplo</span></div><div class="bd"><div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px"><div style="font-size:16px;font-weight:800">${s[1]}</div><div style="font-size:12px;color:#8A8065;white-space:nowrap">${s[2]}</div></div><div style="font-size:14px;line-height:1.45">${s[3]}</div><div style="display:inline-flex;align-items:center;gap:6px;font-size:13px;font-weight:700;color:#8A8065;margin-top:2px">${SVG.bat.replace("currentColor", "#F0A93C")}${s[4]}</div></div></div>`).join("");
  return `<div class="screen scroll">${EX}${calendar()}${cards}</div>`;
}
function nosotrosScreen() {
  const wk = [["S1", 3], ["S2", 6.5], ["S3", 4], ["S4", 8], ["S5", 5.5], ["S6", 6.7]] as [string, number][];
  const max = 8, best = 3;
  const bars = wk.map((w, i) => { const h = Math.max(10, Math.round((w[1] / max) * 100)); return `<div class="barwrap"><div class="barval">${String(w[1]).replace(".", ",")}h</div><div class="bar${i === best ? " hi" : ""}" style="height:${h}%"></div><div class="barlbl">${w[0]}</div></div>`; }).join("");
  const ptName = S.partner?.name ?? "tu persona";
  return `<div class="screen scroll">${EX}
    <div class="hero"><div class="heroIc">${ICON("corazon")}</div><div class="heroTx"><div class="heroLbl">Vos y ${esc(ptName)}, juntos</div><div class="heroBig">48 h 20 min</div><div class="heroSub">Se suman cuando están cerca, a menos de 100 m, por 10 minutos o más.</div></div></div>
    <div class="card" style="padding:18px"><div class="rowhead"><div style="font-size:16px;font-weight:800">Horas juntos por semana</div><div class="seg">mejor 8 h</div></div><div class="bars">${bars}</div></div>
    <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px"><div class="card" style="padding:16px"><div style="font-size:12px;font-weight:700;color:#8A8065">Esta semana</div><div class="statn">6 h 40 min</div></div><div class="card" style="padding:16px"><div style="font-size:12px;font-weight:700;color:#8A8065">Este mes</div><div class="statn">21 h 15 min</div></div></div>
  </div>`;
}

// ---------- OVERLAYS ----------
function pauseOverlay() {
  return `<div class="ovl" data-act="close-pause"><div class="psheet">
    <div style="font-size:19px;font-weight:800">Pausar mi ubicación</div>
    <div style="font-size:14px;color:#8A8065;line-height:1.45">${esc(S.partner?.name ?? "Tu persona")} va a ver que estás en pausa. Volvés a compartir cuando quieras.</div>
    <button class="opt" data-pause="30">30 minutos</button>
    <button class="opt" data-pause="120">2 horas</button>
    <button class="opt" data-pause="720">Hasta más tarde</button>
    <button class="cancel" data-act="close-pause">Cancelar</button>
  </div></div>`;
}
function settingsOverlay() {
  const on = S.sharing;
  return `<div class="ovl" data-act="close-settings"><div class="psheet">
    <div style="font-size:19px;font-weight:800">Ajustes y privacidad</div>
    <div class="setrow" data-act="toggle"><div style="min-width:0"><div style="font-weight:800;font-size:15px">Compartir mi ubicación</div><div style="font-size:12.5px;color:#8A8065;margin-top:1px">${on ? (S.partner?.name ?? "Tu persona") + " te ve en vivo" : "En pausa · nadie te ve ahora"}</div></div><div class="sw${on ? " on" : ""}"><i></i></div></div>
    <button class="opt" data-act="open-pause">Pausar por un rato</button>
    <div style="font-size:13px;font-weight:800;color:#8A8065;margin:6px 2px 0">Cómo funciona</div>
    <div class="priv"><div class="pic" style="background:linear-gradient(150deg,#E4F6DD,#C9ECBD)"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#3E8A4B" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg></div><div class="tx">Los dos se ven igual. Nadie activa la ubicación del otro.</div></div>
    <div class="priv"><div class="pic" style="background:linear-gradient(150deg,#FFF0CE,#FFDF9E)">${SVG.bell}</div><div class="tx">Si pausás, a ${esc(S.partner?.name ?? "tu persona")} le aparece que estás en pausa. Nada a escondidas.</div></div>
    <button class="cancel" data-act="logout" style="color:#9C3A27">Cerrar sesión</button>
    <button class="cancel" data-act="close-settings">Cerrar</button>
  </div></div>`;
}

// ---------- sharing actions ----------
async function setSharing(enabled: boolean, pauseMin = 0) {
  S.sharing = enabled && !pauseMin;
  S.pausedUntil = pauseMin ? Date.now() + pauseMin * 60000 : null;
  await call("PUT", "/api/sharing", { enabled, pause_minutes: pauseMin });
  if (enabled && !pauseMin) { await startSharing((m) => toast(m), onOwnPoint); }
  else { await stopSharing(); if (pauseMin) toast(`Le avisamos a ${S.partner?.name ?? "tu persona"} que pausaste`); }
  renderTab();
}

// ---------- eventos ----------
document.addEventListener("click", (e) => {
  const t = (e.target as HTMLElement).closest("[data-act],[data-tab],[data-pause]") as HTMLElement | null;
  if (!t) return;
  const tab = t.getAttribute("data-tab");
  if (tab) { S.tab = tab as any; renderTab(); return; }
  const pause = t.getAttribute("data-pause");
  if (pause) { S.sheetPause = false; setSharing(true, parseInt(pause, 10)); return; }
  const act = t.getAttribute("data-act");
  if (act === "open-settings") { S.settings = true; renderTab(); }
  else if (act === "close-settings") { S.settings = false; renderTab(); }
  else if (act === "open-pause") { S.settings = false; S.sheetPause = true; renderTab(); }
  else if (act === "close-pause") { S.sheetPause = false; renderTab(); }
  else if (act === "toggle") { S.settings = false; setSharing(!S.sharing); }
  else if (act === "logout") logout();
});

// ---------- arranque ----------
async function boot() {
  if (getToken()) await home(); else authView();
}
boot();
