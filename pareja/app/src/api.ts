export const API = "https://pareja-api.deployuy.workers.dev";
const KEY = "pareja_token";
export const getToken = () => localStorage.getItem(KEY);
export const setToken = (t: string | null) => {
  if (t) return localStorage.setItem(KEY, t);
  localStorage.removeItem(KEY); localStorage.removeItem("near_me");
  Object.keys(localStorage).filter((k) => k.startsWith("nc:")).forEach((k) => localStorage.removeItem(k)); // borra la caché al salir
};

// Estado de red: si un GET falla sin internet, se responde con la última copia guardada.
export const net = { off: false };
function setOff(v: boolean) {
  if (net.off === v) return;
  net.off = v;
  window.dispatchEvent(new CustomEvent("netchange"));
}
const cacheable = (p: string) => !p.startsWith("/api/geocode") && !p.includes("/photo");

export async function call<T = any>(method: string, path: string, body?: unknown, ms = 0): Promise<{ status: number; data: T }> {
  const t = getToken();
  // Sin señal el fetch puede quedar colgado minutos: los GET se cortan rápido y caen a la copia guardada.
  const ac = method === "GET" || ms ? new AbortController() : null;
  const to = ac ? setTimeout(() => ac.abort(), ms || (net.off ? 2500 : 5000)) : 0;
  try {
    const r = await fetch(API + path, {
      signal: ac?.signal,
      method,
      headers: { "content-type": "application/json", ...(t ? { authorization: `Bearer ${t}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const data = (await r.json().catch(() => ({}))) as T;
    clearTimeout(to);
    setOff(false);
    if (method === "GET" && r.ok && cacheable(path)) {
      try { const j = JSON.stringify(data); if (j.length < 400000) localStorage.setItem("nc:" + path, j); } catch { /* sin espacio: se ignora */ }
    }
    return { status: r.status, data };
  } catch {
    clearTimeout(to);
    if (method === "GET" && cacheable(path)) {
      const c = localStorage.getItem("nc:" + path);
      if (c && t) { setOff(true); try { return { status: 200, data: JSON.parse(c) as T }; } catch { /* sigue */ } }
    }
    setOff(true);
    // Sin internet o el servidor no responde: devolvemos un error visible en vez de fallar en silencio.
    return { status: 0, data: { error: "No se pudo conectar. Revisa tu internet e inténtalo de nuevo." } as T };
  }
}
