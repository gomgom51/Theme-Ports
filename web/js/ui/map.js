// Carte du monde : projection équirectangulaire, déplacement et zoom au doigt
// ou à la souris, monde répété horizontalement (traversée du Pacifique).
import { tr } from '../i18n.js';
import { LAND_DETAILED, LAND_COARSE, GRID } from '../data/world.js';
import { ICE_PLACES, iceOpen } from '../sim/ice.js';
import { haversineNm } from '../sim/routing.js';
import { BORDERS } from '../data/countries.js';
import { PORTS, MAP_IDS } from '../data/ports.js';
import { pointAlong } from '../sim/routing.js';
import { flagImage } from './flags.js';
import { emblemInk } from './logos.js';
import { embargoOn } from '../data/sanctions.js';
import { stoppedAt } from './sequels.js';
import { drawIsle } from './farport.js';
import { portMarks, marksKey, drawUnderline, showPortTip, hidePortTip, marksBelow } from './portmarks.js';
import { longPress } from './tooltip.js';
import { activeZones, inDarkWater, insideZones, drawDarkWater, drawZoneFlags } from './mapzones.js';
import { drawReefs, drawReefFlags, reefAtScreen } from './mapreefs.js';
import { mapSize, shipZoom, paceOf, sootOf, INK } from './mapships.js';
import { mapShipView, headingSprite, drawHeadingWake, drawHeadingShip, screenHeading, headingDir, drawnHeading } from './mapheading.js';
import { artKey } from './futureships.js';
import { reducedMotion } from './motion.js';
import { nightShown, drawNight, nightStale, nightRoutes, portGlow } from './mapambient.js';
import { drawSea, seaLook } from './mapsea.js';
import { drawCurrents } from './mapcurrents.js';
import { darkMode } from './darkmode.js';
import { mapInk, nightInk } from './mapink.js';
import { eggFx, eggAlpha, eggPose, eggGuise, smokeless, swayOffset, drawEggFx, drawEggUnder, drawEggWake, eggClones } from './mapeggs.js';
import { iceSheet, drawIce } from './mapice.js';
import { followStorms, drawStorms } from './mapstorm.js';
import { drawStyledGround, mapStyle, seasonMoved, SEA_INK, LAND_INK } from './mapstyle.js';
import { buildWaters } from './mapwaters.js';
import { drawSeaNames, drawCountryNames, placeZoneFlags } from './mapnames.js';
import { drawRoute } from './maproutes.js';
import { drawPrices, fitPrices, priceAt, priceInk } from './mapprices.js';
import { drawOffers, fadeMap, fitOffers, offerAt, FADE } from './mapoffers.js';
import { starAt } from '../sim/mafia.js';
import { hasCargo } from '../sim/core.js';
import { realKnots } from '../sim/tech.js';
import { darkPorts } from '../sim/dark.js';
import { drawStar } from './mafiastar.js';
import { summerMarks, summerKey, summerTip, placeMarks, leastCovered, drawMarks, drawDone } from './maptrident.js';
import { drawWrecks, wreckAt, wreckTip } from './mapwrecks.js';
import { planSummer, drawSummerUnder, drawSummerOver, seaTip, summerAt } from './mapsummer.js';
import { drawSanta, santaAt } from './mapsanta.js';

// Texte de la carte (noms de ports, badges) : Saira, la police du texte du jeu (--sans dans style.css).
const SANS = 'PdaIcons, Saira, system-ui, sans-serif';

// Étiquettes des ports voisins qui se chevaucheraient : côté du point et décalage vertical (px).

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
let C = mapInk(); // les encres du moment (de jour, ou du mode sombre), relues à chaque dessin du fond

// Points des ports (choix du propriétaire) : pastille crème cerclée d'encre, sans couleur (elle ne se confond avec
// aucune compagnie et se lit sur la mer, la terre et la nuit). Plus le port est grand, plus la pastille et son anneau
// grandissent ; les ports géants ont un second anneau. Rayon et épaisseur en px à 1920 × 1080, par taille de port.
const PORT_DOT = { r: [0, 2.2, 3, 4, 5.2, 6.6], ring: [0, 1.4, 1.7, 2.1, 2.6, 3] };
// Noms des ports : un peu plus grands et plus gras pour les grands ports (hiérarchie d'une carte).
const CITY_BY_SIZE = { k: [0, 0.9, 0.95, 1, 1.08, 1.18], weight: [0, 600, 600, 600, 700, 700] };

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
    this.waters = buildWaters();
    // Les drapeaux sont des images : redessiner le fond quand elles sont prêtes.
    for (const id of MAP_IDS) {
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
  // Carte nue (touche patron) : terres, mers, frontières, noms des mers, rien du jeu.
  setBare(on) { this.bare = on; this.dirty = true; }
  // Recherche de ports (ui/portsearch.js) : les ports qui conviennent, ou null quand le panneau est fermé ou sans filtre.
  // ids.prices : ceux de la page Marchés, chacun avec son prix (ui/mapprices.js).
  setMatchPorts(ids) {
    this.setPrices(ids?.prices || null);
    const key = ids ? ids.join(',') + (ids.prices ? '$' : '') + '|' : '';
    if (key === this.matchKey) return;
    this.matchKey = key; this.matchPorts = ids ? new Set(ids) : null; this.dirty = true;
  }

  // Une autre marchandise, ou l'autre côté : les étiquettes se reposent et la carte glisse vers elles ; sinon, seuls les chiffres changent.
  setPrices(prices) {
    const old = this.prices, same = !!old && old.id === prices?.id;
    this.prices = prices && Object.assign(prices, { t0: same ? old.t0 : performance.now(), on: same ? old.on : null });
    if (prices) prices.ids = new Set(prices.list.map((o) => o.to));
    if (prices && !same && !prices.still) fitPrices(this, prices);
  }

  // Les contrats que peut prendre le navire à quai dont l'onglet Contrats est ouvert (ui/mapoffers.js), ou null. La partie
  // visible de la carte se cale sur eux quand l'onglet s'ouvre (fit).
  setOffers(offers, fit = false) {
    this.offers = offers;
    if (offers && fit) fitOffers(this, offers);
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

  // Le joueur la déplace, ou quelque chose y a changé : elle se dessine au rythme entier, même en pause (ui/pace.js).
  get stirred() { return this.dirty || this.pointers.size > 0; }

  // Centre un point dans la partie visible de la carte (à gauche du panneau ouvert).
  centerOn(lon, lat, scale) {
    scale = Math.max(this.minScale || 1, Math.min(80, scale || Math.max(this.view.scale, 6)));
    const covered = this.w - this.visibleRight();
    const offset = covered < this.w * 0.9 ? covered / 2 : 0;
    this.setView(lon + offset / scale, -lat, scale);
  }
  // Bord droit de la partie visible de la carte : la page ouverte, sinon le panneau de commande (caché à l'accueil), la masquent.
  visibleRight() {
    const page = document.getElementById('panel'), rail = document.querySelector('.rail')?.getBoundingClientRect();
    return page && !page.hidden ? page.getBoundingClientRect().left : rail?.width ? rail.left : this.w;
  }
  // Cadre une route dans la partie visible (sous la barre, à gauche du panneau), en glissant
  // doucement ; ne bouge pas si elle est déjà entièrement visible, et ne fait que dézoomer.
  // opts.zoomIn : cadre aussi en zoomant, même si tout est déjà visible. À côté d'une fenêtre : frameBeside (ui/beside.js).
  fitRoute(points, opts = {}) {
    if (!points?.length) return;
    const right = this.visibleRight();
    if (right < this.w * 0.35) return; // panneau presque plein écran (téléphone) : rien à cadrer
    const area = { x0: 16, x1: right - 16, y0: 110, y1: this.h - 60 };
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
    // Double clic : le zoom, sauf sur une ville (son nom ou son point, pas l'étiquette de ses navires à quai) que le
    // jeu prend pour lui (onPortDouble rend vrai : un de vos navires choisi y appareille, demande de Clement 2026-12-21).
    // La ville est celle que le second clic a touchée (tap, juste avant).
    el.addEventListener('dblclick', (e) => {
      const t = this.lastTap;
      if (t?.kind === 'santa' || t?.kind === 'summer' || t?.kind === 'aim') return; // deux clics sur le père Noël, sur une marque du défi ou en visant : pas de zoom
      if (t?.kind === 'port' && !t.docked && this.handlers.onPortDouble?.(t.id)) return;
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
    this.lastTap = null; // ce que le clic a touché (le double clic s'en sert)
    if (this.bare) return; // touche patron : rien à toucher sur la carte nue
    if (this.aim) { const [lon, lat] = this.toWorld(x, y); this.lastTap = { kind: 'aim' }; this.aim.pick(((lon + 540) % 360 + 360) % 360 - 180, lat); return; } // on vise un point de la mer (ui/aim.js)
    const offer = offerAt(this.offers, x, y);
    if (offer) { this.handlers.onOffer?.(offer.id); return; }
    const price = priceAt(this.prices, x, y); // une étiquette de prix : son port ; en flèche, la carte va le chercher
    if (price) { if (price.nib) this.handlers.onFar?.(price.o.to); else this.handlers.onPort?.((this.lastTap = { kind: 'port', id: price.o.to }).id, false); return; }
    if (santaAt(this, x, y)) { this.lastTap = { kind: 'santa' }; this.handlers.onSanta?.(); return; } // il passe au-dessus de tout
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
    // Une marque du défi de l'été en mer (ui/mapsummer.js), sauf un navire juste sous le doigt.
    if (!(best && bestD < 8 * zs) && summerAt(this, x, y)) { this.lastTap = { kind: 'summer' }; this.handlers.onSummer?.(); return; }
    const wreck = best ? null : wreckAt(this, x, y);
    if (wreck) { this.lastTap = { kind: 'wreck' }; this.handlers.onWreck?.(wreck.id); return; }
    const reef = best ? null : reefAtScreen(this, x, y);
    if (reef) { this.handlers.onReef?.(reef); return; }
    if (!best) {
      // La copie du port la plus proche du point touché (le monde peut se répéter sur un écran très large).
      const [lon0] = this.toWorld(x, y), { cy, scale } = this.view;
      for (const id of MAP_IDS) {
        const P = PORTS[id], dl = P.lon - lon0;
        const px = x + (dl - 360 * Math.round(dl / 360)) * scale, py = this.h / 2 + (-P.lat - cy) * scale;
        const d = Math.hypot(px - x, py - y);
        if (d < bestD) { bestD = d; best = { kind: 'port', id }; }
      }
    }
    this.lastTap = best;
    if (best?.kind === 'ship') this.handlers.onShip?.(best.id);
    else if (best?.kind === 'build') this.handlers.onBuild?.(best.id);
    else if (best?.kind === 'port') this.handlers.onPort?.(best.id, !!best.docked);
    else this.handlers.onEmpty?.();
  }

  // Glaces : les cellules prises (ui/mapice.js en fait la banquise dessinée), refaites quand un lieu
  // gèle ou dégèle.
  iceMask(state) {
    const frozen = ICE_PLACES.filter((id) => !iceOpen(state, id));
    const key = frozen.join(',');
    if (this.iceKey === key) return this.iceSheet;
    this.iceKey = key;
    this.iceSheet = null;
    if (!frozen.length || typeof document === 'undefined') return null;
    const ice = new Uint8Array(GRID.w * GRID.h);
    for (const id of frozen) for (const cell of this.iceCells(id)) ice[cell] = 1;
    this.iceSheet = this.iceShore() && iceSheet(ice, this.iceShore());
    return this.iceSheet;
  }

  // Ce qui borde la glace sans être de la mer libre, une valeur par cellule : la terre du routage (côtes comprises, un
  // peu plus large que la terre dessinée), sauf la banquise permanente que tools/build_world.mjs ferme au nord des trois
  // couloirs arctiques : de la mer sur la carte.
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
  // Chaque copie visible du monde : fn(décalage en degrés). Une copie place tout un dessin d'un bloc : choisir la copie point
  // par point (toScreen) coupait en deux ce qui est à cheval sur le bord opposé de la vue.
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
    C = mapInk();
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
      this.copies((off) => {
        g.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * (this.w / 2 + (off - cx) * scale), dpr * (this.h / 2 - cy * scale));
        g.fillStyle = C.near; g.fill(this.waters.near, 'evenodd');
        g.lineWidth = 1.1 / scale; g.strokeStyle = C.limit; g.stroke(this.waters.line);
      });
      g.setTransform(dpr, 0, 0, dpr, 0, 0);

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
    // Style de carte (☰ → Affichage) : les cartes peintes (saisons, pixels, papier, politique, nuit) posent leur propre fond (mer, terre, relief) ; la
    // classique, en secours, sous les tuiles qui se calculent encore.
    const styled = drawStyledGround(this, g, path, () => { sea(); land(); });
    if (!styled) sea();
    g.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Glaces : la banquise brisée (ui/mapice.js), sur la mer et sous la nuit ; sur la carte classique, avant la terre,
    // qui la couvre.
    this.iceDrawn = this.state ? this.iceMask(this.state) : null;
    if (!this.bare) drawIce(this, g, this.iceDrawn, styled);
    if (!styled) land();
    // Nuit à l'heure réelle (option) : le voile sur la mer et la terre, sous les noms et les ports.
    // En mode sombre, il fait nuit partout : les ports seuls s'allument, les villes sont dans le fond.
    if (nightShown()) drawNight(this, g);
    else if (darkMode()) portGlow(this, g);
    const seaInk = (styled && SEA_INK[mapStyle()]) || C.ocean, landInk = LAND_INK[nightShown() ? 'night' : mapStyle()];

    this.dockTags = [];
    // Touche patron : la carte seule, sans ports ni noms de ports.
    if (this.bare) { drawCountryNames(this, g, landInk, SANS, drawSeaNames(this, g, seaInk, [])); this.dirty = !!this.groundPending; return; }
    // Ports. Leurs noms vont sur le calque du dessus (this.names).
    const ng = this.nctx, fs = mapSize().city, k = fs / 11, u = mapSize().ui;
    ng.setTransform(dpr, 0, 0, dpr, 0, 0);
    ng.clearRect(0, 0, this.w, this.h);
    ng.textBaseline = 'middle';
    ng.lineJoin = 'round';
    const FW = Math.round(15 * k), FH = Math.round(10 * k); // drapeau à la taille du texte
    const dots = []; // une entrée par copie visible du port (le monde peut se répéter)
    this.portR = new Map(); // rayon de chaque port avec ses anneaux : l'eau noire des pirates les laisse voir (ui/mapzones.js)
    this.eachCopy(() => {
      for (const id of MAP_IDS) {
        const P = PORTS[id];
        const [x, y] = this.toScreen(P.lon, P.lat);
        if (x < -60 || x > this.w + 60 || y < -20 || y > this.h + 20) continue;
        const hl = this.highlightPorts?.has(id), emb = embargoOn(P.flag);
        const { R, w, r } = this.portDot(P, hl), giant = P.size >= 5;
        // Pays sous embargo : halo rouge et anneau rouge continu liseré de blanc autour du point (le nom est souligné de rouge).
        // Port trouvé par la recherche : halo sarcelle et anneau liseré de blanc, au-delà des anneaux des compagnies
        // (le point, l'anneau rouge de l'embargo et ceux des ports d'attache restent tels quels).
        const hit = !!this.matchPorts?.has(id);
        if (hit && !this.prices?.ids.has(id)) {
          const tg = g.createRadialGradient(x, y, r, x, y, r + 16 * u);
          tg.addColorStop(0, 'rgba(15,111,118,0.38)'); tg.addColorStop(1, 'rgba(15,111,118,0)');
          g.fillStyle = tg; g.beginPath(); g.arc(x, y, r + 16 * u, 0, Math.PI * 2); g.fill();
          g.beginPath(); g.arc(x, y, r + 7.5 * u, 0, Math.PI * 2); g.lineWidth = 2.6 * u; g.strokeStyle = this.prices ? priceInk() : C.portHl; g.stroke();
          g.beginPath(); g.arc(x, y, r + 9.3 * u, 0, Math.PI * 2); g.lineWidth = 1.2 * u; g.strokeStyle = 'rgba(255,255,255,0.9)'; g.stroke();
        }
        if (emb) {
          const hg = g.createRadialGradient(x, y, r, x, y, r + 11 * u);
          hg.addColorStop(0, 'rgba(196,54,44,0.42)'); hg.addColorStop(1, 'rgba(196,54,44,0)');
          g.fillStyle = hg; g.beginPath(); g.arc(x, y, r + 11 * u, 0, Math.PI * 2); g.fill();
          g.beginPath(); g.arc(x, y, r + 3 * u, 0, Math.PI * 2); g.lineWidth = 2.4 * u; g.strokeStyle = '#b8322a'; g.stroke();
          g.beginPath(); g.arc(x, y, r + 4.6 * u, 0, Math.PI * 2); g.lineWidth = u; g.strokeStyle = 'rgba(255,255,255,0.9)'; g.stroke();
        }
        if (P.far) drawIsle(g, x, y, R, u, this.view.scale); // ui/farport.js
        g.beginPath(); g.arc(x, y, R + w / 2 + 1.2 * u, 0, Math.PI * 2); g.fillStyle = 'rgba(255,255,255,0.9)'; g.fill(); // liseré blanc
        g.beginPath(); g.arc(x, y, R, 0, Math.PI * 2); g.fillStyle = C.dot; g.fill();
        g.lineWidth = w; g.strokeStyle = hl ? C.portHl : C.ring; g.stroke();
        if (giant) { g.beginPath(); g.arc(x, y, R + w / 2 + 2.4 * u, 0, Math.PI * 2); g.lineWidth = 1.3 * u; g.stroke(); }
        dots.push({ id, P, x, y, r: this.dotReach(id), hl, hit });
        this.portR.set(id, dots.at(-1).r);
      }
    });
    // Noms : les ports les plus importants d'abord, chacun du côté prévu (LABEL_PLACE), sinon à la
    // première place libre autour du point ; un petit port sans place libre n'est pas nommé
    // (il le sera en zoomant). Un port dans un état à connaître (glaces, embargo, gang, grève, marée noire :
    // ui/portmarks.js) passe juste après le port sélectionné et garde toujours son nom et son trait (règle n° 1).
    const placed = dots.map((d) => ({ x1: d.x - d.r - 1, x2: d.x + d.r + 1, y1: d.y - d.r - 1, y2: d.y + d.r + 1, id: d.id }));
    // L'épingle du siège, au-dessus de votre port d'attache, et celles des ports gagnés : aucun nom dessous.
    const pinned = new Set([this.state?.companies?.[this.ui?.activeCompany]?.homePort, ...(this.state?.companies || []).flatMap((c) => (c.bankrupt ? [] : c.harbours || []))]);
    for (const b of placed) b.dot = true; // les points eux-mêmes (ui/maptrident.js les évite plus que le reste)
    for (const d of dots) if (pinned.has(d.id)) placed.push({ x1: d.x - 13 * u, x2: d.x + 13 * u, y1: d.y - d.r - 34 * u, y2: d.y - d.r, id: d.id });
    // Le défi de l'été (ui/maptrident.js) : une première place pour ses marques, que les noms contournent ; un nom sans autre place
    // passe quand même, et les marques choisissent la leur à nouveau, noms écrits.
    const summer = summerMarks(this.state, this.ui), asBoxes = (list) => list.filter((m) => m.box).map((m) => ({ ...m.box, id: m.d.id, mark: true }));
    placed.push(...asBoxes(placeMarks(dots, u, summer, placed)));
    const free = (b, id, marks = true) => !placed.some((o) => (o.mark ? marks : o.id !== id) && b.x1 < o.x2 && b.x2 > o.x1 && b.y1 < o.y2 && b.y2 > o.y1);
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
    // sont plusieurs ; pas une grue, emblème de compagnie) ; touchée, le navire qui y prend forme (panel-orders.js buildWindow).
    const builds = new Map();
    for (const o of this.state?.orders || []) if (o.owner === co && PORTS[o.yard]) (builds.get(o.yard) || builds.set(o.yard, []).get(o.yard)).push(o.id);
    for (const d of dots) d.marks = this.state ? portMarks(this.state, d.id, me) : [];
    // Recherche de ports en cours : les ports trouvés passent juste après le port sélectionné et gardent toujours leur
    // nom ; les autres ne gardent le leur que s'ils ont un état à connaître, des navires à quai ou un siège (règle n° 1).
    const homes = this.matchPorts ? new Set((this.state?.companies || []).filter((c) => !c.bankrupt).map((c) => c.homePort)) : null;
    const named = (d) => !homes || d.hit || d.id === this.prices?.from || d.marks.length || docked.has(d.id) || builds.has(d.id) || homes.has(d.id);
    const order = dots.filter((d) => named(d) && (d.hl || d.id === this.prices?.from || d.hit || d.marks.length || docked.has(d.id) || builds.has(d.id) || d.P.size >= 5 || scale > (d.P.size >= 4 ? 3 : 4.2)))
      .sort((a, b) => (b.hl - a.hl) || (b.hit - a.hit) || ((b.marks.length > 0) - (a.marks.length > 0)) || ((mine(b.id) || builds.has(b.id)) - (mine(a.id) || builds.has(a.id)))
        || (docked.has(b.id) - docked.has(a.id)) || (b.P.size - a.P.size));
    for (const d of order) {
      const { id, P, x, y, r, hl, hit, marks } = d;
      // Marchés : l'étiquette de prix porte déjà le nom (et l'embargo). Un port à l'état à connaître ou avec des navires garde le sien.
      if (hit && this.prices?.ids.has(id) && !docked.has(id) && !builds.has(id) && marks.every((m) => m === 'embargo' || m === 'fragile')) continue;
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
      const tries = [[pside, pdy * k * Math.max(0.4, Math.min(1, 6 / scale))], [other, 0], [pside, -px], [pside, px], [other, -px], [other, px], [pside, -1.7 * px], [other, -1.7 * px], [pside, 1.7 * px], [other, 1.7 * px]];
      const box = (side, dy) => {
        const ly = y + dy, x1 = side === 'left' ? x - r - gap - bw : x + r + gap - 1;
        return { x1, x2: x1 + bw, y1: ly - half, y2: ly + half + below, ly, side };
      };
      let pick = null;
      for (const [side, dy] of tries) { const b = box(side, dy); if (free(b, id)) { pick = b; break; } }
      if (!pick && summer?.at.size) pick = leastCovered(tries.map(([side, dy]) => box(side, dy)).filter((b) => free(b, id, false)), placed.filter((o) => o.mark), id);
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
        if (summer?.done.has(P.flag)) drawDone(ng, fx + FW / 2, fy - 2.5 * u, u);
      }
      ng.lineWidth = 3 * Math.sqrt(k);
      ng.strokeStyle = C.halo;
      ng.strokeText(label, tx, ly);
      ng.fillStyle = hit && this.prices ? priceInk() : hl || hit ? C.portHl : C.ink;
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
    if (summer?.at.size) {
      const names = placed.filter((o) => !o.mark), marks = placeMarks(dots, u, summer, names);
      placed.splice(0, placed.length, ...names, ...asBoxes(marks));
      drawMarks(ng, u, marks);
    }
    // Les pavillons des zones de piraterie, puis les noms des mers et ceux des pays (une option), prennent la place qui reste.
    this.labelBoxes = placed;
    drawCountryNames(this, g, landInk, SANS, drawSeaNames(this, g, seaInk, [...placed, ...placeZoneFlags(this, placed, SANS)]));
    this.dockTags = tags;
    this.dirty = !!this.groundPending; // tuiles du style de carte encore à calculer : on y revient à l'image suivante
  }

  // Pastille d'un port à l'échelle actuelle : rayon R, épaisseur de l'anneau w, bord extérieur r (px d'écran).
  portDot(P, hl = false) {
    const u = mapSize().ui;
    const R = (PORT_DOT.r[P.size] + Math.min(1.5, this.view.scale / 16) + (hl ? 1.5 : 0)) * u, w = PORT_DOT.ring[P.size] * u;
    return { R, w, r: R + w / 2 + (P.size >= 5 ? 3 : 0.8) * u };
  }

  // La place d'un port sur la mer (px d'écran) : sa pastille et ses anneaux, embargo et recherche compris.
  dotReach(id) {
    const P = PORTS[id], u = mapSize().ui;
    return this.portDot(P, this.highlightPorts?.has(id)).r + (embargoOn(P.flag) ? 5 * u : 0) + (this.matchPorts?.has(id) ? 8 * u : 0);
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
    if (state) followStorms(this, frac);
    const offers = this.offers, pale = !!(offers || this.prices); // les contrats d'un navire à quai, les prix de Marchés : le reste de la carte pâlit
    drawSea(this, g, !this.bare && !!state && !pale); // la mer bouge, sous tout le reste (ui/mapsea.js)
    if (this.bare) return; // touche patron : ni navires, ni routes, ni zones, ni glaces
    const names = () => { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); if (pale) g.globalAlpha = FADE.names; g.drawImage(this.names, 0, 0); g.restore(); };
    if (!state) { names(); return; }
    if (pale) fadeMap(this, g);
    const { scale } = this.view;
    const ui = this.ui || {};
    const late = []; // dessiné après les noms des ports : navire choisi, pastilles
    const T = (n) => Math.round(n * mapSize().ui * 2) / 2;
    const kmToPx = scale / 60; // 1 mille nautique ≈ 1/60 de degré

    // Zones de piraterie actives aujourd'hui (ui/mapzones.js) : l'eau noire ; leurs pavillons viennent après les routes.
    const zones = activeZones(state), seaT = reducedMotion() ? 0 : performance.now() / 1000;
    // Les récifs (ui/mapreefs.js), dessous : leurs bancs de corail s'effacent sous ce qui reste de vos routes et de celle du navire choisi
    // (par pas de 120 milles : la toile d'un récif ne se repeint pas à chaque image).
    const left = (route, nm) => { const p = pointAlong(route, nm); return [[p.lon, p.lat], ...route.points.filter((_, i) => route.cum[i] > nm)]; };
    const lines = state.ships.filter((s) => s.status === 'sea' && (s.owner === ui.activeCompany || s.id === ui.selectedShip)).map((s) => ctx.shipRoute(s) && left(ctx.shipRoute(s), Math.floor(s.voyage.progress / 120) * 120));
    drawReefs(this, g, [...lines, this.preview?.points].filter(Boolean), seaT, pale ? FADE.waters : 1);
    drawDarkWater(this, g, zones, seaT, pale ? FADE.waters : 1);
    if (!pale) drawCurrents(this, g, zones, seaLook() === 'pen'); // les courants marins, effacés avec la mer
    const inkAt = (lon, lat) => (inDarkWater(zones, lon, lat) ? nightInk : C); // sur l'eau noire, les encres de la nuit
    this.shipZ = shipZoom(this.view.scale, this.minScale); // les navires grandissent avec le zoom
    this.reefSpots = []; // les pavillons des récifs à l'écran (pour le toucher)
    this.shipScreenPos = []; // une entrée par copie visible d'un navire (pour le toucher)
    const now = performance.now() / 1000;
    planSummer(this, !pale); // le défi de l'été en pleine mer (ui/mapsummer.js)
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
        const ink = inkAt(sp.lon, sp.lat);
        g.fillStyle = `rgba(${ink.oil},${0.42 * (1 - age / 2)})`;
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
        if (ink.oilRim) { g.lineWidth = 1.2; g.strokeStyle = ink.oilRim; g.stroke(); } // reflet : noire sur une mer de nuit, elle se perdait
      }

      // Ports d'attache : un anneau aux couleurs de chaque compagnie (où sont basés les concurrents),
      // et une épingle « siège » au-dessus du vôtre, visible à toutes les échelles. Un port gagné la nuit du Trident
      // (company.harbours) a l'anneau et l'épingle de sa compagnie, un trident à la place de la maison, sur la carte de tous.
      const siege = state.companies[ui.activeCompany]?.homePort;
      for (const co of state.companies) for (const id of co.bankrupt ? [] : new Set([co.homePort, ...(co.harbours || [])])) {
        const P = PORTS[id], won = id !== co.homePort;
        if (!P) continue;
        const [x, y] = this.toScreen(P.lon, P.lat);
        if (x < -30 || x > this.w + 30 || y < -40 || y > this.h + 20) continue;
        const mine = co.id === ui.activeCompany, { r } = this.portDot(P), u = mapSize().ui;
        g.beginPath(); g.arc(x, y, r + (mine ? 4 : 3) * u, 0, Math.PI * 2);
        g.lineWidth = (mine ? 2.6 : 1.6) * u; g.strokeStyle = co.color; g.stroke();
        if (mine || won) this.homePin(g, x + (won && id === siege ? 22 : 0), y - r - 5 * u, co.color, won);
      }

      drawStorms(this, g); // vues de l'espace (ui/mapstorm.js) ; elles tournent doucement, même à l'arrêt

      // Épaves (ui/mapwrecks.js).
      drawWrecks(this, g, inkAt);

      // Route prévisualisée (onglet « Appareiller ») ; celle d'un contrat pointé dans l'onglet Contrats : ui/mapoffers.js.
      const ahead = this.preview && !pale && [this.preview.points, 0, C.preview, [7, 5], 2.4];
      if (ahead) {
        this.polyline(g, ...ahead);
        insideZones(this, g, zones, () => this.polyline(g, ahead[0], 0, nightInk.preview, ahead[3], ahead[4]));
        // Port d'arrivée : un anneau pour le repérer d'un coup d'œil.
        const end = this.preview.points[this.preview.points.length - 1];
        if (end) {
          const [x, y] = this.toScreen(end[0], end[1]);
          g.beginPath(); g.arc(x, y, 10, 0, Math.PI * 2);
          g.lineWidth = 4; g.strokeStyle = `rgba(${C.trackHalo},0.9)`; g.stroke();
          g.lineWidth = 2.4; g.strokeStyle = C.preview; g.stroke();
        }
      }

      // Routes des navires du joueur actif, et du navire choisi (ui/maproutes.js) ; la nuit, redessinées plus claires.
      const active = ui.activeCompany, sailing = [];
      for (const ship of pale ? [] : state.ships) {
        if (ship.status !== 'sea') continue;
        const selected = ship.id === ui.selectedShip;
        if (ship.owner !== active && !selected) continue;
        const route = ctx.shipRoute(ship);
        if (!route) continue;
        const leg = [route, ship.voyage.progress, state.companies[ship.owner].color, selected];
        sailing.push(leg);
        drawRoute(this, g, ...leg, darkMode());
      }
      if (sailing.length || ahead) nightRoutes(this, g, (lg) => {
        if (ahead) {
          const [points, from, color, dash, width] = ahead;
          this.polyline(lg, points, from, 'rgba(251,248,241,0.85)', dash, width + 2.4);
          this.polyline(lg, points, from, color, dash, width);
        }
        for (const leg of sailing) drawRoute(this, lg, ...leg, true);
      });
      drawReefFlags(this, g, seaT, SANS);
      drawZoneFlags(this, g, zones, seaT, SANS); // sur les routes, sous les navires
      drawSummerUnder(this, g);

      // Navires : d'abord ceux qui sont à l'écran, puis tous les sillages, puis les navires (un sillage ne passe sur aucun).
      const seen = [], zs = mapSize().ship * this.shipZ;
      for (const ship of state.ships) {
        if (ship.status !== 'sea') continue;
        const company = state.companies[ship.owner];
        const route = ctx.shipRoute(ship);
        if (!route) continue;
        const v = ship.voyage;
        const moving = !v.waitCanal && !(v.stalledUntil > state.t);
        const pos = pointAlong(route, Math.min(route.nm, v.progress + (moving ? realKnots(ship, v.speed) * frac : 0)));
        const [x, y] = this.toScreen(pos.lon, pos.lat);
        // Hors de l'écran, le navire et son sillage (le plus long : 190 pixels à la plus petite taille) : rien à dessiner.
        const heading = drawnHeading(ship.id, screenHeading(pos.heading, pos.lat)), [dx, dy] = headingDir(heading), back = moving ? 190 * zs : 0, edge = 40 * zs;
        const bx = x - dx * back, by = y - dy * back;
        if (Math.max(x, bx) < -edge || Math.min(x, bx) > this.w + edge || Math.max(y, by) < -edge || Math.min(y, by) > this.h + edge) continue;
        const own = ship.owner === active;
        seen.push({ ship, company, moving, pos, x, y, own, heading, sailed: (v.progress / 60) * scale });
      }
      g.globalAlpha = pale ? FADE.ships : 1;
      for (const s of seen) if (s.moving) this.shipWake(g, s.x, s.y, s.ship, s.heading, s.company.color, s.own, s.ship.voyage.speed, s.sailed);
      g.globalAlpha = 1;
      for (const { ship, company, moving, pos, x, y, own, heading } of seen) {
        const v = ship.voyage;
        // Œufs de Pâques des noms (ui/mapeggs.js) : le Bateau ivre tangue (le clic garde la vraie position), les autres
        // ont leur touche autour d'eux, redessinée avec le navire choisi.
        const fx = eggFx(state, ship), t = this.animT || 0;
        const [ox, oy] = swayOffset(fx, t, (ship.id * 0.618) % 1 * 6.28, this.shipZ);
        const drawn = (sel) => {
          if (!sel) drawEggUnder(this, g, fx, x + ox, y + oy, ship, t, moving); // auras, brumes, sous la coque
          // Les doubles du capitaine Naruto, avant le navire (leur fumée vient avec les autres touches).
          for (const twin of sel ? [] : eggClones(this, fx, ship, t, x + ox, y + oy)) {
            const at = [g, x + ox + twin.dx, y + oy + twin.dy, ship, heading, company.color, own];
            if (moving) this.shipWake(...at, v.speed);
            this.drawShip(...at, moving ? v.speed : 0);
          }
          if (pale) g.globalAlpha = FADE.ships;
          const hf = this.drawShip(g, x + ox, y + oy, ship, heading, company.color, own, moving ? v.speed : 0, sel);
          g.globalAlpha = 1;
          drawEggFx(this, g, fx, x + ox, y + oy, hf, pos, ship, t, moving);
          return hf;
        };
        const first = drawn(false);
        this.shipScreenPos.push({ id: ship.id, x, y, own });
        if (ship.id === ui.selectedShip) late.push(() => {
          // Le navire choisi repasse au-dessus des noms des ports, son nom sur un fanion de toile pointé sur lui.
          const hf = eggAlpha(fx, t, (ship.id * 0.618) % 1 * 6.28) < 1 ? first : drawn(true); // un vaisseau fantôme redessiné ne serait plus transparent
          this.nameFlag(g, hf.mid, hf.top, ship.name, company.color);
        });
      }
      drawSummerOver(this, g);
    });
    names();
    if (offers) {
      drawOffers(this, g, offers, SANS);
      const [x, y] = this.toScreen(PORTS[offers.from].lon, PORTS[offers.from].lat);
      this.nameFlag(g, x, y - 9 * mapSize().ui, offers.ship.name, state.companies[offers.ship.owner].color);
    } else if (this.prices) drawPrices(this, g, this.prices, SANS);
    else this.drawTagBadges(g, state, ui.activeCompany, now);
    for (const f of late) f();
    if (!pale) drawSanta(this, g); // du 23 au 25 décembre, au-dessus des terres dans la nuit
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
    const at = pts.map((p) => [sx + (p[0] - base) * scale, this.h / 2 + (-p[1] - this.view.cy) * scale]), R = 22 * mapSize().ui;
    g.lineJoin = 'round';
    g.moveTo(...at[0]);
    for (let i = 1; i < at.length - 1; i++) { // virages arrondis
      const [ax, ay] = at[i - 1], [bx, by] = at[i], [cx, cy] = at[i + 1];
      const before = Math.hypot(ax - bx, ay - by) || 1, after = Math.hypot(cx - bx, cy - by) || 1, k = Math.min(R, before / 2, after / 2);
      g.lineTo(bx + ((ax - bx) * k) / before, by + ((ay - by) * k) / before);
      g.quadraticCurveTo(bx, by, bx + ((cx - bx) * k) / after, by + ((cy - by) * k) / after);
    }
    g.lineTo(...at[at.length - 1]);
    g.stroke();
    g.restore();
  }

  // Navire en mer (ui/mapheading.js), au choix du joueur (☰ → Affichage) : de profil, tourné vers l'est ou l'ouest, ou tourné
  // vers son cap à l'écran (trois quarts, du dessus). heading : drawnHeading. Le sillage dit l'allure (vitesse en nœuds, 0 à
  // l'arrêt) et se dessine à part (shipWake). bare : le navire seul, sans sa lumière.
  drawShip(g, x, y, ship, heading, color, own, speed, bare = false) {
    const view = mapShipView();
    const opts = { moving: speed > 0, speed, pace: paceOf(ship.type, speed), soot: this.state ? sootOf(this.state, ship) : 0, t: this.animT || 0, seed: (ship.id * 0.618) % 1 * 6.28, smoke: this.view.scale >= 10, zoom: this.shipZ };
    const fx = eggFx(this.state, ship);
    const half = drawHeadingShip(g, this.dpr, x, y, this.turned(ship, heading, color, own), { ...opts, bare, alpha: eggAlpha(fx, opts.t, opts.seed), pose: eggPose(fx, opts.t, opts.seed), smokeless: smokeless(fx) });
    half.dir = headingDir(heading, view);
    half.pace = opts.pace; // pour les touches des œufs de Pâques (ui/mapeggs.js) : l'allure et le sens de l'étrave
    return half;
  }

  // Le dessin d'un navire tourné vers son cap (ui/mapheading.js), avec la peinture de son œuf de Pâques (neige, fantôme).
  turned(ship, theta, color, own) {
    const fx = eggFx(this.state, ship), look = (key) => headingSprite({ key, color, laden: hasCargo(ship), own, theta, dpr: this.dpr, zoom: this.shipZ, skin: fx?.skin });
    const guise = eggGuise(fx, ship, this.animT || 0), as = guise && look(guise.type); // un autre navire, un instant (Monoco)
    return guise?.on ? as : look(artKey(ship.type, ship.gen, ship.opts, ship.look, ship.paint));
  }
  // Son sillage, coupé à la première côte derrière lui et jamais plus long que le chemin parcouru (sailed, pixels) : un long
  // sillage ne traverse ni une presqu'île après un virage ni le port de départ.
  shipWake(g, x, y, ship, heading, color, own, speed, sailed = Infinity) {
    const spr = this.turned(ship, heading, color, own), pace = paceOf(ship.type, speed), [dx, dy] = headingDir(heading), L = (spr.len * spr.k) / this.dpr;
    let run = L / 2;
    for (const end = Math.min(L * 3.3, L / 2 + sailed); run < end && this.atSea(x - dx * run, y - dy * run); run += 5);
    const opts = { pace, run, t: this.animT || 0, seed: (ship.id * 0.618) % 1 * 6.28 }, fx = eggFx(this.state, ship);
    if (fx) drawEggWake(this, g, fx, x, y, spr, [dx, dy], L, opts); else drawHeadingWake(g, this.dpr, x, y, spr, opts);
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

  // Épingle du siège : pointe sur le port, tête ronde aux couleurs de la compagnie, maison blanche (un trident : port gagné).
  homePin(g, x, tipY, color, won = false) {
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
    if (won) {
      g.lineWidth = 1.8; g.lineCap = 'round'; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(x, cy - 6.8); g.lineTo(x, cy + 7); g.moveTo(x - 5, cy - 5.2); g.lineTo(x - 5, cy - 2); g.quadraticCurveTo(x - 5, cy + 1.6, x, cy + 1.6);
      g.quadraticCurveTo(x + 5, cy + 1.6, x + 5, cy - 2); g.lineTo(x + 5, cy - 5.2); g.stroke();
      g.restore();
      return;
    }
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
    shape(); g.lineWidth = 1.6 * u; g.strokeStyle = INK; g.stroke();
    const fx = bx + 8 * u, fy = by + h / 2 - 4 * u;
    g.fillStyle = color; g.fillRect(fx, fy, fw, 8 * u);
    g.lineWidth = 1.2 * u; g.strokeRect(fx, fy, fw, 8 * u);
    g.fillStyle = INK; g.textAlign = 'left'; g.textBaseline = 'middle';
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
    if (this.aim) { const [lon, lat] = this.toWorld(x, y); this.aim.at = { lon, lat }; this.over.style.cursor = 'crosshair'; hidePortTip(); return; }
    const m = this.bare ? null : summerAt(this, x, y), b = this.bare || m ? null : this.nameAt(x, y), w = m || b ? null : wreckAt(this, x, y);
    this.over.style.cursor = m || b || w || offerAt(this.offers, x, y) || priceAt(this.prices, x, y) || santaAt(this, x, y) || (!this.bare && reefAtScreen(this, x, y)) ? 'var(--cursor-click)' : '';
    const me = this.state.companies[this.ui?.activeCompany];
    showPortTip(b ? portMarks(this.state, b.id, me) : [], e.clientX, e.clientY, false, b && stoppedAt(this.state, b.id), m ? seaTip(this.state, m) : w ? wreckTip(w) : b && summerTip(this.state, this.ui, b.id));
  }

  // Appui long au doigt : les états du port sous le doigt, montrés au-dessus (le doigt cache le dessous).
  pressAt(e) {
    if (!this.state || this.bare || this.pointers.size > 1) return false;
    const r = this.over.getBoundingClientRect(), b = this.nameAt(e.clientX - r.left, e.clientY - r.top);
    const kinds = b ? portMarks(this.state, b.id, this.state.companies[this.ui?.activeCompany]) : [], extra = b && summerTip(this.state, this.ui, b.id);
    if (!kinds.length && !extra) return false;
    showPortTip(kinds, e.clientX, e.clientY, true, b && stoppedAt(this.state, b.id), extra);
    this.pressed = true;
  }

  frame(frac, running = frac > 0) {
    const now = performance.now() / 1000, st = this.state;
    // La pause remet l'heure entamée à zéro (main.js) : elle ne recule pas sur la carte, où navires et tempêtes feraient un pas en arrière.
    if (this.hour?.st === st && this.hour.t === st?.t) frac = Math.max(frac, this.hour.frac);
    this.hour = { st, t: st?.t, frac };
    // Un port gèle, une grève commence, un gang pardonne… : les noms soulignés sont à redessiner.
    if (st && (st.t !== this.marksT || this.ui?.activeCompany !== this.marksCo)) {
      this.marksT = st.t; this.marksCo = this.ui?.activeCompany;
      const me = st.companies[this.marksCo];
      const key = marksKey(st, me) + darkPorts().map((p) => starAt(me, p)).join(''); // une étoile de gang gagnée ou perdue
      if (key !== this.marksSig) { this.marksSig = key; this.dirty = true; }
      const summer = summerKey(st, this.ui); // un drapeau planté, un port fouillé, du grain déchargé, un pays de plus
      if (summer !== this.summerSig) { this.summerSig = summer; this.dirty = true; }
      const pirates = activeZones(st).map((z) => z.id).join(); // une zone s'éveille ou s'endort : les noms des mers la laissent passer
      if (pirates !== this.zonesSig) { this.zonesSig = pirates; this.dirty = true; }
      const grey = Object.keys(st.reefs).join(); // un récif blanchit ou guérit : son pavillon change, et se voit de loin
      if (grey !== this.reefSig) { this.reefSig = grey; this.dirty = true; }
      if (this.iceMask(st) !== this.iceDrawn || seasonMoved(this)) this.dirty = true; // le passage du Nord-Est gèle ou dégèle, un mois commence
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
  soudure: { color: '#7b5ea7', icon: 'gear', label: 'Un nouveau numéro se soude' }, // le numéro d'un navire mort (sim/deadship.js)
  installation: { color: '#7b5ea7', icon: 'gear', label: 'Installation d\'équipement' },
  'démarchage': { color: '#7b5ea7', icon: 'cycle', label: 'Démarchage des chargeurs' },
  fouille: { color: '#7b5ea7', icon: 'cycle', label: 'Fouille du port' }, // la caisse de Viktor (sim/trident/acts.js)
  'pièce': { color: '#2e8b57', icon: 'up', label: 'Une pièce du grand ouvrage se charge' }, // le défi de Petruța (sim/trident/light.js)
  contacts: { color: '#5b3a8c', icon: 'cycle', label: 'Contacts activés' },
  planque: { color: '#5b3a8c', icon: 'zzz', label: 'Planque pour un gang' },
  convalescence: { color: '#d9822b', icon: 'cycle', label: 'L\'équipage se remet d\'une bagarre' }, // comme le réarmement : l'équipage revient à bord (zzz = navire à l'arrêt)
  mission: { color: '#5b3a8c', icon: 'zzz', label: 'En mission pour le QG stratégique' }, // un navire prêté (sim/warroom.js), à l'arrêt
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
