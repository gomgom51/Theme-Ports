// Ce que partagent les dessins de la carte faits par la carte graphique (WebGL 2) : l'eau (ui/mapwater.js) et les tempêtes
// vues de l'espace (ui/mapstormspace.js). Un programme qui peint un rectangle, un bruit lissé, et l'essai qui écarte les
// machines sans carte graphique ou trop lentes : le dessin a alors un remplaçant sur la toile ordinaire.
const TRIAL = {
  lost: 3, // la carte graphique lâche le dessin plus souvent que cela : on n'insiste pas
  slow: 25, tests: 6, time: 2.5, // à l'essai : aucune image peinte en moins de slow ms, sur tests images et time secondes : on renonce
};
// Des navigateurs (Chromium) donnent WebGL sans carte graphique, calculé par le processeur, même quand on le refuse
// (failIfMajorPerformanceCaveat) : 100 ms et plus par image. Le nom de la carte le dit.
const SOFT = /swiftshader|llvmpipe|softpipe|basic render|software/i;
function cardName(gl) {
  const name = gl.getParameter(gl.RENDERER), more = /webkit/i.test(name) && gl.getExtension('WEBGL_debug_renderer_info'); // Chromium cache le vrai nom
  return String(more ? gl.getParameter(more.UNMASKED_RENDERER_WEBGL) : name);
}

const VERT = `#version 300 es
in vec2 p; void main(){ gl_Position=vec4(p,0.,1.); }`;
const losses = new Map();
// Prépare la toile cv à peindre le programme frag ; name : son nom (messages, pertes) ; gone : la carte graphique a lâché la
// toile. Rend { gl, at(nom d'un réglage du programme) }, ou null sans carte graphique.
export function openGl(cv, name, frag, gone) {
  const gl = (losses.get(name) || 0) > TRIAL.lost ? null : cv.getContext('webgl2', { antialias: false, premultipliedAlpha: true, failIfMajorPerformanceCaveat: true });
  if (!gl || SOFT.test(cardName(gl))) return null;
  const prog = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag]]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn(name, gl.getProgramInfoLog(prog)); return null; }
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const names = new Map(), at = (id) => { if (!names.has(id)) names.set(id, gl.getUniformLocation(prog, id)); return names.get(id); };
  cv.addEventListener('webglcontextlost', () => { losses.set(name, (losses.get(name) || 0) + 1); gone(); }, { once: true });
  return { cv, gl, at, trial: null, area: 0 };
}
// Une texture lissée sur la prise unit, à remplir ensuite.
export function openTexture(gl, unit, wrap) {
  gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, wrap], [gl.TEXTURE_WRAP_T, wrap]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
}

// Remet le dessin à l'essai quand il a nettement plus à peindre (area : pixels), ou plus de travail par pixel (more).
export function tryAgain(o, area, more = false) {
  if (!more && area <= 1.5 * o.area) return;
  o.trial = { n: 0, from: performance.now() }; o.area = Math.max(o.area, area);
}
// Peint l'image. À l'essai, elle est chronométrée, en attendant la carte graphique : une seule image assez rapide suffit à
// garder le dessin (la carte peut être occupée ailleurs, ou à peine réveillée). Rend faux quand la machine est trop lente.
const wait = (gl) => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
export function paintGl(o) {
  const { gl, trial } = o, paint = () => gl.drawArrays(gl.TRIANGLES, 0, 3);
  if (!trial) { paint(); return true; }
  wait(gl);
  const from = performance.now();
  paint(); wait(gl);
  const now = performance.now();
  if (now - from <= TRIAL.slow) o.trial = null;
  return !o.trial || ++trial.n < TRIAL.tests || now - trial.from < TRIAL.time * 1000;
}

// Quatre champs de bruit lissé qui se répètent tous les NOISE points, chacun une somme de mailles [points par côté, poids] :
// une grosse, puis de plus fines.
export const NOISE = 256;
export function softNoise(seed, meshes) {
  const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let v = Math.imul(seed ^ (seed >>> 15), 1 | seed); v = (v + Math.imul(v ^ (v >>> 7), 61 | v)) ^ v; return ((v ^ (v >>> 14)) >>> 0) / 4294967296; };
  const cubic = (t, a, b, c, d) => b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
  const out = new Float32Array(NOISE * NOISE * 4), one = new Float32Array(NOISE * NOISE);
  for (let k = 0; k < 4; k++) {
    one.fill(0);
    for (const [n, weight] of meshes) {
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
