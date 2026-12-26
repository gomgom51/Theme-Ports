// Série 2 : risques, police, armes, affaires noires ; puis affaires, personnes, équipement, médias.
import { K, C, S, shape, rect, circ, sparkle } from './icons.mjs';

const BONE = ['#c9bfa6', '#f1ead6', '#ffffff'];
const SILVER = ['#8a959b', '#b4bdc2', '#f1f4f5']; // l'argent des étoiles des gangs (STAR_COL de ui/mafiastar.js)
const MAFIA_EDGE = '#5b3a8c'; // le violet de la Mafia
const YEL = ['#c48f25', '#f2c230', '#fbe38a'];
const GULL = ['#7d8a93', '#a9b5bc', '#d3dadd']; // gris perle du dos d'un goéland
const rot = (a, cx, cy, body) => `<g transform="rotate(${a} ${cx} ${cy})">${body}</g>`;
// Os : trait épais encré, bouts arrondis en double bosse.
const bone = (x1, y1, x2, y2) => {
  const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), nx = -dy / L * 3.2, ny = dx / L * 3.2, ux = dx / L * 2, uy = dy / L * 2;
  const knobs = [[x1 - ux, y1 - uy], [x2 + ux, y2 + uy]].flatMap(([x, y]) => [[x + nx, y + ny], [x - nx, y - ny]]);
  const k = (col, r) => knobs.map(([x, y]) => `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${r}" fill="${col}"/>`).join('');
  return `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${K}" stroke-width="9" stroke-linecap="round"/>` + k(K, 5.1) +
    `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${BONE[1]}" stroke-width="4" stroke-linecap="round"/>` + k(BONE[1], 2.9);
};
const SKULL = 'M32 8C21 8 15 16 15 25C15 31 18 35 22 37V44Q22 47 25 47H39Q42 47 42 44V37C46 35 49 31 49 25C49 16 43 8 32 8Z';
const skullFace = () => `<ellipse cx="25" cy="26" rx="4.8" ry="5.2" fill="${K}"/><ellipse cx="39" cy="26" rx="4.8" ry="5.2" fill="${K}"/>` +
  `<path d="M32 31.5L29.6 36H34.4Z" fill="${K}" stroke="${K}" stroke-width="1.2" stroke-linejoin="round"/>` +
  `<path d="M28 41V47M32 41V47M36 41V47" stroke="${K}" stroke-width="2"/>`;
// Étincelle de mèche : étoile orange à cœur jaune.
const spark = (x, y, r) => {
  const pts = (rr, rin) => Array.from({ length: 16 }, (_, i) => { const a = i * Math.PI / 8, q = i % 2 ? rin : rr; return `${(x + q * Math.cos(a)).toFixed(2)} ${(y + q * Math.sin(a)).toFixed(2)}`; }).join('L');
  return `<path d="M${pts(r, r * 0.45)}Z" fill="${C.orange[1]}" ${S(2)}/><path d="M${pts(r * 0.55, r * 0.25)}Z" fill="#fbe38a"/>`;
};

// Les deux outils du QG stratégique (choix du propriétaire, 2026-12-26), lisibles à 16 px.
// Un port sans gang : l'homme au chapeau de la Mafia, barré comme sur l'enseigne des chasseurs de fantômes (« Keep gold for the color,
// but the circling and the diagonal should be enough ») : le manteau passe sous la barre, la tête et le chapeau par-dessus.
const gangOut = () => {
  const at = (b) => `<g transform="translate(39 25) scale(0.76) translate(-32 -28)">${b}</g>`, q = 26 * Math.SQRT1_2, [a, b] = [32 - q, 32 + q].map((v) => v.toFixed(1));
  const sign = (c, w) => `<circle cx="32" cy="32" r="26" fill="none" stroke="${c}" stroke-width="${w}"/><path d="M${a} ${a}L${b} ${b}" stroke="${c}" stroke-width="${w}"/>`;
  const coat = shape('M4 66Q8 43 32 42Q56 43 60 66Z', C.oil) + shape('M25 42.5L32 55L39 42.5Z', C.white, { w: 2.2 }) + shape('M30.2 45.5H33.8L34.8 53L32 56.5L29.2 53Z', C.red, { w: 1.6 });
  const face = shape(circ(32, 31, 11.5), ['#b97a52', '#e2a878', '#f3c9a0'], { shade: 'M33 19H46V46H33Z' }) + `<path d="M21 30.5H43" stroke="${K}" stroke-width="2.2"/>` +
    shape(rect(21.8, 28, 9.2, 6.6, 2.6), C.oil, { w: 1.4 }) + shape(rect(33, 28, 9.2, 6.6, 2.6), C.oil, { w: 1.4 });
  const felt = shape('M18.5 21Q18 4 27 4.5Q30 5 32 7Q34 5 37 4.5Q46 4 45.5 21Z', C.oil, { light: 'M23 19Q22.5 10 27 8.5Q25.5 13 26.5 19Z' }) +
    shape(rect(19, 15.5, 26, 5.4, 0.5), C.steel, { w: 1.8 }) + shape(rect(8, 20.5, 48, 6.2, 3.1), C.oil);
  return `<clipPath id="gangout"><circle cx="32" cy="32" r="27"/></clipPath><circle cx="32" cy="32" r="26" fill="${C.white[1]}"/><g clip-path="url(#gangout)">${at(coat)}</g>` +
    sign(K, 11) + sign(C.brass[1], 6.6) + `<path d="M9.2 25Q12.5 16 20 11" fill="none" stroke="${C.brass[2]}" stroke-width="2" stroke-linecap="round"/>` + at(face + felt);
};
// Les coups de la famille : l'anneau au loup du film de la quatrième étoile en Russie (ui/bigmarks.js), argent, yeux de glace, simplifié.
const wolfRing = () => {
  const SIL = ['#7d8995', '#b9c3cd', '#f4f7fa'], hoop = (c, w) => `<ellipse cx="32" cy="43.6" rx="17.5" ry="13.6" fill="none" stroke="${c}" stroke-width="${w}"/>`;
  const line = (pts) => `M${pts.map((p) => p.join(' ')).join('L')}Z`, both = (pts, f) => `<path d="${line(pts)}${line(pts.map(([x, y]) => [64 - x, y]))}" fill="${f}"/>`;
  const head = line([[32, 15], [23, 12], [11, 0], [8, 17], [10, 26], [2, 36], [11, 38], [8, 47], [18, 48], [32, 62], [46, 48], [56, 47], [53, 38], [62, 36], [54, 26], [56, 17], [53, 0], [41, 12]]);
  return hoop(K, 12.2) + hoop(SIL[1], 6.6) + `<path d="M16.95 50.67A17.5 13.6 0 0 0 47.05 50.67" fill="none" stroke="${SIL[0]}" stroke-width="2.8" stroke-linecap="round"/>` +
    `<g transform="translate(32 25) scale(0.7) translate(-32 -31)"><path d="${head}" fill="${SIL[1]}" ${S(8.3)}/><path d="${head}" fill="${SIL[1]}"/>` +
    both([[11, 0], [8, 17], [10, 26], [2, 36], [11, 38], [8, 47], [18, 48], [22, 52], [22, 44], [15, 32], [18, 18]], SIL[0]) + both([[13.5, 7], [12.6, 18], [21, 18], [20.6, 14]], K) +
    both([[32, 18], [25.6, 24], [27, 36], [23, 45], [32, 47]], SIL[2]) + both([[21, 52], [15, 40], [19, 50]], SIL[2]) +
    both([[30, 33], [11.6, 23], [15, 33], [23, 38]], K) + both([[26.6, 32.6], [16, 26.6], [18.4, 31.6], [23, 34.8]], '#5fd0ff') +
    `<path d="M23 43H41L36 51L32 53.4L28 51Z" fill="${K}"/><path d="M32 50V57M24.6 53.6L32 58.6L39.4 53.6" fill="none" ${S(3)}/></g>`;
};

export const MORE = {
  gang_chasse: gangOut,
  anneau_loup: wolfRing,
  pirates: () => bone(12, 35, 52, 54) + bone(52, 35, 12, 54) +
    shape(SKULL, BONE, { shade: 'M36 4H54V50H36Z', light: 'M19 24C19 17 23 12 29 11C24 15 22 19 22 25Z' }) + skullFace(),
  infamie: () => `<g transform="translate(32 34) scale(1.12) translate(-32 -28)">` +
    shape(SKULL, ['#9a92a8', '#d9d3e0', '#f4f1f7'], { shade: 'M36 4H54V50H36Z', light: 'M19 24C19 17 23 12 29 11C24 15 22 19 22 25Z' }) + skullFace() +
    `<path d="M33 8.5L30.5 14L34 17L31 21" fill="none" stroke="${K}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/></g>`,
  interdit: () => shape(circ(32, 32, 26), C.red, { shade: 'M32 -2L66 32L32 66Z', light: 'M12 24Q16 12 28 9Q18 16 16 27Z' }) +
    shape(rect(14, 27, 36, 10, 2.5), C.white, { w: 2.6 }),
  refus: () => `<circle cx="32" cy="32" r="22" fill="none" stroke="${K}" stroke-width="12"/><path d="M16.4 47.6L47.6 16.4" stroke="${K}" stroke-width="12"/>` +
    `<circle cx="32" cy="32" r="22" fill="none" stroke="${C.red[1]}" stroke-width="6"/><path d="M16.4 47.6L47.6 16.4" stroke="${C.red[1]}" stroke-width="6"/>` +
    `<path d="M14.5 26Q18 16 27 12.5" fill="none" stroke="${C.red[2]}" stroke-width="2.2" stroke-linecap="round"/>`,
  toxique: () => {
    const at = (a, d) => [32 + d * Math.cos(a * Math.PI / 180), 33 + d * Math.sin(a * Math.PI / 180)];
    const lobes = [-90, 30, 150];
    return shape(circ(32, 33, 27), YEL, { shade: 'M32 0L66 33L32 66Z', light: 'M11 26Q15 13 28 9.5Q17 17 15 28Z' }) +
      lobes.map((a) => { const [x, y] = at(a, 10); return `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="9.4" fill="${K}"/>`; }).join('') +
      lobes.map((a) => { const [x, y] = at(a, 15.5); return `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="6.6" fill="${YEL[1]}"/>`; }).join('') +
      `<circle cx="32" cy="33" r="4.2" fill="${YEL[1]}" stroke="${K}" stroke-width="2.6"/>` +
      lobes.map((a) => { const [x, y] = at(a + 60, 7.5); return `<path d="M32 33L${x.toFixed(2)} ${y.toFixed(2)}" stroke="${YEL[1]}" stroke-width="2.2"/>`; }).join('');
  },
  // Goéland mazouté (marée noire, ville fermée aux pétroliers sans coque renforcée : idée du propriétaire) : un goéland
  // blanc, les pattes dans une flaque de pétrole qui lui tache le ventre.
  goeland: () => shape('M5 54Q5 47.5 31 47.5Q58 47.5 58 54Q58 60.5 31 60.5Q5 60.5 5 54Z', C.oil, { light: 'M12 52Q20 50 32 50.2Q22 51.6 14 53.6Z' }) +
    `<path d="M27 42L26 52M35 42L36 52" stroke="${K}" stroke-width="5" stroke-linecap="round"/>` +
    `<path d="M27 42L26 51M35 42L36 51" stroke="${C.orange[2]}" stroke-width="2.2" stroke-linecap="round"/>` +
    shape('M4 26L17 27Q25 22.5 35 23.5Q47 25 47 34Q46 43 34 44Q21 45 15 37Q9 32 4 26Z', C.white, { shade: 'M20 40Q32 45 46 34V46H18Z' }) +
    shape('M13 29Q23 24 33 27Q38 33 29.5 37.5Q20 38.5 13 29Z', GULL, { light: 'M18 29Q24 26.5 30 27.5Q24 28 19 30.5Z' }) +
    `<path d="M4 26L12 27.5L9.5 31.5Z" fill="${K}" ${S(2)}/>` +
    shape('M19 39Q27 45.5 36 43.6Q42 42 45.5 37.5Q43 46 33 47Q24 47 19 39Z', C.oil, {}) +
    shape(circ(44, 18, 8.6), C.white, { shade: 'M44 14L56 10V30H44Z' }) +
    shape('M51.5 15.5L61 18.6L51.5 21.6Z', YEL, { w: 2.4 }) +
    `<circle cx="46" cy="16.4" r="1.9" fill="${K}"/>`,
  police: () => `<path d="M32 20V13" stroke="${K}" stroke-width="3"/>` +
    `<path d="M23 11L19 7M41 11L45 7M32 7V3" stroke="${C.blue[1]}" stroke-width="2.4" stroke-linecap="round"/>` +
    shape(rect(27.5, 9, 9, 6, 2.5), C.blue, { light: rect(29, 10, 3, 2) }) +
    shape(rect(20, 22, 24, 14, 2), C.white, { shade: rect(36, 20, 10, 18) }) +
    `<path d="M24 27H40" stroke="${C.navy[1]}" stroke-width="3.6" stroke-linecap="round"/>` +
    shape('M5 36H59L53 51Q52 53 50 53H13Q11 53 10 51Z', C.white, { shade: 'M0 45H64V60H0Z', light: 'M8 37.5H40V39H8Z' }) +
    `<path d="M7.6 44H56.4" stroke="${K}" stroke-width="2"/>` +
    shape('M33 36.5H39.5L35.5 52.5H29Z', C.red, {}) + shape('M41.5 36.5H44.5L40.5 52.5H37.5Z', C.blue, { w: 2 }),
  alarme: () => `<g stroke-linecap="round"><path d="M10 22L5 18M54 22L59 18M17 10L14 5M47 10L50 5M32 5V1" stroke="${K}" stroke-width="5.2"/>` +
    `<path d="M10 22L5 18M54 22L59 18M17 10L14 5M47 10L50 5M32 5V1" stroke="${YEL[1]}" stroke-width="2.2"/></g>` +
    shape('M17 46V33C17 23 23.5 15 32 15C40.5 15 47 23 47 33V46Z', C.red, { shade: 'M33 12H50V48H33Z', light: 'M22 32C22 25 25 21 29 19.5C26.5 24 26 28 26 34V43H22Z' }) +
    shape(rect(12, 45, 40, 10, 2.5), C.steel, { shade: rect(32, 43, 22, 14) }),
  gardes: () => rot(-28, 32, 33,
    shape('M3 29L19 27V40L5 42Q3 42 3 40Z', C.wood, { shade: 'M0 36H20V44H0Z' }) +
    shape('M22 37H27L25 46H20Z', C.wood, {}) + shape('M31 36H37.5L36 47H31Z', C.oil, { light: rect(32, 37, 1.6, 8) }) +
    shape(rect(18, 26.5, 24, 10, 2), C.oil, { light: rect(20, 28, 18, 1.8) }) +
    shape(rect(41, 28.5, 20, 4.6, 1), C.steel, { shade: rect(40, 31, 22, 3) }) + shape(rect(26, 22.5, 9, 4, 1), C.oil, { w: 2 })),
  combat: () => {
    const sabre = () => shape('M29.5 5Q37.5 18 36 40H28.5Q30.5 24 29.5 5Z', C.steel, { shade: 'M32.6 0H40V42H32.6Z', light: 'M30.8 10Q32.3 18 32 32H31Q31.3 20 30.8 10Z', w: 2.6 }) +
      shape(rect(23, 39.5, 18, 4.6, 2.3), C.brass, { w: 2.6 }) + shape(rect(29.4, 44, 5.2, 10, 1.6), C.wood, { w: 2.6 }) + shape(circ(32, 56.5, 2.6), C.brass, { w: 2.4 });
    return rot(-38, 32, 33, sabre()) + rot(38, 32, 33, sabre());
  },
  defense: () => shape('M32 5L54 12.5V30C54 45 44 54 32 59C20 54 10 45 10 30V12.5Z', C.blue, { shade: 'M32 0H60V62H32Z', light: 'M14 16L30 10.5V14L17 18.5V30Q17 36 19 40Q14 36 14 30Z' }) +
    shape('M18 25L32 34L46 25V33L32 42L18 33Z', C.brass, { shade: 'M32 20H50V44H32Z' }),
  bombe: () => `<path d="M42 19Q47 9 55 11" fill="none" stroke="${K}" stroke-width="5" stroke-linecap="round"/><path d="M42 19Q47 9 55 11" fill="none" stroke="${C.card[1]}" stroke-width="2" stroke-linecap="round"/>` +
    rot(45, 41, 21, shape(rect(35.5, 17, 11, 8, 1.5), C.steel, {})) +
    shape(circ(28, 38, 19), C.oil, { shade: 'M30 14Q52 24 46 46Q38 60 22 56L60 64V14Z', light: 'M15 33Q16 25 24 22Q20 28 19 36Z' }) + spark(55.5, 10.5, 6.5),
  sabotage: () => rot(28, 30, 36,
    shape(rect(21, 16, 18, 42, 4), C.red, { shade: rect(31, 12, 12, 50), light: rect(24, 20, 3, 34) }) +
    shape(rect(19.5, 23, 21, 5, 1), C.card, { w: 2.4 }) + shape(rect(19.5, 46, 21, 5, 1), C.card, { w: 2.4 }) +
    `<path d="M30 16Q30 9 35 6" fill="none" stroke="${K}" stroke-width="4.6" stroke-linecap="round"/><path d="M30 16Q30 9 35 6" fill="none" stroke="${C.card[1]}" stroke-width="1.8" stroke-linecap="round"/>`) +
    spark(41.5, 6.8, 6),
  drogue: () => rot(-38, 32, 32,
    shape('M32 23H18Q9 23 9 32Q9 41 18 41H32Z', C.red, { shade: 'M0 34H34V44H0Z', light: 'M14 26.5Q12 28 12.4 31H30V26Z' }) +
    shape('M32 23H46Q55 23 55 32Q55 41 46 41H32Z', C.white, { shade: 'M30 34H58V44H30Z' })),
  // L'étoile d'un gang (sim/mafia.js, ui/mafiastar.js) : argent, contour violet de la Mafia, comme sur les panneaux ;
  // jamais l'étoile d'or de la réputation (★). Le niveau suit en texte (« ✮3 »).
  etoile_mafia: () => {
    const d = 'M32 4L39.6 21.6L58.6 23.3L44.2 35.9L48.5 54.6L32 44.8L15.5 54.6L19.8 35.9L5.4 23.3L24.4 21.6Z';
    return `<clipPath id="gm1"><path d="${d}"/></clipPath><path d="${d}" fill="${SILVER[1]}"/>` +
      `<path d="M32 30L58.6 23.3L48.5 54.6L32 44.8Z" fill="${SILVER[0]}" clip-path="url(#gm1)"/>` +
      `<path d="M32 9L27 22.5L12 24L22 25L32 12Z" fill="${SILVER[2]}" clip-path="url(#gm1)"/>` +
      `<path d="${d}" fill="none" stroke="${MAFIA_EDGE}" stroke-width="4.4" stroke-linejoin="round"/>`;
  },
  // L'enveloppe d'un service à la Mafia (sim/mafia.js FAVOURS) : papier kraft, un billet qui dépasse, cachet de cire violet.
  enveloppe: () => shape(rect(14, 8, 30, 22, 2), C.green, { shade: rect(36, 6, 10, 26), light: rect(17, 11, 10, 3) }) +
    `<path d="M20 15H38M20 20H32" stroke="${C.green[0]}" stroke-width="2" stroke-linecap="round"/>` +
    shape(rect(6, 20, 52, 34, 3), C.card, { shade: 'M58 20V54H6Z', light: rect(9, 23, 12, 3) }) +
    `<path d="M7 22L32 40L57 22" fill="none" ${S(3)}/>` +
    shape(circ(32, 40, 6.5), [MAFIA_EDGE, '#7b4fb0', '#a985d6'], { shade: 'M38 36L38 48L26 48Z', light: circ(30, 38, 2) }),
  // La loi du silence (sim/family.js) : une parole barrée du violet de la Mafia. Elle remplace le visage au doigt sur la bouche, retiré de tout
  // le jeu (demande du propriétaire, 2026-12-26 : « ugly and hardly readable when shrinked »).
  silence: () => shape('M8 9H56Q60 9 60 13V40Q60 44 56 44H31L19 57V44H8Q4 44 4 40V13Q4 9 8 9Z', C.white, { shade: 'M4 36H64V60H4Z' }) +
    `<path d="M22 17L42 36M42 17L22 36" stroke="${K}" stroke-width="10.5" stroke-linecap="round"/><path d="M22 17L42 36M42 17L22 36" stroke="#7b4fb0" stroke-width="5.4" stroke-linecap="round"/>`,
};

const SKIN = ['#b97a52', '#e2a878', '#f3c9a0'];
const STONE = ['#a99b7c', '#ddd2b6', '#f3ecd9'];
const RAT_GREY = ['#5f676d', '#9aa3a8', '#c9d0d3'];
const RAT_PINK = ['#b5636d', '#e8939b', '#f6c3c6'];
const columns = (xs, y, h) => xs.map((x) => shape(rect(x, y, 6, h, 0.5), STONE, { shade: rect(x + 3.2, y - 2, 4, h + 4), w: 2.4 })).join('');
const star4 = (x, y, r, col) => `<path d="M${x} ${y - r}Q${x + r * 0.22} ${y - r * 0.22} ${x + r} ${y}Q${x + r * 0.22} ${y + r * 0.22} ${x} ${y + r}Q${x - r * 0.22} ${y + r * 0.22} ${x - r} ${y}Q${x - r * 0.22} ${y - r * 0.22} ${x} ${y - r}Z" fill="${col}" ${S(2.4)}/>`;
const star5 = (cx, cy, R, r) => 'M' + Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r : R; return `${(cx + q * Math.cos(a)).toFixed(2)} ${(cy + q * Math.sin(a)).toFixed(2)}`; }).join('L') + 'Z';

Object.assign(MORE, {
  banque: () => shape('M5 22L32 7L59 22Z', STONE, { shade: 'M32 0H62V24H32Z' }) + shape(circ(32, 17, 4), C.brass, { w: 2.2 }) +
    shape(rect(8, 22, 48, 6, 1), STONE, { shade: rect(32, 20, 26, 10), w: 2.6 }) + columns([12, 23, 35, 46], 28, 19) +
    shape(rect(7, 47, 50, 5, 1), STONE, { shade: rect(32, 45, 26, 9), w: 2.6 }) + shape(rect(3, 52, 58, 6, 1.5), STONE, { shade: rect(32, 50, 30, 10), w: 2.6 }),
  autorites: () => `<path d="M32 9V2" stroke="${K}" stroke-width="2.6"/>` + shape('M33 2H43L40 5L43 8H33Z', C.red, { w: 2 }) +
    shape('M18 23Q18 9 32 9Q46 9 46 23Z', C.teal, { shade: 'M33 6H48V25H33Z', light: 'M22 21Q22 14 28 12Q25 16 25.5 21Z' }) +
    shape(rect(9, 23, 46, 6, 1), STONE, { shade: rect(32, 21, 25, 10), w: 2.6 }) + columns([13, 23.5, 34.5, 45], 29, 18) +
    shape(rect(7, 47, 50, 5, 1), STONE, { shade: rect(32, 45, 26, 9), w: 2.6 }) + shape(rect(3, 52, 58, 6, 1.5), STONE, { shade: rect(32, 50, 30, 10), w: 2.6 }),
  credit: () => shape(rect(5, 14, 54, 36, 5), C.blue, { shade: 'M36 10L62 10V54H22Z', light: rect(9, 18, 3, 26) }) +
    `<path d="M5.5 23H58.5" stroke="${K}" stroke-width="6"/>` + shape(rect(11, 31, 12, 9, 2), C.brass, { w: 2.2 }) +
    `<path d="M11 35.5H23M17 31V40" stroke="${C.brass[0]}" stroke-width="1.2"/><path d="M30 43H50" stroke="${C.blue[2]}" stroke-width="2.6" stroke-linecap="round"/>`,
  argent: () => shape('M23 22Q11 32 11 44Q11 58 32 58Q53 58 53 44Q53 32 41 22Z', C.card, { shade: 'M34 20Q50 30 54 46Q52 60 32 60L64 64V20Z', light: 'M16 44Q16 34 24 27Q20 35 20 44Z' }) +
    shape('M22 9L27 13L32 8L37 13L42 9L40 21H24Z', C.card, { shade: 'M32 6H44V22H32Z' }) + shape(rect(21, 19.5, 22, 5, 2.5), C.wood, { w: 2.4 }) +
    `<path d="M37.5 34Q36 31 32 31Q27 31 27 35Q27 38.5 32 39.5Q37 40.5 37 44Q37 48 32 48Q27.5 48 26.5 45M32 28V51" fill="none" stroke="${K}" stroke-width="5.2" stroke-linecap="round"/>` +
    `<path d="M37.5 34Q36 31 32 31Q27 31 27 35Q27 38.5 32 39.5Q37 40.5 37 44Q37 48 32 48Q27.5 48 26.5 45M32 28V51" fill="none" stroke="${C.brass[1]}" stroke-width="2.2" stroke-linecap="round"/>`,
  baisse: () => shape(rect(6, 8, 52, 44, 3), C.white, { shade: rect(46, 6, 14, 48) }) +
    [[13, 22, 24], [24, 28, 18], [35, 35, 11], [46, 40, 6]].map(([x, y, hgt]) => shape(rect(x, y, 6, hgt), C.red, { shade: rect(x + 3, y - 1, 4, hgt + 2), w: 2.2 })).join('') +
    `<path d="M12 15L26 24L35 22L50 37" fill="none" stroke="${K}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 15L26 24L35 22L50 37" fill="none" stroke="${C.red[1]}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>` +
    shape('M44 39L54 41L52 31Z', C.red, { w: 2.4 }) + shape(rect(4, 52, 56, 5, 2), C.wood, { w: 2.4 }),
  codex: () => shape('M4 18Q18 12 32 18Q46 12 60 18V54Q46 48 32 54Q18 48 4 54Z', C.blue, { shade: 'M32 10H64V60H32Z' }) +
    shape('M8 15Q20 9 32 15V50Q20 44 8 50Z', C.white, { shade: 'M24 8H34V54H24Z' }) + shape('M32 15Q44 9 56 15V50Q44 44 32 50Z', C.white, { shade: 'M46 8H58V54H46Z' }) +
    `<path d="M13 22Q20 19 27 22M13 29Q20 26 27 29M13 36Q20 33 27 36M37 22Q44 19 51 22M37 29Q44 26 51 29M37 36Q44 33 51 36" fill="none" stroke="${C.steel[0]}" stroke-width="2" stroke-linecap="round"/>` +
    `<path d="M32 15V50" stroke="${K}" stroke-width="2.4"/>`,
  telephone: () => rot(-22, 32, 34,
    shape('M6 36Q6 22 18 20H46Q58 22 58 36V41Q58 45 54 45H45Q41 45 41 41V35Q41 31 37 31H27Q23 31 23 35V41Q23 45 19 45H10Q6 45 6 41Z', C.red,
      { shade: 'M0 39H64V50H0Z', light: 'M12 31Q12 25 19 24H44V26.5H20Q15 27 15 32Z' }) +
    `<path d="M10 41.5H19M45 41.5H54" stroke="${C.red[0]}" stroke-width="2" stroke-linecap="round"/>`),
  louche: () => shape('M8 62Q9 45 32 44Q55 45 56 62Z', C.oil, { light: 'M12 60Q13 50 22 47Q17 53 16 60Z' }) +
    shape('M26 44.5L32 55L38 44.5Z', C.white, { w: 2.2 }) + shape('M30.6 47H33.4L34.4 53L32 56L29.6 53Z', C.red, { w: 1.8 }) +
    shape(circ(32, 33, 10.5), SKIN, { shade: 'M33 20H46V46H33Z' }) +
    `<path d="M22.5 31.5H41.5" stroke="${K}" stroke-width="2"/>` + shape(rect(23.5, 30, 7.5, 5, 2), C.oil, { w: 1.6 }) + shape(rect(33, 30, 7.5, 5, 2), C.oil, { w: 1.6 }) +
    `<path d="M28.5 39.5Q32 40.8 35.5 39.5" fill="none" stroke="${K}" stroke-width="1.8" stroke-linecap="round"/>` +
    shape('M20 22Q20 9 32 9Q44 9 44 22Z', C.oil, { light: 'M24 20Q24 13 29 11.5Q26.5 15 27 20Z' }) + shape(rect(20.5, 18, 23, 4, 0.5), C.steel, { w: 2 }) +
    shape(rect(12, 21, 40, 5, 2.5), C.oil, {}),
  espion: () => `<path d="M38 38L54 54" stroke="${K}" stroke-width="12" stroke-linecap="round"/><path d="M38 38L54 54" stroke="${C.wood[1]}" stroke-width="6.4" stroke-linecap="round"/>` +
    `<path d="M45 45L53 53" stroke="${C.wood[0]}" stroke-width="3" stroke-linecap="round"/>` +
    shape(circ(26, 26, 18), C.brass, { shade: 'M26 4L50 26L26 50L50 50L50 4Z' }) + shape(circ(26, 26, 12.5), ['#79a8bf', '#b9d7e6', '#ffffff'], { shade: 'M26 12L42 26L26 42H42V12Z', light: 'M17 26Q17 18 25 16.5Q20 20 20.5 27Z', w: 2.6 }),
  // Le rat du port (l'informateur : « a rat », la balance), assis, pattes avant repliées, queue enroulée.
  rat: () =>
    `<path d="M42 54Q60 57 57 42Q55 33 47 36" fill="none" stroke="${K}" stroke-width="6.4" stroke-linecap="round"/>` +
    `<path d="M42 54Q60 57 57 42Q55 33 47 36" fill="none" stroke="${RAT_PINK[1]}" stroke-width="2.8" stroke-linecap="round"/>` +
    shape('M24 30C24 22 31 18 37 20C47 24 51 36 49 46C47 54 41 57 33 57C25 57 21 52 23 44Z', RAT_GREY,
      { shade: 'M38 18L56 30V60H36Z', light: 'M27 30Q28 24 33 22Q29 27 29.5 33Z' }) +
    shape('M26 52Q22 52 21 56Q24 58 29 57Z', RAT_PINK, { w: 2.2 }) + shape('M38 52Q42 52 44 56Q41 58 36 57Z', RAT_PINK, { w: 2.2 }) +
    shape('M11 26C13 20 21 14 29 15.5C36 17 39 23 37 29C35 34 27 35 20 33C15 32 11 30 11 26Z', RAT_GREY,
      { shade: 'M10 30H40V40H10Z', light: 'M15 23Q19 18 25 17.5Q19 21 17.5 25Z' }) +
    shape(circ(31, 14, 6.4), RAT_GREY, { shade: 'M32 6H40V22H32Z', w: 2.6 }) + `<circle cx="31" cy="14.5" r="3.2" fill="${RAT_PINK[1]}"/>` +
    `<circle cx="22.5" cy="22.5" r="2.4" fill="${K}"/><circle cx="21.8" cy="21.7" r="0.8" fill="#fff"/>` +
    shape(circ(11, 26.5, 2.4), RAT_PINK, { w: 1.8 }) +
    `<path d="M14 29L5 31M14 30.5L6 35" stroke="${K}" stroke-width="1.2" stroke-linecap="round"/>` +
    shape('M23 37.5Q19 38.5 20 42Q23 43 25 40Z', RAT_PINK, { w: 1.8 }) + shape('M28.5 39Q25.5 41 27 44Q30 44.5 31 41.5Z', RAT_PINK, { w: 1.8 }),
  parole: () => shape('M10 59V49C5 45 4 39 4 33C4 21 13 12 25 12C36 12 43 20 43 29L47 37Q48 39 45 39H43V44Q43 48 39 48H33V59Z', C.navy, { light: 'M9 33C9 24 14 18 21 16.5C16 21 13 26 13 33Z' }) +
    `<g fill="none" stroke-linecap="round"><path d="M50 26Q54 31 50 36M55 21Q62 31 55 41M60 16Q69 31 60 46" stroke="${K}" stroke-width="5"/>` +
    `<path d="M50 26Q54 31 50 36M55 21Q62 31 55 41M60 16Q69 31 60 46" stroke="${C.brass[1]}" stroke-width="2"/></g>`,
  haut_fait: () => shape('M21 5H43L39 31H25Z', C.blue, {}) + `<path d="M28.5 5.5L28 31M35.5 5.5L36 31" stroke="${C.red[1]}" stroke-width="3.6"/><path d="M32 5.5V31" stroke="${C.white[1]}" stroke-width="2.6"/>` +
    `<path d="M21 5H43L39 31H25Z" fill="none" ${S(3)}/>` + shape(rect(23, 29, 18, 5, 1.5), C.brass, { w: 2.4 }) +
    shape(star5(32, 46, 15, 7), C.brass, { shade: 'M32 30L50 40L46 62L32 52Z', light: 'M32 34L29 43L22 44L29 45L32 38Z' }),
  etincelles: () => star4(25, 36, 18, YEL[1]) + `<path d="M25 25Q26.5 33 30 36" fill="none" stroke="${YEL[2]}" stroke-width="2" stroke-linecap="round"/>` +
    star4(47, 15, 9, YEL[1]) + star4(48, 47, 7, YEL[1]),
  vague: () => shape('M4 57V50C12 46 15 35 21 25C27 14 37 7 47 8C55 9 60 15 60 22C56 17 49 17 45 21C41 26 42 33 49 36C44 41 35 40 32 33C28 42 30 51 38 57Z', C.blue,
    { shade: 'M0 46H64V64H0Z', light: 'M12 44C16 38 19 30 24 23C21 31 19 38 16 44Z' }) +
    `<path d="M45 21C49 17 56 17 60 22C56 13 46 10 38 15" fill="${C.white[1]}" ${S(2.4)}/>` +
    shape('M4 56Q14 51 22 55Q32 59 42 55Q52 51 60 55V60H4Z', C.sea, { w: 2.6 }),
});

const ICE = ['#7fb2d6', '#cfe6f5', '#ffffff'];
const SAND = ['#b4802f', '#e0b45a', '#f3d68f'];
const zee = (x, y, w) => `M${x} ${y}H${x + w}L${x} ${y + w}H${x + w}`;
const dots = (pts, r, col) => pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${col}"/>`).join('');

Object.assign(MORE, {
  reparation: () => rot(-45, 32, 32,
    shape(rect(4, 28, 40, 8, 4), C.steel, { shade: rect(0, 32.5, 46, 6), light: rect(8, 29.6, 26, 1.6) }) +
    shape('M60.04 27.5A11 11 0 1 0 60.04 36.5H49V27.5Z', C.steel, { shade: 'M40 33H64V46H40Z', light: 'M41 31Q42 25 47 23.5Q43.5 27 43.5 32Z' })),
  verrou: () => `<path d="M20 30V20Q20 8 32 8Q44 8 44 20V30" fill="none" stroke="${K}" stroke-width="10"/><path d="M20 30V20Q20 8 32 8Q44 8 44 20V30" fill="none" stroke="${C.steel[1]}" stroke-width="4.4"/>` +
    `<path d="M22 22Q23 12.5 31 11" fill="none" stroke="${C.steel[2]}" stroke-width="1.6" stroke-linecap="round"/>` +
    shape(rect(12, 28, 40, 30, 5), C.brass, { shade: rect(34, 25, 20, 36), light: rect(16, 32, 3.4, 20) }) +
    shape('M32 36A4.5 4.5 0 0 1 34.4 44.3L35.6 51H28.4L29.6 44.3A4.5 4.5 0 0 1 32 36Z', C.oil, { w: 1.6 }),
  transpondeur: () => `<g fill="none" stroke-linecap="round"><path d="M44 13Q51 13 51 20M44 6Q58 6 58 20" stroke="${K}" stroke-width="5"/><path d="M44 13Q51 13 51 20M44 6Q58 6 58 20" stroke="${C.red[1]}" stroke-width="2"/></g>` +
    shape('M22 44L28 36L36 44L40 58H18Z', C.steel, { shade: 'M29 30H44V60H29Z' }) +
    rot(-35, 28, 32, shape('M10 30Q10 44 28 44Q46 44 46 30Z', C.white, { shade: 'M28 26H50V48H28Z', light: 'M14 32Q15 39 22 41.5Q17 37.5 17 32Z' })) +
    `<path d="M27 30L41 18" stroke="${K}" stroke-width="2.6"/>` + shape(circ(42, 17, 3.4), C.red, { w: 2.2 }),
  satellite: () => {
    const panel = (x, y) => shape(rect(x, y, 16, 22, 1.5), C.blue, { shade: rect(x + 8, y - 1, 9, 24) }) +
      `<path d="M${x + 8} ${y}V${y + 22}M${x} ${y + 7.3}H${x + 16}M${x} ${y + 14.6}H${x + 16}" stroke="${C.navy[0]}" stroke-width="1.4"/>`;
    return rot(-35, 32, 32, `<path d="M18 32H46" stroke="${K}" stroke-width="5"/><path d="M18 32H46" stroke="${C.steel[1]}" stroke-width="2"/>` +
      panel(2, 21) + panel(46, 21) + shape(rect(23, 23, 18, 18, 3), C.brass, { shade: rect(32, 21, 11, 22), light: rect(25.5, 25.5, 2.4, 13) }) +
      `<path d="M32 23V14" stroke="${K}" stroke-width="2.6"/>` + shape(circ(32, 12, 3.2), C.red, { w: 2.2 }));
  },
  grappin: () => `<path d="M32 4V16" stroke="${K}" stroke-width="7" stroke-linecap="round"/><path d="M32 4V16" stroke="${C.card[1]}" stroke-width="3" stroke-linecap="round"/>` +
    shape(circ(32, 19, 5.5), C.steel, { w: 2.6 }) + `<circle cx="32" cy="19" r="2.2" fill="${K}"/>` +
    `<path d="M32 24.5V46Q32 56 23 56Q15 56 14.5 47" fill="none" stroke="${K}" stroke-width="10" stroke-linecap="round"/>` +
    `<path d="M32 24.5V46Q32 56 23 56Q15 56 14.5 47" fill="none" stroke="${C.steel[1]}" stroke-width="4.6" stroke-linecap="round"/>` +
    shape('M9 46L14.5 37L20 46Z', C.steel, { w: 2.6 }) + `<path d="M30 27V44" stroke="${C.steel[2]}" stroke-width="1.4" stroke-linecap="round"/>`,
  extincteur: () => `<path d="M38 13Q52 12 52 26V44" fill="none" stroke="${K}" stroke-width="7" stroke-linecap="round"/><path d="M38 13Q52 12 52 26V44" fill="none" stroke="${C.oil[2]}" stroke-width="3" stroke-linecap="round"/>` +
    shape('M49 43H55L56 50H48Z', C.oil, { w: 2.4 }) +
    shape('M18 22Q18 17 23 17H35Q40 17 40 22V56Q40 59 37 59H21Q18 59 18 56Z', C.red, { shade: rect(30, 14, 12, 48), light: rect(21.5, 22, 3, 32) }) +
    shape(rect(20, 32, 18, 10, 1), C.white, { w: 2.2 }) + `<path d="M24 37H34" stroke="${C.red[1]}" stroke-width="2.4"/>` +
    shape(rect(25, 9, 8, 8, 1), C.oil, { w: 2.4 }) + shape('M22 8H41L39 12H22Z', C.oil, { w: 2.4 }),
  coque: () => {
    const HULL = 'M4 15H50Q57 15 61 12L55 46Q53.5 52 47 52H9Q4 52 4 47Z';
    return `<clipPath id="hul"><path d="${HULL}"/></clipPath><path d="${HULL}" fill="${C.steel[1]}"/>` +
      `<g clip-path="url(#hul)"><path d="M0 34H64V64H0Z" fill="${C.red[1]}"/><path d="M0 44H64V64H0Z" fill="${C.red[0]}"/><path d="M0 15H64V18H0Z" fill="${C.steel[2]}"/>` +
      `<path d="M0 34H64" stroke="${K}" stroke-width="2.4"/><path d="M20 10V60M38 10V60" stroke="${K}" stroke-width="2"/>` +
      dots([[8.5, 21], [15.5, 21], [24.5, 21], [33.5, 21], [42.5, 21], [51, 21], [8.5, 29], [15.5, 29], [24.5, 29], [33.5, 29], [42.5, 29], [51, 29]], 1.6, C.steel[0]) +
      dots([[8.5, 39], [15.5, 39], [24.5, 39], [33.5, 39], [42.5, 39], [50, 39], [8.5, 47], [15.5, 47], [24.5, 47], [33.5, 47], [42.5, 47]], 1.6, '#5e1d1a') + `</g>` +
      `<path d="${HULL}" fill="none" ${S(3)}/>`;
  },
  cache: () => shape('M3 30L17 14H61L47 30Z', C.wood, { shade: 'M3 30L17 14H61L47 30Z', light: '' }) +
    `<path d="M10.5 22H54.5" stroke="${C.wood[0]}" stroke-width="1.6"/>` +
    shape('M3 30H47V55H3Z', C.wood, { shade: rect(25, 28, 24, 30) }) + shape('M47 30L61 14V39L47 55Z', C.wood, { shade: 'M47 0H64V60H47Z' }) +
    `<path d="M3 38.5H47M3 46.5H47" stroke="${C.wood[0]}" stroke-width="1.6"/>` +
    shape('M22 25L28 18H44L38 25Z', C.oil, { w: 2.4 }) +
    shape('M22 25L38 25L31 7L16 7Z', C.wood, { shade: 'M30 4H40V27H30Z', light: 'M19 9L21 9L26 22H24Z', w: 2.6 }),
  brise_glace: () => shape('M32 8L56 20V46L32 58L8 46V20Z', ICE, { shade: 'M32 30L56 18V48L32 60Z', light: 'M32 8L56 20L32 32L8 20Z' }) +
    `<path d="M8 20L32 32L56 20M32 32V58" fill="none" stroke="${K}" stroke-width="2.4" stroke-linejoin="round"/>` +
    `<path d="M14 26L14 40M19 30L19 36" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round"/><path d="M24 18L32 14" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round"/>`,
  desarme: () => `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${zee(8, 30, 22)}${zee(36, 16, 14)}${zee(48, 4, 9)}" stroke="${K}" stroke-width="9"/>` +
    `<path d="${zee(8, 30, 22)}${zee(36, 16, 14)}${zee(48, 4, 9)}" stroke="${C.blue[2]}" stroke-width="4"/></g>`,
  travaux: () => `<path d="M14 30V58M50 30V58" stroke="${K}" stroke-width="7" stroke-linecap="round"/><path d="M14 30V58M50 30V58" stroke="${C.steel[1]}" stroke-width="3" stroke-linecap="round"/>` +
    shape(rect(4, 22, 56, 16, 2), C.white, { shade: rect(4, 32, 56, 8) }) +
    `<clipPath id="trv"><path d="${rect(4, 22, 56, 16, 2)}"/></clipPath><g clip-path="url(#trv)">` +
    [0, 1, 2, 3, 4].map((i) => `<path d="M${-4 + i * 14} 38L${4 + i * 14} 22H${11 + i * 14}L${3 + i * 14} 38Z" fill="${C.orange[1]}"/>`).join('') + `</g>` +
    `<path d="${rect(4, 22, 56, 16, 2)}" fill="none" ${S(3)}/>` +
    shape('M10 22V15Q10 11 14 11Q18 11 18 15V22Z', C.orange, { light: rect(12, 14, 1.6, 6) }) +
    `<path d="M14 6V3M8 9L6 7M20 9L22 7" stroke="${C.orange[1]}" stroke-width="2" stroke-linecap="round"/>`,
  aleas: () => shape('M32 6L56 17L32 28L8 17Z', C.white, { light: '' }) + shape('M8 17L32 28V58L8 47Z', C.white, { shade: 'M0 0H64V64H0Z' }) +
    shape('M56 17L32 28V58L56 47Z', C.white, {}) +
    `<ellipse cx="32" cy="17" rx="4" ry="2.4" fill="${C.red[1]}"/>` + dots([[14, 28], [26, 46], [20, 37]], 2.4, K) +
    dots([[38, 35], [50, 29], [38, 50], [50, 44]], 2.4, K),
  boussole: () => shape(circ(32, 32, 27), C.brass, { shade: 'M32 2L64 34L32 64H64V2Z' }) + shape(circ(32, 32, 20.5), C.white, { shade: 'M32 10L56 34L32 56H56V10Z', w: 2.6 }) +
    `<path d="M32 13.5V17M32 47V50.5M13.5 32H17M47 32H50.5" stroke="${K}" stroke-width="2.4" stroke-linecap="round"/>` +
    rot(30, 32, 32, shape('M32 15L37 32H27Z', C.red, { w: 2.4 }) + shape('M27 32H37L32 49Z', C.steel, { w: 2.4 })) +
    shape(circ(32, 32, 3), C.brass, { w: 2 }),
  reveil: () => `<path d="M17 52L12 58M47 52L52 58" stroke="${K}" stroke-width="5" stroke-linecap="round"/>` +
    shape('M8 16Q10 7 20 7Q14 12 14 20Z', C.brass, { w: 2.6 }) + shape('M56 16Q54 7 44 7Q50 12 50 20Z', C.brass, { w: 2.6 }) +
    shape(circ(32, 34, 22), C.red, { shade: 'M32 10L58 36L32 60H58V10Z', light: 'M13 30Q15 19 26 15Q17 22 17 32Z' }) +
    shape(circ(32, 34, 16), C.white, { shade: 'M32 18L50 36L32 52H50V18Z', w: 2.6 }) +
    `<path d="M32 34V23M32 34L40 38" stroke="${K}" stroke-width="2.8" stroke-linecap="round"/>` + `<circle cx="32" cy="34" r="2" fill="${K}"/>` +
    shape(rect(29, 8, 6, 4, 1), C.brass, { w: 2 }),
  sablier: () => shape(rect(12, 5, 40, 7, 2), C.wood, { shade: rect(32, 3, 22, 11) }) + shape(rect(12, 52, 40, 7, 2), C.wood, { shade: rect(32, 50, 22, 11) }) +
    shape('M17 12H47Q47 26 35 32Q47 38 47 52H17Q17 38 29 32Q17 26 17 12Z', ICE, { shade: 'M33 10H50V54H33Z', light: 'M21 15Q21.5 24 28 29Q23 23 24 15Z' }) +
    `<path d="M22 19H42Q40 25 32 29.5Q24 25 22 19Z" fill="${SAND[1]}" stroke="${SAND[0]}" stroke-width="1"/>` +
    `<path d="M32 30V47" stroke="${SAND[1]}" stroke-width="1.6"/><path d="M20 51Q22 43 32 41Q42 43 44 51Z" fill="${SAND[1]}" stroke="${SAND[0]}" stroke-width="1"/>` +
    `<path d="M17 12H47Q47 26 35 32Q47 38 47 52H17Q17 38 29 32Q17 26 17 12Z" fill="none" ${S(3)}/>`,
});

const BTN = ['#14504f', '#1f8a88', '#55a49d'];
const button = (inner) => shape(rect(6, 6, 52, 52, 12), BTN, { shade: 'M0 34H64V64H0Z', light: 'M11 24Q11 11 24 11H40V14H25Q14 14 14 25V36H11Z' }) + inner;
const speaker = () => shape('M8 24H18L31 12V52L18 40H8Z', C.steel, { shade: 'M0 34H34V60H0Z', light: 'M11 27H17V30H11Z' });
const waves = (n) => {
  const d = [1, 2, 3].slice(0, n).map((i) => { const x = 33 + i * 7, hh = 5 + i * 5.5; return `M${x} ${32 - hh}Q${x + hh * 0.75} 32 ${x} ${32 + hh}`; }).join('');
  return `<g fill="none" stroke-linecap="round"><path d="${d}" stroke="${K}" stroke-width="6"/><path d="${d}" stroke="${C.blue[1]}" stroke-width="2.4"/></g>`;
};
const loop = () => `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M14 36V30Q14 20 24 20H44M50 28V34Q50 44 40 44H20" stroke="${K}" stroke-width="10"/>` +
  `<path d="M14 36V30Q14 20 24 20H44M50 28V34Q50 44 40 44H20" stroke="${C.teal[1]}" stroke-width="4.4"/></g>` +
  shape('M42 11L54 20L42 29Z', C.teal, { w: 2.6 }) + shape('M22 35L10 44L22 53Z', C.teal, { w: 2.6 });

Object.assign(MORE, {
  langue: () => shape(circ(32, 32, 26), C.sea, { shade: 'M32 2L64 34L32 64H64V2Z', light: 'M11 26Q15 12 28 8.5Q17 16 15 28Z' }) +
    `<path d="M18 14Q24 18 22 24Q16 26 18 32Q22 36 18 42Q12 40 9 33M38 8Q34 14 40 18Q46 16 48 22Q44 30 50 34Q55 34 57 30M40 56Q40 48 46 44Q52 46 53 44" fill="none" stroke="${C.green[0]}" stroke-width="0"/>` +
    shape('M14 16Q22 15 24 21Q20 25 22 30Q26 34 22 40Q14 40 8 32Q8 22 14 16Z', C.green, { w: 2.4 }) +
    shape('M36 7Q46 8 53 15Q50 20 44 20Q40 26 46 30Q51 31 57 28Q58 38 52 46Q46 44 44 38Q38 36 38 30Q32 24 36 18Q32 12 36 7Z', C.green, { w: 2.4 }) +
    `<g fill="none" stroke="${K}" stroke-width="1.6" opacity="0.55"><ellipse cx="32" cy="32" rx="11" ry="26"/><path d="M6 32H58M9 19H55M9 45H55"/></g>` +
    `<circle cx="32" cy="32" r="26" fill="none" ${S(3)}/>`,
  generique: () => shape(rect(7, 26, 50, 31, 3), C.oil, { light: rect(10, 29, 3, 24) }) +
    `<path d="M14 36H50M14 44H42M14 50H34" stroke="${C.oil[2]}" stroke-width="2.4" stroke-linecap="round"/>` +
    rot(-14, 8, 24, shape(rect(7, 14, 50, 10, 2), C.white, {}) +
      `<clipPath id="clp"><path d="${rect(7, 14, 50, 10, 2)}"/></clipPath><g clip-path="url(#clp)">` +
      [0, 1, 2, 3].map((i) => `<path d="M${10 + i * 13} 14H${17 + i * 13}L${12 + i * 13} 24H${5 + i * 13}Z" fill="${C.oil[1]}"/>`).join('') + `</g>` +
      `<path d="${rect(7, 14, 50, 10, 2)}" fill="none" ${S(3)}/>`) +
    shape(circ(9, 25, 3.4), C.steel, { w: 2.2 }),
  musique: () => `<path d="M24 46V14L50 8V40" fill="none" stroke="${K}" stroke-width="7" stroke-linejoin="round"/><path d="M24 46V14L50 8V40" fill="none" stroke="${C.navy[1]}" stroke-width="2.6" stroke-linejoin="round"/>` +
    shape('M24 13L50 7V17L24 23Z', C.navy, { w: 2.6 }) +
    rot(-20, 17, 47, shape('M8 47A9 6.6 0 1 0 26 47A9 6.6 0 1 0 8 47Z', C.navy, { light: 'M11 45Q13 42 17 42Q13 44 13 46Z' })) +
    rot(-20, 43, 41, shape('M34 41A9 6.6 0 1 0 52 41A9 6.6 0 1 0 34 41Z', C.navy, { light: 'M37 39Q39 36 43 36Q39 38 39 40Z' })),
  muet: () => speaker() + `<path d="M40 24L54 38M54 24L40 38" stroke="${K}" stroke-width="8" stroke-linecap="round"/><path d="M40 24L54 38M54 24L40 38" stroke="${C.red[1]}" stroke-width="3.6" stroke-linecap="round"/>`,
  son1: () => speaker() + waves(1),
  son3: () => speaker() + waves(3),
  boucle: () => loop(),
  boucle1: () => loop() + shape('M30 28.5L33.5 26.5H35.5V38H31.8V31.5L30 32.4Z', C.white, { w: 1.8 }),
  pause: () => button(shape(rect(21, 19, 8, 26, 2), C.white, { w: 2.6 }) + shape(rect(35, 19, 8, 26, 2), C.white, { w: 2.6 })),
  stop: () => button(shape(rect(20, 20, 24, 24, 3), C.white, { w: 2.6 })),
  suivant: () => button(shape('M16 20L31 32L16 44Z', C.white, { w: 2.6 }) + shape('M30 20L45 32L30 44Z', C.white, { w: 2.6 }) + shape(rect(45, 20, 5, 24, 1), C.white, { w: 2.6 })),
});

// Famille d'abord : un cœur avec la maison (le port de la famille).
Object.assign(MORE, {
  famille: () => shape('M32 55C20 46 7 37 7 23C7 14 13.5 9 20.5 9C26 9 30 12 32 16C34 12 38 9 43.5 9C50.5 9 57 14 57 23C57 37 44 46 32 55Z', ['#a8343f', '#dc5260', '#f08f97'],
      { shade: 'M64 14C60 34 46 46 32 56L64 64Z', light: 'M11 22C11 15 15.5 12 20.5 12C24 12 26 13.5 27 15C21 15 15.5 18 15 26Z' }) +
    shape('M21 30L32 20L43 30V42H21Z', C.white, { shade: rect(32, 18, 13, 26), w: 2.6 }) + shape(rect(29, 34, 6, 8, 0.5), C.wood, { w: 2 }),
});

// Marchandises d'avenir (data/goods.js, `future`) et étapes de la course technologique (data/tech.js).
const SILICA = ['#b8955a', '#e6d3a3', '#f8eed2'];
const QUARTZ = ['#6f9fbe', '#b9dcec', '#f1fbff'];
const LED = '#5df08a', LED2 = '#7fd6ff';
const GLASS = ['#9fb3bd', '#dfe9ee', '#ffffff'];
const PINK = ['#9c2f52', '#d8507a', '#f29ab4'];
const MGLASS = ['#4f5f80', '#8fa2c6', '#dde8f8'];
Object.assign(MORE, {
  // Sable de silice pur : un tas de sable clair, un cristal de quartz planté dedans.
  sable_silice: () =>
    `<g transform="rotate(-24 21 42)">` + shape('M21 16L26.5 25V42H15.5V25Z', QUARTZ, { shade: 'M21 16L26.5 25V42H21Z', light: 'M17 26L19.5 22V40H17Z' }) +
    `<path d="M21 16V42M15.5 25H26.5" fill="none" stroke="${QUARTZ[0]}" stroke-width="1.4"/></g>` +
    `<g transform="rotate(14 38 40)">` + shape('M38 2L46 14V40H30V14Z', QUARTZ, { shade: 'M38 2L46 14V40H38Z', light: 'M32 15L35.5 9V38H32Z' }) +
    `<path d="M38 2V40M30 14H46" fill="none" stroke="${QUARTZ[0]}" stroke-width="1.6"/></g>` +
    shape('M3 58Q6 43 17 37Q25 33 32 37Q41 32 50 38Q60 45 61 58Z', SILICA, { shade: 'M38 30Q50 34 64 60H36Z', light: 'M9 51Q12 43 19 39.5Q14 45 12.5 51Z' }) +
    `<g fill="${SILICA[0]}"><circle cx="21" cy="48" r="1.5"/><circle cx="29" cy="44" r="1.3"/><circle cx="15" cy="53" r="1.3"/><circle cx="27" cy="53" r="1.2"/><circle cx="45" cy="49" r="1.4"/></g>` +
    sparkle(52, 10, 2, '#ffffff'),
  // Conteneur de centre de données : conteneur bleu canard, porte ouverte sur une baie de serveurs aux voyants verts.
  data_center: () =>
    shape(rect(4, 16, 56, 34, 2), C.teal, { shade: rect(4, 41, 56, 12), light: rect(6, 18, 52, 2.4) }) +
    `<path d="M11 20V46M17 20V46M23 20V46M29 20V46" stroke="${C.teal[0]}" stroke-width="2"/>` +
    shape(rect(34, 20, 22, 26, 1.5), C.oil, { shade: rect(46, 18, 12, 30) }) +
    [0, 1, 2, 3].map((i) => `<path d="M37 ${24.5 + i * 5.6}H53" stroke="${C.oil[2]}" stroke-width="1.2"/>` +
      `<circle cx="39.5" cy="${27.3 + i * 5.6}" r="1.5" fill="${i % 2 ? LED2 : LED}"/><circle cx="44" cy="${27.3 + i * 5.6}" r="1.5" fill="${LED}"/><path d="M47.5 ${27.3 + i * 5.6}H51.5" stroke="${C.oil[2]}" stroke-width="1.6" stroke-linecap="round"/>`).join('') +
    `<path d="M4 16H60M4 50H60" stroke="${K}" stroke-width="3" stroke-linecap="round"/>` +
    shape(rect(3, 13, 7, 6, 1), C.steel) + shape(rect(54, 13, 7, 6, 1), C.steel) + shape(rect(3, 47, 7, 6, 1), C.steel) + shape(rect(54, 47, 7, 6, 1), C.steel),
  // Hydrogène liquide : bouteille cryogénique blanche à bande bleue, « H₂ » dessiné, givre.
  hydrogene: () =>
    shape(rect(25, 3, 14, 8, 2), C.steel, { shade: rect(32, 2, 8, 10) }) +
    shape('M16 22Q16 11 32 11Q48 11 48 22V54Q48 59 43 59H21Q16 59 16 54Z', C.white, { shade: 'M36 8H52V62H36Z', light: 'M19.5 23Q20 15.5 27 14.2Q22.5 18 22.5 24V52H19.5Z' }) +
    shape(rect(16, 26, 32, 18), C.blue, { shade: rect(36, 24, 14, 22), light: rect(18, 28, 3, 14) }) +
    `<path d="M16 22Q16 11 32 11Q48 11 48 22V54Q48 59 43 59H21Q16 59 16 54Z" fill="none" ${S(3)}/>` +
    `<g fill="none" stroke="${C.white[2]}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M24 30V40M32 30V40M24 35H32"/><path d="M35.5 34.5Q35.5 32 38 32Q40.5 32 40.5 34.5Q40.5 36.5 35.5 40.5H41"/></g>` ,
  // Vaccins à ARN : flacon en verre à capsule rouge, liquide rose, étiquette à croix, flocon (chaîne du froid).
  vaccins: () =>
    shape(rect(21, 4, 22, 9, 2.5), C.red, { shade: rect(32, 2, 12, 12), light: rect(23, 6, 12, 2) }) +
    shape(rect(24, 12, 16, 5), C.steel, { shade: rect(32, 11, 9, 7) }) +
    shape('M18 22Q18 17 24 17H40Q46 17 46 22V54Q46 59 41 59H23Q18 59 18 54Z', GLASS, { shade: 'M38 15H48V61H38Z', light: 'M21 23H24V53H21Z' }) +
    `<clipPath id="vac"><path d="M18 22Q18 17 24 17H40Q46 17 46 22V54Q46 59 41 59H23Q18 59 18 54Z"/></clipPath>` +
    `<path d="M0 44H64V64H0Z" fill="${PINK[1]}" clip-path="url(#vac)"/><path d="M38 44H64V64H38Z" fill="${PINK[0]}" clip-path="url(#vac)"/>` +
    shape(rect(18, 27, 28, 14), C.white, { shade: rect(38, 26, 9, 16) }) +
    `<path d="M32 29.5V38.5M27.5 34H36.5" stroke="${C.red[1]}" stroke-width="3.4" stroke-linecap="round"/>` +
    `<path d="M18 22Q18 17 24 17H40Q46 17 46 22V54Q46 59 41 59H23Q18 59 18 54Z" fill="none" ${S(3)}/>` +
    `<g stroke="${C.blue[1]}" stroke-width="2.4" stroke-linecap="round"><path d="M54 40V54M48 47H60M49.8 42.8L58.2 51.2M58.2 42.8L49.8 51.2"/></g>`,
  // Verre métallique : deux plaques brillantes debout sur un tasseau, reflets en biais, chant d'acier.
  verre_metal: () =>
    shape('M14 12L40 6V48L14 54Z', MGLASS, { shade: 'M30 0H44V60H30Z', light: 'M16 22L30 12V17L16 27Z' }) +
    shape('M26 16L52 10V52L26 58Z', MGLASS, { shade: 'M42 4H56V62H42Z', light: 'M28 27L44 15.5V21.5L28 33Z' }) +
    `<path d="M28 40L42 30" stroke="${MGLASS[2]}" stroke-width="2" stroke-linecap="round"/>` +
    shape(rect(8, 54, 50, 6, 1.5), C.wood, { shade: rect(34, 52, 26, 10), light: rect(10, 55.2, 20, 1.4) }),
  // Pales d'éoliennes : une éolienne blanche, trois pales effilées, bouts rouges.
  pales: () => {
    const blade = (a) => `<g transform="rotate(${a} 32 24)">` + shape('M32 24Q36 20 35 6Q34 -1 32 -2Q30 -1 29.5 6Q29 18 32 24Z', C.white, { shade: 'M32 -4H38V26H32Z' }) +
      `<path d="M30.2 1Q32 -3 33.8 1L34 4H30Z" fill="${C.red[1]}"/><path d="M32 24Q36 20 35 6Q34 -1 32 -2Q30 -1 29.5 6Q29 18 32 24Z" fill="none" ${S(2.6)}/></g>`;
    return shape('M29.5 26H34.5L36.5 61H27.5Z', C.white, { shade: 'M32 24H40V63H32Z', light: rect(30, 30, 1.6, 28) }) +
      shape(rect(20, 58, 24, 4, 1.5), C.steel) + blade(0) + blade(120) + blade(240) +
      shape(circ(32, 24, 4.6), C.steel, { shade: 'M32 18H38V30H32Z' });
  },
  // Méthanol vert : fût vert à cerclages, feuille blanche dessus.
  methanol: () =>
    shape('M14 10Q14 6 18 6H46Q50 6 50 10V54Q50 58 46 58H18Q14 58 14 54Z', C.green, { shade: 'M38 2H54V62H38Z', light: rect(17, 10, 3, 42) }) +
    `<path d="M14 18H50M14 46H50" stroke="${K}" stroke-width="3"/>` +
    shape(rect(20, 3, 9, 5, 1.5), C.steel) +
    shape('M22 42Q19 29 30 24Q36 21.5 43 21Q43.5 28 40.5 34Q35 43 22 42Z', C.white, { shade: 'M34 30L46 18V44H30Z' }) +
    `<path d="M22.5 41.5Q30 33 39.5 25" fill="none" stroke="${C.green[0]}" stroke-width="2" stroke-linecap="round"/>`,
  // Batteries de réseau : trois grosses piles debout sur une palette, capuchons d'acier, niveaux verts.
  batteries: () => {
    const cell = (x) => shape(rect(x + 3.5, 8, 7, 6, 1.5), C.steel) +
      shape(rect(x, 12, 14, 38, 3), C.navy, { shade: rect(x + 9, 10, 7, 42), light: rect(x + 2, 15, 2, 30) }) +
      `<path d="M${x + 1.5} 41H${x + 12.5}" stroke="${LED}" stroke-width="4"/><path d="M${x + 1.5} 34.5H${x + 12.5}" stroke="${LED}" stroke-width="3"/>` +
      `<path d="M${x + 7} 18.5V25.5M${x + 3.5} 22H${x + 10.5}" stroke="${C.white[2]}" stroke-width="2.2" stroke-linecap="round"/>` +
      `<path d="${rect(x, 12, 14, 38, 3)}" fill="none" ${S(3)}/>`;
    return cell(9) + cell(25) + cell(41) +
      shape(rect(4, 50, 56, 7, 1.5), C.wood, { shade: rect(32, 48, 30, 12), light: rect(6, 51.2, 22, 1.4) });
  },
  // Voiles rigides (étape 2031) : deux ailes rigides blanches à liserés bleu canard sur une coque.
  voiles: () => {
    const wing = (x, top, w) => shape(`M${x + 2} ${top}H${x + w - 2}Q${x + w} ${top} ${x + w} ${top + 3}L${x + w - 2} 46H${x + 2}L${x} ${top + 3}Q${x} ${top} ${x + 2} ${top}Z`, C.white,
      { shade: `M${x + w / 2 + 1} ${top - 2}H${x + w + 2}V48H${x + w / 2 + 1}Z`, light: rect(x + 2.5, top + 3, 2, 40 - top) }) +
      `<path d="M${x + 0.8} ${top + 12}H${x + w - 0.8}M${x + 1.3} ${top + 24}H${x + w - 1.3}" stroke="${C.teal[1]}" stroke-width="2.6"/>` +
      `<path d="M${x + 2} ${top}H${x + w - 2}Q${x + w} ${top} ${x + w} ${top + 3}L${x + w - 2} 46H${x + 2}L${x} ${top + 3}Q${x} ${top} ${x + 2} ${top}Z" fill="none" ${S(2.8)}/>`;
    return wing(12, 10, 16) + wing(34, 4, 18) +
      shape('M3 46H54L62 41L55 58H10Z', C.navy, { shade: 'M0 53H64V64H0Z', light: rect(8, 47.4, 30, 1.6) }) +
      `<path d="M4.5 46.5H54.5L60 43" fill="none" stroke="${C.teal[1]}" stroke-width="2" stroke-linecap="round"/>`;
  },
  // Longue-vue (menu ☰ → Affichage, émoji 👁 : ce que l'on voit à l'écran) : tubes de laiton qui coulissent, fût
  // de bois cerclé de laiton, pare-soleil au bout ; pointée vers le haut, à droite.
  longue_vue: () => rot(-35, 32, 32,
    shape(rect(3, 26.5, 15, 11, 2), C.brass, { shade: rect(0, 32.8, 64, 14), light: rect(5.5, 28.6, 10, 1.8) }) +
    shape(rect(16, 24.5, 18, 15, 2), C.brass, { shade: rect(0, 33.4, 64, 14), light: rect(18.5, 26.8, 13, 2) }) +
    shape(rect(32, 21.5, 19, 21, 3), C.wood, { shade: rect(0, 34, 64, 14), light: rect(34.5, 24.2, 14, 2.2) }) +
    shape(rect(36, 20.5, 4.5, 23, 1.2), C.brass, { shade: rect(0, 34, 64, 14), w: 2.4 }) +
    shape(rect(49.5, 19, 11, 26, 3), C.brass, { shade: rect(0, 34, 64, 14), light: rect(51.8, 21.6, 6.4, 2) })),
  // Propulsion électrique (étape 2032) : pile debout, éclair jaune.
  electrique: () =>
    shape(rect(25, 4, 14, 6, 1.5), C.steel, { shade: rect(32, 2, 8, 9) }) +
    shape(rect(14, 9, 36, 51, 5), C.teal, { shade: rect(36, 6, 16, 56), light: rect(17, 13, 3, 42) }) +
    shape('M35 14L20 36H31L27 55L44 30H33L37 14Z', YEL, { shade: 'M32 30H46V40H32Z', light: 'M34 17L24 33H27Z' }),
  // Visage du capitaine (casquette blanche, barbe) : l'ancien dessin de 🧑, gardé pour « nation de marins » (port d'attache).
  capitaine_face: () => shape(circ(32, 37, 15), SKIN, { shade: 'M33 20H50V56H33Z' }) +
    shape('M17 37Q16 55 32 57Q48 55 47 37Q44 47 32 47Q20 47 17 37Z', C.white, { shade: 'M33 36H50V60H33Z' }) +
    `<path d="M26 47Q32 44 38 47" fill="none" stroke="${C.white[0]}" stroke-width="3" stroke-linecap="round"/>` +
    `<circle cx="26.5" cy="37" r="2" fill="${K}"/><circle cx="37.5" cy="37" r="2" fill="${K}"/>` +
    shape('M12 22Q11 11 32 9Q53 11 52 22Z', C.white, { shade: 'M34 6H56V24H34Z' }) + shape(rect(15, 21, 34, 6, 1), C.navy, {}) +
    shape(circ(32, 20, 4), C.brass, { w: 2.2 }) + shape('M16 27H48Q45 32 32 32Q19 32 16 27Z', C.oil, { light: 'M20 28H30V29.4H20Z' }),
  // Trident (le Trident des Sept Mers) : tête compacte à trois fers, une pierre bleue au croisement, long manche.
  trident: () => shape('M32 3L39.5 15H35.8V30H42Q45.6 30 45.6 26V20H41.6L49 8.5L56.4 20H52.6V27.5Q52.6 37.5 42.6 37.5H35.8V61H28.2V37.5H21.4Q11.4 37.5 11.4 27.5V20H7.6L15 8.5L22.4 20H18.4V26Q18.4 30 22 30H28.2V15H24.5Z', C.brass, { shade: 'M33 0H64V64H33Z', light: 'M29.6 13H31.4V59H29.6Z' }) +
    `<path d="M32 27.5L37.5 33.8L32 40L26.5 33.8Z" fill="#3d8fd1" ${S(2.4)}/><path d="M32 30L34.2 33.6L32 34.6L29.6 33.4Z" fill="#a9d7f5"/>`,
  // Haut-de-forme (affaire noire « Passager de marque » : un homme recherché qu'on fait sortir d'un pays sous embargo).
  // Silhouette à contour unique (encre dessous, couleurs dessus) pour rester lisible à 16 px : calotte, ruban rouge, bord.
  haut_de_forme: () => {
    const HAT = ['#2a303b', '#465061', '#8e99ab'];
    const crown = 'M18 12A14 3.6 0 0 1 46 12L44.6 45Q32 49 19.4 45Z', brim = 'M4 45.5Q4 39.5 13 39.5Q19 39.5 19.4 41.5Q32 45 44.6 41.5Q45 39.5 51 39.5Q60 39.5 60 45.5Q60 54 32 54Q4 54 4 45.5Z';
    const els = `<path d="${brim}"/><path d="${crown}"/>`;
    return `<g transform="rotate(-8 32 40)"><g fill="${K}" stroke="${K}" stroke-width="5.5" stroke-linejoin="round">${els}</g>` +
      `<clipPath id="hdfb"><path d="${brim}"/></clipPath><clipPath id="hdfc"><path d="${crown}"/></clipPath>` +
      `<path d="${brim}" fill="${HAT[1]}"/><path d="M0 47H64V60H0Z" fill="${HAT[0]}" clip-path="url(#hdfb)"/>` +
      `<path d="M7 45Q7.5 42 12.5 41.6" fill="none" stroke="${HAT[2]}" stroke-width="2.4" stroke-linecap="round"/>` +
      `<path d="${crown}" fill="${HAT[1]}"/><path d="M35.5 0H64V64H35.5Z" fill="${HAT[0]}" clip-path="url(#hdfc)"/>` +
      `<path d="M21.6 17H25.2L24.4 33H21.1Z" fill="${HAT[2]}" clip-path="url(#hdfc)"/>` +
      `<path d="M18 33.5Q32 37.4 46 33.5V41Q32 45 18 41Z" fill="${C.red[1]}" clip-path="url(#hdfc)"/>` +
      `<path d="M35.5 36.6Q41 36 46 33.5V41Q41 43.4 35.5 44Z" fill="${C.red[0]}" clip-path="url(#hdfc)"/>` +
      `<path d="M21.6 35.4Q25 36.4 28.6 36.9" fill="none" stroke="${C.red[2]}" stroke-width="1.6" stroke-linecap="round"/>` +
      `<ellipse cx="32" cy="12" rx="12.4" ry="2.4" fill="${HAT[2]}"/>` +
      `<path d="M19.4 45Q32 49 44.6 45" fill="none" stroke="${K}" stroke-width="2.2" stroke-linecap="round"/></g>`;
  },
});
