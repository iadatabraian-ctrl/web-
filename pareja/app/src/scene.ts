// Escena de la cápsula: cielo, río, pasto y las dos mascotas, todo dibujado con WebGL.
// Las mascotas son dibujos fijos; se mueven deformando una malla (respirar, doblar el cuerpo, saltar, mover la cola y pestañear).

export type SceneOpts = {
  hour: number;            // 0–24, hora local
  cloud: number; rain: number; // 0–1
  from: "leon" | "terrier";    // quien entrega
  sign: string; icon: string;  // cartel del lugar
  still: boolean;              // sin animaciones (accesibilidad)
};

const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, v: number) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

// Paletas por hora: cielo alto, cielo medio, horizonte, luz sobre las mascotas, pasto lejano y cercano.
type Pal = { h: number; top: string; mid: string; hor: string; light: string; far: string; g1: string; g2: string; night: number };
const PALS: Pal[] = [
  { h: 0, top: "#070B1F", mid: "#131C42", hor: "#2C3A6E", light: "#7F92D6", far: "#0E1530", g1: "#1B3040", g2: "#0A1722", night: 1 },
  { h: 5, top: "#0D1433", mid: "#2B2F63", hor: "#77557F", light: "#8E93D0", far: "#1A1D3D", g1: "#22343F", g2: "#0D1822", night: .9 },
  { h: 6.5, top: "#3B5A9A", mid: "#D98F92", hor: "#FFCF98", light: "#FFD9BC", far: "#51506F", g1: "#6F8450", g2: "#2E4530", night: .12 },
  { h: 9, top: "#3F8FDB", mid: "#8CC6EE", hor: "#E9F4EF", light: "#FFFBF2", far: "#5E8A84", g1: "#86B552", g2: "#3B7038", night: 0 },
  { h: 16.5, top: "#3B87D4", mid: "#93C7EA", hor: "#FBF0D6", light: "#FFF6E3", far: "#648B7E", g1: "#8FB44E", g2: "#40703A", night: 0 },
  { h: 19, top: "#3E5A9E", mid: "#F09A78", hor: "#FFD48A", light: "#FFD3A6", far: "#5B4B66", g1: "#8C8A48", g2: "#3A4A2E", night: .05 },
  { h: 20.6, top: "#1B2558", mid: "#7A4C86", hor: "#F08A6C", light: "#D7A3BE", far: "#2E2950", g1: "#4C6157", g2: "#16262F", night: .55 },
  { h: 22, top: "#080D24", mid: "#18224C", hor: "#35427A", light: "#8597DA", far: "#101836", g1: "#1E3444", g2: "#0B1925", night: 1 },
  { h: 24, top: "#070B1F", mid: "#131C42", hor: "#2C3A6E", light: "#7F92D6", far: "#0E1530", g1: "#1B3040", g2: "#0A1722", night: 1 },
];
export function palette(hour: number, cloud: number) {
  const h = ((hour % 24) + 24) % 24; let i = 0; while (i < PALS.length - 2 && PALS[i + 1].h <= h) i++;
  const a = PALS[i], b = PALS[i + 1], k = clamp((h - a.h) / (b.h - a.h));
  const c = (key: "top" | "mid" | "hor" | "light" | "far" | "g1" | "g2") => {
    const x = hex(a[key]), y = hex(b[key]); const v = x.map((n, j) => mix(n, y[j], k));
    const l = v[0] * .3 + v[1] * .59 + v[2] * .11; // con nubes, los colores se apagan
    return v.map((n) => mix(n, l * .92, cloud * .5));
  };
  return { top: c("top"), mid: c("mid"), hor: c("hor"), light: c("light"), far: c("far"), g1: c("g1"), g2: c("g2"), night: mix(a.night, b.night, k) };
}

const BG_FS = `
precision highp float;
uniform vec2 uR; uniform float uT,uNight,uCloud,uHorizon,uFlash; uniform vec3 cTop,cMid,cHor,cFar; uniform vec3 uSun; // x,y (0-1), alto
varying vec2 v;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*ns(p);p=p*2.03+vec2(7.1,3.7);a*=.5;}return s;}
vec3 sky(vec2 p,float ar){
  float y=clamp((p.y-uHorizon)/(1.-uHorizon),0.,1.);
  vec3 c=mix(cHor,cMid,smoothstep(0.,.36,y)); c=mix(c,cTop,smoothstep(.26,1.,y));
  vec2 d=vec2((p.x-uSun.x)*ar,p.y-uSun.y); float r=length(d);
  vec3 sc=mix(vec3(1.,.93,.74),vec3(.93,.95,1.),uNight);
  c+=sc*(.34*exp(-r*5.)+.16*exp(-r*1.9))*(1.-uCloud*.65)*mix(1.,.62,uNight);
  float disk=smoothstep(.04,.0375,r);
  if(uNight>.4){ // luna con manchas
    float m=.86+.14*smoothstep(.35,.65,ns(d*58.+3.)); c=mix(c,vec3(.97,.96,.9)*m,disk*(1.-uCloud*.55));
    vec2 g=p*vec2(ar,1.)*46.; vec2 id=floor(g); float s=h1(id); vec2 q=fract(g)-.5-(vec2(h1(id+3.),h1(id+9.))-.5)*.7;
    float st=step(.86,s)*smoothstep(.09*(.4+s*.6),0.,length(q))*(.55+.45*sin(uT*(1.+s*3.)+s*90.));
    c+=vec3(.9,.93,1.)*st*smoothstep(.02,.35,y)*uNight*(1.-uCloud*.9)*smoothstep(.06,.12,r);
  } else c=mix(c,vec3(1.,.97,.86),disk*(1.-uCloud*.75));
  // nubes con luz del lado del sol
  vec2 cp=vec2(p.x*ar*1.7+uT*.012,(p.y-uHorizon)*4.3+1.);
  float n=fb(cp),n2=fb(cp+normalize(vec2(uSun.x-p.x,uSun.y-p.y)+.001)*.16);
  float cv=smoothstep(.5-uCloud*.24,.78-uCloud*.2,n)*smoothstep(0.,.13,y);
  vec3 lit=mix(cHor*1.08+.1,vec3(1.),.3*(1.-uNight)); vec3 shd=mix(cMid,cTop,.45)*mix(.94,.78,uCloud);
  c=mix(c,mix(shd,lit,clamp((n-n2)*4.5+.56,0.,1.)*(1.-uNight*.72)),cv*(.8-.25*uNight));
  return c;
}
float ridge(float x,float s,float a){return a*(fb(vec2(x*s,s*3.1))-.25);}
void main(){
  vec2 p=v; float ar=uR.x/uR.y; vec3 c;
  float hz=uHorizon;
  if(p.y>hz){
    c=sky(p,ar);
    float r1=hz+.018+ridge(p.x*ar+4.,3.,.085), r2=hz+.004+ridge(p.x*ar+9.,8.,.05);
    vec3 f1=mix(cFar,cHor,.5),f2=mix(cFar,cHor,.16);
    c=mix(c,f1,smoothstep(.0016,-.0016,p.y-r1)); c=mix(c,f2,smoothstep(.0016,-.0016,p.y-r2));
    // luces de la otra orilla
    vec2 g=vec2(p.x*ar*42.,0.);float id=floor(g.x);float s=h1(vec2(id,2.));
    vec2 q=vec2((fract(g.x)-.5)/42.,p.y-hz-.004-s*.013);
    c+=vec3(1.,.74,.36)*step(.42,s)*exp(-length(q)*520.)*1.6*smoothstep(.2,.8,uNight);
  } else {
    // río: reflejo del cielo con ondas que se achican hacia el horizonte
    float d=(hz-p.y); float z=1./(d*9.+.05);
    float w=ns(vec2(p.x*ar*z*5.+uT*.22,z*9.-uT*.75))-.5, w2=ns(vec2(p.x*ar*z*13.-uT*.3,z*22.+uT*.9))-.5;
    vec2 q=vec2(p.x+(w*.05+w2*.02)*(d*6.+.12),hz+d*1.45+(w*.05+w2*.03)*(d*5.+.1)+.02);
    c=sky(q,ar)*mix(vec3(.8,.9,.93),vec3(.72,.8,.95),uNight);
    c=mix(c,cFar,.32*smoothstep(.05,.0,d)); c=mix(c,cTop*.75,smoothstep(.03,.24,d)*.5);
    float gl=abs(p.x-uSun.x)*ar; float path=exp(-gl*(6.-d*8.))*smoothstep(.62,.8,.5+w+w2*.8);
    c+=mix(vec3(1.,.86,.6),vec3(.8,.87,1.),uNight)*path*.7*(1.-uCloud*.75);
    c+=smoothstep(.44,.5,w2)*.1*(1.-uNight*.6);
  }
  // bruma en la orilla
  c=mix(c,cHor,.34*exp(-abs(p.y-hz)*34.));
  c+=vec3(1.,.86,.62)*uFlash*.55*exp(-length(vec2((p.x-.5)*ar,p.y-.56))*2.6);
  c*=1.-.24*pow(length((p-.5)*vec2(.9,1.05)),2.4);
  c+=(h1(p*uR+uT)-.5)*.012;
  gl_FragColor=vec4(c,1.);
}`;
const BG_VS = `attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;

// Mascota: malla de 28×28 deformada en el vértice.
const SP_VS = `
attribute vec2 p; varying vec2 uv; varying float vy;
uniform vec2 uR,uPos; uniform float uS,uFlip,uBend,uSq,uBreath,uRot,uHead,uTail; uniform vec4 uTailP;
void main(){
  uv=vec2(p.x,p.y); float y=1.-p.y; // y: 0 pies, 1 cabeza
  vec2 q=vec2(p.x-.5,y-.055);
  q.x*=1.+uBreath*.022*exp(-pow((y-.42)/.2,2.)); q.y*=1.+uBreath*.008*y;
  q.y*=uSq; q.x*=1./sqrt(uSq);
  float up=smoothstep(.1,1.,y); q.x+=uBend*up*up*.42; q.y-=abs(uBend)*up*up*.07;
  float hd=smoothstep(.6,.86,y); vec2 c=vec2(uBend*.2,.68); vec2 r=q-c; float a=uHead*hd; q=c+mat2(cos(a),-sin(a),sin(a),cos(a))*r;
  float tw=exp(-dot((p-uTailP.xy)/uTailP.zw,(p-uTailP.xy)/uTailP.zw)); q+=vec2(-.25,1.)*uTail*tw*.11;
  float cr=cos(uRot),sr=sin(uRot); q=mat2(cr,-sr,sr,cr)*q; q.x*=uFlip;
  vec2 s=uPos+q*uS; vy=y; gl_Position=vec4(s/uR*2.-1.,0.,1.);
}`;
const SP_FS = `
precision highp float; varying vec2 uv; varying float vy; uniform sampler2D uX; uniform vec3 uL; uniform float uNight,uBlink,uA,uFlip,uSide,uGlow; uniform vec4 uE1,uE2;
vec4 eye(vec4 c,vec4 e){ vec2 d=(uv-e.xy)/e.zw; float r=dot(d,d); if(r<1.&&uBlink>.01){ float lid=mix(-1.1,.55,uBlink)-d.x*d.x*.25; if(d.y<lid){ vec4 f=texture2D(uX,vec2(e.x+d.x*e.z*.85,e.y-e.w*(1.55+.25*(d.y+1.)))); c=mix(c,f,smoothstep(1.,.78,r)); } else if(d.y<lid+.24&&uBlink>.6) c.rgb=mix(c.rgb,vec3(.09,.06,.05)*c.a,smoothstep(1.,.7,r)); } return c; }
void main(){
  vec4 c=texture2D(uX,uv); c=eye(eye(c,uE1),uE2);
  float k=.013*uSide*uFlip; float rim=clamp(c.a-texture2D(uX,uv+vec2(k,-.012)).a,0.,1.);
  vec3 col=c.rgb*mix(vec3(1.),uL,.36+.48*uNight); col*=mix(1.,.8,uNight); col*=mix(.8,1.03,smoothstep(0.,.42,vy));
  col+=uL*rim*.5; col+=vec3(1.,.72,.4)*uGlow*c.a*.2*smoothstep(.1,.9,vy);
  gl_FragColor=vec4(col,c.a)*uA;
}`;

// Pasto: triángulos que se mecen y se abren donde pisan las mascotas.
const GR_VS = `
attribute vec4 a; attribute vec3 b; // a: x(0-1), fila(0-1), punta(0|1), lado ; b: alto, fase, tono
uniform vec2 uR; uniform float uT,uTop,uZ; uniform vec4 uF; varying vec3 vc; uniform vec3 g1,g2,uL;
void main(){
  float row=a.y; float y0=mix(uTop,-.03,row)*uR.y; float sz=mix(.3,1.,row)*uR.y*.075*b.x; float x=(a.x*1.2-.1)*uR.x;
  float wind=sin(uT*1.3+a.x*9.+row*3.)*.55+sin(uT*2.9+b.y*6.28+a.x*21.)*.22; float dx=wind*sz*.3+(b.y-.5)*sz*.8;
  for(int i=0;i<2;i++){ vec2 f=i==0?uF.xy:uF.zw; float d=(x-f.x)/(uR.x*.11); float e=(y0-f.y)/(uR.y*.035); float w=exp(-d*d-e*e); dx+=sign(d)*w*sz*.8; sz*=1.-.5*w; }
  vec2 p=a.z>.5?vec2(x+dx,y0+sz):vec2(x+a.w*sz*.055*1.5,y0); vc=mix(g2*mix(1.,.72,row),mix(g1,uL,.12),a.z*.8+b.z*.24)*(.86+b.z*.28);
  gl_Position=vec4(p/uR*2.-1.,0.,1.);
}`;
const GR_FS = `precision highp float;varying vec3 vc;void main(){gl_FragColor=vec4(vc,1.);}`;

const FL_VS = `attribute vec4 a;uniform vec2 uR;uniform float uT,uTop,uD;uniform vec3 uL;varying vec3 vc;void main(){float row=a.y;float sz=mix(.3,1.,row)*uR.y*.075;float y=mix(uTop,-.03,row)*uR.y+sz*(.95+a.z*.35);float x=(a.x*1.2-.1)*uR.x+(sin(uT*1.3+a.x*9.+row*3.)*.55)*sz*.3;vc=(a.w<.34?vec3(1.,.97,.9):a.w<.68?vec3(1.,.82,.36):vec3(.95,.36,.32))*mix(vec3(1.),uL,.7);gl_PointSize=mix(4.,10.5,row)*uD;gl_Position=vec4(vec2(x,y)/uR*2.-1.,0.,1.);}`;
const FL_FS = `precision highp float;varying vec3 vc;void main(){vec2 q=gl_PointCoord*2.-1.;q.y*=1.25;float r=length(q),an=atan(q.y,q.x);float m=smoothstep(.0,.16,.62+.3*cos(an*5.)-r);vec3 c=mix(vc,vc*.72,smoothstep(.55,.1,r));c=mix(c,vec3(1.,.8,.3)*vc,smoothstep(.27,.2,r));gl_FragColor=vec4(c,1.)*m;}`;
// Partículas: 0 polen/luciérnagas, 1 corazones, 2 chispas del sobre.
const PT_VS = `
attribute vec4 a; uniform vec2 uR; uniform float uT,uK,uD,uT0,uNight; uniform vec2 uC; varying float al; varying vec3 vs; varying float rot;
void main(){ vec2 p; float s; rot=0.; vs=a.xyz;
  if(uK<.5){ p=vec2(fract(a.x+sin(uT*.13+a.z*6.28)*.05+uT*.004),mix(.05,.62,fract(a.y+uT*.008*(a.w+.3)))+.012*sin(uT*.8+a.z*20.))*uR; s=mix(2.2,5.5,a.w)*uD*mix(.75,1.6,uNight); al=mix(.5,pow(.5+.5*sin(uT*(1.+a.w)+a.z*30.),3.),uNight); }
  else { float t=uT-uT0-a.w*.5; float L=uK<1.5?3.4:1.5; float k=clamp(t/L,0.,1.); float an=a.x*6.283; float sp=(.25+a.y)*uR.x*(uK<1.5?.62:.72);
    p=uC+vec2(cos(an),sin(an)*.8+.35)*sp*(1.-pow(1.-k,3.))+vec2(sin(uT*2.+a.z*9.)*8.*uD*k,(uK<1.5?.16*k:-.1*k*k)*uR.y);
    s=(uK<1.5?mix(9.,27.,a.z):mix(2.,6.,a.z))*uD*(1.-.35*k); al=t<0.?0.:smoothstep(0.,.06,k)*(1.-smoothstep(.55,1.,k)); rot=sin(uT*1.6+a.z*12.)*.45; }
  gl_PointSize=s; gl_Position=vec4(p/uR*2.-1.,0.,1.); }`;
const PT_FS = `
precision highp float; uniform float uK,uNight; varying float al; varying vec3 vs; varying float rot;
void main(){ vec2 q=gl_PointCoord*2.-1.; q.y=-q.y;
  if(uK>.5&&uK<1.5){ q=mat2(cos(rot),-sin(rot),sin(rot),cos(rot))*q*1.18; q.y-=.06; float x=abs(q.x); float d=q.x*q.x+pow(q.y*1.12-sqrt(x)*.62,2.); float m=smoothstep(.8,.68,d); vec3 c=mix(vec3(.93,.25,.24),vec3(1.,.56,.55),vs.z); c+=.28*smoothstep(.34,0.,length(q-vec2(-.3,.36))); gl_FragColor=vec4(c,1.)*m*al; }
  else { float r=length(q); float g=exp(-r*r*4.5)*smoothstep(1.,.7,r); vec3 c=uK<.5?mix(vec3(1.,.98,.86),vec3(.86,1.,.45),uNight):vec3(1.,.83,.5); gl_FragColor=vec4(c,.0)*g*al*(uK<.5?mix(.5,1.,uNight):1.2); } }`;
// Lluvia y planos simples (sombra, cartel, sobre).
const RN_VS = `attribute vec4 a;uniform vec2 uR;uniform float uT;varying float al;void main(){float sp=mix(1.1,1.9,a.z);float y=fract(a.y-uT*sp);float L=mix(.018,.045,a.z);vec2 p=vec2(fract(a.x)*1.2-.1-(1.-y)*.05,y*1.1);p+=a.w*vec2(.045,1.)*L;al=mix(.1,.32,a.z)*a.w;gl_Position=vec4(p*2.-1.,0.,1.);}`;
const RN_FS = `precision highp float;varying float al;uniform vec3 uL;void main(){gl_FragColor=vec4(mix(uL,vec3(1.),.5),1.)*al;}`;
const QD_VS = `attribute vec2 p;varying vec2 uv;uniform vec2 uR,uPos,uSz;uniform float uRot;void main(){uv=p;vec2 q=vec2(p.x-.5,.5-p.y)*uSz;q=mat2(cos(uRot),-sin(uRot),sin(uRot),cos(uRot))*q;gl_Position=vec4((uPos+q)/uR*2.-1.,0.,1.);}`;
const QD_FS = `precision highp float;varying vec2 uv;uniform sampler2D uX;uniform float uM,uA;uniform vec3 uL;void main(){if(uM<.5){float r=length((uv-.5)*2.);gl_FragColor=vec4(0.,0.,0.,1.)*smoothstep(1.,.05,r)*uA;}else{vec4 c=texture2D(uX,uv);gl_FragColor=vec4(c.rgb*mix(vec3(1.),uL,.62),c.a)*uA;}}`;

type Spr = "leon" | "leon_cel" | "terrier" | "terrier_cel";
const EYES: Record<Spr, number[][] | null> = {
  leon: [[.5117, .1094, .024, .0235], [.6387, .1025, .021, .021]], terrier: [[.7031, .2383, .017, .0175], [.8418, .2598, .016, .0165]], leon_cel: null, terrier_cel: null,
};
const TAIL: Record<Spr, number[]> = { leon: [.12, .78, .13, .09], leon_cel: [.14, .8, .13, .09], terrier: [.17, .32, .14, .12], terrier_cel: [.34, .64, .07, .08] };

type Actor = { base: "leon" | "terrier"; x: number; y: number; s: number; flip: number; bend: number; sq: number; rot: number; head: number; tail: number; cel: number; blink: number; hop: number };

export class CapScene {
  ok = false; el: HTMLDivElement; private bgC = document.createElement("canvas"); private fgC = document.createElement("canvas");
  private b!: WebGLRenderingContext; private g!: WebGLRenderingContext; private raf = 0; private t0 = 0; private last = 0;
  private P: Record<string, { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> }> = {}; private B: Record<string, WebGLBuffer> = {}; private N: Record<string, number> = {};
  private T: Record<string, WebGLTexture> = {}; private W = 0; private H = 0; private D = 1; private q = .62; private slow = 0; private ro?: ResizeObserver;
  private pal; private stage: "intro" | "hero" | "read" | "hug" = "intro"; private stAt = 0; private burstAt = -99; private burstC = [.5, .56]; private tick: ((t: number) => void) | null = null;
  private thrown = false; onThrow: (() => void) | null = null; onLand: ((k: string) => void) | null = null; private landed = new Set<string>(); private rows: number[] = [];
  readonly INTRO = 6.9;
  constructor(private o: SceneOpts) {
    this.pal = palette(o.hour, o.cloud);
    this.el = document.createElement("div"); this.el.className = "cs"; this.el.append(this.bgC, this.fgC); this.bgC.className = "cs-bg"; this.fgC.className = "cs-fg";
  }
  private prog(g: WebGLRenderingContext, k: string, vs: string, fs: string) {
    const mk = (t: number, s: string) => { const x = g.createShader(t)!; g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw new Error(k + ": " + g.getShaderInfoLog(x)); return x; };
    const p = g.createProgram()!; g.attachShader(p, mk(g.VERTEX_SHADER, vs)); g.attachShader(p, mk(g.FRAGMENT_SHADER, fs)); g.linkProgram(p);
    if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(k + ": " + g.getProgramInfoLog(p));
    const u: Record<string, WebGLUniformLocation | null> = {}; const n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const a = g.getActiveUniform(p, i)!; u[a.name] = g.getUniformLocation(p, a.name); }
    this.P[k] = { p, u };
  }
  private buf(g: WebGLRenderingContext, k: string, d: number[], comps: number) { const b = g.createBuffer()!; g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Float32Array(d), g.STATIC_DRAW); this.B[k] = b; this.N[k] = d.length / comps; }
  private tex(k: string, src: TexImageSource) {
    const g = this.g, t = g.createTexture()!; g.bindTexture(g.TEXTURE_2D, t); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, src); g.generateMipmap(g.TEXTURE_2D);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); this.T[k] = t;
  }
  async init(): Promise<boolean> {
    try {
      const b = this.bgC.getContext("webgl", { antialias: false, alpha: false }), g = this.fgC.getContext("webgl", { antialias: true, alpha: true, premultipliedAlpha: true });
      if (!b || !g) return false; this.b = b; this.g = g;
      this.prog(b, "bg", BG_VS, BG_FS); this.prog(g, "sp", SP_VS, SP_FS); this.prog(g, "gr", GR_VS, GR_FS); this.prog(g, "pt", PT_VS, PT_FS); this.prog(g, "rn", RN_VS, RN_FS); this.prog(g, "qd", QD_VS, QD_FS); this.prog(g, "fl", FL_VS, FL_FS);
      this.buf(b, "bg", [-1, -1, 3, -1, -1, 3], 2);
      const M = 28, m: number[] = []; for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) { const a = x / M, c = y / M, e = 1 / M; m.push(a, c, a + e, c, a, c + e, a + e, c, a + e, c + e, a, c + e); } this.buf(g, "mesh", m, 2);
      this.buf(g, "quad", [0, 0, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1], 2);
      let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      const ROWS = 34, gr: number[] = []; // filas de atrás hacia adelante
      for (let r = 0; r < ROWS; r++) { const row = r / (ROWS - 1), n = Math.round(mix(210, 84, row)); for (let i = 0; i < n; i++) { const x = (i + rnd()) / n, h = .55 + rnd() * .75, ph = rnd(), tn = rnd(); for (const [tip, sd] of [[0, -1], [0, 1], [1, 0]]) gr.push(x, clamp(row + (rnd() - .5) * .01), tip, sd * mix(1.6, 1, row), h, ph, tn); } this.rows.push(gr.length / 7); }
      this.buf(g, "gr", gr, 7);
      const fl: number[] = []; for (let i = 0; i < 46; i++) { const c = Math.floor(rnd() * 7) / 7; fl.push((c + rnd() * .16 + rnd() * .1) % 1, .1 + .9 * i / 46, rnd(), rnd()); } this.buf(g, "fl", fl, 4);
      const pt: number[] = []; for (let i = 0; i < 90; i++) pt.push(rnd(), rnd(), rnd(), rnd()); this.buf(g, "pt", pt, 4);
      const rn: number[] = []; for (let i = 0; i < 260; i++) { const x = rnd(), y = rnd(), z = rnd(); rn.push(x, y, z, 0, x, y, z, 1); } this.buf(g, "rn", rn, 4);
      const load = (s: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(s)); i.src = s; });
      const [l, lc, t, tc, ic] = await Promise.all([load("cap/leon.png"), load("cap/leon_cel.png"), load("cap/terrier.png"), load("cap/terrier_cel.png"), load(`icons/${this.o.icon}.png`).catch(() => null)]);
      this.tex("leon", l); this.tex("leon_cel", lc); this.tex("terrier", t); this.tex("terrier_cel", tc); this.tex("sign", this.signTex(ic)); this.tex("env", envTex());
      this.size(); this.ro = new ResizeObserver(() => this.size()); this.ro.observe(this.el); this.ok = true; return true;
    } catch (e) { console.warn("escena", e); return false; }
  }
  private signTex(ic: HTMLImageElement | null) {
    const c = document.createElement("canvas"); c.width = 512; c.height = 512; const x = c.getContext("2d")!;
    const wood = (X: number, Y: number, W: number, H: number, r: number, a: string, b: string) => {
      const gr = x.createLinearGradient(X, Y, X, Y + H); gr.addColorStop(0, a); gr.addColorStop(1, b); x.fillStyle = gr; x.beginPath(); (x as any).roundRect(X, Y, W, H, r); x.fill();
      x.save(); x.clip(); x.globalAlpha = .2; x.strokeStyle = "#3A2210"; for (let i = 0; i < 9; i++) { const v = i / 9; x.lineWidth = 1.5 + (i % 3); x.beginPath(); if (W > H) { x.moveTo(X, Y + H * v + 5); x.bezierCurveTo(X + W * .3, Y + H * v - 7, X + W * .6, Y + H * v + 15, X + W, Y + H * v + 3); } else { x.moveTo(X + W * v, Y); x.lineTo(X + W * v + 4, Y + H); } x.stroke(); }
      x.globalAlpha = .45; x.strokeStyle = "#FFE3B4"; x.lineWidth = 5; x.beginPath(); (x as any).roundRect(X + 2, Y + 3, W - 4, H, r); x.stroke(); x.restore();
    };
    wood(238, 90, 36, 422, 8, "#8A5B33", "#5B3719"); x.shadowColor = "rgba(30,15,0,.45)"; x.shadowBlur = 14; x.shadowOffsetY = 8; wood(18, 12, 476, 146, 26, "#C48D54", "#91602F"); x.shadowColor = "transparent";
    x.fillStyle = "#5B3719"; for (const X of [40, 472]) for (const Y of [34, 136]) { x.beginPath(); x.arc(X, Y, 5, 0, 7); x.fill(); }
    let tx = 256, mw = 400; if (ic) { x.drawImage(ic, 46, 24, 118, 118); tx = 322; mw = 296; }
    let name = this.o.sign, fs = 62; const font = () => { x.font = `700 ${fs}px Caveat, cursive`; }; font(); while (x.measureText(name).width > mw && fs > 38) { fs -= 2; font(); }
    const lines: string[] = []; if (x.measureText(name).width > mw) { let cur = ""; for (const w of name.split(" ")) { const n = cur ? cur + " " + w : w; if (x.measureText(n).width > mw && cur) { lines.push(cur); cur = w; } else cur = n; } lines.push(cur); if (lines.length > 2) { lines.length = 2; lines[1] += "…"; } } else lines.push(name);
    x.textAlign = "center"; x.textBaseline = "middle"; lines.forEach((s, i) => { const Y = 85 + (i - (lines.length - 1) / 2) * 46; x.fillStyle = "rgba(255,226,180,.5)"; x.fillText(s, tx, Y + 2.5, mw); x.fillStyle = "#3B210C"; x.fillText(s, tx, Y, mw); });
    return c;
  }
  private size() {
    const w = this.el.clientWidth || 390, h = this.el.clientHeight || 800; this.D = Math.min(2, window.devicePixelRatio || 1); this.W = w; this.H = h;
    this.bgC.width = Math.round(w * this.q * Math.min(1.5, this.D)); this.bgC.height = Math.round(h * this.q * Math.min(1.5, this.D)); this.fgC.width = Math.round(w * this.D); this.fgC.height = Math.round(h * this.D);
    this.b.viewport(0, 0, this.bgC.width, this.bgC.height); this.g.viewport(0, 0, this.fgC.width, this.fgC.height);
  }
  start(tick?: (t: number) => void) { this.tick = tick ?? null; this.t0 = performance.now(); this.last = this.t0; const f = (n: number) => { this.raf = requestAnimationFrame(f); this.frame(n); }; this.raf = requestAnimationFrame(f); }
  stop() { cancelAnimationFrame(this.raf); this.ro?.disconnect(); for (const g of [this.b, this.g]) g?.getExtension("WEBGL_lose_context")?.loseContext(); }
  get t() { return (performance.now() - this.t0) / 1000; }
  skip() { if (this.stage === "intro" && this.t < this.INTRO - .7) this.t0 = performance.now() - (this.INTRO - .7) * 1000; }
  go(s: "hero" | "read" | "hug") { this.stage = s; this.stAt = this.t; }
  burst(x = .5, y = .56) { this.burstAt = this.t; this.burstC = [x, y]; }

  // ---- coreografía ----
  private hopArc(t: number, t0: number, dur: number) { const k = (t - t0) / dur; return k <= 0 || k >= 1 ? 0 : 4 * k * (1 - k); }
  private actors(t: number): { d: Actor; r: Actor; env: { x: number; y: number; rot: number; s: number; a: number } | null } {
    const { W, H } = this, U = Math.min(W * .56, H * .3), gy = H * .175; const lion = this.o.from === "leon";
    const mk = (base: "leon" | "terrier", x: number, flip: number): Actor => ({ base, x, y: gy, s: U * (base === "leon" ? 1 : .92), flip, bend: Math.sin(t * 1.1 + (flip > 0 ? 0 : 2)) * .035, sq: 1, rot: 0, head: Math.sin(t * .9 + flip) * .035, tail: Math.sin(t * (base === "terrier" ? 9 : 3)) * (base === "terrier" ? .55 : .5), cel: 0, blink: 0, hop: 0 });
    const d = mk(this.o.from, 0, 1), r = mk(lion ? "terrier" : "leon", W * .75, -1);
    const bl = (o: number, p: number) => { const k = (t + o) % p; return k < .17 ? Math.sin((k / .17) * Math.PI) : 0; }; d.blink = Math.max(bl(0, 3.7), bl(1.2, 9.1)); r.blink = Math.max(bl(1.9, 4.3), bl(.4, 11));
    const X0 = -W * .34, X1 = W * .29, tw = clamp((t - .9) / 2.7); // entra caminando
    const wk = tw <= 0 ? 0 : tw >= 1 ? 1 : tw < .85 ? tw * 1.09 : 1 - Math.pow(1 - tw, 1.62) * .073 / Math.pow(.15, 1.62);
    d.x = mix(X0, X1, clamp(wk));
    const going = tw > 0 && tw < 1 ? smooth(0, .05, tw) * (1 - smooth(.86, 1, tw)) : 0;
    if (going) {
      if (lion) { const p = t * 7.4, s = Math.sin(p); d.hop = Math.max(0, s) * U * .075 * going; d.sq = 1 + s * .075 * going; d.rot = -(.075 + Math.cos(p) * .06) * going; d.bend += (.13 + Math.cos(p + .6) * .14) * going; d.head += -Math.cos(p) * .1 * going; }
      else { const p = t * 11.5, s = Math.abs(Math.sin(p / 2)); d.hop = s * U * .085 * going; d.sq = 1 + (s - .5) * .07 * going; d.rot = Math.sin(p / 2 * 2) * .035 * going; d.bend += .06 * going; d.tail *= 1.5; }
    }
    // quien espera: mira a los lados, descubre a quien llega y salta de alegría
    const look = smooth(.5, .8, t) * (1 - smooth(1.7, 1.95, t)); r.head += -.16 * look * Math.sin((t - .5) * 2.6); r.bend += -.07 * look * Math.sin((t - .5) * 2.6);
    const sur = smooth(1.9, 2.05, t) * (1 - smooth(2.2, 2.4, t)); r.sq *= 1 + .085 * sur; r.head += .1 * sur;
    for (const j of [2.35, 2.95, 3.5]) { const h = this.hopArc(t, j, .46); r.hop += h * U * .17; const pre = Math.exp(-Math.pow((t - j + .05) / .06, 2)) + Math.exp(-Math.pow((t - j - .5) / .06, 2)); r.sq *= 1 - .11 * pre + .06 * h; }
    r.cel = smooth(2.37, 2.42, t) * (1 - smooth(3.93, 3.98, t)); const lean = smooth(4., 4.4, t); r.bend += .1 * lean * (1 - smooth(5.6, 6, t)); r.tail *= 1 + lean * .6;
    // entrega: se agacha, toma impulso y lanza la carta hacia la cámara
    const cr = smooth(4.55, 4.95, t) * (1 - smooth(4.98, 5.08, t)); d.sq *= 1 - .15 * cr; d.bend -= .13 * cr; const th = this.hopArc(t, 5.02, .58); d.hop += th * U * .2; d.sq *= 1 + .085 * th; d.cel = smooth(5.06, 5.1, t) * (this.stage === "intro" ? 1 - smooth(6.6, 6.65, t) : 0);
    const ls = Math.exp(-Math.pow((t - 5.64) / .07, 2)); d.sq *= 1 - .1 * ls;
    const up = smooth(5.15, 5.5, t) * (1 - smooth(6.7, 7.2, t)); r.head += .13 * up; d.head += -.1 * up * (1 - d.cel);
    const S = this.stage, k = S === "intro" ? 0 : smooth(0, 1.1, t - this.stAt);
    if (S !== "intro") { // cerca de cámara, mirando el sobre
      const hug = S === "hug" ? smooth(.1, 1, t - this.stAt) : 0, z = S === "hug" ? 1 : S === "hero" ? k : 1;
      const zz = mix(1, 1.2, z * (1 - hug * .12)); d.s *= zz; r.s *= zz; const Y = gy - H * .135 * z * (1 - hug * .55); d.y = r.y = Y;
      d.x = mix(X1, mix(W * .19, W * .32, hug), z); r.x = mix(W * .75, mix(W * .8, W * .67, hug), z);
      const e = t - this.burstAt; if (e > 0 && e < 2.4) for (const [a, o] of [[d, 0], [r, .16]] as [Actor, number][]) { const h = this.hopArc(e, .08 + o, .5) + .7 * this.hopArc(e, .62 + o, .45) + .45 * this.hopArc(e, 1.12 + o, .4); a.hop += h * U * .2; a.sq *= 1 + .05 * h - .07 * Math.exp(-Math.pow((e - .6 - o) / .06, 2)); a.cel = smooth(.1 + o, .14 + o, e) * (1 - smooth(1.55 + o, 1.6 + o, e)); }
      if (S === "read") { d.head += .02; r.bend += .03 * Math.sin(t * .7); d.bend += .03 * Math.sin(t * .7 + 1); }
      if (hug) { const sw = Math.sin((t - this.stAt) * 2.1) * .055 * hug; d.bend += .15 * hug + sw; r.bend += .13 * hug - sw; d.head += -.12 * hug; r.head += -.1 * hug; d.blink = r.blink = Math.max(d.blink, smooth(.75, 1.1, t - this.stAt)); d.cel = r.cel = 0; }
    }
    // la carta en la boca, y después volando
    let env = null as any; const mx = lion ? .57 : .7, my = lion ? .765 : .5;
    if (this.stage === "intro") {
      const up2 = smooth(.1, 1, my), hold = { x: d.x + ((mx - .5) + d.bend * up2 * up2 * .42) * d.s + d.rot * -my * d.s * .9 + d.head * -.16 * d.s, y: d.y + d.hop + (my - .055 - .035) * d.sq * d.s };
      const f = clamp((t - 5.16) / 1.5); if (f <= 0) env = { x: hold.x, y: hold.y, rot: Math.sin(t * 7) * .05 * (going || .3) + d.rot, s: U * .27, a: t > .8 ? 1 : 0 };
      else { const e = 1 - Math.pow(1 - f, 2.2); env = { x: mix(hold.x, W * .5, e), y: mix(hold.y, H * .56, e) + Math.sin(f * Math.PI) * H * .13, rot: (1 - e) * 6.283 * 1.0 + Math.sin(f * 9) * .06 * (1 - f), s: mix(U * .27, W * .8, f * f * f), a: 1 - smooth(.93, 1, f) }; }
    }
    return { d, r, env };
  }
  private mark(k: string, on: boolean) { if (on && !this.landed.has(k)) { this.landed.add(k); this.onLand?.(k); } }
  private frame(n: number) {
    if (document.hidden) return; const dt = n - this.last; this.last = n; let t = this.t; if (this.o.still) t = this.stage === "intro" ? this.INTRO : Math.max(this.INTRO + 2, this.stAt + 2);
    if (dt > 30) this.slow++; else this.slow = Math.max(0, this.slow - .5); if (this.slow > 24 && this.q > .3) { this.slow = 0; this.q *= .75; this.size(); }
    this.draw(t); this.tick?.(this.t);
    this.mark("hop1", t > 2.82); this.mark("throw", t > 5.1);
    if (!this.thrown && t >= this.INTRO - .32) { this.thrown = true; this.onThrow?.(); }
  }
  private set(g: WebGLRenderingContext, k: string) { const P = this.P[k]; g.useProgram(P.p); return P.u; }
  private attr(g: WebGLRenderingContext, k: string, b: string, list: [string, number, number, number][]) {
    g.bindBuffer(g.ARRAY_BUFFER, this.B[b]); for (let i = 0; i < 4; i++) g.disableVertexAttribArray(i);
    for (const [n, c, st, of] of list) { const l = g.getAttribLocation(this.P[k].p, n); if (l < 0) continue; g.enableVertexAttribArray(l); g.vertexAttribPointer(l, c, g.FLOAT, false, st * 4, of * 4); }
  }
  private draw(t: number) {
    const { b, g, W, H, D } = this, p = this.pal, o = this.o; if (b.isContextLost() || g.isContextLost()) return;
    const hr = o.hour, day = hr > 6 && hr < 20.3, prog = day ? (hr - 6) / 14.3 : ((hr + 24 - 20.3) % 24) / 9.7; const sun = [mix(.14, .86, prog), .4 + Math.sin(prog * Math.PI) * (day ? .46 : .42)];
    const e = t - this.burstAt, fl = e > 0 && e < 3 ? smooth(0, .12, e) * Math.exp(-e * 1.5) : 0;
    let u = this.set(b, "bg"); this.attr(b, "bg", "bg", [["p", 2, 2, 0]]);
    b.uniform2f(u.uR, W, H); b.uniform1f(u.uT, t); b.uniform1f(u.uNight, p.night); b.uniform1f(u.uCloud, o.cloud); b.uniform1f(u.uHorizon, .4); b.uniform1f(u.uFlash, fl); b.uniform3fv(u.cTop, p.top); b.uniform3fv(u.cMid, p.mid); b.uniform3fv(u.cHor, p.hor); b.uniform3fv(u.cFar, p.far); b.uniform3f(u.uSun, sun[0], sun[1], 0); b.drawArrays(b.TRIANGLES, 0, 3);
    g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
    const A = this.actors(t), top = .29;
    // relleno de tierra para que no se vea el río entre los tallos
    const grass = (from: number, cnt: number) => { const u = this.set(g, "gr"); this.attr(g, "gr", "gr", [["a", 4, 7, 0], ["b", 3, 7, 4]]); g.uniform2f(u.uR, W, H); g.uniform1f(u.uT, o.still ? 0 : t); g.uniform1f(u.uTop, top); g.uniform3fv(u.g1, p.g1); g.uniform3fv(u.g2, p.g2); g.uniform3fv(u.uL, p.light); g.uniform4f(u.uF, A.d.x, A.d.y - A.d.hop * .5, A.r.x, A.r.y); g.drawArrays(g.TRIANGLES, from, cnt); };
    const quad = (tex: string | null, x: number, y: number, w: number, h: number, a: number, rot = 0, lit = true) => { const u = this.set(g, "qd"); this.attr(g, "qd", "quad", [["p", 2, 2, 0]]); g.uniform2f(u.uR, W, H); g.uniform2f(u.uPos, x, y); g.uniform2f(u.uSz, w, h); g.uniform1f(u.uRot, rot); g.uniform1f(u.uM, tex ? 1 : 0); g.uniform1f(u.uA, a); g.uniform3fv(u.uL, lit ? p.light : [1, 1, 1]); if (tex) g.bindTexture(g.TEXTURE_2D, this.T[tex]); g.drawArrays(g.TRIANGLES, 0, 6); };
    g.enable(g.SCISSOR_TEST); g.scissor(0, 0, W * D, H * top * D * .985); g.clearColor(p.g2[0], p.g2[1], p.g2[2], 1); g.clear(g.COLOR_BUFFER_BIT); g.disable(g.SCISSOR_TEST);
    const fr = clamp((top - (Math.max(A.d.y, A.r.y) / H - .004)) / (top + .03)), back = this.rows[Math.min(33, Math.max(0, Math.round(fr * 33)))], fb = clamp(Math.ceil((fr - .1) / .9 * 46), 0, 46); const flow = (a: number, n: number) => { const u = this.set(g, "fl"); this.attr(g, "fl", "fl", [["a", 4, 4, 0]]); g.uniform2f(u.uR, W, H); g.uniform1f(u.uT, o.still ? 0 : t); g.uniform1f(u.uTop, top); g.uniform1f(u.uD, D); g.uniform3fv(u.uL, p.light); g.drawArrays(g.POINTS, a, n); };
    grass(0, back); flow(0, fb); const sg = Math.min(W * .62, H * .3); quad("sign", W * .535, H * .2 + sg * .5, sg, sg, 1, Math.sin(t * .8) * .006);
    const spr = (a: Actor) => {
      quad(null, a.x + a.s * .02 * a.flip, a.y + a.s * .012, a.s * (.86 - a.hop / a.s), a.s * .12, .5 * (1 - clamp(a.hop / (a.s * .5)) * .5));
      const one = (n: Spr, al: number) => { if (al <= .01) return; const u = this.set(g, "sp"); this.attr(g, "sp", "mesh", [["p", 2, 2, 0]]); g.bindTexture(g.TEXTURE_2D, this.T[n]);
        g.uniform2f(u.uR, W, H); g.uniform2f(u.uPos, a.x, a.y + a.hop); g.uniform1f(u.uS, a.s); g.uniform1f(u.uFlip, a.flip); g.uniform1f(u.uBend, a.bend); g.uniform1f(u.uSq, a.sq); g.uniform1f(u.uBreath, Math.sin(t * 2.1 + a.flip)); g.uniform1f(u.uRot, a.rot); g.uniform1f(u.uHead, a.head); g.uniform1f(u.uTail, a.tail); g.uniform4fv(u.uTailP, TAIL[n]);
        g.uniform3fv(u.uL, p.light); g.uniform1f(u.uNight, p.night); g.uniform1f(u.uBlink, EYES[n] ? a.blink : 0); g.uniform1f(u.uA, al); g.uniform1f(u.uSide, sun[0] > a.x / W ? 1 : -1); g.uniform1f(u.uGlow, fl * 1.6); const E = EYES[n] ?? [[2, 2, .01, .01], [2, 2, .01, .01]]; g.uniform4fv(u.uE1, E[0]); g.uniform4fv(u.uE2, E[1]); g.drawArrays(g.TRIANGLES, 0, this.N.mesh); };
      const c = (a.base + "_cel") as Spr; if (a.cel > .5) one(c, 1); else one(a.base, 1);
    };
    spr(A.r); spr(A.d); if (A.env && A.env.a > 0 && !this.inFront(t)) quad("env", A.env.x, A.env.y, A.env.s, A.env.s * .68, A.env.a, A.env.rot);
    grass(back, this.N.gr - back); if (fb < 46) flow(fb, 46 - fb);
    const pts = (k: number, n: number, c = this.burstC, t0 = this.burstAt) => { const u = this.set(g, "pt"); this.attr(g, "pt", "pt", [["a", 4, 4, 0]]); g.uniform2f(u.uR, W, H); g.uniform1f(u.uT, t); g.uniform1f(u.uK, k); g.uniform1f(u.uD, D); g.uniform1f(u.uT0, t0); g.uniform1f(u.uNight, p.night); g.uniform2f(u.uC, c[0] * W, c[1] * H); g.drawArrays(g.POINTS, 0, n); };
    if (o.rain < .15) pts(0, p.night > .4 ? 46 : 34);
    if (o.rain > .05 && !o.still) { const u = this.set(g, "rn"); this.attr(g, "rn", "rn", [["a", 4, 4, 0]]); g.uniform2f(u.uR, W, H); g.uniform1f(u.uT, t); g.uniform3fv(u.uL, p.light); g.lineWidth(1); g.drawArrays(g.LINES, 0, Math.round(mix(60, 260, o.rain)) * 2); }
    if (e > 0 && e < 4.5 && !o.still) { pts(2, 90); pts(1, 40); }
    if (this.stage === "hug" && !o.still) { const h = t - this.stAt - .7; if (h > 0) for (let i = 0; i < 2; i++) { const cyc = 3.6, off = i * 1.8, k = Math.floor((h - off) / cyc); if (h > off) pts(1, 16, [.5, .33], this.stAt + .7 + off + k * cyc); } }
    if (A.env && A.env.a > 0 && this.inFront(t)) quad("env", A.env.x, A.env.y, A.env.s, A.env.s * .68, A.env.a, A.env.rot, A.env.s < W * .5);
  }
  private inFront(t: number) { return t > 5.16; }
}

function envTex() { // el sobre chico que lleva en la boca (mismo diseño que el grande)
  const c = document.createElement("canvas"); c.width = 512; c.height = 512; const x = c.getContext("2d")!; x.scale(1, 512 / 348); x.beginPath(); (x as any).roundRect(4, 4, 504, 340, 20); x.clip();
  let g = x.createLinearGradient(0, 0, 0, 348); g.addColorStop(0, "#F7E7CB"); g.addColorStop(1, "#E9CFA4"); x.fillStyle = g; x.fillRect(0, 0, 512, 348);
  x.fillStyle = "rgba(160,110,60,.13)"; x.beginPath(); x.moveTo(0, 348); x.lineTo(220, 180); x.lineTo(292, 180); x.lineTo(512, 348); x.fill();
  x.shadowColor = "rgba(90,50,10,.4)"; x.shadowBlur = 14; x.shadowOffsetY = 5; g = x.createLinearGradient(0, 0, 0, 210); g.addColorStop(0, "#FBF0DA"); g.addColorStop(1, "#EFD9B2"); x.fillStyle = g; x.beginPath(); x.moveTo(0, 0); x.lineTo(236, 200); x.quadraticCurveTo(256, 214, 276, 200); x.lineTo(512, 0); x.fill();
  g = x.createRadialGradient(240, 178, 6, 256, 194, 54); g.addColorStop(0, "#F0705A"); g.addColorStop(.6, "#D2432F"); g.addColorStop(1, "#A92C1D"); x.fillStyle = g; x.beginPath(); x.arc(256, 194, 48, 0, 7); x.fill(); x.shadowColor = "transparent"; x.fillStyle = "#A02A1B"; x.beginPath(); x.moveTo(256, 220); x.bezierCurveTo(216, 194, 230, 164, 256, 182); x.bezierCurveTo(282, 164, 296, 194, 256, 220); x.fill(); return c;
}
