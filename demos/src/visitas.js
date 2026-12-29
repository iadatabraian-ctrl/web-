/* Quién abrió cada demo, por tipo de dispositivo: modelo, veces y última hora. Sin nombre, ubicación ni IP. */
const TOPE = 12;
const MARCAS = [[/^SM-/, "Samsung"], [/^(moto|XT\d)/i, "Motorola"], [/^(\d{5,}[A-Z]|M\d{4}|Redmi|POCO|Mi )/i, "Xiaomi"], [/^(Pixel)/, "Google"], [/^(LM-|LG)/, "LG"], [/^(TECNO|Infinix)/i, ""]];

/** "…; Android 13; SM-G981U1 Build/…" -> "Samsung SM-G981U1". Los navegadores que ocultan el modelo quedan como "Android". */
export function dispositivo(ua) {
  const s = String(ua ?? "");
  if (/iPhone/.test(s)) return "iPhone";
  if (/iPad/.test(s)) return "iPad";
  if (/Android/.test(s)) {
    const m = (s.match(/Android[^;)]*;\s*([^;)]+?)(?:\s+Build\/[^;)]*)?[;)]/)?.[1] ?? "").replace(/[^\w .()+-]/g, "").trim().slice(0, 30);
    if (!m || m === "K" || m === "wv") return "Android";
    const marca = MARCAS.find(([r]) => r.test(m))?.[1] ?? "";
    return marca && !m.toLowerCase().startsWith(marca.toLowerCase()) ? `${marca} ${m}` : m;
  }
  return /Windows/.test(s) ? "Computadora con Windows" : /Macintosh/.test(s) ? "Mac" : "Otro dispositivo";
}

/** Suma una entrada. `yo`: vino marcada desde el panel propio, no cuenta como apertura. `panel`: miró el panel de administración. */
export function sumarVisita(v, ua, { yo = false, panel = false } = {}, ahora = Date.now()) {
  const q = { ...(v ?? { n: 0 }) }; q.t = (q.t ?? q.n) + 1;
  const quien = yo ? "yo" : dispositivo(ua), antes = q.equipos?.[quien] ?? { n: 0 };
  if (!yo && !panel) Object.assign(q, { n: q.n + 1, ultima: ahora });
  const equipos = { ...q.equipos, [quien]: { ...antes, n: antes.n + (panel ? 0 : 1), ultima: ahora, ...(panel && { panel: ahora }) } };
  // Se guardan los más recientes.
  q.equipos = Object.fromEntries(Object.entries(equipos).sort((a, b) => b[1].ultima - a[1].ultima).slice(0, TOPE));
  return q;
}

/** Para el panel: una fila por dispositivo, con los tuyos juntos. `n` y `ultima` son solo de los demás. */
export function resumir(v, mios = []) {
  if (!v) return v;
  const filas = [], yo = { quien: "Vos", yo: true, n: 0, ultima: 0, equipos: [] };
  let propias = 0;
  for (const [quien, e] of Object.entries(v.equipos ?? {})) {
    if (quien !== "yo" && !mios.includes(quien)) { filas.push({ quien, ...e }); continue; }
    yo.n += e.n; yo.ultima = Math.max(yo.ultima, e.ultima); if (e.panel) yo.panel = Math.max(yo.panel ?? 0, e.panel);
    if (quien !== "yo") { propias += e.n; yo.equipos.push(quien); }
  }
  const contadas = Object.entries(v.equipos ?? {}).reduce((t, [k, e]) => t + (k === "yo" ? 0 : e.n), 0), viejas = Math.max(0, v.n - contadas);
  filas.sort((a, b) => b.ultima - a.ultima); if (yo.ultima) filas.push(yo);
  return { n: Math.max(0, v.n - propias), ultima: filas.find((f) => !f.yo)?.ultima ?? (viejas ? v.ultima : 0), filas, viejas };
}

/** Al mandar un link, Instagram lo abre solo desde los servidores de Meta y se hace pasar por una computadora. No es una persona. */
export const deMeta = (req) => req.cf?.asn === 32934 || /facebookexternal|meta-external/i.test(req.headers.get("User-Agent") ?? "");
