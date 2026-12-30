/* La tienda se recorre libre, como cualquier tienda: solo lleva un botón al panel. El recorrido guiado vive en el panel de ejemplo. */
(() => {
  // Casa Lima es fija y no lleva datos en la página.
  const D = JSON.parse(document.getElementById("datos")?.textContent ?? "null") ?? (document.getElementById("vista") && { slug: "casa-lima", nombre: "Casa Lima" });
  if (!D) return;
  const $ = (s) => document.querySelector(s);
  const el = (tag, clase, texto) => Object.assign(document.createElement(tag), { className: clase, textContent: texto ?? "" });
  const boton = (texto, clase, f) => { const b = el("button", clase, texto); b.type = "button"; b.addEventListener("click", (e) => { e.stopPropagation(); f(); }); return b; };
  const panel = document.body.classList.contains("gestion");
  const rutaPanel = `${location.pathname.replace(/\/$/, "")}/panel?guia`;
  const tocar = (s) => $(s)?.click();
  const calma = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const PASOS = [
    { sel: "#pedidos .pedido", texto: "Cada pedido llega con su total. En “Ver detalle” están el talle, la dirección y cómo paga. No anotás nada a mano." },
    { sel: "#pedidos .pedido .boton.lleno", texto: "Con un toque avanzás el pedido y tu cliente recibe el aviso por correo." },
    { antes: () => { tocar("#t-productos"); const f = $(".fila-p"); if (f) f.open = true; }, sel: ".fila-p .stock", texto: "Lo vendido se descuenta del stock. Si un talle llega a cero, la tienda deja de ofrecerlo." },
    { antes: () => tocar("#t-clientes"), sel: "#clientes .cliente-f", texto: "Cada cliente queda guardado con lo que compró. Le escribís por WhatsApp desde acá." },
    { antes: () => tocar("#t-mes"), sel: ".portada-mes", texto: "Y acá ves cuánto vendiste en el mes y qué es lo que más sale." },
    { antes: () => tocar("#t-pedidos"), sel: ".g-main > a.boton", texto: "Esto es un ejemplo. El tuyo se arma con tus productos, tus precios y tu marca." },
  ];

  let paso = -1, marca, tarjeta, flecha, texto, cuenta, sigue, foco, cuadro = 0, cerrado = false, actual = null, antes = 0;
  const terminar = () => { cancelAnimationFrame(cuadro); [marca, tarjeta, flecha].forEach((x) => x?.remove()); marca = tarjeta = flecha = foco = actual = null; cuadro = 0; paso = -1; flotante.hidden = false; };
  const espera = (ms) => new Promise((r) => setTimeout(r, calma ? 0 : ms));
  /* En cada cuadro el recuadro se acerca a lo que se explica: acompaña el desplazamiento y nunca salta. */
  function seguir(t) {
    cuadro = requestAnimationFrame(seguir);
    const k = calma ? 1 : 1 - Math.exp(-Math.min(50, t - antes || 16) / 90); antes = t;
    let meta;
    if (cerrado || !foco?.isConnected) meta = { x: actual.x + actual.w / 2, y: actual.y + actual.h / 2, w: 0, h: 0 };
    else {
      const r = foco.getBoundingClientRect();
      meta = { x: r.left - 6, y: r.top - 6, w: r.width + 12, h: Math.min(r.height, innerHeight * 0.55) + 12 };
    }
    for (const c in meta) actual[c] += (meta[c] - actual[c]) * k;
    Object.assign(marca.style, { left: `${actual.x}px`, top: `${actual.y}px`, width: `${actual.w}px`, height: `${actual.h}px`, borderColor: actual.w < 40 ? "transparent" : "" });
    const arriba = tarjeta.classList.contains("arriba");
    flecha.classList.toggle("baja", arriba);
    flecha.style.left = `${Math.min(innerWidth - 40, Math.max(8, actual.x + actual.w / 2 - 16))}px`;
    flecha.style.top = `${arriba ? Math.max(0, actual.y - 40) : Math.min(innerHeight - 40, actual.y + actual.h + 2)}px`;
    flecha.style.opacity = actual.w < 40 ? 0 : 1;
  }
  function armar() {
    marca = el("div", "guia-marca"); flecha = el("div", "guia-flecha", "▲"); tarjeta = el("div", "guia-tarjeta sale");
    texto = el("p"); cuenta = el("span"); sigue = boton("Siguiente", "guia-sigue", () => mostrar(paso + 1));
    const pie = el("div", "guia-pie"); pie.append(cuenta, boton("Cerrar", "guia-cerrar", terminar), sigue);
    tarjeta.append(texto, pie); tarjeta.setAttribute("role", "dialog");
    // El recuadro arranca del tamaño de la pantalla y se cierra sobre el primer punto.
    actual = { x: 0, y: 0, w: innerWidth, h: innerHeight };
    Object.assign(marca.style, { left: 0, top: 0, width: "100%", height: "100%" });
    document.body.append(marca, flecha, tarjeta);
    cuadro = requestAnimationFrame(seguir);
  }
  async function mostrar(i) {
    if (i >= PASOS.length) return terminar();
    paso = i; flotante.hidden = true;
    if (!marca) armar();
    const p = PASOS[i];
    tarjeta.classList.add("sale"); tarjeta.inert = true; // no deja saltar dos pasos con un doble toque
    if (p.antes) { cerrado = true; await espera(260); if (paso !== i) return; p.antes(); await espera(60); }
    else await espera(160);
    if (paso !== i) return;
    foco = [...document.querySelectorAll(p.sel)].find((x) => x.offsetParent || getComputedStyle(x).position === "fixed");
    if (!foco) return mostrar(i + 1);
    // Con la pantalla recién cambiada se ubica de una, detrás del fondo oscuro; si no, se desliza.
    foco.scrollIntoView({ block: "center", behavior: calma || p.antes ? "instant" : "smooth" });
    cerrado = false;
    await espera(p.antes ? 40 : 220); if (paso !== i) return;
    const r = foco.getBoundingClientRect();
    tarjeta.classList.toggle("arriba", r.top + Math.min(r.height, innerHeight * 0.55) / 2 > innerHeight / 2);
    texto.textContent = p.texto; cuenta.textContent = `${i + 1} de ${PASOS.length}`; sigue.textContent = i === PASOS.length - 1 ? "Listo" : "Siguiente";
    tarjeta.classList.remove("sale"); tarjeta.inert = false;
  }
  const empezar = () => mostrar(0);

  const flotante = el("div", "guia-flotante");
  flotante.append(panel ? boton("Cómo funciona", "", empezar) : boton("Ver cómo te llegan los pedidos", "fuerte", () => location.assign(rutaPanel)));
  document.body.append(flotante);
  // En la tienda aparece recién al llegar a los productos: antes taparía los botones de la portada y de los destacados.
  if (!panel) { const ver = () => { const c = $("#coleccion"); flotante.hidden = c ? c.getBoundingClientRect().top > innerHeight * 0.5 : scrollY < 300; }; ver(); addEventListener("scroll", ver, { passive: true }); }
  if (panel && location.search.includes("guia")) setTimeout(empezar, 500);
})();
