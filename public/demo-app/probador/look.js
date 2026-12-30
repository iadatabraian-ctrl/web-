/* Portada de Casa Lima: el cierre. Un cierre de metal baja y adentro aparece una prenda con su precio; sube, y la próxima vez hay otra.
   Se abre y se cierra solo, y también con el dedo. El metal y el cuero son piezas hechas en 3D (cierre/); el movimiento se calcula acá.
   La prenda sale de la foto sin fondo que ya usa la tienda. La usa tienda.js solo en la muestra. */
function cremallera(caja, { prendas, ruta, tono, alMostrar, alCerrar, quieto, estreno }) {
  const hero = caja.parentElement, lienzo = hero.querySelector(".cremallera"), mango = hero.querySelector(".tirador"), topar = (x, a, b) => Math.max(a, Math.min(b, x));
  // Cuánto se separan los dos lados a cada altura por encima del carro.
  const abre = (y, Y) => { const d = Math.max(0, y - Y + 0.03); return 0.56 * (1 - Math.exp(-Math.pow(d * 1.75, 1.55))); };
  const FILAS = 160, PASO = 0.0345, K = 0.1, ESPERA = { cerrado: 0.8, baja: 0.95, abierto: 3, sube: 0.75 };
  const gl = lienzo.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" });
  const programa = (V, F, at) => {
    const p = gl.createProgram(), c = {}; for (const [t, s] of [[gl.VERTEX_SHADER, V], [gl.FRAGMENT_SHADER, F]]) { const h = gl.createShader(t); gl.shaderSource(h, "precision highp float;" + s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(h)); gl.attachShader(p, h); }
    at.forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p); return gl.getProgramParameter(p, gl.LINK_STATUS) && { p, u: (n) => (c[n] ??= gl.getUniformLocation(p, n)) };
  };
  // Medidas en "anchos de teléfono": x = 0 es el centro del cierre, y = 0 el borde de abajo. R = ancho y alto de lo que se ve, X = dónde va el centro.
  const fondo = gl && programa(`attribute vec3 a;attribute float k;uniform vec2 R;uniform float X;varying vec2 v;varying vec2 b;void main(){v=vec2(a.x*R.x-X,a.y*R.y);b=vec2(a.z,k);gl_Position=vec4(a.xy*2.-1.,0.,1.);}`,
    `varying vec2 v,b;uniform sampler2D C,G;uniform vec3 F;uniform vec2 R;uniform float Z,I,M;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
vec4 pr(vec2 p,float n){p-=vec2(0.,M);float c=cos(I),s=sin(I);p=mat2(c,-s,s,c)*p/Z+.5;if(p.x<0.||p.y<0.||p.x>1.||p.y>1.)return vec4(0.);return texture2D(G,p,n);}
void main(){float e=b.x,k=b.y,q=1./sqrt(1.+k*k),x=(abs(v.x)-e)*q,l=v.x<0.?1.:-1.;vec3 c;
if(x<0.){float n=length((v-vec2(0.,M+.05))*vec2(1.,.75));c=F*mix(1.08,.64,smoothstep(0.,.75,n));c*=1.-.42*pr(v+vec2(-.022,.030),5.2).a;vec4 g=pr(v,-.6);c=mix(c,g.rgb/max(g.a,.01),smoothstep(.3,.75,g.a));c*=1.-.72*exp(x*20.);}
else if(x<.045){vec2 t=vec2(x*l,v.y)*430.;c=vec3(.115,.012,.028)*(.62+.6*(.5+.5*sin(t.y+3.14*step(0.,sin(t.x*.9)))));c*=1.-.55*smoothstep(.030,.045,x);c*=1.+.2*l*k;}
else{float X=x-.045,u=X/.55;if(u>.3)u=1.-abs(mod(u-.3,1.4)-.7);c=texture2D(C,vec2(u,(v.y+(l>0.?.013:.44))/1.1),-.5).rgb;c=min(c,vec3(.62,.34,.36)+c*.25)*vec3(1.06,.92,.95);
c*=1.+l*(1.-smoothstep(0.,.30,X))*k*.34;c*=mix(1.,.76,smoothstep(.05,.6,abs(v.x)));c*=.84+.24*v.y/R.y;c+=vec3(.9,.55,.5)*.05*exp(-pow((X-.012)/.008,2.))*(l>0.?1.:.35);}
gl_FragColor=vec4(c+(h(gl_FragCoord.xy)-.5)*.012,1.);}`, ["a", "k"]);
  const metal = gl && programa(`attribute vec4 a;uniform vec2 R,O;uniform float X;varying vec2 v;varying float y;void main(){v=a.zw;vec2 p=a.xy+O;y=p.y+p.x*.35;gl_Position=vec4((p.x+X)/R.x*2.-1.,p.y/R.y*2.-1.,0.,1.);}`,
    `varying vec2 v;varying float y;uniform sampler2D C;uniform float s,L;void main(){if(s>0.){vec2 f=min(v,1.-v);float a=texture2D(C,clamp(v,0.,1.),4.2).a*smoothstep(-.15,.12,min(f.x,f.y));gl_FragColor=vec4(0.,0.,0.,a*s);return;}
vec4 c=texture2D(C,v,-.6);float l=exp(-pow((y-L)/.075,2.));vec3 k=pow(c.rgb/max(c.a,.01),vec3(1.75,1.72,1.62))*vec3(1.2,1.18,1.02);k*=.99+.19*sin(y*7.+1.);k+=k*l*1.15+vec3(1.,.9,.7)*l*.10;gl_FragColor=vec4(k*c.a,c.a);}`, ["a"]);
  const lista = prendas;
  if (!fondo || !metal) { hero.classList.remove("tapada"); hero.classList.add("puesta", "plana"); const i = new Image(); i.src = ruta(lista[0]); i.alt = ""; caja.append(i); alMostrar(lista[0]); caja.dataset.listo = ""; return () => {}; }
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const abrirFoto = async (s) => { const i = new Image(); i.src = s; await i.decode(); return i; };
  const textura = (c, rep) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, rep ? gl.MIRRORED_REPEAT : gl.CLAMP_TO_EDGE); return t; };
  const T = {}, fotos = new Map();
  /** La foto centrada en un cuadrado con aire alrededor, para que la sombra pueda desenfocarse. */
  const traer = (id) => { if (!fotos.has(id)) fotos.set(id, abrirFoto(ruta(id)).then((i) => { if (!vivo) return; const c = document.createElement("canvas"); c.width = c.height = 1024; const k = Math.min(1024 / i.width, 1024 / i.height) * 0.9, g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(i, 512 - i.width * k / 2, 512 - i.height * k / 2, i.width * k, i.height * k); listas.set(id, textura(c)); })); return fotos.get(id); };
  const color = (id) => tono(id).match(/\w\w/g).map((x) => parseInt(x, 16) / 255), listas = new Map();

  const bFondo = gl.createBuffer(), bMetal = gl.createBuffer(), tiras = new Float32Array((FILAS + 1) * 8);
  let W = 0, A = 0, U = 1, rx = 1, ry = 1, X = 0.5, arriba = 1, abajo = 0.5, tope = 2, base = 0;
  function medir() {
    const r = hero.getBoundingClientRect(), grande = r.width >= 760, dpr = Math.min(grande ? 1.5 : 1.75, devicePixelRatio || 1, tope); W = r.width; A = r.height;
    U = grande ? Math.min(A / 1.42, W * 0.44) : Math.min(W, A / 1.5); rx = W / U; ry = A / U; X = grande ? rx * 0.71 : rx / 2; base = grande ? 0.05 : 76 / U; // lo que ocupan los botones
    abajo = base + K * 3.05; arriba = ry - (grande ? 0.24 : 0.2);
    lienzo.width = Math.round(W * dpr); lienzo.height = Math.round(A * dpr); gl.viewport(0, 0, lienzo.width, lienzo.height);
  }

  let t = 0, antes = 0, raf = 0, visible = false, vivo = true, listo = false, Y = 1, v = 0, ang = 0, va = 0, n = 0, fase = "cerrado", t0 = 0, desde = 1, dura = 1, mano = null, mostrada = false, vista = 0, lentos = 0, cuadros = 0;
  const suave = (x) => { x = topar(x, 0, 1); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }, ir = (f, d = ESPERA[f]) => { fase = f; t0 = t; desde = Y; dura = d; };
  const mostrar = () => { mostrada = true; vista = t; alMostrar(lista[n]); };
  function fisica(h) {
    t += h; const antesY = Y, s = t - t0, q = s / dura; let y = Y;
    if (mano !== null) y += (mano - y) * Math.min(1, h * 28);
    else if (fase === "cerrado") { y = arriba - 0.07 * Math.sin(Math.PI * topar((s - 0.25) / 0.45, 0, 1)); if (q >= 1 && listas.has(lista[n]) && !document.querySelector("dialog[open]")) ir("baja"); }
    else if (fase === "baja") { y = desde + (abajo - desde) * suave(q); if (q >= 1) ir("abierto"); }
    else if (fase === "abierto") { y = abajo + 0.012 * Math.sin(s * 2.1) * Math.min(1, s * 2); if (q >= 1 && lista.length > 1 && !document.querySelector("dialog[open]")) ir("sube"); }
    else { y = desde + (arriba - desde) * suave(q); if (q >= 1) ir("cerrado"); }
    Y = y; const nv = (Y - antesY) / h, ac = topar((nv - v) / h, -60, 60); v = nv;
    if (!mostrada && Y < arriba - 0.22) mostrar(); // ya se ve la prenda: aparece su precio
    if (mostrada && Y > arriba - 0.09) { mostrada = false; alCerrar(); n = (n + 1) % lista.length; traer(lista[(n + 1) % lista.length]).catch(() => {}); }
    va += (-(38 + ac * 2.2) * Math.sin(ang) - va * 2.4 + 5.5 * Math.sin(t * 1.9) + topar(v, -4, 4) * 9 * Math.sin(t * 23)) * h; ang = topar(ang + va * h, -0.6, 0.6);
  }
  let pila = [];
  const pone = (x, y, w, h, a = 0, uv = [0, 0, 1, 1], aire = 0) => { const c = Math.cos(a), s = Math.sin(a), [p, q, r, z] = uv, m = (r - p) * aire, o = (z - q) * aire, k = 0.5 + aire, e = (i, j) => { const X = i * w * k, Y = j * h * k; return [x + X * c - Y * s, y + X * s + Y * c, i < 0 ? p - m : r + m, j < 0 ? q - o : z + o]; }, A = e(-1, -1), B = e(1, -1), C = e(-1, 1), D = e(1, 1); pila.push(...A, ...B, ...C, ...B, ...D, ...C); };
  const estampa = (tx, som = 0, dx = 0, dy = 0) => { gl.bindTexture(gl.TEXTURE_2D, tx); gl.uniform1f(metal.u("s"), som); gl.uniform2f(metal.u("O"), dx, dy); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pila), gl.DYNAMIC_DRAW); gl.drawArrays(gl.TRIANGLES, 0, pila.length / 4); pila = []; };
  function pintar() {
    const id = lista[n], M = (abajo + arriba) / 2 + 0.05, en = quieto ? 1 : 1 - Math.pow(1 - topar((t - vista) / 1.1, 0, 1), 4), z = topar((arriba - abajo) * 1.16, 0.7, 1.22);
    gl.disable(gl.BLEND); gl.useProgram(fondo.p); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, listas.get(id) || null); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T.cuero);
    gl.uniform1i(fondo.u("C"), 0); gl.uniform1i(fondo.u("G"), 1); gl.uniform2f(fondo.u("R"), rx, ry); gl.uniform1f(fondo.u("X"), X); gl.uniform1f(fondo.u("M"), M); gl.uniform3f(fondo.u("F"), ...color(id)); gl.uniform1f(fondo.u("Z"), z * (mostrada ? 0.8 + 0.2 * en + 0.012 * Math.sin(t * 1.4) : 0.8)); gl.uniform1f(fondo.u("I"), (mostrada ? 1 - en : 1) * -0.2 + 0.025 * Math.sin(t * 1.15));
    for (let i = 0; i <= FILAS; i++) { const y = i / FILAS, e = abre(y * ry, Y), k = (abre(y * ry + 0.002, Y) - abre(y * ry - 0.002, Y)) / 0.004; tiras.set([0, y, e, k, 1, y, e, k], i * 8); }
    gl.bindBuffer(gl.ARRAY_BUFFER, bFondo); gl.bufferData(gl.ARRAY_BUFFER, tiras, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 16, 0); gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 16, 12); gl.drawArrays(gl.TRIANGLE_STRIP, 0, (FILAS + 1) * 2);
    gl.enable(gl.BLEND); gl.useProgram(metal.p); gl.disableVertexAttribArray(1); gl.bindBuffer(gl.ARRAY_BUFFER, bMetal); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.uniform1i(metal.u("C"), 0); gl.uniform2f(metal.u("R"), rx, ry); gl.uniform1f(metal.u("X"), X); gl.uniform1f(metal.u("L"), quieto ? -9 : ((t * 0.55) % 1.5) * (ry + 0.6) - 0.3);
    for (const aire of [0.15, 0]) { for (const l of [-1, 1]) for (let y = -0.05 + (l > 0 ? PASO / 2 : 0); y < ry + 0.1; y += PASO) { const x = abre(y, Y), a = Math.atan((abre(y + 0.003, Y) - abre(y - 0.003, Y)) / 0.006); pone(l * (x + 0.018 * Math.cos(a)), y - 0.018 * Math.sin(a), 0.09, 0.044, -l * a, l < 0 ? [0, 0, 1, 1] : [1, 0, 0, 1], aire); } aire ? estampa(T.diente, 0.5, 0.006, -0.009) : estampa(T.diente); }
    const cy = Y + 0.02, a = ang * 0.8, tira = (aire) => pone(Math.sin(a) * 1.14 * K, cy - 0.12 * K - Math.cos(a) * 1.14 * K, 1.3 * K, 3.6 * K, a, [0, 0, 1, 1], aire);
    pone(0, cy, 2.4 * K, 2.2 * K, 0, [0, 0, 1, 1], 0.15); estampa(T.carro, 0.75, 0.012, -0.02); pone(0, cy, 2.2 * K, 2 * K); estampa(T.carro); tira(0.15); estampa(T.tirador, 0.6, 0.016, -0.028); tira(0); estampa(T.tirador);
    pone(0, cy + 0.23 * K, 0.34 * K, 0.86 * K, 0, [0.4227, 0.4, 0.5773, 0.83]); estampa(T.carro); // la argolla pasa por delante del tirador
    mango.style.transform = `translate(${(X * U).toFixed(1)}px,${((ry - Y) * U).toFixed(1)}px)`;
  }
  function cuadro(ahora) {
    raf = 0; if (!vivo || !visible) return; const dt = Math.min(0.05, antes ? (ahora - antes) / 1000 : 0);
    if (dt && cuadros < 40) { lentos += dt; if (++cuadros === 40) { if (lentos / 40 > 0.03 && tope > 1) { tope = tope > 1.25 ? 1.25 : 1; medir(); } lentos = cuadros = 0; } } // teléfono lento: menos resolución
    antes = ahora; for (let r = dt; r > 1e-6; r -= 1 / 120) fisica(Math.min(r, 1 / 120));
    pintar(); raf = requestAnimationFrame(cuadro);
  }
  const seguir = () => { if (!raf && visible && vivo && listo && !quieto) { antes = 0; raf = requestAnimationFrame(cuadro); } }, ojo = new IntersectionObserver(([e]) => { visible = e.isIntersecting; seguir(); }, { threshold: 0.12 });
  const rehacer = () => { const r = hero.getBoundingClientRect(); if (!listo || (Math.abs(r.width - W) < 2 && Math.abs(r.height - A) < 2)) return; const p = (arriba - Y) / (arriba - abajo); medir(); Y = arriba - p * (arriba - abajo); desde = Y; pintar(); };
  // Con el dedo: se arrastra el tirador; un toque lo abre o lo cierra.
  let agarre = 0, movio = false; const alto = (e) => ry - (e.clientY - hero.getBoundingClientRect().top) / U;
  const alternar = () => (fase === "baja" || fase === "abierto" ? ir("sube", 0.6) : ir("baja", 0.75));
  mango.onpointerdown = (e) => { if (!listo || quieto) return; mango.setPointerCapture(e.pointerId); agarre = alto(e) - Y; movio = false; mano = Y; };
  mango.onpointermove = (e) => { if (mano === null) return; const y = topar(alto(e) - agarre, abajo - 0.02, arriba); if (Math.abs(y - Y) > 0.02) movio = true; mano = y; };
  mango.onpointerup = mango.onpointercancel = () => { if (mano === null) return; mano = null; if (!movio) return alternar(); Y < arriba - (arriba - abajo) * (fase === "abierto" ? 0.75 : 0.3) ? ir("baja", 0.35) : ir("sube", 0.35); };
  caja.onclick = () => { if (listo && !mostrada) ir("baja", 0.75); }; // cerrado: tocar abre; abierto: tienda.js muestra la ficha

  ojo.observe(hero); addEventListener("resize", rehacer);
  Promise.all([...["cuero", "diente", "carro", "tirador"].map((k) => abrirFoto(`/demo-app/probador/cierre/${k}.webp`).then((i) => { if (vivo) T[k] = textura(i, k === "cuero"); })), traer(lista[0])]).then(() => {
    if (!vivo) return; medir(); Y = desde = arriba; if (quieto) { Y = abajo; mostrar(); } listo = true; caja.dataset.listo = ""; pintar(); lienzo.classList.add("lista"); hero.classList.remove("tapada"); hero.classList.add("puesta"); if (!estreno) t0 = -0.4; seguir(); if (lista[1]) traer(lista[1]).catch(() => {});
  }).catch(() => { hero.classList.remove("tapada"); hero.classList.add("puesta"); });
  return () => { vivo = false; cancelAnimationFrame(raf); ojo.disconnect(); removeEventListener("resize", rehacer); gl.getExtension("WEBGL_lose_context")?.loseContext(); };
}
