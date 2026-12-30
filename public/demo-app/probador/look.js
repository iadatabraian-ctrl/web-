/* Portada de Casa Lima: el perchero. Un caño cae y frena en seco, entran las perchas de un tirón, chocan y una queda al frente
   con su precio. Después no paran: se hamacan solas, con el dedo, y cada tanto otro tirón trae el conjunto siguiente.
   Cada percha es un péndulo; la tela sigue a la percha con atraso. La usa tienda.js solo en la muestra. */
function vestir(caja, { looks, ruta, zona, precio, alCambiar, quieto, estreno }) {
  const hero = caja.parentElement, lienzo = hero.querySelector(".ropero"), vuelo = hero.querySelector(".vuelan"), lema = hero.querySelector(".lema"), g2 = vuelo.getContext("2d");
  const CADA = 4.4, OMEGA = 5.1, TIRON = 0.62, azar = (n) => { const x = Math.sin(n * 127.1 + 9.7) * 43758.5453; return x - Math.floor(x); }, topar = (x, a, b) => Math.max(a, Math.min(b, x));
  const V = `precision highp float;attribute vec2 a;uniform vec2 R,H,P,S;uniform float th,be,ph,pl,es,t,L,am;varying vec2 uv;varying float luz,sy;
void main(){vec2 q=P+vec2((a.x-.5)*S.x,a.y*S.y);float v=clamp(q.y/L,0.,1.4),f=ph+pl*v,n=q.x/S.x;
float o=sin(n*7.+v*5.-t*2.3)*.5+sin(n*13.-v*9.+t*3.1)*.3;
q.x+=(be*v*v*.55+sin(v*8.-t*9.)*am*v*.05)*L;q.y-=abs(be)*v*v*L*.08;
float z=q.x*sin(f)+o*v*S.x*.05*(.25+am*2.);q.x*=cos(f);
q=vec2(q.x*cos(th)-q.y*sin(th),q.x*sin(th)+q.y*cos(th))*es;float k=1./(1.+z*es/1100.);
luz=sin(f)*.55+(cos(n*7.+v*5.-t*2.3)*.09+be*sin(v*9.-t*9.)*.5)*v;uv=a;vec2 s=H+q*k;sy=s.y/R.y;gl_Position=vec4(s.x/R.x*2.-1.,1.-s.y/R.y*2.,0.,1.);}`;
  const F = `precision highp float;varying vec2 uv;varying float luz,sy;uniform sampler2D J;uniform float modo,foco,t;uniform vec2 B;
void main(){if(modo>2.5){float f=1.-abs(uv.x*2.-1.);gl_FragColor=vec4(mix(vec3(.38,.14,.20),vec3(.95,.86,.80),foco),1.)*f;return;}if(modo>1.5){float y=uv.y*2.-1.,n=sqrt(max(0.,1.-y*y)),e=.13+.85*pow(max(0.,1.-abs(y+.42)*2.6),1.6)+.30*pow(max(0.,1.-abs(y-.62)*3.6),2.);
e*=.62+.38*sin(uv.x*9.+1.2)+.22*exp(-pow((uv.x-.5)*5.,2.))*2.;gl_FragColor=vec4(mix(vec3(.50,.36,.40),vec3(1.,.98,.97),clamp(e,0.,1.))*(.45+.55*n)*min(e+.62,1.12),1.);return;}
if(modo>.5){float s=texture2D(J,uv,B.x>9.?2.6:4.).a;vec2 b=smoothstep(vec2(0.),vec2(.07),uv)*smoothstep(vec2(0.),vec2(.07),1.-uv);s*=b.x*b.y;gl_FragColor=vec4(vec3(.10,.008,.03)*s*foco,s*foco);return;}
vec4 c=texture2D(J,uv,-.4);float l=mix(.42,1.06,foco)*(1.+clamp(luz*1.1,-.5,.10));c.rgb*=l*mix(vec3(1.,.62,.70),vec3(1.),foco)*mix(1.,.55,smoothstep(B.x,B.y,sy));gl_FragColor=c;}`;
  const gl = lienzo.getContext("webgl", { alpha: true, antialias: false, powerPreference: "low-power" }); let u = null;
  const NX = 10, NY = 22, tri = [];
  if (gl) {
    const pr = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, V], [gl.FRAGMENT_SHADER, F]]) { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(o)); gl.attachShader(pr, o); }
    gl.linkProgram(pr);
    if (gl.getProgramParameter(pr, gl.LINK_STATUS)) {
      gl.useProgram(pr); for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) { const p = (i, j) => [(x + i) / NX, (y + j) / NY]; tri.push(...p(0, 0), ...p(1, 0), ...p(0, 1), ...p(1, 0), ...p(1, 1), ...p(0, 1)); }
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(tri), gl.STATIC_DRAW); const a = gl.getAttribLocation(pr, "a"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      u = Object.fromEntries(["R", "H", "P", "S", "th", "be", "ph", "pl", "es", "t", "L", "am", "modo", "foco", "B"].map((n) => [n, gl.getUniformLocation(pr, n)]));
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    }
  }
  const textura = (c) => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return x; };
  const MARGEN = 0.1, fotos = new Map(); // aire alrededor de cada foto, para que la sombra pueda desenfocarse
  /** La foto sin su margen transparente, en un cuadrado o rectángulo que la placa de video puede achicar bien. */
  function traer(id) {
    if (!fotos.has(id)) fotos.set(id, (async () => {
      const img = new Image(); img.src = ruta(id); await img.decode();
      const k = 120 / img.width, c = document.createElement("canvas"); c.width = 120; c.height = Math.round(img.height * k); const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(img, 0, 0, c.width, c.height);
      const d = g.getImageData(0, 0, c.width, c.height).data; let x0 = 120, x1 = 0, y0 = c.height, y1 = 0;
      for (let y = 0; y < c.height; y++) for (let x = 0; x < 120; x++) if (d[(y * 120 + x) * 4 + 3] > 60) { x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); }
      const w = (x1 - x0) / k, h = (y1 - y0) / k, o = document.createElement("canvas"), W = o.width = /arriba|abajo/.test(zona(id)) ? 512 : 256, A = o.height = zona(id) === "abajo" ? 1024 : W, m = 1 + 2 * MARGEN;
      const q = o.getContext("2d"); q.imageSmoothingQuality = "high"; q.drawImage(img, x0 / k, y0 / k, w, h, W * MARGEN / m, A * MARGEN / m, W / m, A / m); return { x: textura(o), r: h / w };
    })());
    return fotos.get(id);
  }
  /** La percha: gancho cromado y hombros de madera. */
  function percha() {
    const c = document.createElement("canvas"); c.width = c.height = 512; const g = c.getContext("2d"), m = 256; g.lineCap = g.lineJoin = "round";
    const gancho = (w, s, d = 0) => { g.lineWidth = w; g.strokeStyle = s; g.beginPath(); g.moveTo(m + d, 208); g.lineTo(m + d, 150); g.quadraticCurveTo(m + d, 122, m + 22 + d, 106); g.arc(m + d, 78, 34, 0.72, -2.9, true); g.stroke(); };
    gancho(13, "#5c4a4c"); gancho(9, "#d9cfcd"); gancho(3.5, "#fff", -1.5);
    const cuerpo = () => { g.beginPath(); g.moveTo(m, 196); g.bezierCurveTo(m + 40, 200, m + 150, 240, m + 226, 300); g.quadraticCurveTo(m + 240, 318, m + 216, 318); g.bezierCurveTo(m + 150, 272, m + 60, 240, m, 238); g.bezierCurveTo(m - 60, 240, m - 150, 272, m - 216, 318); g.quadraticCurveTo(m - 240, 318, m - 226, 300); g.bezierCurveTo(m - 150, 240, m - 40, 200, m, 196); g.closePath(); };
    const l = g.createLinearGradient(0, 196, 0, 320); l.addColorStop(0, "#e9bd8a"); l.addColorStop(0.5, "#b87b45"); l.addColorStop(1, "#7a4722"); cuerpo(); g.fillStyle = l; g.fill(); g.lineWidth = 2; g.strokeStyle = "rgba(255,232,200,.55)"; g.stroke(); return textura(c);
  }

  let tope = 2; // baja si el teléfono no llega
  let W = 0, A = 0, U = 0, L = 0, cx = 0, riel = 0, paso = 0, dpr = 1, corte = [0.6, 0.95], tPercha = null, blanca = null;
  function medir() {
    const r = hero.getBoundingClientRect(), grande = r.width >= 760; W = r.width; A = r.height; dpr = Math.min(grande ? 1.5 : 1.75, devicePixelRatio || 1, tope);
    U = grande ? Math.min(A * 0.33, W * 0.21) : Math.min(W * 0.58, A * 0.31); L = U * 2.45; cx = grande ? W * 0.71 : W / 2; riel = grande ? 92 : 88; paso = U * (grande ? 1.02 : 1.06); corte = grande ? [0.9, 1.5] : [0.56, 0.86];
    for (const c of [lienzo, vuelo]) { const e = c === vuelo ? Math.min(1.5, dpr) : dpr; c.width = Math.round(W * e); c.height = Math.round(A * e); } gl.viewport(0, 0, lienzo.width, lienzo.height);
  }
  /** Tamaño y lugar de cada prenda colgada del gancho, en anchos de remera. */
  function lugar(z, r, id) {
    if (z === "arriba") { const w = Math.min(1, 1.04 / r); return [w, w * r, 0, 0.3]; }
    const h = /bermuda/.test(id) ? 1.02 : r > 1.6 ? 1.46 : r > 1.3 ? 0.95 : 0.86; return [h / r, h, 0.01, 1.0];
  }

  let t = 0, antes = 0, raf = 0, visible = false, vivo = true, listo = false, X = 0, Xv = 0, al = 0, n = 0, cano = -1.2, canoV = 0, cayo = false, freno = false, viaje = null, proximo = Infinity, lentos = 0, cuadros = 0;
  const perchas = new Map(), cosas = [];
  const estado = (j) => { if (!perchas.has(j)) perchas.set(j, { a: 0, v: 0, b: 0, bv: 0, f: 0, fv: 0, c: [0, 0], cv: [0, 0], m: 0.78 + 0.44 * azar(j + 0.5), r: azar(j) * 6.28 }); return perchas.get(j); };
  const conj = (j) => looks[((j % looks.length) + looks.length) % looks.length];

  function sacudir(k) {
    if (quieto) return; const s = [[0, 0], [k * 0.4, k], [-k * 0.5, -k * 0.6], [k * 0.3, k * 0.35], [-k * 0.15, -k * 0.2], [0, 0]].map(([x, y]) => ({ transform: `translate(${x}px,${y}px)` }));
    lienzo.animate(s.map((q) => ({ transform: q.transform.replace(/\([^,]+/, "(0") })), { duration: 380, easing: "ease-out" }); lema.animate(s.map((q, i) => (i ? { transform: q.transform + ` rotate(${[0, -0.5, 0.35, -0.2, 0.1, 0][i] * k / 10}deg)` } : q)), { duration: 460, easing: "ease-out" });
  }
  /** Botones, ganchitos e hilos que saltan; los que vienen hacia la cámara crecen y se van de foco. */
  function saltar(cuantos, x, y, ancho, k) {
    for (let i = 0; i < cuantos; i++) { const s = cosas.length * 7.3 + i * 3.1 + t * 11, a = azar(s) * 6.28; cosas.push({ x: x + (azar(s + 1) - 0.5) * ancho, y, z: 0, vx: Math.cos(a) * (90 + 330 * azar(s + 2)) * k, vy: (-120 - 420 * azar(s + 3)) * k, vz: i % 4 ? 0.1 + azar(s + 4) * 0.7 : 1.3 + azar(s + 4) * 1.3, g: a, w: (azar(s + 5) - 0.5) * 16, q: azar(s + 6) * 6, qv: 5 + azar(s + 7) * 9, r: 4 + azar(s + 8) * 5, tipo: i % 5 === 4 ? 1 : i % 5 === 3 ? 2 : 0, color: ["#f6ecdf", "#d8a24e", "#c23a58", "#f6ecdf", "#2b3350"][Math.floor(azar(s + 9) * 5)] }); }
  }
  function dibujarCosas(dt) {
    const e = vuelo.width / W; g2.setTransform(e, 0, 0, e, 0, 0); g2.clearRect(0, 0, W, A);
    for (let i = cosas.length - 1; i >= 0; i--) {
      const o = cosas[i]; o.vy += 1150 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; o.g += o.w * dt; o.q += o.qv * dt; const k = 1 / Math.max(0.16, 1 - o.z * 0.62), x = W / 2 + (o.x - W / 2) * k, y = A * 0.4 + (o.y - A * 0.4) * k; if (y > A + 90 || k > 6) { cosas.splice(i, 1); continue; }
      const r = o.r * k; g2.save(); g2.translate(x, y); g2.rotate(o.g); g2.globalAlpha = k > 2.6 ? Math.max(0, 1 - (k - 2.6) / 3.2) * 0.9 : 1;
      if (o.tipo === 1) { g2.strokeStyle = o.color; g2.lineWidth = Math.max(1, 1.2 * k); g2.beginPath(); g2.moveTo(-r * 2.4, 0); g2.bezierCurveTo(-r, -r * 2 * Math.sin(o.q), r, r * 2 * Math.sin(o.q), r * 2.4, 0); g2.stroke(); }
      else if (o.tipo === 2) { g2.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(o.q))); g2.strokeStyle = "#efe6e2"; g2.lineWidth = Math.max(1.4, 1.7 * k); g2.lineCap = "round"; g2.beginPath(); g2.arc(0, -r * 0.7, r * 0.55, 0.6, -2.9, true); g2.moveTo(0, -r * 0.15); g2.lineTo(-r * 1.6, r * 0.8); g2.lineTo(r * 1.6, r * 0.8); g2.closePath(); g2.stroke(); }
      else { const c = Math.cos(o.q), s = Math.max(0.16, Math.abs(c)); g2.scale(1, s); g2.fillStyle = "rgba(24,4,10,.55)"; g2.beginPath(); g2.arc(0, r * 0.2 / s, r, 0, 7); g2.fill(); g2.fillStyle = o.color; g2.beginPath(); g2.arc(0, 0, r, 0, 7); g2.fill(); g2.strokeStyle = c > 0 ? "rgba(255,255,255,.6)" : "rgba(0,0,0,.28)"; g2.lineWidth = r * 0.16; g2.beginPath(); g2.arc(0, 0, r * 0.74, 0, 7); g2.stroke(); g2.fillStyle = "rgba(30,6,14,.75)"; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { g2.beginPath(); g2.arc(a * r * 0.24, b * r * 0.24, r * 0.11, 0, 7); g2.fill(); } }
      g2.restore();
    }
  }

  /** El tirón: toma envión hacia atrás, acelera y frena en seco. */
  const tirar = (q) => (q < 0.2 ? -0.07 * Math.sin((q / 0.2) * Math.PI / 2) : -0.07 + 1.07 * ((q - 0.2) / 0.8) ** 2.1);
  function llegar(fuerte) {
    empezo = true; n = ((al % looks.length) + looks.length) % looks.length; const ids = conj(al); alCambiar([...ids], ids.reduce((s, id) => s + precio(id), 0));
    canoV += fuerte ? 5.5 : 2.6; sacudir(fuerte ? 13 : 6); saltar(fuerte ? 26 : 9, cx, riel + U * 0.5, U * 1.3, fuerte ? 1 : 0.7); proximo = t + CADA;
    if (fuerte) { hero.classList.remove("tapada"); hero.classList.add("puesta"); }
  }
  function fisica(dt) {
    // El caño cae y rebota sobre su lugar.
    if (!cayo) { canoV += 13 * dt; cano += canoV * dt; if (cano >= 0) { cano = 0; canoV = -1.6; cayo = true; sacudir(16); saltar(16, W / 2, riel, W * 0.9, 0.8); viaje = { t0: t + 0.12, dura: 0.78, de: X, a: 0 }; al = 0; } }
    else { canoV += (-900 * cano - 13 * canoV) * dt; cano += canoV * dt; }
    let v = 0; if (viaje) { const q = (t - viaje.t0) / viaje.dura; if (q >= 1) { X = viaje.a; const f = viaje.fuerte ?? true; viaje = null; llegar(f); } else if (q > 0) { const x = viaje.de + (viaje.a - viaje.de) * tirar(q); v = (x - X) / dt; X = x; } }
    const dv = topar(v - Xv, -2600, 2600); Xv = v; const c = Math.round(-X / paso);
    for (const j of perchas.keys()) if (Math.abs(j - c) > 5) perchas.delete(j);
    const lista = []; for (let j = c - 3; j <= c + 3; j++) lista.push([j, estado(j)]);
    for (const [j, p] of lista) {
      const viento = Math.sin(t * 1.55 + p.r) * 1.5 + Math.sin(t * 0.83 + p.r * 2) * 1.0, ac = -OMEGA * OMEGA * Math.sin(p.a) - 1.25 * p.v + viento;
      p.v = topar(p.v + ac * dt + (dv / L) * p.m * 1.35, -3.9, 3.9); p.a += p.v * dt; const total = ac + (dv / L) * p.m / dt * 0.12;
      p.bv += (-95 * p.b - 6.5 * p.bv + topar(total, -60, 60) * 1.5) * dt; p.b = topar(p.b + p.bv * dt, -0.6, 0.6);
      p.fv += (-20 * (p.f - Math.sin(t * 0.9 + p.r) * 0.3) - 2.2 * p.fv + topar(dv * 0.012, -3, 3) * (azar(j * 3) - 0.3)) * dt * 1; p.f += p.fv * dt; p.f = topar(p.f, -1.15, 1.15);
      for (let i = 0; i < 2; i++) { p.cv[i] += (-(46 + i * 14) * Math.sin(p.c[i] - p.a * 0.15) - 1.5 * p.cv[i] - total * 0.5 + viento * 1.5 * (i ? 1 : -1)) * dt; p.c[i] = topar(p.c[i] + p.cv[i] * dt, -1, 1); }
    }
    // Choques: si dos conjuntos se cruzan, se empujan y giran.
    for (let i = 0; i + 1 < lista.length; i++) { const a = lista[i][1], b = lista[i + 1][1], d = paso + (Math.sin(-b.a) - Math.sin(-a.a)) * L * 0.55; if (d < paso * 0.72) { const w = (a.v - b.v) * 0.5; if (a.v - b.v < 0) { a.v -= w * 1.7; b.v += w * 1.7; a.fv += 3.2 * Math.min(1, -w); b.fv -= 3.2 * Math.min(1, -w); a.bv += w * 0.8; b.bv -= w * 0.8; } const e = (paso * 0.72 - d) / L; a.a += e * 0.5; b.a -= e * 0.5; } }
    if (t >= proximo && looks.length > 1 && !document.querySelector("dialog[open]")) { proximo = Infinity; al++; viaje = { t0: t, dura: TIRON, de: X, a: -al * paso, fuerte: false }; }
  }
  function pieza(tex, modo, foco, H, P, S, p, es, a, am) {
    gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1f(u.modo, modo); gl.uniform1f(u.foco, foco); gl.uniform2f(u.H, ...H); gl.uniform2f(u.P, ...P); gl.uniform2f(u.S, ...S); gl.uniform1f(u.th, a); gl.uniform1f(u.be, am ? p.b : 0); gl.uniform1f(u.ph, p.f); gl.uniform1f(u.pl, am ? -p.fv * 0.07 : 0); gl.uniform1f(u.es, es); gl.uniform1f(u.am, am ? 0.12 + Math.min(1, Math.abs(p.b) * 3 + Math.abs(p.v) * 0.12) : 0); gl.drawArrays(gl.TRIANGLES, 0, tri.length / 2);
  }
  let empezo = false; // hasta el primer frenazo el caño entra vacío y la ropa llega desde la derecha
  function pintar() {
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform2f(u.R, W, A); gl.uniform1f(u.t, quieto ? 0 : t); gl.uniform1f(u.L, L); gl.uniform2f(u.B, ...corte);
    const y = riel + cano * (cayo ? 16 : A * 0.6), c = Math.round(-X / paso), m = 1 + 2 * MARGEN, orden = []; for (let j = empezo ? c - 3 : Math.max(-3, c - 3); j <= c + 3; j++) orden.push(j);
    orden.sort((a, b) => Math.abs(b * paso + X) - Math.abs(a * paso + X));
    pieza(blanca, 2, 1, [W / 2, y], [0, -5], [W * 1.1, 10], { f: 0, fv: 0, b: 0 }, 1, 0, 0);
    if (!cayo) return;
    for (const j of orden) {
      const d = Math.abs(j * paso + X) / paso, k = 1 - topar(d, 0, 1), foco = k * k * (3 - 2 * k), es = 0.84 + 0.2 * foco, H = [cx + (j * paso + X) * (1 + 0.1 * foco), y], p = estado(j), a = -p.a, ids = conj(j); if (H[0] < -U * 1.3 || H[0] > W + U * 1.3) continue;
      const cosa = Object.fromEntries(ids.map((id) => [zona(id), id])), ropa = ["abajo", "arriba"].map((z) => cosa[z] && [cosa[z], z]).filter(Boolean);
      const poner = (id, z, modo, H, f) => { const x = listos.get(id); if (!x) return; const [w, h, px, py] = lugar(z, x.r, id); pieza(x.x, modo, f, H, [px * U, (py - h * MARGEN) * U], [w * m * U, h * m * U], p, es, a, 1); };
      const s = [H[0] + 16 + 12 * foco, H[1] + 22 + 16 * foco]; if (d < 1.3) ropa.forEach(([id, z]) => poner(id, z, 1, s, 0.5));
      if (ropa[0]?.[1] === "abajo") poner(...ropa[0], 0, H, foco);
      pieza(tPercha, 0, 0.35 + 0.65 * foco, H, [0, -U * 0.155 * 0.86], [U * 0.9, U * 0.9], p, es, a, 0); if (cosa.arriba) poner(cosa.arriba, "arriba", 0, H, foco);
      // Cartera o lentes de un lado y calzado del otro, colgados de la punta de la percha con un cordón.
      if (d < 1.15) ["extra", "calzado"].forEach((z, i) => { const x = listos.get(cosa[z]); if (!x) return; const l = i ? 1 : -1, px = l * 0.4 * U * Math.cos(p.f) * es, py = 0.4 * U * es, q = [H[0] + px * Math.cos(a) - py * Math.sin(a), H[1] + px * Math.sin(a) + py * Math.cos(a)], w = (i ? 0.5 : x.r < 0.7 ? 0.42 : Math.min(0.42, 0.5 / x.r)), h = w * x.r, cu = i ? 1.0 : 0.62, an = -p.c[i] - l * 0.2, pp = { f: p.f * 0.7 + p.cv[i] * 0.1, fv: 0, b: 0 };
        pieza(blanca, 3, foco, q, [0, 0], [3, cu * U], pp, es, an, 0); gl.uniform2f(u.B, 10, 11); pieza(x.x, 1, 0.5, [q[0] + 16, q[1] + 24], [0, (cu - 0.02 - h * MARGEN) * U], [w * m * U, h * m * U], pp, es, an, 0); gl.uniform2f(u.B, ...corte); pieza(x.x, 0, foco, q, [0, (cu - 0.02 - h * MARGEN) * U], [w * m * U, h * m * U], pp, es, an, 0); });
    }
  }
  function cuadro(ahora) {
    raf = 0; if (!vivo || !visible) return; const dt = Math.min(0.05, antes ? (ahora - antes) / 1000 : 0); if (dt && listo && cuadros < 40) { lentos += dt; if (++cuadros === 40) { if (lentos / 40 > 0.035 && tope > 1) { tope = tope > 1.25 ? 1.25 : 1; medir(); } lentos = cuadros = 0; } } // teléfono lento: menos resolución
    antes = ahora; for (let r = dt; r > 0; r -= 1 / 120) { const h = Math.min(r, 1 / 120); t += h; fisica(h); }
    pintar(); dibujarCosas(dt); raf = requestAnimationFrame(cuadro);
  }
  const seguir = () => { if (!raf && visible && vivo && !quieto && listo) { antes = 0; raf = requestAnimationFrame(cuadro); } }, ojo = new IntersectionObserver(([e]) => { visible = e.isIntersecting; seguir(); }, { threshold: 0.12 });
  // El dedo o el mouse empujan la ropa que tocan.
  let px = null; const empujar = (e) => { const r = hero.getBoundingClientRect(), x = e.clientX - r.left; if (px !== null && listo) { const d = topar(x - px, -40, 40), c = Math.round((x - cx - X) / paso); for (const j of [c - 1, c, c + 1]) { const p = estado(j), k = j === c ? 1 : 0.3; p.v = topar(p.v - d * 0.028 * k, -3.6, 3.6); p.fv += d * 0.05 * k * (j === c ? 1 : -1); } } px = x; }, soltar = () => { px = null; };
  const rehacer = () => { if (Math.abs(hero.getBoundingClientRect().width - W) < 2 || !listo) return; medir(); X = -al * paso; viaje = null; proximo = Math.min(proximo, t + CADA); pintar(); };

  const listos = new Map(), cargar = (ids) => Promise.all(ids.map((id) => traer(id).then((x) => listos.set(id, x)).catch(() => {})));
  if (!u) { hero.classList.remove("tapada"); hero.classList.add("puesta", "plana"); const ids = looks[0]; ids.filter((id) => /arriba|abajo/.test(zona(id))).forEach((id) => { const i = new Image(); i.src = ruta(id); i.dataset.p = zona(id); caja.append(i); }); alCambiar([...ids], ids.reduce((s, id) => s + precio(id), 0)); caja.dataset.listo = ""; return () => {}; }
  medir(); tPercha = percha(); { const c = document.createElement("canvas"); c.width = c.height = 1; c.getContext("2d").fillRect(0, 0, 1, 1); blanca = textura(c); }
  ojo.observe(hero); addEventListener("resize", rehacer); hero.addEventListener("pointermove", empujar, { passive: true }); hero.addEventListener("pointerup", soltar); hero.addEventListener("pointerleave", soltar);
  cargar([...looks[0], ...conj(1), ...conj(-1)]).then(async () => {
    if (!vivo) return; listo = true; caja.dataset.listo = "";
    if (quieto) { cayo = true; cano = 0; llegar(false); hero.classList.remove("tapada"); hero.classList.add("puesta"); cosas.length = 0; pintar(); return; }
    if (!estreno) { cayo = true; cano = 0; llegar(false); cosas.length = 0; seguir(); await cargar(looks.flat()); return; }
    X = paso * 7; for (const j of [-3, -2, -1, 0, 1, 2, 3]) estado(j); seguir(); await cargar(looks.flat());
  });
  return () => { vivo = false; cancelAnimationFrame(raf); ojo.disconnect(); removeEventListener("resize", rehacer); hero.removeEventListener("pointermove", empujar); gl.getExtension("WEBGL_lose_context")?.loseContext(); };
}
