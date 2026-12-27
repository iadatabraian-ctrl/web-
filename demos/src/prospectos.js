/* Seguimiento de cuentas contactadas. Un solo archivo privado en R2: crm/prospectos.json */
export const ESTADOS = ["Por contactar", "Contactado", "Respondió", "Demo enviada", "Precio enviado", "Cerrado", "Descartado"];

/** "@Tienda", "instagram.com/tienda/?x=1" o "tienda" -> "tienda"; "" si no es un usuario válido. */
export function usuario(v) {
  const s = String(v ?? "").trim().toLowerCase().replace(/^(https?:\/\/)?(www\.)?instagram\.com\//, "").replace(/^@/, "").split(/[/?#]/)[0];
  return /^[a-z0-9._]{1,30}$/.test(s) ? s : "";
}

/** Aplica un cambio hecho desde el celular. `antes` es la ficha guardada, o null si es nueva. */
export function cambiar(antes, x, ahora = Date.now()) {
  const p = antes ? { ...antes } : { cuenta: x.cuenta, estado: "Por contactar", empezo: "yo", nota: "" };
  if (typeof x.nota === "string") p.nota = x.nota.trim().slice(0, 300);
  if (typeof x.destacado === "boolean") p.destacado = x.destacado;
  // "Me dejó en visto": leyó y no contestó. Se borra cuando hay un movimiento nuevo.
  if (typeof x.visto === "boolean") return { ...p, visto: x.visto, quien: "yo" };
  // Solo cuenta como seguimiento si el último mensaje ya era tuyo; contestarle no suma.
  if (x.seguimiento) return { ...p, seguimientos: (p.seguimientos || 0) + (p.quien === "yo" ? 1 : 0), ultimo: ahora, quien: "yo", visto: false };
  if (!ESTADOS.includes(x.estado) || x.estado === p.estado) return p;
  p.estado = x.estado;
  p.visto = false;
  p.seguimientos = 0;
  // Volver a "Por contactar" deshace un toque equivocado.
  if (p.estado === "Por contactar") return { ...p, contacto: 0, ultimo: 0, quien: "", respondio: false, demoEnviada: false, precio: false };
  p.contacto ||= ahora;
  p.ultimo = ahora;
  p.quien = p.estado === "Respondió" ? "ellos" : "yo";
  if (p.estado === "Respondió" || p.estado === "Cerrado") p.respondio = true;
  if (p.estado === "Demo enviada") p.demoEnviada = true;
  if (p.estado === "Precio enviado") p.precio = true;
  return p;
}
