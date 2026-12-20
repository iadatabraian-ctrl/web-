// Envío de notificaciones push por FCM HTTP v1 desde el Worker.
// La credencial (service account JSON) llega como secret FCM_SA; si no está, no hace nada.
type SA = { client_email: string; private_key: string; project_id: string };

let cached: { token: string; exp: number } | null = null;

function pemToPkcs8(pem: string): ArrayBuffer {
  const body = pem.replace(/-----BEGIN PRIVATE KEY-----/g, "").replace(/-----END PRIVATE KEY-----/g, "").replace(/\s+/g, "");
  const bin = atob(body);
  const buf = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
  return buf.buffer;
}
function b64urlStr(s: string): string {
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function b64urlBytes(buf: ArrayBuffer): string {
  const b = new Uint8Array(buf);
  let s = "";
  for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function getAccessToken(sa: SA): Promise<string> {
  const n = Math.floor(Date.now() / 1000);
  if (cached && cached.exp > n + 60) return cached.token;
  const header = b64urlStr(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = b64urlStr(JSON.stringify({
    iss: sa.client_email,
    scope: "https://www.googleapis.com/auth/firebase.messaging",
    aud: "https://oauth2.googleapis.com/token",
    iat: n, exp: n + 3600,
  }));
  const data = `${header}.${claim}`;
  const key = await crypto.subtle.importKey("pkcs8", pemToPkcs8(sa.private_key), { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(data));
  const jwt = `${data}.${b64urlBytes(sig)}`;
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=${jwt}`,
  });
  const j = (await res.json()) as any;
  if (!j.access_token) throw new Error("fcm oauth: " + JSON.stringify(j));
  cached = { token: j.access_token, exp: n + (j.expires_in ?? 3600) };
  return cached.token;
}

// Manda una notificación a cada token. Devuelve los tokens muertos (para borrarlos).
export async function sendPush(saJson: string | undefined, tokens: string[], title: string, body: string, data?: Record<string, string>): Promise<string[]> {
  if (!saJson || tokens.length === 0) return [];
  let sa: SA;
  try { sa = JSON.parse(saJson); } catch { return []; }
  if (!sa.client_email || !sa.private_key || !sa.project_id) return [];
  let access: string;
  try { access = await getAccessToken(sa); } catch { return []; }
  const dead: string[] = [];
  await Promise.all(tokens.map(async (tk) => {
    try {
      const r = await fetch(`https://fcm.googleapis.com/v1/projects/${sa.project_id}/messages:send`, {
        method: "POST",
        headers: { authorization: `Bearer ${access}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          message: {
            token: tk,
            notification: { title, body },
            data: data ?? {},
            android: { priority: "high", notification: { channel_id: "near_ting_v1", sound: "near_ting" } },
          },
        }),
      });
      if (r.status === 404 || r.status === 400) dead.push(tk);
    } catch { /* red: reintenta la próxima */ }
  }));
  return dead;
}
