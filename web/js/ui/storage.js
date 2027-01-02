// Stockage local (réglages, profil du joueur, sauvegardes) : le seul module qui touche localStorage.
// Toutes les clés sont listées ici, avec leur nom d'origine pour que les joueurs gardent leurs réglages
// et leurs parties. Le jour où la version PC rangera tout dans des fichiers (Steam Cloud), seul ce
// module change. Règle : docs/code-health.md (pas de localStorage ailleurs, tools/code-check.mjs y veille).
export const KEYS = {
  lang: 'pda-lang', // i18n.js
  uiSize: 'pda-ui-size', // ui/scale.js
  audio: 'portdattache.audio', // ui/audio.js (volumes, morceaux)
  animations: 'pda-animations', // ui/motion.js
  fps: 'pda-fps', // ui/pace.js (60 images par seconde, ou autant que l'écran)
  scenes: 'pda-scenes', // ui/scenes.js (scènes d'événements)
  centerFilms: 'pda-center-films', // ui/scenes.js (tous les films au milieu, le temps arrêté ; éteint : les petits jouent sur le côté)
  brokerScenes: 'pda-broker-scenes', // ui/scenes.js (scène des alertes du courtier, ou une notification)
  rivalScenes: 'pda-rival-scenes', // ui/scenes.js (scène des navires des concurrents, ou une ligne de nouvelles)
  crewUps: 'pda-crew-ups', // ui/scenes.js (point d'équipage : scène, ou une ligne de nouvelles)
  helmScenes: 'pda-helm-scenes', // ui/scenes.js (un navire gagne son capitaine : scène, ou une notification)
  worldScenes: 'pda-world-scenes', // ui/scenes.js (événements du monde, gel et dégel : scène, ou une ligne de nouvelles)
  saleReceipt: 'pda-sale-receipt', // ui/salereceipt.js (bilan du négoce à la vente, ou la vente en un clic)
  parcelPay: 'pda-parcel-pay', // ui/parcelpay.js (paie discrète en main propre : papier sans reçu, enveloppe ; ou le message)
  campaignScenes: 'pda-campaign-scenes', // ui/scenes.js (un coup de « Frapper ses affaires » contre une rivale : scène, ou la notification)
  councilScenes: 'pda-council-scenes', // ui/scenes.js (le conseil maritime : la scène de l'assemblée, ou la fenêtre simple et une notification)
  hurricaneScenes: 'pda-hurricane-scenes', // ui/scenes.js (ouragan sur un de vos ports : le film, ou la notification ; sim/hurricanes.js)
  depotScenes: 'pda-depot-scenes', // ui/scenes.js (votre entrepôt : ouverture, vol, marchandises abîmées, dégâts : scène, ou la notification)
  darkNews: 'pda-dark-news', // ui/scenes.js (les suites d'une affaire noire dans les nouvelles : scène, ou une notification)
  hostileScenes: 'pda-hostile-scenes', // ui/scenes.js (première offre de rachat d'une rivale : scène, ou une notification)
  brawlScenes: 'pda-brawl-scenes', // ui/scenes.js (bagarre d'équipage sur les quais : scène, ou une notification)
  voteScenes: 'pda-vote-scenes', // ui/scenes.js (vote des actionnaires sur une offre de rachat : le film, ou la notification)
  faceStyle: 'pda-face-style', // ui/portraits.js (portraits en bande dessinée, en tatouage, ou en anime, pixels fins ou gros)
  shipStyle: 'pda-ship-style', // ui/pixelship.js (fin ou gros pixels)
  mapShipView: 'pda-map-ship-view', // ui/mapheading.js (navires de la carte : de profil, trois quarts ou du dessus)
  darkMode: 'pda-dark-mode', // ui/darkmode.js (mode sombre : carte de nuit et panneaux foncés)
  countryNames: 'pda-country-names', // ui/mapnames.js (noms des pays sur la carte, éteints au départ)
  mapNight: 'pda-map-night', // ui/mapambient.js (nuit à l'heure réelle sur la carte)
  mapSeasons: 'pda-map-seasons', // ui/mapstyle.js (la neige suit le mois de la partie : allumé au départ)
  mapStyle: 'pda-map-style', // ui/mapstyle.js (style de carte : carte marine par défaut, classique, pixel, pixel fin, papier découpé, politique)
  mapSea: 'pda-map-sea', // ui/mapsea.js (la mer : eau vivante par défaut, rouleaux, à la plume, petites vagues)
  mapCurrents: 'pda-map-currents', // ui/mapcurrents.js (courants marins : filets d'eau par défaut, flèches, aucun)
  barLook: 'pda-bar-look', // ui/bars.js (la matière des deux barres : acier brossé par défaut)
  hudPen: 'pda-hud-pen', // ui/hudpen.js (plume et papier de la barre du haut : éteints au départ)
  looksTold: 'pda-looks-told', // ui/lookcard.js (la carte qui montre les aspects tout prêts a été vue)
  mapSurf: 'pda-map-surf', // ui/mapsea.js (écume sur les côtes : allumée au départ)
  panelWidth: 'pda-panel-w', // ui/panelsize.js
  panelRoomWidth: 'pda-panel-room-w', // ui/panelsize.js (largeur du Bureau)
  panelNarrowWidth: 'pda-panel-narrow-w', // ui/panelsize.js (largeur des panneaux étroits : la recherche de ports)
  oppsCollapsed: 'pda-opps-collapsed', // ui/opps.js
  guideDone: 'pda-guide-done', // ui/guide.js
  speed: 'port-dattache-speed', // main.js (vitesse par défaut)
  jukebox: 'pda-jukebox', // ui/profile.js (morceaux débloqués)
  songTurn: 'pda-song-turn', // ui/audio.js (quand chaque chanson a joué pour la dernière fois : le tour reprend où il en était)
  passage: 'pda-passage', // ui/guestwords.js (quelques notes des dernières parties : dates, noms, ports)
  profileOnce: 'pda-profile-once', // ui/profile.js (tâches faites une fois)
  gameFinished: 'pda-game-finished', // ui/profile.js (une partie menée à son terme : générique sur l'accueil)
  save: (slot) => `portdattache.save.${slot}`, // ui/save.js
  saveMeta: (slot) => `portdattache.save.${slot}.meta`,
};

// Lecture brute (texte) ; fallback si la clé manque ou si le stockage est indisponible.
export function read(key, fallback = null) {
  try { const v = localStorage.getItem(key); return v == null ? fallback : v; } catch { return fallback; }
}

// Lecture d'une valeur JSON, rangée telle quelle ou serrée (writePacked) ; fallback si elle manque, est illisible
// ou si le stockage est indisponible.
export function readJSON(key, fallback = null) {
  try { const v = localStorage.getItem(key); return v == null ? fallback : JSON.parse(v.startsWith(PACKED) ? unpack(v) : v) ?? fallback; } catch { return fallback; }
}

// Valeur serrée (les dix sauvegardes manuelles, 2026-12-07) : une partie de cinq ans pèse 1 M de caractères et le
// navigateur n'en garde qu'environ 5 M par site. Environ 7 fois moins, 70 ms pour une partie de cinq ans : réservé
// aux sauvegardes faites d'un clic (l'automatique, écrite chaque semaine de jeu, reste telle quelle).
export function writePacked(key, value) {
  let text;
  try { text = pack(JSON.stringify(value)); } catch (e) { console.warn('Valeur impossible à enregistrer', key, e); return false; }
  return write(key, text);
}

// LZW sur les octets UTF-8 : codes de 9 à 16 bits, dictionnaire remis à zéro (CLEAR) quand il est plein, rangés
// 15 bits par caractère, + 32 (jamais de demi-paire UTF-16 ni de caractère de contrôle). En tête : « LZ1 », la
// longueur en octets (base 36) et « : » ; un texte JSON ne commence jamais par L, readJSON reconnaît les deux.
const PACKED = 'LZ1', CLEAR = 256, FIRST = 257, MAXW = 16, FULL = 1 << MAXW;
export function pack(text) {
  const bytes = new TextEncoder().encode(text), out = [];
  let acc = 0, nbits = 0, width = 9, next = FIRST, dict = new Map();
  const emit = (code) => { // acc garde moins de 31 bits : les opérations binaires suffisent
    acc = (acc << width) | code; nbits += width;
    while (nbits >= 15) { nbits -= 15; out.push(((acc >>> nbits) & 0x7fff) + 32); }
    acc &= (1 << nbits) - 1;
  };
  if (bytes.length) {
    let w = bytes[0];
    for (let i = 1; i < bytes.length; i++) {
      const b = bytes[i], c = dict.get(w * 256 + b);
      if (c !== undefined) { w = c; continue; }
      emit(w);
      if (next === FULL) { emit(CLEAR); dict = new Map(); next = FIRST; width = 9; } else {
        dict.set(w * 256 + b, next++);
        if (next > 1 << width && width < MAXW) width++;
      }
      w = b;
    }
    emit(w);
    if (nbits) out.push(((acc << (15 - nbits)) & 0x7fff) + 32);
  }
  let s = `${PACKED}${bytes.length.toString(36)}:`;
  for (let i = 0; i < out.length; i += 8192) s += String.fromCharCode.apply(null, out.slice(i, i + 8192));
  return s;
}
export function unpack(s) {
  const colon = s.indexOf(':'), total = parseInt(s.slice(PACKED.length, colon), 36), buf = new Uint8Array(total);
  // Entrée du dictionnaire = (préfixe, dernier octet), avec son premier octet et sa longueur : écrite à l'envers.
  const prefix = new Int32Array(FULL), last = new Uint8Array(FULL), head = new Uint8Array(FULL), size = new Int32Array(FULL);
  for (let i = 0; i < 256; i++) { last[i] = i; head[i] = i; size[i] = 1; }
  let acc = 0, nbits = 0, width = 9, next = FIRST, pos = colon + 1, n = 0, prev = -1;
  while (n < total) {
    while (nbits < width) { acc = (acc << 15) | (s.charCodeAt(pos++) - 32); nbits += 15; }
    nbits -= width;
    const code = (acc >>> nbits) & ((1 << width) - 1);
    acc &= (1 << nbits) - 1;
    if (code === CLEAR) { next = FIRST; width = 9; prev = -1; continue; }
    if (prev >= 0) {
      if (next < FULL) { prefix[next] = prev; last[next] = head[code < next ? code : prev]; head[next] = head[prev]; size[next] = size[prev] + 1; next++; }
      if (next >= 1 << width && width < MAXW) width++;
    }
    if (n + size[code] > total) throw new RangeError('LZ1'); // texte abîmé : readJSON rend fallback
    for (let k = n + size[code] - 1, c = code; k >= n; k--, c = prefix[c]) buf[k] = last[c];
    n += size[code];
    prev = code;
  }
  return new TextDecoder().decode(buf);
}

// Écriture ; rend false si le stockage est plein ou bloqué (l'appelant décide s'il prévient le joueur).
export function write(key, value) {
  try { localStorage.setItem(key, String(value)); return true; } catch (e) { console.warn('Stockage impossible', key, e); return false; }
}

export function writeJSON(key, value) {
  let text;
  try { text = JSON.stringify(value); } catch (e) { console.warn('Valeur impossible à enregistrer', key, e); return false; }
  return write(key, text);
}

export function remove(key) {
  try { localStorage.removeItem(key); } catch { /* stockage indisponible */ }
}

// Interrupteur enregistré en « 1 » / « 0 » (scènes, animations…).
export const readFlag = (key, fallback) => { const v = read(key); return v == null ? fallback : v !== '0'; };
export const writeFlag = (key, on) => write(key, on ? '1' : '0');
