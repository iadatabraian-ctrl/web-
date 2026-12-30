/* Portada de Casa Lima. Una seda del color de la tienda tapa todo, se tira de golpe y aparece el conjunto; de fondo queda
   otra seda moviéndose. Cada tanto un paño cruza la pantalla y, al pasar, el conjunto es otro. La usa tienda.js solo en la muestra. */

/** Seda dibujada con la placa de video en baja resolución: los pliegues son suaves y no se nota. Sin WebGL devuelve null. */
function seda(cv, frente) {
  const gl = cv.getContext("webgl", { alpha: true, antialias: false, powerPreference: "low-power" }); if (!gl) return null;
  const V = "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";
  const F = `precision highp float;uniform vec2 R;uniform float t,A,B,am,fr;
const vec2 D=vec2(.42,.9075);
float tela(vec2 q){float a=sin(q.x*3.6+1.25*sin(q.y*1.15+t*.42)+t*.5),b=sin(q.x*7.4-q.y*1.3+1.9*a-t*.62),c=sin(q.x*15.+q.y*2.1+2.4*b+t*.35);return a*.5+b*.21*am+c*.05*am;}
void main(){vec2 p=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y)/R.x;float s=dot(p,D),n=dot(p,vec2(D.y,-D.x));
float o=.045*sin(n*6.5+t*7.)+.022*sin(n*15.-t*9.);float bb=s-B-o,aa=A+o*.8-s;
vec2 q=vec2(n,s-B*.8*fr);if(fr>.5){float c=exp(-max(bb,0.)*5.);q.x+=.12*c*sin(q.x*9.+t*5.);}
if(R.x>R.y)q*=1.9;float h=tela(q),e=.012;vec3 N=normalize(vec3((h-tela(q+vec2(e,0)))/e*.23,(h-tela(q+vec2(0,e)))/e*.23,1.));
vec3 L=normalize(vec3(-.45,.5,.72));float dif=max(dot(N,L),0.),sp=pow(max(dot(N,normalize(L+vec3(0,0,1))),0.),fr>.5?26.:34.);
vec3 base=mix(vec3(.396,.11,.188),vec3(.52,.135,.245),fr);
vec3 col=base*(.30+dif*mix(.92,.84,fr))+vec3(.9,.62,.66)*sp*mix(.16,.27,fr);
if(fr<.5){vec2 u=p-vec2(R.x>R.y?.71:.5,R.x>R.y?.24:.62);col*=mix(1.12,.5,smoothstep(.15,1.25,length(u*vec2(1.,.8))));gl_FragColor=vec4(col,1.);return;}
float d=min(aa,bb),al=smoothstep(0.,.006,d);col*=mix(.55,1.,smoothstep(0.,.05,d));
float som=(1.-al)*.5*smoothstep(-.13,0.,d);gl_FragColor=vec4(col*al,al+som);}`;
  const pr = gl.createProgram();
  for (const [k, s] of [[gl.VERTEX_SHADER, V], [gl.FRAGMENT_SHADER, F]]) { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(pr, o); }
  gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
  gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, "a"); gl.vertexAttribPointer(gl.getAttribLocation(pr, "a"), 2, gl.FLOAT, false, 0, 0);
  const u = Object.fromEntries(["R", "t", "A", "B", "am", "fr"].map((n) => [n, gl.getUniformLocation(pr, n)]));
  return {
    medir() { const r = cv.parentElement.getBoundingClientRect(), k = Math.min(1, Math.sqrt((frente ? 80000 : 32000) / (r.width * r.height))); cv.width = Math.round(r.width * k); cv.height = Math.round(r.height * k); gl.viewport(0, 0, cv.width, cv.height); },
    pintar(t, a = 9, b = -9, am = 1) { gl.uniform2f(u.R, cv.width, cv.height); gl.uniform1f(u.t, t); gl.uniform1f(u.A, a); gl.uniform1f(u.B, b); gl.uniform1f(u.am, am); gl.uniform1f(u.fr, frente ? 1 : 0); gl.drawArrays(gl.TRIANGLES, 0, 3); },
    soltar() { gl.getExtension("WEBGL_lose_context")?.loseContext(); },
  };
}

function vestir(caja, { looks, ruta, zona, precio, alCambiar, quieto, estreno }) {
  const ORDEN = ["abajo", "arriba", "calzado", "extra"], TELA = { arriba: 1, abajo: 0.62 }, FRANJA = 2, AIRE = 0.16, DIR = [0.42, 0.9075];
  const TAPA = 0.62, TIRA = 0.85, CADA = 4.6; // cuánto tarda el paño en tapar, en destapar, y cada cuánto pasa
  const hero = caja.parentElement, fondo = hero.querySelector(".seda"), pano = hero.querySelector(".pano");
  const atras = seda(fondo, false), delante = quieto ? null : seda(pano, true);
  let piezas = [], fotos = new Map(), u = 0, cx = 0, arriba = 0, t = 0, antes = 0, raf = 0, visible = false, n = 0, largo = 0, lentos = 0, cuadros = 0, seca = false, vivo = true, listo = false, par = false;
  let pase = null, proximo = Infinity; // pase: { tapa: desde cuándo tapa, tira: desde cuándo destapa }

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

  function crear(id, f) {
    const z = zona(id), l = lugar(z, f, id), e = Math.min(2, devicePixelRatio || 1), tela = TELA[z] ?? 0;
    const el = document.createElement("div"), sombra = document.createElement("canvas"), cv = document.createElement("canvas");
    const w = l.w * u, h = l.h * u, m = tela ? w * AIRE : 0;
    el.className = "pieza"; el.dataset.p = z; el.style.cssText = `width:${w}px;height:${h}px;left:${cx + l.x * u - w / 2}px;top:${arriba + l.y * u}px`;
    // Sombra sobre la pared: la silueta desenfocada, dibujada una sola vez.
    const b = 22; sombra.width = (w + b * 4) / 2; sombra.height = (h + b * 4) / 2; sombra.style.cssText = `left:${-b * 2}px;top:${-b * 2}px;width:${w + b * 4}px;height:${h + b * 4}px`; sombra.className = "sombra";
    const s = sombra.getContext("2d"); s.shadowColor = "rgba(28,4,12,.85)"; s.shadowBlur = b / 2; s.shadowOffsetX = 5000; s.drawImage(f.img, f.x, f.y, f.w, f.h, b - 5000, b, w / 2, h / 2);
    cv.width = Math.round((w + m * 2) * e); cv.height = Math.round(h * e); cv.style.cssText = `left:${-m}px;top:0;width:${w + m * 2}px;height:${h}px`;
    el.append(sombra, cv); caja.append(el);
    const p = { id, z, f, el, sombra, cv, g: cv.getContext("2d"), w, h, m, e, tela, giro: l.g, nace: -9, dibujada: false };
    p.sombra.style.transform = "translate(12px,20px)"; return p;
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
  /** Cuando el borde del paño pasa por una prenda, la arrastra un poco y la prenda vuelve a su lugar con un vaivén. */
  function mover(p) {
    const s = t - p.nace, r = quieto || s < 0 ? 0 : Math.exp(-3.4 * s) * Math.sin(8.2 * s), calma = quieto ? 0 : 1, fase = p.z.length * 1.7, blando = !p.tela;
    const x = r * DIR[0] * u * (blando ? 0.34 : 0.2), y = r * DIR[1] * u * (blando ? 0.2 : 0.09) + Math.sin(t * 1.15 + fase) * 5 * blando * calma;
    const g = p.giro + r * (p.z === "extra" ? 34 : blando ? 20 : -8) + Math.sin(t * 0.9 + fase) * (blando ? 1.6 : 0.7) * calma;
    p.el.style.transform = `translate(${x.toFixed(2)}px,${y.toFixed(2)}px) rotate(${g.toFixed(3)}deg)`;
    if (p.tela && !quieto && !seca) pintar(p, r * 2.6, 0.75 + 0.55 * Math.sin(t * 0.7) ** 2);
    else if (!p.dibujada) { p.dibujada = true; pintar(p, 0, 0); }
  }
  /** Pone un conjunto entero; las fotos ya están cargadas. */
  async function poner(k) {
    const ids = looks[k], fs = await Promise.all(ids.map((id) => traer(id).catch(() => null))); if (!vivo) return false;
    return () => {
      n = k; piezas.forEach((p) => p.el.remove());
      piezas = ids.map((id, i) => fs[i] && crear(id, fs[i])).filter(Boolean); piezas.forEach(mover);
      alCambiar([...ids], ids.reduce((s, id) => s + precio(id), 0));
    };
  }
  const curva = (q) => { const x = Math.max(0, Math.min(1, q)); return x * x * (3 - 2 * x) * 0.55 + x ** 3 * 0.45; };
  const borde = (desde, dura) => -0.25 + (largo + 0.5) * curva((t - desde) / dura);
  /** Le avisa a cada prenda en qué momento la suelta el paño. */
  function soltar() { const r = hero.getBoundingClientRect(); piezas.forEach((p) => { const q = p.el.getBoundingClientRect(), s = ((q.left + q.width / 2 - r.left) * DIR[0] + (q.top + q.height * 0.4 - r.top) * DIR[1]) / r.width; let k = 0; while (k < 1 && -0.25 + (largo + 0.5) * curva(k) < s) k += 0.02; p.nace = pase.tira + k * TIRA; }); }
  function pasar() {
    if (!pase) return;
    const a = pase.tapa === null ? 9 : borde(pase.tapa, TAPA), b = pase.tira === null ? -9 : borde(pase.tira, TIRA);
    if (pase.poner && pase.tapa !== null && t >= pase.tapa + TAPA) { pase.poner(); pase.poner = null; pase.tira = t + 0.06; soltar(); }
    if (pase.tira !== null && t > pase.tira + TIRA) { pase = null; pano.hidden = true; hero.classList.remove("tapada"); proximo = t + CADA; return; }
    delante.pintar(t, a, b, 1.35);
  }
  async function cambiar() {
    proximo = Infinity; const f = await poner((n + 1) % looks.length); if (!f) return;
    if (!delante) { f(); proximo = t + CADA; return; }
    pase = { tapa: t, tira: null, poner: f }; pano.hidden = false;
  }
  function cuadro(ahora) {
    raf = 0; if (!vivo || !visible) return;
    const dt = antes ? (ahora - antes) / 1000 : 0; antes = ahora; t += Math.min(0.05, dt);
    // Teléfono lento: la seda de fondo y la tela de las prendas quedan quietas.
    if (listo && dt && dt < 0.5 && cuadros < 90 && !seca) { lentos += dt; if (++cuadros === 90 && lentos / 90 > 0.034) seca = true; }
    if (!seca && (par = !par)) atras?.pintar(t); // el fondo va lento: alcanza con un cuadro de cada dos
    pasar(); piezas.forEach(mover);
    if (t >= proximo && looks.length > 1 && !document.querySelector("dialog[open]")) cambiar();
    raf = requestAnimationFrame(cuadro);
  }
  const seguir = () => { if (!raf && visible && vivo && !quieto) { antes = 0; raf = requestAnimationFrame(cuadro); } };
  const ojo = new IntersectionObserver(([e]) => { visible = e.isIntersecting; seguir(); }, { threshold: 0.12 });
  let ancho = 0;
  const encuadrar = () => { medir(); const r = hero.getBoundingClientRect(); ancho = r.width; largo = DIR[0] + (r.height / r.width) * DIR[1]; atras?.medir(); delante?.medir(); atras?.pintar(t); };
  const rehacer = async () => { if (Math.abs(hero.getBoundingClientRect().width - ancho) < 2 || !listo) return; encuadrar(); (await poner(n))?.(); };

  encuadrar(); fondo.hidden = !atras;
  if (delante && estreno) { pase = { tapa: null, tira: null }; pano.hidden = false; delante.pintar(0, 9, -9, 1.35); }
  ojo.observe(hero); addEventListener("resize", rehacer);
  poner(0).then((f) => {
    if (!f) return; f(); listo = true; caja.dataset.listo = "";
    if (pase) { pase.tira = Math.max(t + 0.1, 0.55); soltar(); } else proximo = t + CADA;
    if (!navigator.connection?.saveData) looks.flat().forEach((id) => traer(id).catch(() => {}));
  });
  return () => { vivo = false; cancelAnimationFrame(raf); ojo.disconnect(); removeEventListener("resize", rehacer); atras?.soltar(); delante?.soltar(); };
}
