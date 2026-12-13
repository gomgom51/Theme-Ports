// Les logos des chantiers navals (choix du propriétaire, 2026-12-13 : « pensez à ce qu'une vraie entreprise
// utiliserait ») : une marque d'entreprise, un symbole géométrique plein à deux tons (couleur du chantier + encre), tiré
// du métier de construire des navires et du nom de la marque (ui/yards.js BRANDS). Le symbole seul va sur les boutons
// des chantiers ; la plaque d'acier rivetée (le symbole peint, le nom court sur un bandeau) sur la plaque du chantier et
// l'étiquette des fenêtres de commande. Couleurs hors des couleurs des victoires, de --teal et de --navy.
// Dessins dans une boîte 100 × 100.
const INK = '#1c2a33';
const LOGOS = {
  // Yunhai, « mer de nuages » : les nuages en bandes arrondies, comme sur les vieilles soieries, au-dessus de la quille.
  shanghai: { c: '#c7362b', name: 'YUNHAI', svg: (c, k) => `<rect x="34" y="12" width="44" height="12" rx="6" fill="${c}"/><rect x="12" y="30" width="62" height="12" rx="6" fill="${c}"/>
    <rect x="30" y="48" width="58" height="12" rx="6" fill="${c}"/><rect x="18" y="66" width="44" height="12" rx="6" fill="${c}"/>
    <rect x="8" y="84" width="84" height="7" fill="${k}"/>` },
  // Gorae, « baleine » : la queue en deux lames d'acier qui sortent de la ligne de quille.
  busan: { c: '#34508a', name: 'GORAE', svg: (c, k) => `<path d="M47 74 L47 50 C40 50 25 44 10 22 C30 28 42 34 50 42 C58 34 70 28 90 22 C75 44 60 50 53 50 L53 74 Z" fill="${c}"/>
    <path d="M50 42 L46 48 L54 48 Z" fill="${c}"/><rect x="10" y="78" width="36" height="8" fill="${k}"/><rect x="54" y="78" width="36" height="8" fill="${k}"/>` },
  // Tsuru, « grue » (l'oiseau et l'engin) : un seul trait pour la flèche et le cou, un T pour le nom.
  yokohama: { c: '#b3233f', name: 'TSURU', svg: (c, k) => `<path d="M30 88 L30 30 L14 36 L14 28 L34 18 L92 6 L92 15 L40 27 L40 88 Z" fill="${c}"/>
    <path d="M84 14 L84 46" stroke="${k}" stroke-width="3"/><path d="M78 46 H90 L87 54 H81 Z" fill="${k}"/><rect x="22" y="84" width="26" height="6" fill="${k}"/>` },
  // Lion Marine : la tête du lion taillée à facettes, de profil, crinière en chevrons.
  singapour: { c: '#2f6f8f', name: 'LION MARINE', svg: (c, k) => `<path d="M22 16 L58 10 L82 26 L88 56 L70 86 L32 88 L12 64 L10 34 Z" fill="${c}"/>
    <path d="M46 34 L74 34 L92 52 L82 60 L72 58 L68 72 L50 74 L42 56 Z" fill="#fff"/>
    <path d="M62 42 L72 42 L66 48 Z" fill="${k}"/><path d="M82 52 L92 52 L84 58 Z" fill="${k}"/>
    <path d="M18 34 L30 44 L16 50 M18 60 L32 60 L22 72 M30 18 L38 32 L24 28" fill="none" stroke="#fff" stroke-width="3.2" stroke-linejoin="miter"/>` },
  // Dhow & Steel : la voile latine, et la coque en poutre d'acier (profilé en I).
  dubai: { c: '#9a5a26', name: 'DHOW & STEEL', svg: (c, k) => `<path d="M32 8 L88 58 L24 62 C32 46 35 28 32 8 Z" fill="${c}"/>
    <path d="M38 20 L78 56" stroke="#fff" stroke-width="3"/>
    <rect x="10" y="68" width="80" height="6" fill="${k}"/><rect x="44" y="74" width="12" height="8" fill="${k}"/><rect x="16" y="82" width="68" height="6" fill="${k}"/>` },
  // Oranjewerf : le maître-couple, le dessin d'où part toute coque, en O d'Oranje, la flottaison en travers.
  rotterdam: { c: '#e07a1f', name: 'ORANJEWERF', svg: (c, k) => `<path fill-rule="evenodd" fill="${c}" d="M14 18 H86 V50 C86 74 70 88 50 88 C30 88 14 74 14 50 Z M28 32 H72 V50 C72 64 63 74 50 74 C37 74 28 64 28 50 Z"/>
    <rect x="4" y="54" width="92" height="7" fill="${k}"/>` },
  // Ras Laffan Gas Yards : les trois dômes d'un méthanier sur leur pont, la coque dessous.
  ras_laffan: { c: '#7d1d3f', name: 'RAS LAFFAN', svg: (c, k) => `${[22, 50, 78].map((x) => `<path d="M${x - 13} 54 A13 13 0 0 1 ${x + 13} 54 Z" fill="${c}"/>`).join('')}
    <rect x="6" y="56" width="88" height="7" fill="${k}"/><path d="M8 68 H92 L82 86 H18 Z" fill="${c}"/>` },
  // Carmel : le mont au-dessus de la quille, l'étrave pointée vers la mer.
  haifa: { c: '#5f7a2e', name: 'CARMEL', svg: (c, k) => `<path d="M8 70 L40 20 L56 44 L68 30 L92 70 Z" fill="${c}"/>
    <path d="M40 20 L48 33 L42 30 L36 36 L33 31 Z" fill="#fff"/>
    <path d="M6 76 H84 L94 66 L90 88 H6 Z" fill="${k}"/>` },
  // Bursztyn, « ambre » : la gemme taillée, des membrures de coque emboîtées dedans.
  gdansk: { c: '#c9821c', name: 'BURSZTYN', svg: (c, k) => `<path d="M50 6 L88 27 L88 71 L50 94 L12 71 L12 27 Z" fill="${c}"/>
    <path d="M30 30 V54 Q30 72 50 74 Q70 72 70 54 V30 M40 30 V52 Q40 62 50 63 Q60 62 60 52 V30" fill="none" stroke="#fff" stroke-width="4.5"/>
    <rect x="22" y="24" width="56" height="6" fill="${k}"/>` },
};

// La couleur d'un chantier (sa plaque, son étiquette, son slogan) ; null pour un chantier inconnu.
export const yardColor = (yard) => LOGOS[yard]?.c || null;

// Le symbole seul (SVG), pour les boutons et les petites places.
export function yardMark(yard) {
  const L = LOGOS[yard];
  return L ? `<svg viewBox="0 0 100 100" aria-hidden="true">${L.svg(L.c, INK)}</svg>` : '';
}

// La plaque d'acier rivetée : le symbole peint, le nom court sur un bandeau à la couleur du chantier.
export function yardPlate(yard) {
  const L = LOGOS[yard];
  if (!L) return '';
  const g = `yard-steel-${yard}`, fs = L.name.length > 10 ? 8.4 : L.name.length > 7 ? 9.6 : 12.5;
  const rivet = ([x, y]) => `<circle cx="${x}" cy="${y}" r="1.8" fill="#8d887d"/><circle cx="${x - 0.5}" cy="${y - 0.5}" r="0.8" fill="#fff"/>`;
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eeebe4"/><stop offset="1" stop-color="#bdb9af"/></linearGradient></defs>
    <path d="M6 5 H94 V64 C94 83 74 93 50 98 C26 93 6 83 6 64 Z" fill="${INK}"/><path d="M10 9 H90 V63 C90 79 72 88 50 93 C28 88 10 79 10 63 Z" fill="url(#${g})"/>
    ${[[16, 15], [84, 15]].map(rivet).join('')}
    <g transform="translate(26 12) scale(0.48)">${L.svg(L.c, INK)}</g>
    <rect x="10" y="64" width="80" height="15" fill="${L.c}"/>
    <text x="50" y="${fs < 10 ? 74.8 : 75.5}" text-anchor="middle" font-family="Saira, sans-serif" font-weight="800" font-size="${fs}" fill="#fff" letter-spacing="0.8">${L.name}</text></svg>`;
}
