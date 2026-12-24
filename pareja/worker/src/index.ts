import { Hono } from "hono";
import { cors } from "hono/cors";
import { hashPassword, randomToken, safeEqual, signJwt, verifyJwt } from "./crypto";
import { sendPush } from "./fcm";

export { CoupleRoom } from "./room";

type Env = { DB: D1Database; JWT_SECRET: string; ROOM: DurableObjectNamespace; PHOTOS?: R2Bucket; AI?: { run(model: string, input: unknown): Promise<any> }; PAIR_KEY?: string; FCM_SA?: string };
type Vars = { userId: string };

const app = new Hono<{ Bindings: Env; Variables: Vars }>();
const now = () => Date.now();
const NEAR_M = 100;        // cercanía para contar "juntos"
const MIN_TOGETHER = 300_000; // 5 min en ms
const KEEP_TOGETHER_M = 250;  // ya estando juntos, siguen "juntos" hasta separarse más de esto (moto: los teléfonos reportan con segundos de diferencia)
const DWELL_MS = 40_000;      // para avisar una llegada hay que estar dentro del lugar al menos 40 s
const FRESH_MS = 6 * 60_000;  // ubicación del otro válida si es de los últimos 6 min

function distM(aLat: number, aLng: number, bLat: number, bLng: number) {
  const R = 6371000, toR = Math.PI / 180;
  const dLat = (bLat - aLat) * toR, dLng = (bLng - aLng) * toR;
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(aLat * toR) * Math.cos(bLat * toR) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

async function coupleOf(c: { env: Env }, userId: string) {
  const u = await c.env.DB.prepare("SELECT couple_id FROM users WHERE id = ?").bind(userId).first<{ couple_id: string | null }>();
  return u?.couple_id ?? null;
}
async function partnerId(c: { env: Env }, userId: string, coupleId: string) {
  const r = await c.env.DB.prepare("SELECT id FROM users WHERE couple_id = ? AND id != ?").bind(coupleId, userId).first<{ id: string }>();
  return r?.id ?? null;
}
async function notifyPartner(c: { env: Env }, userId: string, message: unknown) {
  const cid = await coupleOf(c, userId);
  if (!cid) return;
  const stub = c.env.ROOM.get(c.env.ROOM.idFromName(cid));
  await stub.fetch("https://room/broadcast", { method: "POST", body: JSON.stringify({ from: userId, message }) });
}
const animalOf = (id: string) => (id === "near-mari" ? "🐶" : "🦭");
async function nameOf(c: { env: Env }, userId: string) {
  const u = await c.env.DB.prepare("SELECT name FROM users WHERE id = ?").bind(userId).first<{ name: string }>();
  return u?.name ?? "Tu persona";
}
// Push a la otra persona (si hay credencial FCM y tokens registrados). No bloquea nada crítico.
type NKind = "hug" | "msg" | "near" | "places" | "stop" | "dates";
// Preferencias de avisos de quien los recibe: un interruptor general + uno por tipo (por defecto todo prendido).
async function notifOn(env: Env, userId: string, kind: NKind): Promise<boolean> {
  const r = await env.DB.prepare("SELECT master,hug,msg,near,places,stop,dates FROM notif_prefs WHERE user_id = ?").bind(userId).first<Record<string, number>>();
  return !r || (r.master === 1 && r[kind] === 1);
}
// Bandeja de mensajes: se guarda siempre (aunque el aviso push esté apagado) y se limpia lo de más de 60 días.
async function saveInbox(env: Env, userId: string, kind: NKind | string, title: string, body: string, read = 0) {
  const t = Date.now();
  await env.DB.prepare("INSERT INTO inbox (user_id,kind,title,body,ts,read) VALUES (?,?,?,?,?,?)").bind(userId, kind, title, body, t, read).run();
  if (Math.random() < 0.05) await env.DB.prepare("DELETE FROM inbox WHERE ts < ?").bind(t - 60 * 86400_000).run();
}
async function pushToUser(env: Env, userId: string, kind: NKind, title: string, body: string) {
  await saveInbox(env, userId, kind, title, body).catch(() => {});
  if (!env.FCM_SA || !(await notifOn(env, userId, kind))) return;
  const toks = await env.DB.prepare("SELECT token FROM device_tokens WHERE user_id = ?").bind(userId).all<{ token: string }>();
  const list = (toks.results ?? []).map((t) => t.token); if (!list.length) return;
  const dead = await sendPush(env.FCM_SA, list, title, body.startsWith("img:") ? "📷 Foto" : body);
  for (const d of dead) await env.DB.prepare("DELETE FROM device_tokens WHERE token = ?").bind(d).run();
}
async function pushToPartner(c: { env: Env }, fromUserId: string, kind: NKind, title: string, body: string) {
  const cid = await coupleOf(c, fromUserId); if (!cid) return;
  const pid = await partnerId(c, fromUserId, cid); if (!pid) return;
  await saveInbox(c.env, pid, kind, title, body).catch(() => {});
  if (!c.env.FCM_SA) return;
  if (!(await notifOn(c.env, pid, kind))) return;
  const toks = await c.env.DB.prepare("SELECT token FROM device_tokens WHERE user_id = ?").bind(pid).all<{ token: string }>();
  const list = (toks.results ?? []).map((t) => t.token);
  if (!list.length) return;
  const dead = await sendPush(c.env.FCM_SA, list, title, body.startsWith("img:") ? "📷 Foto" : body);
  for (const d of dead) await c.env.DB.prepare("DELETE FROM device_tokens WHERE token = ?").bind(d).run();
}
const TOKEN_TTL = 60 * 60 * 24 * 30;
const INVITE_TTL_MS = 48 * 60 * 60 * 1000;

app.use("*", cors({
  origin: ["https://localhost", "http://localhost", "capacitor://localhost"],
  allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowHeaders: ["Authorization", "Content-Type"],
  maxAge: 86400,
}));

app.get("/ota/:file", async (c) => {
  const f = c.req.param("file");
  if (!/^[\w.-]+\.zip$/.test(f) || c.req.query("s") !== (await otaSig(c.env, f))) return c.text("no", 404);
  const o = await c.env.PHOTOS?.get("ota/" + f); if (!o) return c.text("no", 404);
  return new Response(o.body, { headers: { "Content-Type": "application/zip", "Content-Length": String(o.size), "Accept-Ranges": "none", "Cache-Control": "no-store" } });
});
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
  const hash = await hashPassword(password, u?.pass_salt ?? randomToken(16));
  if (!u || !safeEqual(hash, u.pass_hash)) return c.json({ error: "credenciales inválidas" }, 401);
  return c.json({ token: await signJwt({ sub: u.id }, c.env.JWT_SECRET, TOKEN_TTL) });
});

// Identidad fija para las dos personas, sin login. El app manda la clave embebida y
// "braian" o "mari"; se crean (una sola vez) ambas cuentas ya vinculadas y se devuelve token.
const SLOTS: Record<string, { id: string; name: string }> = {
  braian: { id: "near-braian", name: "Braian" },
  mari: { id: "near-mari", name: "Mari" },
};
const FIXED_COUPLE = "near-bm";
async function ensurePair(c: { env: Env }) {
  await c.env.DB.batch([
    c.env.DB.prepare("INSERT OR IGNORE INTO couples (id,created_at) VALUES (?,?)").bind(FIXED_COUPLE, now()),
    c.env.DB.prepare("INSERT OR IGNORE INTO users (id,email,name,pass_salt,pass_hash,created_at,couple_id) VALUES (?,?,?,?,?,?,?)")
      .bind(SLOTS.braian.id, "braian@near.app", SLOTS.braian.name, "x", "x", now(), FIXED_COUPLE),
    c.env.DB.prepare("INSERT OR IGNORE INTO users (id,email,name,pass_salt,pass_hash,created_at,couple_id) VALUES (?,?,?,?,?,?,?)")
      .bind(SLOTS.mari.id, "mari@near.app", SLOTS.mari.name, "x", "x", now(), FIXED_COUPLE),
    c.env.DB.prepare("INSERT OR IGNORE INTO sharing (user_id,enabled,updated_at) VALUES (?,0,?)").bind(SLOTS.braian.id, now()),
    c.env.DB.prepare("INSERT OR IGNORE INTO sharing (user_id,enabled,updated_at) VALUES (?,0,?)").bind(SLOTS.mari.id, now()),
  ]);
}
app.post("/claim", async (c) => {
  const { key, who } = await c.req.json<{ key?: string; who?: string }>();
  if (!c.env.PAIR_KEY || key !== c.env.PAIR_KEY) return c.json({ error: "no autorizado" }, 401);
  const slot = who ? SLOTS[who] : undefined;
  if (!slot) return c.json({ error: "persona inválida" }, 400);
  await ensurePair(c);
  return c.json({ token: await signJwt({ sub: slot.id }, c.env.JWT_SECRET, TOKEN_TTL), who, name: slot.name });
});

// Foto: el token viaja por query para poder usarse en <img src>. Solo lectura, solo de tu pareja.
app.get("/photo/:id", async (c) => {
  if (!c.env.PHOTOS) return c.text("sin almacenamiento", 503);
  const p = await verifyJwt(c.req.query("t") ?? "", c.env.JWT_SECRET);
  if (!p?.sub) return c.text("no autorizado", 401);
  const cid = await coupleOf(c, p.sub);
  const ph = await c.env.DB.prepare("SELECT r2_key,couple_id FROM photos WHERE id = ?").bind(c.req.param("id")).first<{ r2_key: string; couple_id: string }>();
  if (!ph || !cid || ph.couple_id !== cid) return c.text("no encontrada", 404);
  const obj = await c.env.PHOTOS.get(ph.r2_key);
  if (!obj) return c.text("no encontrada", 404);
  return new Response(obj.body, { headers: { "Content-Type": obj.httpMetadata?.contentType ?? "image/jpeg", "Cache-Control": "private, max-age=86400" } });
});

app.get("/ws", async (c) => {
  if (c.req.header("Upgrade") !== "websocket") return c.text("esperaba websocket", 426);
  const protos = (c.req.header("Sec-WebSocket-Protocol") ?? "").split(",").map((x) => x.trim());
  const p = protos[0] === "pareja" && protos[1] ? await verifyJwt(protos[1], c.env.JWT_SECRET) : null;
  if (!p?.sub) return c.text("no autorizado", 401);
  const cid = await coupleOf(c, p.sub);
  if (!cid) return c.text("sin pareja", 409);
  const stub = c.env.ROOM.get(c.env.ROOM.idFromName(cid));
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

app.post("/api/invite", async (c) => {
  const id = c.get("userId");
  const me = await c.env.DB.prepare("SELECT couple_id FROM users WHERE id = ?").bind(id).first<{ couple_id: string | null }>();
  let coupleId = me?.couple_id ?? null;
  if (coupleId) {
    const n = await c.env.DB.prepare("SELECT COUNT(*) AS n FROM users WHERE couple_id = ?").bind(coupleId).first<{ n: number }>();
    if ((n?.n ?? 0) >= 2) return c.json({ error: "ya están los dos vinculados" }, 409);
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
  if (me?.couple_id) return c.json({ error: "ya estás vinculado" }, 409);
  const claim = await c.env.DB.prepare("UPDATE invites SET used_at = ? WHERE code = ? AND used_at IS NULL AND expires_at > ? AND created_by != ? RETURNING couple_id")
    .bind(now(), code.trim().toUpperCase(), now(), id).first<{ couple_id: string }>();
  if (!claim) return c.json({ error: "código inválido, vencido o usado" }, 400);
  const n = await c.env.DB.prepare("SELECT COUNT(*) AS n FROM users WHERE couple_id = ?").bind(claim.couple_id).first<{ n: number }>();
  if ((n?.n ?? 0) >= 2) return c.json({ error: "la pareja ya está completa" }, 409);
  await c.env.DB.prepare("UPDATE users SET couple_id = ? WHERE id = ?").bind(claim.couple_id, id).run();
  return c.json({ ok: true });
});

app.put("/api/sharing", async (c) => {
  const id = c.get("userId");
  const { enabled, pause_minutes } = await c.req.json<{ enabled?: boolean; pause_minutes?: number }>();
  const pausedUntil = pause_minutes && pause_minutes > 0 ? now() + pause_minutes * 60_000 : null;
  await c.env.DB.prepare("UPDATE sharing SET enabled = ?, paused_until = ?, updated_at = ? WHERE user_id = ?")
    .bind(enabled ? 1 : 0, pausedUntil, now(), id).run();
  if (!enabled || pausedUntil) {
    await closeTogether(c, id); // si deja de compartir, corta el tramo "juntos"
    c.executionCtx.waitUntil(notifyPartner(c, id, { type: "stopped" }));
    c.executionCtx.waitUntil(
      nameOf(c, id).then((n) => pushToPartner(c, id, "stop", "Near", `${animalOf(id)} ${n} dejó de compartir su ubicación`)),
    );
  }
  return c.json({ enabled: !!enabled, paused_until: pausedUntil });
});

// Estado de ánimo del avatar (pose que ve la otra persona).
app.put("/api/mood", async (c) => {
  const id = c.get("userId");
  const b = await c.req.json<{ mood?: string | null }>().catch(() => ({} as { mood?: string | null }));
  const mood = b.mood && ["hug", "peek", "sleep"].includes(b.mood) ? b.mood : null;
  await c.env.DB.prepare("UPDATE sharing SET mood = ? WHERE user_id = ?").bind(mood, id).run();
  c.executionCtx.waitUntil(notifyPartner(c, id, { type: "mood", mood }));
  return c.json({ ok: true, mood });
});

app.get("/api/sharing", async (c) => {
  const id = c.get("userId");
  const mine = await c.env.DB.prepare("SELECT enabled,paused_until,mood FROM sharing WHERE user_id = ?").bind(id).first();
  const partner = await c.env.DB.prepare(
    "SELECT s.enabled, s.paused_until, s.mood FROM sharing s JOIN users u ON u.id = s.user_id WHERE u.couple_id = (SELECT couple_id FROM users WHERE id = ?) AND u.id != ?",
  ).bind(id, id).first();
  return c.json({ mine, partner });
});

// Versión de la app que usa cada uno (se muestra en Ajustes).
// Actualización por aire: la app (con sesión) pregunta qué versión web hay; el zip se baja con una firma
// atada al nombre del archivo, así el paquete (que lleva la clave de emparejamiento) no es público.
async function otaSig(env: Env, file: string) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(env.JWT_SECRET + ":ota"), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(file));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 32);
}
app.get("/api/ota/latest", async (c) => {
  const o = await c.env.PHOTOS?.get("ota/latest.json"); if (!o) return c.json({});
  const m = await o.json<{ version: string; file: string; minNative?: number }>();
  const url = new URL(c.req.url).origin + "/ota/" + m.file + "?s=" + (await otaSig(c.env, m.file));
  return c.json({ version: m.version, url, minNative: m.minNative ?? 0 });
});
app.get("/api/inbox", async (c) => {
  const id = c.get("userId");
  const r = await c.env.DB.prepare("SELECT id,kind,title,body,ts,read FROM inbox WHERE user_id = ? ORDER BY ts DESC LIMIT 100").bind(id).all();
  const un = await c.env.DB.prepare("SELECT COUNT(*) AS n FROM inbox WHERE user_id = ? AND read = 0 AND kind IN ('msg','hug')").bind(id).first<{ n: number }>();
  const ua = await c.env.DB.prepare("SELECT COUNT(*) AS n FROM inbox WHERE user_id = ? AND read = 0 AND kind NOT IN ('msg','hug')").bind(id).first<{ n: number }>();
  return c.json({ items: r.results ?? [], unread: un?.n ?? 0, unread_av: ua?.n ?? 0 });
});
app.post("/api/inbox/read", async (c) => {
  const b = await c.req.json<{ scope?: string }>().catch(() => ({} as { scope?: string }));
  const cond = b.scope === "chat" ? " AND kind IN ('msg','hug')" : b.scope === "avisos" ? " AND kind NOT IN ('msg','hug')" : "";
  await c.env.DB.prepare("UPDATE inbox SET read = 1 WHERE user_id = ? AND read = 0" + cond).bind(c.get("userId")).run();
  return c.json({ ok: true });
});
app.put("/api/app-version", async (c) => {
  const b = await c.req.json<{ version?: string }>().catch(() => ({} as { version?: string }));
  const v = typeof b.version === "string" ? b.version.trim().slice(0, 24) : "";
  if (!v) return c.json({ error: "versión inválida" }, 400);
  await c.env.DB.prepare("INSERT INTO app_versions (user_id,version,updated_at) VALUES (?,?,?) ON CONFLICT(user_id) DO UPDATE SET version=excluded.version,updated_at=excluded.updated_at").bind(c.get("userId"), v, now()).run();
  return c.json({ ok: true });
});
app.get("/api/app-version", async (c) => {
  const id = c.get("userId");
  const mine = await c.env.DB.prepare("SELECT version,updated_at FROM app_versions WHERE user_id = ?").bind(id).first();
  const cid = await coupleOf(c, id); const pid = cid ? await partnerId(c, id, cid) : null;
  const partner = pid ? await c.env.DB.prepare("SELECT version,updated_at FROM app_versions WHERE user_id = ?").bind(pid).first() : null;
  return c.json({ mine, partner });
});
app.get("/api/notif", async (c) => {
  const r = await c.env.DB.prepare("SELECT master,hug,msg,near,places,stop,dates FROM notif_prefs WHERE user_id = ?").bind(c.get("userId")).first<Record<string, number>>();
  const v = r ?? { master: 1, hug: 1, msg: 1, near: 1, places: 1, stop: 1, dates: 1 };
  return c.json({ master: !!v.master, hug: !!v.hug, msg: !!v.msg, near: !!v.near, places: !!v.places, stop: !!v.stop, dates: !!v.dates });
});
app.put("/api/notif", async (c) => {
  const id = c.get("userId");
  const b = await c.req.json<Record<string, unknown>>().catch(() => ({} as Record<string, unknown>));
  const cur = await c.env.DB.prepare("SELECT master,hug,msg,near,places,stop,dates FROM notif_prefs WHERE user_id = ?").bind(id).first<Record<string, number>>() ?? { master: 1, hug: 1, msg: 1, near: 1, places: 1, stop: 1, dates: 1 };
  for (const k of ["master", "hug", "msg", "near", "places", "stop", "dates"]) if (typeof b[k] === "boolean") cur[k] = b[k] ? 1 : 0;
  await c.env.DB.prepare("INSERT INTO notif_prefs (user_id,master,hug,msg,near,places,stop,dates) VALUES (?,?,?,?,?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET master=excluded.master,hug=excluded.hug,msg=excluded.msg,near=excluded.near,places=excluded.places,stop=excluded.stop,dates=excluded.dates").bind(id, cur.master, cur.hug, cur.msg, cur.near, cur.places, cur.stop, cur.dates).run();
  return c.json({ master: !!cur.master, hug: !!cur.hug, msg: !!cur.msg, near: !!cur.near, places: !!cur.places, stop: !!cur.stop, dates: !!cur.dates });
});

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
  c.executionCtx.waitUntil(processLocation(c, id, b.lat, b.lng));
  c.executionCtx.waitUntil(checkCapsules(c.env, id, b.lat, b.lng, b.accuracy ?? null));
  if (!(typeof b.accuracy === "number" && b.accuracy > 45)) c.executionCtx.waitUntil(recordTrail(c, id, b.lat, b.lng));
  return c.json({ ok: true });
});

// Puntos guardados sin conexión: se suben en lote con la hora real del GPS y se recalculan los tramos "juntos".
app.post("/api/location/batch", async (c) => {
  const id = c.get("userId");
  type BP = { ts?: number; lat?: number; lng?: number; accuracy?: number };
  const b = await c.req.json<{ points?: BP[] }>().catch(() => ({} as { points?: BP[] }));
  const sh = await c.env.DB.prepare("SELECT enabled FROM sharing WHERE user_id = ?").bind(id).first<{ enabled: number }>();
  if (!sh?.enabled) return c.json({ error: "compartición desactivada" }, 403);
  const t = now();
  const pts = (Array.isArray(b.points) ? b.points : [])
    .filter((p: BP) => typeof p.ts === "number" && typeof p.lat === "number" && typeof p.lng === "number"
      && Math.abs(p.lat) <= 90 && Math.abs(p.lng) <= 180 && p.ts <= t + 60_000 && p.ts >= t - TRAIL_TTL_MS
      && !(typeof p.accuracy === "number" && p.accuracy > 80))
    .sort((x: BP, y: BP) => x.ts! - y.ts!)
    .slice(0, 500) as { ts: number; lat: number; lng: number }[];
  if (!pts.length) return c.json({ ok: true, saved: 0 });
  const from = pts[0].ts, to = pts[pts.length - 1].ts;
  const have = new Set(((await c.env.DB.prepare("SELECT ts FROM trail_points WHERE user_id = ? AND ts BETWEEN ? AND ?").bind(id, from, to).all<{ ts: number }>()).results ?? []).map((r) => r.ts));
  const stmts = pts.filter((p) => !have.has(p.ts)).map((p) => c.env.DB.prepare("INSERT INTO trail_points (user_id,ts,lat,lng) VALUES (?,?,?,?)").bind(id, p.ts, p.lat, p.lng));
  for (let i = 0; i < stmts.length; i += 50) await c.env.DB.batch(stmts.slice(i, i + 50));
  const cid = await coupleOf(c, id);
  let sessions = 0;
  if (cid) sessions = await rebuildTogether(c, cid, id, from, to);
  return c.json({ ok: true, saved: stmts.length, sessions });
});

// Cruza los recorridos de ambos en [from,to] y agrega tramos juntos (≥5 min a <100 m) que no existan ya.
async function rebuildTogether(c: { env: Env }, cid: string, id: string, from: number, to: number): Promise<number> {
  const pid = await partnerId(c, id, cid);
  if (!pid) return 0;
  const GAP = 6 * 60_000; // dos puntos de personas distintas se emparejan si están a ≤6 min
  const lo = from - 15 * 60_000, hi = to + 15 * 60_000;
  const q = async (u: string) => ((await c.env.DB.prepare("SELECT ts,lat,lng FROM trail_points WHERE user_id = ? AND ts BETWEEN ? AND ? ORDER BY ts").bind(u, lo, hi).all<{ ts: number; lat: number; lng: number }>()).results ?? []);
  const A = await q(id), B = await q(pid);
  if (!A.length || !B.length) return 0;
  // Muestras "cerca": cada punto de A con el punto de B más próximo en el tiempo.
  const near: { ts: number; lat: number; lng: number }[] = [];
  let j = 0;
  for (const a of A) {
    while (j + 1 < B.length && Math.abs(B[j + 1].ts - a.ts) <= Math.abs(B[j].ts - a.ts)) j++;
    const bp = B[j];
    if (Math.abs(bp.ts - a.ts) <= GAP && distM(a.lat, a.lng, bp.lat, bp.lng) <= NEAR_M) near.push(a);
  }
  // Agrupa muestras cercanas en tramos (huecos ≤ GAP).
  const runs: { s: number; e: number; lat: number; lng: number }[] = [];
  for (const n of near) {
    const r = runs[runs.length - 1];
    if (r && n.ts - r.e <= GAP) r.e = n.ts; else runs.push({ s: n.ts, e: n.ts, lat: n.lat, lng: n.lng });
  }
  const ex = ((await c.env.DB.prepare("SELECT start,end FROM together_sessions WHERE couple_id = ? AND end >= ? AND start <= ?").bind(cid, lo, hi).all<{ start: number; end: number }>()).results ?? []);
  const st = await c.env.DB.prepare("SELECT together,since FROM together_state WHERE couple_id = ?").bind(cid).first<{ together: number; since: number | null }>();
  let added = 0;
  for (const r of runs) {
    if (r.e - r.s < MIN_TOGETHER) continue;
    if (ex.some((x) => r.s < x.end && r.e > x.start)) continue;           // ya contado en vivo: no se duplica
    if (st?.together && st.since && r.e > st.since) continue;              // tramo en curso
    await c.env.DB.prepare("INSERT INTO together_sessions (id,couple_id,start,end,seconds,lat,lng) VALUES (?,?,?,?,?,?,?)")
      .bind(randomToken(10), cid, r.s, r.e, Math.round((r.e - r.s) / 1000), r.lat, r.lng).run();
    ex.push({ start: r.s, end: r.e });
    added++;
  }
  return added;
}

// "Toque": un abrazo a la otra persona (animación en la app + notificación).
app.post("/api/nudge", async (c) => {
  const id = c.get("userId");
  const b = await c.req.json<{ kind?: string }>().catch(() => ({} as { kind?: string }));
  const kind = b.kind === "hug" ? "hug" : "hug";
  const n = await nameOf(c, id);
  c.executionCtx.waitUntil(notifyPartner(c, id, { type: "nudge", kind, from: n }));
  c.executionCtx.waitUntil(pushToPartner(c, id, "hug", "Near", `${animalOf(id)} ${n} te mandó un abrazo`));
  c.executionCtx.waitUntil(saveInbox(c.env, id, "my_hug", "Tú", "🤗 Abrazo", 1).catch(() => {}));
  return c.json({ ok: true });
});

// Aviso rápido con texto escrito ("ya estoy lista", "estoy afuera"…): llega como notificación a la otra persona.
app.post("/api/msg", async (c) => {
  const id = c.get("userId");
  const b = await c.req.json<{ text?: string }>().catch(() => ({} as { text?: string }));
  const text = typeof b.text === "string" ? b.text.replace(/[ \t]+/g, " ").trim().slice(0, 500) : "";
  if (!text) return c.json({ error: "escribe un mensaje" }, 400);
  const n = await nameOf(c, id);
  c.executionCtx.waitUntil(notifyPartner(c, id, { type: "msg", text, from: n }));
  c.executionCtx.waitUntil(pushToPartner(c, id, "msg", `${animalOf(id)} ${n}`, text));
  c.executionCtx.waitUntil(saveInbox(c.env, id, "my_msg", "Tú", text, 1).catch(() => {}));
  return c.json({ ok: true });
});

app.post("/api/msg/photo", async (c) => {
  if (!c.env.PHOTOS) return c.json({ error: "las fotos no están habilitadas" }, 503);
  const id = c.get("userId");
  const cid = await coupleOf(c, id);
  if (!cid) return c.json({ error: "todavía no están vinculados" }, 409);
  const ct = c.req.header("Content-Type") ?? "image/jpeg";
  if (!ct.startsWith("image/")) return c.json({ error: "debe ser una imagen" }, 400);
  const buf = await c.req.arrayBuffer();
  if (buf.byteLength > 6_000_000) return c.json({ error: "imagen demasiado grande" }, 413);
  const pid = randomToken(12);
  await c.env.PHOTOS.put(`chat/${cid}/${pid}.jpg`, buf, { httpMetadata: { contentType: ct } });
  const n = await nameOf(c, id);
  const body = `img:${pid}`;
  c.executionCtx.waitUntil(notifyPartner(c, id, { type: "msg", text: "📷 Foto", from: n }));
  c.executionCtx.waitUntil(pushToPartner(c, id, "msg", `${animalOf(id)} ${n}`, body));
  c.executionCtx.waitUntil(saveInbox(c.env, id, "my_msg", "Tú", body, 1).catch(() => {}));
  return c.json({ ok: true, id: pid });
});
app.get("/chatphoto/:id", async (c) => {
  if (!c.env.PHOTOS) return c.text("sin almacenamiento", 503);
  const p = await verifyJwt(c.req.query("t") ?? "", c.env.JWT_SECRET);
  if (!p?.sub) return c.text("no autorizado", 401);
  const cid = await coupleOf(c, p.sub);
  const pid = c.req.param("id");
  if (!cid || !/^[A-Za-z0-9_-]{6,40}$/.test(pid)) return c.text("no encontrada", 404);
  const obj = await c.env.PHOTOS.get(`chat/${cid}/${pid}.jpg`);
  if (!obj) return c.text("no encontrada", 404);
  return new Response(obj.body, { headers: { "Content-Type": obj.httpMetadata?.contentType ?? "image/jpeg", "Cache-Control": "private, max-age=86400" } });
});

app.post("/api/push/register", async (c) => {
  const id = c.get("userId");
  const b = await c.req.json<{ token?: string }>();
  const tok = typeof b.token === "string" ? b.token.trim() : "";
  if (!tok || tok.length > 400) return c.json({ error: "token inválido" }, 400);
  await c.env.DB.prepare(
    "INSERT INTO device_tokens (user_id,token,updated_at) VALUES (?,?,?) ON CONFLICT(token) DO UPDATE SET user_id=excluded.user_id,updated_at=excluded.updated_at",
  ).bind(id, tok, now()).run();
  return c.json({ ok: true });
});

// ---------- direcciones (OpenStreetMap / Nominatim) ----------
const GEO_UA = "Near-app/1.0 (app privada de dos personas)";
type Addr = { short: string; name: string; full: string };
function shortAddr(a: any): Addr {
  const ad = a?.address ?? {};
  const road = ad.road || ad.pedestrian || ad.footway || ad.path || ad.cycleway || "";
  const hn = String(ad.house_number ?? "").split(/[,;]/)[0].trim();
  const street = road ? (hn ? `${road} ${hn}` : road) : "";
  const area = ad.suburb || ad.neighbourhood || ad.quarter || ad.city_district || "";
  const name = (a?.name && a?.category !== "highway" && a?.category !== "place" ? a.name : "") || ad.amenity || "";
  const short = street ? (area ? `${street}, ${area}` : street) : (area || ad.city || ad.town || ad.village || "");
  return { short, name: typeof name === "string" ? name : "", full: a?.display_name ?? short };
}
app.get("/api/geocode/reverse", async (c) => {
  const lat = Number(c.req.query("lat")), lng = Number(c.req.query("lng"));
  if (!isFinite(lat) || !isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return c.json({ error: "coordenadas inválidas" }, 400);
  const rl = Math.round(lat * 1e4) / 1e4, rg = Math.round(lng * 1e4) / 1e4; // ~10 m: solo esto sale del sistema
  const k = `${rl},${rg}`;
  const hit = await c.env.DB.prepare("SELECT short,name,full FROM geo_cache WHERE k = ?").bind(k).first<Addr>();
  if (hit) return c.json({ ...hit, c: 1 });
  try {
    const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&zoom=18&accept-language=es&lat=${rl}&lon=${rg}`, { headers: { "User-Agent": GEO_UA } });
    if (!r.ok) return c.json({ short: "", name: "", full: "" });
    const a = shortAddr(await r.json());
    if (a.short || a.name) await c.env.DB.prepare("INSERT OR REPLACE INTO geo_cache (k,short,name,full,ts) VALUES (?,?,?,?,?)").bind(k, a.short, a.name, a.full, now()).run();
    return c.json(a);
  } catch { return c.json({ short: "", name: "", full: "" }); }
});
app.get("/api/geocode/search", async (c) => {
  const q = (c.req.query("q") ?? "").trim().slice(0, 120);
  if (q.length < 3) return c.json({ results: [] });
  const lat = Number(c.req.query("lat")), lng = Number(c.req.query("lng"));
  const hasPos = isFinite(lat) && isFinite(lng) && !!c.req.query("lat");
  const bias = hasPos ? `&viewbox=${lng - 0.4},${lat + 0.4},${lng + 0.4},${lat - 0.4}` : "";
  const H = { headers: { "User-Agent": GEO_UA } };
  type R = { label: string; lat: number; lng: number };
  const nomi = async (qs: string): Promise<R[]> => {
    try {
      const r = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=6&countrycodes=uy&accept-language=es${bias}&${qs}`, H);
      if (!r.ok) return [];
      return ((await r.json()) as any[]).map((x) => { const a = shortAddr(x); return { label: a.name ? `${a.name}${a.short ? " · " + a.short : ""}` : (a.short || x.display_name), lat: Number(x.lat), lng: Number(x.lon) }; });
    } catch { return []; }
  };
  // Casas: "Calle 1234" también se busca como dirección estructurada (número + calle).
  const hm = q.match(/^(.+?)[\s,]+(\d{1,5})(?:\s*,.*)?$/);
  const structured = hm ? nomi(`street=${encodeURIComponent(hm[2] + " " + hm[1])}`) : Promise.resolve([] as R[]);
  const photon = (async (): Promise<R[]> => {
    try {
      const r = await fetch(`https://photon.komoot.io/api/?limit=8&q=${encodeURIComponent(q)}${hasPos ? `&lat=${lat}&lon=${lng}` : ""}`, H);
      if (!r.ok) return [];
      const j = (await r.json()) as any;
      return (j.features ?? []).filter((f: any) => f.properties?.countrycode === "UY").map((f: any) => {
        const p = f.properties; const street = p.street ? `${p.street}${p.housenumber ? " " + p.housenumber : ""}` : "";
        const place = [street, p.district || p.locality || p.city].filter(Boolean).join(", ");
        return { label: p.name && p.name !== p.street ? `${p.name}${place ? " · " + place : ""}` : (place || p.name || ""), lat: f.geometry.coordinates[1], lng: f.geometry.coordinates[0] };
      }).filter((x: R) => x.label);
    } catch { return []; }
  })();
  const [a, st, ph, nf] = await Promise.all([nomi(`q=${encodeURIComponent(q)}`), structured, photon, Promise.resolve([] as R[])]);
  const out: R[] = [];
  for (const x of [...st, ...a, ...ph, ...nf]) {
    if (!isFinite(x.lat) || !isFinite(x.lng)) continue;
    if (out.some((o) => distM(o.lat, o.lng, x.lat, x.lng) < 25 || o.label === x.label)) continue;
    out.push(x);
  }
  // Si pidió un número y el resultado no lo trae, se avisa: el punto es la calle y se ajusta a mano.
  const num = hm?.[2];
  return c.json({ results: out.slice(0, 8).map((x) => (num && !x.label.includes(num) ? { ...x, label: x.label + " (sin número exacto)" } : x)) });
});

// ---------- historial de recorrido (24 h) ----------
const TRAIL_TTL_MS = 24 * 60 * 60 * 1000;
const TRAIL_MIN_GAP_MS = 2 * 60 * 1000; // un punto cada 2 min…
const TRAIL_MIN_DIST_M = 50;            // …o cada 50 m, lo que pase primero
async function recordTrail(c: { env: Env }, id: string, lat: number, lng: number) {
  const t = now();
  const last = await c.env.DB.prepare("SELECT ts,lat,lng FROM trail_points WHERE user_id = ? ORDER BY ts DESC LIMIT 1").bind(id).first<{ ts: number; lat: number; lng: number }>();
  // Salto imposible (>50 m/s ≈ 180 km/h): error de GPS/antenas, no se guarda en el recorrido.
  if (last && distM(last.lat, last.lng, lat, lng) / Math.max(1, (t - last.ts) / 1000) > 50) return;
  if (last && t - last.ts < TRAIL_MIN_GAP_MS && distM(last.lat, last.lng, lat, lng) < TRAIL_MIN_DIST_M) return;
  await c.env.DB.prepare("INSERT INTO trail_points (user_id,ts,lat,lng) VALUES (?,?,?,?)").bind(id, t, lat, lng).run();
  await c.env.DB.prepare("DELETE FROM trail_points WHERE user_id = ? AND ts < ?").bind(id, t - TRAIL_TTL_MS).run();
}
// Quita del recorrido los puntos "fantasma": saltos de ida y vuelta (GPS vs. antenas) que dibujan líneas paralelas o dientes de sierra.
function despike(pts: number[][]): number[][] {
  let cur = pts;
  for (let pass = 0; pass < 3; pass++) {
    if (cur.length < 3) return cur;
    const out: number[][] = [cur[0]]; let removed = 0;
    for (let i = 1; i < cur.length - 1; i++) {
      const a = out[out.length - 1], b = cur[i], n = cur[i + 1];
      const ab = distM(a[1], a[2], b[1], b[2]), bn = distM(b[1], b[2], n[1], n[2]), an = distM(a[1], a[2], n[1], n[2]);
      if (ab > 35 && bn > 35 && an < 0.6 * Math.min(ab, bn)) { removed++; continue; } // ida y vuelta: b es un error
      out.push(b);
    }
    out.push(cur[cur.length - 1]); cur = out;
    if (!removed) break;
  }
  // Valores atípicos respecto de la mediana de sus vecinos (ventana de 5): puntos sueltos a >45 m de un grupo compacto.
  const res: number[][] = [];
  for (let i = 0; i < cur.length; i++) {
    const w = cur.slice(Math.max(0, i - 2), Math.min(cur.length, i + 3));
    if (w.length < 5) { res.push(cur[i]); continue; }
    const med = (k: 1 | 2) => { const v = w.map((q) => q[k]).sort((x, y) => x - y); return v[2]; };
    const mla = med(1), mlo = med(2);
    if (distM(cur[i][1], cur[i][2], mla, mlo) > 45 && w.filter((q) => distM(q[1], q[2], mla, mlo) < 30).length >= 3) continue;
    res.push(cur[i]);
  }
  return res;
}
app.get("/api/trail", async (c) => {
  const id = c.get("userId");
  const cid = await coupleOf(c, id);
  const since = now() - TRAIL_TTL_MS;
  const rows = async (uid: string | null) => uid
    ? ((await c.env.DB.prepare("SELECT ts,lat,lng FROM trail_points WHERE user_id = ? AND ts >= ? ORDER BY ts LIMIT 2000").bind(uid, since).all<{ ts: number; lat: number; lng: number }>()).results ?? []).map((r) => [r.ts, r.lat, r.lng])
    : [];
  const pid = cid ? await partnerId(c, id, cid) : null;
  return c.json({ me: despike(await rows(id)), partner: despike(await rows(pid)) });
});

app.get("/api/partner/location", async (c) => {
  const id = c.get("userId");
  const row = await c.env.DB.prepare(
    `SELECT u.name, s.enabled, s.paused_until, s.mood, l.lat, l.lng, l.accuracy, l.battery, l.ts
     FROM users u JOIN sharing s ON s.user_id = u.id LEFT JOIN last_location l ON l.user_id = u.id
     WHERE u.couple_id = (SELECT couple_id FROM users WHERE id = ?) AND u.id != ?`,
  ).bind(id, id).first<any>();
  if (!row) return c.json({ partner: false });
  const paused = !!row.paused_until && row.paused_until > now();
  if (!row.enabled || paused || row.lat == null) return c.json({ partner: true, name: row.name, sharing: false, paused_until: paused ? row.paused_until : null });
  return c.json({ partner: true, name: row.name, sharing: true, lat: row.lat, lng: row.lng, accuracy: row.accuracy, battery: row.battery, ts: row.ts, mood: row.mood ?? null });
});

// ---------- lógica de lugares + "juntos" ----------
async function processLocation(c: { env: Env; executionCtx: { waitUntil(p: Promise<unknown>): void } }, id: string, lat: number, lng: number) {
  const cid = await coupleOf(c, id);
  if (!cid) return;
  // 1) presencia en lugares
  const places = await c.env.DB.prepare("SELECT id,name,lat,lng,radius FROM places WHERE couple_id = ?").bind(cid).all<{ id: string; name: string; lat: number; lng: number; radius: number }>();
  const prev = await c.env.DB.prepare("SELECT place_id,pending_place,pending_since FROM presence WHERE user_id = ?").bind(id).first<{ place_id: string | null; pending_place: string | null; pending_since: number | null }>();
  const prevId = prev?.place_id ?? null;
  // Histéresis: para considerar que salió hay que alejarse un 25 % más que el radio (evita avisos falsos por el ruido del GPS).
  let inPlace: { id: string; name: string } | null = null;
  for (const pl of places.results ?? []) {
    const limit = pl.id === prevId ? pl.radius * 1.25 : pl.radius;
    if (distM(lat, lng, pl.lat, pl.lng) <= limit) { inPlace = { id: pl.id, name: pl.name }; break; }
  }
  // Llegada: hay que permanecer DWELL_MS dentro del lugar antes de confirmarla (si solo pasó cerca, no avisa).
  if (inPlace && inPlace.id !== prevId) {
    if (prev?.pending_place === inPlace.id && prev.pending_since && now() - prev.pending_since >= DWELL_MS) {
      // confirmada: sigue el flujo normal de abajo
    } else {
      if (prev?.pending_place !== inPlace.id) {
        await c.env.DB.prepare("INSERT INTO presence (user_id,place_id,since,pending_place,pending_since) VALUES (?,NULL,?,?,?) ON CONFLICT(user_id) DO UPDATE SET pending_place=excluded.pending_place,pending_since=excluded.pending_since")
          .bind(id, now(), inPlace.id, now()).run();
      }
      inPlace = prevId ? (places.results ?? []).find((x) => x.id === prevId) ?? null : null; // mientras tanto, nada cambia
    }
  } else if (!inPlace && prev?.pending_place) {
    await c.env.DB.prepare("UPDATE presence SET pending_place=NULL,pending_since=NULL WHERE user_id = ?").bind(id).run();
  }
  const curId = inPlace?.id ?? null;
  if (curId !== prevId) {
    await c.env.DB.prepare("INSERT INTO presence (user_id,place_id,since) VALUES (?,?,?) ON CONFLICT(user_id) DO UPDATE SET place_id=excluded.place_id,since=excluded.since,pending_place=NULL,pending_since=NULL")
      .bind(id, curId, now()).run();
    if (inPlace) {
      c.executionCtx.waitUntil(notifyPartner(c, id, { type: "arrival", place: inPlace.name }));
      c.executionCtx.waitUntil(
        nameOf(c, id).then((n) => pushToPartner(c, id, "places", "Near", `${animalOf(id)} ${n} llegó a ${inPlace.name}`)),
      );
    } else if (prevId) {
      const left = (places.results ?? []).find((x) => x.id === prevId);
      if (left) {
        c.executionCtx.waitUntil(notifyPartner(c, id, { type: "departure", place: left.name }));
        c.executionCtx.waitUntil(
          nameOf(c, id).then((n) => pushToPartner(c, id, "places", "Near", `${animalOf(id)} ${n} salió de ${left.name}`)),
        );
      }
    }
  }
  // 2) cercanía con la pareja → tramos "juntos"
  const pid = await partnerId(c, id, cid);
  if (!pid) return;
  const pl = await c.env.DB.prepare("SELECT l.lat,l.lng,l.ts,s.enabled,s.paused_until FROM last_location l JOIN sharing s ON s.user_id=l.user_id WHERE l.user_id = ?").bind(pid).first<any>();
  const partnerFresh = pl && pl.enabled && !(pl.paused_until && pl.paused_until > now()) && pl.ts && now() - pl.ts < FRESH_MS;
  const stPrev = await c.env.DB.prepare("SELECT together FROM together_state WHERE couple_id = ?").bind(cid).first<{ together: number }>();
  const near = partnerFresh && distM(lat, lng, pl.lat, pl.lng) <= (stPrev?.together ? KEEP_TOGETHER_M : NEAR_M);
  // Aviso de cercanía: una sola vez al quedar a ≤100 m; se vuelve a armar al alejarse más de 300 m .
  {
    const dd = partnerFresh ? distM(lat, lng, pl.lat, pl.lng) : null;
    const al = await c.env.DB.prepare("SELECT armed FROM near_alert WHERE couple_id = ?").bind(cid).first<{ armed: number }>();
    const armed = al ? al.armed === 1 : true;
    if (dd != null && dd <= NEAR_M && armed) {
      await c.env.DB.prepare("INSERT INTO near_alert (couple_id,armed) VALUES (?,0) ON CONFLICT(couple_id) DO UPDATE SET armed=0").bind(cid).run();
      c.executionCtx.waitUntil(Promise.all([pid, id].map((u) => pushToUser(c.env, u, "near", "Near", `📍 Están a menos de 100 m`))));
    } else if (dd != null && dd > 1000 && al && al.armed === 0) {
      await c.env.DB.prepare("UPDATE near_alert SET armed=1 WHERE couple_id = ?").bind(cid).run();
    }
  }
  const st = await c.env.DB.prepare("SELECT together,since FROM together_state WHERE couple_id = ?").bind(cid).first<{ together: number; since: number | null }>();
  if (near && !(st?.together)) {
    await c.env.DB.prepare("INSERT INTO together_state (couple_id,together,since,lat,lng) VALUES (?,1,?,?,?) ON CONFLICT(couple_id) DO UPDATE SET together=1,since=excluded.since,lat=excluded.lat,lng=excluded.lng").bind(cid, now(), lat, lng).run();
  } else if (!near && st?.together) {
    await closeTogetherCouple(c, cid, st.since);
  }
}
async function closeTogetherCouple(c: { env: Env }, cid: string, since: number | null) {
  const end = now();
  if (since && end - since >= MIN_TOGETHER) {
    const ps = await c.env.DB.prepare("SELECT lat,lng FROM together_state WHERE couple_id = ?").bind(cid).first<{ lat: number | null; lng: number | null }>();
    await c.env.DB.prepare("INSERT INTO together_sessions (id,couple_id,start,end,seconds,lat,lng) VALUES (?,?,?,?,?,?,?)")
      .bind(randomToken(10), cid, since, end, Math.round((end - since) / 1000), ps?.lat ?? null, ps?.lng ?? null).run();
  }
  await c.env.DB.prepare("UPDATE together_state SET together=0, since=NULL WHERE couple_id = ?").bind(cid).run();
}
async function closeTogether(c: { env: Env }, userId: string) {
  const cid = await coupleOf(c, userId);
  if (!cid) return;
  const st = await c.env.DB.prepare("SELECT together,since FROM together_state WHERE couple_id = ?").bind(cid).first<{ together: number; since: number | null }>();
  if (st?.together) await closeTogetherCouple(c, cid, st.since);
}

// ---------- LUGARES ----------
const OK_ICONS = ["casa", "iglesia", "estudio", "cafe", "restaurante", "parque", "helado", "cine", "playa", "gym", "compras", "trabajo", "corazon", "pin"];
app.get("/api/places", async (c) => {
  const cid = await coupleOf(c, c.get("userId"));
  if (!cid) return c.json({ places: [] });
  const r = await c.env.DB.prepare("SELECT id,name,icon,lat,lng,radius FROM places WHERE couple_id = ? ORDER BY created_at").bind(cid).all();
  return c.json({ places: r.results ?? [] });
});
app.post("/api/places", async (c) => {
  const id = c.get("userId");
  const cid = await coupleOf(c, id);
  if (!cid) return c.json({ error: "necesitas vincular a la otra persona" }, 409);
  const b = await c.req.json<{ name?: string; icon?: string; lat?: number; lng?: number; radius?: number }>();
  if (!b.name || !b.icon || typeof b.lat !== "number" || typeof b.lng !== "number") return c.json({ error: "datos inválidos" }, 400);
  if (!OK_ICONS.includes(b.icon)) return c.json({ error: "ícono inválido" }, 400);
  const pid = randomToken(10);
  const radius = Math.max(50, Math.min(1000, Math.round(b.radius ?? 150)));
  await c.env.DB.prepare("INSERT INTO places (id,couple_id,name,icon,lat,lng,radius,created_by,created_at) VALUES (?,?,?,?,?,?,?,?,?)")
    .bind(pid, cid, b.name.trim().slice(0, 40), b.icon, b.lat, b.lng, radius, id, now()).run();
  return c.json({ id: pid });
});
app.put("/api/places/:id", async (c) => {
  const cid = await coupleOf(c, c.get("userId"));
  if (!cid) return c.json({ error: "todavía no están vinculados" }, 409);
  const pid = c.req.param("id");
  const b = await c.req.json<{ name?: string; icon?: string; lat?: number; lng?: number; radius?: number }>();
  if (!b.name || !b.icon || typeof b.lat !== "number" || typeof b.lng !== "number") return c.json({ error: "datos inválidos" }, 400);
  if (!OK_ICONS.includes(b.icon)) return c.json({ error: "ícono inválido" }, 400);
  const own = await c.env.DB.prepare("SELECT 1 FROM places WHERE id = ? AND couple_id = ?").bind(pid, cid).first();
  if (!own) return c.json({ error: "no encontrado" }, 404);
  const radius = Math.max(50, Math.min(1000, Math.round(b.radius ?? 150)));
  await c.env.DB.prepare("UPDATE places SET name = ?, icon = ?, lat = ?, lng = ?, radius = ? WHERE id = ? AND couple_id = ?")
    .bind(b.name.trim().slice(0, 40), b.icon, b.lat, b.lng, radius, pid, cid).run();
  return c.json({ ok: true });
});
app.delete("/api/places/:id", async (c) => {
  const cid = await coupleOf(c, c.get("userId"));
  if (!cid) return c.json({ error: "todavía no están vinculados" }, 409);
  await c.env.DB.prepare("DELETE FROM places WHERE id = ? AND couple_id = ?").bind(c.req.param("id"), cid).run();
  return c.json({ ok: true });
});

// ---------- HORAS JUNTOS ----------
// ---------- PLANES ----------
const PLAN_CATS = ["comer", "salir", "viaje", "peli", "otro"];
app.get("/api/plans", async (c) => {
  const cid = await coupleOf(c, c.get("userId"));
  if (!cid) return c.json({ plans: [] });
  const r = await c.env.DB.prepare("SELECT id,title,cat,place_id,when_ts,note,done,done_at,created_by,created_at FROM plans WHERE couple_id = ? ORDER BY done ASC, CASE WHEN when_ts IS NULL THEN 1 ELSE 0 END, when_ts ASC, created_at DESC LIMIT 300").bind(cid).all();
  return c.json({ plans: r.results ?? [] });
});
app.post("/api/plans", async (c) => {
  const uid = c.get("userId");
  const cid = await coupleOf(c, uid);
  if (!cid) return c.json({ error: "necesitas vincular a la otra persona" }, 409);
  const b = await c.req.json<{ title?: string; cat?: string; place_id?: string | null; when_ts?: number | null; note?: string }>().catch(() => ({} as any));
  const title = typeof b.title === "string" ? b.title.replace(/\s+/g, " ").trim().slice(0, 80) : "";
  if (!title) return c.json({ error: "escribe un título" }, 400);
  const cat = PLAN_CATS.includes(b.cat ?? "") ? b.cat! : "otro";
  const when = typeof b.when_ts === "number" && b.when_ts > 0 ? Math.round(b.when_ts) : null;
  const note = typeof b.note === "string" ? b.note.trim().slice(0, 200) : "";
  let placeId: string | null = null;
  if (b.place_id) { const ok = await c.env.DB.prepare("SELECT 1 FROM places WHERE id = ? AND couple_id = ?").bind(b.place_id, cid).first(); if (ok) placeId = b.place_id; }
  const pid = randomToken(10);
  await c.env.DB.prepare("INSERT INTO plans (id,couple_id,title,cat,place_id,when_ts,note,done,created_by,created_at) VALUES (?,?,?,?,?,?,?,0,?,?)").bind(pid, cid, title, cat, placeId, when, note, uid, now()).run();
  const n = await nameOf(c, uid);
  c.executionCtx.waitUntil(pushToPartner(c, uid, "dates", `📝 ${n} agregó un plan`, title));
  return c.json({ id: pid });
});
app.patch("/api/plans/:id", async (c) => {
  const cid = await coupleOf(c, c.get("userId"));
  if (!cid) return c.json({ error: "todavía no están vinculados" }, 409);
  const b = await c.req.json<{ done?: boolean }>().catch(() => ({} as any));
  await c.env.DB.prepare("UPDATE plans SET done = ?, done_at = ? WHERE id = ? AND couple_id = ?").bind(b.done ? 1 : 0, b.done ? now() : null, c.req.param("id"), cid).run();
  return c.json({ ok: true });
});
app.delete("/api/plans/:id", async (c) => {
  const cid = await coupleOf(c, c.get("userId"));
  if (!cid) return c.json({ error: "todavía no están vinculados" }, 409);
  await c.env.DB.prepare("DELETE FROM plans WHERE id = ? AND couple_id = ?").bind(c.req.param("id"), cid).run();
  return c.json({ ok: true });
});

// ---------- CLIMA (Open-Meteo, ubicación redondeada y en caché) ----------
app.get("/api/weather", async (c) => {
  const lat = Math.round(Number(c.req.query("lat")) * 100) / 100, lng = Math.round(Number(c.req.query("lng")) * 100) / 100;
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return c.json({ error: "coordenadas inválidas" }, 400);
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,weather_code,apparent_temperature,is_day&hourly=temperature_2m,weather_code,precipitation_probability,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days=7&timezone=auto`;
  try {
    const r = await fetch(url, { cf: { cacheTtl: 900, cacheEverything: true } } as any);
    if (!r.ok) return c.json({ error: "clima no disponible" }, 502);
    return c.json(await r.json());
  } catch { return c.json({ error: "clima no disponible" }, 502); }
});

// ---------- RECORRIDO PEGADO A LAS CALLES (map matching) ----------
app.post("/api/match", async (c) => {
  const b: { coords?: number[][]; mode?: string } = await c.req.json<{ coords?: number[][]; mode?: string }>().catch(() => ({}));
  const pts = Array.isArray(b.coords) ? b.coords.slice(0, 100) : [];
  if (pts.length < 2 || !pts.every((p) => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]))) return c.json({ error: "puntos inválidos" }, 400);
  const prof = b.mode === "bike" || b.mode === "car" ? b.mode : "foot";
  const path = pts.map((p) => `${p[0].toFixed(5)},${p[1].toFixed(5)}`).join(";");
  const url = `https://routing.openstreetmap.de/routed-${prof}/match/v1/driving/${path}?overview=full&geometries=geojson&gaps=ignore&tidy=true&radiuses=${pts.map(() => 30).join(";")}`;
  try {
    const r = await fetch(url, { headers: { "user-agent": "near-app/1.0" } });
    if (!r.ok) return c.json({ error: "sin match" }, 502);
    const d = (await r.json()) as any;
    if (d?.code !== "Ok" || !d.matchings?.length) return c.json({ error: "sin match" }, 404);
    const out: number[][][] = d.matchings.map((m: any) => m.geometry.coordinates);
    return c.json({ lines: out });
  } catch { return c.json({ error: "servicio no disponible" }, 502); }
});

// ---------- RUTA (una sola, la más rápida) ----------
app.get("/api/route", async (c) => {
  const q = (k: string) => Number(c.req.query(k));
  const [fl, fg, tl, tg] = [q("fl"), q("fg"), q("tl"), q("tg")];
  if (![fl, fg, tl, tg].every((x) => Number.isFinite(x) && Math.abs(x) <= 180)) return c.json({ error: "coordenadas inválidas" }, 400);
  const m = c.req.query("mode");
  const prof = m === "foot" || m === "bike" || m === "car" ? m : "foot";
  const url = `https://routing.openstreetmap.de/routed-${prof}/route/v1/driving/${fg.toFixed(5)},${fl.toFixed(5)};${tg.toFixed(5)},${tl.toFixed(5)}?overview=full&geometries=geojson&alternatives=false&steps=false`;
  try {
    const r = await fetch(url, { headers: { "user-agent": "near-app/1.0" }, cf: { cacheTtl: 30, cacheEverything: true } } as any);
    if (!r.ok) return c.json({ error: "sin ruta" }, 502);
    const d = (await r.json()) as any;
    const rt = d?.routes?.[0];
    if (d?.code !== "Ok" || !rt) return c.json({ error: "sin ruta" }, 404);
    return c.json({ mode: prof, distance: Math.round(rt.distance), duration: Math.round(rt.duration), coords: rt.geometry.coordinates });
  } catch { return c.json({ error: "servicio de rutas no disponible" }, 502); }
});

app.get("/api/together", async (c) => {
  const cid = await coupleOf(c, c.get("userId"));
  if (!cid) return c.json({ total_seconds: 0, week_seconds: 0, month_seconds: 0, weeks: [], together_now: false });
  const NW = c.req.query("weeks") === "12" ? 12 : 6;
  const since = now() - 1000 * 60 * 60 * 24 * 7 * (NW + 2);
  const r = await c.env.DB.prepare("SELECT start,seconds FROM together_sessions WHERE couple_id = ? AND start >= ?").bind(cid, since).all<{ start: number; seconds: number }>();
  const all = await c.env.DB.prepare("SELECT COALESCE(SUM(seconds),0) AS s FROM together_sessions WHERE couple_id = ?").bind(cid).first<{ s: number }>();
  const st = await c.env.DB.prepare("SELECT together,since FROM together_state WHERE couple_id = ?").bind(cid).first<{ together: number; since: number | null }>();
  const n = now();
  const DAY = 86400_000, WEEK = 7 * DAY;
  let week = 0, month = 0;
  const weeks = new Array(NW).fill(0); // weeks[NW-1] = esta semana (rolling)
  for (const s of r.results ?? []) {
    if (n - s.start < WEEK) week += s.seconds;
    if (n - s.start < 30 * DAY) month += s.seconds;
    const idx = NW - 1 - Math.floor((n - s.start) / WEEK);
    if (idx >= 0 && idx < NW) weeks[idx] += s.seconds;
  }
  // Días juntos: un día (hora de Uruguay, UTC-3) cuenta si suman más de 15 minutos juntos.
  const OFF = 3 * 3600_000, DAY_MIN_S = 900;
  const dayOf = (t: number) => Math.floor((t - OFF) / DAY);
  const perDay = new Map<number, number>();
  const allSess = await c.env.DB.prepare("SELECT start,seconds FROM together_sessions WHERE couple_id = ?").bind(cid).all<{ start: number; seconds: number }>();
  for (const s of allSess.results ?? []) perDay.set(dayOf(s.start), (perDay.get(dayOf(s.start)) ?? 0) + s.seconds);
  // suma el tramo en curso
  let liveExtra = 0;
  if (st?.together && st.since) { liveExtra = Math.round((n - st.since) / 1000); week += liveExtra; month += liveExtra; weeks[NW - 1] += liveExtra; }
  if (liveExtra) perDay.set(dayOf(n), (perDay.get(dayOf(n)) ?? 0) + liveExtra);
  const today = dayOf(n); let dTotal = 0, dWeek = 0, dMonth = 0;
  for (const [d, sec] of perDay) { if (sec <= DAY_MIN_S) continue; dTotal++; if (today - d < 7) dWeek++; if (today - d < 30) dMonth++; }
  return c.json({
    days_total: dTotal, days_week: dWeek, days_month: dMonth,
    total_seconds: (all?.s ?? 0) + liveExtra,
    week_seconds: week, month_seconds: month,
    weeks: weeks.map((s) => Math.round((s / 3600) * 10) / 10),
    together_now: !!st?.together,
  });
});

app.get("/api/together/sessions", async (c) => {
  const cid = await coupleOf(c, c.get("userId"));
  if (!cid) return c.json({ sessions: [], now: null });
  const r = await c.env.DB.prepare("SELECT start,end,seconds,lat,lng FROM together_sessions WHERE couple_id = ? ORDER BY start DESC LIMIT 60").bind(cid).all();
  const st = await c.env.DB.prepare("SELECT together,since,lat,lng FROM together_state WHERE couple_id = ?").bind(cid).first<{ together: number; since: number | null; lat: number | null; lng: number | null }>();
  return c.json({ sessions: r.results ?? [], now: st?.together && st.since ? { start: st.since, lat: st.lat, lng: st.lng } : null });
});

// ---------- SALIDAS / FOTOS (Bloque 4; fotos requieren R2) ----------
app.get("/api/outings", async (c) => {
  const cid = await coupleOf(c, c.get("userId"));
  if (!cid) return c.json({ outings: [], photos_enabled: !!c.env.PHOTOS });
  const r = await c.env.DB.prepare(
    `SELECT o.id,o.title,o.note,o.taken_at,o.lat,o.lng,
       (SELECT id FROM photos WHERE outing_id = o.id ORDER BY created_at LIMIT 1) AS cover,
       (SELECT COUNT(*) FROM photos WHERE outing_id = o.id) AS photo_count
     FROM outings o WHERE o.couple_id = ? ORDER BY o.taken_at DESC`,
  ).bind(cid).all();
  return c.json({ outings: r.results ?? [], photos_enabled: !!c.env.PHOTOS });
});
app.post("/api/outings", async (c) => {
  const id = c.get("userId");
  const cid = await coupleOf(c, id);
  if (!cid) return c.json({ error: "todavía no están vinculados" }, 409);
  const b = await c.req.json<{ title?: string; note?: string; taken_at?: number; lat?: number; lng?: number }>();
  if (!b.title) return c.json({ error: "falta título" }, 400);
  const lat = typeof b.lat === "number" && Math.abs(b.lat) <= 90 ? b.lat : null;
  const lng = typeof b.lng === "number" && Math.abs(b.lng) <= 180 ? b.lng : null;
  const oid = randomToken(10);
  await c.env.DB.prepare("INSERT INTO outings (id,couple_id,title,note,taken_at,created_by,created_at,lat,lng) VALUES (?,?,?,?,?,?,?,?,?)")
    .bind(oid, cid, b.title.trim().slice(0, 80), (b.note ?? "").trim().slice(0, 300), b.taken_at ?? now(), id, now(), lat, lng).run();
  return c.json({ id: oid });
});
app.post("/api/outings/:id/photo", async (c) => {
  if (!c.env.PHOTOS) return c.json({ error: "las fotos no están habilitadas todavía" }, 503);
  const id = c.get("userId");
  const cid = await coupleOf(c, id);
  if (!cid) return c.json({ error: "todavía no están vinculados" }, 409);
  const oid = c.req.param("id");
  const own = await c.env.DB.prepare("SELECT 1 FROM outings WHERE id = ? AND couple_id = ?").bind(oid, cid).first();
  if (!own) return c.json({ error: "no encontrada" }, 404);
  const ct = c.req.header("Content-Type") ?? "image/jpeg";
  if (!ct.startsWith("image/")) return c.json({ error: "debe ser una imagen" }, 400);
  const buf = await c.req.arrayBuffer();
  if (buf.byteLength > 6_000_000) return c.json({ error: "imagen demasiado grande" }, 413);
  const photoId = randomToken(12);
  const key = `couple/${cid}/${photoId}.jpg`;
  await c.env.PHOTOS.put(key, buf, { httpMetadata: { contentType: ct } });
  await c.env.DB.prepare("INSERT INTO photos (id,outing_id,couple_id,r2_key,created_at) VALUES (?,?,?,?,?)").bind(photoId, oid, cid, key, now()).run();
  return c.json({ id: photoId });
});
app.get("/api/outings/:id/photos", async (c) => {
  const cid = await coupleOf(c, c.get("userId"));
  if (!cid) return c.json({ photos: [] });
  const r = await c.env.DB.prepare("SELECT id FROM photos WHERE outing_id = ? AND couple_id = ? ORDER BY created_at").bind(c.req.param("id"), cid).all();
  return c.json({ photos: r.results ?? [] });
});
app.put("/api/outings/:id", async (c) => {
  const cid = await coupleOf(c, c.get("userId"));
  if (!cid) return c.json({ error: "todavía no están vinculados" }, 409);
  const oid = c.req.param("id");
  const b = await c.req.json<{ title?: string; note?: string; lat?: number; lng?: number }>();
  if (!b.title) return c.json({ error: "falta título" }, 400);
  const own = await c.env.DB.prepare("SELECT 1 FROM outings WHERE id = ? AND couple_id = ?").bind(oid, cid).first();
  if (!own) return c.json({ error: "no encontrada" }, 404);
  const lat = typeof b.lat === "number" && Math.abs(b.lat) <= 90 ? b.lat : null;
  const lng = typeof b.lng === "number" && Math.abs(b.lng) <= 180 ? b.lng : null;
  await c.env.DB.prepare("UPDATE outings SET title = ?, note = ?, lat = ?, lng = ? WHERE id = ? AND couple_id = ?")
    .bind(b.title.trim().slice(0, 80), (b.note ?? "").trim().slice(0, 300), lat, lng, oid, cid).run();
  return c.json({ ok: true });
});
app.post("/api/photos/:id/cover", async (c) => {
  const cid = await coupleOf(c, c.get("userId"));
  if (!cid) return c.json({ error: "todavía no están vinculados" }, 409);
  const ph = await c.env.DB.prepare("SELECT outing_id FROM photos WHERE id = ? AND couple_id = ?").bind(c.req.param("id"), cid).first<{ outing_id: string }>();
  if (!ph) return c.json({ error: "no encontrada" }, 404);
  const m = await c.env.DB.prepare("SELECT MIN(created_at) AS m FROM photos WHERE outing_id = ? AND couple_id = ?").bind(ph.outing_id, cid).first<{ m: number }>();
  await c.env.DB.prepare("UPDATE photos SET created_at = ? WHERE id = ? AND couple_id = ?").bind((m?.m ?? Date.now()) - 1, c.req.param("id"), cid).run();
  return c.json({ ok: true });
});
app.delete("/api/photos/:id", async (c) => {
  const cid = await coupleOf(c, c.get("userId"));
  if (!cid) return c.json({ error: "todavía no están vinculados" }, 409);
  const ph = await c.env.DB.prepare("SELECT r2_key FROM photos WHERE id = ? AND couple_id = ?").bind(c.req.param("id"), cid).first<{ r2_key: string }>();
  if (!ph) return c.json({ error: "no encontrada" }, 404);
  if (c.env.PHOTOS) c.executionCtx.waitUntil(c.env.PHOTOS.delete(ph.r2_key));
  await c.env.DB.prepare("DELETE FROM photos WHERE id = ? AND couple_id = ?").bind(c.req.param("id"), cid).run();
  return c.json({ ok: true });
});
app.delete("/api/outings/:id", async (c) => {
  const cid = await coupleOf(c, c.get("userId"));
  if (!cid) return c.json({ error: "todavía no están vinculados" }, 409);
  const oid = c.req.param("id");
  if (c.env.PHOTOS) {
    const ph = await c.env.DB.prepare("SELECT r2_key FROM photos WHERE outing_id = ? AND couple_id = ?").bind(oid, cid).all<{ r2_key: string }>();
    for (const p of ph.results ?? []) c.executionCtx.waitUntil(c.env.PHOTOS.delete(p.r2_key));
  }
  await c.env.DB.prepare("DELETE FROM photos WHERE outing_id = ? AND couple_id = ?").bind(oid, cid).run();
  await c.env.DB.prepare("DELETE FROM outings WHERE id = ? AND couple_id = ?").bind(oid, cid).run();
  return c.json({ ok: true });
});

// ---------- FECHAS IMPORTANTES ----------
const DATE_ICONS = ["🎂", "💗", "✈️", "🎓", "🎄", "⭐", "🎆", "🍽️", "🎁", "🏠"];
const REMINDS = [0, 15, 60, 180, 1440];
type DateRow = { id: string; title: string; icon: string; date: string; time: string | null; repeat: number; remind_min: number | null; tz: number; last_fired: number };
type DateBody = { title?: string; icon?: string; date?: string; time?: string | null; repeat?: boolean; remind_min?: number | null; tz?: number };
function dateBodyOk(b: DateBody) {
  if (!b.title?.trim() || !b.icon || !DATE_ICONS.includes(b.icon)) return false;
  if (!b.date || !/^\d{4}-\d{2}-\d{2}$/.test(b.date) || isNaN(Date.parse(b.date))) return false;
  if (b.time != null && b.time !== "" && !/^([01]\d|2[0-3]):[0-5]\d$/.test(b.time)) return false;
  if (b.remind_min != null && !REMINDS.includes(b.remind_min)) return false;
  return true;
}
// Instante (ms UTC) de la fecha en la hora local de quien la creó; sin hora, 09:00.
function occMs(date: string, time: string | null, year: number | null, tz: number) {
  const [y, m, d] = date.split("-").map(Number);
  const [hh, mm] = (time ?? "09:00").split(":").map(Number);
  return Date.UTC(year ?? y, m - 1, d, hh, mm) + tz * 60000;
}
app.get("/api/dates", async (c) => {
  const cid = await coupleOf(c, c.get("userId"));
  if (!cid) return c.json({ dates: [] });
  const r = await c.env.DB.prepare("SELECT id,title,icon,date,time,repeat,remind_min FROM dates WHERE couple_id = ? ORDER BY date").bind(cid).all();
  return c.json({ dates: r.results ?? [] });
});
app.post("/api/dates", async (c) => {
  const uid = c.get("userId"); const cid = await coupleOf(c, uid);
  if (!cid) return c.json({ error: "necesitas vincular a la otra persona" }, 409);
  const b = await c.req.json<DateBody>();
  if (!dateBodyOk(b)) return c.json({ error: "datos inválidos" }, 400);
  const id = randomToken(10);
  await c.env.DB.prepare("INSERT INTO dates (id,couple_id,title,icon,date,time,repeat,remind_min,tz,last_fired,created_by,created_at) VALUES (?,?,?,?,?,?,?,?,?,0,?,?)")
    .bind(id, cid, b.title!.trim().slice(0, 40), b.icon, b.date, b.time || null, b.repeat ? 1 : 0, b.remind_min ?? null, Math.round(b.tz ?? 180), uid, now()).run();
  return c.json({ id });
});
app.put("/api/dates/:id", async (c) => {
  const cid = await coupleOf(c, c.get("userId"));
  if (!cid) return c.json({ error: "todavía no están vinculados" }, 409);
  const b = await c.req.json<DateBody>();
  if (!dateBodyOk(b)) return c.json({ error: "datos inválidos" }, 400);
  const r = await c.env.DB.prepare("UPDATE dates SET title=?, icon=?, date=?, time=?, repeat=?, remind_min=?, tz=?, last_fired=0 WHERE id=? AND couple_id=?")
    .bind(b.title!.trim().slice(0, 40), b.icon, b.date, b.time || null, b.repeat ? 1 : 0, b.remind_min ?? null, Math.round(b.tz ?? 180), c.req.param("id"), cid).run();
  if (!r.meta.changes) return c.json({ error: "no encontrado" }, 404);
  return c.json({ ok: true });
});
app.delete("/api/dates/:id", async (c) => {
  const cid = await coupleOf(c, c.get("userId"));
  if (!cid) return c.json({ error: "todavía no están vinculados" }, 409);
  await c.env.DB.prepare("DELETE FROM dates WHERE id = ? AND couple_id = ?").bind(c.req.param("id"), cid).run();
  return c.json({ ok: true });
});
// Cron (cada 5 min): avisa a las dos personas cuando llega el momento de un aviso.
async function fireDateReminders(env: Env) {
  if (!env.FCM_SA) return;
  const t = now(); const y = new Date(t).getUTCFullYear();
  const rows = await env.DB.prepare("SELECT id,couple_id,title,icon,date,time,repeat,remind_min,tz,last_fired FROM dates WHERE remind_min IS NOT NULL").all<DateRow & { couple_id: string }>();
  for (const d of rows.results ?? []) {
    const cands = d.repeat ? [y - 1, y, y + 1].map((yy) => occMs(d.date, d.time, yy, d.tz)).filter((o) => o >= occMs(d.date, d.time, null, d.tz)) : [occMs(d.date, d.time, null, d.tz)];
    const occ = cands.find((o) => o > d.last_fired && t >= o - d.remind_min! * 60000 && t < o + 3 * 3600000);
    if (!occ) continue;
    await env.DB.prepare("UPDATE dates SET last_fired = ? WHERE id = ?").bind(occ, d.id).run();
    const when = d.remind_min === 0 ? (d.time ? "Es ahora" : "Es hoy") : d.remind_min === 1440 ? "Es mañana" : d.remind_min === 15 ? "En 15 minutos" : d.remind_min === 60 ? "En 1 hora" : "En 3 horas";
    const toks = await env.DB.prepare("SELECT token FROM device_tokens WHERE user_id IN (SELECT u.id FROM users u LEFT JOIN notif_prefs n ON n.user_id = u.id WHERE u.couple_id = ? AND COALESCE(n.master,1) = 1 AND COALESCE(n.dates,1) = 1)").bind(d.couple_id).all<{ token: string }>();
    const list = (toks.results ?? []).map((x) => x.token); if (!list.length) continue;
    const dead = await sendPush(env.FCM_SA, list, `${d.icon} ${d.title}`, when + (d.time ? ` · ${d.time}` : ""));
    for (const x of dead) await env.DB.prepare("DELETE FROM device_tokens WHERE token = ?").bind(x).run();
  }
}

// ---------- CÁPSULAS ----------
// Una cápsula cerrada nunca se le menciona a quien la va a recibir: ni en la lista, ni en los errores, ni por el archivo.
type CapRow = { id: string; couple_id: string; from_id: string; to_id: string; kind: "place" | "date"; text: string; photo: string | null; audio: string | null; postcard: string | null; lat: number | null; lng: number | null; radius: number; place_name: string; icon: string; open_at: number | null; armed: number; near_since: number | null; unlocked_at: number | null; opened_at: number | null; created_at: number };
const CAP_DWELL_MS = 20_000; // hay que seguir ahí 20 s: pasar de largo no la abre
const CAP_AI_DAY = 5;        // postales por día para los dos
const MID = /^[A-Za-z0-9_-]{6,40}$/;
async function unlockCapsule(env: Env, cap: CapRow) {
  const u = await env.DB.prepare("UPDATE capsules SET unlocked_at = ?, near_since = NULL WHERE id = ? AND unlocked_at IS NULL").bind(now(), cap.id).run();
  if (!u.meta.changes) return; // otra ubicación la abrió en el mismo momento
  const n = await nameOf({ env }, cap.from_id);
  await Promise.allSettled([
    notifyPartner({ env }, cap.from_id, { type: "capsule", id: cap.id }),
    pushToUserAs(env, cap.to_id, "capsule", "msg", `💌 ${n} te dejó algo ${cap.kind === "place" ? "aquí" : "para hoy"}`, cap.kind === "place" ? `Escondió una cápsula en ${cap.place_name}. Ábrela en Near.` : "Llegó el día de abrir su cápsula. Está en Near."),
  ]);
}
// Igual que pushToUser, pero con un tipo propio en la bandeja y la preferencia de avisos de otro tipo.
async function pushToUserAs(env: Env, userId: string, inboxKind: string, pref: NKind, title: string, body: string) {
  await saveInbox(env, userId, inboxKind, title, body).catch(() => {});
  if (!env.FCM_SA || !(await notifOn(env, userId, pref))) return;
  const toks = await env.DB.prepare("SELECT token FROM device_tokens WHERE user_id = ?").bind(userId).all<{ token: string }>();
  const list = (toks.results ?? []).map((t) => t.token); if (!list.length) return;
  for (const d of await sendPush(env.FCM_SA, list, title, body)) await env.DB.prepare("DELETE FROM device_tokens WHERE token = ?").bind(d).run();
}
async function checkCapsules(env: Env, id: string, lat: number, lng: number, acc: number | null) {
  if (acc !== null && acc > 120) return; // ubicación demasiado imprecisa para decidir
  const rows = await env.DB.prepare("SELECT * FROM capsules WHERE to_id = ? AND kind = 'place' AND unlocked_at IS NULL").bind(id).all<CapRow>();
  for (const cap of rows.results ?? []) {
    const d = distM(lat, lng, cap.lat!, cap.lng!);
    if (!cap.armed) { if (d > cap.radius + 100) await env.DB.prepare("UPDATE capsules SET armed = 1 WHERE id = ?").bind(cap.id).run(); continue; }
    if (d > cap.radius) { if (cap.near_since && d > cap.radius * 1.3) await env.DB.prepare("UPDATE capsules SET near_since = NULL WHERE id = ?").bind(cap.id).run(); continue; }
    if (cap.near_since && now() - cap.near_since >= CAP_DWELL_MS) await unlockCapsule(env, cap);
    else if (!cap.near_since) await env.DB.prepare("UPDATE capsules SET near_since = ? WHERE id = ?").bind(now(), cap.id).run();
  }
}
// Cada 5 min: abre las de fecha, y las de lugar si llegó y el teléfono se quedó quieto (sin mandar otra ubicación).
async function sweepCapsules(env: Env) {
  const due = await env.DB.prepare("SELECT * FROM capsules WHERE kind = 'date' AND unlocked_at IS NULL AND open_at <= ?").bind(now()).all<CapRow>();
  for (const cap of due.results ?? []) await unlockCapsule(env, cap);
  const near = await env.DB.prepare("SELECT k.*, l.lat AS llat, l.lng AS llng FROM capsules k JOIN last_location l ON l.user_id = k.to_id JOIN sharing s ON s.user_id = k.to_id AND s.enabled = 1 WHERE k.kind = 'place' AND k.unlocked_at IS NULL AND k.armed = 1 AND k.near_since <= ?").bind(now() - 60_000).all<CapRow & { llat: number; llng: number }>();
  for (const cap of near.results ?? []) if (distM(cap.llat, cap.llng, cap.lat!, cap.lng!) <= cap.radius) await unlockCapsule(env, cap);
}
const capOut = (r: CapRow, me: string, full: boolean) => ({
  id: r.id, mine: r.from_id === me, kind: r.kind, place_name: r.place_name, icon: r.icon, lat: r.lat, lng: r.lng, open_at: r.open_at, created_at: r.created_at, unlocked_at: r.unlocked_at, opened_at: r.opened_at,
  ...(full ? { text: r.text, photo: r.photo, audio: r.audio, postcard: r.postcard } : {}),
});
app.get("/api/capsules", async (c) => {
  const id = c.get("userId"); const cid = await coupleOf(c, id); if (!cid) return c.json({ capsules: [] });
  const r = await c.env.DB.prepare("SELECT * FROM capsules WHERE couple_id = ? AND (from_id = ? OR (to_id = ? AND unlocked_at IS NOT NULL)) ORDER BY created_at DESC LIMIT 200").bind(cid, id, id).all<CapRow>();
  return c.json({ capsules: (r.results ?? []).map((x) => capOut(x, id, false)) });
});
app.post("/api/capsules/media", async (c) => {
  if (!c.env.PHOTOS) return c.json({ error: "el almacenamiento no está habilitado" }, 503);
  const id = c.get("userId"); const cid = await coupleOf(c, id); if (!cid) return c.json({ error: "todavía no están vinculados" }, 409);
  const ct = c.req.header("Content-Type") ?? ""; if (!/^(image\/(jpeg|png|webp)|audio\/(webm|mp4|ogg|mpeg))/.test(ct)) return c.json({ error: "tipo de archivo no admitido" }, 400);
  const buf = await c.req.arrayBuffer(); if (!buf.byteLength || buf.byteLength > 6_000_000) return c.json({ error: "archivo demasiado grande" }, 413);
  const mid = randomToken(12); await c.env.PHOTOS.put(`capsule/${cid}/${mid}`, buf, { httpMetadata: { contentType: ct }, customMetadata: { by: id } });
  return c.json({ id: mid });
});
app.get("/capmedia/:id", async (c) => {
  if (!c.env.PHOTOS) return c.text("sin almacenamiento", 503);
  const p = await verifyJwt(c.req.query("t") ?? "", c.env.JWT_SECRET); if (!p?.sub) return c.text("no autorizado", 401);
  const cid = await coupleOf(c, p.sub); const mid = c.req.param("id"); if (!cid || !MID.test(mid)) return c.text("no encontrada", 404);
  const o = await c.env.PHOTOS.get(`capsule/${cid}/${mid}`); if (!o) return c.text("no encontrada", 404);
  if (o.customMetadata?.by !== p.sub) {
    const ok = await c.env.DB.prepare("SELECT 1 AS k FROM capsules WHERE to_id = ? AND unlocked_at IS NOT NULL AND (photo = ? OR audio = ? OR postcard = ?)").bind(p.sub, mid, mid, mid).first();
    if (!ok) return c.text("no encontrada", 404);
  }
  return new Response(o.body, { headers: { "Content-Type": o.httpMetadata?.contentType ?? "application/octet-stream", "Content-Length": String(o.size), "Cache-Control": "private, max-age=86400" } });
});
app.post("/api/capsules", async (c) => {
  const id = c.get("userId"); const cid = await coupleOf(c, id); const to = cid ? await partnerId(c, id, cid) : null; if (!cid || !to) return c.json({ error: "todavía no están vinculados" }, 409);
  const b = await c.req.json<Record<string, any>>().catch(() => ({} as Record<string, any>));
  const text = typeof b.text === "string" ? b.text.replace(/\r/g, "").trim().slice(0, 600) : ""; const media: Record<string, string | null> = {};
  for (const k of ["photo", "audio", "postcard"]) {
    const m = b[k]; if (m == null) { media[k] = null; continue; }
    const h = typeof m === "string" && MID.test(m) ? await c.env.PHOTOS?.head(`capsule/${cid}/${m}`) : null; if (!h || h.customMetadata?.by !== id) return c.json({ error: "Falta un archivo. Agrégalo de nuevo." }, 400); media[k] = m;
  }
  if (!text && !media.photo && !media.audio && !media.postcard) return c.json({ error: "Escribe algo o agrega una foto o tu voz." }, 400);
  const icon = /^[a-z_]{2,20}$/.test(b.icon ?? "") ? b.icon : "corazon"; const kid = randomToken(9); let lat = null, lng = null, name = "", openAt = null, armed = 1;
  if (b.kind === "place") {
    if (!Number.isFinite(b.lat) || !Number.isFinite(b.lng) || Math.abs(b.lat) > 90 || Math.abs(b.lng) > 180) return c.json({ error: "Elige el lugar en el mapa." }, 400);
    name = typeof b.place_name === "string" ? b.place_name.trim().slice(0, 40) : ""; if (!name) return c.json({ error: "Ponle un nombre a este lugar." }, 400); lat = b.lat; lng = b.lng;
    const l = await c.env.DB.prepare("SELECT lat,lng FROM last_location WHERE user_id = ?").bind(to).first<{ lat: number; lng: number }>();
    if (l && distM(l.lat, l.lng, lat, lng) <= 150) armed = 0; // ya está ahí: se abre la próxima vez que llegue
  } else if (b.kind === "date") { if (!Number.isFinite(b.open_at) || b.open_at <= now() || b.open_at > now() + 5 * 366 * 86400_000) return c.json({ error: "Elige una fecha y hora que todavía no pasaron." }, 400); openAt = Math.round(b.open_at); }
  else return c.json({ error: "falta elegir cuándo se abre" }, 400);
  await c.env.DB.prepare("INSERT INTO capsules (id,couple_id,from_id,to_id,kind,text,photo,audio,postcard,lat,lng,radius,place_name,icon,open_at,armed,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,100,?,?,?,?,?)").bind(kid, cid, id, to, b.kind, text, media.photo, media.audio, media.postcard, lat, lng, name, icon, openAt, armed, now()).run();
  return c.json({ id: kid, waits: armed === 0 });
});
async function capFor(c: { env: Env }, kid: string, me: string) {
  const r = await c.env.DB.prepare("SELECT * FROM capsules WHERE id = ?").bind(kid).first<CapRow>();
  return r && (r.from_id === me || (r.to_id === me && r.unlocked_at)) ? r : null;
}
app.get("/api/capsules/:id", async (c) => { const r = await capFor(c, c.req.param("id"), c.get("userId")); return r ? c.json({ capsule: capOut(r, c.get("userId"), true) }) : c.json({ error: "no encontrada" }, 404); });
app.post("/api/capsules/:id/open", async (c) => {
  const id = c.get("userId"); const r = await capFor(c, c.req.param("id"), id); if (!r || r.to_id !== id) return c.json({ error: "no encontrada" }, 404);
  const u = await c.env.DB.prepare("UPDATE capsules SET opened_at = ? WHERE id = ? AND opened_at IS NULL").bind(now(), r.id).run();
  if (u.meta.changes) { const n = await nameOf(c, id); c.executionCtx.waitUntil(Promise.allSettled([notifyPartner(c, id, { type: "capsule_open", id: r.id }), pushToUserAs(c.env, r.from_id, "capsule", "msg", `💌 ${n} abrió tu cápsula`, r.kind === "place" ? `La encontró en ${r.place_name}.` : "La leyó recién.")])); }
  return c.json({ ok: true });
});
app.delete("/api/capsules/:id", async (c) => {
  const id = c.get("userId"); const r = await c.env.DB.prepare("DELETE FROM capsules WHERE id = ? AND from_id = ? AND unlocked_at IS NULL RETURNING *").bind(c.req.param("id"), id).first<CapRow>();
  if (!r) return c.json({ error: "Ya la encontró: no se puede borrar." }, 409);
  for (const m of [r.photo, r.audio, r.postcard]) if (m && c.env.PHOTOS) c.executionCtx.waitUntil(c.env.PHOTOS.delete(`capsule/${r.couple_id}/${m}`));
  return c.json({ ok: true });
});
const SCENES: Record<string, string> = { casa: "in front of a cozy little house with a garden", cafe: "at an outdoor cafe table with two coffee cups", restaurante: "at a candle-lit restaurant terrace", parque: "in a leafy park with tall trees", playa: "on a sandy river beach", gym: "outside a small neighborhood gym", trabajo: "outside a small office building", estudio: "outside a university building", compras: "on a lively shopping street", cine: "in front of an old cinema with a lit marquee", iglesia: "in front of a small-town church square", helado: "in front of an ice cream shop", avion: "at a small airport watching a plane take off", planta: "in a blooming botanical garden" };
app.post("/api/capsules/postcard", async (c) => {
  if (!c.env.PHOTOS || !c.env.AI) return c.json({ error: "las postales no están habilitadas" }, 503);
  const id = c.get("userId"); const cid = await coupleOf(c, id); if (!cid) return c.json({ error: "todavía no están vinculados" }, 409);
  const b = await c.req.json<{ photo?: string | null; icon?: string; hour?: number }>().catch(() => ({} as { photo?: string | null; icon?: string; hour?: number })); const day = new Date().toISOString().slice(0, 10);
  const q = await c.env.DB.prepare("INSERT INTO capsule_ai (couple_id,day,n) VALUES (?,?,1) ON CONFLICT(couple_id,day) DO UPDATE SET n = n + 1 WHERE n < ? RETURNING n").bind(cid, day, CAP_AI_DAY).first();
  if (!q) return c.json({ error: "límite diario" }, 429);
  try {
    const pets = await c.env.PHOTOS.get("ai/pets.jpg"); if (!pets) throw new Error("falta la referencia");
    const own = b.photo && MID.test(b.photo) ? await c.env.PHOTOS.get(`capsule/${cid}/${b.photo}`) : null; const ph = own?.customMetadata?.by === id ? own : null;
    const h = Number(b.hour ?? 12); const light = h < 6 || h >= 21 ? "at night under the stars with warm lights" : h < 9 ? "at sunrise with soft pink light" : h >= 18 ? "at golden sunset" : "on a bright sunny day";
    const where = ph ? "in the exact place shown in image 1, keeping its real buildings, landscape and layout recognizable" : (SCENES[b.icon ?? ""] ?? "on a grassy riverbank with a wide calm river");
    const f = new FormData(); f.append("prompt", `Vintage travel postcard illustration, soft 3D animated film style. The two animals from image 0, a brown sea lion and a white bull terrier with a red collar, sit side by side as best friends ${where}, ${light}. Keep both animals looking exactly like image 0. Only these two characters, no people, no text, no letters, no frame.`);
    f.append("width", "1024"); f.append("height", "768"); f.append("input_image_0", new Blob([await pets.arrayBuffer()], { type: "image/jpeg" }), "pets.jpg"); if (ph) f.append("input_image_1", new Blob([await ph.arrayBuffer()], { type: "image/jpeg" }), "place.jpg");
    const body = new Response(f); const r = await c.env.AI.run("@cf/black-forest-labs/flux-2-klein-4b", { multipart: { body: body.body, contentType: body.headers.get("content-type") } });
    if (!r?.image) throw new Error("sin imagen"); const buf = Uint8Array.from(atob(r.image), (x) => x.charCodeAt(0));
    const mid = randomToken(12); await c.env.PHOTOS.put(`capsule/${cid}/${mid}`, buf, { httpMetadata: { contentType: buf[0] === 0x89 ? "image/png" : "image/jpeg" }, customMetadata: { by: id } });
    return c.json({ id: mid });
  } catch (e) { console.warn("postal", String(e)); await c.env.DB.prepare("UPDATE capsule_ai SET n = n - 1 WHERE couple_id = ? AND day = ?").bind(cid, day).run(); return c.json({ error: "no se pudo dibujar" }, 502); }
});

export default { fetch: app.fetch, scheduled: (_e: unknown, env: Env, ctx: { waitUntil(p: Promise<unknown>): void }) => { ctx.waitUntil(fireDateReminders(env)); ctx.waitUntil(sweepCapsules(env)); } };
