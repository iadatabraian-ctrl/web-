"""Busca locales de moda de un país en Overture Maps (base abierta, sin clave ni costo).

  pip install pyarrow requests
  python herramientas/buscar-locales.py bajar locales.json
  python herramientas/buscar-locales.py filtrar locales.json salida.json [--ya cuentas.json]

La base no trae seguidores: eso se confirma después en Instagram.
La salida tiene teléfonos de comercios. No subirla al repo.
"""
import argparse
import collections
import io
import json
import re
import unicodedata
from concurrent.futures import ThreadPoolExecutor

BASE = "https://overturemaps-us-west-2.s3.us-west-2.amazonaws.com/"
CAJA = (-58.6, -35.1, -53.0, -30.0)  # Uruguay: oeste, sur, este, norte
RUBROS = {
    "clothing_store": "Indumentaria", "womens_clothing_store": "Indumentaria",
    "mens_clothing_store": "Indumentaria", "childrens_clothing_store": "Indumentaria",
    "lingerie_store": "Indumentaria", "fashion_boutique": "Indumentaria",
    "fashion_and_apparel_store": "Indumentaria", "designer_clothing": "Indumentaria",
    "maternity_wear": "Indumentaria", "shoe_store": "Calzado", "jewelry_store": "Joyería",
    "watch_store": "Relojes", "sunglasses_store": "Lentes", "luggage_store": "Carteras",
    "fashion_accessories_store": "Accesorios", "cosmetics_and_fragrance_store": "Perfumería",
}
REDES = re.compile(r"facebook\.|fb\.(com|me)|instagram\.|wa\.me|whatsapp|linktr\.ee|tiktok\.|goo\.gl|google\.", re.I)
CORREOS = re.compile(r"@(gmail|hotmail|outlook|live|yahoo|msn|icloud|adinet|vera|montevideo)\.", re.I)
OTRO = re.compile(r"mueble|uniforme|bordado|serigraf|tapicer|costura|modista|arreglos|disfra|merceria|lavander|lavadero|optica|papeler|sex ?shop|segunda mano|second ?hand|feria americana")


def simple(texto):
    sin = unicodedata.normalize("NFKD", texto or "")
    return re.sub(r"[^a-z0-9]", "", "".join(c for c in sin if not unicodedata.combining(c)).lower())


def instagram(local):
    for link in (local.get("websites") or []) + (local.get("socials") or []):
        m = re.search(r"instagram\.com/([A-Za-z0-9._]+)", link)
        if m and m[1].lower() not in {"p", "reel", "explore", "stories", "accounts"}:
            return m[1].lower().rstrip(".")
    return ""


def tiene_web(local):
    if any(not REDES.search(w) for w in local.get("websites") or []):
        return True
    return any(not CORREOS.search(e) for e in local.get("emails") or [])


def filtrar(locales, ya=(), confianza=0.5, maximo_sucursales=3):
    ya = {simple(c) for c in ya}
    nombre = lambda r: simple((r.get("names") or {}).get("primary"))
    con_web = {nombre(r) for r in locales if tiene_web(r)}
    sucursales = collections.Counter(nombre(r) for r in locales)
    motivos, pasan, vistos = collections.Counter(), [], set()
    for r in sorted(locales, key=lambda r: -(r.get("confidence") or 0)):
        rubro = RUBROS.get((r.get("taxonomy") or {}).get("primary"))
        if not rubro:
            continue
        titulo, n, ig = r["names"]["primary"], nombre(r), instagram(r)
        telefono = next((t for t in r.get("phones") or [] if re.fullmatch(r"\+5989\d{7}", t)), "")
        limpio = ig + " " + "".join(c for c in unicodedata.normalize("NFKD", titulo) if not unicodedata.combining(c)).lower()
        if OTRO.search(limpio): motivo = "otro rubro"
        elif r.get("operating_status") not in (None, "open"): motivo = "cerrado"
        elif n in con_web: motivo = "ya tiene web"
        elif sucursales[n] > maximo_sucursales: motivo = "cadena o nombre muy común"
        elif n in ya or (ig and simple(ig) in ya) or (len(n) >= 9 and any(n in c for c in ya)): motivo = "ya lo teníamos"
        elif (r.get("confidence") or 0) < confianza: motivo = "dato poco confiable"
        elif not telefono: motivo = "sin celular"
        elif n in vistos or telefono in vistos: motivo = "repetido"
        else: motivo = "pasa"
        motivos[motivo] += 1
        if motivo != "pasa":
            continue
        vistos |= {n, telefono}
        lugar = (r.get("addresses") or [{}])[0] or {}
        pasan.append({"nombre": titulo, "rubro": rubro, "zona": (lugar.get("locality") or "").title(), "direccion": lugar.get("freeform") or "",
                      "celular": telefono, "instagram": ig, "confianza": round(r["confidence"], 2)})
    return pasan, motivos


def bajar(pais="UY", caja=CAJA):
    import pyarrow.parquet as pq
    import requests

    class Remoto(io.RawIOBase):
        def __init__(self, url):
            self.s, self.url, self.p = requests.Session(), url, 0
            r = self.s.head(url, timeout=30); r.raise_for_status()
            self.n = int(r.headers["Content-Length"])
        def readable(self): return True
        def seekable(self): return True
        def tell(self): return self.p
        def seek(self, o, w=0):
            self.p = o + (0, self.p, self.n)[w]
            return self.p
        def readinto(self, b):
            if not len(b) or self.p >= self.n: return 0
            r = self.s.get(self.url, headers={"Range": f"bytes={self.p}-{min(self.n, self.p + len(b)) - 1}"}, timeout=90)
            r.raise_for_status()
            b[: len(r.content)] = r.content
            self.p += len(r.content)
            return len(r.content)

    listar = lambda q: requests.get(BASE + "?list-type=2&" + q, timeout=30).text
    version = sorted(re.findall(r"<Prefix>release/([\d.-]+)/</Prefix>", listar("prefix=release/&delimiter=/")))[-1]
    claves = re.findall(r"<Key>(.*?\.parquet)</Key>", listar(f"prefix=release/{version}/theme=places/type=place/"))
    print("versión", version)
    x0, y0, x1, y1 = caja

    def bloques(clave):
        m = pq.ParquetFile(Remoto(BASE + clave)).metadata
        col = {m.schema.column(i).path: i for i in range(m.num_columns)}
        for g in range(m.num_row_groups):
            e = {k: m.row_group(g).column(col["bbox." + k]).statistics for k in ("xmin", "xmax", "ymin", "ymax")}
            if e["xmin"].min <= x1 and e["xmax"].max >= x0 and e["ymin"].min <= y1 and e["ymax"].max >= y0:
                yield clave, g

    columnas = ["confidence", "websites", "emails", "socials", "phones", "addresses", "names", "operating_status", "taxonomy"]
    def leer(par):
        filas = pq.ParquetFile(Remoto(BASE + par[0])).read_row_group(par[1], columns=columnas).to_pylist()
        return [f for f in filas if any((a or {}).get("country") == pais for a in f["addresses"] or [])]

    with ThreadPoolExecutor(8) as e:
        pares = [p for lista in e.map(lambda c: list(bloques(c)), claves) for p in lista]
        return [f for lista in e.map(leer, pares) for f in lista]


if __name__ == "__main__":
    a = argparse.ArgumentParser()
    a.add_argument("accion", choices=["bajar", "filtrar"]); a.add_argument("archivos", nargs="+"); a.add_argument("--ya")
    o = a.parse_args()
    if o.accion == "bajar":
        datos = bajar()
        print(len(datos), "locales")
        json.dump(datos, open(o.archivos[0], "w"), ensure_ascii=False)
    else:
        pasan, motivos = filtrar(json.load(open(o.archivos[0])), json.load(open(o.ya)) if o.ya else [])
        print(dict(motivos))
        json.dump(pasan, open(o.archivos[1], "w"), ensure_ascii=False, indent=1)
