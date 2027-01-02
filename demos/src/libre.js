/* Temas que el bot no contesta nunca: te tocan siempre a vos. */
const plano = (t) => String(t ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
/** Estos temas los contesta siempre una persona, diga lo que diga la IA. */
const DELICADO = /\b(bot|robot|chatbot|ia|inteligencia artificial|automatic\w*|persona real|humano)\b|descuento|rebaja|mas barat|menos plata|\bfactura|\brut\b|contrato|garantia|devol|arrepient|estafa|trucho|denuncia|abogad|no me gusta|instruccion|\bcupos?\b|(?:cuant\w*|qued\w*) (?:lugar|cliente|tienda)|\bprompt\b|\bspam\b|no (?:me |nos )?(?:escrib|molest|mand|envi)\w*|dej(?:a|en|e|ame|anos) de (?:escrib|molest|mand)\w*|hablar con (?:vos|alguien|una persona)|\bllam(?:ame|anos|arte)\b|tu (?:numero|celular|whatsapp|telefono)/;
export const esDelicado = (dijo) => DELICADO.test(plano(dijo));
