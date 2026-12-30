/* Portada de Casa Nácar: un dije en video que baja, toca el agua y vuelve a subir, sin corte, y la luz que tira el diamante:
   rayos, destellos con los colores del prisma, chispas y un golpe de luz cada vez que toca. El dedo o el mouse mueven los destellos.
   La portada funciona sin este archivo (queda la primera imagen); acá solo se mueve mientras se ve. */
(() => {
  const hero = document.querySelector(".hero.brillo"), film = hero?.querySelector(".giro"); if (!film) return;
  const TOCA = 1, encender = () => hero.classList.add("luce"), quieto = matchMedia("(prefers-reduced-motion:reduce)").matches;
  // Dónde está el dije en el video, cada 4 cuadros de 24 por segundo: borde de arriba del marco y mitad del ancho, en milésimas.
  const ALTO = 0.115, AGUA = 0.533, ARRIBA = [228,234,244,257,272,289,301,306,306,306,304,298,288,272,254,236,223,216,215,215,215,216,217,217,217,217,218,219,219,219,220,221,221,221,221,221,221,221,221,221,221,221,221,221,221,221,221,221,221,221,221,220,220,220,221,222,224], ANCHO = [148,151,156,161,165,169,172,174,175,176,177,178,180,181,182,182,182,181,182,183,183,183,182,181,181,181,182,182,183,183,183,182,182,181,180,180,180,180,180,182,183,185,185,185,184,183,182,179,175,170,165,161,157,152,149,147,147];
  const F = `precision highp float;uniform vec2 R,C,B,D;uniform float w,t,g,luz,e;
float h(vec2 p){p=fract(p*vec2(127.31,311.7));p+=dot(p,p+34.23);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float marco(vec2 p){vec2 q=abs(p)-B;float d=length(max(q,0.))+min(max(q.x,q.y),0.);return max(d,(abs(p.x)+abs(p.y)-(B.x+B.y)*.86)*.707);}
float rayo(float a){vec2 v=vec2(cos(a),sin(a));float x=n(v*2.6+t*.16+3.)*n(v*7.-t*.13+9.),y=n(v*15.+t*.1);return smoothstep(.2,.72,x)*(.55+.9*y);}
vec3 escena(vec2 p){float s=marco(p),fuera=smoothstep(-2.,B.x*.12,s),d=length(p)/B.y,a=atan(p.y,p.x);
vec3 c=vec3(rayo(a-.035),rayo(a),rayo(a+.035))*vec3(1.,.93,.86)*exp(-d*.62)*(1.2+1.6*g)*fuera;
c+=vec3(1.,.80,.50)*exp(-max(s,0.)/(B.x*.30))*(.20+.05*sin(t*1.3)+.5*g)*fuera;
float o=(1.-g)*3.6;c+=vec3(1.,.9,.72)*exp(-pow((d-1.-o)*2.6,2.))*g*g*.55*fuera;
for(int i=0;i<13;i++){float k=float(i),q=h(vec2(k,3.1)),z=h(vec2(k,7.7)),v=k*2.39996+t*(.10+.05*q)+D.x*(.5+q),r=1.45+1.75*z+.10*sin(t*.5+k)+D.y*.3;
vec2 u=vec2(cos(v),sin(v)),m=p/B.y-u*r;float l=dot(m,u),j=dot(m,vec2(-u.y,u.x))/(.045+.035*q),b=.5+.5*sin(t*(.6+q)+k*2.);
vec3 x=vec3(l-.075,l,l+.075)/(.062+.03*z);c+=exp(-x*x-j*j)*b*b*(.62+1.1*g)*fuera;}return c;}
void main(){vec2 q=vec2(gl_FragCoord.x,R.y*e-gl_FragCoord.y)/e,p=q-C;vec3 c;
if(q.y>w){float y=q.y-w;p.x+=sin(y*.16-t*2.2)*(1.+y*.02);p.y=w-y-C.y;c=escena(p)*mix(1.,.38,smoothstep(0.,B.y*.55,y))*exp(-y/(B.y*2.2));}else c=escena(p);
for(int i=0;i<2;i++){float k=float(i),z=34.+30.*k;vec2 m=q+vec2(sin(q.y*.012+t*.3+k)*14.+D.x*(20.+20.*k),t*(5.+4.*k)+D.y*20.),j=floor(m/z),f=fract(m/z)-.5;float s=h(j+k*17.);
if(s>.62){vec2 o=vec2(h(j+5.),h(j+9.))-.5;float r=length(f-o*.7)*z,b=pow(.5+.5*sin(t*(.7+s*2.)+s*60.),3.);c+=vec3(1.,.84,.55)*b*(exp(-r*r*1.1)*.95+exp(-r*.55)*.16)*step(q.y,w+B.y*.8);}}
for(int i=0;i<5;i++){float k=float(i),v=t/1.15+k*.2,s=fract(v),j=floor(v)*5.+k,a=h(vec2(j,1.7))*6.283,b=h(vec2(j,4.3));vec2 o=b>.45?vec2(cos(a),sin(a)):vec2(cos(a),sin(a))*.5;
o=clamp(o*1.35,-.88,.88);if(abs(o.x)+abs(o.y)>1.6)o*=.9;vec2 m=(p-o*B)/B.x;if(q.y<w){float z=pow(sin(3.1416*s),4.)*(.55+.6*b+g),f=length(m);
vec2 r=abs(m);float x=exp(-r.x*7./(.35+z))*exp(-r.y*90.)+exp(-r.y*7./(.35+z))*exp(-r.x*90.);vec2 y=abs(vec2(m.x+m.y,m.x-m.y))*.707;x+=.45*(exp(-y.x*13.)*exp(-y.y*110.)+exp(-y.y*13.)*exp(-y.x*110.));c+=z*(x*vec3(1.,.96,.88)+exp(-f*f*420.)*1.2+vec3(.5,.62,1.)*exp(-f*11.)*.20);}}
c*=luz;gl_FragColor=vec4(c,max(c.r,max(c.g,c.b))*.35);}`;
  const cv = document.createElement("canvas"); cv.className = "luz"; cv.setAttribute("aria-hidden", "true"); film.after(cv);
  const gl = cv.getContext("webgl", { alpha: true, antialias: false, powerPreference: "low-power" }); let u = null;
  if (gl) {
    const pr = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}"], [gl.FRAGMENT_SHADER, F]]) { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(o)); gl.attachShader(pr, o); }
    gl.linkProgram(pr);
    if (gl.getProgramParameter(pr, gl.LINK_STATUS)) { gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, "a"); gl.vertexAttribPointer(gl.getAttribLocation(pr, "a"), 2, gl.FLOAT, false, 0, 0); u = Object.fromEntries(["R", "C", "B", "D", "w", "t", "g", "luz", "e"].map((x) => [x, gl.getUniformLocation(pr, x)])); }
  }
  let W = 0, H = 0, caja, escala = Math.min(1.25, devicePixelRatio || 1), t = 0, antes = 0, raf = 0, visible = false, luz = 0.22, golpe = 0, previo = 0, dx = 0, dy = 0, mx = 0, my = 0, lentos = 0, cuadros = 0;
  function medir() {
    const r = hero.getBoundingClientRect(), v = film.getBoundingClientRect(), k = Math.max(v.width / 9, v.height / 16); W = r.width; H = r.height;
    escala = Math.min(escala, Math.sqrt(9e5 / (W * H))); caja = { x: v.left - r.left + (v.width - k * 9) / 2, y: v.top - r.top, w: k * 9, h: k * 16 }; cv.width = Math.round(W * escala); cv.height = Math.round(H * escala); if (u) gl.viewport(0, 0, cv.width, cv.height);
  }
  const en = (a, s) => { const x = (s * 6) % a.length, i = Math.floor(x), f = x - i; return (a[i] * (1 - f) + a[(i + 1) % a.length] * f) / 1000; };
  function pintar(s) {
    const alto = ALTO * caja.h; gl.uniform2f(u.R, W, H); gl.uniform1f(u.e, escala); gl.uniform2f(u.C, caja.x + 0.504 * caja.w, caja.y + (en(ARRIBA, s) + ALTO) * caja.h); gl.uniform2f(u.B, en(ANCHO, s) * caja.w, alto);
    gl.uniform2f(u.D, dx, dy); gl.uniform1f(u.w, caja.y + AGUA * caja.h); gl.uniform1f(u.t, t); gl.uniform1f(u.g, golpe); gl.uniform1f(u.luz, luz); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function cuadro(ahora) {
    raf = 0; if (!visible) return; const dt = antes ? Math.min(0.1, (ahora - antes) / 1000) : 0, s = film.currentTime; antes = ahora; t += dt;
    if (s >= TOCA && previo < TOCA && s - TOCA < 1) { golpe = 1; encender(); } previo = s;
    golpe *= Math.exp(-dt * 1.7); if (hero.classList.contains("luce")) luz += (1 - luz) * Math.min(1, dt * 5); dx += (mx - dx) * Math.min(1, dt * 3); dy += (my - dy) * Math.min(1, dt * 3);
    if (dt && u) { lentos += dt; if (++cuadros === 40) { if (lentos / 40 > 0.045 && escala > 0.5) { escala = escala > 0.8 ? 0.75 : 0.5; medir(); } lentos = cuadros = 0; } } // teléfono lento: la luz va con menos resolución, el video no cambia
    if (u) pintar(s); raf = requestAnimationFrame(cuadro);
  }
  medir(); hero.dataset.listo = ""; addEventListener("resize", () => { if (Math.abs(hero.getBoundingClientRect().width - W) > 1) { medir(); if (quieto && u) pintar(0); } });
  if (quieto) { luz = 0.8; t = 4; if (u) pintar(0); return encender(); }
  hero.addEventListener("pointermove", (e) => { const r = hero.getBoundingClientRect(); mx = (e.clientX - r.left) / W * 2 - 1; my = (e.clientY - r.top) / H * 2 - 1; }, { passive: true });
  setTimeout(encender, 2600); // si el teléfono no deja reproducir o la conexión es lenta, el título no espera
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; hero.classList.toggle("lejos", !visible); if (visible) { film.play().catch(() => {}); antes = 0; if (!raf) raf = requestAnimationFrame(cuadro); } else film.pause(); }, { threshold: 0.1 }).observe(hero);
})();
