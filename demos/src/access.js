/* Verifica el JWT de Cloudflare Access (RS256): firma, emisor, audiencia y vencimiento. Quién puede entrar lo decide la política de Access. */
const b64 = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const leer = (s) => JSON.parse(new TextDecoder().decode(b64(s)));

export async function verificar(token, team, aud, { claves, ahora = Date.now() } = {}) {
  try {
    if (!token || !team || !aud) return false;
    const [h, p, f] = token.split(".");
    const cab = leer(h);
    const d = leer(p);
    if (cab.alg !== "RS256" || d.iss !== `https://${team}` || ![].concat(d.aud).includes(aud)) return false;
    if (!(d.exp * 1000 > ahora) || (d.nbf && d.nbf * 1000 > ahora + 60000)) return false;
    const { keys } = claves ?? (await (await fetch(`https://${team}/cdn-cgi/access/certs`, { cf: { cacheTtl: 3600, cacheEverything: true } })).json());
    const jwk = keys.find((k) => k.kid === cab.kid);
    if (!jwk) return false;
    const alg = { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" };
    const clave = await crypto.subtle.importKey("jwk", { kty: jwk.kty, n: jwk.n, e: jwk.e }, alg, false, ["verify"]);
    return await crypto.subtle.verify(alg.name, clave, b64(f), new TextEncoder().encode(`${h}.${p}`));
  } catch {
    return false;
  }
}
