// Le pacte des actionnaires (demande du propriétaire, 2026-12-19 : « a stiff organization ... here to make money, not
// hear excuses » ; regard A retenu : la salle du conseil du vote, vue de la place de la compagnie). Pixel art épais,
// 200 × 112, jamais de texte. Le conseil ne sourit pas, n'applaudit pas, ne croise pas les bras (c'est le « contre »
// du vote) et n'a pas de marteau (c'est l'amende du film des sanctions) : il lit, signe, barre, range. Au premier plan,
// de dos, le dirigeant de la compagnie.
// o.variant = { kind, me: { color, logo }, ships (permis), more (contours promis), pick: { row, col } | null }
//  'welcome'  — l'an 1 : le conseil prend place, la caméra passe sur chacun, le président montre la feuille des limites :
//               vos navires dessinés, des contours vides pour ceux qui ne viendront qu'avec une promesse ;
//  'kept'     — tenue : le président lit, hoche la tête une fois, signe ; les contours se remplissent ; le dossier glisse vers vous ;
//  'short'    — courte : silence, un trait rouge sous la rangée, la feuille revient dans le dossier sans changement ;
//  'broken'   — rompue : les navires gagnés barrés en rouge, la feuille rangée, le dossier noué d'un ruban rouge et poussé de côté ;
//  'makegood' — réparer : votre chèque glisse sur la table, le président le prend sans un mot ; deux croix rouges sur trois s'effacent ;
//  'pick'     — le choix : la carte du pacte, quatre sortes sur trois paliers ; la case choisie reçoit le tampon à vos couleurs ;
//  'letter'   — la lettre du conseil : sur votre bureau, l'enveloppe au sceau du conseil, la lettre : l'objectif, l'écart, le prix.
import { W, H, hash, clamp01, ease, R } from './pixel.js';
import { room, sitter, table, chairman, SEATS, shade, emblem } from './votescene.js';

const PAPER = '#f1ead8', PAPER_D = '#d8cfb8', INK = '#1a1a1a', RED = '#c0392b', RED_D = '#4a0e0e', FOLDER = '#23272e', GOLD = '#f2cf4a', GOLD_D = '#c9a24a';
const BOARD = '#1e1e24'; // le noir du conseil, filet d'or (son en-tête, son sceau) : jamais une couleur de compagnie
export const PACT_LENGTH = { welcome: 9, kept: 7, short: 7, broken: 8, makegood: 8, pick: 7, letter: 7 };

// Un navire de la feuille des limites, 6 × 5 : coque aux couleurs de la compagnie, château et cheminée gris à l'arrière.
// state : 'full' | 'ghost' (contour pointillé : à gagner ; dot = sa couleur) | 'fill' (q = 0..1, il se remplit).
function mini(g, x, y, c, state = 'full', q = 1, dot = '#8a8272') {
  if (state !== 'full' && (state === 'ghost' || q < 1)) {
    R(g, x, y, 1, 1, dot); R(g, x + 1, y + 2, 1, 1, dot); R(g, x, y + 3, 1, 1, dot); R(g, x + 2, y + 3, 1, 1, dot); R(g, x + 4, y + 3, 1, 1, dot); R(g, x + 5, y + 3, 1, 1, dot); R(g, x + 2, y + 4, 1, 1, dot); R(g, x + 4, y + 4, 1, 1, dot);
    if (state === 'ghost' || q <= 0) return;
  }
  const w = state === 'fill' ? Math.max(1, Math.round(6 * q)) : 6;
  R(g, x, y + 3, w, 1, c); if (w > 1) R(g, x + 1, y + 4, Math.min(4, w - 1), 1, shade(c, 0.7)); // la coque
  R(g, x, y + 1, 2, 2, '#4a5260'); R(g, x, y, 1, 1, '#4a5260'); // le château, la cheminée
}
// La feuille des limites, 28 × 20 : en-tête aux couleurs de la compagnie, deux rangées de quatre places, des lignes
// tapées. f(i) → état de la place i.
function sheet(g, x, y, co, f) {
  R(g, x, y, 28, 20, PAPER); R(g, x + 27, y, 1, 20, PAPER_D); R(g, x, y + 19, 28, 1, PAPER_D);
  R(g, x, y, 28, 3, co.color); emblem(g, co.logo, 3, x, y, 28, co.color);
  for (let i = 0; i < 8; i++) { const s = f(i); if (s) mini(g, x + 2 + (i % 4) * 6 + (i % 4 > 1 ? 1 : 0), y + 4 + Math.floor(i / 4) * 7, co.color, s[0], s[1]); }
  R(g, x + 2, y + 10, 18, 1, '#b9b2a0'); R(g, x + 2, y + 17, 12, 1, '#b9b2a0');
}
// Le dirigeant de la compagnie, de dos : épaules tombantes, nuque, oreilles, tête ronde. slump : 0..1, il baisse la tête.
function boss(g, x, y, slump = 0) {
  const s = Math.round(slump * 2);
  R(g, x + 2, y + 16, 44, 28, '#1c2230'); R(g, x + 6, y + 13, 36, 3, '#1c2230'); R(g, x + 11, y + 11, 26, 2, '#1c2230'); // les épaules
  R(g, x, y + 20, 2, 24, '#1c2230'); R(g, x + 46, y + 20, 2, 24, '#1c2230'); R(g, x + 23, y + 16, 1, 28, '#141822'); // la couture du dos
  R(g, x + 18, y + 6 + s, 12, 6, '#b07a58'); R(g, x + 17, y + 10 + s, 14, 2, '#ececec'); R(g, x + 19, y + 10 + s, 10, 1, '#1c2230'); // la nuque, le col
  R(g, x + 15, y - 9 + s, 18, 15, '#2a2018'); R(g, x + 16, y - 11 + s, 16, 2, '#2a2018'); R(g, x + 17, y - 12 + s, 12, 1, '#2a2018'); R(g, x + 14, y - 6 + s, 1, 9, '#2a2018'); R(g, x + 33, y - 6 + s, 1, 9, '#2a2018'); // la tête
  R(g, x + 13, y - 2 + s, 2, 4, '#b07a58'); R(g, x + 33, y - 2 + s, 2, 4, '#b07a58'); // les oreilles
  R(g, x + 18, y - 10 + s, 6, 1, '#3a3026'); R(g, x + 16, y - 7 + s, 2, 3, '#3a3026'); // un reflet
}
// Le dossier noir posé sur la table (vue de face) ; ribbon : ruban rouge noué ; x décalé quand on le pousse.
function folder(g, x, open = 0, ribbon = false) {
  R(g, x, 73, 22, 4, FOLDER); R(g, x, 73, 22, 1, '#3a404a'); R(g, x + 1, 76, 20, 1, '#14171c');
  if (open > 0) R(g, x + 2, 72, Math.round(18 * open), 2, PAPER);
  if (ribbon) { R(g, x + 9, 73, 3, 4, RED); R(g, x + 7, 72, 2, 1, RED); R(g, x + 12, 72, 2, 1, RED); }
}
// La scène de base : salle, table, conseil assis, raide, qui vous regarde. look(k) : où regarde chacun.
function base(g, t, o, look = () => 0, seated = () => 1) {
  room(g, { target: o.me, buyer: o.me }, [0, 0]); table(g);
  SEATS.forEach((c, k) => {
    const q = seated(k);
    if (q <= 0) { R(g, c - 7, 46, 14, 26, '#2a1a12'); R(g, c - 6, 45, 12, 1, '#2a1a12'); return; } // le fauteuil vide
    if (q < 1) { g.save(); g.translate(0, -Math.round((1 - ease(q)) * 8)); }
    sitter(g, c, k, 'rest', 0, t, look(k), 0);
    if (q < 1) g.restore();
  });
}
// La présidente du conseil : le corps du président du vote, sa propre tête (carré noir, pas de lunettes,
// lèvres minces, perles) : ni le président du vote, ni le banquier.
function chair(g, t, arms) {
  chairman(g, t, arms, 0);
  R(g, 94, 42, 13, 13, '#1e1a1a'); R(g, 95, 41, 11, 1, '#1e1a1a'); // le carré
  R(g, 96, 45, 9, 9, '#c68a5e'); R(g, 96, 45, 9, 2, '#1e1a1a'); R(g, 96, 47, 1, 1, '#1e1a1a'); // le visage, la frange
  R(g, 97, 48, 2, 1, '#1a1a1a'); R(g, 102, 48, 2, 1, '#1a1a1a'); R(g, 99, 52, 3, 1, '#8a4a3a'); R(g, 100, 50, 1, 1, '#a86f4c'); // les yeux plissés, les lèvres minces
  for (let i = 0; i < 4; i++) R(g, 97 + i * 2, 56, 1, 1, '#f4f0e0'); // les perles
}
// Le plan rapproché (× 2) sur le président et la feuille qu'il tient.
function close(g, fn) { g.save(); g.scale(2, 2); g.translate(-50, -30); fn(); g.restore(); }
function blackCut(g, t, a, b) { const d = Math.min(Math.abs(t - a), Math.abs(t - b)); if (d < 0.12) { g.globalAlpha = 1 - d / 0.12; R(g, 0, 0, W, H, '#000'); g.globalAlpha = 1; } }
// La croix rouge sur un navire de la feuille (q = 0..1 : le premier trait, puis le second), soulignée de sombre pour
// rester lisible sur une coque rouge.
// Un navire repris : il pâlit en contour gris, puis un trait rouge le barre à travers la coque (aussi lisible sur
// une compagnie rouge : le navire barré n'est plus à ses couleurs).
function strike(g, x, y, q) { // le navire pâlit d'abord, puis le trait passe : rouge sur gris, jamais rouge sur rouge
  if (q > 0) { R(g, x, y, 6, 5, PAPER); mini(g, x, y, '#8a8272', 'ghost'); }
  const w = Math.round(8 * clamp01((q - 0.25) / 0.75)); if (w > 0) R(g, x - 1, y + 3, w, 1, RED);
}
// La main au stylo (encre) ou au crayon rouge, posée sur la feuille ; px, py : la pointe.
function pen(g, px, py, red) {
  R(g, px, py - 7, 1, 7, red ? RED : '#1a1a1a'); R(g, px, py - 8, 1, 1, red ? '#f3d0a0' : GOLD_D);
  R(g, px + 1, py - 6, 3, 3, '#e0aa80'); R(g, px + 4, py - 6, 4, 3, '#2b3346');
}

const SHEET_X = 86, SHEET_Y = 54;
function held(g, t, o, f, arms = 'hold') { chair(g, t, arms); folder(g, 89, 1); sheet(g, SHEET_X, SHEET_Y, o.me, f); }
const shipsOf = (o) => ({ n: Math.min(8, o.variant?.ships ?? 4), more: o.variant?.more ?? 2 });

const KINDS = {
  // L'an 1 : le conseil entre, la caméra passe sur chacun, puis la feuille : vos navires, et les contours à gagner.
  welcome(g, t, o) {
    const { n } = shipsOf(o), ghosts = Math.min(8 - n, 3);
    if (t >= 2.4 && t < 5.4) { // la caméra glisse le long de la table, × 2 : chacun, raide, vous regarde
      const q = clamp01((t - 2.4) / 2.8), pan = Math.round(q * q * (3 - 2 * q) * 100);
      g.save(); g.scale(2, 2); g.translate(-pan, -38);
      base(g, t, o); chair(g, t, 'rest'); folder(g, 89);
      g.restore(); blackCut(g, t, 2.4, 5.4); return;
    }
    base(g, t, o, () => 0, (k) => clamp01((t - 0.3 - k * 0.3) / 0.35)); // ils prennent place, l'un après l'autre
    if (t < 5.4) { chair(g, t, 'rest'); folder(g, 89); }
    else { // la feuille : vos navires dessinés, les contours vides clignotent : ceux qui viendront avec une promesse
      const blink = Math.floor((t - 6.2) * 3) % 2 === 0 && t > 6.2;
      held(g, t, o, (i) => (i < n ? ['full'] : i < n + ghosts ? (blink || t < 6.2 ? ['ghost'] : null) : null));
    }
    boss(g, 12, 84); blackCut(g, t, 2.4, 5.4);
  },
  // Tenue : un hochement de tête, la signature ; les contours promis se remplissent ; le dossier glisse vers vous.
  kept(g, t, o) {
    const { n, more } = shipsOf(o), base0 = n - more;
    const nod = t > 1.2 && t < 1.6 ? 1 : 0;
    const zoom = t >= 1.8 && t < 4.6;
    const draw = () => {
      base(g, t, o, () => 0);
      if (t < 4.6) {
        g.save(); g.translate(0, nod); chair(g, t, 'hold'); g.restore();
        const sign = clamp01((t - 2.2) / 1), fillq = clamp01((t - 3.3) / 0.9);
        folder(g, 89, 1); sheet(g, SHEET_X, SHEET_Y, o.me, (i) => (i < base0 ? ['full'] : i < n ? ['fill', clamp01(fillq * more - (i - base0))] : null));
        if (t > 2.2 && t < 3.3) { const px = SHEET_X + 14 + Math.round(sign * 10), py = SHEET_Y + 18 - (Math.floor(sign * 12) % 2); pen(g, px, py, false); }
        if (sign > 0) for (let i = 0; i < Math.round(sign * 10); i++) R(g, SHEET_X + 14 + i, SHEET_Y + 17 - (i % 3 === 1 ? 1 : 0), 1, 1, '#1a2a5a'); // la signature
      } else { chair(g, t, 'rest'); const s = ease(clamp01((t - 4.8) / 0.8)); folder(g, 89 - Math.round(s * 40)); }
    };
    if (zoom) close(g, draw); else { draw(); boss(g, 12, 84); }
    blackCut(g, t, 1.8, 4.6);
  },
  // Courte : silence ; un trait rouge sous la rangée (la rompue, elle, barre les coques) ; la feuille retourne au dossier, rien ne change.
  short(g, t, o) {
    const { n } = shipsOf(o);
    const zoom = t >= 1.4 && t < 4.2;
    const draw = () => {
      base(g, t, o);
      if (t < 4.6) {
        held(g, t, o, (i) => (i < n ? ['full'] : i < n + 1 ? ['ghost'] : null));
        const u = clamp01((t - 2) / 1.2), w = Math.round(u * 24);
        if (w > 0) { R(g, SHEET_X + 2, SHEET_Y + 9 + (n > 4 ? 7 : 0), w, 1, RED); R(g, SHEET_X + 2, SHEET_Y + 10 + (n > 4 ? 7 : 0), w, 1, RED_D); }
        if (t > 2 && t < 3.3) pen(g, SHEET_X + 2 + w, SHEET_Y + 9 + (n > 4 ? 7 : 0), true);
      } else { chair(g, t, 'rest'); const q = clamp01((t - 4.6) / 0.3); folder(g, 89, 1 - q); }
    };
    if (zoom) close(g, draw); else { draw(); boss(g, 12, 84, clamp01((t - 4.6) / 0.5) * 0.5); }
    blackCut(g, t, 1.4, 4.2);
  },
  // Rompue : les navires gagnés barrés en rouge un à un ; la feuille au dossier ; le ruban rouge ; le dossier poussé de côté.
  broken(g, t, o) {
    const { n, more } = shipsOf(o), base0 = n - more;
    const zoom = t >= 1.4 && t < 4.4;
    const draw = () => {
      base(g, t, o);
      const cross = clamp01((t - 2) / 1.8) * more;
      if (t < 4.6) {
        held(g, t, o, (i) => (i < n ? ['full'] : null));
        for (let j = 0; j < more; j++) { const q = clamp01(cross - j); if (q <= 0) continue; const i = base0 + j, x = SHEET_X + 2 + (i % 4) * 6 + (i % 4 > 1 ? 1 : 0), y = SHEET_Y + 4 + Math.floor(i / 4) * 7; strike(g, x, y, q); }
        if (t > 2 && t < 3.8) { const j = Math.min(more - 1, Math.floor(cross)), q = cross - j, i = base0 + j; pen(g, SHEET_X + 1 + (i % 4) * 6 + Math.round(8 * q), SHEET_Y + 7 + Math.floor(i / 4) * 7, true); }
      } else {
        chair(g, t, 'rest');
        const tie = t > 5, slide = ease(clamp01((t - 5.8) / 0.7));
        folder(g, 89 - Math.round(slide * 34), t < 5 ? 1 - clamp01((t - 4.6) / 0.3) : 0, tie);
      }
    };
    if (zoom) close(g, draw); else { draw(); boss(g, 12, 84, clamp01((t - 5.8) / 0.6)); }
    blackCut(g, t, 1.4, 4.4);
  },
  // Réparer : votre chèque glisse sur la table, le président le prend sans un mot ; la rupture redevient un trait.
  makegood(g, t, o) {
    const { n, more } = shipsOf(o), base0 = n - more;
    const zoom = t >= 4.4 && t < 7.2;
    const draw = () => {
      base(g, t, o);
      const take = clamp01((t - 3) / 0.6);
      folder(g, 89, 1);
      chair(g, t, t > 3 ? 'hold' : 'rest');
      if (t < 3) { // le chèque, vert pâle à vos couleurs, poussé du bout des doigts sur le plateau
        const s = ease(clamp01((t - 0.8) / 1.4)), x = Math.round(40 + s * 52);
        R(g, x, 74, 14, 3, '#dcebd8'); R(g, x, 74, 14, 1, o.me.color); R(g, x + 9, 75, 3, 1, '#2a5a3a');
        if (t < 2.4) { R(g, x - 8, 75, 8, 3, '#e0aa80'); R(g, x - 16, 76, 9, 4, '#1c2230'); }
      }
      if (t >= 3 && t < 4.2) { const y = Math.round(74 - take * 10); R(g, 93, y, 14, 3, '#dcebd8'); R(g, 93, y, 14, 1, o.me.color); }
      if (t >= 4.2) { // la feuille : les croix s'effacent, il reste un trait rouge
        const fade = clamp01((t - 5.2) / 1);
        sheet(g, SHEET_X, SHEET_Y, o.me, (i) => (i < n ? ['full'] : null));
        g.globalAlpha = 1 - fade;
        for (let j = 0; j < more; j++) { const i = base0 + j, x = SHEET_X + 2 + (i % 4) * 6 + (i % 4 > 1 ? 1 : 0), y = SHEET_Y + 4 + Math.floor(i / 4) * 7; strike(g, x, y, 1); }
        g.globalAlpha = 1;
        if (fade > 0) { R(g, SHEET_X + 2, SHEET_Y + 9 + (n > 4 ? 7 : 0), Math.round(24 * fade), 1, RED); R(g, SHEET_X + 2, SHEET_Y + 10 + (n > 4 ? 7 : 0), Math.round(24 * fade), 1, RED_D); }
      }
    };
    if (zoom) close(g, draw); else { draw(); boss(g, 12, 84); }
    blackCut(g, t, 4.4, 7.2);
  },
  // Le choix : la carte du pacte (quatre sortes en rangées, trois paliers en colonnes) ; le tampon à vos couleurs.
  pick(g, t, o) {
    const p = o.variant?.pick === undefined ? { row: 1, col: 1 } : o.variant.pick;
    const zoom = t >= 1 && t < 5.4;
    const draw = () => {
      base(g, t, o);
      if (t < 5.4) {
        chair(g, t, 'hold');
        const x = 84, y = 55;
        R(g, x, y, 32, 22, PAPER); R(g, x + 31, y, 1, 22, PAPER_D); R(g, x, y, 32, 3, BOARD); R(g, x, y + 3, 32, 1, GOLD_D);
        const icon = [ // les quatre sortes : le bénéfice (barres qui montent), le respect (une pierre d'or taillée), le dividende (des pièces), les honneurs (une médaille)
          (ix, iy) => { R(g, ix, iy + 2, 1, 1, '#3a7a4a'); R(g, ix + 1, iy + 1, 1, 2, '#3a7a4a'); R(g, ix + 2, iy, 1, 3, '#3a7a4a'); }, // trois rangs : une ligne de papier avant la pierre
          (ix, iy) => { R(g, ix, iy, 3, 1, GOLD); R(g, ix, iy, 1, 1, '#fff2b0'); R(g, ix - 1, iy + 1, 5, 1, GOLD); R(g, ix, iy + 2, 3, 1, GOLD_D); R(g, ix + 1, iy + 3, 1, 1, GOLD_D); },
          (ix, iy) => { R(g, ix, iy + 2, 3, 2, GOLD_D); R(g, ix, iy + 1, 3, 1, GOLD); R(g, ix, iy + 3, 3, 1, '#a88030'); },
          (ix, iy) => { R(g, ix + 1, iy, 1, 2, '#2c6fbb'); R(g, ix, iy + 2, 3, 2, GOLD); },
        ];
        for (let r = 0; r < 4; r++) {
          icon[r](x + 2, y + 5 + r * 4.25);
          for (let c = 0; c < 3; c++) { const cx = x + 8 + c * 8, cy = y + 5 + r * 4.25; R(g, cx, cy, 7, 4, '#e6dfcc'); for (let k = 0; k <= c; k++) R(g, cx + 1 + k * 2, cy + 1, 1, 2, '#8a8272'); }
        }
        if (p && t > 3) { // le tampon descend sur la case choisie, à vos couleurs
          const q = clamp01((t - 3) / 0.25), cx = x + 8 + p.col * 8, cy = y + 5 + p.row * 4.25;
          if (q >= 1) { R(g, cx - 1, cy - 1, 9, 6, o.me.color); R(g, cx, cy, 7, 4, shade(o.me.color, 1.25)); for (let k = 0; k <= p.col; k++) R(g, cx + 1 + k * 2, cy + 1, 1, 2, '#ffffff'); }
          if (t < 3.8) { const sy = Math.round(cy - 14 + 13 * q - (t > 3.3 ? (t - 3.3) * 30 : 0)); R(g, cx - 1, sy, 9, 3, '#3a2014'); R(g, cx + 2, sy - 6, 3, 6, '#6b3a1c'); }
        }
      } else { chair(g, t, 'rest'); const s = ease(clamp01((t - 5.6) / 0.6)); folder(g, 89 - Math.round(s * 40)); }
    };
    if (zoom) close(g, draw); else { draw(); boss(g, 12, 84); }
    blackCut(g, t, 1, 5.4);
  },
  // La lettre du conseil, sur le bureau de la compagnie (vue d'en haut) : l'enveloppe au sceau vert bouteille, puis la
  // lettre : l'en-tête du conseil, des lignes tapées, la barre de progrès arrêtée avant la marque (l'écart en rouge),
  // la rangée de navires dont le dernier, en pointillé rouge, est le prix d'un échec ; la signature à l'encre.
  letter(g, t, o) {
    const { n } = shipsOf(o);
    R(g, 0, 0, W, H, '#6b4026'); for (let y = 0; y < H; y += 3) for (let x = 0; x < W; x++) if (hash(x >> 3, y + (x >> 5)) % 7 === 0) R(g, x, y, 1, 1, '#5b3420');
    for (let i = 0; i < 26; i++) { R(g, 14 + i, 40 - i, 3, 3, i < 4 ? GOLD : '#1a1a1a'); } R(g, 12, 42, 2, 2, GOLD_D); R(g, 26, 29, 2, 2, GOLD_D); // le stylo plume, couché en biais
    for (let j = 0; j < 14; j++) { const w = Math.round(Math.sqrt(49 - (j - 7) * (j - 7)) * 2); R(g, 165 - w / 2, 76 + j, w, 1, j < 3 ? '#4a5a6a' : '#1e2a3a'); } R(g, 161, 81, 8, 4, '#0e1420'); R(g, 160, 78, 3, 2, 'rgba(255,255,255,0.4)'); // l'encrier
    const out = ease(clamp01((t - 0.6) / 1.2));
    const ly = Math.round(66 - out * 60), lx = 44;
    const lh = Math.min(58, 104 - ly); R(g, lx, ly, 62, lh, PAPER); R(g, lx + 61, ly, 1, lh, PAPER_D);
    R(g, lx, ly, 62, 7, BOARD); R(g, lx, ly + 7, 62, 1, GOLD_D); R(g, lx + 28, ly + 1, 6, 5, GOLD_D); R(g, lx + 30, ly + 2, 2, 3, BOARD); // l'en-tête du conseil
    const envelope = () => {
    R(g, 40, 64, 70, 40, '#e6dcc4'); R(g, 40, 64, 70, 1, '#cfc4a8'); for (let i = 0; i < 35; i++) { R(g, 40 + i, 64 + Math.round(i * 0.45), 1, 1, '#cfc4a8'); R(g, 109 - i, 64 + Math.round(i * 0.45), 1, 1, '#cfc4a8'); } // l'enveloppe
    if (t < 0.9) { R(g, 71, 76, 8, 8, BOARD); R(g, 73, 78, 4, 4, GOLD_D); }
    };
    envelope();
    const typed = clamp01((t - 1.8) / 2.4);
    const lines = [36, 48, 30, 42];
    lines.forEach((w, i) => { const v = clamp01(typed * 6 - i); if (v > 0) R(g, lx + 6, ly + 12 + i * 4, Math.round(w * v), 1, '#5a5a5a'); });
    if (typed > 0.66) { // la barre de progrès et la marque promise ; l'écart en rouge
      R(g, lx + 6, ly + 31, 50, 5, '#ddd5c2'); R(g, lx + 6, ly + 31, 28, 5, '#5a7a9a'); for (let y = 29; y < 38; y += 2) R(g, lx + 44, ly + y, 1, 1, INK);
      if (typed >= 1) R(g, lx + 34, ly + 37, 10, 1, RED);
    }
    if (typed >= 1) { // vos navires ; le dernier, en pointillé rouge : ce qu'un échec coûtera
      for (let i = 0; i < n; i++) mini(g, lx + 6 + i * 8, ly + 42, o.me.color, i < n - 1 || Math.floor(t * 3) % 2 ? 'full' : 'ghost', 1, RED);
      for (let i = 0; i < 12; i++) R(g, lx + 40 + i, ly + 54 - (i % 3 === 1 ? 1 : 0), 1, 1, '#1a2a5a'); // la signature
    }
  },
};

export function paintPact(g, t, o) {
  const v = o.variant || {}, kind = KINDS[v.kind] ? v.kind : 'welcome';
  const me = { color: v.me?.color || o.color || '#2f8f2a', logo: v.me?.logo || 'ancre' };
  KINDS[kind](g, Math.min(t, PACT_LENGTH[kind]), { ...o, me, variant: v });
}
