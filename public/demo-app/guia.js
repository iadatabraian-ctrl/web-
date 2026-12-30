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

  let paso = -1, marca, tarjeta, flecha, punto, reloj, foco;
  const terminar = () => { clearInterval(reloj); [marca, tarjeta, flecha, punto].forEach((x) => x?.remove()); marca = tarjeta = flecha = punto = foco = null; paso = -1; flotante.hidden = false; };
  /* Dibuja el recuadro y la flecha sobre lo que se está explicando, y los sigue si la pantalla se mueve. */
  function ubicar() {
    if (!foco?.isConnected) { if (marca) marca.hidden = flecha.hidden = true; return; }
    marca.hidden = flecha.hidden = false;
    // "punto" marca el origen: dentro de una hoja abierta, las posiciones se miden desde la hoja y no desde la pantalla.
    const base = punto.getBoundingClientRect(), r = foco.getBoundingClientRect();
    const alto = Math.min(r.height, innerHeight * 0.55);
    Object.assign(marca.style, { left: `${r.left - base.left - 6}px`, top: `${r.top - base.top - 6}px`, width: `${r.width + 12}px`, height: `${alto + 12}px` });
    const arriba = r.top + alto / 2 > innerHeight / 2;
    tarjeta.classList.toggle("arriba", arriba);
    flecha.classList.toggle("baja", arriba);
    const x = Math.min(innerWidth - 40, Math.max(8, r.left + r.width / 2 - 16));
    flecha.style.left = `${x - base.left}px`;
    flecha.style.top = `${(arriba ? Math.max(0, r.top - 46) : Math.min(innerHeight - 40, r.top + alto + 8)) - base.top}px`;
  }
  function mostrar(i) {
    clearInterval(reloj);
    if (i >= PASOS.length) return terminar();
    paso = i; flotante.hidden = true;
    if (tarjeta) tarjeta.inert = true; // no deja saltar dos pasos con un doble toque
    // Si cambia la pantalla, se esconde lo anterior para que no quede señalando otra cosa.
    if (PASOS[i].antes) [tarjeta, marca, flecha].forEach((x) => x?.classList.add("cambia"));
    const p = PASOS[i];
    p.antes?.();
    setTimeout(() => {
      if (paso !== i) return;
      foco = [...document.querySelectorAll(p.sel)].find((x) => x.offsetParent || getComputedStyle(x).position === "fixed");
      if (!foco) return mostrar(i + 1);
      const desliza = !calma && !foco.closest("nav, header");
      if (!foco.closest("nav, header")) foco.scrollIntoView({ block: "center", behavior: calma ? "instant" : "smooth" });
      const lugar = foco.closest("dialog[open]") ?? document.body;
      setTimeout(() => { if (paso === i) pintar(i, p, lugar); }, desliza ? 380 : 0);
    }, p.antes ? 600 : 80);
  }
  function pintar(i, p, lugar) {
      clearInterval(reloj); tarjeta?.remove();
      // El recuadro y la flecha se conservan entre pasos para que se deslicen en vez de saltar.
      if (!marca) { punto = el("div", "guia-punto"); marca = el("div", "guia-marca"); flecha = el("div", "guia-flecha", "▲"); }
      if (marca.parentElement !== lugar) lugar.append(punto, marca, flecha);
      marca.classList.remove("cambia"); flecha.classList.remove("cambia");
      tarjeta = el("div", "guia-tarjeta");
      const fin = i === PASOS.length - 1;
      tarjeta.append(el("p", "", p.texto), el("div", "guia-pie"));
      tarjeta.lastChild.append(el("span", "", `${i + 1} de ${PASOS.length}`), boton("Cerrar", "guia-cerrar", terminar),
        boton(fin ? "Listo" : "Siguiente", "guia-sigue", () => mostrar(i + 1)));
      tarjeta.setAttribute("role", "dialog");
      lugar.append(tarjeta);
      ubicar(); reloj = setInterval(ubicar, 150);
  }
  const empezar = () => mostrar(0);

  const flotante = el("div", "guia-flotante");
  flotante.append(panel ? boton("Cómo funciona", "", empezar) : boton("Ver cómo te llegan los pedidos", "fuerte", () => location.assign(rutaPanel)));
  document.body.append(flotante);
  // En la tienda aparece recién al llegar a los productos: antes taparía los botones de la portada y de los destacados.
  if (!panel) { const ver = () => { const c = $("#coleccion"); flotante.hidden = c ? c.getBoundingClientRect().top > innerHeight * 0.5 : scrollY < 300; }; ver(); addEventListener("scroll", ver, { passive: true }); }
  if (panel && location.search.includes("guia")) setTimeout(empezar, 500);
})();
