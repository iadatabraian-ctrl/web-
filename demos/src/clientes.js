// Clientes: lo que ya está funcionando. Sin contraseñas ni claves, solo dónde está cada cosa.
const texto = (v, largo) => String(v ?? "").trim().slice(0, largo);
const link = (v) => { const u = texto(v, 200); return /^https:\/\/[^\s"'<>]+$/.test(u) ? u : ""; };
const fecha = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(v) ? v : "");
const plata = (v) => Math.min(Math.max(Math.round(Number(v)) || 0, 0), 1e8);

export function cliente(antes, x) {
  const p = { ...antes, id: x.id };
  const campos = { nombre: (v) => texto(v, 60), persona: (v) => texto(v, 60), sitio: link, panel: link, renueva: fecha, entrega: fecha, total: plata, cobrado: plata, nota: (v) => texto(v, 400) };
  for (const [k, limpiar] of Object.entries(campos)) if (k in x) p[k] = limpiar(x[k]);
  return p;
}
