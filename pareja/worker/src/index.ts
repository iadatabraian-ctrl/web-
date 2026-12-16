import { Hono } from "hono";
import { cors } from "hono/cors";
import { hashPassword, randomToken, safeEqual, signJwt, verifyJwt } from "./crypto";

export { CoupleRoom } from "./room";

type Env = { DB: D1Database; JWT_SECRET: string; ROOM: DurableObjectNamespace };
type Vars = { userId: string };

const app = new Hono<{ Bindings: Env; Variables: Vars }>();
const now = () => Date.now();

async function notifyPartner(c: { env: Env }, userId: string, message: unknown) {
  const u = await c.env.DB.prepare("SELECT couple_id FROM users WHERE id = ?").bind(userId).first<{ couple_id: string | null }>();
  if (!u?.couple_id) return;
  const stub = c.env.ROOM.get(c.env.ROOM.idFromName(u.couple_id));
  await stub.fetch("https://room/broadcast", { method: "POST", body: JSON.stringify({ from: userId, message }) });
}
const TOKEN_TTL = 60 * 60 * 24 * 30;
const INVITE_TTL_MS = 48 * 60 * 60 * 1000;

// La app Android corre en un WebView con origen https://localhost (Capacitor). Solo esos orígenes pueden llamar a la API.
app.use("*", cors({
  origin: ["https://localhost", "http://localhost", "capacitor://localhost"],
  allowMethods: ["GET", "POST", "PUT", "OPTIONS"],
  allowHeaders: ["Authorization", "Content-Type"],
  maxAge: 86400,
}));

app.get("/health", (c) => c.json({ ok: true }));

app.post("/auth/register", async (c) => {
  const { email, name, password } = await c.req.json<{ email?: string; name?: string; password?: string }>();
  if (!email || !name || !password || password.length < 8) return c.json({ error: "datos inválidos" }, 400);
  const mail = email.trim().toLowerCase();
  const exists = await c.env.DB.prepare("SELECT 1 FROM users WHERE email = ?").bind(mail).first();
  if (exists) return c.json({ error: "email ya registrado" }, 409);
  const id = randomToken(12);
  const salt = randomToken(16);
  const hash = await hashPassword(password, salt);
  await c.env.DB.batch([
    c.env.DB.prepare("INSERT INTO users (id,email,name,pass_salt,pass_hash,created_at) VALUES (?,?,?,?,?,?)").bind(id, mail, name.trim(), salt, hash, now()),
    c.env.DB.prepare("INSERT INTO sharing (user_id,enabled,updated_at) VALUES (?,0,?)").bind(id, now()),
  ]);
  return c.json({ token: await signJwt({ sub: id }, c.env.JWT_SECRET, TOKEN_TTL) }, 201);
});

app.post("/auth/login", async (c) => {
  const { email, password } = await c.req.json<{ email?: string; password?: string }>();
  if (!email || !password) return c.json({ error: "datos inválidos" }, 400);
  const u = await c.env.DB.prepare("SELECT id,pass_salt,pass_hash FROM users WHERE email = ?").bind(email.trim().toLowerCase()).first<{ id: string; pass_salt: string; pass_hash: string }>();
  // Mismo costo de cómputo exista o no el usuario.
  const hash = await hashPassword(password, u?.pass_salt ?? randomToken(16));
  if (!u || !safeEqual(hash, u.pass_hash)) return c.json({ error: "credenciales inválidas" }, 401);
  return c.json({ token: await signJwt({ sub: u.id }, c.env.JWT_SECRET, TOKEN_TTL) });
});

// WebSocket: el token viaja en el subprotocolo (["pareja", token]) y no en la URL, para que no quede en logs.
app.get("/ws", async (c) => {
  if (c.req.header("Upgrade") !== "websocket") return c.text("esperaba websocket", 426);
  const protos = (c.req.header("Sec-WebSocket-Protocol") ?? "").split(",").map((x) => x.trim());
  const p = protos[0] === "pareja" && protos[1] ? await verifyJwt(protos[1], c.env.JWT_SECRET) : null;
  if (!p?.sub) return c.text("no autorizado", 401);
  const u = await c.env.DB.prepare("SELECT couple_id FROM users WHERE id = ?").bind(p.sub).first<{ couple_id: string | null }>();
  if (!u?.couple_id) return c.text("sin pareja", 409);
  const stub = c.env.ROOM.get(c.env.ROOM.idFromName(u.couple_id));
  return stub.fetch("https://room/connect", { headers: { Upgrade: "websocket", "X-User-Id": p.sub } });
});

app.use("/api/*", async (c, next) => {
  const h = c.req.header("Authorization");
  const p = h?.startsWith("Bearer ") ? await verifyJwt(h.slice(7), c.env.JWT_SECRET) : null;
  if (!p?.sub) return c.json({ error: "no autorizado" }, 401);
  c.set("userId", p.sub);
  await next();
});

app.get("/api/me", async (c) => {
  const id = c.get("userId");
  const me = await c.env.DB.prepare("SELECT id,name,email,couple_id FROM users WHERE id = ?").bind(id).first<{ id: string; name: string; email: string; couple_id: string | null }>();
  if (!me) return c.json({ error: "no existe" }, 404);
  const partner = me.couple_id
    ? await c.env.DB.prepare("SELECT id,name FROM users WHERE couple_id = ? AND id != ?").bind(me.couple_id, id).first()
    : null;
  return c.json({ me, partner });
});

// Crea la pareja (si hace falta) y devuelve un código de un solo uso.
app.post("/api/invite", async (c) => {
  const id = c.get("userId");
  const me = await c.env.DB.prepare("SELECT couple_id FROM users WHERE id = ?").bind(id).first<{ couple_id: string | null }>();
  let coupleId = me?.couple_id ?? null;
  if (coupleId) {
    const n = await c.env.DB.prepare("SELECT COUNT(*) AS n FROM users WHERE couple_id = ?").bind(coupleId).first<{ n: number }>();
    if ((n?.n ?? 0) >= 2) return c.json({ error: "la pareja ya está completa" }, 409);
  } else {
    coupleId = randomToken(12);
    await c.env.DB.batch([
      c.env.DB.prepare("INSERT INTO couples (id,created_at) VALUES (?,?)").bind(coupleId, now()),
      c.env.DB.prepare("UPDATE users SET couple_id = ? WHERE id = ?").bind(coupleId, id),
    ]);
  }
  const code = randomToken(6).toUpperCase().replace(/[-_]/g, "X");
  await c.env.DB.prepare("INSERT INTO invites (code,couple_id,created_by,expires_at) VALUES (?,?,?,?)").bind(code, coupleId, id, now() + INVITE_TTL_MS).run();
  return c.json({ code, expires_in_hours: 48 });
});

app.post("/api/join", async (c) => {
  const id = c.get("userId");
  const { code } = await c.req.json<{ code?: string }>();
  if (!code) return c.json({ error: "falta código" }, 400);
  const me = await c.env.DB.prepare("SELECT couple_id FROM users WHERE id = ?").bind(id).first<{ couple_id: string | null }>();
  if (me?.couple_id) return c.json({ error: "ya tenés pareja vinculada" }, 409);
  // Canje atómico: solo uno gana si dos intentan a la vez.
  const claim = await c.env.DB.prepare("UPDATE invites SET used_at = ? WHERE code = ? AND used_at IS NULL AND expires_at > ? AND created_by != ? RETURNING couple_id")
    .bind(now(), code.trim().toUpperCase(), now(), id).first<{ couple_id: string }>();
  if (!claim) return c.json({ error: "código inválido, vencido o usado" }, 400);
  const n = await c.env.DB.prepare("SELECT COUNT(*) AS n FROM users WHERE couple_id = ?").bind(claim.couple_id).first<{ n: number }>();
  if ((n?.n ?? 0) >= 2) return c.json({ error: "la pareja ya está completa" }, 409);
  await c.env.DB.prepare("UPDATE users SET couple_id = ? WHERE id = ?").bind(claim.couple_id, id).run();
  return c.json({ ok: true });
});

// Cada persona controla solo su propia compartición. Nadie puede activarla por el otro.
app.put("/api/sharing", async (c) => {
  const id = c.get("userId");
  const { enabled, pause_minutes } = await c.req.json<{ enabled?: boolean; pause_minutes?: number }>();
  const pausedUntil = pause_minutes && pause_minutes > 0 ? now() + pause_minutes * 60_000 : null;
  await c.env.DB.prepare("UPDATE sharing SET enabled = ?, paused_until = ?, updated_at = ? WHERE user_id = ?")
    .bind(enabled ? 1 : 0, pausedUntil, now(), id).run();
  if (!enabled || pausedUntil) c.executionCtx.waitUntil(notifyPartner(c, id, { type: "stopped" }));
  return c.json({ enabled: !!enabled, paused_until: pausedUntil });
});

app.get("/api/sharing", async (c) => {
  const id = c.get("userId");
  const mine = await c.env.DB.prepare("SELECT enabled,paused_until FROM sharing WHERE user_id = ?").bind(id).first();
  const partner = await c.env.DB.prepare(
    "SELECT s.enabled, s.paused_until FROM sharing s JOIN users u ON u.id = s.user_id WHERE u.couple_id = (SELECT couple_id FROM users WHERE id = ?) AND u.id != ?",
  ).bind(id, id).first();
  return c.json({ mine, partner });
});

// El servidor hace cumplir el consentimiento: si la persona no está compartiendo, no se guarda nada.
app.post("/api/location", async (c) => {
  const id = c.get("userId");
  const b = await c.req.json<{ lat?: number; lng?: number; accuracy?: number; battery?: number }>();
  if (typeof b.lat !== "number" || typeof b.lng !== "number" || Math.abs(b.lat) > 90 || Math.abs(b.lng) > 180)
    return c.json({ error: "coordenadas inválidas" }, 400);
  const sh = await c.env.DB.prepare("SELECT enabled,paused_until FROM sharing WHERE user_id = ?").bind(id).first<{ enabled: number; paused_until: number | null }>();
  if (!sh?.enabled || (sh.paused_until && sh.paused_until > now())) return c.json({ error: "compartición desactivada" }, 403);
  const battery = typeof b.battery === "number" ? Math.max(0, Math.min(100, Math.round(b.battery))) : null;
  await c.env.DB.prepare(
    "INSERT INTO last_location (user_id,lat,lng,accuracy,battery,ts) VALUES (?,?,?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET lat=excluded.lat,lng=excluded.lng,accuracy=excluded.accuracy,battery=excluded.battery,ts=excluded.ts",
  ).bind(id, b.lat, b.lng, b.accuracy ?? null, battery, now()).run();
  c.executionCtx.waitUntil(notifyPartner(c, id, { type: "loc", lat: b.lat, lng: b.lng, accuracy: b.accuracy ?? null, battery, ts: now() }));
  return c.json({ ok: true });
});

app.get("/api/partner/location", async (c) => {
  const id = c.get("userId");
  const row = await c.env.DB.prepare(
    `SELECT u.name, s.enabled, s.paused_until, l.lat, l.lng, l.accuracy, l.battery, l.ts
     FROM users u JOIN sharing s ON s.user_id = u.id LEFT JOIN last_location l ON l.user_id = u.id
     WHERE u.couple_id = (SELECT couple_id FROM users WHERE id = ?) AND u.id != ?`,
  ).bind(id, id).first<any>();
  if (!row) return c.json({ partner: false });
  const paused = !!row.paused_until && row.paused_until > now();
  if (!row.enabled || paused || row.lat == null) return c.json({ partner: true, name: row.name, sharing: false, paused_until: paused ? row.paused_until : null });
  return c.json({ partner: true, name: row.name, sharing: true, lat: row.lat, lng: row.lng, accuracy: row.accuracy, battery: row.battery, ts: row.ts });
});

export default app;
