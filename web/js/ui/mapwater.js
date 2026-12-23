// L'eau vivante et l'écume des côtes (choix du propriétaire, 2026-12-23) : un petit programme de la carte graphique (WebGL 2)
// peint un calque d'eau transparent, posé entre le fond de la carte et la toile des navires. Il ne fait qu'éclaircir et
// assombrir la mer que le style de carte a peinte : chaque carte garde la sienne. La houle court sous le vent, se ride par
// plaques, s'apaise près des côtes, où l'écume va et vient, et s'enroule autour des tempêtes. Sur les cartes en pixels, elle
// suit leur grille ; sur le papier découpé, ce sont des bandes à plat.
import { nightSun } from './mapambient.js';

const WATER = {
  fps: 30, // images par seconde, quand la carte ne bouge pas
  area: 4.2e6, // pixels peints, au plus (au-delà, l'eau est peinte un peu plus petit, puis étirée)
  lost: 3, // la carte graphique lâche le calque plus souvent que cela : on n'insiste pas
  slow: 25, tests: 6, trial: 2.5, // à l'essai : aucune image peinte en moins de slow ms, sur tests images et trial secondes : l'eau renonce
};
// Des navigateurs (Chromium) donnent WebGL sans carte graphique, calculé par le processeur, même quand on le refuse
// (failIfMajorPerformanceCaveat) : 100 ms et plus par image. Le nom de la carte le dit.
const SOFT = /swiftshader|llvmpipe|softpipe|basic render|software/i;
function cardName(gl) {
  const name = gl.getParameter(gl.RENDERER), more = /webkit/i.test(name) && gl.getExtension('WEBGL_debug_renderer_info'); // Chromium cache le vrai nom
  return String(more ? gl.getParameter(more.UNMASKED_RENDERER_WEBGL) : name);
}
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

const VERT = `#version 300 es
in vec2 p; void main(){ gl_Position=vec4(p,0.,1.); }`;
const FRAG = `#version 300 es
precision highp float;
uniform sampler2D N, M;            // N : bruit qui se répète (4 champs) ; M : distance à la côte, mer libre
uniform vec2 R, O; uniform vec3 G; // écran ; dérive de la houle ; grille des pixels de la carte (origine, côté ; 0 : lisse)
uniform vec4 F; uniform float D;   // place du calque des côtes ; sa plus grande distance
uniform float K, T, U, S, B, FL;   // étirement du calque, secondes, un px d'interface, écume, taille des vagues, tons à plat
uniform bool A;                    // houle
uniform vec4 W[6];                 // tempêtes : centre, rayon, sens
uniform vec3 SUN, LON; uniform vec2 LAT; // nuit : sinus et cosinus de la déclinaison, crépuscule ; longitudes ; latitudes
uniform vec4 HI, LO, FO, HN, LN, FN;     // lumière, creux, écume : de jour, de nuit
out vec4 C;
vec2 turn(vec2 v,float a){ float c=cos(a),s=sin(a); return vec2(c*v.x+s*v.y,-s*v.x+c*v.y); }
float n(vec2 p,int k){ return textureLod(N,p/256.,0.)[k]; }
// Hauteur de l'eau : deux houles qui se croisent, longues en travers du vent, courtes dans son sens, pliées par un lent remous.
float swell(vec2 p,float dir,float t){
  vec2 w=vec2(n(p*.55+t*.8,2),n(p*.55+vec2(90.,31.)-t*.6,3))-.5;
  vec2 q=turn(p+w*15.,dir), r=turn(p+w.yx*13.,dir+.5);
  return n(vec2(q.x*2.-t*11.,q.y*.8),0)*.6+n(vec2(r.x*2.9+40.-t*17.,r.y*1.35+17.),1)*.4;
}
float spiral(vec2 v,float r,float way){ // autour d'une tempête, la houle s'enroule et tourne avec elle
  vec2 q=turn(v,way*(-T*.09-1.5*log(length(v)/r+.12)));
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
      float r=W[i].z/U; vec2 v=(f-W[i].xy)/U; float l=length(v)/(r*1.35); if(l>=1.) continue;
      st=max(st,1.-l*l); float k=smoothstep(1.,.62,l);
      h=mix(h,spiral(v,r,W[i].w),k); h1=mix(h1,spiral(v-e,r,W[i].w),k);
    }
    float k=mix(mix(.1,1.,smoothstep(.36,.68,gust)),1.9,st), s=(h-h1)*9.; // s : la pente vers la lumière, au nord-ouest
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

// Quatre champs de bruit lissé qui se répètent tous les 256 points : une grosse maille, puis deux plus fines.
const NOISE = 256;
export function seaNoise() {
  let seed = 5;
  const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let v = Math.imul(seed ^ (seed >>> 15), 1 | seed); v = (v + Math.imul(v ^ (v >>> 7), 61 | v)) ^ v; return ((v ^ (v >>> 14)) >>> 0) / 4294967296; };
  const cubic = (t, a, b, c, d) => b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
  const out = new Float32Array(NOISE * NOISE * 4), one = new Float32Array(NOISE * NOISE);
  for (let k = 0; k < 4; k++) {
    one.fill(0);
    for (const [n, weight] of [[16, 0.68], [32, 0.24], [64, 0.08]]) {
      const v = Float32Array.from({ length: n * n }, rnd), row = (i, j, t) => { const o = ((j + n) % n) * n; return cubic(t, v[o + ((i - 1 + n) % n)], v[o + (i % n)], v[o + ((i + 1) % n)], v[o + ((i + 2) % n)]); };
      for (let y = 0; y < NOISE; y++) for (let x = 0; x < NOISE; x++) {
        const fx = (x / NOISE) * n, fy = (y / NOISE) * n, i = Math.floor(fx), j = Math.floor(fy), t = fx - i;
        one[y * NOISE + x] += weight * cubic(fy - j, row(i, j - 1, t), row(i, j, t), row(i, j + 1, t), row(i, j + 2, t));
      }
    }
    const lo = one.reduce((a, b) => Math.min(a, b)), hi = one.reduce((a, b) => Math.max(a, b));
    for (let i = 0; i < one.length; i++) out[i * 4 + k] = (one[i] - lo) / (hi - lo);
  }
  return out;
}

// Le calque et son programme ; null sans carte graphique.
let losses = 0;
function start(map) {
  const cv = document.createElement('canvas');
  cv.className = 'map-layer';
  const gl = losses > WATER.lost ? null : cv.getContext('webgl2', { antialias: false, premultipliedAlpha: true, failIfMajorPerformanceCaveat: true });
  if (!gl || SOFT.test(cardName(gl))) return null;
  const prog = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn('mapwater', gl.getProgramInfoLog(prog)); return null; }
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const texture = (unit, wrap) => {
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, wrap], [gl.TEXTURE_WRAP_T, wrap]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  };
  texture(0, gl.REPEAT);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, NOISE, NOISE, 0, gl.RGBA, gl.FLOAT, seaNoise());
  texture(1, gl.CLAMP_TO_EDGE);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  const names = new Map(), at = (name) => { if (!names.has(name)) names.set(name, gl.getUniformLocation(prog, name)); return names.get(name); };
  gl.uniform1i(at('N'), 0); gl.uniform1i(at('M'), 1);
  cv.addEventListener('webglcontextlost', () => { losses++; cv.remove(); if (map.water?.cv === cv) map.water = undefined; }, { once: true });
  map.base.after(cv);
  return { cv, gl, at, field: 0, key: '', when: 0, trial: null, waves: false, area: 0 };
}

// Peint l'image. À l'essai, elle est chronométrée, en attendant la carte graphique : une seule image assez rapide suffit à
// garder l'eau (la carte peut être occupée ailleurs, ou à peine réveillée). Rend faux quand la machine est trop lente.
const wait = (gl) => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
function draw(o) {
  const { gl, trial } = o, paint = () => gl.drawArrays(gl.TRIANGLES, 0, 3);
  if (!trial) { paint(); return true; }
  wait(gl);
  const from = performance.now();
  paint(); wait(gl);
  const now = performance.now();
  if (now - from <= WATER.slow) o.trial = null;
  return !o.trial || ++trial.n < WATER.tests || now - trial.from < WATER.trial * 1000;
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
  const key = [W, H, cx, cy, scale, style, waves, surf, field.version, still && sea.storms.map((s) => [s.x, s.y, s.r]), still && sun?.lon].join();
  if (key === o.key && (still || t - o.when < 1 / (WATER.fps + 1))) return true;
  o.key = key; o.when = t;
  const res = pix ? 1 : Math.min(1, Math.sqrt(WATER.area / (W * H))), w = Math.round(W * res), h = Math.round(H * res);
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  // À l'essai au départ, puis quand la houle s'ajoute à l'écume ou que la fenêtre grandit.
  if ((waves && !o.waves) || w * h > 1.5 * o.area) { o.trial = { n: 0, from: performance.now() }; o.area = w * h; }
  o.waves = waves;
  Object.assign(cv.style, { display: '', width: `${map.w}px`, height: `${map.h}px` });
  gl.viewport(0, 0, w, h);
  if (o.field !== field.version) { o.field = field.version; gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, field.w, field.h, 0, gl.RG, gl.UNSIGNED_BYTE, field.data); }
  const ink = INK[style], color = (name, [r, v, b, a]) => gl.uniform4f(at(name), r / 255, v / 255, b / 255, a), rad = Math.PI / 180, px = rad / (scale * map.dpr);
  gl.uniform2f(at('R'), w, h); gl.uniform1f(at('K'), W / w); gl.uniform2f(at('O'), sea.ox, sea.oy); gl.uniform3f(at('G'), gx, gy, pix);
  gl.uniform4f(at('F'), field.x, field.y, field.sw, field.sh); gl.uniform1f(at('D'), field.reach);
  gl.uniform1f(at('T'), t % 7200); gl.uniform1f(at('U'), u); gl.uniform1i(at('A'), waves ? 1 : 0); gl.uniform1f(at('S'), surf ? 0.95 : 0);
  gl.uniform1f(at('B'), ink.big || 1); gl.uniform1f(at('FL'), ink.flat || 0);
  gl.uniform4fv(at('W[0]'), Float32Array.from({ length: 24 }, (_, i) => { const s = sea.storms[i >> 2]; return s ? [s.x, s.y, s.r, s.dir][i & 3] : 0; }));
  gl.uniform3f(at('SUN'), sun?.sd || 0, sun?.cd || 0, sun?.dusk || 0);
  gl.uniform3f(at('LON'), cx * rad - (W / 2) * px, px, (sun?.lon || 0) * rad); gl.uniform2f(at('LAT'), -cy * rad + (H / 2) * px, -px);
  color('HI', ink.hi); color('LO', ink.lo); color('FO', ink.foam); color('HN', INK.dark.hi); color('LN', INK.dark.lo); color('FN', INK.dark.foam);
  if (draw(o)) return true;
  cv.remove(); map.water = null; // trop lente : ni houle ni écume, jusqu'au prochain lancement du jeu
  return false;
}
