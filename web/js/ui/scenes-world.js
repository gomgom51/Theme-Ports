// Scènes des événements mondiaux (pétrole, raffineries, récoltes, acier, conteneurs, récession,
// canaux, grèves) : même principe que les scènes d'incident, sans aucun texte dans l'image.
// Les mouvements qui se répètent ont une période qui divise la boucle, pour qu'elle soit sans à-coup.
import { clamp01, ease, R, bands, sea, stars, vignette, wake, gulls, DAY, line, flame, disc, cloud, patrolBoat, lamp } from './pixel.js';
import { sceneShip } from './sceneship.js';
import { paintPirates } from './piratescene.js';
import { paintBigRefinery, paintBigRecession, paintBigStrike } from './bigevents.js';
import { paintBigOilUp, paintBigSteel, paintBigBoxes, paintBigIdle } from './bigsmall.js';
import { paintBigOilDown, paintBigHarvest, paintBigDrought, paintBigSlow, paintBigPatch, paintBigRevival, paintBigCanal, paintBigLock } from './bigrates.js';

// Halo lumineux doux (dégradé radial), pour les feux et la fonte.
const glow = (g, x, y, r, c, a) => {
  lamp(g, x, y, r * 2.6, c, Math.min(0.9, a * 2.4));
  const grd = g.createRadialGradient(x, y, 0, x, y, r);
  grd.addColorStop(0, c); grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.globalAlpha = Math.min(1, a * 2); g.fillStyle = grd; g.fillRect(x - r, y - r, r * 2, r * 2); g.globalAlpha = 1;
};

// ---------- Sanctions levées / retour des sanctions ----------
// Le terminal pétrolier du port sous embargo, à gauche : cuves, torchère, bras de chargement, lampes du quai.
function oilTerminal(g, t, lit, flare) {
  R(g, 0, 76, 52, 36, '#4d525a'); R(g, 0, 76, 52, 1, '#7c838c'); R(g, 50, 76, 2, 36, '#3c4047');
  for (const [x, w, hh] of [[2, 16, 16], [20, 12, 12]]) { R(g, x, 76 - hh, w, hh, '#c9ccc6'); R(g, x, 76 - hh, w, 1, '#e4e6e0'); R(g, x + w - 2, 76 - hh, 2, hh, '#a7aba4'); }
  R(g, 36, 40, 2, 36, '#2f3339'); R(g, 35, 74, 4, 2, '#2f3339'); // torchère
  if (flare) { glow(g, 37, 37, 6, '#ff9a3a', 0.25); flame(g, 37, 39, t, 3, 2); }
  // Bras de chargement repliés, au bord du quai
  R(g, 44, 62, 2, 14, '#e3b33b'); line(g, 45, 62, 50, 58, '#e3b33b'); line(g, 50, 58, 52, 68, '#e3b33b');
  for (const lx of [8, 28]) { R(g, lx, 66, 1, 10, '#2f3339'); R(g, lx - 1, 65, 3, 1, lit ? '#ffe9a8' : '#3a3f46'); if (lit) glow(g, lx, 66, 5, '#ffd877', 0.2); }
}
// La barrière flottante qui ferme le chenal (rouge et blanc, le même signe qu'à Suez) : une chaîne de bouées qui part du premier plan vers le large.
// gap : 0 fermé, 1 grand ouvert (les bouées du milieu coulent) ; laid : part posée, du premier plan vers le large.
// front : true = les bouées devant le navire (en bas), false = derrière (en haut).
function boom(g, t, { gap = 0, laid = 1, front }) {
  const pts = [];
  for (let i = 0; i < 11; i++) {
    const k = i / 10, mid = 1 - Math.min(1, Math.abs(k - 0.5) / 0.22);
    const sink = gap * Math.max(0, mid) * 1.4;
    pts.push({ k, x: 92 + k * 22, y: 104 - k * 42 + Math.round(Math.sin(t * Math.PI + i) * 0.6), r: 2.6 - k * 1.5, a: Math.max(0, 1 - sink) * (k <= laid ? 1 : 0) });
  }
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i]; if ((p.y > 82) !== front || p.a <= 0.05) continue;
    const q = pts[i + 1];
    if (q && q.a > 0.05) { g.globalAlpha = Math.min(p.a, q.a); line(g, p.x, p.y, q.x, q.y, '#2a2f38'); }
    g.globalAlpha = p.a; disc(g, p.x, p.y - p.r * 0.4, p.r, i % 2 ? '#f2efe6' : '#d0312d'); // rouge et blanc, comme au canal de Suez fermé R(g, p.x - p.r, p.y - p.r * 0.4, p.r * 2, 1, '#2a2f38'); g.globalAlpha = 1;
    if (p.a < 1 && p.a > 0) { const rr = Math.round((1 - p.a) * 5); R(g, p.x - rr, p.y + 1, rr * 2, 1, 'rgba(230,240,250,0.6)'); } // remous de la bouée qui coule
  }
}
// Vedette des douanes feux éteints (sanctions levées) : coque grise, cap à droite.
function patrolQuiet(g, x, y) {
  x = Math.round(x); y = Math.round(y);
  for (let r = 0; r < 4; r++) R(g, x + r, y + r, 30 - r * 2, 1, r === 1 ? '#5c6670' : '#d8dde1');
  R(g, x + 9, y - 6, 12, 6, '#eef1f3'); R(g, x + 10, y - 5, 10, 2, '#2c3e50'); R(g, x + 14, y - 8, 3, 2, '#6b7680');
}

export const WORLD_SCENES = {
  // Le pétrole s'envole : champ pétrolifère au couchant, chevalets de pompage, torchère.
  oilUp: { title: 'Le pétrole s\'envole', mood: 'bad', res: 3, crisp: true, still: 6, draw: paintBigOilUp },
  // Surproduction : la même station, un autre jour ; le prix passe sous zéro et le gérant doit payer ses clients.
  oilDown: { title: 'Surproduction pétrolière', mood: 'good', res: 3, crisp: true, still: 8.4, draw: paintBigOilDown },
  // Raffineries en panne : la nuit, les lumières s'éteignent, une unité brûle, fumée noire.
  refinery: { title: 'Panne de raffineries', mood: 'bad', res: 3, crisp: true, still: 3.1, draw: paintBigRefinery },
  // Récolte record : la flotte des moissonneuses, puis tout le monde veut le même vraquier.
  harvest: { title: 'Récolte record', mood: 'good', res: 3, crisp: true, still: 9, draw: paintBigHarvest },
  // Sécheresse : les mêmes moissonneuses pour un seul épi, puis tout le monde veut le même sac.
  drought: { title: 'Sécheresse', mood: 'info', res: 3, crisp: true, still: 10.4, draw: paintBigDrought },
  // Plan de relance : l'aciérie tourne à plein, le minerai arrive par vraquier.
  steelBoom: { title: 'Plan de relance en Asie', mood: 'good', res: 3, crisp: true, still: 9.5, draw: paintBigSteel },
  // Ralentissement industriel : un chien dort ; on recule : le parking est vide, toutes les usines aussi.
  steelDown: { title: 'Ralentissement industriel', mood: 'bad', res: 3, crisp: true, still: 12, draw: paintBigSlow },
  // Flambée de l'acier : la plaque remonte à chaque hausse ; il reste la poêle du cuisinier.
  steelPrice: { title: 'Flambée de l\'acier', mood: 'bad', res: 3, crisp: true, still: 6.45, draw: paintBigPatch },
  // Ruée sur les conteneurs : le portique décharge sans arrêt, les camions se relaient.
  containers: { title: 'Ruée sur les conteneurs', mood: 'good', res: 3, crisp: true, still: 5, draw: paintBigBoxes },
  // Récession : pluie, grues relevées, navires désarmés au mouillage.
  recession: { title: 'Récession mondiale', mood: 'bad', res: 3, crisp: true, still: 5, draw: paintBigRecession },
  // Trop de navires : le chantier lance encore un navire, la rade est déjà pleine.
  overcapacity: { title: 'Trop de navires', mood: 'bad', res: 3, crisp: true, still: 7, draw: paintBigIdle },
  // Reprise : le téléphone sonne dans la rade endormie, puis c'est le grand départ.
  recovery: { title: 'Reprise du commerce mondial', mood: 'good', res: 3, crisp: true, still: 9, draw: paintBigRevival },
  // Canal de Suez fermé : un géant en travers qui n'en finit pas de tourner ; variant 'tension' : barrière, et déviation par le Cap.
  suez: { title: 'Canal de Suez fermé', mood: 'bad', res: 3, crisp: true, still: 6.2, draw: paintBigCanal },
  // Sécheresse à Panama : le navire se pose sur la vase, l'éclusier fait ce qu'il peut.
  panama: { title: 'Sécheresse à Panama', mood: 'bad', res: 3, crisp: true, still: 8, draw: paintBigLock },
  // Grève : portiques à l'arrêt, piquet de dockers et pancartes, baril qui brûle.
  strike: { title: 'Grève sur les quais', mood: 'bad', res: 3, crisp: true, still: 6, draw: paintBigStrike },
  // Sanctions levées : au matin, la barrière flottante s'ouvre, la vedette des douanes s'en va, un pétrolier entre au
  // terminal où la torchère se rallume.
  embargoLift: {
    title: 'Sanctions levées', mood: 'good', loop: [5.6, 7.6],
    draw(g, t, o) {
      g.drawImage(bands('sky-lift', ['#6fa8d0', '#94bfdb', '#c3d3d2', '#ecc98d', '#f7dfa4'], 60), 0, 0);
      disc(g, 70, 56, 9, '#fff0b8'); cloud(g, 120, 18, 26); cloud(g, 168, 30, 18);
      sea(g, t, DAY, 60, 60);
      oilTerminal(g, t, false, t > 4.6);
      const gap = ease((t - 0.8) / 1.2);
      boom(g, t, { gap, front: false });
      patrolQuiet(g, 128 + ease((t - 0.4) / 2.2) * 90, 70);
      // Le pétrolier entre, cap à gauche, sur lest : coque neutre (un navire du monde, pas forcément le vôtre)
      const sh = sceneShip(o, 'tank', { laden: false, color: '#2c3e50', ship: null }), p = ease((t - 1.2) / 4.2), bx = 236 + sh.len * 0 - p * 182;
      if (t > 1.2) { sh.draw(g, bx, 84, { flip: true }); if (p < 0.98) wake(g, bx + sh.len, 86, 1, t, 10); }
      boom(g, t, { gap, front: true });
      if (t > 4.8) gulls(g, t - 4.8, 3, [110, 30], 1);
      vignette(g, 'rgba(40,60,20,A)', 0.12);
    },
  },
  // Retour des sanctions : au crépuscule, la vedette pose la barrière en travers du chenal, gyrophares et projecteur ;
  // le pétrolier qui arrivait s'arrête et fait demi-tour, le terminal s'éteint.
  embargoBack: {
    title: 'Retour des sanctions', mood: 'bad', loop: [6, 8],
    draw(g, t, o) {
      g.drawImage(bands('sky-back', ['#241a36', '#3a2448', '#5a2e4f', '#86404d', '#b0614f'], 60), 0, 0);
      stars(g, t, 14, 26);
      sea(g, t, { cols: ['#3a3552', '#2f2c47', '#26243c', '#1d1c31'], crest: '#8a7aa3' }, 60, 60);
      oilTerminal(g, t, t < 3.4, t < 3.8);
      const laid = clamp01((t - 0.3) / 1.6);
      boom(g, t, { laid, front: false });
      // Le pétrolier arrive cap à gauche, ralentit, s'arrête devant la barrière, puis repart vers le large
      const sh = sceneShip(o, 'tank', { laden: true, color: '#2c3e50', ship: null }); // coque neutre : pas le vôtre
      if (t < 3.4) { const p = ease(t / 2.6), bx = 220 - p * 92; sh.draw(g, bx, 84, { flip: true }); if (p < 0.9) wake(g, bx + sh.len, 86, 1, t, 8); }
      else { const p = clamp01((t - 3.4) / 3) ** 2, bx = 128 + sh.len + p * 140; sh.draw(g, bx, 84); if (p > 0.05) wake(g, bx - sh.len, 86, -1, t, 8); }
      // La vedette tire la barrière puis reste en travers, projecteur sur le pétrolier
      const vx = 70 + ease((t - 0.3) / 1.6) * 40, vy = 92;
      if (t > 1.6) {
        const sw = Math.sin(t * Math.PI) * 10;
        g.save(); g.globalAlpha = 0.18; g.fillStyle = '#fffbe0'; g.beginPath(); g.moveTo(vx + 20, vy - 8); g.lineTo(vx + 70 + sw, vy - 26); g.lineTo(vx + 76 + sw, vy - 8); g.closePath(); g.fill(); g.restore();
      }
      boom(g, t, { laid, front: true });
      patrolBoat(g, vx, vy, t); if (t < 1.9) wake(g, vx, vy + 2, 1, t, 8);
      vignette(g, 'rgba(30,10,40,A)', 0.3);
    },
  },
  // Vague de piraterie : une bande fête son butin au couchant, vue de dos en ombres chinoises (ui/piratescene.js, pixel
  // art fin). variant : 'plage' ou 'ponton', sinon l'un des deux au hasard. Pas de boucle : le soleil descend, le chapeau tourne, on chante.
  pirates: { title: 'Vague de piraterie', mood: 'bad', res: 3, crisp: true, draw(g, t, o) { paintPirates(g, t, { view: o.variant }); } },
};

// Quelle scène pour quel événement mondial (identifiants de sim/events.js).
export const EVENT_SCENES = {
  petrole_hausse: 'oilUp', petrole_baisse: 'oilDown', raffinerie: 'refinery', crise_raffinage: 'refinery',
  recolte_record: 'harvest', secheresse: 'drought',
  chine_relance: 'steelBoom', chine_ralenti: 'steelDown', acier: 'steelPrice',
  boom_conteneurs: 'containers', recession: 'recession', surcapacite: 'overcapacity', reprise: 'recovery',
  suez_ferme: 'suez', panama_secheresse: 'panama', greve: 'strike', maree_noire: 'pollution',
  pirates: 'pirates', // vague de piraterie (sim/events.js)
  brut_vole: 'oilDown', // grosse affaire de l'ombre (sim/bigjob.js) : le fret pétrolier tombe
  embargo_leve: 'embargoLift', embargo_retour: 'embargoBack', // l'ordre des mers lève ou rétablit les sanctions (sim/events.js)
};
