// Filtra perfiles públicos de Instagram (leídos con Apify) y deja las tiendas para contactar.
// Uso: node herramientas/filtrar-tiendas.mjs perfiles.json [más.json] --minimo 7000 [--ya cuentas.json]
// Los resultados tienen datos de prospectos: no se guardan en este repositorio, que es público.
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const URUGUAY = /urugua|montevideo|\bmvd\b|🇺🇾|(?:\+|\b)598\s?\d|\b09\d[\s.-]?\d{3}[\s.-]?\d{3}\b|maldonado|canelones|paysand|punta del este|tacuaremb|las piedras|ciudad de la costa|\buy\b|uy$|[._]uy\b/i;
const AFUERA = /argentina|buenos aires|\bcaba\b|c[oó]rdoba|rosario, |chile|paraguay|per[uú]\b|m[eé]xico|venezuela|colombia|espa[ñn]a|brasil(?!\s*\d)|🇦🇷|🇨🇱|🇵🇾|🇲🇽|🇻🇪|🇨🇴/i;
const ENVIO = /env[ií]os? gratis|env[ií](?:os?|amos)[^.\n]{0,40}(?:todo\s*(?:el\s*)?(?:pa[ií]s|uruguay|uy\b|🇺🇾)|interior)|todo\s*(?:el\s*)?(?:pa[ií]s|uruguay|🇺🇾)|\bdac\b/i;
const ROPA = /ropa|indument|calzad|zapat|champion|boutique|remera|jean|vestid|talle|buzo|campera|lencer|pijama|bikini|prenda|botas|sandalia|cartera|bolso|\bmoda\b|clothing|shoe|apparel/i;
const SIN_WEB = /(?:^|\.)(?:wa\.me|whatsapp\.com|wa\.link|walink\.co|instagram\.com|tiktok\.com|facebook\.com|threads\.net|threads\.com|maps\.app\.goo\.gl|maps\.apple|maps\.apple\.com|google\.com|maps\.google\.com|t\.me)$/i;
const LISTA = /(?:^|\.)(?:linktr\.ee|beacons\.ai|bio\.link|lnk\.bio|linkin\.bio|canva\.com|canva\.site|msha\.ke|taplink\.cc|bit\.ly)$/i;

// Muchas bios usan letras decoradas (𝐄𝐧𝐯í𝐨𝐬): se pasan a letras comunes antes de buscar.
const plano = (t) => String(t ?? "").normalize("NFKC");
const dominio = (l) => { try { return new URL(l).hostname; } catch { return l; } };

export function evaluar(p, { minimo, hoy, dias = 14 }) {
  if (p.error || !p.username) return { motivo: "no se pudo leer" };
  if (p.private) return { motivo: "privada" };
  const bio = plano(p.biography), nombre = plano(p.fullName), posteos = p.latestPosts ?? [], titulos = plano(posteos.map((x) => x.caption ?? "").join("\n"));
  const presentacion = [p.username, nombre, bio, p.businessCategoryName].join("\n");
  if (!((p.followersCount ?? 0) >= minimo)) return { motivo: "pocos seguidores" };
  if (![p.username, nombre, bio].some((t) => URUGUAY.test(t))) return { motivo: AFUERA.test(presentacion) ? "de otro país" : "sin señal de Uruguay" };
  if (!ROPA.test(presentacion) && (titulos.match(new RegExp(ROPA, "gi")) ?? []).length < 3) return { motivo: "otro rubro" };
  const ultimo = posteos.map((x) => x.timestamp ?? "").sort().at(-1) ?? "";
  if (!ultimo || hoy - Date.parse(ultimo) > dias * 864e5) return { motivo: "sin publicar hace poco" };
  const dominios = [...new Set([p.externalUrl, ...(p.externalUrls ?? []).map((l) => l.url)].filter(Boolean).map(dominio))];
  if (dominios.some((d) => !SIN_WEB.test(d) && !LISTA.test(d))) return { motivo: "ya tiene web", dominios };
  if (!ENVIO.test(bio) && !ENVIO.test(titulos)) return { motivo: "no menciona envíos" };
  return { pasa: true, ultimo: ultimo.slice(0, 10), envioEnBio: ENVIO.test(bio), revisarLink: dominios.filter((d) => LISTA.test(d)), dudaPais: AFUERA.test(presentacion) };
}

export function filtrar(perfiles, opciones, ya = []) {
  const cuenta = (c) => String(c).toLowerCase(), vistos = new Set(ya.map(cuenta)), motivos = {}, pasan = [], casi = [];
  for (const p of perfiles) {
    const c = cuenta(p.username ?? ""), sumar = (m) => { motivos[m] = (motivos[m] ?? 0) + 1; };
    if (c && vistos.has(c)) { sumar("repetida"); continue; }
    vistos.add(c);
    const r = evaluar(p, opciones), ficha = { cuenta: p.username, seguidores: p.followersCount, nombre: p.fullName, rubro: p.businessCategoryName, bio: (p.biography ?? "").replace(/\s+/g, " "), ...r };
    if (r.pasa) pasan.push(ficha);
    else { sumar(r.motivo); if (r.motivo === "no menciona envíos" || r.motivo === "sin señal de Uruguay") casi.push(ficha); }
  }
  const orden = (a, b) => b.seguidores - a.seguidores;
  return { leidos: perfiles.length, motivos, pasan: pasan.sort(orden), casi: casi.sort(orden) };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const a = process.argv.slice(2), valor = (n) => { const i = a.indexOf(n); return i < 0 ? undefined : a.splice(i, 2)[1]; };
  const minimo = Number(valor("--minimo") ?? 7000), ya = valor("--ya"), leer = (f) => JSON.parse(readFileSync(f, "utf8"));
  if (!Number.isFinite(minimo) || !a.length) { console.error("Uso: node herramientas/filtrar-tiendas.mjs perfiles.json --minimo 7000 [--ya cuentas.json]"); process.exit(1); }
  console.log(JSON.stringify(filtrar(a.flatMap(leer), { minimo, hoy: Date.now() }, ya ? leer(ya) : []), null, 1));
}
