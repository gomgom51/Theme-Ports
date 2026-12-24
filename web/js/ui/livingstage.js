// La scène des images vivantes (le navire en mer, livingsea.js ; le port, livingharbour.js) : un petit moteur WebGL 2 qui
// éclaire le pixel art du jeu (choix du propriétaire, 2026-12-22 : « All three, one after the other »).
// À chaque image, une scène peint ses dessins de plein jour sur une toile (les couleurs) et ses lampes et fenêtres sur une
// autre. Le programme ajoute tout le reste, pixel par pixel : ciel, soleil, nuages, nuit, lampes, eau, reflets, pluie, neige.
// Un pixel dessiné reste un bloc entier à l'écran, et chaque dégradé est une trame, comme dans les scènes du jeu.
import { clamp01, hash } from './pixel.js';
import { mix, shipLayer, WINDOWS } from './pixelship.js';
import { pixelRatio } from './scale.js';
import { artOf } from './futureships.js';

const VERT = `#version 300 es
in vec2 p; void main(){ gl_Position=vec4(p,0.,1.); }`;
const FRAG = `#version 300 es
precision highp float; precision highp int;
uniform sampler2D A; uniform vec2 R; uniform float T,WL,HZ,camx;
uniform vec3 sk[6]; uniform vec3 amb,sunC,haze,seaA,seaB,clA,clB,ground;
uniform vec3 sun; uniform vec3 moon; uniform float stars,cover,rain,snow,fog,wind,flash,night,aurora,wave,swell,flat_,sunK,white,beam; uniform vec2 bpos;
uniform int NL,band; uniform vec4 L[64]; uniform vec4 LC[64];
out vec4 O;
const int B[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);
float bay(vec2 p){ return (float(B[(int(p.y)&3)*4+(int(p.x)&3)])+.5)/16.; }
float h1(float n){ return fract(sin(n*127.1)*43758.5453); }
float h2(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*13.7+p.y*7.3); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ return vn(p)*.5+vn(p*2.03+7.1)*.27+vn(p*4.1+3.7)*.15+vn(p*8.3+1.3)*.08; }
vec4 px(vec2 p,vec2 q){ p.x=clamp(p.x,0.,R.x-1.); p.y=clamp(p.y,0.,R.y-1.); vec4 c=texelFetch(A,ivec2(p+q*R),0); return c; }
float cloudN(vec2 p){ return fbm(vec2((p.x+camx*.12)*.0105-T*wind*.018,p.y*.030+T*.004)); }
bool noDisc=false;
vec3 sky(vec2 p){
  float b=bay(p),g=clamp(p.y/HZ,0.,1.); g=pow(g,1.12)*5.;
  float q=min(floor(g*5.+b)/5.,4.999); int i=int(q); vec3 c=mix(sk[i],sk[i+1],fract(q));
  if(stars>0.){ vec2 s=vec2(p.x+floor(camx*.03),p.y); float h=h2(s*1.37+3.); if(h>.9962&&p.y<HZ*.85){ float tw=.55+.45*sin(T*(1.+h2(s)*3.)+h2(s.yx)*40.); c+=vec3(.75,.8,1.)*stars*tw*(h2(s+9.)>.6?1.:.5)*(1.-cover); } }
  if(aurora>0.&&cover<.8){ float x=p.x+camx*.05; float r=vn(vec2(x*.012+T*.05,T*.07))*46.+18.; float d=p.y-r; float cur=vn(vec2(x*.09+sin(T*.3)*2.,T*.35)); float a=smoothstep(-4.,4.,d)*exp(-max(d,0.)/(22.+cur*34.))*(.35+.65*cur); float r2=r+26.+vn(vec2(x*.02-T*.04,4.))*20.; float d2=p.y-r2; a+=.55*smoothstep(-3.,3.,d2)*exp(-max(d2,0.)/20.)*vn(vec2(x*.13-T*.2,9.)); a=floor(a*7.+b)/7.; c+=mix(vec3(.10,.85,.45),vec3(.55,.18,.75),clamp(d/70.,0.,1.))*a*.75*aurora*(1.-cover); }
  float dS=distance(p,sun.xy);
  if(sun.z>0.){ float gl=exp(-dS/(26.+sun.z*4.))*(1.-cover*.85)*sunK; gl=floor(gl*9.+b)/9.; c+=sunC*gl*.62; if(dS<sun.z&&!noDisc) c=mix(vec3(1.,.97,.86),sunC*1.25+.12,clamp((p.y-sun.y+sun.z)/(2.*sun.z),0.,1.)*.45*flat_)*(1.-cover*.5)+c*cover*.4; }
  if(moon.z>0.){ float d=distance(p,moon.xy); float gl=floor(exp(-d/22.)*6.*(1.-cover)+b)/6.; c+=vec3(.32,.4,.62)*gl*.55*night; if(d<moon.z&&distance(p,moon.xy+vec2(-moon.z*.55,-moon.z*.3))>moon.z*.92) c=mix(vec3(.93,.93,.84),vec3(.76,.78,.78),step(.62,vn(p*.45)))*(1.-cover*.7); }
  float n=cloudN(p),th=mix(.80,.26,cover)-g*.012; float k=(n-th)/.13;
  if(k>b){ float n2=cloudN(p+normalize(vec2(sun.x-p.x,sun.y-p.y-30.)+.01)*vec2(9.,6.)); float l=clamp(.55+(n-n2)*4.2-(k-1.)*.12,0.,1.); l=floor(l*4.+b)/4.; vec3 cc=mix(clB,clA,l); cc+=vec3(.7,.75,1.)*flash*(.35+l*.5); c=mix(c,cc,k>b+.9?1.:.86); }
  return c+flash*.10;
}
vec3 lamps(vec2 p,out vec3 air){ vec3 s=vec3(0.); air=vec3(0.);
  for(int i=0;i<NL;i++){ vec2 d=p-L[i].xy; float r=L[i].z; if(abs(d.x)>r||abs(d.y)>r) continue; float k=length(d)/r; if(k>=1.) continue; float f=(1.-k)*(1.-k)*1.5;
    air+=LC[i].rgb*pow(max(0.,1.-k*(4.2-fog*2.4-rain*.8)),2.)*(.55+fog*.5);
    if(LC[i].a<.5){ f*=smoothstep(-.1,1.1,(d.y+2.)/(abs(d.x)*1.15+1.)); air+=LC[i].rgb*f*(.05+fog*.22+rain*.08+snow*.06); }
    s+=LC[i].rgb*f; }
  return s; }
vec3 solid(vec4 a,vec3 e,vec2 p,vec2 q,float dir){
  float far=clamp((1.-a.a)*2.,0.,1.),b=bay(p); vec3 air; vec3 l=amb;
  float up=px(p+vec2(0.,-dir),q).a, sx=sun.x>p.x?1.:-1.; float sd=px(p+vec2(sx,0.),q).a;
  float top=step(up,a.a-.08), side=step(sd,a.a-.08);
  vec3 alb=a.rgb;
  if(white>0.){ float up2=px(p+vec2(0.,-2.*dir),q).a; float sn=max(top,step(up2,a.a-.08)*step(b,.55)); alb=mix(alb,vec3(.93,.96,1.),sn*white*step(p.y,WL)); }
  l+=sunC*sunK*(1.-cover)*(top*.55+side*.75*(1.-night)+.10);
  vec3 s=lamps(p,air); float m=max(s.r,max(s.g,s.b)); if(m>0.){ float mq=floor(m*6.+b)/6.; l+=s*(mq/max(m,1e-3))*(1.-min(1.,far*1.5)*.88); }
  l+=flash*vec3(.45,.5,.65)*(.4+top*.8);
  vec3 c=alb*l; c=mix(c,haze,far*(.62+cover*.12));
  return c+e*(1.-far*.35)+air*.55; }
float swH(float x,int i){ float f=float(i); return sin(x*(.034-f*.0022)+T*(1.15+f*.06)+f*2.1)*.62+sin(x*(.071-f*.004)-T*(.8+f*.05)+f*4.7)*.28+sin(x*.013+T*.5+f)*.35; }
vec3 water(vec2 p,int bi,float tp){
  float b=bay(p),d=clamp((p.y-HZ)/(R.y-HZ),0.,1.),cx=p.x+camx;
  float n=vn(vec2(cx*.055+T*.25,p.y*.42-T*1.1))*2.-1., n1=vn(vec2(cx*.13-T*.4,p.y*.8+T*.7));
  float am=(1.+d*7.)*wave; vec2 off=vec2(floor(n*am+.5),floor((n1-.5)*2.*wave));
  vec2 rp=p+off; vec3 base=mix(seaA,seaB,floor(pow(d,.7)*7.+b)/7.); vec3 rf;
  vec4 a=px(rp,vec2(0.,1.)); float hit=0.;
  if(a.a>.25&&p.y>WL-1.&&swell<.01){ rf=solid(a,px(rp,vec2(1.,1.)).rgb*1.15,rp,vec2(0.,1.),-1.); hit=1.; }
  else { float my=HZ-(p.y-HZ)*1.25-off.y*2.; noDisc=true; rf=sky(vec2(rp.x,max(0.,my))); noDisc=false; }
  float fr=mix(.74,.40,d)*(1.-rain*.22)*(1.-swell*.03); if(hit>.5) fr=mix(.62,.34,d);
  vec3 c=mix(base,rf,fr*(.82+.18*n1));
  if(bi>=0){ float amp=swell,sk1=clamp(amp/5.,0.,1.); float lt=clamp(1.-tp/(3.+amp*1.6),0.,1.); lt=floor(lt*4.+b)/4.; c=mix(c*mix(.93,.62+.05*float(bi),sk1),mix(c,clA,.18)+seaA*.28+amb*.05*sk1,lt*mix(.18,.85,sk1)); float fo=vn(vec2(cx*.16+float(bi)*9.,T*.7))*.6+vn(vec2(cx*.47-float(bi)*5.,T*1.3))*.4; if(tp<1.+amp*.11*fo*fo&&bi>1&&fo>mix(.84,.62,clamp(amp/4.,0.,1.))-amp*.009) c=mix(c,vec3(.92,.96,.97)*(max(amb,vec3(.22))+.18)+sunC*.12*sunK,.90); else if(tp<amp*1.6&&amp>2.&&vn(vec2(cx*.21,p.y*.8+T*1.2))>.86-amp*.008) c=mix(c,vec3(.80,.88,.9)*(amb+.14),.42); }
  else { float cr=vn(vec2(cx*(.09-d*.03),p.y*.95-T*.55)); if(cr>.80-wind*.05) c+=(seaA*.22+.03)*(amb+.15); if(cr<.16) c*=.90; }
  float dir=step(.5,vn(vec2(cx*.3,p.y*.9-T*1.4)));
  if(sun.z>0.&&sunK>0.){ float w=5.+d*46.; float g=exp(-abs(p.x-sun.x)/w)*(1.-cover)*sunK*smoothstep(HZ*1.02,HZ*.2,-sun.y+HZ*.0+HZ*0.)*1.; float lowS=clamp(sun.y/HZ,0.,1.); g*=mix(.25,1.,lowS*lowS); if(vn(vec2(p.x*.22,p.y*.9-T*1.6))>1.-g*.95) c=mix(c,sunC*1.1+vec3(.16,.13,.08),.85); }
  if(moon.z>0.&&night>0.){ float g=exp(-abs(p.x-moon.x)/(4.+d*26.))*(1.-cover)*night*.8; if(vn(vec2(p.x*.25,p.y*.9-T*1.3))>1.-g*.75) c+=vec3(.34,.42,.55)*.8; }
  if(swell<.01) for(int i=0;i<NL;i++){ float my=2.*WL-L[i].y; float dx=abs(p.x+off.x*.8-L[i].x),wd=1.2+(p.y-WL)*.045; if(dx>wd*5.||p.y<WL) continue; float s=exp(-dx/wd)*exp(-abs(p.y-my)/(L[i].z*.55+14.))*(.35+.95*dir); c+=LC[i].rgb*floor(s*5.+b)/5.*.62; }
  else { vec3 air; vec3 s=lamps(p,air); c+=s*.22*(.4+dir)+air*.4; }
  if(rain>0.){ float r=h2(vec2(floor(cx/3.),p.y)+floor(T*9.)*7.); if(r>1.-.012*rain) c+=.16*(amb+.15); }
  return c+flash*.12; }
void main(){
  vec2 p=floor(vec2(gl_FragCoord.x,R.y-gl_FragCoord.y)); float b=bay(p); vec3 c; float depth=0.;
  vec4 a=px(p,vec2(0.)); int bi=-1; float tp=0.;
  if(swell>.01){ for(int i=0;i<8;i++){ float f=float(i)/7.; float y=mix(HZ+1.,R.y+6.,pow(f,1.35))+swH(p.x+camx,i)*swell*(.12+f*.95); if(p.y>=floor(y)){ bi=i; tp=p.y-floor(y); } } if(bi<0&&p.y>=HZ) bi=0; }
  bool sol=a.a>.25&&!(swell>.01&&bi>band);
  if(sol){ c=solid(a,px(p,vec2(1.,0.)).rgb,p,vec2(0.),1.); depth=clamp((1.-a.a)*2.,0.,1.)*.8+.25; }
  else if(p.y>=HZ||bi>=0){ c=water(p,bi,tp); depth=mix(.9,.05,clamp((p.y-HZ)/(R.y-HZ)*1.6,0.,1.)); }
  else { c=sky(p); vec3 air; lamps(p,air); c+=air*.8+px(p,vec2(1.,0.)).rgb; depth=.55+.4*smoothstep(HZ*.35,HZ,p.y); }
  if(beam>0.){ vec2 q=p-bpos; float a=T*.55,cs=cos(a); float rng=R.x*(.25+.75*abs(cs)); float s=cs>0.?1.:-1.; float along=q.x*s; if(along>0.&&along<rng){ float w=2.+along*.085*(1.1-abs(cs)*.55); float k=clamp(1.-abs(q.y+along*.02)/w,0.,1.)*(1.-along/rng)*(.35+.65*abs(cs)); k=floor(k*7.+b)/7.; c+=vec3(1.,.93,.70)*k*beam*(sol?.16:.42); } }
  if(fog>0.){ float f=fbm(vec2((p.x+camx*.6)*.012-T*.045,p.y*.035+T*.01)); float k=clamp(fog*(depth*1.05+(f-.45)*1.1*smoothstep(HZ*.25,HZ,p.y)),0.,.94); k=floor(k*9.+b)/9.; c=mix(c,haze*(.9+f*.2),k); }
  if(rain>0.){ for(int i=0;i<2;i++){ float fi=float(i); vec2 q=p; q.x+=floor(q.y*(.22+wind*.12)); float col=floor(q.x); float h=h1(col*1.7+fi*91.); if(h>1.-.17*rain){ float y=fract(q.y/(70.+fi*50.)+T*-(3.1+fi*1.2+h*.8)+h*37.); if(y<.10+.05*fi) c+=vec3(.42,.48,.55)*(.22+.16*fi)*(amb*.7+.25); } } }
  if(snow>0.){ for(int i=0;i<3;i++){ float fi=float(i),s=17.-fi*4.; vec2 q=p+vec2(T*(6.+wind*20.)*(.6+fi*.3)+sin(T*.8+fi+p.y*.03)*4.,-T*(13.+fi*8.)); q.x+=camx*(.4+fi*.3); vec2 ce=floor(q/s),o=floor(vec2(h2(ce+fi*7.),h2(ce.yx+fi*3.))*s); vec2 d=abs(floor(mod(q,s))-o); if(h2(ce*1.3+5.)<snow&&d.x+d.y<(fi>1.5?1.:.5)) c=mix(c,vec3(.95,.97,1.)*(amb*.6+.4),.55+fi*.2); } }
  c=floor(clamp(c,0.,1.)*26.+b*.98)/26.; O=vec4(c,1.); }`;

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
export const lerp = (a, b, k) => a + (b - a) * k;
const lerpA = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
export const smooth = (a, b, v) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
// Hasard fixe : toujours le même tirage pour un même nombre, de 0 à 1.
export const rnd = (i) => hash(i, 0) / 4294967296;

// Le jour, heure par heure : ciel (6 couleurs), lumière, soleil, brume, mer (2), nuages (2). Le couchant : celui de l'écran titre.
// prettier-ignore
const HOURS = [
  [0, '#060a1a #0a1029 #101a3b #18264d #22345f #2f4470', '#2a3350', '#000000', '#1c2947', '#1a2a4a', '#0a1228', '#2c3a5c', '#141d38'],
  [4.6, '#0a1027 #131c3c #212a52 #383a68 #5a4c78 #7d6080', '#363a5c', '#40304a', '#3f3d60', '#2b3558', '#101830', '#5b5276', '#222845'],
  [6.3, '#2b3a6c #56588c #96709a #d28d8e #f2b48a #fbdca4', '#8b7c98', '#ffb070', '#d9a79c', '#7c7a94', '#2c3f5c', '#ffd9b8', '#85769a'],
  [8.2, '#3f7fbe #62a0d4 #8cc0e2 #b4d8ea #d6e8e6 #f1ecd2', '#c9c8cc', '#ffe3b0', '#cfdde2', '#6fa3ae', '#255669', '#fffaf0', '#a9bccb'],
  [12, '#2f78bf #4c95d2 #76b3e0 #9fd0e8 #c2e2ee #dff0f2', '#dcdee2', '#fff4d8', '#c6dfe8', '#5f9fae', '#1f5468', '#ffffff', '#b4c8d6'],
  [16.4, '#3777b6 #5a94c8 #86b2d4 #b2cdd8 #dcdcc8 #f4e2b4', '#d2c8bc', '#ffe0a0', '#d8d6c4', '#6b9aa2', '#23505f', '#fff3dc', '#aab2bc'],
  [18.6, '#34457c #6a5d8e #b0728a #e08f6a #f6b85e #fbdc88', '#a07f88', '#ffa850', '#e0a878', '#8a6a82', '#33365c', '#ffd29a', '#8f6a88'],
  [19.8, '#1b1035 #461b55 #982f53 #e7783c #f6aa4c #fbd06a', '#5a3a58', '#ff8a3c', '#c8684e', '#6b3a66', '#1f1a40', '#ff9a58', '#5b2752'],
  [20.9, '#0e0c26 #1e1540 #3b1d55 #6c2459 #a03f58 #cf6b52', '#33284a', '#8a3a38', '#5a3054', '#3a2450', '#130f2c', '#a04a5c', '#2b1a42'],
  [22, '#070a1c #0b112b #131c3e #1c2850 #283660 #38466f', '#2a3150', '#000000', '#1f2a4a', '#1b2a4a', '#0a1228', '#303c60', '#151d3a'],
  [24, '#060a1a #0a1029 #101a3b #18264d #22345f #2f4470', '#2a3350', '#000000', '#1c2947', '#1a2a4a', '#0a1228', '#2c3a5c', '#141d38'],
].map(([t, s, ...c]) => ({ t, sky: s.split(' ').map(hex), c: c.map(hex) }));
function skyAt(h, cover = 0) {
  h = ((h % 24) + 24) % 24;
  let i = 0;
  while (HOURS[i + 1].t < h) i++;
  const a = HOURS[i],
    b = HOURS[i + 1],
    k = (h - a.t) / (b.t - a.t),
    sky = a.sky.map((v, j) => lerpA(v, b.sky[j], k));
  let [amb, sunC, haze, seaA, seaB, clA, clB] = a.c.map((v, j) => lerpA(v, b.c[j], k));
  const lum = clamp01((amb[0] + amb[1] + amb[2]) / 2.5),
    grey = (c, m) => {
      const l = (c[0] * 0.3 + c[1] * 0.5 + c[2] * 0.2) * m;
      return [l * 0.93, l, l * 1.06];
    };
  const o = cover * 0.86;
  return {
    sky: sky.map((c, j) => lerpA(c, grey(sky[Math.max(2, j)], 0.72), o)),
    amb: lerpA(amb, grey(amb, 0.74), o),
    sunC,
    haze: lerpA(haze, grey(haze, 0.8), o),
    seaA: lerpA(seaA, grey(seaA, 0.8), o * 0.9),
    seaB: lerpA(seaB, grey(seaB, 0.82), o * 0.9),
    clA: lerpA(clA, grey(clA, 0.72), o),
    clB: lerpA(clB, grey(clB, 0.62), o),
    lum,
  };
}
const dim = (q, m) => {
  if (m < 1) {
    for (const k of ['amb', 'haze', 'seaA', 'seaB', 'clA', 'clB']) q[k] = q[k].map((v) => v * m);
    q.sky = q.sky.map((c) => c.map((v) => v * m));
  }
  return q;
};
export const nightAt = (h) => {
  h = ((h % 24) + 24) % 24;
  return h > 12 ? smooth(18.7, 20.6, h) : 1 - smooth(5.2, 6.9, h);
};

// Les calques restent en mémoire centrale : petits, repeints à chaque image et relus par WebGL.
const CPU = { willReadFrequently: true };
const cv = (w, h) => {
  const c = document.createElement('canvas');
  c.width = Math.max(1, w | 0);
  c.height = Math.max(1, h | 0);
  return c;
};
// Deux toiles : les couleurs de plein jour (g) et les lumières (k), noires partout où un objet opaque se trouve.
export class Duo {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.a = cv(w, h);
    this.e = cv(w, h);
    this.g = this.a.getContext('2d', CPU);
    this.k = this.e.getContext('2d', CPU);
  }
  clear() {
    this.g.clearRect(0, 0, this.w, this.h);
    this.k.clearRect(0, 0, this.w, this.h);
  }
  img(d, x, y, o = {}) {
    x = Math.round(x);
    y = Math.round(y);
    const { flip = 0, sx = 0, sw = d.w } = o;
    for (const [g, s] of [
      [this.g, d.a],
      [this.k, d.e],
    ]) {
      if (flip) {
        g.save();
        g.translate(0, flip * 2 - y);
        g.scale(1, -1);
        g.drawImage(s, sx, 0, sw, d.h, x, 0, sw, d.h);
        g.restore();
      } else g.drawImage(s, sx, 0, sw, d.h, x, y, sw, d.h);
    }
  }
}

export class Stage {
  constructor(canvas) {
    this.canvas = canvas;
    this.lights = [];
    this.cam = 0;
    this.t = 0;
    this.env = { hour: 12, cover: 0.2, rain: 0, snow: 0, fog: 0, wind: 0.4, aurora: 0, white: 0, wave: 1, swell: 0, band: 3, flash: 0, gloom: 0, glow: 0 };
    const gl = (this.gl = canvas.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: true, failIfMajorPerformanceCaveat: true })); // sans carte graphique : 50 à 100 ms par image, le jeu garde ses images fixes
    if (!gl) throw new Error('webgl2');
    const sh = (ty, src) => {
      const s = gl.createShader(ty);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    this.U = new Proxy({}, { get: (o, k) => (o[k] ??= gl.getUniformLocation(pr, k)) });
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const [k, v] of [
      ['MIN_FILTER', 'NEAREST'],
      ['MAG_FILTER', 'NEAREST'],
      ['WRAP_S', 'CLAMP_TO_EDGE'],
      ['WRAP_T', 'CLAMP_TO_EDGE'],
    ])
      gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], gl[v]);
  }
  // La toile, en pixels dessinés.
  size(W, H) {
    if (W === this.W && H === this.H) return;
    Object.assign(this, { W, H });
    this.canvas.width = W;
    this.canvas.height = H;
    this.atlas = cv(W * 2, H * 2);
    this.atlasG = this.atlas.getContext('2d', CPU);
    this.scene = new Duo(W, H);
    this.refl = new Duo(W, H);
  }
  // Autant de pixels dessinés que le cadre en contient (environ `want` de large), chacun un nombre entier de pixels de l'écran.
  fit(box, want) {
    const dpr = pixelRatio(),
      cw = box.clientWidth,
      ch = box.clientHeight;
    if (!cw || !ch) return false;
    const dev = Math.max(1, Math.round((cw * dpr) / want)),
      W = Math.ceil((cw * dpr) / dev),
      H = Math.ceil((ch * dpr) / dev);
    this.size(W, H);
    this.canvas.style.width = `${(W * dev) / dpr}px`;
    this.canvas.style.height = `${(H * dev) / dpr}px`;
    return true;
  }
  begin() {
    this.scene.clear();
    this.refl.clear();
    this.lights.length = 0;
  }
  light(x, y, r, c, kind = 0) {
    if (x > -r && x < this.W + r && this.lights.length < 64) this.lights.push([x, y, r, kind, c]);
  }
  end({ HZ, WL, sun, moon, flat = 1, sunK = null }) {
    const { gl, U, W, H, env: e } = this,
      q = dim(skyAt(e.hour, e.cover), 1 - (e.gloom || 0)),
      n = nightAt(e.hour),
      g = this.atlasG;
    g.clearRect(0, 0, W * 2, H * 2);
    g.fillStyle = '#000';
    g.fillRect(W, 0, W, H * 2);
    g.drawImage(this.scene.a, 0, 0);
    g.drawImage(this.refl.a, 0, H);
    g.globalAlpha = e.glow;
    g.drawImage(this.scene.e, W, 0);
    g.drawImage(this.refl.e, W, H);
    g.globalAlpha = 1;
    gl.viewport(0, 0, W, H);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.atlas);
    const f1 = {
      T: this.t % 5000,
      WL,
      HZ,
      camx: Math.round(this.cam),
      stars: smooth(0.35, 1, n) * (1 - e.cover),
      cover: e.cover,
      rain: e.rain,
      snow: e.snow,
      fog: e.fog,
      wind: e.wind,
      flash: e.flash,
      night: n,
      aurora: e.aurora * n,
      wave: e.wave,
      swell: e.swell,
      flat_: flat,
      white: e.white,
      sunK: sunK ?? 1 - n,
      beam: e.beam || 0,
    };
    for (const k in f1) gl.uniform1f(U[k], f1[k]);
    gl.uniform2f(U.R, W, H);
    gl.uniform2f(U.bpos, e.bx || 0, e.by || 0);
    gl.uniform1i(U.band, e.band);
    gl.uniform3fv(U['sk'], new Float32Array(q.sky.flat()));
    for (const k of ['amb', 'sunC', 'haze', 'seaA', 'seaB', 'clA', 'clB']) gl.uniform3fv(U[k], q[k]);
    gl.uniform3fv(U.sun, sun);
    gl.uniform3fv(U.moon, moon);
    gl.uniform1i(U.NL, this.lights.length);
    if (this.lights.length) {
      const a = new Float32Array(256),
        b = new Float32Array(256);
      this.lights.forEach(([x, y, r, k, c], i) => {
        a.set([x, y, r, 0], i * 4);
        b.set([c[0], c[1], c[2], k], i * 4);
      });
      gl.uniform4fv(U.L, a);
      gl.uniform4fv(U.LC, b);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}

// Un navire du jeu, tel que le jeu le dessine (shipLayer de pixelship.js) à `len` pixels, avec ses fenêtres allumées :
// elles viennent du dessin lui-même (WINDOWS), jamais devinées d'une couleur. bow, stern : la flottaison ; fun : la cheminée ;
// lay : le dessin d'origine (sa carène, livingdock.js).
const lit = new WeakMap();
export function shipOf(typeId, o) {
  const lay = shipLayer(typeId, o);
  let s = lit.get(lay);
  if (s) return s;
  // Un navire vide montre une fine bande rouge, pas toute sa carène : sur l'eau, il aurait l'air de flotter au-dessus.
  const { canvas, S, x0, y0 } = lay,
    A = artOf(typeId),
    w = canvas.width,
    h = canvas.height - (o.laden ? 0 : Math.round(((A.T - A.Tb) * 0.75) / S.mpp)),
    d = new Duo(w, h),
    em = d.k.createImageData(w, h),
    q = em.data;
  d.g.drawImage(canvas, 0, 0);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const c = S.sh.c[(y + y0) * S.W + x + x0],
        i = (y * w + x) * 4;
      if (!c) continue;
      q[i + 3] = 255;
      const k = WINDOWS.has(c) ? rnd((x >> 1) + (y >> 1) * 977) : 0;
      if (k > 0.34) [q[i], q[i + 1], q[i + 2]] = k > 0.5 ? [255, 206, 120] : [214, 226, 235];
    }
  d.k.putImageData(em, 0, 0);
  const b = S.bridge;
  s = {
    d,
    w,
    h,
    bow: S.bowX - x0,
    stern: S.sternX - x0,
    fun: S.funnelTop && !S.lift ? [S.funnelTop[0] - x0, S.funnelTop[1] - y0] : null,
    top: b ? [(b.x1 + b.x2) / 2 - x0, b.top - y0] : [w / 2, 0],
    lay,
  };
  lit.set(lay, s);
  return s;
}

// ---------- Outils de dessin ----------
export const R = (n) => rnd(n * 7919 + 13);
export const shade = (c, k) => (k > 0 ? mix(c, '#ffffff', k) : mix(c, '#0c1018', -k));
// Un rectangle. Les choses lointaines sont peintes à demi transparentes (al) : le programme y lit la distance et les voile de brume.
export function F(d, x, y, w, h, c, al = 1, e = null) {
  x = Math.round(x);
  y = Math.round(y);
  w = Math.round(w);
  h = Math.round(h);
  if (w <= 0 || h <= 0) return;
  for (const [g, col, a] of [
    [d.g, c, al],
    [d.k, e || '#000', 1],
  ]) {
    g.clearRect(x, y, w, h);
    g.globalAlpha = a;
    g.fillStyle = col;
    g.fillRect(x, y, w, h);
    g.globalAlpha = 1;
  }
}
export function L(d, x0, y0, x1, y1, c, al = 1) {
  x0 = Math.round(x0);
  y0 = Math.round(y0);
  x1 = Math.round(x1);
  y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0),
    dy = -Math.abs(y1 - y0),
    sx = x0 < x1 ? 1 : -1,
    sy = y0 < y1 ? 1 : -1;
  let q = dx + dy;
  for (let n = 0; n < 900; n++) {
    F(d, x0, y0, 1, 1, c, al);
    if (x0 === x1 && y0 === y1) break;
    const e = 2 * q;
    if (e >= dy) {
      q += dy;
      x0 += sx;
    }
    if (e <= dx) {
      q += dx;
      y0 += sy;
    }
  }
}
// Fumée en trame : n bouffées poussées par le vent (dx, dy : le chemin d'une bouffée).
export function puffs(d, x, y, t, { n = 10, dx = -40, dy = -18, r0 = 1, r1 = 5, speed = 0.24, from = '#4a4d52', to = '#a9adb2', al = 0.84, seed = 0 } = {}) {
  for (let i = 0; i < n; i++) {
    const u = (t * speed + i / n + seed * 0.37) % 1,
      X = x + u * dx + Math.sin(u * 9 + i) * 1.5,
      Y = y + u * dy,
      r = r0 + u * (r1 - r0);
    if (rnd(i * 5 + seed) < u - 0.4) continue;
    const c = mix(from, to, u);
    for (let b = -r; b <= r; b++)
      for (let a = -r; a <= r; a++) if (a * a + b * b <= r * r && ((Math.round(X + a) + Math.round(Y + b)) % 2 || u < 0.26)) F(d, X + a, Y + b, 1, 1, c, al);
  }
}
