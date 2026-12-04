import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { call, getToken, setToken } from "./api";
import { startSharing, stopSharing } from "./tracking";

const root = document.getElementById("app")!;
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
let poll: number | undefined;

function authView(msg = "") {
  root.innerHTML = `<div class="card"><h2>Pareja</h2>
    <input id="n" placeholder="Nombre (solo al registrarte)"><input id="e" type="email" placeholder="Email">
    <input id="p" type="password" placeholder="Contraseña (mín. 8)">
    <div class="msg">${esc(msg)}</div>
    <button id="login">Entrar</button><button id="reg" class="sec">Crear cuenta</button></div>`;
  const val = (id: string) => (document.getElementById(id) as HTMLInputElement).value;
  const go = async (path: string) => {
    const r = await call<any>("POST", path, { email: val("e"), password: val("p"), name: val("n") });
    if (r.data.token) { setToken(r.data.token); home(); } else authView(r.data.error ?? "Error");
  };
  document.getElementById("login")!.onclick = () => go("/auth/login");
  document.getElementById("reg")!.onclick = () => go("/auth/register");
}

async function home() {
  const r = await call<any>("GET", "/api/me");
  if (r.status === 401) { setToken(null); return authView(); }
  r.data.partner ? mapView(r.data.partner.name) : pairView();
}

function pairView(msg = "") {
  root.innerHTML = `<div class="card"><h2>Vincular pareja</h2>
    <p class="muted">Uno genera un código y el otro lo ingresa. Vence en 48 h y sirve una vez.</p>
    <button id="gen">Generar código</button><div id="code" style="font-size:28px;text-align:center;margin:10px"></div>
    <input id="c" placeholder="Código de tu pareja"><button id="join" class="sec">Vincular</button>
    <div class="msg">${esc(msg)}</div><button id="re" class="sec">Ya me vincularon: actualizar</button></div>`;
  document.getElementById("gen")!.onclick = async () => {
    const r = await call<any>("POST", "/api/invite", {});
    document.getElementById("code")!.textContent = r.data.code ?? r.data.error;
  };
  document.getElementById("join")!.onclick = async () => {
    const r = await call<any>("POST", "/api/join", { code: (document.getElementById("c") as HTMLInputElement).value });
    r.status === 200 ? home() : pairView(r.data.error);
  };
  document.getElementById("re")!.onclick = home;
}

async function mapView(partnerName: string) {
  root.innerHTML = `<div id="map"></div><div class="bar"><div id="st" class="muted"></div>
    <div class="row"><button id="on">Compartir mi ubicación</button><button id="p30" class="sec">Pausar 30 min</button><button id="off" class="sec">Dejar de compartir</button></div>
    <button id="out" class="sec">Salir</button></div>`;
  const map = new maplibregl.Map({
    container: "map", center: [-56.16, -34.9], zoom: 12,
    style: { version: 8, sources: { osm: { type: "raster", tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"], tileSize: 256, attribution: "© OpenStreetMap" } }, layers: [{ id: "osm", type: "raster", source: "osm" }] },
  });
  let marker: maplibregl.Marker | null = null;
  const st = document.getElementById("st")!;
  const setSharing = async (enabled: boolean, pause = 0) => {
    await call("PUT", "/api/sharing", { enabled, pause_minutes: pause });
    if (enabled && !pause) await startSharing((m) => (st.textContent = m)); else await stopSharing();
  };
  document.getElementById("on")!.onclick = () => setSharing(true);
  document.getElementById("p30")!.onclick = () => setSharing(true, 30);
  document.getElementById("off")!.onclick = () => setSharing(false);
  document.getElementById("out")!.onclick = async () => { clearInterval(poll); await stopSharing(); await call("PUT", "/api/sharing", { enabled: false }); setToken(null); authView(); };
  const tick = async () => {
    const r = await call<any>("GET", "/api/partner/location");
    if (!r.data.sharing) { st.textContent = `${partnerName} no está compartiendo ahora.`; return; }
    const ago = Math.max(0, Math.round((Date.now() - r.data.ts) / 60000));
    st.textContent = `${partnerName}: hace ${ago} min${r.data.battery != null ? ` · batería ${r.data.battery}%` : ""}`;
    const ll: [number, number] = [r.data.lng, r.data.lat];
    marker ? marker.setLngLat(ll) : (marker = new maplibregl.Marker({ color: "#e8456b" }).setLngLat(ll).addTo(map), map.setCenter(ll));
  };
  clearInterval(poll); tick(); poll = window.setInterval(tick, 8000);
}

getToken() ? home() : authView();
