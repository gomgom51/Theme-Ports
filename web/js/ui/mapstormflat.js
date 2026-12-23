// Les nuages d'une tempête sur la carte pour un ordinateur sans carte graphique (les autres : ui/mapstormspace.js), vus du ciel
// comme une image satellite (choix du propriétaire 2026-12-16, d'après sa photo de référence) : des bras en spirale, épais au centre et rompus au bord, striés par le vent, des paquets de
// nuages détachés entre les bras, une masse dense autour d'un œil sombre et net. Peints une fois sur un calque (par
// tempête, rayon arrondi à ~13 %, force), que ui/mapstorm.js fait tourner à chaque image, sur toutes les cartes.
const TAU = Math.PI * 2;
const cache = new Map();

// Nuages blancs à la force 7, gris d'orage à 12 (choix du propriétaire 2026-12-14 : plus gris avec la force).
const WHITE = [255, 255, 255], STORM = [152, 157, 170];
const shade = (grey, d = 0) => WHITE.map((v, i) => Math.max(0, Math.min(255, Math.round(v + (STORM[i] - v) * grey + d)))).join(',');

// Le calque des nuages : { canvas, shadow, size, R } en pixels de l'appareil, centré ; R = rayon des nuages, dir = sens de
// rotation (-1 au nord, 1 au sud), tropical = quatre bras réguliers et un œil, sinon une virgule sans œil.
export function stormCloud(s, R, dir, tropical) {
  const grey = Math.max(0, Math.min(1, (s.force - 7) / 5));
  // Rayon peint arrondi par pas de ~13 % et plafonné : le calque se repeint rarement pendant un zoom (40 ms au plafond),
  // ui/mapstorm.js l'étire au rayon exact (des nuages flous le supportent).
  const Rq = Math.min(420, Math.max(16, Math.round(Math.exp(Math.round(Math.log(R) * 8) / 8))));
  const key = `${Rq}|${Math.round(grey * 10)}|${dir}|${tropical ? 1 : 0}`;
  const hit = cache.get(s.id);
  if (hit?.key === key) return hit;
  const size = Math.ceil(Rq * 2.3), C = size / 2;
  const layer = () => { const c = document.createElement('canvas'); c.width = c.height = size; return c; };
  const canvas = layer(), g = canvas.getContext('2d');
  let seed = (Math.abs(Math.round((s.id || 1) * 7919 + s.lon * 13)) % 2147483646) + 1;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  const arms = tropical ? 3 : 2, sweep = tropical ? 3.6 : 3.8, inner = tropical ? 0.12 : 0.06;
  const armLen = (k) => (tropical ? 1 : k ? 0.5 : 1); // dépression : une longue virgule et un bras court
  const at = (k, v, jit = 0) => {
    const rho = Rq * (inner + (1 - inner) * v), th = (k * TAU) / arms - dir * v * sweep + jit;
    return [C + rho * Math.cos(th), C + rho * Math.sin(th)];
  };
  // Une traînée : un bout de bras de v à v + dv (vers le dehors), décalée d'un angle jit.
  const streak = (ctx, k, v, dv, jit, w, color) => {
    ctx.beginPath();
    for (let j = 0; j <= 8; j++) { const [px, py] = at(k, Math.min(1.04, v + (dv * j) / 8), jit); if (j) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
    ctx.strokeStyle = color; ctx.lineWidth = w; ctx.stroke();
  };

  // 1. Le corps des bras : larges, épais au centre, flous, sur un voile de nuages fins près du centre. Dehors, les bras se
  // rompent en tronçons, et des paquets de nuages détachés flottent entre eux (comme sur la photo de référence).
  const body = layer(), bg = body.getContext('2d');
  bg.lineCap = 'round';
  const veil = bg.createRadialGradient(C, C, 0, C, C, Rq * 0.6);
  veil.addColorStop(0, `rgba(${shade(grey)},0.5)`); veil.addColorStop(0.55, `rgba(${shade(grey)},0.16)`); veil.addColorStop(1, `rgba(${shade(grey)},0)`);
  bg.fillStyle = veil; bg.beginPath(); bg.arc(C, C, Rq * 0.6, 0, TAU); bg.fill();
  for (let k = 0; k < arms; k++) {
    let on = true, next = 0.45 + rnd() * 0.1;
    for (let v = 0; v < armLen(k); v += 0.02) {
      if (v >= next) { on = !on; next = v + (on ? 0.06 + rnd() * 0.14 : 0.03 + rnd() * 0.06); }
      if (!on) continue;
      const w = Rq * (0.05 + 0.27 * Math.pow(1 - v, 1.8)), a = 0.82 * (1 - 0.5 * v);
      streak(bg, k, v, 0.03, (rnd() - 0.5) * 0.08 * v, w, `rgba(${shade(grey)},${a.toFixed(3)})`);
    }
  }
  // des traînées larges le long des bras
  for (let i = 0; i < (tropical ? 200 : 110); i++) {
    const k = i % arms, v = Math.pow(rnd(), 0.85) * armLen(k);
    streak(bg, k, v, 0.04 + rnd() * 0.12, (rnd() - 0.5) * 0.24, Rq * (0.03 + 0.07 * rnd()) * (1 - 0.4 * v), `rgba(${shade(grey, (rnd() - 0.5) * 20)},${(0.25 + 0.4 * rnd()).toFixed(3)})`);
  }
  // les paquets détachés : des amas bien blancs, posés dans les trouées entre les bras et au-delà de leur bout, chacun une
  // grappe de bouffées étirée par le vent ; la mer se voit autour.
  const clumps = [];
  for (let i = 0; i < (tropical ? 26 : 10); i++) {
    const k = Math.floor(rnd() * arms), far = rnd() < 0.3;
    const v = far ? 0.85 + rnd() * 0.2 : (tropical ? 0.4 : 0.3) + rnd() * 0.5 * armLen(k);
    const gap = far ? (rnd() - 0.5) * 0.8 : (0.35 + rnd() * 0.35) * (rnd() < 0.5 ? -1 : 1);
    clumps.push({ k, v, jit: gap * (TAU / arms) * 0.5, cs: Rq * (0.045 + 0.075 * rnd()) * (far ? 0.75 : 1) });
  }
  for (const c of clumps) {
    const vv = Math.max(0.3, c.v), wide = c.cs / (Rq * vv);
    for (let j = 0; j < 4; j++) { // le corps : quelques traînées épaisses, étirées dans le sens du vent
      const v = c.v + (rnd() - 0.5) * (c.cs / Rq) * 0.8;
      streak(bg, c.k, Math.min(1.04, v), 0.03 + rnd() * 0.05, c.jit + (rnd() - 0.5) * wide * 0.7, c.cs * (0.55 + 0.45 * rnd()), `rgba(${shade(grey * 0.6, (rnd() - 0.5) * 16)},${(0.75 + 0.2 * rnd()).toFixed(3)})`);
    }
    for (let j = 0; j < 4; j++) { // la tête, bouffie
      const [px, py] = at(c.k, Math.min(1.04, c.v + (rnd() - 0.3) * (c.cs / Rq) * 0.8), c.jit + (rnd() - 0.5) * wide * 0.8);
      bg.fillStyle = `rgba(${shade(grey * 0.6)},${(0.6 + 0.3 * rnd()).toFixed(3)})`;
      bg.beginPath(); bg.arc(px, py, c.cs * (0.3 + 0.3 * rnd()), 0, TAU); bg.fill();
    }
  }
  g.filter = `blur(${Math.max(1, Rq * 0.025).toFixed(1)}px)`;
  g.drawImage(body, 0, 0);
  g.filter = 'none';

  // 2. La masse dense du centre, presque opaque.
  const core = Rq * (tropical ? 0.46 : 0.24);
  const cg = g.createRadialGradient(C, C, 0, C, C, core);
  cg.addColorStop(0, `rgba(${shade(grey * 0.7)},1)`);
  cg.addColorStop(0.5, `rgba(${shade(grey * 0.85)},0.92)`);
  cg.addColorStop(1, `rgba(${shade(grey)},0)`);
  g.fillStyle = cg; g.beginPath(); g.arc(C, C, core, 0, TAU); g.fill();

  // 3. Les stries du vent, nettes : des sillons d'ombre et des crêtes de lumière.
  g.lineCap = 'round';
  for (let i = 0; i < (tropical ? 420 : 220); i++) {
    const k = i % arms, v = Math.pow(rnd(), 0.8) * armLen(k), dark = rnd() < 0.45;
    const fade = 1 - 0.6 * v;
    const color = dark ? `rgba(${shade(grey, -70)},${((0.08 + 0.14 * rnd()) * fade).toFixed(3)})` : `rgba(${shade(grey * 0.5, 10)},${((0.2 + 0.4 * rnd()) * fade).toFixed(3)})`;
    streak(g, k, v, 0.05 + rnd() * 0.12, (rnd() - 0.5) * 0.3, Rq * (0.003 + 0.008 * rnd()) * (1 - 0.4 * v), color);
  }
  for (const c of clumps) { // un peu de relief sur chaque paquet
    for (let j = 0; j < 4; j++) {
      const v = c.v + (rnd() - 0.5) * (c.cs / Rq), jit = c.jit + (rnd() - 0.5) * (c.cs / (Rq * Math.max(0.3, c.v))) * 0.8;
      streak(g, c.k, v, 0.01 + rnd() * 0.03, jit, Rq * (0.004 + 0.01 * rnd()), rnd() < 0.5 ? `rgba(${shade(grey, -70)},0.14)` : `rgba(${shade(grey * 0.5, 10)},0.4)`);
    }
  }

  if (tropical && Rq >= 70) {
    // 4. L'œil (assez grand pour se lire comme tel, sinon un point au bout de la trajectoire) : la mer à nu, sombre, bord
    // net ; le mur de l'œil à peine plus clair que les nuages, pour ne pas faire un anneau de port.
    const e = Math.max(2, Rq * 0.06);
    const wall = g.createRadialGradient(C, C, e, C, C, e * 2.4);
    wall.addColorStop(0, `rgba(${shade(grey * 0.5)},0.7)`); wall.addColorStop(1, `rgba(${shade(grey)},0)`);
    g.fillStyle = wall; g.beginPath(); g.arc(C, C, e * 2.4, 0, TAU); g.fill();
    g.globalCompositeOperation = 'destination-out';
    const hole = g.createRadialGradient(C, C, e * 0.7, C, C, e * 1.1);
    hole.addColorStop(0, 'rgba(0,0,0,1)'); hole.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = hole; g.beginPath(); g.arc(C, C, e * 1.1, 0, TAU); g.fill();
    g.globalCompositeOperation = 'source-over';
    const dark = g.createRadialGradient(C, C, 0, C, C, e * 1.1);
    dark.addColorStop(0, 'rgba(10,22,40,0.88)'); dark.addColorStop(0.75, 'rgba(10,22,40,0.7)'); dark.addColorStop(1, 'rgba(10,22,40,0)');
    g.fillStyle = dark; g.beginPath(); g.arc(C, C, e * 1.1, 0, TAU); g.fill();
    // ombre du mur sur la mer de l'œil, du côté opposé à la lumière (en haut à gauche)
    g.save(); g.beginPath(); g.arc(C, C, e, 0, TAU); g.clip();
    g.fillStyle = 'rgba(4,10,22,0.45)'; g.beginPath(); g.arc(C - e * 0.35, C - e * 0.4, e, 0, TAU); g.arc(C, C, e * 1.2, 0, TAU, true); g.fill('evenodd');
    g.restore();
  }

  // Ombre portée : la silhouette, sombre et floue, que ui/mapstorm.js pose décalée sous les nuages.
  const shadow = layer(), hg = shadow.getContext('2d');
  hg.filter = `blur(${Math.max(1, Rq * 0.02).toFixed(1)}px)`;
  hg.drawImage(canvas, 0, 0);
  hg.filter = 'none';
  hg.globalCompositeOperation = 'source-in';
  hg.fillStyle = 'rgba(14,28,46,0.3)'; hg.fillRect(0, 0, size, size);

  const out = { key, canvas, shadow, size, R: Rq };
  cache.set(s.id, out);
  if (cache.size > 24) cache.delete(cache.keys().next().value);
  return out;
}
