/* Portada de Casa Nácar: casi a oscuras, el dije cae en agua quieta; la onda enciende la luz y descubre el título.
   Después no para nunca: el dije gira, sube y en cada bajada vuelve a tocar el agua, que lo refleja.
   El dije es un modelo 3D ya renderizado (demos/herramientas/dije3d.py): un video con la imagen arriba y su recorte abajo. */
(() => {
  const hero = document.querySelector(".brillo"); if (!hero) return;
  const $ = (s) => hero.querySelector(s), quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const boton = $(".joya"), agua = $(".agua"), chispas = $(".chispas"), filme = $(".giro"), fija = boton.querySelector("img");
  const HORIZONTE = 0.77, CONTACTO = 0.93, LADO = 0.66, azar = (n) => { const x = Math.sin(n * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };
  const V = "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";
  const F = `precision highp float;uniform vec2 R,C;uniform float U,E,t,luz,frente,ang,abajo;uniform vec4 o1,o2;uniform sampler2D J;
const float H=${HORIZONTE},K=${CONTACTO};
vec3 cielo(vec2 q){vec2 d=(q-vec2(0.,.56))*vec2(1.05,1.);float g=exp(-dot(d,d)*2.6),c=exp(-dot(d,d)*9.);
return (vec3(.028,.047,.092)+vec3(.12,.2,.37)*g+vec3(.20,.17,.13)*c)*luz+vec3(.012,.018,.035);}
vec2 onda(vec2 D,float r,float a,float f){if(a<0.)return vec2(0.);float e=r-a*1.15;return D/max(r,.02)*cos(e*17.)*exp(-max(-e,0.)*1.9)*smoothstep(.16,-.05,e)*exp(-a*.62)*f*smoothstep(0.,.06,r);}
void main(){vec2 p=(vec2(gl_FragCoord.x,R.y-gl_FragCoord.y)*E-C)/U;vec3 c;
if(p.y<H)c=cielo(p);else{
float v=max(p.y-H,.0015),z=.35/v;vec2 X=vec2(p.x*z,z),D=X-vec2(0.,.35/(K-H));float r=length(D),at=1./(1.+z*z*.10);
vec2 n=vec2(.8,.6)*cos(dot(X,vec2(.8,.6))*5.1+t*1.1)*.085+vec2(-.6,.8)*cos(dot(X,vec2(-.6,.8))*7.7-t*1.4+1.5*sin(X.x*1.7))*.075+vec2(.2,.98)*cos(X.y*12.-t*1.9+2.*sin(X.x*2.3+t*.3))*.05;
n+=onda(D,r,o1.x,o1.y)+onda(D,r,o1.z,o1.w)+onda(D,r,o2.x,o2.y)+onda(D,r,o2.z,o2.w);n*=at;
float k=.30/(1.+z*.25),en=mix(.07,1.,smoothstep(-.1,.7,frente-min(r,2.4)));
c=cielo(vec2(p.x+n.x*k,2.*H-p.y+n.y*k*1.6))*.86;
vec2 q=vec2(p.x+n.x*k*.55,2.*K-p.y+n.y*k*.8)-vec2(0.,abajo-.5*${LADO});float s=sin(ang),w=cos(ang);q=vec2(w*q.x+s*q.y,-s*q.x+w*q.y)/${LADO}+.5;
if(p.y>K-.06&&q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){vec4 j=texture2D(J,q);c=mix(c,j.rgb/max(j.a,.01)*luz*vec3(.86,.9,1.),j.a*.62*smoothstep(K+.62,K+.05,p.y));}
float b=max(0.,n.y*1.25+n.x*.35);c+=vec3(1.,.77,.40)*pow(min(b*1.5,1.),2.)*exp(-r*.38)*(.35+.65*luz);
c*=en*mix(1.,.62,smoothstep(K+.12,K+.75,p.y));c=mix(c,cielo(vec2(p.x,H))*mix(.8,1.,en),smoothstep(.12,0.,v));}
c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.23)))*43758.5)-.5)/200.;gl_FragColor=vec4(c,1.);}`;

  // El dije, recortado con su máscara; hasta que el video arranca, y si no puede, la foto fija del mismo modelo.
  const G = `precision mediump float;uniform vec2 R;uniform float luz,video;uniform sampler2D J;
void main(){vec2 q=vec2(gl_FragCoord.x/R.x,1.-gl_FragCoord.y/R.y);q.x=(q.x-.5)*1.5+.5;if(q.x<0.||q.x>1.){gl_FragColor=vec4(0.);return;}
vec4 c;if(video>.5){c=vec4(texture2D(J,vec2(q.x,q.y*.5)).rgb,texture2D(J,vec2(q.x,q.y*.5+.5)).r);c.a=smoothstep(.04,.96,c.a);c.rgb=min(c.rgb,c.aaa);}else c=texture2D(J,q);
c.rgb*=mix(vec3(.10,.12,.18),vec3(1.),clamp(luz*1.1,0.,1.));gl_FragColor=c;}`;
  /** Prepara un lienzo WebGL con un solo sombreado que lo cubre entero. */
  function pantalla(lienzo, F, op, datos) {
    const gl = lienzo.getContext("webgl", op); if (!gl) return null;
    const pr = gl.createProgram();
    for (const [k, s] of [[gl.VERTEX_SHADER, V], [gl.FRAGMENT_SHADER, F]]) { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(o)); gl.attachShader(pr, o); }
    gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
    gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(pr, "a"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return { gl, u: Object.fromEntries(datos.map((n) => [n, gl.getUniformLocation(pr, n)])), copiar(x, puntos) { gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, x); if (puntos) { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.generateMipmap(gl.TEXTURE_2D); } } };
  }
  const cv = document.createElement("canvas"), h = chispas.getContext("2d"), chico = document.createElement("canvas"), ch = chico.getContext("2d"); boton.append(cv); chico.width = chico.height = 256;
  const A = pantalla(agua, F, { alpha: false, antialias: false }, ["R", "C", "U", "E", "t", "luz", "frente", "ang", "abajo", "o1", "o2"]), D = pantalla(cv, G, { antialias: false }, ["R", "luz", "video"]);
  if (!A || !D) { agua.hidden = true; hero.classList.add("luce", "sola"); hero.dataset.listo = ""; return; }
  const { gl, u } = A;
  let W = 0, H = 0, U = 0, cx = 0, oy = 0, S = 0, dpr = 1, dch = 1, esc = 1;
  function medir() {
    const r = hero.getBoundingClientRect(), ancha = r.width >= 800 && r.width >= r.height; W = r.width; H = r.height;
    U = ancha ? Math.min(H * 0.8, W * 0.46) : Math.min(W, H * 0.545); cx = ancha ? W * 0.72 : W / 2; oy = ancha ? H * 0.5 - U * 0.62 : 0; S = LADO * U; dpr = Math.min(2, devicePixelRatio || 1);
    const k = Math.min(1, Math.sqrt((ancha ? 220000 : 130000) / (W * H))); esc = 1 / k; agua.width = Math.round(W * k); agua.height = Math.round(H * k); gl.viewport(0, 0, agua.width, agua.height);
    dch = Math.min(1.25, dpr); chispas.width = W * dch; chispas.height = H * dch; cv.width = cv.height = Math.round(S * dpr); D.gl.viewport(0, 0, cv.width, cv.height); D.gl.uniform2f(D.u.R, cv.width, cv.height);
    boton.style.cssText = `left:${cx - S * 0.65}px;width:${S * 1.3}px;height:${oy + CONTACTO * U}px`; cv.style.cssText = `width:${S}px;height:${S}px;left:${S * 0.15}px`;
  }

  /** Los puntos donde más brilla, para apoyar ahí los destellos. */
  function claros(img) {
    const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(img, 128 / 6, 0, 128 / 1.5, 128);
    const d = x.getImageData(0, 0, 128, 128).data, p = []; for (let b = 2; b < 128; b += 3) for (let a = 2; a < 128; a += 3) { const o = (b * 128 + a) * 4; if (d[o + 3] > 240) p.push([d[o] + d[o + 1] + d[o + 2], a / 128, b / 128]); }
    return p.sort((a, b) => b[0] - a[0]).slice(0, 40);
  }

  let t = 0, antes = 0, raf = 0, visible = false, par = false, puntos = [], nace = 0, cae = 1.25, toco = false, luz = 0.1, encendida = -1, lentos = 0, cuadros = 0, lento = false, conVideo = false;
  const ondas = [[-9, 0], [-9, 0], [-9, 0], [-9, 0]], gotas = []; let vez = 0, gotea = Infinity;
  const onda = (f) => { ondas[vez++ % 4] = [t, f]; };
  const salpicar = (cuantas, k) => { for (let i = 0; i < cuantas; i++) { const s = i + Math.floor(t) * 13, a = azar(s) * 6.28, v = (0.12 + azar(s * 7) * 0.34) * k; gotas.push({ t, x: Math.cos(a) * 0.05, vx: Math.cos(a) * v, vy: -(0.45 + azar(s * 3) * 0.75) * k, z: Math.sin(a) * 0.05, r: 0.0045 + azar(s * 5) * 0.0085 }); } };
  const VAIVEN = 2.4; // la joya nunca se queda quieta: sube, gira y en cada bajada vuelve a tocar el agua

  /** Dónde está la joya: base (en unidades de pantalla) e inclinación. */
  function pose() {
    const s = t - nace, q = Math.min(1, s / cae); let base, giro;
    if (s < cae) { base = -0.05 + (CONTACTO + 0.05) * q ** 1.7; giro = (1 - q) * -0.75; }
    else { const x = s - cae; base = CONTACTO - 0.034 * (1 - Math.exp(-2.6 * x)) + 0.17 * Math.exp(-3.4 * x) * Math.sin(5.4 * x) + Math.sin(x * VAIVEN) * 0.032 * Math.min(1, x / 2); giro = 0.16 * Math.exp(-1.8 * x) * Math.sin(5 * x) + Math.sin(x * 1.2) * 0.07 * Math.min(1, x / 2); }
    return { base, giro };
  }
  function dibujarJoya(p) {
    if (filme.readyState > 1 && !quieto && (conVideo || filme.currentTime > 0)) { if (!conVideo) { conVideo = true; D.gl.uniform1f(D.u.video, 1); } D.copiar(filme); }
    D.gl.uniform1f(D.u.luz, luz); D.gl.drawArrays(D.gl.TRIANGLES, 0, 3);
    if (!lento || par) { ch.clearRect(0, 0, 256, 256); ch.drawImage(cv, 0, 0, 256, 256); A.copiar(chico, true); }
    cv.style.transform = `translateY(${(oy + p.base * U - S).toFixed(2)}px) rotate(${p.giro.toFixed(4)}rad)`;
  }
  function dibujarChispas(p) {
    h.setTransform(dch, 0, 0, dch, 0, 0); h.clearRect(0, 0, W, H); const yc = oy + CONTACTO * U;
    for (let i = gotas.length - 1; i >= 0; i--) { const o = gotas[i], s = t - o.t, x = cx + (o.x + o.vx * s) * U, y = yc + (o.vy * s + 1.55 * s * s) * U; if (y > yc + o.z * U && s > 0.1) { gotas.splice(i, 1); continue; }
      const v = o.vy + 3.1 * s, r = o.r * U; h.save(); h.translate(x, y); h.rotate(Math.atan2(v, o.vx)); h.scale(1 + Math.min(0.9, Math.hypot(v, o.vx) * 0.5), 1); const c = h.createRadialGradient(-r * 0.3, -r * 0.3, 0, 0, 0, r); c.addColorStop(0, "#fffaf0"); c.addColorStop(0.45, "#f0c878"); c.addColorStop(1, "rgba(120,78,24,.85)"); h.fillStyle = c; h.beginPath(); h.arc(0, 0, r, 0, 7); h.fill(); h.restore(); }
    if (!toco) return; const vuelta = conVideo ? Math.cos(filme.currentTime / filme.duration * 6.2832) : 1;
    for (let i = 0; i < 3; i++) { const e = (t - nace) / 0.95 + i / 3, k = Math.floor(e), f = e - k, m = puntos[Math.floor(azar(k * 3 + i * 17) * puntos.length)]; if (!m) continue;
      const a = (m[1] - 0.5) * S * vuelta, b = (m[2] - 0.5) * S, x = cx + a * Math.cos(p.giro) - b * Math.sin(p.giro), y = oy + p.base * U - S / 2 + a * Math.sin(p.giro) + b * Math.cos(p.giro), z = Math.sin(Math.PI * f) ** 2, r = S * (0.07 + 0.1 * azar(k + i)) * z; if (y > yc || r < 0.6) continue;
      h.save(); h.translate(x, y); h.rotate(f * 0.5); h.fillStyle = `rgba(255,248,226,${0.95 * z})`; h.beginPath(); for (let j = 0; j < 8; j++) { const R = j % 2 ? r * 0.1 : r, A = j * Math.PI / 4; h.lineTo(Math.cos(A) * R, Math.sin(A) * R); } h.fill(); const c = h.createRadialGradient(0, 0, 0, 0, 0, r * 0.8); c.addColorStop(0, `rgba(255,226,160,${0.5 * z})`); c.addColorStop(1, "rgba(255,226,160,0)"); h.fillStyle = c; h.fillRect(-r, -r, r * 2, r * 2); h.restore(); }
  }
  function pintar() {
    const p = pose();
    dibujarJoya(p);
    const o = ondas.map(([a, f]) => [f ? t - a : -1, f]); gl.uniform2f(u.R, agua.width, agua.height); gl.uniform2f(u.C, cx, oy); gl.uniform1f(u.U, U); gl.uniform1f(u.E, esc); gl.uniform1f(u.t, t); gl.uniform1f(u.luz, luz); gl.uniform1f(u.frente, encendida < 0 ? 0.1 : 0.1 + (t - encendida) * 1.6); gl.uniform1f(u.ang, p.giro); gl.uniform1f(u.abajo, p.base); gl.uniform4f(u.o1, ...o[0], ...o[1]); gl.uniform4f(u.o2, ...o[2], ...o[3]); if (!lento || (par = !par)) gl.drawArrays(gl.TRIANGLES, 0, 3);
    dibujarChispas(p);
  }
  function cuadro(ahora) {
    raf = 0; if (!visible) return; const dt = antes ? (ahora - antes) / 1000 : 0; antes = ahora; t += Math.min(0.05, dt);
    if (dt && dt < 0.5 && cuadros < 90 && !lento) { lentos += dt; if (++cuadros === 90 && lentos / 90 > 0.03) lento = true; } // teléfono lento: el agua va a la mitad de cuadros
    if (!toco && t - nace >= cae) {
      toco = true; onda(1.15); gotea = nace + cae + 2.5 * Math.PI / VAIVEN;
      salpicar(22, 1);
      encendida = t; hero.classList.add("luce");
    }
    luz += ((toco ? 1 : 0.16) - luz) * Math.min(1, dt * (toco ? 3.2 : 2.4));
    if (toco && t > gotea) { onda(0.62); salpicar(6, 0.62); gotea += 2 * Math.PI / VAIVEN; }
    pintar(); raf = requestAnimationFrame(cuadro);
  }
  medir();
  fija.decode().then(() => {
    puntos = claros(fija); D.copiar(fija); hero.dataset.listo = "";
    if (quieto) { t = 9; nace = 0; cae = 1; toco = true; luz = 1; encendida = 0; ondas[0] = [7.9, 0.6]; hero.classList.add("luce"); pintar(); }
    else { nace = 0.25; new IntersectionObserver(([e]) => { visible = e.isIntersecting; hero.classList.toggle("lejos", !visible); if (visible) { filme.play().catch(() => {}); if (!raf) { antes = 0; raf = requestAnimationFrame(cuadro); } } else filme.pause(); }, { threshold: 0.08 }).observe(hero); }
    addEventListener("resize", () => { if (Math.abs(hero.getBoundingClientRect().width - W) > 1) { medir(); pintar(); } });
  }, () => { hero.classList.add("luce", "sola"); hero.dataset.listo = ""; });
})();
