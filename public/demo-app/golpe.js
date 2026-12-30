/** Portada de Casa Ruta: se carga solo ahí. Entrada con productos que caen, golpean el piso, arrancan trozos de piso del color del fondo y salen rebotando. El último es el que queda. Todo sale de t, así un cuadro perdido no lo desarma. */
function caida(hero, caen, rocas) {
  const piso = hero.querySelector(".piso"), astro = hero.querySelector(".astro"), lienzos = [0, 1].map(() => Object.assign(document.createElement("canvas"), { className: "polvo" })), [x, f] = lienzos.map((l) => l.getContext("2d"));
  piso.after(lienzos[0]); hero.querySelector(".hero-texto").before(lienzos[1]); // uno detrás de los productos y otro delante
  const W = hero.clientWidth, H = hero.clientHeight, E = Math.min(devicePixelRatio, 1.5); lienzos.forEach((l, i) => { l.width = W * E; l.height = H * E; [x, f][i].scale(E, E); });
  const cx = piso.offsetLeft + piso.offsetWidth / 2, py = piso.offsetTop + piso.offsetHeight / 2, ancho = astro.offsetWidth, ay = astro.offsetTop + ancho / 2;
  astro.style.animation = piso.style.animation = "none";
  let s = 7; const azar = () => (s = (s * 16807) % 2147483647) / 2147483647;
  // Piedras ya dibujadas (golpe.webp): seis formas por veinte pasos de una vuelta. ALTO es el grosor de cada una respecto de su radio.
  const CELDA = 152, PASOS = 20, ALTO = [0.2, 0.3, 0.38, 0.38, 0.26, 0.32];
  const G = 7.5, golpe = (T, px, w, fuerza) => ({ T, px, w, fuerza,
    grietas: Array.from({ length: Math.round(7 * fuerza) + 2 }, (_, i) => { let a = ((i + azar() * 0.8) / (Math.round(7 * fuerza) + 2)) * 6.283, r = 0.1; const p = [[Math.cos(a) * r, Math.sin(a) * r]], largo = (0.3 + azar() * 0.45) * Math.min(1.25, fuerza); while (r < largo) { r += 0.035 + azar() * 0.05; a += (azar() - 0.5) * 0.42; p.push([Math.cos(a) * r, Math.sin(a) * r]); } return p; }),
    trozos: Array.from({ length: Math.round((fuerza > 1 ? 17 : 13) * fuerza) }, (_, i) => {
      const l = i % 2 ? 1 : -1, grande = i < 5 * fuerza, r = (grande ? 0.075 + azar() * 0.075 : 0.012 + azar() ** 2 * 0.05) * w, vy = grande ? 1 + azar() * 1.3 : 1.2 + azar() * 2.6, delante = azar() < 0.55, f1 = Math.floor(azar() * 6);
      return { x: l * (0.1 + azar() * 0.4) * w, vx: l * (grande ? 0.2 + azar() * 0.8 : 0.3 + azar() * 1.8) * w, vy, cae: (2 * vy) / G, z: (delante ? 0.015 + azar() * 0.1 : -0.01 - azar() * 0.07) * w, r, f: f1, vueltas: (grande ? 1 : 1 + Math.floor(azar() * 3)) * (azar() < 0.5 ? -1 : 1), delante, queda: [0, 1, 10, 19, 9][Math.floor(azar() * 5)] };
    }).sort((a, b) => a.z - b.z) });
  const piedra = (q, p, e, l) => {
    const e2 = e - p.cae, b = p.cae * 0.36, e3 = e2 - b, b2 = b * 0.4, alto = e2 < 0 ? p.vy * e - (G / 2) * e * e : e3 < 0 ? p.vy * 0.36 * e2 - (G / 2) * e2 * e2 : e3 < b2 ? p.vy * 0.144 * e3 - (G / 2) * e3 * e3 : 0;
    const total = p.cae + b + b2, m = Math.min(e, p.cae) + Math.min(Math.max(e2, 0), b) * 0.5 + Math.min(Math.max(e3, 0), b2) * 0.25, k = Math.min(1, e / total), px = q.px + p.x + p.vx * m, y = py + p.z;
    // sombra en el piso: chica y oscura al tocar, ancha y tenue en el aire
    const lejos = Math.min(1, alto * 1.6), rs = p.r * (0.95 + lejos * 0.8); x.save(); x.translate(px - p.r * 0.12 - alto * q.w * 0.12, y + p.r * 0.1); x.scale(1, 0.34); x.globalAlpha = 0.62 * (1 - lejos) ** 1.4; x.drawImage(mancha, -rs * 1.35, -rs * 1.35, rs * 2.7, rs * 2.7); x.restore();
    const cy = y - alto * q.w - p.r * ALTO[p.f] * 0.9, vuelta = p.vueltas * (1 - (1 - k) ** 1.5), paso = (((Math.round(vuelta * PASOS) + p.queda) % PASOS) + PASOS) % PASOS, d = p.r * 1.25;
    l.globalAlpha = 1; l.drawImage(rocas, paso * CELDA, p.f * CELDA, CELDA, CELDA, px - d, cy - d, d * 2, d * 2);
  };
  const tono = (c) => { const m = document.createElement("i"); m.style.cssText = `position:absolute;color:${c}`; hero.append(m); const v = getComputedStyle(m).color; m.remove(); return v; };
  const mancha = document.createElement("canvas"); { const k = mancha.getContext("2d"); mancha.width = mancha.height = 64; const g1 = k.createRadialGradient(32, 32, 0, 32, 32, 32); g1.addColorStop(0, "rgb(0 0 0/.95)"); g1.addColorStop(0.5, "rgb(0 0 0/.6)"); g1.addColorStop(1, "transparent"); k.fillStyle = g1; k.fillRect(0, 0, 64, 64); }
  const agrietar = (q, e) => {
    const o = q.fuerza > 1 ? 1 : 1 - Math.min(1, Math.max(0, (e - 0.7) / 0.6)); if (o <= 0) return; const k = Math.min(1, e / 0.07);
    x.save(); x.translate(q.px, py + q.w * 0.02); x.scale(1, 0.24); x.globalAlpha = o * 0.55; x.drawImage(mancha, -q.w * 0.3, -q.w * 0.3, q.w * 0.6, q.w * 0.6); x.lineJoin = "round";
    for (const [dy, tinta, op] of [[2.2, luzGrieta, 0.35], [0, "#02050d", 0.8]]) { x.strokeStyle = tinta; x.globalAlpha = o * op; for (const g1 of q.grietas) { const n1 = Math.max(2, Math.ceil(g1.length * k)); for (let i = 1; i < n1; i++) { x.lineWidth = Math.max(0.7, (1 - i / g1.length) * q.w * 0.022); x.beginPath(); x.moveTo(g1[i - 1][0] * q.w, g1[i - 1][1] * q.w + dy); x.lineTo(g1[i][0] * q.w, g1[i][1] * q.w + dy); x.stroke(); } } }
    x.restore();
  }, luzGrieta = tono("color-mix(in srgb,var(--luz) 80%,#fff)");
  const FIN = caen.length ? 1.95 : 0.5, piezas = caen.map((c, i) => ({ ...c, w: ancho * c.a, px: cx + c.x * ancho, T: 0.5 + i * 0.21 })), golpes = [...piezas.map((p) => golpe(p.T, p.px, p.w, 0.8)), golpe(FIN, cx, ancho * 0.72, 1.7)];
  const pie = (img, w) => (w * Math.min(1, img.naturalHeight / img.naturalWidth)) / 2 * 0.94;
  piezas.forEach((p) => { if (p.e) p.e.style.width = p.w + "px"; p.pie = p.e ? pie(p.e, p.w) : 0; });
  const apoyo = py - pie(astro.firstElementChild, ancho) * 1.0;
  const sombra = (px, w, k) => { if (k <= 0) return; x.save(); x.globalAlpha = k; x.translate(px, py); x.scale(1, 0.13); const q = x.createRadialGradient(0, 0, 0, 0, 0, w); q.addColorStop(0, "rgb(0 0 0/.7)"); q.addColorStop(1, "transparent"); x.fillStyle = q; x.beginPath(); x.arc(0, 0, w, 0, 7); x.fill(); x.restore(); };
  // Tres copias del título (roja, verde y azul) quedan escondidas detrás del blanco y asoman corridas en cada destello: golpe.css.
  const titulo = hero.querySelector(".golpeado"); if (titulo && !titulo.querySelector(".canal")) titulo.prepend(...["rojo", "verde", "azul"].map((k) => { const e = document.createElement("span"); e.className = `canal ${k}`; e.setAttribute("aria-hidden", "true"); e.append(...[...titulo.children].map((h) => h.cloneNode(true))); return e; }));
  // El título siente cada golpe: la letra salta más cuanto más cerca cayó, y con el último la palabra se parte en tres.
  const base = hero.getBoundingClientRect().left, letras = [...hero.querySelectorAll(".golpeado i")].map((e, i) => { const b = e.getBoundingClientRect(); return { e, x: b.left + b.width / 2 - base, h: b.height, f: Math.sin(i * 12.9 + 1) }; }), partes = [...hero.querySelectorAll(".parte")];
  // Los cortes siguen a la letra, no a un porcentaje fijo: uno parte la M y el otro va entre la E y la R.
  { const l = [...hero.querySelectorAll(".p1 i")], w = l[0]?.parentElement.offsetWidth, h1 = hero.querySelector(".golpeado"); if (w) { h1.style.setProperty("--a", ((l[2].offsetLeft - l[0].offsetLeft + l[2].offsetWidth / 2) / w) * 100 + "%"); h1.style.setProperty("--b", ((l[5].offsetLeft - l[0].offsetLeft) / w) * 100 + "%"); } }
  const quiebre = [[-0.012, -0.02, -1.6], [0.004, 0.035, 0.7], [0.012, 0.05, 2.6]];
  const temblar = (t) => {
    for (const l of letras) { let y = 0, g = 0; for (const q of golpes) { const e = t - q.T - Math.abs(l.x - q.px) / 2600; if (e <= 0 || e > 0.9) continue; const cerca = Math.exp(-(((l.x - q.px) / (W * 0.42)) ** 2)), a = (0.25 + 0.75 * cerca) * (q.fuerza > 1 ? 0.3 : 0.15), o = Math.exp(-e * 8.5) * Math.sin(e * 21); y -= a * o * l.h; g += a * o * 34 * l.f; } l.e.style.transform = y || g ? `translate3d(0,${y.toFixed(2)}px,0) rotate(${g.toFixed(2)}deg)` : ""; }
    const e = t - FIN - 0.03, k = e <= 0 ? 0 : 1 - Math.exp(-e * 11) * Math.cos(e * 24), h = partes[0]?.offsetHeight || 0; hero.querySelector(".golpeado")?.classList.toggle("roto", e > 0); partes.forEach((p, i) => { const [px, y, g] = quiebre[i % 3]; p.style.transform = `translate3d(${(px * k * h).toFixed(2)}px,${(y * k * h).toFixed(2)}px,0) rotate(${(g * k).toFixed(2)}deg)`; });
  };
  const cuadro = (t) => {
    temblar(t);
    x.clearRect(0, 0, W, H); f.clearRect(0, 0, W, H);
    for (const q of golpes) if (t >= q.T) agrietar(q, t - q.T);
    for (const p of piezas) {
      if (!p.e) continue;
      const a = t - p.T, C = 0.5; let y, px = p.px, giro, o = 1; const suelo = py - p.pie;
      if (a < 0) { const k = Math.max(0, 1 + a / C); y = suelo - (suelo + p.w) * (1 - k * k); giro = p.g * (1 - k); sombra(px, p.w * 0.5, k ** 3 * 0.8); }
      else { px += p.s * a * W * 1.15; y = suelo - 2.3 * p.w * a + 4.6 * p.w * a * a; giro = p.s * a * 260; o = 1 - Math.max(0, (a - 0.22) / 0.26); sombra(px, p.w * 0.45, 0.5 * Math.max(0, 1 - a * 4)); }
      p.e.style.visibility = a > -C && o > 0 ? "visible" : "hidden"; p.e.style.opacity = Math.max(0, o);
      const ap = Math.max(0, 1 - Math.abs(a) / 0.07) * 0.1; p.e.style.transform = `translate3d(${(px - p.w / 2).toFixed(1)}px,${(y - p.w / 2).toFixed(1)}px,0) rotate(${giro.toFixed(1)}deg) scale(${1 + ap},${1 - ap})`;
    }
    // El que queda: cae derecho, golpea, se comprime apenas y sube a flotar.
    const a = t - FIN; let dy, giro, ap = 0, som;
    if (a < 0) { const k = Math.max(0, 1 + a / 0.45); dy = apoyo - ay - (apoyo + ancho) * (1 - k * k); giro = 14 - 38 * (1 - k); som = k ** 3; }
    else { const k = Math.min(1, Math.max(0, a - 0.14) / 0.85), q = 1 - (1 - k) ** 3; ap = Math.exp(-a * 16) * Math.cos(a * 34) * 0.1; dy = (apoyo - ay) * (1 - q); giro = 14 * (1 - q); som = 1; }
    astro.style.visibility = a > -0.45 ? "visible" : "hidden"; astro.style.transform = `translate3d(0,${dy.toFixed(1)}px,0) rotate(${giro.toFixed(2)}deg) scale(${1 + ap},${1 - ap})`; piso.style.opacity = som;
    for (const q of golpes) { const e = t - q.T; if (e >= 0) for (const p of q.trozos) piedra(q, p, e, p.delante ? f : x); }
    x.globalAlpha = f.globalAlpha = 1;
  };
  const fin = () => { caen.forEach((c) => c.e?.remove()); astro.style.transform = astro.style.visibility = piso.style.opacity = ""; };
  return { cuadro, dura: FIN + 1.5, fin, borrar: () => { fin(); lienzos.forEach((l) => l.remove()); } };
}

/** Después del golpe, para siempre: el producto flota, su sombra respira y unas piedras chicas suben con él. Es solo CSS y se detiene fuera de la pantalla. */
// Piedras: posición y tamaño en % del producto, forma, paso, segundos del vaivén y si va detrás.
const SUELTAS = [[-4, 74, 10, 1, 0, 5.2, 0], [20, 84, 6, 4, 19, 4.3, 0], [42, 80, 8, 2, 1, 6.1, 0], [68, 76, 5, 5, 10, 4.7, 0], [92, 71, 10, 3, 1, 5.7, 0], [9, 33, 5, 2, 9, 6.6, 1], [50, 10, 4, 5, 1, 5, 1], [91, 40, 4, 4, 0, 4.5, 1]];
function flotar(hero) {
  const astro = hero.querySelector(".astro"), foto = astro.querySelector("img");
  SUELTAS.forEach(([x, y, a, forma, paso, s, detras], i) => {
    const e = document.createElement("i"); e.className = "suelta-roca";
    e.style.cssText = `left:${x}%;top:${y}%;width:${a}%;background-image:url(${hero.dataset.rocas});background-position:${(paso / 19) * 100}% ${forma * 20}%;--s:${s}s;--d:${i * 0.09}s;--g:${i % 2 ? 9 : -9}deg`;
    if (detras) foto.before(e); else foto.after(e);
  });
  hero.classList.add("flota");
}

(async () => {
  const hero = document.querySelector(".hero[data-caen]"); if (!hero) return;
  const datos = JSON.parse(hero.dataset.caen), carga = (src) => { const i = new Image(); i.src = src; return i.decode().then(() => i); };
  const rocas = await carga(hero.dataset.rocas).catch(() => null); if (!rocas) return; // sin piedras queda la entrada simple del CSS
  const quieto = matchMedia("(prefers-reduced-motion:reduce)").matches; let vista = quieto; try { vista ||= !!sessionStorage.golpe; sessionStorage.golpe = 1; } catch {}
  let ancho = hero.clientWidth, c, id;
  const posar = () => { c.fin(); if (!quieto) flotar(hero); }, limpiar = () => { c?.borrar(); hero.classList.remove("flota"); hero.querySelectorAll(".suelta-roca").forEach((e) => e.remove()); };
  new IntersectionObserver(([e]) => hero.classList.toggle("lejos", !e.isIntersecting)).observe(hero);
  const quieta = () => { cancelAnimationFrame(id); limpiar(); c = caida(hero, datos, rocas); c.cuadro(c.dura); posar(); };
  const correr = (caen) => {
    limpiar(); c = caida(hero, caen, rocas); let t0, n = 0;
    const paso = (ahora) => {
      t0 ??= ahora; const t = (ahora - t0) / 1000; n++;
      if (caen.length && t > 0.4 && t / n > 0.045 && t < 1) return correr([]); // el teléfono no llega: entra solo el último
      c.cuadro(Math.min(t, c.dura)); if (t < c.dura) id = requestAnimationFrame(paso); else posar();
    };
    c.cuadro(0); id = requestAnimationFrame(paso);
  };
  addEventListener("resize", () => { if (hero.clientWidth !== ancho) { ancho = hero.clientWidth; quieta(); } });
  await Promise.race([document.fonts.load("20px G"), new Promise((r) => setTimeout(r, 600))]).catch(() => {});
  if (vista) return quieta();
  // Si las fotos no llegan en un segundo, no se hace esperar a nadie: entra solo el último.
  const fotos = await Promise.race([Promise.all(datos.map((d) => carga(d.foto))).catch(() => []), new Promise((r) => setTimeout(r, 1000, []))]);
  await hero.querySelector(".astro img").decode().catch(() => {});
  correr(fotos.map((e, i) => { e.className = "caen-uno"; e.alt = ""; hero.querySelector(".hero-texto").before(e); return { ...datos[i], e }; }));
})();
