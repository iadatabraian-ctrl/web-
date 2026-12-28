/* Bienvenida y recorrido guiado de las demos. Sirve a las dos plantillas de tienda y al panel de ejemplo. */
(() => {
  // Casa Lima es fija y no lleva datos en la página.
  const D = JSON.parse(document.getElementById("datos")?.textContent ?? "null") ?? (document.getElementById("vista") && { slug: "casa-lima", nombre: "Casa Lima" });
  if (!D) return;
  // Tiendas de muestra por rubro: las ve cualquiera, así que no saludan como si fueran suyas.
  const muestra = ["casa-lima", "casa-nacar", "casa-anden"].includes(D.slug);
  const $ = (s) => document.querySelector(s);
  const el = (tag, clase, texto) => Object.assign(document.createElement(tag), { className: clase, textContent: texto ?? "" });
  const boton = (texto, clase, f) => { const b = el("button", clase, texto); b.type = "button"; b.addEventListener("click", (e) => { e.stopPropagation(); f(); }); return b; };
  const panel = document.body.classList.contains("gestion"), probador = !!$("#vista");
  const rutaPanel = `${location.pathname.replace(/\/$/, "")}/panel?guia`;
  const tocar = (s) => $(s)?.click();
  const calma = matchMedia("(prefers-reduced-motion: reduce)").matches;
  /* La ficha y el carrito bajan antes de cerrarse, para que no desaparezcan de golpe. */
  const cerrarHojas = () => document.querySelectorAll("dialog[open]").forEach((d) => {
    if (calma) return d.close();
    const a = d.animate([{}, { opacity: 0, transform: "translateY(3rem)" }], { duration: 220, easing: "ease-in", fill: "forwards" });
    a.finished.then(() => { d.close(); a.cancel(); });
  });

  const PASOS = panel ? [
    { sel: "#pedidos .pedido", texto: "Cada pedido llega con lo que eligió tu cliente, el talle, la dirección y cómo paga. No anotás nada a mano." },
    { sel: "#pedidos .pedido .boton.lleno", texto: "Con un toque avanzás el pedido y tu cliente recibe el aviso por correo." },
    { antes: () => tocar("#t-productos"), sel: ".fila-p .stock", texto: "Lo vendido se descuenta del stock. Si un talle llega a cero, la tienda deja de ofrecerlo." },
    { antes: () => tocar("#t-pedidos"), sel: ".g-main > a.boton", texto: "Esto es un ejemplo. El tuyo se arma con tus productos, tus precios y tu marca." },
  ] : probador ? [
    { antes: () => tocar('nav [data-ir="tienda"]'), sel: "#vista [data-producto]", texto: "Tu cliente recorre tus productos y toca el que le gusta." },
    { antes: () => tocar("#vista [data-producto]"), sel: "#vista .ficha", texto: "Ve la foto grande, el precio y los talles que quedan." },
    { sel: ".barra [data-talles]", texto: "Elige su talle una vez y la tienda le muestra lo que hay para esa persona." },
    { antes: () => tocar('nav [data-ir="conjunto"]'), sel: "#vista .mesa", texto: "Combina prendas, cambia la que no le gusta y lleva el conjunto entero." },
    { sel: 'nav [data-ir="bolsa"]', texto: "La bolsa guarda lo que eligió. Desde ahí compra y paga con Mercado Pago." },
    { sel: 'nav [data-ir="bolsa"]', texto: "¿Y a vos cómo te llega? Mirá tu panel.", ir: true },
  ] : [
    { sel: "#coleccion .titulo", texto: "Tu cliente desliza y ve toda tu colección ordenada, con precios." },
    { sel: "#coleccion [data-ver]", texto: "Toca un producto y se abre su ficha." },
    { antes: () => tocar("#coleccion [data-ver]"), sel: "#p-talles", texto: "Elige el talle. El que se agotó aparece tachado." },
    { sel: "#p-agregar", texto: "Lo suma al carrito sin escribirte para preguntar." },
    { antes: cerrarHojas, sel: ".menu [data-abrir], .abrir-carrito", texto: "El carrito guarda lo que eligió. Paga con Mercado Pago o transferencia." },
    { sel: ".menu [data-abrir], .abrir-carrito", texto: "¿Y a vos cómo te llega? Mirá tu panel.", ir: true },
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
        boton(p.ir ? "Ver mi panel" : fin ? "Listo" : "Siguiente", "guia-sigue", () => (p.ir ? location.assign(rutaPanel) : mostrar(i + 1))));
      tarjeta.setAttribute("role", "dialog");
      lugar.append(tarjeta);
      ubicar(); reloj = setInterval(ubicar, 150);
  }
  const empezar = () => { if (probador && !panel) tocar('nav [data-ir="inicio"]'); cerrarHojas(); mostrar(0); };

  const flotante = el("div", "guia-flotante");
  flotante.append(boton("Cómo funciona", "", empezar));
  if (!panel) flotante.append(boton("Ver cómo te llegan los pedidos", "fuerte", () => location.assign(rutaPanel)));
  document.body.append(flotante);

  if (panel) { if (location.search.includes("guia")) setTimeout(empezar, 500); return; }

  const clave = `demo-${D.slug}-bienvenida`;
  try { if (localStorage.getItem(clave) && !location.search.includes("hola")) return; } catch { /* sin memoria */ }
  const hola = el("div", "guia-hola");
  const entrar = (conGuia) => {
    try { localStorage.setItem(clave, "1"); } catch { /* sin memoria */ }
    hola.classList.add("fuera"); setTimeout(() => hola.remove(), 450);
    if (!conGuia) return;
    // El recorrido arranca cuando la persona empieza a deslizar; si no desliza, arranca solo al rato.
    let hecho = false;
    const ya = () => { if (hecho) return; hecho = true; removeEventListener("scroll", ya); if (paso < 0 && !$("dialog[open]")) setTimeout(() => mostrar(0), 500); };
    addEventListener("scroll", ya, { passive: true }); setTimeout(ya, 5000);
  };
  hola.append(el("p", "guia-chico", "Demo preparada por DeployUY"), el("h2", "", muestra ? "Así puede ser tu tienda." : `Hola, ${D.nombre}.`), el("p", "", muestra ? `${D.nombre} es una tienda de ejemplo. Entrá y probala como si fueras tu cliente.` : "Armamos esta tienda especialmente para vos. Entrá y probala como si fueras tu cliente."),
    boton(muestra ? "Ver el ejemplo" : "Ver mi demo", "guia-sigue", () => entrar(true)), boton("Entrar sin guía", "guia-cerrar", () => entrar(false)));
  hola.setAttribute("role", "dialog");
  document.body.append(hola);
})();
