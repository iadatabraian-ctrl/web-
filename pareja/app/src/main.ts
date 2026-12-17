import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { API, call, getToken, setToken } from "./api";
import { startSharing, stopSharing } from "./tracking";

const root = document.getElementById("app")!;
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
let poll: number | undefined;
// Punto de "tu ubicación": centrado exacto en la coordenada.
function dot(): HTMLElement {
  const d = document.createElement("div");
  d.style.cssText = "width:18px;height:18px;border-radius:50%;background:#3D3A2E;border:3px solid #fff;box-shadow:0 0 0 2px rgba(61,58,46,.25),0 1px 4px rgba(0,0,0,.4)";
  return d;
}
let sock: WebSocket | null = null;
let retry: number | undefined;

function authView(msg = "") {
  root.innerHTML = `<div class="card"><h2>Nosotros</h2>
    <input id="n" placeholder="Nombre (solo al registrarte)"><input id="e" type="email" placeholder="Email">
    <input id="p" type="password" placeholder="Contraseña (mín. 8)">
    <div class="msg">${esc(msg)}</div>
    <button id="login">Entrar</button><button id="reg" class="sec">Crear cuenta</button></div>`;
  const val = (id: string) => (document.getElementById(id) as HTMLInputElement).value;
  const go = async (path: string) => {
    const payload = { email: val("e"), password: val("p"), name: val("n") };
    const box = document.querySelector(".msg")!;
    box.textContent = "Conectando…";
    const r = await call<any>("POST", path, payload);
    if (r.data.token) { setToken(r.data.token); home(); } else box.textContent = r.data.error ?? "Error";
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
  root.innerHTML = `<div class="card"><h2>Conectar con alguien</h2>
    <p class="muted">Uno genera un código y el otro lo ingresa. Vence en 48 h y sirve una vez.</p>
    <button id="gen">Generar código</button><div id="code" style="font-size:28px;text-align:center;margin:10px"></div>
    <input id="c" placeholder="Código de la otra persona"><button id="join" class="sec">Vincular</button>
    <div class="msg">${esc(msg)}</div><button id="re" class="sec">Ya me vincularon: actualizar</button>
    <button id="solo" class="sec">Probar sin pareja</button></div>`;
  document.getElementById("gen")!.onclick = async () => {
    const r = await call<any>("POST", "/api/invite", {});
    document.getElementById("code")!.textContent = r.data.code ?? r.data.error;
  };
  document.getElementById("join")!.onclick = async () => {
    const r = await call<any>("POST", "/api/join", { code: (document.getElementById("c") as HTMLInputElement).value });
    r.status === 200 ? home() : pairView(r.data.error);
  };
  document.getElementById("re")!.onclick = home;
  document.getElementById("solo")!.onclick = () => mapView(null);
}

async function mapView(partnerName: string | null) {
  root.innerHTML = `<div id="map"></div><div class="bar"><div id="me" class="muted"></div><div id="st" class="muted"></div>
    <button id="center" class="sec">Centrar en mí</button>
    <div class="row"><button id="on">Compartir mi ubicación</button><button id="p30" class="sec">Pausar 30 min</button><button id="off" class="sec">Dejar de compartir</button></div>
    ${partnerName ? "" : '<button id="link" class="sec">Conectar con alguien</button>'}
    <button id="out" class="sec">Salir</button></div>`;
  const map = new maplibregl.Map({
    container: "map", center: [-56.0, -32.8], zoom: 5.5,
    style: { version: 8, sources: { osm: { type: "raster", tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"], tileSize: 256, attribution: "© OpenStreetMap" } }, layers: [{ id: "osm", type: "raster", source: "osm" }] },
  });
  // El mapa se reajusta cuando cambia la altura del contenedor (la barra de abajo crece con los textos).
  new ResizeObserver(() => map.resize()).observe(document.getElementById("map")!);
  let marker: maplibregl.Marker | null = null;
  const st = document.getElementById("st")!;
  const me = document.getElementById("me")!;
  let own: maplibregl.Marker | null = null;
  const onOwn = (p: { lat: number; lng: number; accuracy: number }) => {
    const hh = new Date().toLocaleTimeString("es-UY", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    me.textContent = `Tu ubicación: ±${Math.round(p.accuracy)} m · ${hh}`;
    const ll: [number, number] = [p.lng, p.lat];
    own ? own.setLngLat(ll) : (own = new maplibregl.Marker({ element: dot() }).setLngLat(ll).addTo(map), map.setCenter(ll), map.setZoom(15));
  };
  const setSharing = async (enabled: boolean, pause = 0) => {
    await call("PUT", "/api/sharing", { enabled, pause_minutes: pause });
    if (enabled && !pause) { me.textContent = "Buscando tu ubicación…"; await startSharing((m) => (me.textContent = m), onOwn); } else { await stopSharing(); me.textContent = enabled ? "Pausado 30 min." : "Dejaste de compartir."; }
  };
  const locate = (flyIfKnown: boolean) => {
    if (!("geolocation" in navigator)) { me.textContent = "Este teléfono no ofrece ubicación."; return; }
    me.textContent = "Buscando tu ubicación…";
    navigator.geolocation.getCurrentPosition(
      (pos) => { onOwn({ lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: pos.coords.accuracy }); if (flyIfKnown) map.flyTo({ center: [pos.coords.longitude, pos.coords.latitude], zoom: 16 }); },
      (err) => { me.textContent = err.code === 1 ? "Sin permiso de ubicación. Activalo en Ajustes → Apps → Nosotros → Permisos." : "No pude obtener tu ubicación. Revisá que el GPS esté encendido."; },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 },
    );
  };
  document.getElementById("center")!.onclick = () => locate(true);
  locate(false);
  document.getElementById("on")!.onclick = () => setSharing(true);
  document.getElementById("p30")!.onclick = () => setSharing(true, 30);
  document.getElementById("off")!.onclick = () => setSharing(false);
  document.getElementById("link")?.addEventListener("click", () => { clearInterval(poll); clearTimeout(retry); pairView(); });
  document.getElementById("out")!.onclick = async () => { clearInterval(poll); clearTimeout(retry); if (sock) { sock.onclose = null; sock.close(); } await stopSharing(); await call("PUT", "/api/sharing", { enabled: false }); setToken(null); authView(); };
  const show = (d: { lat: number; lng: number; battery?: number | null; ts: number }) => {
    const ago = Math.max(0, Math.round((Date.now() - d.ts) / 60000));
    st.textContent = `${partnerName ?? "La otra persona"}: hace ${ago} min${d.battery != null ? ` · batería ${d.battery}%` : ""}`;
    const ll: [number, number] = [d.lng, d.lat];
    marker ? marker.setLngLat(ll) : (marker = new maplibregl.Marker({ color: "#F5C84C", anchor: "bottom" }).setLngLat(ll).addTo(map), map.setCenter(ll));
  };
  const hide = () => { st.textContent = `${partnerName ?? "La otra persona"} no está compartiendo ahora.`; marker?.remove(); marker = null; };
  // Sondeo lento de respaldo: cubre arranque y cortes del WebSocket.
  const tick = async () => {
    const r = await call<any>("GET", "/api/partner/location");
    r.data.sharing ? show(r.data) : hide();
  };
  // Tiempo real: el token viaja en el subprotocolo, no en la URL.
  const connect = () => {
    const t = getToken();
    if (!t) return;
    sock = new WebSocket(API.replace(/^http/, "ws") + "/ws", ["pareja", t]);
    sock.onmessage = (e) => {
      const m = JSON.parse(String(e.data));
      m.type === "loc" ? show(m) : m.type === "stopped" && hide();
    };
    sock.onclose = () => { sock = null; retry = window.setTimeout(connect, 5000); };
  };
  clearInterval(poll); clearTimeout(retry); sock?.close();
  if (partnerName) { tick(); connect(); poll = window.setInterval(tick, 60000); } else st.textContent = "Modo solo: probá tu ubicación. Cuando conectes con alguien, lo vas a ver acá.";
}

getToken() ? home() : authView();
