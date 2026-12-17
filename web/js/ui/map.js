// Carte du monde : projection équirectangulaire, déplacement et zoom au doigt
// ou à la souris, monde répété horizontalement (traversée du Pacifique).
import { tr } from '../i18n.js';
import { LAND_DETAILED, LAND_COARSE, GRID } from '../data/world.js';
import { ICE_PLACES, iceOpen } from '../sim/ice.js';
import { haversineNm } from '../sim/routing.js';
import { BORDERS, COUNTRIES, WATERS } from '../data/countries.js';
import { PORTS, PORT_IDS } from '../data/ports.js';
import { pointAlong } from '../sim/routing.js';
import { flagImage } from './flags.js';
import { emblemInk } from './logos.js';
import { embargoOn } from '../data/sanctions.js';
import { portMarks, marksKey, drawUnderline, showPortTip, hidePortTip, marksBelow } from './portmarks.js';
import { longPress } from './tooltip.js';
import { PIRACY_ZONES, piracyNow, zoneOn } from '../sim/piracy.js';
import { mapShipSprite, drawMapShip, mapSize, shipZoom, paceOf, sootOf } from './mapships.js';
import { mapShipView, headingSprite, drawHeadingShip, screenHeading, headingDir } from './mapheading.js';
import { artKey } from './futureships.js';
import { reducedMotion } from './motion.js';
import { nightShown, drawNight, nightStale, drawWaves, nightRoutes } from './mapambient.js';
import { seaMapShown, seaMapKey, seaTint, seaMarks, seaLabels, MARKS } from './seamap.js';
import { eggFx, swayOffset, drawEggFx, drawEggUnder, eggClone } from './mapeggs.js';
import { iceSheet, drawIce } from './mapice.js';
import { stormCloud } from './mapstorm.js';
import { drawStyledGround, mapStyle, pixelStyle, pixelSize, SEA_INK } from './mapstyle.js';
import { starAt } from '../sim/mafia.js';
import { stepStorm } from '../sim/events.js';
import { HURRICANE } from '../sim/hurricanes.js';
import { darkPorts } from '../sim/dark.js';
import { drawStar } from './mafiastar.js';

// Texte de la carte (noms de ports et de pays, badges) : Saira, la police du texte du jeu (--sans dans style.css).
const SANS = 'PdaIcons, Saira, system-ui, sans-serif';

// Étiquettes des ports voisins qui se chevaucheraient : côté du point et décalage vertical (px).
// Animations d'ambiance (pavillons pirates) : figées si le joueur a demandé moins de mouvement.

const LABEL_PLACE = {
  ras_tanura: ['left', -6], ras_laffan: ['left', 7], dubai: ['right', 4], bandar_abbas: ['right', -8], karachi: ['right', -10],
  durban: ['left', 4], richards_bay: ['right', -4],
  abidjan: ['left', 0], tema: ['right', -8], lagos: ['right', 5],
  colon: ['left', 0], cartagena: ['right', -8], puerto_la_cruz: ['right', 3],
  port_klang: ['left', -3], singapour: ['right', 4],
  marseille: ['left', 2], genes: ['right', -3],
  hambourg: ['left', -7], rotterdam: ['right', 4],
};

// Couleurs de la carte (style carte marine).
const C = {
  seaTop: '#c2d9e4', seaBottom: '#b5cfdc', land: '#efe5c9', coast: '#7c8986', border: '#b29c74',
  grid: 'rgba(30,58,85,0.08)', equator: 'rgba(30,58,85,0.18)', ink: '#1c2a33', halo: 'rgba(251,248,241,0.92)',
  portHl: '#0f6f76', ocean: 'rgba(30,58,85,0.5)', country: 'rgba(110,92,60,0.55)', dot: '#fbf8f1',
};

// Points des ports (choix du propriétaire) : pastille crème cerclée d'encre, sans couleur (elle ne se confond avec
// aucune compagnie et se lit sur la mer, la terre et la nuit). Plus le port est grand, plus la pastille et son anneau
// grandissent ; les ports géants ont un second anneau. Rayon et épaisseur en px à 1920 × 1080, par taille de port.
const PORT_DOT = { r: [0, 2.2, 3, 4, 5.2, 6.6], ring: [0, 1.4, 1.7, 2.1, 2.6, 3] };
// Noms des ports : un peu plus grands et plus gras pour les grands ports (hiérarchie d'une carte).
const CITY_BY_SIZE = { k: [0, 0.9, 0.95, 1, 1.08, 1.18], weight: [0, 600, 600, 600, 700, 700] };

// Tempêtes tournantes des tropiques : dessinées avec un œil.
const TROPICAL = new Set(['Ouragan', 'Typhon', 'Cyclone']);

// Noms des océans et des mers, en italique comme sur une carte marine.
const SEAS = [
  ['Océan Atlantique', -38, 30, 0], ['Océan Atlantique', -18, -24, 0], ['Océan Pacifique', -145, 12, 0],
  ['Océan Pacifique', -118, -28, 0], ['Océan Pacifique', 168, 28, 0], ['Océan Indien', 78, -22, 0],
  ['Mer Méditerranée', 17, 34.5, 3], ['Mer de Chine', 114, 13, 3], ['Golfe du Mexique', -90, 25, 3.5],
  ['Mer des Caraïbes', -75, 14.5, 3.5], ['Mer d\'Arabie', 63, 14, 3.5], ['Golfe de Guinée', 2, 1, 4],
  ['Mer du Nord', 3, 56, 5], ['Mer Rouge', 38, 20.5, 6], ['Golfe Persique', 51.5, 27.4, 7], ['Mer de Tasman', 160, -38, 4],
  ['Golfe du Bengale', 88, 14, 4], ['Mer du Japon', 135, 40, 5], ['Mer Baltique', 19, 57, 5], ['Océan Austral', 40, -55, 0],
];

function buildLines(str) {
  const path = new Path2D();
  for (const line of str.split(';')) {
    const v = line.split(',');
    let x = 0, y = 0;
    for (let i = 0; i < v.length; i += 2) {
      x += +v[i]; y += +v[i + 1];
      if (i === 0) path.moveTo(x / 100, -y / 100); else path.lineTo(x / 100, -y / 100);
    }
  }
  return path;
}

// Eaux nationales (≤ 200 milles des côtes) plus claires, limite avec les eaux internationales.
function buildWatersImage() {
  const W = 720, H = 360;
  const owner = new Uint8Array(W * H);
  const v = WATERS.split(',').map(Number);
  let i = 0;
  for (let k = 0; k < v.length; k += 2) { owner.fill(v[k], i, i + v[k + 1]); i += v[k + 1]; }
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const g = canvas.getContext('2d');
  const img = g.createImageData(W, H);
  for (let c = 0; c < W * H; c++) {
    const row = (c / W) | 0, col = c % W;
    let a = 0, rgb = [255, 255, 255];
    if (owner[c]) a = 80;
    else {
      // Case des eaux internationales qui touche des eaux nationales : trait de limite.
      for (const [dr, dc] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
        const r = row + dr;
        if (r >= 0 && r < H && owner[r * W + (col + dc + W) % W]) { a = 60; rgb = [30, 58, 85]; break; }
      }
    }
    img.data.set([rgb[0], rgb[1], rgb[2], a], c * 4);
  }
  g.putImageData(img, 0, 0);
  // Agrandi et adouci pour éviter l'effet d'escalier de la grille.
  const smooth = document.createElement('canvas');
  smooth.width = W * 4; smooth.height = H * 4;
  const sg = smooth.getContext('2d');
  sg.imageSmoothingEnabled = true;
  if ('filter' in sg) sg.filter = 'blur(3px)';
  sg.drawImage(canvas, 0, 0, W * 4, H * 4);
  return { canvas: smooth, owner };
}

const LAT_TOP = 85, LAT_BOTTOM = -60; // bords du monde ; tirée vers le bas, la carte arrête son haut sous la barre du haut

function buildPath(str) {
  const path = new Path2D();
  for (const ring of str.split(';')) {
    const v = ring.split(',');
    let x = 0, y = 0;
    for (let i = 0; i < v.length; i += 2) {
      x += +v[i]; y += +v[i + 1];
      const px = x / 100, py = -y / 100;
      if (i === 0) path.moveTo(px, py); else path.lineTo(px, py);
    }
    path.closePath();
  }
  return path;
}

// Couleur de la compagnie avec transparence (routes en tirets).
const alpha = (hex, a) => `rgba(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(',')},${a})`;

export class MapView {
  constructor(root, handlers = {}) {
    this.root = root;
    this.handlers = handlers;
    this.base = document.createElement('canvas');
    this.over = document.createElement('canvas');
    // Noms des ports : dessinés à part (refaits avec le fond), puis posés par-dessus les navires à
    // chaque image, sous le navire choisi et les pastilles : ils restent lisibles quand un navire
    // passe ou attend à quai.
    this.names = document.createElement('canvas');
    this.base.className = 'map-layer';
    this.over.className = 'map-layer';
    root.append(this.base, this.over);
    this.bctx = this.base.getContext('2d');
    this.octx = this.over.getContext('2d');
    this.nctx = this.names.getContext('2d');
    this.paths = { detailed: buildPath(LAND_DETAILED), coarse: buildPath(LAND_COARSE), borders: buildLines(BORDERS) };
    this.waters = buildWatersImage();
    // Les drapeaux sont des images : redessiner le fond quand elles sont prêtes.
    for (const id of PORT_IDS) {
      const img = flagImage(PORTS[id].flag);
      if (!img.complete) img.addEventListener('load', () => { this.dirty = true; }, { once: true });
    }
    this.view = { cx: 20, cy: -22, scale: 3 };
    this.shipZ = 1; // taille des navires selon le zoom (shipZoom), mise à jour à chaque image
    this.shiftX = 0; // décalage de la copie du monde en cours de dessin (eachCopy), en px d'écran
    this.dirty = true;
    // Icônes (police PdaIcons, limitée aux émojis du jeu) et texte (Saira) : redessiner quand elles sont chargées.
    document.fonts?.load('16px PdaIcons', '⚓☠🚢').then(() => { this.dirty = true; }, () => {});
    document.fonts?.load('700 16px Saira', 'Aa').then(() => { this.dirty = true; }, () => {});
    // Taille de l'interface changée (écran, menu ☰) : navires et noms de ports suivent.
    // (la barre du haut change de hauteur : la butée du haut de la carte la suit)
    window.addEventListener('uiscale', () => this.setView(this.view.cx, this.view.cy, this.view.scale));
    this.pointers = new Map();
    this.preview = null;
    this.highlightPorts = null;
    this.matchPorts = null; // ports trouvés par la recherche (ui/portsearch.js), allumés en sarcelle
    this.matchKey = '';
    this.attach();
    this.resize();
    new ResizeObserver(() => this.resize()).observe(root);
  }

  setGame(state, ctx, ui) { this.state = state; this.ctx = ctx; this.ui = ui; this.dirty = true; }
  // Carte nue (touche patron) : terres, mers, frontières, noms des pays et des mers, rien du jeu.
  setBare(on) { this.bare = on; this.dirty = true; }
  // Régions du monde (ui/seamap.js) : allumées tant que la page 🚩 est ouverte (victoryPanel, mapSeas).
  setSeaRegions(on) { if (!!on !== !!this.seaRegions) { this.seaRegions = !!on; this.dirty = true; } }
  // Survol du classement (en bas à gauche, ui/seaheld.js) : l'indice d'une compagnie (son nom ou son emblème : seules ses
  // régions, à sa couleur), 'all' (le reste du classement : toutes les régions, chacune à la couleur de son maître) ou
  // null (fin du survol).
  setSeaFocus(id) { if ((id ?? null) !== (this.seaFocus ?? null)) { this.seaFocus = id ?? null; this.dirty = true; } }
  // Recherche de ports (ui/portsearch.js) : les ports qui conviennent, ou null quand le panneau est fermé ou sans filtre.
  setMatchPorts(ids) {
    const key = ids ? ids.join(',') + '|' : '';
    if (key === this.matchKey) return;
    this.matchKey = key; this.matchPorts = ids ? new Set(ids) : null; this.dirty = true;
  }

  resize() {
    const r = this.root.getBoundingClientRect();
    this.w = Math.max(1, r.width); this.h = Math.max(1, r.height);
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    for (const c of [this.base, this.over, this.names]) {
      c.width = Math.round(this.w * this.dpr); c.height = Math.round(this.h * this.dpr);
      c.style.width = this.w + 'px'; c.style.height = this.h + 'px';
    }
    // Tout dézoomé, le monde tient de haut en bas, quel que soit le format de l'écran. Sur un écran très large
    // (32:9), il est alors plus large qu'un tour du monde : il se répète sur les côtés (eachCopy), deux tours au plus.
    this.minScale = Math.max(this.h / (LAT_TOP - LAT_BOTTOM), this.w / 720);
    this.setView(this.view.cx, this.view.cy, Math.max(this.view.scale, this.minScale));
  }

  // Bas de la barre du haut, en px de la carte (0 tant qu'elle est cachée : écran titre).
  topInset() {
    const hud = document.getElementById('hud');
    if (!hud?.offsetHeight) return 0;
    return Math.max(0, Math.min(this.h / 2, hud.getBoundingClientRect().bottom - this.root.getBoundingClientRect().top));
  }

  setView(cx, cy, scale) {
    scale = Math.max(this.minScale || 1, Math.min(80, scale));
    // En haut, la carte glisse jusqu'à mettre le haut du monde sous la barre du haut (et non sous l'écran) : le
    // passage du Nord-Est (77,8° N) et ses navires se découvrent en tirant la carte vers le bas, même tout dézoomé
    // (choix du propriétaire, 2026-12-14 : la taille du monde ne change pas, le grand sud sort alors de l'écran).
    const top = -LAT_TOP + (this.h / 2 - this.topInset()) / scale, bottom = -LAT_BOTTOM - this.h / 2 / scale;
    cy = top > bottom ? (top + bottom) / 2 : Math.max(top, Math.min(bottom, cy));
    cx = ((cx + 540) % 360) - 180;
    this.view = { cx, cy, scale };
    this.dirty = true;
  }

  // Centre un point dans la partie visible de la carte (à gauche du panneau ouvert).
  centerOn(lon, lat, scale) {
    scale = Math.max(this.minScale || 1, Math.min(80, scale || Math.max(this.view.scale, 6)));
    const covered = this.w - this.visibleRight();
    const offset = covered < this.w * 0.9 ? covered / 2 : 0;
    this.setView(lon + offset / scale, -lat, scale);
  }
  // Bord droit de la partie visible de la carte : le panneau ouvert (et les boutons à sa droite) la masquent.
  visibleRight() {
    const panel = document.getElementById('panel');
    return panel && !panel.hidden ? panel.getBoundingClientRect().left : this.w;
  }
  // Cadre une route dans la partie visible (sous la barre, à gauche du panneau), en glissant
  // doucement ; ne bouge pas si elle est déjà entièrement visible, et ne fait que dézoomer.
  // opts.x0 : bord gauche de la partie visible (une fenêtre à gauche, ui/hurricane.js) ; opts.zoomIn : cadre aussi en
  // zoomant, même si tout est déjà visible.
  fitRoute(points, opts = {}) {
    if (!points?.length) return;
    const right = this.visibleRight();
    if (right < this.w * 0.35) return; // panneau presque plein écran (téléphone) : rien à cadrer
    const area = { x0: opts.x0 ?? 16, x1: right - 16, y0: 110, y1: this.h - 60 };
    const inside = points.every(([lon, lat]) => { const [x, y] = this.toScreen(lon, lat); return x > area.x0 && x < area.x1 && y > area.y0 && y < area.y1; });
    if (inside && !opts.zoomIn) return;
    const lons = [points[0][0]];
    for (let i = 1; i < points.length; i++) {
      let l = points[i][0];
      while (l - lons[i - 1] > 180) l -= 360;
      while (l - lons[i - 1] < -180) l += 360;
      lons.push(l);
    }
    const lats = points.map((p) => p[1]);
    const minLon = Math.min(...lons), maxLon = Math.max(...lons), minLat = Math.min(...lats), maxLat = Math.max(...lats);
    const w = area.x1 - area.x0, h = area.y1 - area.y0;
    const fit = Math.min(w / Math.max(1, (maxLon - minLon) * 1.12), h / Math.max(1, (maxLat - minLat) * 1.12));
    const scale = Math.max(this.minScale, Math.min(opts.zoomIn ? 48 : this.view.scale, fit));
    const cLon = (minLon + maxLon) / 2, cLat = (minLat + maxLat) / 2;
    let cx = cLon + (this.w / 2 - (area.x0 + w / 2)) / scale;
    let cy = -cLat + (this.h / 2 - (area.y0 + h / 2)) / scale;
    if (fit < scale) {
      // Trop longue pour tenir entière : on garde l'arrivée bien visible près du bord, côté où elle se trouve
      // (le départ, c'est le port où l'on est déjà).
      const dLon = lons[lons.length - 1], dLat = lats[lats.length - 1];
      const tx = dLon >= lons[0] ? area.x1 - 70 : area.x0 + 70;
      cx = dLon + (this.w / 2 - tx) / scale;
      const ty = this.h / 2 + (-dLat - cy) * scale;
      if (ty < area.y0 + 30 || ty > area.y1 - 30) cy = -dLat + (this.h / 2 - (area.y0 + h / 2)) / scale;
    }
    this.glideTo(cx, cy, scale);
  }
  glideTo(cx, cy, scale, ms = 320) {
    const from = { ...this.view }, t0 = performance.now();
    let dx = ((cx - from.cx + 540) % 360) - 180; // le plus court chemin autour du globe
    const id = (this.glideId = (this.glideId || 0) + 1);
    const step = (now) => {
      if (id !== this.glideId) return; // un autre glissement a pris le relais
      const k = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - k, 3);
      this.setView(from.cx + dx * e, from.cy + (cy - from.cy) * e, from.scale * Math.pow(scale / from.scale, e));
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  fitWorld() { this.setView(15, -LAT_BOTTOM, this.minScale); } // le bas du monde au bas de l'écran, comme avant

  // Coordonnées écran d'un point ; la copie du monde la plus proche du centre est choisie (décalée d'un tour du
  // monde pendant eachCopy).
  toScreen(lon, lat) {
    const { cx, cy, scale } = this.view;
    let dx = lon - cx;
    dx = ((dx + 540) % 360) - 180;
    return [this.w / 2 + dx * scale + this.shiftX, this.h / 2 + (-lat - cy) * scale];
  }
  // Écran plus large qu'un tour du monde (32:9 tout dézoomé) : le monde se répète sur les côtés, comme une carte
  // en ligne. Rejoue fn pour chaque copie visible, toScreen décalé d'un tour du monde à chaque fois ; une seule
  // copie (sans décalage) dès qu'un tour du monde déborde de l'écran, soit sur tous les écrans habituels.
  eachCopy(fn) {
    const band = 360 * this.view.scale, M = 60; // M : marge pour ce qui dépasse du bord (noms, navires)
    if (band >= this.w + 2 * M) { fn(); return; }
    for (let k = -2; k <= 2; k++) {
      const left = this.w / 2 - band / 2 + k * band;
      if (left > this.w + M || left + band < -M) continue;
      this.shiftX = k * band;
      try { fn(); } finally { this.shiftX = 0; }
    }
  }
  toWorld(x, y) {
    const { cx, cy, scale } = this.view;
    return [cx + (x - this.w / 2) / scale, -(cy + (y - this.h / 2) / scale)];
  }

  // ---------- Interaction ----------
  attach() {
    const el = this.over;
    el.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') hidePortTip(); });
    // Au doigt (tablette), l'appui long sur le nom d'une ville montre ses états comme le survol à la souris ; le doigt
    // levé n'ouvre alors pas la ville.
    longPress(el, (e) => this.pressAt(e), hidePortTip);
    el.addEventListener('pointerdown', (e) => {
      hidePortTip();
      this.pressed = false;
      this.glideId = (this.glideId || 0) + 1; // la main reprend : on arrête un glissement en cours
      el.setPointerCapture(e.pointerId);
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t0: performance.now() });
      this.pinch = null;
    });
    el.addEventListener('pointermove', (e) => {
      const p = this.pointers.get(e.pointerId);
      if (!p) { this.hoverAt(e); return; }
      const r = el.getBoundingClientRect();
      if (this.pointers.size === 1) {
        const { cx, cy, scale } = this.view;
        this.setView(cx - (e.clientX - p.x) / scale, cy - (e.clientY - p.y) / scale, scale);
      } else if (this.pointers.size === 2) {
        const [a, b] = [...this.pointers.values()];
        const before = Math.hypot(a.x - b.x, a.y - b.y);
        p.x = e.clientX; p.y = e.clientY;
        const after = Math.hypot(a.x - b.x, a.y - b.y);
        const mx = (a.x + b.x) / 2 - r.left, my = (a.y + b.y) / 2 - r.top;
        if (before > 0) this.zoomAt(mx, my, after / before);
        return;
      }
      p.x = e.clientX; p.y = e.clientY;
    });
    const up = (e) => {
      const p = this.pointers.get(e.pointerId);
      if (!p) return;
      const moved = Math.hypot(e.clientX - p.x0, e.clientY - p.y0);
      const wasSingle = this.pointers.size === 1;
      this.pointers.delete(e.pointerId);
      if (this.pressed) { this.pressed = false; return; }
      if (wasSingle && moved < 8 && performance.now() - p.t0 < 600) {
        const r = el.getBoundingClientRect();
        this.tap(e.clientX - r.left, e.clientY - r.top);
      }
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', (e) => this.pointers.delete(e.pointerId));
    el.addEventListener('wheel', (e) => {
      hidePortTip();
      this.glideId = (this.glideId || 0) + 1; // la main reprend : on arrête un glissement en cours
      e.preventDefault();
      const r = el.getBoundingClientRect();
      this.zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * 0.0015));
    }, { passive: false });
    el.addEventListener('dblclick', (e) => {
      const r = el.getBoundingClientRect();
      this.zoomAt(e.clientX - r.left, e.clientY - r.top, 2);
    });
  }

  zoomAt(x, y, factor) {
    const [lon, lat] = this.toWorld(x, y);
    const scale = Math.max(this.minScale, Math.min(80, this.view.scale * factor));
    const cx = lon - (x - this.w / 2) / scale;
    const cy = -lat - (y - this.h / 2) / scale;
    this.setView(cx, cy, scale);
  }

  tap(x, y) {
    if (this.bare) return; // touche patron : rien à toucher sur la carte nue
    const zs = mapSize().ship * this.shipZ;
    let best = null, bestD = 18 * zs;
    for (const s of this.shipScreenPos || []) {
      if (s.docked) continue; // vos navires à quai : leur étiquette (plus bas)
      const d = Math.hypot(s.x - x, s.y - y) - (s.own ? 4 : 0);
      if (d < bestD) { bestD = d; best = { kind: 'ship', id: s.id }; }
    }
    // Le nom d'une ville (ou son point) touché : son port, même loin du point, sauf un navire juste sous
    // le doigt (les noms passent au-dessus des navires, mais un navire visé reste à lui).
    // L'étiquette de vos navires à quai : un seul, il est choisi ; plusieurs, le port les liste.
    const tag = this.tagAt(x, y), name = !tag && this.nameAt(x, y);
    if (tag?.build && !(best && bestD < 8 * zs)) best = { kind: 'build', id: tag.build[0] };
    else if (tag && !(best && bestD < 8 * zs)) best = tag.ids.length === 1 ? { kind: 'ship', id: tag.ids[0] } : { kind: 'port', id: tag.port, docked: true };
    else if (name && !(best && bestD < 8 * zs)) best = { kind: 'port', id: name.id };
    if (!best) {
      // La copie du port la plus proche du point touché (le monde peut se répéter sur un écran très large).
      const [lon0] = this.toWorld(x, y), { cy, scale } = this.view;
      for (const id of PORT_IDS) {
        const P = PORTS[id], dl = P.lon - lon0;
        const px = x + (dl - 360 * Math.round(dl / 360)) * scale, py = this.h / 2 + (-P.lat - cy) * scale;
        const d = Math.hypot(px - x, py - y);
        if (d < bestD) { bestD = d; best = { kind: 'port', id }; }
      }
    }
    if (best?.kind === 'ship') this.handlers.onShip?.(best.id);
    else if (best?.kind === 'build') this.handlers.onBuild?.(best.id);
    else if (best?.kind === 'port') this.handlers.onPort?.(best.id, !!best.docked);
    else this.handlers.onEmpty?.();
  }

  // Trame claire des régions bleues et turquoises (MARKS dans ui/seamap.js), sur la grille de pixels de la carte : le
  // masque (force de la teinte) mis à une case par pixel de carte, la trame accrochée au monde (elle suit la carte qu'on
  // fait glisser), puis agrandie sans lissage.
  drawSeaMarks(g, mask) {
    const { cx, cy, scale } = this.view, dpr = this.dpr, P = pixelSize(this);
    const x0 = (this.w / 2 + (-180 - cx) * scale) * dpr, y0 = (this.h / 2 + (-90 - cy) * scale) * dpr;
    const sx = ((x0 % P) + P) % P, sy = ((y0 % P) + P) % P;
    const dw = Math.ceil(this.w * dpr / P) + 2, dh = Math.ceil(this.h * dpr / P) + 2;
    const c = this.marksCanvas || (this.marksCanvas = document.createElement('canvas'));
    if (c.width !== dw || c.height !== dh) { c.width = dw; c.height = dh; }
    const m = c.getContext('2d');
    m.globalCompositeOperation = 'source-over';
    m.clearRect(0, 0, dw, dh);
    m.imageSmoothingEnabled = true;
    this.copies((off) => m.drawImage(mask, (x0 + off * scale * dpr - sx) / P + 1, (y0 - sy) / P + 1, (360 * scale * dpr) / P, (180 * scale * dpr) / P));
    const kind = MARKS.kind, T = kind === 'dots' ? MARKS.dots : MARKS.hatch;
    if (!this.marksTile || this.marksTile.kind !== kind) {
      const t = document.createElement('canvas');
      t.width = t.height = T;
      const tg = t.getContext('2d');
      tg.fillStyle = MARKS.color;
      for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
        if (kind === 'dots' ? (x === 0 && y === 0) || (x === T / 2 && y === T / 2) : (x - y + T) % T === 0) tg.fillRect(x, y, 1, 1);
      }
      this.marksTile = { kind, tile: t };
    }
    const pat = m.createPattern(this.marksTile.tile, 'repeat');
    const ox = Math.round((x0 - sx) / P) + 1, oy = Math.round((y0 - sy) / P) + 1; // case du coin du monde
    pat.setTransform(new DOMMatrix().translate(((ox % T) + T) % T, ((oy % T) + T) % T));
    m.globalCompositeOperation = 'source-in';
    m.fillStyle = pat;
    m.fillRect(0, 0, dw, dh);
    g.imageSmoothingEnabled = false;
    g.drawImage(c, (sx - P) / dpr, (sy - P) / dpr, (dw * P) / dpr, (dh * P) / dpr);
  }

  // Glaces : les cellules prises (ui/mapice.js en fait la banquise dessinée et son contour), refaites quand un lieu
  // gèle ou dégèle.
  iceMask(state) {
    const frozen = ICE_PLACES.filter((id) => !iceOpen(state, id));
    const key = frozen.join(',');
    if (this.iceKey === key) return this.iceSheet;
    this.iceKey = key;
    this.iceSheet = null; this.iceEdgePath = null;
    if (!frozen.length || typeof document === 'undefined') return null;
    const ice = new Uint8Array(GRID.w * GRID.h);
    for (const id of frozen) for (const cell of this.iceCells(id)) ice[cell] = 1;
    this.iceEdgePath = this.iceEdge(ice);
    this.iceSheet = this.iceShore() && iceSheet(ice, this.iceShore());
    return this.iceSheet;
  }

  // Contour des glaces (choix du propriétaire : un trait bleu glace pour bien les voir, ui/mapice.js le dessine). Limite entre la glace et la
  // mer libre, en coordonnées du monde (x = longitude, y = −latitude) : carrés marchants sur les centres des cellules,
  // puis lissé. La terre compte comme de la glace : le trait ne longe jamais une côte, il s'arrête où la glace la
  // touche.
  iceEdge(ice) {
    const W = GRID.w, H = GRID.h, R = 360 / W, land = this.iceShore();
    if (!land) return null;
    const links = new Map(); // extrémité → extrémités voisines (deux au plus)
    const link = (a, b) => {
      for (const [k, n] of [[a, b], [b, a]]) { if (!links.has(k)) links.set(k, []); links.get(k).push(n); }
    };
    // Une extrémité est le milieu d'une arête entre deux centres voisins : vers la droite (paire) ou vers le bas.
    const right = (i, j) => (j * W + (i % W)) * 2, down = (i, j) => (j * W + (i % W)) * 2 + 1;
    for (let j = 0; j < H - 1; j++) for (let i = 0; i < W; i++) {
      const a = j * W + i, b = j * W + (i + 1) % W, c = b + W, d = a + W;
      if (!(ice[a] || ice[b] || ice[c] || ice[d])) continue; // loin de la glace : pas de trait (les côtes)
      const A = ice[a] || land[a], B = ice[b] || land[b], C2 = ice[c] || land[c], D = ice[d] || land[d];
      const top = A !== B && right(i, j), rgt = B !== C2 && down(i + 1, j), bot = D !== C2 && right(i, j + 1), lft = A !== D && down(i, j);
      const cut = [top, rgt, bot, lft].filter((e) => e !== false);
      if (cut.length === 2) link(cut[0], cut[1]);
      else if (cut.length === 4) {
        if (A) { link(top, rgt); link(bot, lft); } // la glace passe par le centre : on coupe les coins de mer
        else { link(top, lft); link(rgt, bot); }
      }
    }
    const at = (k) => {
      const n = k >> 1, col = n % W, row = (n / W) | 0;
      return k & 1 ? [-180 + (col + 0.5) * R, -90 + (row + 1) * R] : [-180 + (col + 1) * R, -90 + (row + 0.5) * R];
    };
    // Enchaîner les segments en lignes (ouvertes au bord d'une côte, fermées sinon), d'un seul tenant autour de
    // l'antiméridien, puis les lisser (Chaikin, deux passes).
    const path = new Path2D();
    let x0 = Infinity, x1 = -Infinity;
    const follow = (start) => {
      const keys = [start];
      for (let cur = start; ;) {
        const next = links.get(cur)?.pop();
        if (next === undefined) break;
        const back = links.get(next); back.splice(back.indexOf(cur), 1);
        keys.push(next); cur = next;
        if (next === start) break;
      }
      let closed = keys.length > 2 && keys[0] === keys[keys.length - 1];
      let pts = [];
      for (const k of closed ? keys.slice(0, -1) : keys) {
        const p = at(k), last = pts[pts.length - 1];
        if (last) p[0] += Math.round((last[0] - p[0]) / 360) * 360;
        pts.push(p);
      }
      // Une boucle qui ferait le tour du pôle ne se referme pas sur elle-même une fois déroulée.
      if (closed && Math.abs(pts[pts.length - 1][0] - pts[0][0]) > 180) closed = false;
      for (let pass = 0; pass < 2 && pts.length > 2; pass++) {
        const out = closed ? [] : [pts[0]], n = pts.length;
        for (let i = 0; i < (closed ? n : n - 1); i++) {
          const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % n];
          out.push([x0 * 0.75 + x1 * 0.25, y0 * 0.75 + y1 * 0.25], [x0 * 0.25 + x1 * 0.75, y0 * 0.25 + y1 * 0.75]);
        }
        if (!closed) out.push(pts[n - 1]);
        pts = out;
      }
      pts.forEach(([x, y], i) => {
        if (i) path.lineTo(x, y); else path.moveTo(x, y);
        x0 = Math.min(x0, x); x1 = Math.max(x1, x);
      });
      if (closed) path.closePath();
    };
    for (const [k, n] of links) if (n.length === 1) follow(k);
    for (const [k, n] of links) if (n.length) follow(k);
    return x0 <= x1 ? { path, x0, x1 } : null;
  }
  // Ce qui borde la glace sans contour, une valeur par cellule : la terre du routage (côtes comprises, un peu plus
  // large que la terre dessinée, donc ni boucle le long d'un rivage ni îlot oublié), sauf la banquise permanente
  // que tools/build_world.mjs ferme au nord des trois couloirs arctiques : de la mer sur la carte, le trait la borde.
  iceShore() {
    if (this.shoreGrid) return this.shoreGrid;
    const land = this.ctx?.router?.land;
    if (!land) return null;
    const W = GRID.w, R = 360 / W;
    const lane = (lon, lat) => lat <= 66 || (lat <= 78 && (lon >= -12 || lon < -172)) || (lat <= 73 && lon >= -172 && lon < -140);
    return (this.shoreGrid = Uint8Array.from(land, (v, i) => {
      const lon = -180 + ((i % W) + 0.5) * R, lat = 90 - (((i / W) | 0) + 0.5) * R;
      return v && lat >= -62 && lane(lon, lat) ? 1 : 0;
    }));
  }

  // Cellules de mer qui gèlent : le passage du Nord-Est, ou la mer autour d'un port saisonnier.
  iceCells(id) {
    this.iceCache ??= {};
    if (this.iceCache[id]) return this.iceCache[id];
    let cells = [];
    if (GRID.canals[id]) cells = GRID.canals[id];
    else {
      const router = this.ctx?.router, P = PORTS[id];
      if (router) {
        const start = router.portCell[id], seen = new Set([start]), queue = [start];
        while (queue.length) {
          const c = queue.pop();
          cells.push(c);
          const row = (c / GRID.w) | 0, col = c % GRID.w;
          for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const r = row + dr; if (r < 0 || r >= GRID.h) continue;
            const n = r * GRID.w + (col + dc + GRID.w) % GRID.w;
            if (seen.has(n) || router.land[n]) continue;
            seen.add(n);
            const [x, y] = router.center(n);
            if (haversineNm(P.lon, P.lat, x, y) < 420) queue.push(n);
          }
        }
      }
    }
    return (this.iceCache[id] = cells);
  }

  // ---------- Dessin ----------
  // Contour lissé d'une zone (spline de Catmull-Rom fermée : la courbe passe par chaque point, ni cercle
  // ni dents de scie), ajouté au chemin courant pour chaque copie visible du monde. Une copie place tout
  // le contour d'un bloc : choisir la copie point par point (toScreen) coupait en deux une zone à cheval
  // sur le bord opposé de la vue, et ses deux moitiés se rejoignaient par une bande à travers la carte.
  // Renvoie le nombre de copies tracées (0 : zone hors écran).
  zonePath(g, poly) {
    const { cx, cy, scale } = this.view;
    let drawn = 0;
    this.copies((off) => {
      const pts = poly.map(([lo, la]) => [this.w / 2 + (lo + off - cx) * scale, this.h / 2 + (-la - cy) * scale]);
      const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]);
      if (Math.max(...xs) < 0 || Math.min(...xs) > this.w || Math.max(...ys) < 0 || Math.min(...ys) > this.h) return;
      const n = pts.length, P = (i) => pts[(i + n) % n];
      g.moveTo(pts[0][0], pts[0][1]);
      for (let i = 0; i < n; i++) {
        const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
        g.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]);
      }
      g.closePath();
      drawn++;
    });
    return drawn;
  }
  copies(fn, pad = 0) { // pad : px d'écran à couvrir en plus de chaque côté
    const { cx, scale } = this.view;
    const span = (this.w / 2 + pad) / scale + 5;
    for (let k = -2; k <= 2; k++) {
      const off = k * 360;
      if (off - 180 > cx + span || off + 180 < cx - span) continue;
      fn(off);
    }
  }

  drawBase() {
    const g = this.bctx, { cx, cy, scale } = this.view, dpr = this.dpr;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const path = scale >= 4.5 ? this.paths.detailed : this.paths.coarse;
    this.landPath = path; // la terre telle qu'elle est dessinée : masque des vagues (atSea) et glaces
    this.mask = null;
    const sea = () => {
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const grad = g.createLinearGradient(0, 0, 0, this.h);
      grad.addColorStop(0, C.seaTop);
      grad.addColorStop(1, C.seaBottom);
      g.fillStyle = grad;
      g.fillRect(0, 0, this.w, this.h);
      // Eaux nationales et eaux internationales.
      g.imageSmoothingEnabled = true;
      this.copies((off) => {
        g.drawImage(this.waters.canvas, this.w / 2 + (off - 180 - cx) * scale, this.h / 2 + (-90 - cy) * scale, 360 * scale, 180 * scale);
      });

      // Graticule tous les 30°.
      g.strokeStyle = C.grid;
      g.lineWidth = 1;
      g.beginPath();
      for (let lon = -540; lon <= 540; lon += 30) {
        const x = this.w / 2 + (lon - cx) * scale;
        if (x < -2 || x > this.w + 2) continue;
        g.moveTo(x, 0); g.lineTo(x, this.h);
      }
      for (let lat = -60; lat <= 60; lat += 30) {
        const y = this.h / 2 + (-lat - cy) * scale;
        g.moveTo(0, y); g.lineTo(this.w, y);
      }
      g.stroke();
      // Équateur en tirets.
      g.strokeStyle = C.equator;
      g.setLineDash([6, 6]);
      g.beginPath();
      const ye = this.h / 2 - cy * scale;
      g.moveTo(0, ye); g.lineTo(this.w, ye); g.stroke();
      g.setLineDash([]);
    };
    const land = () => {
      this.copies((off) => {
        g.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * (this.w / 2 + (off - cx) * scale), dpr * (this.h / 2 - cy * scale));
        g.fillStyle = C.land;
        g.fill(path);
        g.lineWidth = 1.1 / scale;
        g.strokeStyle = C.coast;
        g.stroke(path);
        if (scale >= 2.2) {
          g.setLineDash([3 / scale, 2.5 / scale]);
          g.lineWidth = 0.9 / scale;
          g.strokeStyle = C.border;
          g.stroke(this.paths.borders);
          g.setLineDash([]);
        }
      });
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    // Style de carte (☰ → Affichage) : la carte peinte ou pixel pose son propre fond (mer, terre, relief) ; la
    // classique, en secours, sous les tuiles qui se calculent encore.
    const styled = drawStyledGround(this, g, path, () => { sea(); land(); }, SEAS.filter((sn) => scale >= sn[3]));
    if (!styled) sea();
    g.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Noms des mers.
    const T = (n) => Math.round(n * mapSize().ui * 2) / 2; // textes de la carte : suivent la taille de l'écran
    g.font = `italic ${T(scale > 6 ? 14 : 12)}px PdaIcons, 'Libre Baskerville', Georgia, serif`;
    g.fillStyle = (styled && SEA_INK[mapStyle()]) || C.ocean;
    g.textAlign = 'center';
    if ('letterSpacing' in g) g.letterSpacing = '2px';
    this.eachCopy(() => {
      for (const [name, lon, lat, minScale] of SEAS) {
        if (scale < minScale) continue;
        const [x, y] = this.toScreen(lon, lat);
        if (x > -100 && x < this.w + 100 && y > -20 && y < this.h + 20) g.fillText(tr(name), x, y);
      }
    });
    if ('letterSpacing' in g) g.letterSpacing = '0px';
    g.textAlign = 'left';

    // Glaces : la banquise blanche et texturée et son contour (ui/mapice.js), sur la mer et sous la nuit ; sur la
    // carte classique, avant la terre, qui la découpe.
    this.iceDrawn = this.state ? this.iceMask(this.state) : null;
    if (!this.bare) drawIce(this, g, this.iceDrawn, this.iceEdgePath, styled);
    if (!styled) land();
    // Régions du monde (« Seul maître à bord », ui/seamap.js) : la mer autour de chaque région à la couleur de son maître, et
    // son nom en mer, tant que la page 🚩 est ouverte ou toujours (☰ → Affichage) ; la terre reste nette (découpée). Sur les
    // cartes en pixels, à la mer sombre, la couleur est franche (STRONG dans seamap.js).
    const strong = styled && pixelStyle();
    const focus = this.seaFocus ?? null, only = typeof focus === 'number' ? focus : null; // survol du classement
    const tint = !this.bare && this.state && (focus != null || this.seaRegions || seaMapShown()) ? seaTint(this.state, strong, only) : null;
    if (tint) {
      g.save();
      const clip = new Path2D();
      clip.rect(0, 0, this.w, this.h);
      this.copies((off) => clip.addPath(path, new DOMMatrix([scale, 0, 0, scale, this.w / 2 + (off - cx) * scale, this.h / 2 - cy * scale])));
      g.clip(clip, 'evenodd');
      g.imageSmoothingEnabled = true;
      this.copies((off) => g.drawImage(tint, this.w / 2 + (off - 180 - cx) * scale, this.h / 2 + (-90 - cy) * scale, 360 * scale, 180 * scale));
      const marks = strong ? seaMarks(this.state, only) : null;
      if (marks) this.drawSeaMarks(g, marks);
      g.restore();
      g.font = `italic 700 ${T(scale > 6 ? 15 : 13)}px ${SANS}`;
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
      if ('letterSpacing' in g) g.letterSpacing = '0.5px';
      const labels = seaLabels(this.state, only);
      this.eachCopy(() => {
        for (const l of labels) {
          const [x, y] = this.toScreen(l.lon, l.lat), name = tr(l.name);
          if (x < -200 || x > this.w + 200 || y < -20 || y > this.h + 20) continue;
          // Sur une couleur franche, le nom à la couleur du maître s'y perdrait : à l'encre, liseré de sa couleur.
          g.lineWidth = 4; g.strokeStyle = strong ? l.color : 'rgba(250,246,234,0.92)'; g.strokeText(name, x, y);
          g.fillStyle = strong ? '#1f2a36' : l.color; g.fillText(name, x, y);
        }
      });
      if ('letterSpacing' in g) g.letterSpacing = '0px';
      g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    }
    // Nuit à l'heure réelle (option) : le voile sur la mer et la terre, sous les noms et les ports.
    const night = nightShown();
    if (night) drawNight(this, g);

    // Noms des pays (les grands d'abord visibles, les petits en zoomant) ; liserés clairs la nuit.
    g.font = `700 ${T(9.5)}px ${SANS}`;
    g.fillStyle = C.country;
    g.textAlign = 'center';
    g.lineJoin = 'round';
    if ('letterSpacing' in g) g.letterSpacing = '1.5px';
    this.eachCopy(() => {
      for (const c of COUNTRIES) {
        if (Math.sqrt(c.a) * scale < 70) continue;
        const [x, y] = this.toScreen(c.x, c.y);
        if (x < -80 || x > this.w + 80 || y < -10 || y > this.h + 10) continue;
        const name = tr(c.n).toUpperCase();
        if (night) { g.lineWidth = 3; g.strokeStyle = 'rgba(251,248,241,0.6)'; g.strokeText(name, x, y); }
        g.fillText(name, x, y);
      }
    });
    if ('letterSpacing' in g) g.letterSpacing = '0px';
    g.textAlign = 'left';

    this.dockTags = [];
    // Touche patron : la carte seule, sans ports ni noms de ports.
    if (this.bare) { this.dirty = !!this.groundPending; return; }
    // Ports. Leurs noms vont sur le calque du dessus (this.names).
    const ng = this.nctx, fs = mapSize().city, k = fs / 11, u = mapSize().ui;
    ng.setTransform(dpr, 0, 0, dpr, 0, 0);
    ng.clearRect(0, 0, this.w, this.h);
    ng.textBaseline = 'middle';
    ng.lineJoin = 'round';
    const FW = Math.round(15 * k), FH = Math.round(10 * k); // drapeau à la taille du texte
    const dots = []; // une entrée par copie visible du port (le monde peut se répéter)
    this.eachCopy(() => {
      for (const id of PORT_IDS) {
        const P = PORTS[id];
        const [x, y] = this.toScreen(P.lon, P.lat);
        if (x < -60 || x > this.w + 60 || y < -20 || y > this.h + 20) continue;
        const hl = this.highlightPorts?.has(id), emb = embargoOn(P.flag);
        const { R, w, r } = this.portDot(P, hl), giant = P.size >= 5;
        // Pays sous embargo : halo rouge et anneau rouge continu liseré de blanc autour du point (le nom est souligné de rouge).
        // Port trouvé par la recherche : halo sarcelle et anneau liseré de blanc, au-delà des anneaux des compagnies
        // (le point, l'anneau rouge de l'embargo et ceux des ports d'attache restent tels quels).
        const hit = !!this.matchPorts?.has(id);
        if (hit) {
          const tg = g.createRadialGradient(x, y, r, x, y, r + 16 * u);
          tg.addColorStop(0, 'rgba(15,111,118,0.38)'); tg.addColorStop(1, 'rgba(15,111,118,0)');
          g.fillStyle = tg; g.beginPath(); g.arc(x, y, r + 16 * u, 0, Math.PI * 2); g.fill();
          g.beginPath(); g.arc(x, y, r + 7.5 * u, 0, Math.PI * 2); g.lineWidth = 2.6 * u; g.strokeStyle = C.portHl; g.stroke();
          g.beginPath(); g.arc(x, y, r + 9.3 * u, 0, Math.PI * 2); g.lineWidth = 1.2 * u; g.strokeStyle = 'rgba(255,255,255,0.9)'; g.stroke();
        }
        if (emb) {
          const hg = g.createRadialGradient(x, y, r, x, y, r + 11 * u);
          hg.addColorStop(0, 'rgba(196,54,44,0.42)'); hg.addColorStop(1, 'rgba(196,54,44,0)');
          g.fillStyle = hg; g.beginPath(); g.arc(x, y, r + 11 * u, 0, Math.PI * 2); g.fill();
          g.beginPath(); g.arc(x, y, r + 3 * u, 0, Math.PI * 2); g.lineWidth = 2.4 * u; g.strokeStyle = '#b8322a'; g.stroke();
          g.beginPath(); g.arc(x, y, r + 4.6 * u, 0, Math.PI * 2); g.lineWidth = u; g.strokeStyle = 'rgba(255,255,255,0.9)'; g.stroke();
        }
        g.beginPath(); g.arc(x, y, R + w / 2 + 1.2 * u, 0, Math.PI * 2); g.fillStyle = 'rgba(255,255,255,0.9)'; g.fill(); // liseré blanc
        g.beginPath(); g.arc(x, y, R, 0, Math.PI * 2); g.fillStyle = C.dot; g.fill();
        g.lineWidth = w; g.strokeStyle = hl ? C.portHl : C.ink; g.stroke();
        if (giant) { g.beginPath(); g.arc(x, y, R + w / 2 + 2.4 * u, 0, Math.PI * 2); g.lineWidth = 1.3 * u; g.stroke(); }
        dots.push({ id, P, x, y, r: r + (emb ? 5 * u : 0) + (hit ? 8 * u : 0), hl, hit });
      }
    });
    // Noms : les ports les plus importants d'abord, chacun du côté prévu (LABEL_PLACE), sinon à la
    // première place libre autour du point ; un petit port sans place libre n'est pas nommé
    // (il le sera en zoomant). Un port dans un état à connaître (glaces, embargo, gang, grève, marée noire :
    // ui/portmarks.js) passe juste après le port sélectionné et garde toujours son nom et son trait (règle n° 1).
    const placed = dots.map((d) => ({ x1: d.x - d.r - 1, x2: d.x + d.r + 1, y1: d.y - d.r - 1, y2: d.y + d.r + 1, id: d.id }));
    const free = (b, id) => !placed.some((o) => o.id !== id && b.x1 < o.x2 && b.x2 > o.x1 && b.y1 < o.y2 && b.y2 > o.y1);
    const gap = Math.round(4 * k);
    const cityFont = (size) => { const px = Math.round(fs * CITY_BY_SIZE.k[size]); return [px, `${CITY_BY_SIZE.weight[size]} ${px}px ${SANS}`]; };
    const me = this.state?.companies?.[this.ui?.activeCompany];
    // Vos navires à quai (choix du propriétaire, 2026-12-05) : une étiquette à vos couleurs au bout du nom de leur
    // port (le navire, leur nombre s'ils sont plusieurs), et ce port garde toujours son nom. Ils ne sont plus dessinés
    // sur l'eau : vue de loin, la première eau libre assez grande était souvent loin du port (Rotterdam en Norvège).
    // Chaque concurrent qui y a des navires ajoute sa pilule, plus petite, à ses couleurs, sans pastille d'activité (ce
    // qu'ils font ne regarde qu'eux), à tous les zooms (choix du propriétaire, 2026-12-05 : un navire qui accoste ne
    // doit pas disparaître sans rien qui montre où il est). Un port où des navires sont à quai garde donc toujours son nom.
    const co = this.ui?.activeCompany, docked = this.state ? dockedGroups(this.state, co) : new Map(), tags = [];
    const mine = (id) => docked.get(id)?.[0]?.co === co;
    // Vos navires en construction : une étiquette chantier 🚧 à vos couleurs au bout du nom du chantier (le nombre s'ils
    // sont plusieurs ; pas une grue, emblème de compagnie) ; touchée, le navire qui y prend forme (panels.js buildWindow).
    const builds = new Map();
    for (const o of this.state?.orders || []) if (o.owner === co && PORTS[o.yard]) (builds.get(o.yard) || builds.set(o.yard, []).get(o.yard)).push(o.id);
    for (const d of dots) d.marks = this.state ? portMarks(this.state, d.id, me) : [];
    // Recherche de ports en cours : les ports trouvés passent juste après le port sélectionné et gardent toujours leur
    // nom ; les autres ne gardent le leur que s'ils ont un état à connaître, des navires à quai ou un siège (règle n° 1).
    const homes = this.matchPorts ? new Set((this.state?.companies || []).filter((c) => !c.bankrupt).map((c) => c.homePort)) : null;
    const named = (d) => !homes || d.hit || d.marks.length || docked.has(d.id) || builds.has(d.id) || homes.has(d.id);
    const order = dots.filter((d) => named(d) && (d.hl || d.hit || d.marks.length || docked.has(d.id) || builds.has(d.id) || d.P.size >= 5 || scale > (d.P.size >= 4 ? 3 : 4.2)))
      .sort((a, b) => (b.hl - a.hl) || (b.hit - a.hit) || ((b.marks.length > 0) - (a.marks.length > 0)) || ((mine(b.id) || builds.has(b.id)) - (mine(a.id) || builds.has(a.id)))
        || (docked.has(b.id) - docked.has(a.id)) || (b.P.size - a.P.size));
    for (const d of order) {
      const { id, P, x, y, r, hl, hit, marks } = d;
      const groups = (docked.get(id) || []).map((gr) => ({ ...gr, own: gr.co === co, ...this.tagSize(ng, gr.ships.length, gr.co === co ? k : k * RIVAL_TAG_K) }));
      if (builds.has(id)) groups.splice(groups[0]?.own ? 1 : 0, 0, { co, own: true, build: builds.get(id), ships: [], ...this.tagSize(ng, builds.get(id).length, k) });
      const tagsW = groups.reduce((sum, gr) => sum + gr.w + gap, 0);
      const [px, font] = cityFont(P.size), half = Math.ceil(Math.max(FH, px, ...groups.map((gr) => gr.h)) / 2) + 1;
      ng.font = font;
      const flag = flagImage(P.flag);
      const hasFlag = flag.complete && flag.naturalWidth;
      const label = tr(P.name);
      // L'étoile de la Mafia (sim/mafia.js) au bout du nom d'une ville de gang qui vous connaît, avant les étiquettes.
      const star = me ? starAt(me, id) : 0, sw = star ? Math.round(px * 1.6) : 0;
      const tw = ng.measureText(label).width, bw = (hasFlag ? FW + gap : 0) + tw + 2 + tagsW + (sw ? sw + gap : 0);
      const below = marksBelow(marks) * u;
      const [pside, pdy] = LABEL_PLACE[id] || ['right', 0];
      const other = pside === 'left' ? 'right' : 'left';
      const tries = [[pside, pdy * k * Math.max(0.4, Math.min(1, 6 / scale))], [other, 0], [pside, -px], [pside, px], [other, -px], [other, px]];
      const box = (side, dy) => {
        const ly = y + dy, x1 = side === 'left' ? x - r - gap - bw : x + r + gap - 1;
        return { x1, x2: x1 + bw, y1: ly - half, y2: ly + half + below, ly, side };
      };
      let pick = null;
      for (const [side, dy] of tries) { const b = box(side, dy); if (free(b, id)) { pick = b; break; } }
      if (!pick) { if (!(hl || hit || marks.length || groups.length || P.size >= 5)) continue; pick = box(...tries[0]); }
      placed.push({ ...pick, id });
      const ly = pick.ly;
      // À droite du point : drapeau puis nom ; à gauche : nom puis drapeau, contre le point.
      const fx = pick.side === 'left' ? x - r - gap - FW : x + r + gap;
      const tx = pick.side === 'left' ? (hasFlag ? fx - gap - tw : x - r - gap - tw) : fx + (hasFlag ? FW + gap : 0);
      if (hasFlag) {
        const fy = Math.round(ly - FH / 2);
        ng.fillStyle = C.halo;
        ng.fillRect(fx - 1, fy - 1, FW + 2, FH + 2);
        ng.drawImage(flag, fx, fy, FW, FH);
        ng.strokeStyle = 'rgba(28,42,51,0.35)'; ng.lineWidth = 0.6;
        ng.strokeRect(fx, fy, FW, FH);
      }
      ng.lineWidth = 3 * Math.sqrt(k);
      ng.strokeStyle = C.halo;
      ng.strokeText(label, tx, ly);
      ng.fillStyle = hl || hit ? C.portHl : C.ink;
      ng.fillText(label, tx, ly);
      // Les étiquettes au bout du nom, loin du point : la vôtre d'abord, puis celles des concurrents.
      let cx = pick.side === 'left' ? tx - gap : tx + tw + gap;
      if (sw) { drawStar(ng, pick.side === 'left' ? cx - sw / 2 : cx + sw / 2, ly, sw, star); cx += pick.side === 'left' ? -(sw + gap) : sw + gap; }
      for (const gr of groups) {
        const t = { port: id, co: gr.co, own: gr.own, build: gr.build || null, ids: gr.ships.map((sh) => sh.id), x: pick.side === 'left' ? cx - gr.w : cx, y: Math.round(ly - gr.h / 2), w: gr.w, h: gr.h, k: gr.own ? k : k * RIVAL_TAG_K, side: pick.side, row: placed.length };
        this.drawTag(ng, t, gr.build ? gr.build.length : gr.ships.length, this.state.companies[gr.co]?.color || '#c4372c', gr.build ? '🚧' : '🚢');
        tags.push(t);
        cx += pick.side === 'left' ? -(gr.w + gap) : gr.w + gap;
      }
      if (marks.length) { // les traits sous le drapeau et le nom, un par état
        const ux1 = Math.min(tx, hasFlag ? fx : tx) - 1, ux2 = Math.max(tx + tw, hasFlag ? fx + FW : 0) + 1;
        drawUnderline(ng, ux1, ux2, ly + Math.max(FH, px) / 2 + 1.5 * u, u, marks);
      }
    }
    this.labelBoxes = placed;
    this.dockTags = tags;
    this.dirty = !!this.groundPending; // tuiles du style de carte encore à calculer : on y revient à l'image suivante
  }

  // Pastille d'un port à l'échelle actuelle : rayon R, épaisseur de l'anneau w, bord extérieur r (px d'écran).
  portDot(P, hl = false) {
    const u = mapSize().ui;
    const R = (PORT_DOT.r[P.size] + Math.min(1.5, this.view.scale / 16) + (hl ? 1.5 : 0)) * u, w = PORT_DOT.ring[P.size] * u;
    return { R, w, r: R + w / 2 + (P.size >= 5 ? 3 : 0.8) * u };
  }

  // Un point de l'écran est-il en mer ? La terre telle qu'elle est dessinée à cette échelle, lue sur
  // un masque au quart de la résolution, refait au besoin après chaque changement de vue (les vagues
  // d'ambiance, ui/mapambient.js). Les cases du masque sont calées sur le monde, pas sur l'écran, et le masque
  // déborde un peu de l'écran : un même point du monde donne la même réponse quel que soit le glissement de la carte.
  atSea(x, y) {
    const q = 4;
    if (!this.mask) {
      const { cx, cy, scale } = this.view;
      const M = 64; // marge autour de l'écran (multiple de q)
      const mod = (a) => ((a % q) + q) % q;
      const ox = mod(this.w / 2 - cx * scale) - q - M, oy = mod(this.h / 2 - cy * scale) - q - M;
      const W = Math.ceil((this.w - ox + M) / q), H = Math.ceil((this.h - oy + M) / q);
      const c = (this.maskCanvas ||= document.createElement('canvas'));
      if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
      const g = c.getContext('2d', { willReadFrequently: true });
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.fillStyle = '#000';
      this.copies((off) => {
        g.setTransform(scale / q, 0, 0, scale / q, (this.w / 2 + (off - cx) * scale - ox) / q, (this.h / 2 - cy * scale - oy) / q);
        g.fill(this.landPath || this.paths.coarse);
      }, M + q);
      this.mask = { W, H, ox, oy, d: g.getImageData(0, 0, W, H).data };
    }
    const { W, H, ox, oy, d } = this.mask, i = Math.floor((x - ox) / q), j = Math.floor((y - oy) / q);
    if (i < 0 || j < 0 || i >= W || j >= H) return true; // loin hors de l'écran : invisible, peu importe
    return d[(j * W + i) * 4 + 3] < 128;
  }

  drawOverlay(frac = 0) {
    const g = this.octx, dpr = this.dpr, state = this.state, ctx = this.ctx;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, this.w, this.h);
    if (this.bare) return; // touche patron : ni navires, ni routes, ni zones, ni glaces
    const names = () => { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(this.names, 0, 0); g.restore(); };
    if (!state) { names(); return; }
    drawWaves(this, g); // vagues d'ambiance, sous tout le reste
    const { scale } = this.view;
    const ui = this.ui || {};
    const late = []; // dessiné après les noms des ports : navire choisi, pastilles
    const T = (n) => Math.round(n * mapSize().ui * 2) / 2;
    const kmToPx = scale / 60; // 1 mille nautique ≈ 1/60 de degré

    // Zones de piraterie : leur vrai contour (celui que lit la simulation), lissé, teinte rouge unie et bord continu.
    // Carte peinte ou pixel (mer bleu-vert, aplats) : un liseré clair sous le bord et une teinte plus franche, pour
    // qu'elles restent aussi visibles que sur la carte classique.
    const styled = mapStyle() !== 'classic', halo = () => { if (styled) { g.lineWidth = 4.5; g.strokeStyle = 'rgba(250,246,232,0.85)'; g.stroke(); } };
    g.save();
    const flagT = reducedMotion() ? 0 : performance.now() / 1000;
    // Seulement les zones actives aujourd'hui (zones endormies réveillées par l'ordre des mers ou une vague), plus
    // foncées pendant une vague de piraterie (sim/piracy.js).
    const pir = this.state ? piracyNow(this.state) : null;
    for (const [zi, z] of PIRACY_ZONES.entries()) {
      if (!zoneOn(z, pir)) continue;
      g.beginPath();
      if (!this.zonePath(g, z.poly)) continue;
      g.fillStyle = `rgba(200,50,40,${Math.min(0.6, (0.1 + z.rate * 3 * (pir?.k[z.id] || 1)) * (styled ? 1.4 : 1))})`; g.fill();
      halo();
      g.lineWidth = styled ? 2.2 : 1.8; g.strokeStyle = styled ? 'rgba(160,34,28,0.95)' : 'rgba(170,40,32,0.8)'; g.stroke();
      const bs = (scale > 4 ? 1.15 : 0.85) * mapSize().ui;
      this.eachCopy(() => {
        const [x, y] = this.toScreen(z.lon, z.lat);
        this.pirateBadge(g, x, y, bs, flagT && flagT + zi * 1.7);
        if (scale > 4) {
          g.font = `700 ${T(12)}px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle';
          g.lineWidth = 3.5; g.strokeStyle = 'rgba(244,239,227,0.9)'; g.strokeText(tr(z.name), x, y + 17 * bs + 4);
          g.fillStyle = 'rgba(150,32,26,0.98)'; g.fillText(tr(z.name), x, y + 17 * bs + 4);
        }
      });
    }
    g.restore();
    this.shipZ = shipZoom(this.view.scale, this.minScale); // les navires grandissent avec le zoom
    this.shipScreenPos = []; // une entrée par copie visible d'un navire (pour le toucher)
    const now = performance.now() / 1000;
    // Tout ce qui est posé en un point du monde, sur chaque copie visible (le monde peut se répéter sur un écran
    // très large).
    this.eachCopy(() => {
      // Glaces, gang hostile, grève et marée noire : soulignés sous le nom du port (drawBase, ui/portmarks.js).
      // Marées noires (s'estompent en deux ans).
      for (const sp of state.spills || []) {
        const age = (state.t - sp.t) / (24 * 365);
        if (age > 2) continue;
        const [x, y] = this.toScreen(sp.lon, sp.lat);
        const r = Math.min(22, 3 + Math.sqrt(sp.tonnes) * 0.008 * scale);
        g.fillStyle = `rgba(25,25,28,${0.42 * (1 - age / 2)})`;
        // Tache irrégulière et arrondie, allongée par le courant.
        const pts = [];
        for (let k = 0; k < 9; k++) {
          const a = (k / 9) * Math.PI * 2, rr = r * (0.75 + 0.25 * Math.sin(k * 2.7 + sp.t % 7));
          pts.push([x + Math.cos(a) * rr * 1.5, y + Math.sin(a) * rr * 0.8]);
        }
        g.beginPath();
        g.moveTo((pts[0][0] + pts[8][0]) / 2, (pts[0][1] + pts[8][1]) / 2);
        for (let k = 0; k < 9; k++) {
          const p = pts[k], q = pts[(k + 1) % 9];
          g.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
        }
        g.fill();
      }

      // Ports d'attache : un anneau aux couleurs de chaque compagnie (où sont basés les concurrents),
      // et une épingle « siège » au-dessus du vôtre, visible à toutes les échelles.
      for (const co of state.companies) {
        const P = PORTS[co.homePort];
        if (co.bankrupt || !P) continue;
        const [x, y] = this.toScreen(P.lon, P.lat);
        if (x < -30 || x > this.w + 30 || y < -40 || y > this.h + 20) continue;
        const mine = co.id === ui.activeCompany, { r } = this.portDot(P), u = mapSize().ui;
        g.beginPath(); g.arc(x, y, r + (mine ? 4 : 3) * u, 0, Math.PI * 2);
        g.lineWidth = (mine ? 2.6 : 1.6) * u; g.strokeStyle = co.color; g.stroke();
        if (mine) this.homePin(g, x, y - r - 5 * u, co.color);
      }

      // Tempêtes : vues du ciel, elles tournent doucement (même à l'arrêt, pour l'œil).
      const spin = performance.now() / 1000;
      for (const s of state.storms) {
        const [x, y] = this.toScreen(s.lon, s.lat);
        const r = Math.max(10, s.radius * kmToPx);
        if (x + r < 0 || x - r > this.w || y + r < 0 || y - r > this.h) continue;
        this.drawStorm(g, x, y, r, s, spin);
      }

      // Épaves.
      for (const w of state.wrecks || []) {
        const [x, y] = this.toScreen(w.lon, w.lat);
        g.strokeStyle = 'rgba(70,52,38,0.75)'; g.lineWidth = 1.5;
        g.beginPath(); g.moveTo(x - 4, y - 4); g.lineTo(x + 4, y + 4); g.moveTo(x + 4, y - 4); g.lineTo(x - 4, y + 4); g.stroke();
      }

      // Route prévisualisée (onglet « Appareiller »).
      const routes = []; // [points, depuis, couleur, tirets, largeur, route] : redessinées plus claires la nuit
      if (this.preview) {
        routes.push([this.preview.points, 0, 'rgba(15,111,118,0.95)', [7, 5], 2.4]);
        this.polyline(g, ...routes[0]);
        // Port d'arrivée : un anneau pour le repérer d'un coup d'œil.
        const end = this.preview.points[this.preview.points.length - 1];
        if (end) {
          const [x, y] = this.toScreen(end[0], end[1]);
          g.beginPath(); g.arc(x, y, 10, 0, Math.PI * 2);
          g.lineWidth = 4; g.strokeStyle = 'rgba(251,248,241,0.9)'; g.stroke();
          g.lineWidth = 2.4; g.strokeStyle = 'rgba(15,111,118,0.95)'; g.stroke();
        }
      }

      // Routes des navires du joueur actif.
      const active = ui.activeCompany;
      for (const ship of state.ships) {
        if (ship.status !== 'sea') continue;
        const mine = ship.owner === active;
        const selected = ship.id === ui.selectedShip;
        if (!mine && !selected) continue;
        const route = ctx.shipRoute(ship);
        if (!route) continue;
        // Tirets carrés aux couleurs de la compagnie ; plus marqués pour le navire choisi.
        const co = state.companies[ship.owner].color;
        const dash = selected ? [6, 4] : [4, 4], width = selected ? 2.2 : 1.4;
        routes.push([route.points, ship.voyage.progress, co, dash, width, route]);
        this.polyline(g, route.points, ship.voyage.progress, alpha(co, selected ? 0.95 : 0.5), dash, width, route);
      }
      // La nuit : liseré crème sous chaque tiret et couleur pleine, comme les noms des pays (côté nuit seulement).
      if (routes.length) nightRoutes(this, g, (lg) => {
        for (const [points, from, color, dash, width, route] of routes) {
          this.polyline(lg, points, from, 'rgba(251,248,241,0.85)', dash, width + 2.4, route);
          this.polyline(lg, points, from, color, dash, width, route);
        }
      });

      // Navires.
      for (const ship of state.ships) {
        if (ship.status !== 'sea') continue;
        const company = state.companies[ship.owner];
        const route = ctx.shipRoute(ship);
        if (!route) continue;
        const v = ship.voyage;
        const moving = !v.waitCanal && !(v.stalledUntil > state.t);
        const pos = pointAlong(route, Math.min(route.nm, v.progress + (moving ? v.speed * frac : 0)));
        const [x, y] = this.toScreen(pos.lon, pos.lat);
        if (x < -60 || x > this.w + 60 || y < -40 || y > this.h + 40) continue;
        const own = ship.owner === active;
        const heading = screenHeading(pos.heading, pos.lat);
        // Œufs de Pâques des noms (ui/mapeggs.js) : le Bateau ivre tangue (le clic garde la vraie position), les autres
        // ont leur touche autour d'eux, redessinée avec le navire choisi.
        const fx = eggFx(state, ship), t = this.animT || 0;
        const [ox, oy] = swayOffset(fx, t, (ship.id * 0.618) % 1 * 6.28, this.shipZ);
        const drawn = (sel) => {
          if (!sel) drawEggUnder(this, g, fx, x + ox, y + oy, ship, t, moving, pos); // halos, traits de vitesse, sous la coque
          // Le double du capitaine Naruto, avant le navire (sa fumée vient avec les autres touches).
          const twin = !sel && eggClone(this, fx, ship, t, x + ox, y + oy);
          if (twin) this.drawShip(g, x + ox + twin.dx, y + oy + twin.dy, ship, heading, company.color, own, moving ? v.speed : 0);
          const hf = this.drawShip(g, x + ox, y + oy, ship, heading, company.color, own, moving ? v.speed : 0);
          drawEggFx(this, g, fx, x + ox, y + oy, hf, pos, ship, t, moving);
          return hf;
        };
        drawn(false);
        this.shipScreenPos.push({ id: ship.id, x, y, own });
        if (ship.id === ui.selectedShip) late.push(() => {
          // Le navire choisi repasse au-dessus des noms des ports, son nom sur un fanion de toile pointé sur lui.
          const hf = drawn(true);
          this.nameFlag(g, hf.mid, hf.top, ship.name, company.color);
        });
      }
    });
    names();
    this.drawTagBadges(g, state, ui.activeCompany, now);
    for (const f of late) f();
    // Navire recherché (« Centrer sur la carte », liste de la flotte) : il clignote un instant.
    if (this.flash) {
      const f = this.flash, el = performance.now() - f.t0;
      if (el > f.ms) this.flash = null;
      else {
        const at = this.shipScreenPos.filter((p) => p.id === f.id), ship = at.length ? null : state.ships.find((s) => s.id === f.id);
        // Un navire à quai sans étiquette à l'écran (son port est juste hors champ) : son port clignote.
        if (ship && ship.status !== 'sea' && PORTS[ship.port]) this.eachCopy(() => { const [x, y] = this.toScreen(PORTS[ship.port].lon, PORTS[ship.port].lat); at.push({ x, y }); });
        for (const p of at) this.drawFlash(g, p.x, p.y, el, f.ms);
      }
    }
    // Ville dont on a cliqué le nom (dans un panneau, un message…) : elle clignote en vert.
    if (this.cityFlash) {
      const f = this.cityFlash, el = performance.now() - f.t0, port = PORTS[f.id];
      if (el > f.ms || !port) this.cityFlash = null;
      else this.eachCopy(() => { const [x, y] = this.toScreen(port.lon, port.lat); this.drawFlash(g, x, y, el, f.ms, CITY_FLASH); });
    }
  }

  // Fait clignoter un navire : halo doré et ondes qui s'élargissent, pendant `ms` millisecondes.
  flashShip(id, ms = 2800) { this.flash = { id, t0: performance.now(), ms }; }
  // Montre un port : la carte glisse jusqu'à lui s'il est hors de la partie visible (sans changer le zoom,
  // pour garder le monde autour), puis il clignote comme un navire, en vert.
  flashCity(id, ms = 2800) {
    const port = PORTS[id];
    if (!port) return;
    const [x, y] = this.toScreen(port.lon, port.lat);
    const y0 = 140, y1 = this.h - 90;
    const hidden = x < 40 || x > this.w - 40 || y < y0 || y > y1
      || [[0, 0], [-26, 0], [26, 0], [0, -20], [0, 20]].some(([dx, dy]) => this.covered(x + dx, y + dy));
    if (hidden) {
      const ty = (y0 + y1) / 2, tx = this.freeMidX(ty), scale = this.view.scale;
      if (tx != null) this.glideTo(port.lon + (this.w / 2 - tx) / scale, -port.lat + (this.h / 2 - ty) / scale, scale);
    }
    this.cityFlash = { id, t0: performance.now(), ms };
  }
  // Un point de la carte est-il caché par l'interface (panneau, opportunités, classement, barre du haut) ?
  covered(x, y) {
    const r = this.root.getBoundingClientRect();
    const el = document.elementFromPoint(r.left + x, r.top + y);
    return !!el && !this.root.contains(el);
  }
  // Milieu de la plus large bande de carte libre à la hauteur y (null si tout est couvert).
  freeMidX(y) {
    let best = null, start = null;
    for (let x = 16; x <= this.w; x += 32) {
      const free = x <= this.w - 16 && !this.covered(x, y);
      if (free && start == null) start = x;
      if (!free && start != null) { if (!best || x - start > best[1] - best[0]) best = [start, x]; start = null; }
    }
    return best ? (best[0] + best[1]) / 2 : null;
  }
  drawFlash(g, x, y, el, ms, pal = SHIP_FLASH) {
    const fade = Math.min(1, (ms - el) / 500); // s'éteint doucement à la fin
    const pulse = 0.75 + 0.25 * Math.sin(el / 120); // le halo bat comme un phare
    const glow = g.createRadialGradient(x, y, 2, x, y, 32);
    glow.addColorStop(0, `rgba(${pal.glow}, ${0.9 * fade * pulse})`);
    glow.addColorStop(1, `rgba(${pal.glow}, 0)`);
    g.fillStyle = glow;
    g.beginPath(); g.arc(x, y, 32, 0, Math.PI * 2); g.fill();
    for (let i = 0; i < 4; i++) {
      const ph = (el - i * 650) / 1000;
      if (ph < 0 || ph > 1) continue;
      const r = 10 + ph * 46, a = (1 - ph) * fade;
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2);
      g.lineWidth = 6; g.strokeStyle = `rgba(251, 248, 241, ${0.85 * a})`; g.stroke();
      g.lineWidth = 3.2; g.strokeStyle = `rgba(${pal.ring}, ${a})`; g.stroke();
    }
  }

  polyline(g, points, fromNm, color, dash, width, route) {
    g.save();
    g.strokeStyle = color; g.lineWidth = width; g.setLineDash(dash);
    // On dessine à partir de la position actuelle, en gardant des longitudes continues.
    let pts = points;
    if (route && fromNm > 0) {
      const p = pointAlong(route, fromNm);
      let i = 1;
      while (i < route.cum.length - 1 && route.cum[i] < fromNm) i++;
      pts = [[p.lon, p.lat], ...points.slice(i)];
    }
    if (pts.length < 2) { g.restore(); return; }
    const [sx] = this.toScreen(pts[0][0], pts[0][1]);
    const base = pts[0][0];
    const { scale } = this.view;
    g.beginPath();
    pts.forEach((p, i) => {
      const x = sx + (p[0] - base) * scale;
      const y = this.h / 2 + (-p[1] - this.view.cy) * scale;
      if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
    });
    g.stroke();
    g.restore();
  }

  // Navire en mer, au choix du joueur (☰ → Affichage) : de profil (mapships.js), tourné vers l'est ou l'ouest, ou
  // tourné vers son cap à l'écran (mapheading.js : trois quarts ou du dessus). Le sillage dit l'allure (vitesse en
  // nœuds, 0 à l'arrêt).
  drawShip(g, x, y, ship, heading, color, own, speed) {
    const key = artKey(ship.type, ship.gen, ship.opts), view = mapShipView();
    const opts = { moving: speed > 0, speed, pace: paceOf(ship.type, speed), soot: this.state ? sootOf(this.state, ship) : 0, t: this.animT || 0, seed: (ship.id * 0.618) % 1 * 6.28, smoke: this.view.scale >= 10, zoom: this.shipZ };
    let half;
    if (view === 'side') {
      // Cap nord ou sud : on garde le sens d'avant, pour que le sprite ne clignote pas.
      const s = Math.sin(heading), facing = this.facing || (this.facing = new Map());
      let left = facing.get(ship.id);
      if (left === undefined || Math.abs(s) > 0.25) left = s < 0;
      facing.set(ship.id, left);
      half = drawMapShip(g, this.dpr, x, y, mapShipSprite(key, color, !!ship.cargo, own), { left, ...opts });
      half.dir = [left ? -1 : 1, 0];
    } else {
      half = drawHeadingShip(g, this.dpr, x, y, headingSprite(key, color, !!ship.cargo, own, heading, view), opts);
      half.dir = headingDir(heading, view);
    }
    half.pace = opts.pace; // pour les touches des œufs de Pâques (ui/mapeggs.js) : l'allure et le sens de l'étrave
    return half;
  }

  // Insigne de piraterie : crâne et tibias blancs sur disque sombre cerclé de rouge.
  // Pavillon pirate : drapeau noir sur sa hampe, tête de mort et tibias croisés.
  // Pavillon pirate d'une zone. t (secondes, 0 = immobile) : le badge flotte doucement et une onde court
  // dans le pavillon, de la hampe vers le bord libre.
  pirateBadge(g, x, y, s = 1, t = 0) {
    g.save();
    g.translate(x, y + (t ? Math.sin(t * 1.3) * 1.6 : 0)); g.scale(s, s);
    g.lineCap = 'round'; g.lineJoin = 'round';
    // Hampe et pommeau.
    g.lineWidth = 3.4; g.strokeStyle = 'rgba(244,239,227,0.9)';
    g.beginPath(); g.moveTo(-14, -14); g.lineTo(-14, 13); g.stroke();
    g.lineWidth = 1.8; g.strokeStyle = '#4a3420';
    g.beginPath(); g.moveTo(-14, -14); g.lineTo(-14, 13); g.stroke();
    g.fillStyle = '#c9a24a'; g.beginPath(); g.arc(-14, -15, 1.9, 0, Math.PI * 2); g.fill();
    // Le pavillon ondule (amplitude nulle à la hampe), avec un liseré clair pour ressortir sur la carte.
    const wave = (px) => { const u = (px + 13) / 26; return u * (2.2 * Math.sin(px * 0.24 - t * 3.2) + 0.8); };
    g.beginPath();
    for (let i = 0; i <= 10; i++) { const px = -13 + i * 2.6; g[i ? 'lineTo' : 'moveTo'](px, -13 + wave(px)); }
    for (let i = 10; i >= 0; i--) { const px = -13 + i * 2.6; g.lineTo(px, 5 + wave(px)); }
    g.closePath();
    g.fillStyle = '#17110f'; g.fill();
    g.lineWidth = 1.5; g.strokeStyle = '#f4efe3'; g.stroke();
    // Tête de mort et tibias croisés, portés par l'onde au centre du pavillon.
    g.translate(0, -4.2 + wave(0)); g.rotate(Math.atan((wave(1.5) - wave(-1.5)) / 3)); g.scale(0.82, 0.82);
    g.strokeStyle = '#f4efe3'; g.fillStyle = '#f4efe3';
    g.lineWidth = 2;
    g.beginPath(); g.moveTo(-6.5, -2); g.lineTo(6.5, 7); g.moveTo(6.5, -2); g.lineTo(-6.5, 7); g.stroke();
    for (const [bx, by] of [[-6.5, -2], [6.5, 7], [6.5, -2], [-6.5, 7]]) { g.beginPath(); g.arc(bx, by, 1.4, 0, Math.PI * 2); g.fill(); }
    g.beginPath(); g.arc(0, -3.2, 4.6, 0, Math.PI * 2); g.fill();
    g.fillRect(-2.7, -0.5, 5.4, 3.4);
    g.fillStyle = '#17110f';
    g.beginPath(); g.arc(-1.8, -3.4, 1.35, 0, Math.PI * 2); g.arc(1.8, -3.4, 1.35, 0, Math.PI * 2); g.fill();
    g.fillRect(-1.5, 1.4, 0.8, 1.5); g.fillRect(0.7, 1.4, 0.8, 1.5);
    g.restore();
  }

  // Étiquette de vos navires à quai, au bout du nom du port : taille (k : échelle des noms des ports).
  tagSize(g, n, k) {
    g.save();
    g.font = `800 ${Math.round(10.5 * k)}px ${SANS}`;
    const w = Math.round(13 * k) + (n > 1 ? g.measureText(String(n)).width + 3 * k : 0) + 9 * k;
    g.restore();
    return { w: Math.round(w), h: Math.round(10 * k) + Math.round(5 * k) };
  }
  // Pilule à vos couleurs, liseré blanc (et un fil d'encre, pour les couleurs claires sur la terre crème), le navire
  // de la police d'icônes et leur nombre s'ils sont plusieurs. Sur le calque des noms.
  drawTag(g, t, n, color, icon = '🚢') {
    const { x, y, w, h, k } = t, u = mapSize().ui, ly = y + h / 2;
    g.save();
    roundRect(g, x - 1.3 * u, y - 1.3 * u, w + 2.6 * u, h + 2.6 * u, h / 2 + 1.3 * u);
    g.lineWidth = 0.9 * u; g.strokeStyle = 'rgba(28,42,51,0.5)'; g.stroke();
    roundRect(g, x, y, w, h, h / 2);
    g.fillStyle = color; g.fill();
    g.lineWidth = (t.own ? 1.6 : 1.2) * u; g.strokeStyle = '#fff'; g.stroke();
    g.textBaseline = 'middle'; g.textAlign = 'left';
    g.font = `${Math.round(12 * k)}px ${SANS}`;
    g.fillText(icon, x + 4 * k, ly + 0.5);
    if (n > 1) {
      g.font = `800 ${Math.round(10.5 * k)}px ${SANS}`; g.fillStyle = emblemInk(color);
      g.fillText(String(n), x + 4 * k + Math.round(13 * k) + 2 * k, ly + 0.5);
    }
    g.restore();
  }
  // Par-dessus les noms, à chaque image : la pastille de l'activité la plus pressante au coin de votre étiquette
  // (l'onde de l'attente d'ordres bouge), l'anneau et le nom du navire choisi, et les places pour le toucher et le
  // clignotement (« Centrer sur la carte »).
  drawTagBadges(g, state, co, now) {
    const live = dockedGroups(state, co), u = mapSize().ui, tags = this.dockTags || [];
    for (const t of tags) {
      if (t.build) continue; // navire en construction : ni activité ni position
      const ships = live.get(t.port)?.find((gr) => gr.co === t.co)?.ships;
      if (!ships) continue;
      const sel = ships.find((s) => s.id === this.ui?.selectedShip);
      if (t.own) {
        let kind = null;
        for (const s of ships) { const kd = portActivity(s); if (!kind || urgency(kd) > urgency(kind)) kind = kd; }
        g.save(); g.translate(t.x + t.w - t.k, t.y - t.k); g.scale(0.72, 0.72); this.statusBadge(g, 0, 0, kind, now); g.restore();
      }
      if (sel) this.nameFlag(g, t.x + t.w / 2, t.y - 2 * u, sel.name, state.companies[t.co]?.color || C.ink); // son fanion pointé sur l'étiquette
      for (const s of ships) this.shipScreenPos.push({ id: s.id, x: t.x + t.w / 2, y: t.y + t.h / 2, own: t.own, docked: true });
    }
  }
  // L'étiquette sous ce point de l'écran.
  tagAt(x, y) {
    return (this.dockTags || []).find((t) => x >= t.x - 2 && x <= t.x + t.w + 2 && y >= t.y - 2 && y <= t.y + t.h + 2);
  }

  // Pastille d'activité d'un navire à quai.
  statusBadge(g, x, y, kind, now) {
    const S = PORT_STATUS[kind];
    if (!S) return;
    g.save();
    g.translate(x, y);
    const u = mapSize().ui; g.scale(u, u);
    if (kind === 'idle') { // en attente d'ordres : une onde qui attire l'œil
      const k = (now % 1.4) / 1.4;
      g.beginPath(); g.arc(0, 0, 6.5 + k * 7, 0, Math.PI * 2);
      g.strokeStyle = `rgba(232,163,58,${0.75 * (1 - k)})`; g.lineWidth = 2; g.stroke();
    }
    g.beginPath(); g.arc(0, 0, 6.5, 0, Math.PI * 2);
    g.fillStyle = S.color; g.fill();
    g.lineWidth = 1.4; g.strokeStyle = '#fbf8f1'; g.stroke();
    g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineWidth = 1.6; g.lineCap = 'round'; g.lineJoin = 'round';
    const arrow = (dx, dy) => { // flèche dans la direction (dx, dy)
      g.beginPath(); g.moveTo(-dx * 3, -dy * 3); g.lineTo(dx * 3, dy * 3);
      g.moveTo(dx * 3 - dx * 2.6 - dy * 2.4, dy * 3 - dy * 2.6 + dx * 2.4); g.lineTo(dx * 3, dy * 3); g.lineTo(dx * 3 - dx * 2.6 + dy * 2.4, dy * 3 - dy * 2.6 - dx * 2.4);
      g.stroke();
    };
    if (S.icon === 'up') arrow(0, -1);
    else if (S.icon === 'down') arrow(0, 1);
    else if (S.icon === 'right') arrow(1, 0);
    else if (S.icon === 'bang') { g.fillRect(-0.95, -3.8, 1.9, 4.4); g.beginPath(); g.arc(0, 2.7, 1.05, 0, Math.PI * 2); g.fill(); }
    else if (S.icon === 'stop') g.fillRect(-3.4, -1.1, 6.8, 2.2);
    else if (S.icon === 'wrench') { g.lineWidth = 1.9; g.beginPath(); g.moveTo(-2.8, 2.8); g.lineTo(1, -1); g.stroke(); g.lineWidth = 1.4; g.beginPath(); g.arc(2, -2, 1.9, Math.PI * 0.95, Math.PI * 2.55); g.stroke(); }
    else if (S.icon === 'gear') { g.lineWidth = 1.3; g.beginPath(); g.arc(0, 0, 2, 0, Math.PI * 2); g.stroke(); for (let a = 0; a < 6; a++) { const c = Math.cos(a * Math.PI / 3), s = Math.sin(a * Math.PI / 3); g.beginPath(); g.moveTo(c * 2.4, s * 2.4); g.lineTo(c * 3.7, s * 3.7); g.stroke(); } }
    else if (S.icon === 'cycle') { g.beginPath(); g.arc(0, 0, 2.8, Math.PI * 0.2, Math.PI * 1.75); g.stroke(); g.beginPath(); g.moveTo(2.8, -2.6); g.lineTo(2.2, 0.2); g.lineTo(-0.3, -1.2); g.stroke(); }
    else if (S.icon === 'zzz') { g.font = `800 8px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('z', 0, 0.5); }
    g.restore();
  }

  // Tempête : des nuages vus du ciel comme sur une photo satellite (ui/mapstorm.js, choix du propriétaire 2026-12-16), bras
  // en spirale (sens inverse des aiguilles d'une montre au nord, dans le sens au sud), paquets détachés entre eux, œil
  // sombre pour les grands cyclones tropicaux. Les nuages grisent avec la force (blancs à 7, gris d'orage à 12 ; choix du
  // propriétaire 2026-12-14). Sous la force d'un ouragan (HURRICANE.force) : halo teinté selon la force (jaune 7-8,
  // orange 9). À partir d'elle : la mer assombrie et la pluie sur la zone de danger (s.radius), sans trait de bord (choix
  // du propriétaire 2026-12-14 : l'anneau hachuré de la v0.044 était « un peu trop »), la trajectoire prévue, et à 11-12
  // des éclairs. Petite à l'écran : le symbole météo du cyclone.
  drawStorm(g, x, y, r, s, now) {
    const TAU = Math.PI * 2, u = mapSize().ui;
    const hue = s.force >= 11 ? '214,58,50' : s.force >= 9 ? '230,126,20' : '214,170,30';
    const tropical = TROPICAL.has(s.name);
    const dir = s.lat >= 0 ? -1 : 1;
    const rot = dir * now * (tropical ? 0.45 : 0.25) + (s.lon * 7.3 % TAU);
    const wild = s.force >= HURRICANE.force;
    if (wild) {
      // Mer assombrie et pluie sur la zone de danger (là où sa force s'applique), sans trait de bord.
      const dg = g.createRadialGradient(x, y, 0, x, y, r * 1.1);
      dg.addColorStop(0, 'rgba(38,62,104,0.30)'); dg.addColorStop(0.6, 'rgba(38,62,104,0.15)'); dg.addColorStop(1, 'rgba(38,62,104,0)');
      g.fillStyle = dg; g.beginPath(); g.arc(x, y, r * 1.1, 0, TAU); g.fill();
      if (r >= 22) {
        g.save();
        // Pluie : de fines hachures obliques sous les bandes.
        g.beginPath(); g.arc(x, y, r * 0.92, 0, TAU); g.clip();
        g.beginPath();
        let seed = Math.abs(Math.round(s.lon * 1000)) + 7;
        const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
        for (let i = 0; i < Math.round(r * 1.6); i++) {
          const a = rnd() * TAU, d = Math.sqrt(rnd()) * r * 0.9, px = x + Math.cos(a) * d, py = y + Math.sin(a) * d, l = (3 + rnd() * 4) * u;
          g.moveTo(px, py); g.lineTo(px - l * 0.45, py + l);
        }
        g.strokeStyle = 'rgba(48,66,96,0.36)'; g.lineWidth = 1.1 * u; g.stroke();
        g.restore();
      }
    } else {
      const rg = g.createRadialGradient(x, y, 0, x, y, r * 1.1);
      rg.addColorStop(0, `rgba(${hue},0.36)`);
      rg.addColorStop(0.55, `rgba(${hue},0.16)`);
      rg.addColorStop(1, `rgba(${hue},0)`);
      g.fillStyle = rg;
      g.beginPath(); g.arc(x, y, r * 1.1, 0, TAU); g.fill();
    }

    if (r < 22) {
      // Symbole : deux crochets autour d'un rond (cyclone), ou deux arcs (tempête).
      g.save();
      g.strokeStyle = `rgb(${hue})`; g.lineCap = 'round';
      g.lineWidth = tropical ? 2.6 : 1.8;
      for (let k = 0; k < 2; k++) {
        g.beginPath();
        for (let i = 0; i <= 10; i++) {
          const v = i / 10, rho = 7 + v * (tropical ? 8 : 6), th = rot + k * Math.PI - dir * v * 1.7;
          const px = x + rho * Math.cos(th), py = y + rho * Math.sin(th);
          if (i) g.lineTo(px, py); else g.moveTo(px, py);
        }
        g.stroke();
      }
      g.restore();
      this.badge(g, x, y, String(Math.round(s.force)), `rgb(${hue})`);
      return;
    }

    // Nuages vus du ciel (ui/mapstorm.js), qu'on fait tourner ; ombre portée dessous. Bras à 92 % du rayon : les paquets
    // détachés au-delà restent dans la zone de danger (s.radius), qu'on juge à l'étendue des nuages.
    const core = r * (tropical ? 0.32 : 0.2);
    const dpr = this.dpr, R0 = r * 0.92, cl = stormCloud(s, R0 * dpr, dir, tropical), sz = (cl.size * R0) / cl.R;
    // Lente rotation (choix du propriétaire, 2026-12-17 : moitié de l'ancienne) : un tour en 70 s pour un cyclone, 2 min pour une tempête.
    const spin = dir * now * (tropical ? 0.09 : 0.05) + (s.lon * 7.3 % TAU);
    const off = Math.max(1.5, r * 0.03);
    for (const [cv, dx, dy] of [[cl.shadow, off, off * 1.3], [cl.canvas, 0, 0]]) {
      g.save(); g.translate(x + dx, y + dy); g.rotate(spin); g.drawImage(cv, -sz / 2, -sz / 2, sz, sz); g.restore();
    }

    if (wild) {
      this.stormTrack(g, s, u);
      if (s.force >= 11) this.lightning(g, x, y, r, s, now, u);
    }
    // Force (et nom quand la place le permet), sous le centre pour laisser voir l'œil.
    const force = Math.round(s.force); // la force décroît par fractions hors des tropiques (events.js)
    const text = r >= 46 ? `${tr(s.name)} · ${force}` : String(force);
    this.badge(g, x, y + Math.min(r * 0.6, core + 16), text, `rgb(${hue})`);
  }

  // Éclairs dans les nuages vus du ciel : un trait fin jaune pâle qui se ramifie, et le nuage qui blanchit autour (choix du
  // propriétaire 2026-12-16 ; jaune pâle pour le distinguer du nuage, 2026-12-14). Une cellule à la force 11, deux à 12,
  // chacune à son rythme, derrière l'œil (à l'opposé de sa marche), jamais juste dessous ; un double éclat bref, immobile
  // sans animations (motion.js).
  lightning(g, x, y, r, s, now, u) {
    const TAU = Math.PI * 2, still = reducedMotion();
    for (let c = 0; c < (s.force >= 12 ? 2 : 1); c++) {
      const t = now * 0.9 + s.lon * 0.37 + c * 0.47, beat = Math.floor(t), ph = t - beat;
      const I = still ? 0.85 : ph < 0.05 ? 1 : ph < 0.09 ? 0.3 : ph < 0.24 ? 0.85 * (1 - (ph - 0.09) / 0.15) : 0;
      if (I <= 0) continue;
      let seed = ((still ? s.id * 31 + c : beat * 3 + c) * 7919 + 13) % 2147483647 || 3;
      const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      let a = Math.atan2(-s.vn, s.ve) + Math.PI + (c ? (c % 2 ? 1 : -1) * 0.9 : 0) + (rnd() - 0.5) * 0.8;
      const dd = Math.atan2(Math.sin(a - Math.PI / 2), Math.cos(a - Math.PI / 2));
      if (Math.abs(dd) < 0.7) a = Math.PI / 2 + (dd < 0 ? -0.7 : 0.7);
      const d = r * (0.2 + rnd() * 0.25), px = x + Math.cos(a) * d, py = y + Math.sin(a) * d;
      const R = Math.max(12 * u, Math.min(56 * u, r * 0.16));
      // le trait d'abord (une ligne brisée et une branche), pour poser la lueur le long de lui
      const L = Math.max(16 * u, Math.min(36 * u, r * 0.18)), seg = L / 5;
      let ang = rnd() * TAU, qx = px - Math.cos(ang) * L * 0.5, qy = py - Math.sin(ang) * L * 0.5;
      const pts = [[qx, qy]];
      for (let i = 0; i < 5; i++) { const b = ang + (rnd() - 0.5) * 1.2; qx += Math.cos(b) * seg; qy += Math.sin(b) * seg; pts.push([qx, qy]); }
      const [bx, by] = pts[2], ba = ang + (rnd() < 0.5 ? -0.8 : 0.8);
      const fork = [[bx + Math.cos(ba) * seg * 1.1, by + Math.sin(ba) * seg * 1.1], [bx + Math.cos(ba + 0.5) * seg * 2, by + Math.sin(ba + 0.5) * seg * 2]];
      g.save();
      // la lueur : le nuage blanchit autour du trait, en taches diffuses (pas une boule) ; blanche, pour ne pas se lire comme
      // le halo jaune des petites tempêtes, la lueur d'un navire retrouvé ou les lumières d'un port la nuit
      for (const [gx, gy, k] of [[...pts[1], 0.7], [...pts[3], 0.85], [...pts[5], 0.6], [...fork[1], 0.5]]) {
        const rr = R * k, glow = g.createRadialGradient(gx, gy, 0, gx, gy, rr);
        glow.addColorStop(0, `rgba(250,250,255,${(0.5 * I).toFixed(3)})`);
        glow.addColorStop(0.5, `rgba(240,243,255,${(0.2 * I).toFixed(3)})`);
        glow.addColorStop(1, 'rgba(240,243,255,0)');
        g.fillStyle = glow; g.beginPath(); g.arc(gx, gy, rr, 0, TAU); g.fill();
      }
      g.lineJoin = 'miter'; g.lineCap = 'round';
      g.beginPath(); g.moveTo(...pts[0]); for (const p of pts.slice(1)) g.lineTo(...p);
      g.moveTo(bx, by); g.lineTo(...fork[0]); g.lineTo(...fork[1]);
      g.shadowColor = `rgba(255,224,100,${(0.9 * I).toFixed(3)})`; g.shadowBlur = 5 * u;
      g.strokeStyle = `rgba(255,230,120,${Math.min(1, I + 0.1).toFixed(3)})`; g.lineWidth = 2.6 * u; g.stroke();
      g.shadowBlur = 0; g.strokeStyle = `rgba(255,248,205,${Math.min(1, I + 0.1).toFixed(3)})`; g.lineWidth = 1.1 * u; g.stroke();
      g.restore();
    }
  }

  // Trajectoire prévue de l'œil : la marche exacte de la simulation (stepStorm), heure par heure, jusqu'à trois jours ou
  // la fin de la tempête ; un losange par jour, une flèche au bout. Elle s'interrompt autour des ports, pour ne barrer
  // ni leur anneau ni celui d'un siège.
  stormTrack(g, s0, u) {
    const t = this.state?.t || 0, hours = Math.min(72, Math.max(0, (s0.until || t) - t));
    if (hours < 6) return;
    const memo = this.stormPaths || (this.stormPaths = new WeakMap());
    let k = memo.get(s0);
    if (!k || k.t !== t) {
      const c = { ...s0 }, pts = [[c.lon, c.lat]];
      for (let h = 1; h <= hours; h++) { stepStorm(c); if (h % 3 === 0 || h === hours) pts.push([c.lon, c.lat]); }
      memo.set(s0, (k = { t, pts }));
    }
    const xy = k.pts.map(([lo, la]) => this.toScreen(lo, la));
    g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.rect(-50, -50, this.w + 100, this.h + 100);
    for (const p of Object.values(PORTS)) {
      const [px, py] = this.toScreen(p.lon, p.lat);
      if (px < -40 || py < -40 || px > this.w + 40 || py > this.h + 40) continue;
      g.moveTo(px + 17 * u, py); g.arc(px, py, 17 * u, 0, Math.PI * 2, true);
    }
    g.clip('evenodd');
    const path = () => { g.beginPath(); xy.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py))); };
    path(); g.lineWidth = 4.2 * u; g.strokeStyle = 'rgba(251,248,241,0.8)'; g.stroke();
    path(); g.lineWidth = 2 * u; g.strokeStyle = 'rgba(28,42,51,0.78)'; g.stroke();
    // Flèche au bout.
    const [ax, ay] = xy[xy.length - 1], [bx, by] = xy[xy.length - 2], an = Math.atan2(ay - by, ax - bx), L = 9 * u;
    g.beginPath(); g.moveTo(ax + Math.cos(an) * 3 * u, ay + Math.sin(an) * 3 * u);
    g.lineTo(ax - Math.cos(an - 0.5) * L, ay - Math.sin(an - 0.5) * L); g.lineTo(ax - Math.cos(an + 0.5) * L, ay - Math.sin(an + 0.5) * L); g.closePath();
    g.fillStyle = 'rgba(28,42,51,0.85)'; g.fill();
    // Un losange par jour (24 h, 48 h), le numéro du jour dedans.
    g.font = `800 ${Math.round(8.5 * u)}px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let d = 1; d * 8 < xy.length - 1; d++) {
      const [px, py] = xy[d * 8], q = 6.4 * u;
      g.beginPath(); g.moveTo(px, py - q); g.lineTo(px + q, py); g.lineTo(px, py + q); g.lineTo(px - q, py); g.closePath();
      g.fillStyle = 'rgba(28,42,51,0.95)'; g.fill(); g.lineWidth = 1.4 * u; g.strokeStyle = 'rgba(251,248,241,0.95)'; g.stroke();
      g.fillStyle = '#fbf8f1'; g.fillText(String(d), px, py + 0.5 * u);
    }
    g.restore();
  }

  // Épingle du siège : pointe sur le port, tête ronde aux couleurs de la compagnie, maison blanche.
  homePin(g, x, tipY, color) {
    const R = 11.5, cy = tipY - 18;
    const shape = () => {
      g.beginPath();
      g.moveTo(x, tipY);
      g.quadraticCurveTo(x - 5, cy + R * 0.7, x - R, cy);
      g.arc(x, cy, R, Math.PI, 0);
      g.quadraticCurveTo(x + 5, cy + R * 0.7, x, tipY);
      g.closePath();
    };
    g.save();
    g.shadowColor = 'rgba(0,0,0,0.35)'; g.shadowBlur = 4; g.shadowOffsetY = 1.5;
    shape(); g.fillStyle = color; g.fill();
    g.shadowColor = 'transparent';
    g.lineWidth = 4; g.strokeStyle = 'rgba(28,42,51,0.85)'; g.stroke(); // contour sombre : se détache même d'un port rouge
    g.lineWidth = 2; g.strokeStyle = '#fff'; g.stroke();
    g.fillStyle = '#fff';
    g.beginPath(); g.moveTo(x - 7, cy + 0.5); g.lineTo(x, cy - 6.5); g.lineTo(x + 7, cy + 0.5); g.closePath(); g.fill(); // toit
    g.fillRect(x - 4.6, cy + 0.5, 9.2, 6); // murs
    g.fillStyle = color; g.fillRect(x - 1.4, cy + 2.4, 2.8, 4.1); // porte
    g.restore();
  }

  badge(g, x, y, text, color, size = 11) {
    text = tr(text);
    size = Math.round(size * mapSize().ui * 2) / 2;
    g.font = `700 ${size}px ${SANS}`;
    const w = g.measureText(text).width + 8;
    g.fillStyle = 'rgba(251,248,241,0.92)';
    g.strokeStyle = color; g.lineWidth = 1.5;
    roundRect(g, x - w / 2, y - size / 2 - 3, w, size + 6, 4);
    g.fill(); g.stroke();
    g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, x, y + 0.5);
    g.textAlign = 'left';
  }

  // Nom du navire sélectionné (lui seul, choix du propriétaire), au pochoir comme partout ailleurs.
  // Fanion du navire choisi (choix du propriétaire 2026-12-14, à la place de l'anneau et du nom au trait) : son nom au
  // pochoir sur un carré de toile à voile (trame fine, ourlet replié), le pavillon de sa compagnie à gauche, une pointe
  // vers le navire (cx : milieu, top : haut de sa coque ou de son étiquette). Toile plus blanche que les terres et bord
  // d'encre : il se lit aussi au-dessus d'un continent. Il flotte doucement ; immobile sans animations.
  nameFlag(g, cx, top, name, color) {
    const u = mapSize().ui, bob = reducedMotion() ? 0 : Math.sin((this.animT || 0) * 2.6) * 1.5 * u;
    g.save();
    g.font = `700 ${Math.round(14 * u)}px PdaIcons, "Stardos Stencil", Georgia, serif`;
    const tw = g.measureText(name).width, h = 22 * u, fw = 10 * u, w = tw + fw + 22 * u, tip = 7 * u;
    const by = Math.round(top - 5 * u - tip - h + bob), bx = Math.round(cx - w / 2);
    const shape = () => {
      roundRect(g, bx, by, w, h, 3 * u);
      g.moveTo(cx - 6 * u, by + h - 1); g.lineTo(cx, by + h + tip); g.lineTo(cx + 6 * u, by + h - 1); g.closePath();
    };
    g.shadowColor = 'rgba(20,30,45,0.4)'; g.shadowBlur = 5 * u; g.shadowOffsetY = 2 * u;
    shape(); g.fillStyle = '#f8f4ea'; g.fill();
    g.shadowColor = 'transparent';
    // Trame de la toile, quelques fils plus clairs ou plus sombres (fixés par le nom : ils ne bougent pas), l'ourlet.
    g.save(); g.clip();
    const st = Math.max(2, Math.round(2 * u));
    g.fillStyle = 'rgba(120,98,60,0.09)';
    for (let x = bx; x < bx + w; x += st) g.fillRect(x, by, 1, h + tip);
    for (let y = by; y < by + h + tip; y += st) g.fillRect(bx, y, w, 1);
    let seed = 7;
    for (const ch of name) seed = (seed * 31 + ch.charCodeAt(0)) % 2147483647;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 40; i++) { g.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.22)' : 'rgba(120,98,60,0.16)'; g.fillRect(bx + rnd() * w, by + rnd() * h, st, 1); }
    roundRect(g, bx + 2.5 * u, by + 2.5 * u, w - 5 * u, h - 5 * u, 1.5 * u);
    g.strokeStyle = 'rgba(120,98,60,0.45)'; g.lineWidth = Math.max(1, 0.8 * u); g.stroke();
    g.restore();
    shape(); g.lineWidth = 1.6 * u; g.strokeStyle = C.ink; g.stroke();
    const fx = bx + 8 * u, fy = by + h / 2 - 4 * u;
    g.fillStyle = color; g.fillRect(fx, fy, fw, 8 * u);
    g.lineWidth = 1.2 * u; g.strokeRect(fx, fy, fw, 8 * u);
    g.fillStyle = C.ink; g.textAlign = 'left'; g.textBaseline = 'middle';
    g.fillText(name, fx + fw + 6 * u, by + h / 2 + 1 * u);
    g.restore();
  }


  // Le nom d'une ville (drapeau et traits compris) ou son point sous ce point de l'écran.
  nameAt(x, y) {
    return (this.labelBoxes || []).find((o) => x >= o.x1 - 2 && x <= o.x2 + 2 && y >= o.y1 - 2 && y <= o.y2 + 2);
  }

  // Survol à la souris, sans bouton : la bulle des états du port sous le pointeur (son nom ou son point),
  // et la main du clic : un clic sur le nom ouvre la ville.
  hoverAt(e) {
    if (e.pointerType !== 'mouse' || !this.state) return;
    const r = this.over.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    const b = this.bare ? null : this.nameAt(x, y);
    this.over.style.cursor = b ? 'var(--cursor-click)' : '';
    const me = this.state.companies[this.ui?.activeCompany];
    showPortTip(b ? portMarks(this.state, b.id, me) : [], e.clientX, e.clientY);
  }

  // Appui long au doigt : les états du port sous le doigt, montrés au-dessus (le doigt cache le dessous).
  pressAt(e) {
    if (!this.state || this.bare || this.pointers.size > 1) return false;
    const r = this.over.getBoundingClientRect(), b = this.nameAt(e.clientX - r.left, e.clientY - r.top);
    const kinds = b ? portMarks(this.state, b.id, this.state.companies[this.ui?.activeCompany]) : [];
    if (!kinds.length) return false;
    showPortTip(kinds, e.clientX, e.clientY, true);
    this.pressed = true;
  }

  frame(frac, running = frac > 0) {
    const now = performance.now() / 1000;
    // Un port gèle, une grève commence, un gang pardonne… : les noms soulignés sont à redessiner.
    const st = this.state;
    if (st && (st.t !== this.marksT || this.ui?.activeCompany !== this.marksCo)) {
      this.marksT = st.t; this.marksCo = this.ui?.activeCompany;
      const me = st.companies[this.marksCo];
      const key = marksKey(st, me) + darkPorts().map((p) => starAt(me, p)).join(''); // une étoile de gang gagnée ou perdue
      if (key !== this.marksSig) { this.marksSig = key; this.dirty = true; }
      if (this.iceMask(st) !== this.iceDrawn) this.dirty = true; // le passage du Nord-Est gèle ou dégèle
      const sea = this.seaFocus != null ? `${this.seaFocus}:${seaMapKey(st, typeof this.seaFocus === 'number' ? this.seaFocus : null)}` : this.seaRegions || seaMapShown() ? seaMapKey(st) : ''; // une région change de maître (ui/seamap.js)
      if (sea !== this.seaSig) { this.seaSig = sea; this.dirty = true; }
    }
    // Un navire arrive, part, est acheté, vendu ou racheté (même en pause) : les étiquettes des ports sont à refaire.
    if (st) {
      let key = '';
      for (const s of st.ships) if (s.status !== 'sea') key += `${s.owner}:${s.id}@${s.port},`;
      for (const o of st.orders || []) if (o.owner === this.ui?.activeCompany) key += `b${o.id}@${o.yard},`;
      if (key !== this.dockSig) { this.dockSig = key; this.dirty = true; }
    }
    if (running) this.animT = (this.animT || 0) + Math.min(0.1, now - (this.lastT || now));
    this.lastT = now;
    if (this.dirty || nightStale(this)) this.drawBase();
    this.drawOverlay(frac);
  }
}

// Couleurs du clignotement : navire recherché (or), ville dont on a cliqué le nom (vert).
const SHIP_FLASH = { glow: '255, 196, 64', ring: '232, 146, 20' };
const CITY_FLASH = { glow: '96, 214, 128', ring: '30, 140, 80' };

// Ce que fait un navire à quai, pour sa pastille sur la carte.
export const PORT_STATUS = {
  idle: { color: '#e09a2a', icon: 'bang', label: 'En attente d\'ordres' },
  plan: { color: '#0f6f76', icon: 'right', label: 'Départ programmé' },
  chargement: { color: '#2e8b57', icon: 'up', label: 'Chargement' },
  'déchargement': { color: '#2f6fb0', icon: 'down', label: 'Déchargement' },
  'réparation': { color: '#d9822b', icon: 'wrench', label: 'Réparation' },
  'réarmement': { color: '#d9822b', icon: 'cycle', label: 'Réarmement' },
  inspection: { color: '#d9822b', icon: 'wrench', label: 'Inspection au chantier' },
  refonte: { color: '#d9822b', icon: 'wrench', label: 'Grande refonte' },
  'papiers réécrits': { color: '#7b5ea7', icon: 'cycle', label: 'Papiers réécrits' },
  installation: { color: '#7b5ea7', icon: 'gear', label: 'Installation d\'équipement' },
  'démarchage': { color: '#7b5ea7', icon: 'cycle', label: 'Démarchage des chargeurs' },
  contacts: { color: '#5b3a8c', icon: 'cycle', label: 'Contacts activés' },
  planque: { color: '#5b3a8c', icon: 'zzz', label: 'Planque pour un gang' },
  convalescence: { color: '#d9822b', icon: 'cycle', label: 'L\'équipage se remet d\'une bagarre' }, // comme le réarmement : l'équipage revient à bord (zzz = navire à l'arrêt)
  'détention': { color: '#c4362c', icon: 'stop', label: 'Retenu par les inspecteurs' },
  saisie: { color: '#c4362c', icon: 'stop', label: 'Retenu par la douane' },
  retenue: { color: '#c4362c', icon: 'stop', label: 'Retenu sans motif sérieux' },
  laidup: { color: '#8a8a8a', icon: 'zzz', label: 'Désarmé' },
};
// L'activité la plus pressante d'abord, pour la pastille de l'étiquette d'un port : en attente d'ordres, retenu, au
// travail (chargement, réparation…), départ programmé, désarmé.
const URGENCY = { idle: 5, 'détention': 4, saisie: 4, retenue: 4, plan: 1, laidup: 0 };
const urgency = (kind) => URGENCY[kind] ?? 2;
// Étiquettes des concurrents : RIVAL_TAG_K fois la taille de la vôtre.
const RIVAL_TAG_K = 0.82;
// Les navires à quai, port par port, en groupes par compagnie : la vôtre (co) d'abord, puis les concurrents dans
// l'ordre des compagnies.
function dockedGroups(state, co) {
  const m = new Map();
  for (const s of state.ships) {
    if (s.status === 'sea' || !PORTS[s.port]) continue;
    let groups = m.get(s.port);
    if (!groups) m.set(s.port, (groups = []));
    let gr = groups.find((o) => o.co === s.owner);
    if (!gr) groups.push((gr = { co: s.owner, ships: [] }));
    gr.ships.push(s);
  }
  for (const groups of m.values()) groups.sort((a, b) => (b.co === co) - (a.co === co) || a.co - b.co);
  return m;
}
export function portActivity(ship) {
  if (ship.status === 'laidup') return 'laidup';
  if (ship.busyWhat) return PORT_STATUS[ship.busyWhat] ? ship.busyWhat : 'plan';
  return ship.plan ? 'plan' : 'idle';
}

function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r);
  g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r);
  g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y);
  g.closePath();
}
