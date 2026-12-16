export const API = "https://pareja-api.deployuy.workers.dev";
const KEY = "pareja_token";
export const getToken = () => localStorage.getItem(KEY);
export const setToken = (t: string | null) => (t ? localStorage.setItem(KEY, t) : localStorage.removeItem(KEY));

export async function call<T = any>(method: string, path: string, body?: unknown): Promise<{ status: number; data: T }> {
  const t = getToken();
  try {
    const r = await fetch(API + path, {
      method,
      headers: { "content-type": "application/json", ...(t ? { authorization: `Bearer ${t}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: r.status, data: (await r.json().catch(() => ({}))) as T };
  } catch {
    // Sin internet o el servidor no responde: devolvemos un error visible en vez de fallar en silencio.
    return { status: 0, data: { error: "No se pudo conectar. Revisá tu internet e intentá de nuevo." } as T };
  }
}
