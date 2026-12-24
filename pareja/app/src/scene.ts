// Escena viva de Nosotros: cielo según la hora y el clima, río, pasto y las dos mascotas, todo dibujado con WebGL.
// Las mascotas son dibujos fijos; se mueven deformando una malla (respirar, doblar el cuerpo, saltar, mover la cola y pestañear).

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
  float disk=smoothstep(.062,.058,r);
  if(uNight>.4){ // luna con manchas
    float m=.86+.14*smoothstep(.35,.65,ns(d*40.+3.)); c=mix(c,vec3(.97,.96,.9)*m,disk*(1.-uCloud*.55));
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
uniform vec2 uR,uPos; uniform float uS,uFlip,uBend,uSq,uBreath,uRot,uHead,uTail; uniform vec4 uTailP,uHat; // uHat: gorrito puesto en (x,y) de la mascota, con tamaño y giro
void main(){
  uv=p; vec2 P=p; if(uHat.z>0.){ vec2 h=(p-vec2(.5,.76))*uHat.z; float ca=cos(uHat.w),sa=sin(uHat.w); P=uHat.xy+mat2(ca,sa,-sa,ca)*h; }
  float y=1.-P.y; // y: 0 pies, 1 cabeza
  vec2 q=vec2(P.x-.5,y-.055);
  q.x*=1.+uBreath*.022*exp(-pow((y-.42)/.2,2.)); q.y*=1.+uBreath*.008*y;
  q.y*=uSq; q.x*=1./sqrt(uSq);
  float up=smoothstep(.1,1.,y); q.x+=uBend*up*up*.42; q.y-=abs(uBend)*up*up*.07;
  float hd=smoothstep(.6,.86,y); vec2 c=vec2(uBend*.2,.68); vec2 r=q-c; float a=uHead*hd; q=c+mat2(cos(a),-sin(a),sin(a),cos(a))*r;
  float tw=exp(-dot((P-uTailP.xy)/uTailP.zw,(P-uTailP.xy)/uTailP.zw)); q+=vec2(-.25,1.)*uTail*tw*.11;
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
  col+=uL*rim*.2; col+=vec3(1.,.72,.4)*uGlow*c.a*.2*smoothstep(.1,.9,vy);
  gl_FragColor=vec4(col,c.a)*uA;
}`;

// Pasto: triángulos que se mecen y se abren donde pisan las mascotas.
const GR_VS = `
attribute vec4 a; attribute vec3 b; // a: x(0-1), fila(0-1), punta(0|1), lado ; b: alto, fase, tono
uniform vec2 uR; uniform float uT,uTop,uGap; uniform vec4 uF; varying vec3 vc; uniform vec3 g1,g2,uL;
void main(){
  float row=a.y; float y0=mix(uTop,-.03,row)*uR.y; float sz=mix(.4,1.,row)*uR.y*.085*b.x; float bank=uGap*(.62+.75*row)+.014*sin(row*9.+step(.5,a.x)*2.); float inR=step(.001,uGap)*(1.-smoothstep(bank-.012,bank+.012,abs(a.x*1.2-.1-.5))); sz*=1.-inR; float x=(a.x*1.2-.1)*uR.x;
  float wind=sin(uT*1.3+a.x*9.+row*3.)*.55+sin(uT*2.9+b.y*6.28+a.x*21.)*.22; float dx=wind*sz*.3+(b.y-.5)*sz*.8;
  for(int i=0;i<2;i++){ vec2 f=i==0?uF.xy:uF.zw; float d=(x-f.x)/(uR.x*.11); float e=(y0-f.y)/(uR.y*.035); float w=exp(-d*d-e*e); dx+=sign(d)*w*sz*.8; sz*=1.-.5*w; }
  vec2 p=a.z>.5?vec2(x+dx,y0+sz):vec2(x+a.w*sz*.055*1.5,y0); vc=mix(g2*mix(1.,.72,row),mix(g1,uL,.12),a.z*.8+b.z*.24)*(.86+b.z*.28);
  gl_Position=vec4(p/uR*2.-1.,0.,1.);
}`;
const GR_FS = `precision highp float;varying vec3 vc;void main(){gl_FragColor=vec4(vc,1.);}`;

// Partículas: 0 polen/luciérnagas, 1 corazones, 2 chispas del sobre.
const PT_VS = `
attribute vec4 a; uniform vec2 uR; uniform float uT,uK,uD,uT0,uNight; uniform vec2 uC; varying float al; varying vec3 vs; varying float rot;
void main(){ vec2 p; float s; rot=0.; vs=a.xyz;
  if(uK>5.5){ float k=clamp((uT-uT0)/.8,0.,1.), h=1.-pow(1.-k,2.); float d=a.y*a.y*.1*(1.-k*.5); p=vec2(uC.x+(a.x-.5)*.02*uR.x*a.y+sin(h*9.+uC.x)*.004*uR.x,max(.42*uR.y,mix(.42*uR.y,uC.y,h)-d*uR.y)); s=mix(8.,3.5,a.y)*uD; al=(1.-a.y*.75)*(1.-smoothstep(.8,1.1,uT-uT0))*smoothstep(0.,.05,k); }
  else if(uK>4.5){ float t=uT-uT0; float k=clamp(t/2.5,0.,1.); float an=a.x*6.283; p=uC+vec2(cos(an),sin(an)*.8+.15)*(.45+.55*a.y)*uR.x*.2*(1.-pow(1.-k,2.6))-vec2(0.,.2*k*k*uR.y); s=mix(5.,10.,a.z)*uD*(1.-.4*k); al=step(0.,t)*(1.-smoothstep(.45,1.,k))*(.75+.25*sin(uT*30.+a.w*40.)); }
  else if(uK>3.5){ float k=fract(a.y+uT*(.035+.035*a.w)); p=vec2(fract(a.x+uT*.012+.05*sin(uT*.7+a.z*20.)*(.5+a.w)),1.04-k)*uR; s=mix(9.,18.,a.z)*uD; al=smoothstep(0.,.08,k)*(1.-smoothstep(.72,.94,k)); rot=uT*(.7+a.w)+a.z*9.; }
  else if(uK>2.5){ float t=uT-uT0; float k=clamp(t/2.5,0.,1.); float an=a.x*6.283; p=uC+vec2(cos(an),sin(an))*(.35+.65*sqrt(a.y))*uR.x*.21*(1.-pow(1.-k,3.))-vec2(0.,.07*k*k*uR.y); s=mix(6.,12.,a.z)*uD*(1.-.45*k); al=step(0.,t)*(1.-smoothstep(.4,1.,k))*(.72+.28*sin(uT*28.+a.w*40.)); }
  else if(uK<.5){ p=vec2(fract(a.x+sin(uT*.13+a.z*6.28)*.05+uT*.004),mix(.05,.62,fract(a.y+uT*.008*(a.w+.3)))+.012*sin(uT*.8+a.z*20.))*uR; s=mix(2.2,5.5,a.w)*uD*mix(.75,1.6,uNight); al=mix(.5,pow(.5+.5*sin(uT*(1.+a.w)+a.z*30.),3.),uNight); }
  else { float t=uT-uT0-a.w*.5; float L=uK<1.5?3.4:1.5; float k=clamp(t/L,0.,1.); float an=a.x*6.283; float sp=(.25+a.y)*uR.x*(uK<1.5?.62:.72);
    p=uC+vec2(cos(an),sin(an)*.8+.35)*sp*(1.-pow(1.-k,3.))+vec2(sin(uT*2.+a.z*9.)*8.*uD*k,(uK<1.5?.16*k:-.1*k*k)*uR.y);
    s=(uK<1.5?mix(9.,27.,a.z):mix(2.,6.,a.z))*uD*(1.-.35*k); al=t<0.?0.:smoothstep(0.,.06,k)*(1.-smoothstep(.55,1.,k)); rot=sin(uT*1.6+a.z*12.)*.45; }
  gl_PointSize=s; gl_Position=vec4(p/uR*2.-1.,0.,1.); }`;
const PT_FS = `
precision highp float; uniform float uK,uNight; uniform vec3 uCol; varying float al; varying vec3 vs; varying float rot;
void main(){ vec2 q=gl_PointCoord*2.-1.; q.y=-q.y;
  if(uK>3.5&&uK<4.5){ q=mat2(cos(rot),-sin(rot),sin(rot),cos(rot))*q; q.y/=.45+.55*abs(cos(rot*.6)); float d=length(vec2(q.x,abs(q.y)+.55)); float m=1.-smoothstep(.95,1.06,d); vec3 c=uCol*mix(.72,1.18,vs.z)*mix(1.,.5,uNight); c*=1.-.25*smoothstep(.07,.0,abs(q.y)); gl_FragColor=vec4(c,1.)*m*al; }
  else if(uK>2.5){ float r=length(q); vec3 c=mix(uCol*uCol,vec3(1.),.55*exp(-r*r*26.)); gl_FragColor=vec4(c,0.)*exp(-r*r*4.)*smoothstep(1.,.6,r)*al*1.5; }
  else if(uK>.5&&uK<1.5){ q=mat2(cos(rot),-sin(rot),sin(rot),cos(rot))*q*1.18; q.y-=.06; float x=abs(q.x); float d=q.x*q.x+pow(q.y*1.12-sqrt(x)*.62,2.); float m=smoothstep(.8,.68,d); vec3 c=mix(vec3(.93,.25,.24),vec3(1.,.56,.55),vs.z); c+=.28*smoothstep(.34,0.,length(q-vec2(-.3,.36))); gl_FragColor=vec4(c,1.)*m*al; }
  else { float r=length(q); float g=exp(-r*r*4.5)*smoothstep(1.,.7,r); vec3 c=uK<.5?mix(vec3(1.,.98,.86),vec3(.86,1.,.45),uNight):vec3(1.,.83,.5); gl_FragColor=vec4(c,.0)*g*al*(uK<.5?mix(.5,1.,uNight):1.2); } }`;
// Lluvia y planos simples (sombra, cartel, sobre).
const RN_VS = `attribute vec4 a;uniform vec2 uR;uniform float uT;varying float al;void main(){float sp=mix(1.1,1.9,a.z);float y=fract(a.y-uT*sp);float L=mix(.018,.045,a.z);vec2 p=vec2(fract(a.x)*1.2-.1-(1.-y)*.05,y*1.1);p+=a.w*vec2(.045,1.)*L;al=mix(.22,.6,a.z)*a.w;gl_Position=vec4(p*2.-1.,0.,1.);}`;
const RN_FS = `precision highp float;varying float al;uniform vec3 uL;void main(){gl_FragColor=vec4(mix(uL,vec3(1.),.5),1.)*al;}`;
const QD_VS = `attribute vec2 p;varying vec2 uv;uniform vec2 uR,uPos,uSz;uniform float uRot;void main(){uv=p;vec2 q=vec2(p.x-.5,.5-p.y)*uSz;q=mat2(cos(uRot),-sin(uRot),sin(uRot),cos(uRot))*q;gl_Position=vec4((uPos+q)/uR*2.-1.,0.,1.);}`;
const QD_FS = `precision highp float;varying vec2 uv;uniform sampler2D uX;uniform float uA;void main(){float r=length((uv-.5)*2.);gl_FragColor=vec4(0.,0.,0.,1.)*smoothstep(1.,.05,r)*uA;}`;
// Tierra de las orillas, con el río en el medio cuando están lejos.
const LD_FS = `precision highp float;varying vec2 uv;uniform float uGap;uniform vec3 g2,uL;void main(){float row=uv.y;float x=abs(uv.x-.5);float bank=uGap*(.62+.75*row)+.014*sin(row*9.+step(.5,uv.x)*2.);float k=uGap<.001?1.:smoothstep(bank,bank+.006,x);float e=uGap<.001?0.:1.-smoothstep(bank,bank+.018,x);gl_FragColor=vec4(mix(g2,mix(g2,uL,.45),e*.8),1.)*k;}`;

type Spr = "leon" | "leon_cel" | "terrier" | "terrier_cel";
const EYES: Record<Spr, number[][] | null> = {
  leon: [[.5117, .1094, .024, .0235], [.6387, .1025, .021, .021]], terrier: [[.7031, .2383, .017, .0175], [.8418, .2598, .016, .0165]], leon_cel: null, terrier_cel: null,
};
// Dónde va el gorrito en cada dibujo: x, y (de arriba hacia abajo), ancho y giro.
const HATS: Record<string, number[][]> = { leon: [[.575, .075, .215, .02]], leon_cel: [[.572, .07, .185, .1]], terrier: [[.745, .165, .225, .06]], terrier_cel: [[.478, .138, .18, -.02]], hug: [[.335, .175, .2, -.12], [.548, .125, .225, .16]], leon_sleep: [[.655, .5, .235, .12]], terrier_sleep: [[.755, .345, .235, .32]] };
const TAIL: Record<Spr, number[]> = { leon: [.12, .78, .13, .09], leon_cel: [.14, .8, .13, .09], terrier: [.17, .32, .14, .12], terrier_cel: [.34, .64, .07, .08] };

type Actor = { base: "leon" | "terrier"; x: number; y: number; s: number; flip: number; bend: number; sq: number; rot: number; head: number; tail: number; cel: number; blink: number; hop: number; zz?: boolean };
const GY = .185; // altura del piso: deja lugar al texto de abajo
export type Mood = "together" | "near" | "far";
export type SceneState = { me: "leon" | "terrier"; mood: Mood; hour: number; cloud: number; rain: number; sleep: boolean; fx?: SeasonFx };
export type SeasonFx = { season: "verano" | "otono" | "invierno" | "primavera"; xmas: boolean; fire: number };
const TINT = { verano: [[.56, .68, .3], 0], otono: [[.66, .47, .2], .42], invierno: [[.56, .62, .56], .34], primavera: [[.5, .74, .34], .16] } as const;
const EVERY = [1, .85, .42, .22]; // segundos entre cohetes: Nochebuena, 31, medianoche
const FIRE = [[1, .42, .36], [1, .8, .36], [.45, .85, 1], [.62, 1, .55], [1, .55, .85], [.8, .7, 1]];
// Época del año en el hemisferio sur, adornos de Navidad del 24 al 30 y cohetes el 31.
export function seasonFx(d: Date): SeasonFx {
  const m = d.getMonth() + 1, day = d.getDate(), h = d.getHours(), x = m * 100 + day;
  const season = x >= 1221 || x < 320 ? "verano" : x < 621 ? "otono" : x < 921 ? "invierno" : "primavera";
  return { season, xmas: x >= 1224 && x <= 1230, fire: (x === 1231 && h === 23 && d.getMinutes() >= 50) || (x === 101 && h === 0) ? 3 : (x === 1231 && h >= 20) || (x === 101 && h < 3) ? 2 : (x === 1224 && h >= 23) || (x === 1225 && h < 2) ? 1 : 0 };
}

// Guirnalda de luces para las fiestas.
export const garland = () => { const col = ["#FF5B4D", "#FFC93F", "#5BD06B", "#5AB6FF", "#FF8FC2"]; let h = ""; for (let s = 0; s < 2; s++) for (let i = 0; i < 7; i++) { const u = (i + .5) / 7; h += `<i style="left:${(s + u) * 50}%;top:${4 + 120 * u * (1 - u)}px;--c:${col[(s * 7 + i) % 5]};--d:${((i * 7 + s * 3) % 10) / 6}s"></i>`; } return `<div class="gar" aria-hidden="true"><svg viewBox="0 0 100 40" preserveAspectRatio="none"><path d="M0 4Q25 64 50 4Q75 64 100 4" fill="none" stroke="currentColor" stroke-width="1.6" vector-effect="non-scaling-stroke"/></svg>${h}</div>`; };
export class PetScene {
  readonly el = document.createElement("div");
  private bgC = document.createElement("canvas"); private fgC = document.createElement("canvas"); private b!: WebGLRenderingContext; private g!: WebGLRenderingContext;
  private P: Record<string, { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> }> = {}; private B: Record<string, WebGLBuffer> = {}; private N: Record<string, number> = {}; private rows: number[] = []; private T: Record<string, WebGLTexture> = {};
  private W = 1; private H = 1; private D = 1; private q = .7; private slow = 0; private raf = 0; private last = 0; private t0 = performance.now(); private ready = false; private busy = false; private bgAt = 0;
  private st: SceneState = { me: "leon", mood: "near", hour: 12, cloud: .2, rain: 0, sleep: false }; private pal = palette(12, .2); private moodAt = -9; private meet = false; private from: Mood = "near"; private tapAt = [-99, -99]; private burstAt = -99; private burstC = [.5, .5];
  private still = matchMedia("(prefers-reduced-motion:reduce)").matches;
  constructor() {
    this.el.className = "petsc"; this.el.append(this.bgC, this.fgC); this.el.insertAdjacentHTML("beforeend", '<div class="pz a" aria-hidden="true"><i>z</i><i>z</i></div><div class="pz b" aria-hidden="true"><i>z</i><i>z</i></div>' + garland());
    this.el.addEventListener("click", (e) => { if ((e.target as HTMLElement).closest("button,[data-act]")) return; const r = this.el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, t = this.now(); this.tapAt[x < .5 ? 0 : 1] = t; if (this.st.mood === "together") this.tapAt = [t, t]; this.burstAt = t; this.burstC = [x, .5]; navigator.vibrate?.(14); });
    for (const c of [this.bgC, this.fgC]) c.addEventListener("webglcontextlost", (e) => { e.preventDefault(); this.ready = false; }); for (const c of [this.bgC, this.fgC]) c.addEventListener("webglcontextrestored", () => { if (this.b?.isContextLost() || this.g?.isContextLost()) return; void this.init().then((ok) => { if (ok && this.el.isConnected) { this.stop(); this.loop(); } }); });
    new ResizeObserver(() => this.size()).observe(this.el);
  }
  private now() { return (performance.now() - this.t0) / 1000; }
  set(s: SceneState) { if (s.mood !== this.st.mood) { this.from = this.st.mood; this.meet = this.ready && !this.still; if (!this.meet) this.moodAt = -9; } this.st = s; this.el.classList.toggle("slp", s.sleep && s.mood !== "together"); this.pal = palette(s.hour, s.cloud); this.bgAt = 0; const [tc, tk] = TINT[s.fx?.season ?? "verano"], dim = 1 - this.pal.night * .78; this.pal.g1 = this.pal.g1.map((v, i) => mix(v, tc[i] * dim, tk)); this.pal.g2 = this.pal.g2.map((v, i) => mix(v, tc[i] * dim * .5, tk)); this.el.classList.toggle("xm", !!s.fx?.xmas); this.el.classList.toggle("dk", this.pal.night > .4); }
  private prog(g: WebGLRenderingContext, k: string, vs: string, fs: string) {
    const mk = (t: number, s: string) => { const x = g.createShader(t)!; g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw new Error(k + ": " + g.getShaderInfoLog(x)); return x; };
    const p = g.createProgram()!; g.attachShader(p, mk(g.VERTEX_SHADER, vs)); g.attachShader(p, mk(g.FRAGMENT_SHADER, fs)); g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(k + ": " + g.getProgramInfoLog(p));
    const u: Record<string, WebGLUniformLocation | null> = {}; const n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = g.getActiveUniform(p, i)!; u[a.name] = g.getUniformLocation(p, a.name); } this.P[k] = { p, u };
  }
  private buf(g: WebGLRenderingContext, k: string, d: number[], comps: number) { const b = g.createBuffer()!; g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Float32Array(d), g.STATIC_DRAW); this.B[k] = b; this.N[k] = d.length / comps; }
  private tex(k: string, src: TexImageSource) { const g = this.g, t = g.createTexture()!; g.bindTexture(g.TEXTURE_2D, t); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, src); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); this.T[k] = t; }
  async init(): Promise<boolean> {
    if (this.busy) return false; this.busy = true;
    try {
      const b = this.bgC.getContext("webgl", { antialias: false, alpha: false, preserveDrawingBuffer: true }), g = this.fgC.getContext("webgl", { antialias: true, alpha: true, premultipliedAlpha: true }); if (!b || !g) return false; this.b = b; this.g = g;
      this.prog(b, "bg", BG_VS, BG_FS); this.prog(g, "sp", SP_VS, SP_FS); this.prog(g, "gr", GR_VS, GR_FS); this.prog(g, "pt", PT_VS, PT_FS); this.prog(g, "rn", RN_VS, RN_FS); this.prog(g, "qd", QD_VS, QD_FS); this.prog(g, "ld", QD_VS, LD_FS);
      this.buf(b, "bg", [-1, -1, 3, -1, -1, 3], 2); const M = 24, m: number[] = []; for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) { const a = x / M, c = y / M, e = 1 / M; m.push(a, c, a + e, c, a, c + e, a + e, c, a + e, c + e, a, c + e); } this.buf(g, "mesh", m, 2); this.buf(g, "quad", [0, 0, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1], 2);
      let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const gr: number[] = []; this.rows = [];
      for (let r = 0; r < 22; r++) { const row = r / 21, n = Math.round(mix(190, 100, row)); for (let i = 0; i < n; i++) { const x = (i + rnd()) / n, h = .55 + rnd() * .75, ph = rnd(), tn = rnd(); for (const [tip, sd] of [[0, -1], [0, 1], [1, 0]]) gr.push(x, clamp(row + (rnd() - .5) * .01), tip, sd * mix(1.6, 1, row), h, ph, tn); } this.rows.push(gr.length / 7); } this.buf(g, "gr", gr, 7);
      const pt: number[] = []; for (let i = 0; i < 60; i++) pt.push(rnd(), rnd(), rnd(), rnd()); this.buf(g, "pt", pt, 4); const rn: number[] = []; for (let i = 0; i < 170; i++) { const x = rnd(), y = rnd(), z = rnd(); rn.push(x, y, z, 0, x, y, z, 1); } this.buf(g, "rn", rn, 4);
      const load = (s: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(s)); i.src = s; });
      const im = await Promise.all(["pets/leon", "pets/leon_cel", "pets/terrier", "pets/terrier_cel", "pets/hug", "icons/leon_sleep", "icons/terrier_sleep"].map((x) => load(x + ".png"))); (["leon", "leon_cel", "terrier", "terrier_cel"]).forEach((k, i) => this.tex(k, im[i]));
      this.tex("hug", im[4]); ["leon_sleep", "terrier_sleep"].forEach((k, i) => { const c = document.createElement("canvas"); c.width = c.height = 512; c.getContext("2d")!.drawImage(im[5 + i], 0, 0, 512, 512); this.tex(k, c); });
      this.ready = true; this.size(); this.el.classList.add("ok"); return true;
    } catch (e) { console.warn("escena", e); return false; } finally { this.busy = false; }
  }
  // Árbol y gorritos: solo se bajan en las fiestas.
  private xm = 0;
  private async loadXmas() { if (this.xm) return; this.xm = 1; const ks = ["hat", "tree", "tree_l"]; try { const im = await Promise.all(ks.map((k) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = `pets/${k}.png`; }))); ks.forEach((k, n) => this.tex(k, im[n])); } catch { this.xm = 0; } }
  private size() {
    this.W = this.el.clientWidth || this.W; this.H = this.el.clientHeight || this.H; this.D = Math.min(2, window.devicePixelRatio || 1); const k = this.q * Math.min(1.5, this.D);
    this.bgC.width = Math.round(this.W * k); this.bgC.height = Math.round(this.H * k); this.fgC.width = Math.round(this.W * this.D); this.fgC.height = Math.round(this.H * this.D); if (!this.ready) return; this.b.viewport(0, 0, this.bgC.width, this.bgC.height); this.g.viewport(0, 0, this.fgC.width, this.fgC.height); this.bgAt = 0; this.draw(this.now());
  }
  private treeX = -1; private treeAt = 0;
  preload() { if (!this.ready) void this.init(); }
  // Solo dibuja mientras está en pantalla: al cambiar de pestaña, taparla o salir de la app, se detiene.
  start() { if (this.raf) return; if (!this.ready) { void this.init().then((ok) => { if (ok) this.loop(); }); return; } this.loop(); }
  stop() { cancelAnimationFrame(this.raf); this.raf = 0; }
  private loop() { if (this.raf) return; this.last = 0; const f = (n: number) => { if (!this.el.isConnected || !this.ready) { this.raf = 0; return; } this.raf = requestAnimationFrame(f); if (n - this.last < 30 || document.hidden) return; const dt = n - this.last; this.last = n; if (this.still && this.bgAt) return;
    const r = this.el.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return; if (dt > 60 && dt < 400) this.slow++; else this.slow = Math.max(0, this.slow - .5); if (this.slow > 20 && this.q > .35) { this.slow = 0; this.q *= .7; this.size(); } this.draw(this.still ? 3 : this.now()); }; this.raf = requestAnimationFrame(f); }
  private actors(t: number): Actor[] {
    const { W, H, st } = this, U = Math.min(H * .56, W * .42), gy = H * GY, other = st.me === "leon" ? "terrier" : "leon"; const run = st.mood === "together" ? clamp((t - this.moodAt) / .9) : 1;
    const far = (run < 1 ? this.from : st.mood) === "far", x = mix(far ? .2 : .3, .42, run < 1 ? run * run : 0); const ar = [[st.me, x, 1], [other, 1 - x, -1]] as ["leon" | "terrier", number, number][];
    return ar.map(([base, px, flip], i) => { const e = t - this.tapAt[i]; const sleep = st.sleep && run >= 1 && !(e > 0 && e < 2.6);
      const o = i * 1.7, dog = base === "terrier", T = t + o; const bl = (p: number, off: number) => { const k = (T + off) % p; return k < .17 ? Math.sin(k / .17 * Math.PI) : 0; };
      const a: Actor = { base, x: px * W, y: gy, s: U * (dog ? .92 : 1) * (far ? .82 : 1), flip, bend: Math.sin(T * 1.1) * .035, sq: 1, rot: 0, head: Math.sin(T * .7) * .04, tail: Math.sin(T * (dog ? 9 : 3)) * .5, cel: 0, blink: Math.max(bl(3.9, 0), bl(9.7, 1.2)), hop: 0 };
      if (run < 1) { a.cel = 1; a.hop = Math.abs(Math.sin(run * Math.PI * 3)) * U * .1; a.rot = Math.sin(run * Math.PI * 6) * .07; return a; } // corren a encontrarse
      if (sleep) { a.zz = true; a.sq = 1 + Math.sin(T * 1.15) * .022; a.bend = a.head = a.tail = 0; a.y -= U * .12; } // de noche duermen echados
      else { const c = (T * 1 + i * 5.5) % 11; // cada tanto, uno saluda o da un saltito
        if (far) { if (c < 1.9) a.cel = 1; if (c < 1.8) { const k = Math.abs(Math.sin(c * 5.2)); a.hop = k * U * .07; a.rot = Math.sin(c * 10.4) * .05; } }
        else if (c < 1.1) { const k = c / 1.1; a.head -= .16 * Math.sin(k * Math.PI); a.bend += .1 * Math.sin(k * Math.PI); } else if (dog && c > 5 && c < 5.45) a.hop = Math.sin((c - 5) / .45 * Math.PI) * U * .09; }
      if (e > 0 && e < 1.5) { a.blink = 0; a.bend *= .3; for (const [q, d, h] of [[.02, .46, .2], [.52, .42, .13], [.98, .36, .07]]) { const k = (e - q) / d; if (k > 0 && k < 1) { a.hop += 4 * k * (1 - k) * U * h; a.sq *= 1 + .16 * k * (1 - k); } if (Math.abs(e - q - d) < .07) a.sq *= .94; } a.cel = e < 1.38 ? 1 : 0; }
      return a;
    });
  }
  private use(g: WebGLRenderingContext, k: string, b: string, list: [string, number, number, number][]) { const P = this.P[k]; g.useProgram(P.p); g.bindBuffer(g.ARRAY_BUFFER, this.B[b]); for (let i = 0; i < 4; i++) g.disableVertexAttribArray(i); for (const [n, c, st, of] of list) { const l = g.getAttribLocation(P.p, n); if (l < 0) continue; g.enableVertexAttribArray(l); g.vertexAttribPointer(l, c, g.FLOAT, false, st * 4, of * 4); } return P.u; }
  private draw(t: number) {
    const { b, g, W, H, D, pal: p, st } = this; if (!this.ready || b.isContextLost() || g.isContextLost()) return; if (st.fx?.xmas && !this.T.tree) void this.loadXmas(); const hr = st.hour, day = hr > 6 && hr < 20, k = day ? (hr - 6) / 14 : ((hr + 4) % 24) / 10; const sun = [mix(.16, .84, k), .56 + Math.sin(k * Math.PI) * .12], hz = .5, top = .41;
    if (!this.bgAt || t - this.bgAt > .066) { this.bgAt = t || .001; const u = this.use(b, "bg", "bg", [["p", 2, 2, 0]]); b.uniform2f(u.uR, W, H); b.uniform1f(u.uT, t); b.uniform1f(u.uNight, p.night); b.uniform1f(u.uCloud, st.cloud); b.uniform1f(u.uHorizon, hz); b.uniform1f(u.uFlash, st.fx?.fire && !this.still ? (st.fx.fire > 1 ? .32 : .5) * Math.exp(-((t / EVERY[st.fx.fire]) % 1) * 4) : 0); b.uniform3fv(u.cTop, p.top); b.uniform3fv(u.cMid, p.mid); b.uniform3fv(u.cHor, p.hor); b.uniform3fv(u.cFar, p.far); b.uniform3f(u.uSun, sun[0], sun[1], 0); b.drawArrays(b.TRIANGLES, 0, 3); }
    g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); if (this.meet) { this.meet = false; this.moodAt = t; if (st.mood === "together") { this.burstAt = t + .85; this.burstC = [.5, .5]; } } const run = st.mood === "together" ? clamp((t - this.moodAt) / .9) : 1; const gap = st.mood === "far" ? .17 : run < 1 && this.from === "far" ? .17 * (1 - smooth(0, .75, run)) : 0; const A = this.actors(t);
    { const u = this.use(g, "ld", "quad", [["p", 2, 2, 0]]); g.uniform2f(u.uR, W, H); g.uniform2f(u.uPos, W / 2, H * top / 2); g.uniform2f(u.uSz, W, H * top); g.uniform1f(u.uRot, 0); g.uniform1f(u.uGap, gap / 1); g.uniform3fv(u.g2, p.g2); g.uniform3fv(u.uL, p.light); g.drawArrays(g.TRIANGLES, 0, 6); }
    const grass = (f: number, n: number) => { const u = this.use(g, "gr", "gr", [["a", 4, 7, 0], ["b", 3, 7, 4]]); g.uniform2f(u.uR, W, H); g.uniform1f(u.uT, t); g.uniform1f(u.uTop, top); g.uniform1f(u.uGap, gap); g.uniform3fv(u.g1, p.g1); g.uniform3fv(u.g2, p.g2); g.uniform3fv(u.uL, p.light); g.uniform4f(u.uF, A[0].x, A[0].y, A[1].x, A[1].y); g.drawArrays(g.TRIANGLES, f, n); };
    const row = this.rows[Math.min(21, Math.round((top - GY + .015) / (top + .03) * 21))]; grass(0, row);
    const shadow = (x: number, y: number, w: number, al: number) => { const u = this.use(g, "qd", "quad", [["p", 2, 2, 0]]); g.uniform2f(u.uR, W, H); g.uniform2f(u.uPos, x, y); g.uniform2f(u.uSz, w, w * .15); g.uniform1f(u.uRot, 0); g.uniform1f(u.uA, al); g.drawArrays(g.TRIANGLES, 0, 6); };
    const spr = (n: string, a: Actor, al = 1, hat?: number[]) => { const u = this.use(g, "sp", "mesh", [["p", 2, 2, 0]]); g.bindTexture(g.TEXTURE_2D, this.T[hat ? "hat" : n]); g.uniform4fv(u.uHat, hat ?? [0, 0, 0, 0]); g.uniform2f(u.uR, W, H); g.uniform2f(u.uPos, a.x, a.y + a.hop); g.uniform1f(u.uS, a.s); g.uniform1f(u.uFlip, a.flip); g.uniform1f(u.uBend, a.bend); g.uniform1f(u.uSq, a.sq); g.uniform1f(u.uBreath, Math.sin(t * 2.1 + a.flip)); g.uniform1f(u.uRot, a.rot); g.uniform1f(u.uHead, a.head); g.uniform1f(u.uTail, a.tail); g.uniform4fv(u.uTailP, TAIL[n as Spr] ?? [-3, -3, .1, .1]);
      g.uniform3fv(u.uL, p.light); g.uniform1f(u.uNight, p.night * .8); const E = EYES[n as Spr]; g.uniform1f(u.uBlink, E && !hat ? a.blink : 0); g.uniform1f(u.uA, al); g.uniform1f(u.uSide, sun[0] > a.x / W ? 1 : -1); g.uniform1f(u.uGlow, 0); const e = E ?? [[2, 2, .01, .01], [2, 2, .01, .01]]; g.uniform4fv(u.uE1, e[0]); g.uniform4fv(u.uE2, e[1]); g.drawArrays(g.TRIANGLES, 0, this.N.mesh); if (!hat && st.fx?.xmas && this.T.hat) for (const h of HATS[n] ?? []) spr(n, a, al, h); };
    if (st.fx?.xmas && this.T.tree) { // detrás de las mascotas: al medio si están cada uno en su lado, a la derecha si están lejos (río) o abrazados
      const want = st.mood === "near" ? .5 : .83; if (this.treeX < 0) this.treeX = want; if (want !== this.treeX && !this.treeAt) this.treeAt = t; const k = this.treeAt ? (t - this.treeAt) / .8 : 1; if (this.treeAt && k > .5) this.treeX = want; if (k >= 1) this.treeAt = 0;
      const S = Math.min(H * .43, W * .56), pop = this.treeAt ? Math.max(.02, Math.abs(1 - 2 * clamp(k))) : 1, y = H * .335, tr: Actor = { base: "leon", x: this.treeX * W, y, s: S * pop, flip: 1, bend: Math.sin(t * .8) * .012, sq: 1, rot: 0, head: 0, tail: 0, cel: 0, blink: 0, hop: 0 };
      shadow(tr.x, y, S * .62 * pop, .5); spr("tree", tr); g.blendFunc(g.ONE, g.ONE); spr("tree_l", tr, (.3 + .7 * p.night) * (this.still ? .85 : .72 + .28 * Math.sin(t * 2.4))); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
    }
    if (st.mood === "together" && run >= 1) { const e = Math.min(t - this.tapAt[0], 9), U = Math.min(H * .62, W * .6), pop = e < 1 ? Math.sin(e * 9) * Math.exp(-e * 4) * .06 : 0, hit = t - this.moodAt - .9, inn = smooth(0, .22, hit), sqz = hit < 1.1 ? Math.sin(hit * 11) * Math.exp(-hit * 4.5) * .1 : 0; shadow(W * .5, H * GY, U * .8, .5); spr("hug", { base: "leon", x: W * .5, y: H * (GY - .01), s: U * mix(.88, 1, inn), flip: st.me === "leon" ? -1 : 1, bend: Math.sin(t * 1.25) * .045, sq: 1 + pop - sqz + Math.sin(t * 2) * .006, rot: Math.sin(t * 1.25) * .012, head: Math.sin(t * 1.25 + .5) * .03, tail: 0, cel: 0, blink: 0, hop: 0 }); }
    else for (const a of A) { shadow(a.x, a.y + a.s * .01, a.s * (.84 - a.hop / a.s), .5 * (1 - a.hop / a.s)); spr(a.zz ? a.base + "_sleep" : a.cel ? a.base + "_cel" : a.base, a); }
    grass(row, this.N.gr - row);
    const pts = (kk: number, n: number, c: number[], t0: number, col: number[] = [1, 1, 1]) => { const u = this.use(g, "pt", "pt", [["a", 4, 4, 0]]); g.uniform2f(u.uR, W, H); g.uniform1f(u.uT, t); g.uniform1f(u.uK, kk); g.uniform1f(u.uD, D); g.uniform1f(u.uT0, t0); g.uniform3fv(u.uCol, col); g.uniform1f(u.uNight, p.night); g.uniform2f(u.uC, c[0] * W, c[1] * H); g.drawArrays(g.POINTS, 0, n); };
    if (st.rain < .1) pts(0, p.night > .4 ? (st.fx?.season === "verano" ? 52 : 26) : 18, [0, 0], 0); else if (!this.still) { const u = this.use(g, "rn", "rn", [["a", 4, 4, 0]]); g.uniform2f(u.uR, W, H); g.uniform1f(u.uT, t); g.uniform3fv(u.uL, p.light); g.drawArrays(g.LINES, 0, Math.round(mix(50, 170, st.rain)) * 2); }
    if (!this.still && st.rain < .1) { if (st.fx?.season === "otono") { pts(4, 9, [0, 0], 0, [.86, .5, .16]); pts(4, 15, [0, 0], 0, [.78, .36, .14]); } else if (st.fx?.season === "primavera") pts(4, 8, [0, 0], 0, [1, .74, .82]); }
    // Cohetes: cada uno sube desde la costa dejando una estela y explota; algunos caen como sauce dorado.
    if (!this.still && st.fx?.fire) { const ev = EVERY[st.fx.fire], up = .8, back = Math.ceil((2.5 + up) / ev); for (let j = 0; j < back; j++) { const n = Math.floor(t / ev) - j, r = (k: number) => { const v = Math.sin(n * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); }, t0 = n * ev, c = [.08 + r(1) * .84, .6 + r(2) * .32], col = FIRE[Math.floor(r(3) * FIRE.length)]; if (t - t0 < up + .25) pts(6, 16, c, t0, [1, .78, .45]); if (t - t0 > up) pts(r(4) > .8 ? 5 : 3, r(5) > .5 ? 60 : 42, c, t0 + up, r(4) > .8 ? [1, .72, .3] : col); } }
    if (st.mood === "together" && run >= 1 && !this.still) { const c = Math.floor(t / 3.2); pts(1, 9, [.5, .6], c * 3.2); pts(1, 7, [.5, .6], (c - .5) * 3.2); } if (t > this.burstAt && t - this.burstAt < 4.2) pts(1, 22, this.burstC, this.burstAt);
  }
}
