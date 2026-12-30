/* Portada de Casa Lima: el look se arma solo. Las prendas entran volando, la tela se mueve al frenar y queda respirando;
   cada tanto cambia una prenda y el precio del conjunto se actualiza. La usa tienda.js, solo en la tienda de muestra. */
function vestir(caja, { looks, ruta, zona, precio, alCambiar, quieto }) {
  const ORDEN = ["abajo", "arriba", "calzado", "extra"], TELA = { arriba: 1, abajo: 0.62 }, FRANJA = 3, AIRE = 0.16;
  // De qué lado entra cada zona (en anchos de prenda) y con cuánto giro.
  const VIENE = { arriba: [-2.2, -0.9, -46], abajo: [2.4, 0.5, 40], calzado: [2.2, 1.1, 70], extra: [-2.2, 0.9, -80] };
  const puesto = {}, quedan = {}, vivas = new Set(), fotos = new Map();
  let u = 0, cx = 0, arriba = 0, t = 0, antes = 0, raf = 0, visible = false, turno = 0, proximo = 0, lentos = 0, cuadros = 0, seca = false, vivo = true;

  /** La foto sin el margen transparente que la rodea, para que las medidas sean las de la prenda. */
  function traer(id) {
    if (!fotos.has(id)) fotos.set(id, (async () => {
      const img = new Image(); img.src = ruta(id); await img.decode();
      const k = 120 / img.width, c = document.createElement("canvas"); c.width = 120; c.height = Math.round(img.height * k);
      const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(img, 0, 0, c.width, c.height);
      const d = g.getImageData(0, 0, c.width, c.height).data; let x0 = 120, x1 = 0, y0 = c.height, y1 = 0;
      for (let y = 0; y < c.height; y++) for (let x = 0; x < 120; x++) if (d[(y * 120 + x) * 4 + 3] > 60) { x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); }
      return { img, x: x0 / k, y: y0 / k, w: (x1 - x0) / k, h: (y1 - y0) / k };
    })());
    return fotos.get(id);
  }
  /** Tamaño y lugar de cada prenda, en anchos de remera. */
  function lugar(z, f, id) {
    const r = f.h / f.w;
    if (z === "arriba") { const w = Math.min(1, 1 / r); return { w, h: w * r, x: 0, y: 0, g: 0 }; }
    if (z === "abajo") { const corto = /bermuda/.test(id), h = corto ? 1.02 : r > 1.6 ? 1.44 : r > 1.3 ? 0.95 : 0.86, w = h / r; return { w, h, x: 0.02, y: 0.72, g: r > 1.6 ? 2 : 0 }; }
    if (z === "calzado") { const w = 0.66; return { w, h: w * r, x: 0.66, y: 2.1 - w * r, g: -9 }; }
    const w = r < 0.7 ? 0.5 : Math.min(0.52, 0.62 / r); return { w, h: w * r, x: -0.67, y: 1.2 - w * r / 2, g: -7 };
  }
  const medir = () => { const r = caja.getBoundingClientRect(); u = Math.min(r.height / 2.18, r.width / 1.94); cx = r.width / 2; arriba = (r.height - u * 2.16) / 2; };

  function crear(id, f, demora) {
    const z = zona(id), l = lugar(z, f, id), e = Math.min(2, devicePixelRatio || 1), tela = TELA[z] ?? 0;
    const el = document.createElement("div"), sombra = document.createElement("canvas"), cv = document.createElement("canvas");
    const w = l.w * u, h = l.h * u, m = tela ? w * AIRE : 0;
    el.className = "pieza"; el.dataset.p = z; el.style.cssText = `width:${w}px;height:${h}px;left:${cx + l.x * u - w / 2}px;top:${arriba + l.y * u}px`;
    // Sombra sobre la pared: la silueta desenfocada, dibujada una sola vez.
    const b = 22; sombra.width = (w + b * 4) / 2; sombra.height = (h + b * 4) / 2; sombra.style.cssText = `left:${-b * 2}px;top:${-b * 2}px;width:${w + b * 4}px;height:${h + b * 4}px`; sombra.className = "sombra";
    const s = sombra.getContext("2d"); s.shadowColor = "rgba(28,4,12,.85)"; s.shadowBlur = b / 2; s.shadowOffsetX = 5000; s.drawImage(f.img, f.x, f.y, f.w, f.h, b - 5000, b, w / 2, h / 2);
    cv.width = Math.round((w + m * 2) * e); cv.height = Math.round(h * e); cv.style.cssText = `left:${-m}px;top:0;width:${w + m * 2}px;height:${h}px`;
    el.append(sombra, cv); caja.append(el);
    const p = { id, z, f, el, sombra, cv, g: cv.getContext("2d"), w, h, m, e, tela, giro: l.g, nace: t + demora, sale: 0, dibujada: false };
    vivas.add(p); return p;
  }
  /** Tela: la prenda se dibuja en franjas; cuanto más lejos del cuello o la cintura, más se corre. La luz sigue a cada pliegue. */
  function pintar(p, golpe, viento) {
    const { g, f, e, w, h, m } = p, n = Math.ceil(h / FRANJA), alto = p.cv.height / n, sy = f.h / n;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, p.cv.width, p.cv.height);
    const corre = (v) => (golpe * v * v * 0.13 + Math.sin(v * 6.2 - t * 9) * Math.abs(golpe) * v * 0.045 + Math.sin(v * 4.4 - t * 2.1 + p.giro) * viento * v ** 1.3 * 0.02) * w * p.tela;
    const xs = Array.from({ length: n + 1 }, (_, i) => corre(i / n));
    for (let i = 0; i < n; i++) { const y = Math.round(i * alto), y2 = Math.round((i + 1) * alto); g.drawImage(f.img, f.x, f.y + i * sy, f.w, sy, (m + xs[i]) * e, y, w * e, y2 - y); }
    g.globalCompositeOperation = "source-atop";
    for (let i = 0; i < n; i++) { const d = (xs[i + 1] - xs[i]) / FRANJA, a = Math.min(0.34, Math.abs(d) * 1.5); if (a < 0.008) continue; const y = Math.round(i * alto), y2 = Math.round((i + 1) * alto); g.fillStyle = d > 0 ? `rgba(20,6,14,${a})` : `rgba(255,246,240,${a * 0.5})`; g.fillRect(0, y, p.cv.width, y2 - y); }
  }
  const resorte = (s) => Math.exp(-5.2 * s) * Math.cos(8.4 * s); // 1 al entrar, 0 en su lugar, con un vaivén chico al frenar
  function mover(p) {
    const s = t - p.nace, [vx, vy, vg] = VIENE[p.z];
    if (s < 0) { p.el.style.visibility = "hidden"; return; }
    p.el.style.visibility = "";
    const r = quieto ? 0 : resorte(s), q = p.sale ? Math.max(0, t - p.sale) : 0, k = q * q * 9;
    const fase = p.z.length * 1.7, calma = quieto ? 0 : Math.min(1, s / 1.6), blando = p.tela ? 0 : 1;
    const x = vx * r * u - vx * k * u * 0.8, y = vy * r * u - k * u * 0.25 + Math.sin(t * 1.15 + fase) * 5 * blando * calma;
    const g = p.giro + vg * r - vg * k * 0.5 + Math.sin(t * 0.9 + fase) * (blando ? 1.6 : 0.7) * calma;
    p.el.style.transform = `translate(${x.toFixed(2)}px,${y.toFixed(2)}px) rotate(${g.toFixed(3)}deg)`;
    p.sombra.style.transform = `translate(${10 + Math.abs(r) * 30}px,${18 + Math.abs(r) * 40}px)`; p.sombra.style.opacity = Math.max(0, 0.62 - Math.abs(r) * 0.6 - k);
    if (p.tela && !quieto && !seca) {
      const v = -Math.sign(vx) * (Math.exp(-2.6 * s) * Math.sin(8.4 * s + 0.5) * 2.1) + Math.sign(vx) * Math.min(1.6, k), racha = 0.75 + 0.55 * Math.sin(t * 0.7) ** 2;
      pintar(p, v, racha * calma);
    } else if (!p.dibujada) { p.dibujada = true; pintar(p, 0, 0); }
    if (q > 0.62) { p.el.remove(); vivas.delete(p); }
  }
  const sumar = () => alCambiar(ORDEN.map((z) => quedan[z]).filter(Boolean), ORDEN.reduce((s, z) => s + (quedan[z] ? precio(quedan[z]) : 0), 0));
  /** Cambia una sola prenda por vez: la nueva entra por donde entró la anterior, que se va para el otro lado. */
  async function cambiar() {
    const z = ["arriba", "abajo", "extra", "calzado"][turno % 4], i = Math.floor(turno / 4) + 1; turno++;
    let id; for (let j = 0; j < looks.length; j++) { const c = looks[(i + j) % looks.length].find((x) => zona(x) === z); if (c && c !== quedan[z]) { id = c; break; } }
    if (!id) { proximo = t + 0.1; return; }
    proximo = Infinity;
    const f = await traer(id).catch(() => null); if (!vivo) return;
    proximo = t + 2.3; if (!f) return;
    const vieja = puesto[z]; if (vieja) vieja.sale = t;
    puesto[z] = crear(id, f, 0.2); quedan[z] = id; sumar();
  }
  function cuadro(ahora) {
    raf = 0; if (!vivo || !visible) return;
    const dt = antes ? (ahora - antes) / 1000 : 0; antes = ahora; t += Math.min(0.05, dt);
    // Teléfono lento: la tela deja de moverse y quedan solo los desplazamientos, que no cuestan.
    if (dt && dt < 0.5 && cuadros < 90 && !seca) { lentos += dt; if (++cuadros === 90 && lentos / 90 > 0.034) { seca = true; for (const p of vivas) p.dibujada = false; } }
    for (const p of vivas) mover(p);
    if (t >= proximo && !document.querySelector("dialog[open]")) cambiar();
    raf = requestAnimationFrame(cuadro);
  }
  const seguir = () => { if (!raf && visible && vivo && !quieto) { antes = 0; raf = requestAnimationFrame(cuadro); } };
  const ojo = new IntersectionObserver(([e]) => { visible = e.isIntersecting; seguir(); }, { threshold: 0.12 });
  let ancho = 0;
  const rehacer = () => {
    const r = caja.getBoundingClientRect(); if (!r.width || Math.abs(r.width - ancho) < 2 || !Object.keys(puesto).length) return; ancho = r.width; medir();
    for (const p of vivas) p.el.remove(); vivas.clear();
    ORDEN.forEach(async (z) => { if (quedan[z]) { const f = await traer(quedan[z]); puesto[z] = crear(quedan[z], f, -9); mover(puesto[z]); } });
  };
  medir(); ancho = caja.getBoundingClientRect().width;
  Promise.all(looks[0].map((id) => traer(id).catch(() => null))).then((fs) => {
    if (!vivo) return;
    if (!u) medir();
    const demora = { abajo: 0.05, arriba: 0.24, calzado: 0.46, extra: 0.6 };
    looks[0].map((id, i) => [id, fs[i]]).filter(([, f]) => f).sort((a, b) => ORDEN.indexOf(zona(a[0])) - ORDEN.indexOf(zona(b[0]))).forEach(([id, f]) => { const z = zona(id); puesto[z] = crear(id, f, quieto ? 0 : demora[z]); quedan[z] = id; mover(puesto[z]); });
    sumar(); proximo = t + 3.4; caja.dataset.listo = ""; ojo.observe(caja); addEventListener("resize", rehacer);
    if (!navigator.connection?.saveData) looks.flat().forEach((id) => traer(id).catch(() => {}));
  });
  return () => { vivo = false; cancelAnimationFrame(raf); ojo.disconnect(); removeEventListener("resize", rehacer); };
}
