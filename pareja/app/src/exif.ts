// Lector mínimo de EXIF para JPEG: fecha de la toma y coordenadas GPS (si la foto las trae).
export type ExifInfo = { takenAt: number | null; lat: number | null; lng: number | null };

export async function readExif(file: File): Promise<ExifInfo> {
  const out: ExifInfo = { takenAt: null, lat: null, lng: null };
  try {
    const buf = await file.slice(0, 256 * 1024).arrayBuffer();
    const v = new DataView(buf);
    if (v.getUint16(0) !== 0xffd8) return out;
    let off = 2;
    while (off + 4 < v.byteLength) {
      const marker = v.getUint16(off);
      const len = v.getUint16(off + 2);
      if (marker === 0xffe1 && v.getUint32(off + 4) === 0x45786966) { parseTiff(v, off + 10, out); break; }
      if ((marker & 0xff00) !== 0xff00) break;
      off += 2 + len;
    }
  } catch { /* sin EXIF legible */ }
  return out;
}

function parseTiff(v: DataView, base: number, out: ExifInfo) {
  const le = v.getUint16(base) === 0x4949;
  const u16 = (o: number) => v.getUint16(base + o, le);
  const u32 = (o: number) => v.getUint32(base + o, le);
  const str = (o: number, n: number) => { let s = ""; for (let i = 0; i < n; i++) { const c = v.getUint8(base + o + i); if (!c) break; s += String.fromCharCode(c); } return s; };
  const rat = (o: number) => { const d = u32(o + 4); return d ? u32(o) / d : 0; };
  const entries = (ifd: number) => {
    const n = u16(ifd); const list: { tag: number; type: number; count: number; valOff: number }[] = [];
    for (let i = 0; i < n; i++) { const e = ifd + 2 + i * 12; list.push({ tag: u16(e), type: u16(e + 2), count: u32(e + 4), valOff: e + 8 }); }
    return list;
  };
  const ifd0 = u32(4);
  let exifPtr = 0, gpsPtr = 0, dateStr = "";
  for (const e of entries(ifd0)) {
    if (e.tag === 0x8769) exifPtr = u32(e.valOff);
    else if (e.tag === 0x8825) gpsPtr = u32(e.valOff);
    else if (e.tag === 0x0132 && !dateStr) dateStr = str(u32(e.valOff), e.count);
  }
  if (exifPtr) for (const e of entries(exifPtr)) if (e.tag === 0x9003) dateStr = str(u32(e.valOff), e.count);
  const m = /^(\d{4}):(\d{2}):(\d{2}) (\d{2}):(\d{2}):(\d{2})/.exec(dateStr);
  if (m) out.takenAt = new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]).getTime();
  if (gpsPtr) {
    let latRef = "N", lngRef = "E", lat: number | null = null, lng: number | null = null;
    const dms = (o: number) => rat(o) + rat(o + 8) / 60 + rat(o + 16) / 3600;
    for (const e of entries(gpsPtr)) {
      if (e.tag === 1) latRef = str(e.valOff, 1);
      else if (e.tag === 3) lngRef = str(e.valOff, 1);
      else if (e.tag === 2) lat = dms(u32(e.valOff));
      else if (e.tag === 4) lng = dms(u32(e.valOff));
    }
    if (lat != null && lng != null && (lat !== 0 || lng !== 0)) { out.lat = latRef === "S" ? -lat : lat; out.lng = lngRef === "W" ? -lng : lng; }
  }
}
