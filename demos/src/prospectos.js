/* Seguimiento de cuentas contactadas. Un solo archivo privado en R2: crm/prospectos.json */
export const ESTADOS = ["Por contactar", "Pregunta hecha", "Contactado", "Respondió", "Demo enviada", "Precio enviado", "Cerrado", "Descartado"];

/** "@Tienda", "instagram.com/tienda/?x=1" o "tienda" -> "tienda"; "" si no es un usuario válido. */
export function usuario(v) {
  const s = String(v ?? "").trim().toLowerCase().replace(/^(https?:\/\/)?(www\.)?instagram\.com\//, "").replace(/^@/, "").split(/[/?#]/)[0];
  return /^[a-z0-9._]{1,30}$/.test(s) ? s : "";
}

/** "099 123 456" -> "59899123456"; "" si no parece un celular. */
export function celular(v) {
  const n = String(v).replace(/\D/g, "").replace(/^0(?=9\d{7}$)/, "598");
  return /^\d{10,15}$/.test(n) ? n : "";
}

/** Lo que mandás en estas horas es parte del mismo mensaje, no un seguimiento nuevo. */
export const SEGUIDO = 12 * 3600000;
/** Aplica un cambio hecho desde el celular. `antes` es la ficha guardada, o null si es nueva. */
export function cambiar(antes, x, ahora = Date.now()) {
  const p = antes ? { ...antes } : { cuenta: x.cuenta, estado: "Por contactar", empezo: "yo", nota: "" };
  // Si te ocupás vos, el bot ya no contesta lo que tenía en espera.
  if (x.contestado || x.seguimiento || x.humano === true || ESTADOS.includes(x.estado)) delete p.espera;
  if (typeof x.nota === "string") p.nota = x.nota.trim().slice(0, 300);
  if (typeof x.nombre === "string" && x.nombre.trim()) p.nombre = x.nombre.trim().slice(0, 60);
  // Con el rubro elegido sobra el aviso que pedía confirmarlo.
  if (typeof x.rubro === "string" && x.rubro.trim()) {
    p.rubro = x.rubro.trim().slice(0, 40);
    if (p.aviso) p.aviso = p.aviso.split(/(?<=\.)\s+/).filter((f) => !/rubro/i.test(f)).join(" ");
  }
  if (typeof x.destacado === "boolean") p.destacado = x.destacado;
  if (typeof x.demo === "string" && /^[a-z0-9-]{0,60}$/.test(x.demo)) p.demo = x.demo;
  // Ya vio la tienda de muestra: lo próximo es su demo, y el bot no se la manda otra vez.
  if (x.muestra === true) p.bot = "ejemplo";
  // "Que siga el bot" / "Lo sigo yo", por chat.
  if (typeof x.humano === "boolean") return { ...p, humano: x.humano };
  // Lo copiaste para mandarlo: si Instagram avisa que salió ese texto, se anota en esta ficha.
  if (typeof x.saliendo === "string") return { ...p, saliendo: { t: x.saliendo.slice(0, 600), c: ahora } };
  if (x.contestado || x.seguimiento) p.pide = "";
  if (typeof x.wsp === "string") p.wsp = celular(x.wsp);
  // "Otro día": la cuenta sale de Hoy hasta esa fecha. Cualquier movimiento nuevo la borra.
  if (Number.isFinite(x.proximo)) return { ...p, proximo: Math.max(0, x.proximo) };
  if (x.seguimiento || x.contestado || (ESTADOS.includes(x.estado) && x.estado !== p.estado)) p.proximo = 0;
  // Contestó y ya le respondiste, en un solo paso. El estado que venga además se aplica abajo.
  if (x.contestado) {
    Object.assign(p, { ultimo: ahora, quien: "yo", visto: false, automatico: false, seguimientos: 0 });
    if (p.propuesta) p.respondio = true;
    if (p.estado === "Contactado" || p.estado === "Pregunta hecha" || p.estado === "Descartado") p.estado = "Respondió";
  }
  // "Me dejó en visto": leyó y no contestó. Se borra cuando hay un movimiento nuevo.
  if (typeof x.visto === "boolean") return { ...p, visto: x.visto, quien: "yo" };
  // Ya se anotó solo al salir: el toque sobre ese mismo mensaje no suma otro.
  if (x.seguimiento && p.solo && ahora - p.solo < SEGUIDO) return p;
  // Solo cuenta como seguimiento si el último mensaje ya era tuyo; contestarle no suma.
  if (x.seguimiento) return { ...p, seguimientos: (p.seguimientos || 0) + (p.quien === "yo" ? 1 : 0), ultimo: ahora, quien: "yo", visto: false };
  // Un mensaje automático no es una respuesta: queda anotado y la cuenta vuelve al paso anterior.
  if (typeof x.automatico === "boolean") {
    p.automatico = x.automatico;
    if (x.automatico && p.estado === "Respondió") Object.assign(p, { estado: p.propuesta ? "Contactado" : "Pregunta hecha", quien: "yo", respondio: false });
    return p;
  }
  if (!ESTADOS.includes(x.estado) || x.estado === p.estado) return p;
  p.estado = x.estado;
  p.visto = false;
  p.seguimientos = 0;
  // Volver a "Por contactar" deshace un toque equivocado.
  if (p.estado === "Por contactar") return { ...p, solo: 0, contacto: 0, ultimo: 0, quien: "", propuesta: false, automatico: false, respondio: false, demoEnviada: false, precio: false };
  p.contacto ||= ahora;
  p.ultimo = ahora;
  p.quien = p.estado === "Respondió" ? "ellos" : "yo";
  if (["Contactado", "Demo enviada", "Precio enviado", "Cerrado"].includes(p.estado)) p.propuesta = true;
  // Contestar una pregunta de cliente no cuenta: respondió recién si ya había recibido la propuesta.
  // La demo y el precio se mandan solo si los pidió, así que también valen como respuesta.
  if (p.propuesta && ["Respondió", "Demo enviada", "Precio enviado", "Cerrado"].includes(p.estado)) p.respondio = true;
  if (p.estado === "Demo enviada") p.demoEnviada = true;
  if (p.estado === "Precio enviado") p.precio = true;
  return p;
}

/** Cambia solo el texto de un mensaje del embudo. Devuelve el embudo nuevo o nada si no vale. */
export function editarEmbudo(embudo, x) {
  const texto = String(x?.m ?? "").trim();
  if (!texto || texto.length > 2000 || !Object.hasOwn(embudo, x.grupo) || !embudo[x.grupo][x.i]) return;
  return { ...embudo, [x.grupo]: embudo[x.grupo].map((m, i) => (i === x.i ? { ...m, m: texto } : m)) };
}
