// Les cinq conseillers (portraits approuvés, fresh-run v4) pour le bouton « Conseil » du rail, dans le style lisse des
// icônes du jeu (tools/icons) : grille de 64, contour encre, un aplat, une ombre (côté droit, la lumière vient d'en haut
// à gauche comme dans les portraits) et un reflet. Visages de face, symétriques autour de x = 32 (nez centré).
// API : ADVISOR_ICONS.<id>() → SVG intérieur (sans <svg>), posé par advisorIcon (ui/advisors.js). Planche validée par le
// propriétaire le 2026-12-07.
const K = '#1c2a33';
const AX = 32;
const S = (w = 3) => `stroke="${K}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
let uid = 0;
// Forme + ombre + reflet découpés dedans, contour encre par-dessus.
function shape(d, col, { shade, light, w = 3 } = {}) {
  const id = 'adv' + (++uid);
  return `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${col[1]}"/>` +
    (shade ? `<path d="${shade}" fill="${col[0]}" clip-path="url(#${id})"/>` : '') +
    (light ? `<path d="${light}" fill="${col[2]}" clip-path="url(#${id})"/>` : '') +
    `<path d="${d}" fill="none" ${S(w)}/>`;
}
// Motif découpé dans une forme (rayures, plis), puis le contour.
function inside(d, fillCol, inner, w = 3) {
  const id = 'adv' + (++uid);
  return `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${fillCol}"/><g clip-path="url(#${id})">${inner}</g><path d="${d}" fill="none" ${S(w)}/>`;
}
const rect = (x, y, w, h, r = 0) => `M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x + r}Q${x} ${y + h} ${x} ${y + h - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z`;
const circ = (cx, cy, r) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const line = (d, c, w) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const dot = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
// Polygone symétrique : moitié gauche de haut en bas, la droite en miroir autour de l'axe.
const symPoly = (half) => { const all = [...half, ...half.slice().reverse().map(([x, y]) => [2 * AX - x, y])]; return 'M' + all.map(([x, y]) => `${+x.toFixed(2)} ${+y.toFixed(2)}`).join('L') + 'Z'; };

// ---------- Couleurs (ombre, aplat, reflet), reprises des portraits v4 ----------
const WHITE = ['#c3cbd5', '#f2f4f6', '#ffffff'];
const SHADE_R = 'M38.5 10H50V50H38.5Z'; // moitié droite du visage dans l'ombre
// Tête de face : visage, oreilles, ombre côté droit, reflet sur le front à gauche.
const FACE = 'M21 25Q21 14 32 14Q43 14 43 25V31Q43 43.5 32 44.5Q21 43.5 21 31Z';
const FACE_NARROW = 'M22 25Q22 14.5 32 14.5Q42 14.5 42 25V31Q42 43 32 44Q22 43 22 31Z';
const FACE_ANGULAR = 'M21 24Q21 15 32 15Q43 15 43 24V35L37.6 44.5H26.4L21 35Z'; // mâchoire qui part haut, menton plat
const head = (skin, { d = FACE, ears = true, earX = 21 } = {}) =>
  (ears ? shape(circ(earX - 0.5, 31, 3), skin, {}) + shape(circ(2 * AX - earX + 0.5, 31, 3), skin, { shade: 'M40 25H50V37H40Z' }) : '') +
  shape(d, skin, { shade: SHADE_R, light: 'M24 21Q26.5 16.4 31 16.2Q26.6 18.8 25.6 24Z' });
const neck = (skin, w = 10) => shape(rect(AX - w / 2, 39, w, 11, 2), skin, { shade: `M${AX - w / 2} 39H${AX + w / 2}V44H${AX - w / 2}Z` });
// Yeux symétriques : blanc des deux côtés de l'iris, reflet du même côté (haut gauche) dans les deux yeux.
function eyes(iris, { narrow = false, lid = true } = {}) {
  const wh = narrow ? 'M23.8 29.6Q27 27.6 30.2 29.6Q27 30.9 23.8 29.6ZM33.8 29.6Q37 27.6 40.2 29.6Q37 30.9 33.8 29.6Z'
    : 'M23.6 29.4Q27 26 30.4 29.4Q27 31.6 23.6 29.4ZM33.6 29.4Q37 26 40.4 29.4Q37 31.6 33.6 29.4Z';
  const r = narrow ? 1.45 : 1.85;
  return `<path d="${wh}" fill="#ffffff"/>` + dot(27, 29.3, r, iris) + dot(37, 29.3, r, iris) +
    dot(27, 29.3, r * 0.45, '#101418') + dot(37, 29.3, r * 0.45, '#101418') +
    dot(26.3, 28.6, 0.5, '#ffffff') + dot(36.3, 28.6, 0.5, '#ffffff') +
    (lid ? line(narrow ? 'M23.4 29.4Q27 27 30.6 29.2M33.4 29.2Q37 27 40.6 29.4' : 'M23.4 29.1Q27 25.8 30.6 28.8M33.4 28.8Q37 25.8 40.6 29.1', K, 1.8) : '');
}
// Nez discret, centré : arête et base symétriques.
const nose = (skin) => line('M32 31.2V34.6', skin[0], 1) + line('M30.3 35.4Q32 36.7 33.7 35.4', skin[0], 1.3);
// Bouche souriante dents visibles, symétrique.
const grin = (lip = '#5a1c24') => `<path d="M27 36.6Q32 38 37 36.6Q36.2 41.2 32 41.4Q27.8 41.2 27 36.6Z" fill="${lip}" ${S(1.6)}/>` +
  `<path d="M28 37.3Q32 38.2 36 37.3L35.6 39Q32 39.6 28.4 39Z" fill="#ffffff"/>`;

// =====================================================================================================
// Max Mako : cheveux plaqués volumineux, yeux bleus, sourire carnassier, costume marine rayé, cravate noire à fines
// lignes jaunes en biais, vieux téléphone à antenne dans la main (doigts de longueurs différentes, montre en or).
// =====================================================================================================
const MAX = { skin: ['#c98a6c', '#eeb08e', '#fcd4b6'], hair: ['#7a5228', '#b48443', '#e6bd6c'], suit: ['#1b2a4d', '#2c4474', '#5674a6'],
  phone: ['#16181c', '#2e3238', '#6a707a'], gold: ['#b07d22', '#f0c44a', '#fff0a8'] };
const max = () =>
  inside('M8 64Q9 52 22 48.5L32 53L42 48.5Q55 52 56 64Z', MAX.suit[1],
    `<path d="M38 46H60V66H38Z" fill="${MAX.suit[0]}"/><path d="M14 57Q16 52 21 50.5Q17 54 16 58Z" fill="${MAX.suit[2]}"/>` +
    [13, 17, 21, 43, 47, 51].map((x) => line(`M${x} 46V66`, '#8ea6cc', 0.5)).join('')) +
  shape('M24.5 48.5L32 57.5L39.5 48.5L32 50.5Z', WHITE, { shade: 'M32 46H44V60H32Z' }) +
  inside('M30 52.6H34L35.4 63.5H28.6Z', '#141416', line('M27 57.6L37 53.2M27 61.8L37 57.4', '#f5c518', 1.1), 2.2) +
  neck(MAX.skin) + head(MAX.skin) +
  shape('M20.5 27Q18 13 26 9Q32 5.6 38 9Q46 13 43.5 27Q42.6 20 38.6 18.4Q32 16.8 25.4 18.4Q21.4 20 20.5 27Z', MAX.hair,
    { shade: 'M38 4H50V30H38Z', light: 'M24 14Q28 8.6 35 8.4Q29 10.6 25.2 16Z' }) +
  line('M25.4 17.4Q28 12.2 33.6 10.4M30.2 17.2Q33 12.4 38.6 11.6M35.4 17.6Q37.6 14.4 41.6 14', MAX.hair[0], 1.4) +
  line('M23.6 24.6Q27 22.4 30.4 23.8M33.6 23.8Q37 22.4 40.4 24.6', '#6b4522', 2.2) + eyes('#3f8fd8') + nose(MAX.skin) + grin() +
  // téléphone à antenne et main qui le tient
  line('M10.5 22.5V12.5', K, 3.2) +
  shape(rect(4, 20, 10, 25, 2), MAX.phone, { shade: 'M10 18H16V47H10Z', light: rect(6, 22.6, 6, 4, 1) }) +
  `<path d="M6.4 23H11.6V26.4H6.4Z" fill="#93a57a"/>` +
  line('M6.6 30.5H7.4M9 30.5H9.8M11.4 30.5H12.2M6.6 33.5H7.4M9 33.5H9.8M11.4 33.5H12.2', MAX.phone[2], 1.4) +
  shape('M2.6 41.6Q2.4 37 6.4 37H12.6Q16.6 37 16.6 41V46.4Q16.6 50.4 12.6 50.4H7Q2.8 50.4 2.6 46.4Z', MAX.skin, { shade: 'M11.6 35H19V52H11.6Z' }) +
  line('M3.4 40.6H9.6M3 43.6H11M3.6 46.6H8.8', MAX.skin[0], 1.2) + // doigts de longueurs différentes
  shape('M13.6 37.6Q15.6 33.4 17 34Q18.2 34.8 16.6 39.4Z', MAX.skin, { w: 1.8 }) + // pouce sur le bord droit
  shape(rect(4.2, 49.6, 11.4, 4, 1.4), MAX.gold, { shade: 'M10 48H18V55H10Z' });

// =====================================================================================================
// Prince Zafir : ghutra tout blanc qui tombe sur les épaules, agal noir à double cordon, barbe noire taillée, regard dur,
// bisht noir bordé d'or sur le thobe blanc ; faucon sur son gant de fauconnier, à droite.
// =====================================================================================================
const ZAF = { skin: ['#9c6440', '#c98d62', '#e8b48a'], beard: ['#0b0807', '#1d1612', '#3a2c24'], bisht: ['#151210', '#2a2420', '#50463d'],
  gold: ['#a8781e', '#e6b84a', '#fff0a8'], slate: ['#323b4c', '#4b5870', '#7486a0'], cream: ['#cbbd9c', '#efe4cc', '#fffaf0'], glove: ['#6a4024', '#93603a', '#b98452'] };
const zafir = () =>
  shape('M7 64Q8 52 21 48.5L32 52L43 48.5Q56 52 57 64Z', ZAF.bisht, { shade: 'M39 46H60V66H39Z', light: 'M12 57Q14 52 19 50.5Q15 54 14 58Z' }) +
  shape('M26 49.5L32 52L38 49.5L36.6 64H27.4Z', WHITE, { shade: 'M32.5 48H41V66H32.5Z' }) +
  line('M26.2 50.5L27.6 63.5M37.8 50.5L36.4 63.5', ZAF.gold[1], 2.2) +
  inside('M13 55Q11 33 15.6 19Q19.6 6 32 6Q44.4 6 48.4 19Q53 33 51 55Q45 51 42 42H22Q19 51 13 55Z', WHITE[1],
    `<path d="M41 4H60V60H41Z" fill="${WHITE[0]}"/>` + line('M17.4 33V51M20.4 38V48M46.6 33V51M43.6 38V48', WHITE[0], 1.2), 2.6) +
  neck(ZAF.skin) + head(ZAF.skin, { ears: false }) +
  shape('M22 33Q22.5 45.6 32 45.6Q41.5 45.6 42 33Q40 38.6 32 38.2Q24 38.6 22 33Z', ZAF.beard, { shade: 'M37.5 30H46V48H37.5Z' }) +
  shape('M26.6 36.4Q32 33.8 37.4 36.4Q35 37.6 32 37Q29 37.6 26.6 36.4Z', ZAF.beard, { w: 1.6 }) +
  line('M29.2 40.2H34.8', '#9a5442', 1.6) +
  inside('M18 26Q17.4 8 32 8Q46.6 8 46 26Q43 20.2 32 20.2Q21 20.2 18 26Z', WHITE[1],
    `<path d="M40 4H50V30H40Z" fill="${WHITE[0]}"/><path d="M22.6 19.4Q27 17.4 31 17.6Q26.6 18.6 23.6 21Z" fill="#ffffff"/>`, 2.6) +
  // agal noir à double cordon posé haut sur le crâne, le ghutra blanc encadre le front dessous
  line('M18.2 14Q32 8.6 45.8 14', K, 2.7) + line('M18.4 17.3Q32 11.9 45.6 17.3', K, 2.7) +
  eyes('#4a2a16', { narrow: true }) + line('M23.2 23.4L30.4 25.6M33.6 25.6L40.8 23.4', K, 2.6) + nose(ZAF.skin) +
  // faucon sur le gant (à droite), tourné vers le prince : capuchon ardoise, joue claire barrée d'une moustache sombre,
  // grand plastron crème moucheté, bec jaune crochu, cercle jaune autour de l'œil
  shape('M47.6 57Q47 53 50.4 52.4H58.4Q62.4 52.6 62.4 56.4Q62.2 60 58.4 60H50.6Q47.8 60 47.6 57Z', ZAF.glove, { shade: 'M56.6 50H64V62H56.6Z', light: 'M49.6 55Q50.4 53.8 52.4 53.8Q50.8 54.8 50.4 56.2Z' }) +
  shape('M49.4 52.6Q47.4 44.6 49.6 39Q51.4 34.6 55.4 34.4Q60 34.6 61 39.6Q62 45.4 60 52.6Z', ZAF.slate, { shade: 'M58.4 33H64V54H58.4Z' }) +
  shape('M51 52Q49.8 45.6 51.6 40.8H57Q58.8 45.6 57.8 52Z', ZAF.cream, { shade: 'M56.4 40H60V53H56.4Z', w: 1.4 }) +
  line('M52.6 44.4L53.8 44.8M55.4 44.6L56.6 44.2M52.4 47.6L53.6 48M55.2 47.8L56.4 47.4M53.6 50.4L54.8 50.6', ZAF.slate[0], 1.1) +
  shape('M49.4 37.8Q49.6 31.2 54.8 30.8Q60 30.8 60.4 35.4Q60.2 39 56.4 40.2H51.2Z', ZAF.slate, { shade: 'M57.4 29H62V41H57.4Z', light: 'M51 34.2Q51.8 32 54.2 31.8Q52.4 33 52.2 35Z', w: 1.8 }) +
  `<path d="M50.6 35.8Q51.8 34.4 54 35.2Q55.2 37.8 53.8 40.2H51.6Q50.4 38 50.6 35.8Z" fill="${ZAF.cream[1]}"/>` +
  line('M53.6 35.6Q53 37.8 53.8 40', '#1a1e28', 1.4) +
  `<path d="M50 34.4L46.8 35.4Q46.2 37.2 47.8 38.2L50.4 37.2Z" fill="${ZAF.gold[1]}" ${S(1.2)}/>` +
  dot(52.4, 34.2, 1.4, ZAF.gold[1]) + dot(52.4, 34.2, 0.75, '#0a0a0c') + dot(52.1, 33.9, 0.25, '#ffffff') +
  line('M52.2 52.8V54.6M56.6 52.8V54.6', ZAF.gold[0], 1.4);

// =====================================================================================================
// Grace Hautecœur : silhouette fine, cheveux aux épaules avec frange balayée (raie à droite), sourire franc, rang de
// perles, robe framboise sans manches (épaules et bras nus).
// =====================================================================================================
const GRA = { skin: ['#6a3a25', '#925539', '#b8774c'], hair: ['#0e0807', '#2a1a14', '#5a3a2a'], dress: ['#8c1d45', '#c22e62', '#f08aac'] };
const grace = () =>
  shape('M16 47Q12 30 17 18Q22 9 32 9Q42 9 47 18Q52 30 48 47Q44 50 40 45H24Q20 50 16 47Z', GRA.hair, { shade: 'M40 6H56V52H40Z' }) +
  shape('M11 64Q12 53.5 22 50.6L32 51.4L42 50.6Q52 53.5 53 64Z', GRA.skin, { shade: 'M41 48H58V66H41Z', light: 'M15 57Q17 53.6 21 52.6Q17.6 55.6 17 59Z' }) +
  shape('M18.6 64Q18.6 56.4 22 54.6Q32 58.6 42 54.6Q45.4 56.4 45.4 64Z', GRA.dress, { shade: 'M37 50H50V66H37Z', light: 'M21 59Q22 56.4 25 56.2Q22.4 57.8 22 61Z' }) +
  line('M18.4 56.4V64M45.6 56.4V64', GRA.skin[0], 1.2) + // bras détachés du buste
  neck(GRA.skin, 9) +
  [23.4, 26.4, 29.6, 32, 34.4, 37.6, 40.6].map((x, i) => `<circle cx="${x}" cy="${51.4 + Math.sin((i / 6) * Math.PI) * 2.2}" r="1.45" fill="#fdf9f2" stroke="${K}" stroke-width="0.9"/>`).join('') +
  head(GRA.skin, { d: FACE_NARROW, ears: false }) +
  shape('M20 34Q18 13 28 10.4Q43 9 45.6 22Q46.2 30 44.6 37Q43.6 25 39.4 19.6Q37 17.6 37.2 15Q31 21.4 23.8 21.8Q21.4 26 21.6 34Z', GRA.hair,
    { shade: 'M39 8H50V40H39Z', light: 'M24.4 14.6Q28.4 11.2 35.6 11Q29.4 13.4 25.6 17Z' }) +
  line('M26.4 20.6Q31 18.6 35.4 15.6M24.4 19Q28 17.4 31.2 15', GRA.hair[0], 1.2) + // mèches de la frange
  line('M24 24.2Q27 21.8 30.4 23.2M33.6 23.2Q37 21.8 40 24.2', K, 1.8) + eyes('#6a3a1a') + line('M23 27.8L22.2 26.8M41 27.8L41.8 26.8', K, 1.4) +
  nose(GRA.skin) + grin('#5a1c24') + line('M29.4 41.8Q32 42.8 34.6 41.8', '#b84f68', 1.4) +
  dot(21.6, 37.4, 1.1, '#fdf9f2') + dot(42.4, 37.4, 1.1, '#d8d0c4');

// =====================================================================================================
// Leo Kwan : poivre et sel coiffé en arrière, golfes aux tempes, lunettes rectangulaires fines, sourire enthousiaste,
// blouson de cuir noir brillant aux épaules larges, t-shirt noir.
// =====================================================================================================
const LEO = { skin: ['#b07554', '#d9a27a', '#f0c49c'], hair: ['#4a4b52', '#9a9ca5', '#dcdee3'], leather: ['#141418', '#2a2c34', '#8a90a0'] };
const leo = () =>
  shape('M3 64Q3 51 19 47.6L32 50.6L45 47.6Q61 51 61 64Z', LEO.leather, { shade: 'M39 46H66V66H39Z', light: 'M7 56Q9 50.6 17 49.4Q11 52.4 9.4 57Z' }) +
  shape('M26.5 49L32 51.5L37.5 49L36.5 64H27.5Z', ['#08080a', '#141417', '#2a2a30'], { shade: 'M32.5 48H41V66H32.5Z' }) +
  shape('M19 48.8L26.5 46.6L29.5 58L27 64H22Z', LEO.leather, { light: 'M20.6 49.8L26 48.2L27.4 53Z' }) +
  shape('M45 48.8L37.5 46.6L34.5 58L37 64H42Z', LEO.leather, { shade: 'M37 46H47V66H37Z' }) +
  line('M8.6 60Q10 55 14.6 52.6', LEO.leather[2], 1.2) + // reflet du cuir
  neck(LEO.skin) + head(LEO.skin) +
  shape('M20.5 27Q19 13 27 9.4Q32 7.4 37 9.4Q45 13 43.5 27Q42.6 21.4 40.2 19.8Q38.8 16.8 36 18.2Q32 17 28 18.2Q25.2 16.8 23.8 19.8Q21.4 21.4 20.5 27Z', LEO.hair,
    { shade: 'M38 4H50V30H38Z', light: 'M24.6 13.4Q28.4 9.4 35 9.2Q29.4 11 25.8 15.4Z' }) +
  line('M25.4 16.6Q28.6 11.6 34.4 10.6M30.4 17.4Q33.4 12.6 39.4 12.6', LEO.hair[0], 1.2) + line('M28 13.6Q31 10.8 35.6 10.4M34.4 16.6Q37 13.8 41 14.4', LEO.hair[2], 0.9) +
  line('M23.8 23.6Q27 22 30.2 23M33.8 23Q37 22 40.2 23.6', '#6a6b72', 1.8) + eyes('#3a2414', { lid: false }) +
  line('M22.6 32.8Q24 33.8 25.4 33.2M38.6 33.2Q40 33.8 41.4 32.8', LEO.skin[0], 0.9) + // pattes d'oie légères
  line('M26 35.4Q25.2 37.4 25.8 39M38 35.4Q38.8 37.4 38.2 39', LEO.skin[0], 0.9) + // sillons nez-bouche
  `<path d="M22.6 26.6H30.8V31.8H22.6ZM33.2 26.6H41.4V31.8H33.2ZM30.8 28.2H33.2M22.6 27.6L20.4 27.2M41.4 27.6L43.6 27.2" fill="none" stroke="#23252c" stroke-width="1.15" stroke-linejoin="round"/>` +
  line('M24 27.9L25.6 27.9', '#e6f2fa', 1.1) + nose(LEO.skin) + grin();

// =====================================================================================================
// Viktor Grom : brosse blonde hérissée, mâchoire anguleuse qui part haut et menton plat, yeux bleu glacier plissés,
// sourcils bas qui plongent vers le nez, bouche plate ; sous-pull noir, gilet porte-plaques gris anthracite, radio,
// oreillette à fil spiralé. Aucun insigne.
// =====================================================================================================
const VIK = { skin: ['#ad8380', '#e4b9a8', '#f8dccf'], hair: ['#b49a52', '#e8d38a', '#fbf3c8'], base: ['#0b0c0e', '#1c1e22', '#3a3e45'], vest: ['#2f3338', '#4a5058', '#7c838d'] };
const spikes = // pointes inégales et serrées, en éventail, plus hautes au milieu (brosse hérissée, pas une couronne)
  'M20.6 25L20.4 15.4L19.2 12.6L22.2 13.4L22 9.8L24.6 12L25.6 7.6L27.6 11L29.4 6.4L30.8 10.4L32.4 5.6L33.6 10.2L35.6 6.6' +
  'L36.4 11L38.8 7.8L39 12L42 9.6L41.6 13.4L44.8 12.8L43.6 15.6L43.4 25Q42.4 20 39 19.4H25Q21.6 20 20.6 25Z';
const viktor = () =>
  shape('M8 64Q9 52 22 48.5H42Q55 52 56 64Z', VIK.base, { shade: 'M39 46H60V66H39Z', light: 'M13 57Q15 52 20 50.5Q16 54 15 58Z' }) +
  shape('M17 64V54.5Q17 51 21 50.5L26 50V53.5H38V50L43 50.5Q47 51 47 54.5V64Z', VIK.vest, { shade: 'M35 48H50V66H35Z', light: 'M19 53Q20 51.5 22 51.4V55Z' }) +
  line('M19.5 57.4H44.5M19.5 60.8H44.5', VIK.vest[0], 1.3) +
  shape(rect(20.5, 56.6, 7, 7.4, 1), VIK.vest, { shade: 'M24.6 55H29V65H24.6Z' }) + shape(rect(28.5, 56.6, 7, 7.4, 1), VIK.vest, { shade: 'M32.6 55H37V65H32.6Z' }) +
  shape(rect(36.5, 56.6, 7, 7.4, 1), VIK.vest, { shade: 'M40.6 55H45V65H40.6Z' }) +
  line('M18.6 51V41.6', K, 2) + shape(rect(16.4, 50.4, 4.6, 7, 1), VIK.base, {}) + dot(18.7, 52.6, 0.7, '#f0a83a') +
  shape(rect(26, 39, 12, 12.5, 2), VIK.base, { shade: 'M32.5 38H40V52H32.5Z' }) +
  head(VIK.skin, { d: FACE_ANGULAR }) +
  line('M22.6 36.6L27 43.4', VIK.skin[0], 1) + // arête de mâchoire côté lumière
  shape(spikes, VIK.hair, { shade: 'M38 4H48V28H38Z', light: 'M21.6 15.4L24.6 12L25.6 7.6L27.6 11L29.4 6.4L30.4 11.6Q26 13.4 23 17Z', w: 2.4 }) +
  line('M23.2 23.4L30.6 25.4M33.4 25.4L40.8 23.4', '#7a5e24', 2.6) + eyes('#7cc4f0', { narrow: true }) + nose(VIK.skin) +
  line('M28.4 38.6H35.6', K, 2) +
  shape(circ(19.6, 32.4, 2.1), VIK.base, { w: 1.6 }) + line('M19.4 35V37L20.4 38L19.4 39L20.4 40L19.4 41L20.4 42L19.6 43.4', K, 1.2);

// petruta : l'icône du prince Zafir, provisoire, jusqu'à la sienne.
export const ADVISOR_ICONS = { max, petruta: zafir, grace, leo, viktor };
