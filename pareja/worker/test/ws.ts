const HTTP = process.env.API ?? "http://localhost:8787";
const WS = HTTP.replace(/^http/, "ws");
const j = async (m: string, p: string, body?: unknown, t?: string) => {
  const r = await fetch(HTTP + p, { method: m, headers: { "content-type": "application/json", ...(t ? { authorization: `Bearer ${t}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { s: r.status, b: await r.json().catch(() => null) as any };
};
const ok = (n: string, c: boolean) => { console.log(c ? "OK  " : "FAIL", n); if (!c) process.exitCode = 1; };
const sfx = Date.now();
const a = (await j("POST", "/auth/register", { email: `wa${sfx}@t.com`, name: "A", password: "password1" })).b.token;
const b = (await j("POST", "/auth/register", { email: `wb${sfx}@t.com`, name: "B", password: "password1" })).b.token;
const code = (await j("POST", "/api/invite", {}, a)).b.code;
await j("POST", "/api/join", { code }, b);

const open = (token: string) => new Promise<WebSocket>((res, rej) => {
  const ws = new WebSocket(WS + "/ws", ["pareja", token]);
  ws.onopen = () => res(ws); ws.onerror = () => rej(new Error("ws error"));
});
const next = (ws: WebSocket, ms = 4000) => new Promise<any>((res) => {
  const t = setTimeout(() => res(null), ms);
  ws.onmessage = (e) => { clearTimeout(t); res(JSON.parse(String(e.data))); };
});

let badRejected = false;
try { await open("token-falso"); } catch { badRejected = true; }
ok("token inválido no conecta", badRejected);

const wsB = await open(b);
ok("B conecta con subprotocolo", wsB.readyState === 1);
await j("PUT", "/api/sharing", { enabled: true }, a);
const pm = next(wsB);
await j("POST", "/api/location", { lat: -34.9, lng: -56.16, accuracy: 5, battery: 61 }, a);
const m1 = await pm;
ok("B recibe la ubicación de A en vivo", m1?.type === "loc" && m1.lat === -34.9 && m1.battery === 61);

const pm2 = next(wsB);
await j("PUT", "/api/sharing", { enabled: true, pause_minutes: 30 }, a);
const m2 = await pm2;
ok("B recibe 'stopped' cuando A pausa", m2?.type === "stopped");

// A no debe recibir sus propios mensajes
const wsA = await open(a);
const own = next(wsA, 1500);
await j("PUT", "/api/sharing", { enabled: true }, a);
await j("POST", "/api/location", { lat: 1, lng: 1 }, a);
ok("A no recibe eco de sus propios mensajes", (await own) === null);
wsA.close(); wsB.close();
