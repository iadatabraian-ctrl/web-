const B = process.env.API ?? "http://localhost:8787";
const j = async (m: string, p: string, body?: unknown, t?: string) => {
  const r = await fetch(B + p, { method: m, headers: { "content-type": "application/json", ...(t ? { authorization: `Bearer ${t}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { s: r.status, b: await r.json().catch(() => null) as any };
};
const ok = (n: string, c: boolean) => { console.log(c ? "OK  " : "FAIL", n); if (!c) process.exitCode = 1; };
const sfx = Date.now();
const a = await j("POST", "/auth/register", { email: `a${sfx}@t.com`, name: "A", password: "password1" });
const b = await j("POST", "/auth/register", { email: `b${sfx}@t.com`, name: "B", password: "password1" });
ok("registro A y B", a.s === 201 && b.s === 201);
ok("login mala clave 401", (await j("POST", "/auth/login", { email: `a${sfx}@t.com`, password: "x" })).s === 401);
ok("api sin token 401", (await j("GET", "/api/me")).s === 401);
const inv = await j("POST", "/api/invite", {}, a.b.token);
ok("invite A", inv.s === 200 && !!inv.b.code);
ok("A no puede canjear su propio código", (await j("POST", "/api/join", { code: inv.b.code }, a.b.token)).s !== 200);
ok("B canjea", (await j("POST", "/api/join", { code: inv.b.code }, b.b.token)).s === 200);
ok("código no se reusa", (await j("POST", "/api/join", { code: inv.b.code }, b.b.token)).s !== 200);
const me = await j("GET", "/api/me", undefined, a.b.token);
ok("A ve a B como pareja", me.b.partner?.name === "B");
await j("PUT", "/api/sharing", { enabled: true }, a.b.token);
const sh = await j("GET", "/api/sharing", undefined, b.b.token);
ok("B ve que A comparte, y B no", sh.b.partner?.enabled === 1 && sh.b.mine?.enabled === 0);

// --- fase 2: ubicación ---
const loc = { lat: -34.9, lng: -56.16, accuracy: 8, battery: 77 };
ok("B sin compartir no puede subir ubicación (403)", (await j("POST", "/api/location", loc, b.b.token)).s === 403);
ok("A comparte y sube ubicación", (await j("POST", "/api/location", loc, a.b.token)).s === 200);
ok("coordenadas inválidas rechazadas", (await j("POST", "/api/location", { lat: 999, lng: 0 }, a.b.token)).s === 400);
const pl = await j("GET", "/api/partner/location", undefined, b.b.token);
ok("B ve la posición de A", pl.b.sharing === true && pl.b.lat === loc.lat && pl.b.battery === 77);
ok("A no ve a B (B no comparte)", (await j("GET", "/api/partner/location", undefined, a.b.token)).b.sharing === false);
await j("PUT", "/api/sharing", { enabled: true, pause_minutes: 30 }, a.b.token);
const paused = await j("GET", "/api/partner/location", undefined, b.b.token);
ok("pausa de A oculta su posición y no filtra coordenadas", paused.b.sharing === false && paused.b.lat === undefined);
