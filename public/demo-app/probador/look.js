/* Portada "Color pleno": cada color entra como una persiana, una vez desde arriba y otra desde abajo.
   La prenda queda del lado por el que entró y el título, del contrario. Atrás, luz de ventana que se corre despacio. */
function colorPleno(caja, { prendas, final, ruta, plana, quieto, alMostrar }) {
  const sec = caja.parentElement, titulo = sec.querySelector("h1").textContent.replace(".", ""), PASO = 1000, VER = 2600;
  const nuevo = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
  const foto = (id, chica) => { const i = new Image(); i.src = ruta(id, chica); i.alt = ""; i.draggable = false; return i; };
  const hojas = [...prendas, ...(final ? [null] : [])].map((id) => {
    const { fondo, claro, oscuro, tinta, lado, palabra, w = 100, x = 0, y = 0, r = 0 } = id ? plana(id) : final, h = nuevo("span", `hoja ${id ? lado : "todo"}`), t = nuevo("span", "rotulo");
    h.style.cssText = `--fondo:${fondo};--claro:${claro};--oscuro:${oscuro};--tinta:${tinta};--w:${w};--x:${x};--y:${y};--r:${r}deg`; t.setAttribute("aria-hidden", "true");
    const l = [titulo, palabra].map((p, j) => { const s = nuevo("span"), i = nuevo("i", "", p + (j ? "." : "")); s.append(i); t.append(s); return i; });
    const o = { id, h, l, lado: id ? lado : "abajo", tinta, fotos: id ? [foto(id)] : final.ropa.map((p) => { const i = foto(p[0], true); i.style.cssText = `--w:${p[1]};--px:${p[2]};--py:${p[3]};--r:${p[4]}deg`; return i; }) };
    o.lista = Promise.all(o.fotos.map((i) => i.decode().catch(() => {})));
    o.luz = nuevo("span", "luz"); h.append(o.luz, t, ...o.fotos); return o;
  });
  let n = -1, reloj, limpia, visible = true, vivo = true;
  const suave = "cubic-bezier(.77,0,.17,1)", llega = "cubic-bezier(.3,.72,.12,1)";
  const libre = (o) => [...o.fotos, ...o.l, o.luz, o.h].forEach((e) => e.getAnimations().forEach((m) => m.cancel()));
  const poner = (k, primera) => {
    const a = hojas[n], b = hojas[k], d = b.lado === "abajo" ? 1 : -1; n = k; libre(b); caja.append(b.h);
    const color = () => document.body.style.setProperty("--tinta", b.tinta);
    if (quieto || primera) { color(); a?.h.remove(); alMostrar(b.id); if (quieto) return; }
    else {
      setTimeout(() => vivo && alMostrar(b.id), 430); setTimeout(() => vivo && color(), d > 0 ? 690 : 200);
      b.h.animate([{ clipPath: d > 0 ? "inset(100% 0 0 0)" : "inset(0 0 100% 0)" }, { clipPath: "inset(0 0 0 0)" }], { duration: 860, easing: suave, fill: "backwards" });
      a.fotos.forEach((i) => i.animate([{ translate: "-50% 0" }, { translate: `-50% ${-d * 30}cqh` }], { duration: 860, easing: suave, fill: "forwards" }));
      a.l.forEach((i) => i.animate([{ transform: "none" }, { transform: `translateY(${-d * 60}%)` }], { duration: 860, easing: suave, fill: "forwards" }));
      clearTimeout(limpia); limpia = setTimeout(() => { a.h.remove(); libre(a); }, PASO);
    }
    b.luz.animate([{ transform: `translate(${-d * 5}%, ${d * 7}%)` }, { transform: "none" }], { duration: 4600, easing: "cubic-bezier(.2,.6,.3,1)", fill: "both" });
    const e = primera ? 0 : 130, una = b.fotos.length === 1;
    b.fotos.forEach((i, j) => {
      const s = una ? d : j % 2 ? 1 : -1, r = una ? 9 : 26, q = e + (una ? 0 : 120 + j * 75);
      i.animate([{ translate: `-50% ${s * (una ? 62 : 105)}cqh`, rotate: `calc(var(--r) + ${s * r}deg)` }, { translate: "-50% 0", rotate: "var(--r)" }], { duration: 1250, delay: q, easing: llega, fill: "backwards" });
      i.animate([{ transform: "none" }, { transform: `translateY(${-s * 1.6}cqh) scale(1.05)` }], { duration: 4200, delay: q + 500, easing: "ease-out", fill: "both" });
    });
    b.l.forEach((i, j) => i.animate([{ transform: `translateY(${d * 115}%)` }, { transform: "none" }], { duration: 900, delay: e + 300 + j * 110, easing: llega, fill: "backwards" }));
  };
  const seguir = () => { clearTimeout(reloj); if (vivo && visible && !quieto && hojas.length > 1) reloj = setTimeout(pasar, VER); };
  const pasar = async () => { const k = (n + 1) % hojas.length, primera = n < 0; await hojas[k].lista; if (!vivo) return; poner(k, primera); seguir(); };
  const ojo = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (n >= 0) seguir(); }, { threshold: 0.2 });
  caja.replaceChildren(); pasar(); ojo.observe(sec);
  return () => { vivo = false; clearTimeout(reloj); clearTimeout(limpia); ojo.disconnect(); };
}
