// Les nuages d'une tempête vus de l'espace (choix du propriétaire, 2026-12-23 : « The space look is great ») : un petit
// programme de la carte graphique (ui/mapgl.js). Les nuages coulent le long de la spirale, plus vite près de l'œil ; la
// lumière vient du nord-ouest, leur ombre tombe sur la mer, plus sombre sous la tempête, et des éclairs les blanchissent de
// l'intérieur. Chaque tempête garde sa feuille, repeinte SPACE.fps fois par seconde et posée à chaque image
// (ui/mapstorm.js) ; le même dessin lisse sur toutes les cartes (choix du propriétaire, 2026-12-16).
import { NOISE, openGl, openTexture, paintGl, softNoise, tryAgain } from './mapgl.js';

const SPACE = {
  span: 1.3, // la feuille dépasse de la zone de danger : demi-côté, en rayons
  area: 5e5, // pixels d'une feuille, au plus (au-delà, elle est étirée : des nuages flous le supportent)
  step: 12, // rayons peints : douze paliers chaque fois que la taille est multipliée par e (~8 %), étirés entre deux
  least: 128, // côté de sa toile, au moins : plus petite, Firefox la garde dans le processeur (code-health.md, « Two kinds of canvas »)
  fps: 20, each: 2, // images par seconde d'une feuille ; feuilles repeintes par image de la carte, au plus (éclairs à part)
  dark: 0.62, // force de l'ombre sur la mer (1 : l'échantillon du premier jour, jugé trop sombre)
  still: 40, // instant montré quand les animations sont coupées (secondes)
};

const FRAG = `#version 300 es
precision highp float;
uniform sampler2D N;              // bruit qui se répète (4 champs)
uniform vec2 R;                   // la feuille, en pixels
uniform float T, K, G, D, Q, E;   // secondes, force (0 à 1), gris, sens de rotation, tropicale, rayon de l'œil
uniform float W;                  // de combien elle a tourné, en radians (TURN, ui/mapstorm.js)
uniform float NI, DK;             // nuit, ombre sur la mer
uniform float A, B, X;            // vie : nuages (0 à 1), encore épars avant la spirale (1 à 0), déchirure
uniform vec4 L[3];                // éclairs : place, lumière, taille
out vec4 C;
const float SPAN=${SPACE.span.toFixed(2)};
const float LAP=16.;              // l'écoulement recommence en fondu, toutes les LAP secondes
// L'avance que prend le dedans sur le dehors, à chaque LAP. Petite : à chaque fondu, elle se perd et les nuages reculent un peu.
// À 1,3 (jusqu'à la v0.112), ils perdaient ainsi le tiers de leur tour, et un tour prenait 1 min 45.
const float LEAD=.4;
vec2 rot(vec2 v,float a){ float c=cos(a),s=sin(a); return vec2(c*v.x-s*v.y,s*v.x+c*v.y); }
float n(vec2 p,int k){ return textureLod(N,p/16.,0.)[k]; }
float fbm(vec2 p){ return n(p,0)*.5+n(p*2.1+7.,1)*.27+n(p*4.3+3.,2)*.15+n(p*8.7,3)*.08; }
float wind(float r,float b){ return b*log(r+.1); }
// Épaisseur des nuages en p, pour une phase de l'écoulement (turn : l'avance prise par le dedans sur le dehors) et un
// enroulement de la spirale (coil : 1, adulte ; il ne change jamais peu à peu, on verrait les nuages tourner à toute vitesse).
float cloud(vec2 p,float turn,float coil){
  float r=length(p), a=D*(W+turn/(r*3.2+.42));
  vec2 q=rot(p,-(a-D*coil*wind(r,mix(1.25,1.75,Q)))), f=rot(p,-(a-D*coil*wind(r,mix(2.1,3.1,Q))));
  float th=atan(q.y,q.x), big=fbm(q*2.6+20.), torn=fbm(q*6.5+50.), thread=fbm(f*9.+9.), d;
  if(Q>.5){ // cyclone : trois bras réguliers autour d'une masse dense
    float arm=.5+.5*cos(th*3.+2.2*(big-.5)*3.), arm2=.5+.5*cos(th*2.+1.3);
    float cover=mix(1.,.14+.72*arm+.16*arm2,smoothstep(.16,.5,r)), edge=smoothstep(1.06,.5,r+.34*(big-.5));
    d=cover*edge*1.25+(torn-.5)*1.05*smoothstep(.08,.6,r)+(thread-.5)*.62-.3-.2*smoothstep(.5,1.,r);
  } else { // dépression : une longue virgule, et des paquets déchirés dans l'air froid derrière elle
    float arm=pow(.5+.5*cos(th+1.6*(big-.5)),3.2), back=pow(.5+.5*cos(th+3.6),2.);
    float cover=mix(.95,arm*1.2,smoothstep(.08,.34,r)), edge=smoothstep(1.05,.62,r+.25*(big-.5));
    d=cover*edge*1.2+(torn-.5)*smoothstep(.05,.5,r)+(thread-.5)*.6-.32;
    d=max(d,(torn-.61+.16*back)*3.*edge*smoothstep(.25,.5,r)*back);
  }
  // Elle naît : des nuages épars qui se rassemblent ; elle meurt : des traînées qui se déchirent.
  d-=(1.-A)*(.62+.5*(1.-X)*smoothstep(.0,.9,r))+X*(.42*smoothstep(.36,.66,1.-torn)+.32*smoothstep(.4,.7,1.-thread));
  d+=(1.-coil)*(torn-.5)*1.1;
  d=max(0.,d*1.35); return d/(1.+d*.42)*(1.+.30*(thread-.5)+.22*(torn-.5));
}
float height(vec2 p){
  float ph=fract(T/LAP), w=abs(2.*ph-1.), r=length(p), run=LEAD*K;
  float d=mix(cloud(p,(ph-.5)*run,1.),cloud(p,(fract(ph+.5)-.5)*run,1.),w);
  if(B>0.) d=mix(d,cloud(p,0.,.3),B); // elle naît : des nuages épars, à peine courbés, qui se fondent dans la spirale
  float wall=E>0.?exp(-pow((r-E*2.4)/(E*2.6+.06),2.)):exp(-r*r/.05)*.5;
  float eye=E>0.?smoothstep(E*.62,E*1.35,r+(n(p*14.+T*.05,1)-.5)*E*.5):1.;
  return d*(.55+.75*wall)*eye;
}
void main(){
  vec2 p=(vec2(gl_FragCoord.x,R.y-gl_FragCoord.y)/R*2.-1.)*SPAN; float r=length(p);
  C=vec4(0.); if(r>SPAN) return;
  // La mer sous la tempête : une ardoise qui se fond juste après la zone de danger.
  float wisp=fbm(rot(p,D*(W-wind(r,1.4)))*3.+31.)-.5, sea=smoothstep(1.17,.52,r+.22*wisp);
  vec3 deep=mix(mix(vec3(.15,.27,.39),vec3(.055,.135,.235),K),vec3(.012,.03,.055),NI*.75);
  float a=sea*mix(.34,.74,K)*DK*A*A*(3.-2.*A); C=vec4(deep*a,a);
  float sh=smoothstep(.02,.55,height(p-vec2(.042,.055)))*mix(.26,.5,DK)*(1.-NI*.3); // l'ombre des nuages
  C=vec4(C.rgb*(1.-sh)+vec3(.02,.06,.12)*sh,C.a+(1.-C.a)*sh);
  float h=height(p); if(h<=.004) return;
  float e=max(.013,2.4*SPAN/R.y); // la pente vers la lumière, de près et de loin
  float slope=(h-height(p-vec2(.62,.78)*e*1.6))*2.6+(h-height(p-vec2(.62,.78)*e*5.))*1.35, lit=clamp(.6+slope*.95+.16*(h-.5),0.,1.);
  vec3 hi=mix(vec3(1.),vec3(.75,.77,.81),G), mid=mix(vec3(.89,.92,.955),vec3(.49,.53,.60),G), lo=mix(vec3(.62,.70,.79),vec3(.19,.24,.33),G);
  vec3 c=lit<.55?mix(lo,mid,lit/.55):mix(mid,hi,(lit-.55)/.45);
  c=mix(c,c*vec3(.66,.74,.90),NI*.6);
  for(int i=0;i<3;i++) if(L[i].z>0.){ float q=length(p-L[i].xy)/L[i].w; c=mix(c,vec3(.95,.965,1.),min(.82,exp(-q*q*1.7)*L[i].z*(.45+.9*n(p*9.+float(i)*5.,2)))); }
  float al=smoothstep(.02,.42,h)*.985;
  C=vec4(C.rgb*(1.-al)+c*al,C.a+(1.-C.a)*al);
}`;

let brush; // undefined : pas encore essayée ; null : pas de carte graphique, ou trop lente
function start() {
  const o = openGl(document.createElement('canvas'), 'mapstorm', FRAG, () => { brush = undefined; });
  if (!o) return null;
  openTexture(o.gl, 0, o.gl.REPEAT);
  o.gl.texImage2D(o.gl.TEXTURE_2D, 0, o.gl.RGBA16F, NOISE, NOISE, 0, o.gl.RGBA, o.gl.FLOAT, softNoise(11, [[16, 1]]));
  return o;
}

let frame = 0, left = 0; // l'image de la carte en cours, et les feuilles qu'elle peut encore repeindre
// La feuille d'une tempête, { cv, w, h } (elle occupe le coin w × h de la toile cv), à poser centrée sur elle, SPACE.span rayons de
// chaque côté (× wide en largeur) ; null sans carte graphique, ou si elle peine. m : la tempête suivie (ui/mapstorm.js), qui garde sa feuille ; o : r, son rayon en pixels de
// l'écran ; wide, son étirement ; eye, le rayon de l'œil (en rayons) ; tropical ; night (0 à 1) ; flashes [x, y, lumière,
// taille] en rayons ; now, still.
export function spaceClouds(m, { r, wide, eye, tropical, night, flashes, now, still }) {
  if (brush === undefined) brush = start();
  if (!brush) return null;
  if (now !== frame) { frame = now; left = SPACE.each; }
  const side = 2 * SPACE.span * Math.exp(Math.round(Math.log(r) * SPACE.step) / SPACE.step), fit = Math.min(1, Math.sqrt(SPACE.area / (side * side * wide)));
  const h = Math.max(8, Math.round(side * fit)), w = Math.max(8, Math.round(h * wide)), { s, life } = m;
  const key = [w, h, night, still && [life.amount, life.torn, s.force]].join(), S = (m.sheet ||= { cv: document.createElement('canvas'), key: '', when: 0, lit: false });
  const late = key !== S.key || (!still && now - S.when > 1 / (SPACE.fps + 1)), flash = !still && (flashes.length > 0 || S.lit);
  if (S.key && !flash && !(late && left > 0)) return S;
  left--;
  Object.assign(S, { key, w, h, when: now, lit: flashes.length > 0 });
  const { gl, cv, at } = brush, grey = Math.max(0, Math.min(1, (s.force - 7) / 5)); // blancs à la force 7, gris d'orage à 12 (choix du propriétaire, 2026-12-14)
  if (cv.width < w || cv.height < h) { cv.width = Math.max(cv.width, w); cv.height = Math.max(cv.height, h); }
  tryAgain(brush, w * h);
  gl.viewport(0, 0, w, h);
  gl.uniform2f(at('R'), w, h);
  for (const [name, v] of Object.entries({
    T: (still ? SPACE.still : now) + (s.id % 9) * 41, W: m.turn, K: 0.25 + 0.75 * grey, G: grey, D: s.lat >= 0 ? -1 : 1, Q: tropical ? 1 : 0, E: eye,
    NI: night, DK: SPACE.dark, A: life.amount, B: life.loose, X: life.torn,
  })) gl.uniform1f(at(name), v);
  gl.uniform4fv(at('L[0]'), Float32Array.from({ length: 12 }, (_, i) => flashes[i >> 2]?.[i & 3] || 0));
  if (!paintGl(brush)) { brush = null; return null; } // trop lente : les nuages de ui/mapstormflat.js, jusqu'au prochain lancement du jeu
  const W = Math.max(w, SPACE.least), H = Math.max(h, SPACE.least);
  if (S.cv.width !== W || S.cv.height !== H) { S.cv.width = W; S.cv.height = H; }
  const g = S.cv.getContext('2d');
  g.globalCompositeOperation = 'copy';
  g.drawImage(cv, 0, cv.height - h, w, h, 0, 0, w, h);
  return S;
}
export const SPAN = SPACE.span;
