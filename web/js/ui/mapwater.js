// L'eau vivante et l'écume des côtes (choix du propriétaire, 2026-12-23) : un petit programme de la carte graphique (WebGL 2)
// peint un calque d'eau transparent, posé entre le fond de la carte et la toile des navires. Il ne fait qu'éclaircir et
// assombrir la mer que le style de carte a peinte : chaque carte garde la sienne. La houle court sous le vent, se ride par
// plaques, s'apaise près des côtes, où l'écume va et vient, et s'enroule autour des tempêtes. Sur les cartes en pixels, elle
// suit leur grille ; sur le papier découpé, ce sont des bandes à plat.
import { nightSun } from './mapambient.js';
import { CALM } from './mapcurrents.js';
import { NOISE, openGl, openTexture, paintGl, softNoise, tryAgain } from './mapgl.js';

const WATER = {
  fps: 30, // images par seconde, quand la carte ne bouge pas
  calm: 0.8, // dans un courant (ui/mapcurrents.js), la houle perd cette part de sa force : ses filets se lisent
  area: 4.2e6, // pixels peints, au plus (au-delà, l'eau est peinte un peu plus petit, puis étirée)
};
// Couleurs de l'eau par style : la lumière sur les crêtes, les creux, l'écume (r, v, b, force) ; flat : tons à plat (1 : du
// papier découpé) ; big : taille des vagues. La nuit (à l'heure réelle), chaque carte prend celles du mode sombre.
const INK = {
  classic: { hi: [255, 255, 255, 0.5], lo: [70, 120, 150, 0.22], foam: [255, 255, 255, 0.95] },
  seasons: { hi: [255, 255, 255, 0.44], lo: [58, 118, 152, 0.23], foam: [255, 255, 255, 0.95] },
  political: { hi: [255, 255, 255, 0.62], lo: [88, 132, 144, 0.2], foam: [255, 255, 255, 1] },
  pixel: { hi: [150, 214, 222, 0.5], lo: [22, 78, 116, 0.34], foam: [232, 250, 248, 0.95], flat: 2 },
  fine: { hi: [150, 214, 222, 0.5], lo: [22, 78, 116, 0.34], foam: [232, 250, 248, 0.95], flat: 2 },
  hd: { hi: [150, 214, 222, 0.5], lo: [22, 78, 116, 0.34], foam: [232, 250, 248, 0.95], flat: 2 },
  paper: { hi: [226, 248, 252, 0.3], lo: [10, 50, 90, 0.34], foam: [255, 255, 255, 0.92], flat: 1, big: 1.7 },
  dark: { hi: [120, 200, 226, 0.28], lo: [2, 8, 18, 0.36], foam: [176, 226, 240, 0.62] },
};

const FRAG = `#version 300 es
precision highp float;
uniform sampler2D N, M;            // N : bruit qui se répète (4 champs) ; M : distance à la côte, mer libre
uniform vec2 R, O; uniform vec3 G; // écran ; dérive de la houle ; grille des pixels de la carte (origine, côté ; 0 : lisse)
uniform vec4 F; uniform float D;   // place du calque des côtes ; sa plus grande distance
uniform float K, T, U, S, B, FL;   // étirement du calque, secondes, un px d'interface, écume, taille des vagues, tons à plat
uniform bool A;                    // houle
uniform vec4 W[6]; uniform float V[6]; // tempêtes : centre, rayon, étirement en largeur ; force (0 à 1) × sens
uniform vec3 SUN, LON; uniform vec2 LAT; // nuit : sinus et cosinus de la déclinaison, crépuscule ; longitudes ; latitudes
uniform vec4 HI, LO, FO, HN, LN, FN;     // lumière, creux, écume : de jour, de nuit
uniform sampler2D P; uniform float Q;    // place des courants sur le monde ; de combien la houle s'y couche
out vec4 C;
vec2 turn(vec2 v,float a){ float c=cos(a),s=sin(a); return vec2(c*v.x+s*v.y,-s*v.x+c*v.y); }
float n(vec2 p,int k){ return textureLod(N,p/256.,0.)[k]; }
// Hauteur de l'eau : deux houles qui se croisent, longues en travers du vent, courtes dans son sens, pliées par un lent remous.
float swell(vec2 p,float dir,float t){
  vec2 w=vec2(n(p*.55+t*.8,2),n(p*.55+vec2(90.,31.)-t*.6,3))-.5;
  vec2 q=turn(p+w*15.,dir), r=turn(p+w.yx*13.,dir+.5);
  return n(vec2(q.x*2.-t*11.,q.y*.8),0)*.6+n(vec2(r.x*2.9+40.-t*17.,r.y*1.35+17.),1)*.4;
}
float spiral(vec2 v,float r,float way){ // autour d'une tempête, la houle s'enroule et tourne avec elle, pas plus vite que ses nuages
  vec2 q=turn(v,way*(-T*.07-1.5*log(length(v)/r+.12)));
  return .62*n(q*1.15+60.,0)+.38*n(q*2.5+20.,1)+.06;
}
void lay(vec4 ink,float a){ a=min(1.,a*ink.a); C=C*(1.-a)+vec4(ink.rgb,1.)*a; }
void main(){
  vec2 f=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y)*K;
  if(G.z>0.) f=(floor((f-G.xy)/G.z)+.5)*G.z+G.xy;
  vec2 m=texture(M,(f-F.xy)/F.zw).rg; float sea=G.z>0.?step(.5,m.g):m.g;
  C=vec4(0.); if(sea<=.01) return;
  float d=m.r*D/U, night=0.; vec2 p=(f-O)/U;
  if(SUN.z>0.){ float la=LAT.x+LAT.y*f.y; night=clamp((.05-sin(la)*SUN.x-cos(la)*SUN.y*cos(LON.x+LON.y*f.x-LON.z))/SUN.z,0.,1.); }
  vec4 hi=mix(HI,HN,night), lo=mix(LO,LN,night), foam=mix(FO,FN,night);
  if(A){
    float gust=n(p*.17+vec2(-T*1.6,T*.4),0)*.6+n(p*.31+vec2(-T*2.2,0.),3)*.4, st=0.; // la mer se ride par plaques, calme entre elles
    float dir=.38+.5*(n(p*.05,2)-.5); vec2 e=FL==1.?vec2(1.6,2.4):vec2(1.15,.63);
    float h=swell(p/B,dir,T), h1=swell((p-e)/B,dir,T);
    for(int i=0;i<6;i++) if(W[i].z>0.){
      float r=W[i].z/U, way=sign(V[i]); vec2 v=(f-W[i].xy)/U; v.x/=W[i].w; float l=length(v)/(r*1.35); if(l>=1.) continue;
      st=max(st,(1.-l*l)*abs(V[i])); float k=smoothstep(1.,.62,l)*abs(V[i]);
      h=mix(h,spiral(v,r,way),k); h1=mix(h1,spiral(v-e,r,way),k);
    }
    float k=mix(mix(.1,1.,smoothstep(.36,.68,gust)),1.9,st), s=(h-h1)*9.; // s : la pente vers la lumière, au nord-ouest
    if(Q>0.) k*=1.-Q*texture(P,vec2((LON.x+LON.y*f.x)/6.2831853+.5,.5-(LAT.x+LAT.y*f.y)/3.14159265)).r;
    float near=smoothstep(3.,20.,d), li=smoothstep(.16,.62,s)*smoothstep(.4,.66,h)*k, sh=smoothstep(.05,.7,-s)*k;
    if(FL==1.){ float th=mix(mix(.86,.56,smoothstep(.3,.62,gust)),.5,st); li=smoothstep(th-.008,th+.008,h); sh=smoothstep(th-.03,th+.03,h1)*(1.-li); near=smoothstep(8.,16.,d); }
    else if(FL>0.){ li=floor(li*FL+.5)/FL; sh=floor(sh*FL+.35)/FL; }
    float cap=FL==1.?0.:smoothstep(.7,.86,h+st*.14)*smoothstep(.55,.72,gust+st*.3)*smoothstep(.1,.5,s)*near; if(FL>1.) cap=step(.4,cap);
    lay(lo,sh*near); lay(hi,li*near); lay(foam,cap*.8);
  }
  if(S>0.){ // l'écume : des lignes qui viennent, se brisent et se retirent
    float w=0., x=d/S;
    for(int i=0;i<2;i++){
      float ph=fract(T/7.5+float(i)*.5+n(p*.26+float(i)*37.,2)*1.6), at=mix(13.,1.2,1.-pow(1.-ph,1.7)), wide=mix(.8,2.1,ph);
      float torn=n(p*1.5+vec2(float(i)*50.,T*1.2),0)*.6+n(p*3.4+vec2(T*2.,float(i)*20.),1)*.4;
      float line=1.-smoothstep(wide*.5,wide*.5+.9,abs(x-at)), tail=smoothstep(at,at+1.,x)*(1.-smoothstep(at+1.,at+6.,x))*step(.57,torn)*.5;
      w=max(w,(line*smoothstep(.4,.56,torn+ph*.14)+tail*ph)*smoothstep(0.,.18,ph)*(1.-smoothstep(.8,1.,ph)));
    }
    w*=smoothstep(.1,.9,x); if(FL>0.) w=floor(w*2.+.5)/2.;
    lay(foam,w);
  }
  C*=sea;
}`;

export const seaNoise = () => softNoise(5, [[16, 0.68], [32, 0.24], [64, 0.08]]); // une grosse maille, puis deux plus fines

// Le calque et son programme ; null sans carte graphique.
function start(map) {
  const cv = document.createElement('canvas');
  cv.className = 'map-layer';
  const o = openGl(cv, 'mapwater', FRAG, () => { cv.remove(); if (map.water?.cv === cv) map.water = undefined; });
  if (!o) return null;
  const { gl, at } = o;
  openTexture(gl, 0, gl.REPEAT);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, NOISE, NOISE, 0, gl.RGBA, gl.FLOAT, seaNoise());
  openTexture(gl, 1, gl.CLAMP_TO_EDGE);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  openTexture(gl, 2, gl.REPEAT);
  gl.uniform1i(at('N'), 0); gl.uniform1i(at('M'), 1); gl.uniform1i(at('P'), 2);
  map.base.after(cv);
  return Object.assign(o, { field: 0, calm: null, key: '', when: 0, waves: false });
}

export function hideWater(map) { if (map.water) { map.water.cv.style.display = 'none'; map.water.key = ''; } }

// Peint l'eau (sea : ui/mapsea.js). waves : la houle ; surf : l'écume. Rend faux si la carte graphique manque ou peine.
export function paintWater(map, sea, waves, surf) {
  if (map.water === undefined) map.water = start(map);
  const o = map.water;
  if (!o) return false;
  if (!waves && !surf) { hideWater(map); return true; }
  const { gl, cv, at } = o, { W, H, u, field, style, pix, gx, gy, still, t } = sea, { cx, cy, scale } = map.view, sun = nightSun();
  // Tant que rien ne bouge, l'eau se contente de WATER.fps images par seconde (une seule, animations coupées).
  const key = [W, H, cx, cy, scale, style, waves, surf, field.version, still && sea.storms.map((s) => [Math.round(s.x), Math.round(s.y), s.r, s.k]), still && sun?.lon].join();
  if (key === o.key && sea.calm === o.calm && (still || t - o.when < 1 / (WATER.fps + 1))) return true;
  o.key = key; o.when = t;
  const res = pix ? 1 : Math.min(1, Math.sqrt(WATER.area / (W * H))), w = Math.round(W * res), h = Math.round(H * res);
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  // À l'essai au départ, puis quand la houle s'ajoute à l'écume ou que la fenêtre grandit.
  tryAgain(o, w * h, waves && !o.waves);
  o.waves = waves;
  Object.assign(cv.style, { display: '', width: `${map.w}px`, height: `${map.h}px` });
  gl.viewport(0, 0, w, h);
  if (sea.calm && o.calm !== sea.calm) { gl.activeTexture(gl.TEXTURE2); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, ...CALM, 0, gl.RED, gl.UNSIGNED_BYTE, sea.calm); gl.activeTexture(gl.TEXTURE1); }
  o.calm = sea.calm;
  if (o.field !== field.version) { o.field = field.version; gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, field.w, field.h, 0, gl.RG, gl.UNSIGNED_BYTE, field.data); }
  const ink = INK[style], color = (name, [r, v, b, a]) => gl.uniform4f(at(name), r / 255, v / 255, b / 255, a), rad = Math.PI / 180, px = rad / (scale * map.dpr);
  gl.uniform2f(at('R'), w, h); gl.uniform1f(at('K'), W / w); gl.uniform2f(at('O'), sea.ox, sea.oy); gl.uniform3f(at('G'), gx, gy, pix);
  gl.uniform4f(at('F'), field.x, field.y, field.sw, field.sh); gl.uniform1f(at('D'), field.reach);
  gl.uniform1f(at('Q'), sea.calm ? WATER.calm : 0); gl.uniform1f(at('T'), t % 7200); gl.uniform1f(at('U'), u); gl.uniform1i(at('A'), waves ? 1 : 0); gl.uniform1f(at('S'), surf ? 0.95 : 0);
  gl.uniform1f(at('B'), ink.big || 1); gl.uniform1f(at('FL'), ink.flat || 0);
  gl.uniform4fv(at('W[0]'), Float32Array.from({ length: 24 }, (_, i) => { const s = sea.storms[i >> 2]; return s ? [s.x, s.y, s.r, s.wide][i & 3] : 0; }));
  gl.uniform1fv(at('V[0]'), Float32Array.from({ length: 6 }, (_, i) => (sea.storms[i] ? sea.storms[i].k * sea.storms[i].dir : 0)));
  gl.uniform3f(at('SUN'), sun?.sd || 0, sun?.cd || 0, sun?.dusk || 0);
  gl.uniform3f(at('LON'), cx * rad - (W / 2) * px, px, (sun?.lon || 0) * rad); gl.uniform2f(at('LAT'), -cy * rad + (H / 2) * px, -px);
  color('HI', ink.hi); color('LO', ink.lo); color('FO', ink.foam); color('HN', INK.dark.hi); color('LN', INK.dark.lo); color('FN', INK.dark.foam);
  if (paintGl(o)) return true;
  cv.remove(); map.water = null; // trop lente : ni houle ni écume, jusqu'au prochain lancement du jeu
  return false;
}
