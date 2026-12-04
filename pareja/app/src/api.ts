export const API = "https://pareja-api.deployuy.workers.dev";
const KEY = "pareja_token";
export const getToken = () => localStorage.getItem(KEY);
export const setToken = (t: string | null) => (t ? localStorage.setItem(KEY, t) : localStorage.removeItem(KEY));

export async function call<T = any>(method: string, path: string, body?: unknown): Promise<{ status: number; data: T }> {
  const t = getToken();
  const r = await fetch(API + path, {
    method,
    headers: { "content-type": "application/json", ...(t ? { authorization: `Bearer ${t}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: r.status, data: (await r.json().catch(() => ({}))) as T };
}
