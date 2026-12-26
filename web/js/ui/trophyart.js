// Trophées des records et preuves sinistres des méfaits : dessins vectoriels détaillés (boîte 48 × 64,
// dégradés), un peu plus fins que le décor, à dessein : on les remarque dans le bureau.
// Chaque dessin reçoit un identifiant unique (u) pour ses dégradés : plusieurs trophées cohabitent
// dans le même dessin du bureau.
import { headFaces } from './trident.js';

let seq = 0;
const uid = () => `ta${(++seq).toString(36)}`;
const f = (n) => Math.round(n * 100) / 100;

// Dégradés communs.
const defs = (u) => `<defs>
  <linearGradient id="${u}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff4b8"/><stop offset=".3" stop-color="#f3c94a"/><stop offset=".65" stop-color="#c9921f"/><stop offset="1" stop-color="#7d5410"/></linearGradient>
  <linearGradient id="${u}gv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0a8"/><stop offset=".45" stop-color="#e2b23a"/><stop offset="1" stop-color="#8c6014"/></linearGradient>
  <linearGradient id="${u}s" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".35" stop-color="#cdd3dc"/><stop offset=".7" stop-color="#8f98a5"/><stop offset="1" stop-color="#5c6470"/></linearGradient>
  <linearGradient id="${u}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a5232"/><stop offset="1" stop-color="#3a2414"/></linearGradient>
  <radialGradient id="${u}glow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff6c4" stop-opacity=".95"/><stop offset="1" stop-color="#fff6c4" stop-opacity="0"/></radialGradient>
</defs>`;
const G = (u) => `url(#${u}g)`, GV = (u) => `url(#${u}gv)`, SV = (u) => `url(#${u}s)`;
// Socle en bois et plaque dorée.
const plinth = (u) => `<rect x="8" y="53" width="32" height="10" rx="1.4" fill="url(#${u}w)"/><rect x="8" y="53" width="32" height="1.2" fill="#9a7048" opacity=".7"/>
  <rect x="11.5" y="49" width="25" height="5" rx="1" fill="#5e3d24"/><rect x="11.5" y="49" width="25" height=".9" fill="#8a6440"/>
  <rect x="17" y="56" width="14" height="4" rx=".6" fill="${G(u)}"/><rect x="18" y="57.4" width="12" height=".6" fill="#7d5410" opacity=".55"/>`;

// ---------- Records ----------
const TRIDENT_FACES = headFaces();
// Proue vue de face (pour l'Armada) : coque en V éclairée d'un côté, ombrée de l'autre, peinture
// rouge sous la flottaison, écubiers, passerelle en retrait, grosse vague d'étrave.
function prow(cx, top, w, h) {
  const keel = top + h, water = top + h * 0.6, sheer = top - h * 0.1;
  const k = (y) => (keel - y) / h; // demi-largeur relative de la coque à la hauteur y
  return `
    <rect x="${f(cx - w * 0.42)}" y="${f(sheer - h * 0.5)}" width="${f(w * 0.84)}" height="${f(h * 0.44)}" rx="${f(w * 0.06)}" fill="#f6f2e6" stroke="#0b1624" stroke-width="${f(w * 0.05)}"/>
    <rect x="${f(cx - w * 0.36)}" y="${f(sheer - h * 0.4)}" width="${f(w * 0.72)}" height="${f(h * 0.08)}" fill="#2c4a63"/>
    <rect x="${f(cx - w * 0.3)}" y="${f(sheer - h * 0.24)}" width="${f(w * 0.6)}" height="${f(h * 0.05)}" fill="#2c4a63" opacity=".7"/>
    <rect x="${f(cx - w * 0.11)}" y="${f(sheer - h * 0.82)}" width="${f(w * 0.22)}" height="${f(h * 0.34)}" fill="#c4362c" stroke="#0b1624" stroke-width="${f(w * 0.04)}"/>
    <rect x="${f(cx - w * 0.11)}" y="${f(sheer - h * 0.82)}" width="${f(w * 0.22)}" height="${f(h * 0.08)}" fill="#1d1d1d"/>
    <path d="M${f(cx - w)} ${top} Q${f(cx - w * 0.5)} ${f(sheer)} ${cx} ${f(sheer)} L${cx} ${f(keel)} Z" fill="#8fb0c8"/>
    <path d="M${cx} ${f(sheer)} Q${f(cx + w * 0.5)} ${f(sheer)} ${f(cx + w)} ${top} L${cx} ${f(keel)} Z" fill="#3b5468"/>
    <path d="M${f(cx - w * k(water))} ${f(water)} L${f(cx + w * k(water))} ${f(water)} L${cx} ${f(keel)} Z" fill="#c4453a"/>
    <path d="M${cx} ${f(water)} L${f(cx + w * k(water))} ${f(water)} L${cx} ${f(keel)} Z" fill="#8c2a20"/>
    <path d="M${f(cx - w)} ${top} Q${f(cx - w * 0.5)} ${f(sheer)} ${cx} ${f(sheer)} Q${f(cx + w * 0.5)} ${f(sheer)} ${f(cx + w)} ${top} L${cx} ${f(keel)} Z" fill="none" stroke="#0b1624" stroke-width="${f(w * 0.06)}" stroke-linejoin="round"/>
    <circle cx="${f(cx - w * 0.36)}" cy="${f(top + h * 0.12)}" r="${f(w * 0.07)}" fill="#0b1624"/><circle cx="${f(cx + w * 0.36)}" cy="${f(top + h * 0.12)}" r="${f(w * 0.07)}" fill="#0b1624"/>
    <path d="M${f(cx - w * 1.1)} ${f(keel - h * 0.02)} q${f(w * 0.3)} ${f(-h * 0.32)} ${f(w * 0.85)} ${f(-h * 0.18)} q${f(-w * 0.1)} ${f(h * 0.2)} ${f(w * 0.25)} ${f(h * 0.2)} q${f(w * 0.35)} 0 ${f(w * 0.25)} ${f(-h * 0.2)} q${f(w * 0.55)} ${f(-h * 0.14)} ${f(w * 0.85)} ${f(h * 0.18)} z" fill="#ffffff"/>
    <path d="M${f(cx - w * 0.9)} ${f(keel - h * 0.12)} l${f(-w * 0.2)} ${f(-h * 0.12)} M${f(cx + w * 0.9)} ${f(keel - h * 0.12)} l${f(w * 0.2)} ${f(-h * 0.12)}" stroke="#ffffff" stroke-width="${f(w * 0.06)}" stroke-linecap="round"/>`;
}
// Les huit marchandises d'avenir en miniature (boîte 64 × 64), d'après leurs cases du marché (tools/icons/more.mjs) mais
// sans ombres : le joueur les reconnaît dans la cloche de « Tout l'avenir à bord ».
const INK = '#1c2a33';
const ink = (w = 3) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round"`;
const crystal = (d, mid) => `<path d="${d}" fill="#b9dcec" ${ink()}/><path d="${mid}" fill="none" stroke="#6f9fbe" stroke-width="1.6"/>`;
const blade = (a) => `<g transform="rotate(${a} 32 24)"><path d="M32 24Q36 20 35 6Q34 -1 32 -2Q30 -1 29.5 6Q29 18 32 24Z" fill="#f4efe2" ${ink(2.6)}/><path d="M30.2 1Q32 -3 33.8 1L34 4H30Z" fill="#c4362c"/></g>`;
const cell = (x) => `<rect x="${x + 3.5}" y="8" width="7" height="6" rx="1.5" fill="#8f9aa0" ${ink()}/><rect x="${x}" y="12" width="14" height="38" rx="3" fill="#2b4d6e" ${ink()}/>
  <path d="M${x + 1.5} 41H${x + 12.5}" stroke="#5df08a" stroke-width="4"/><path d="M${x + 1.5} 34.5H${x + 12.5}" stroke="#5df08a" stroke-width="3"/>
  <path d="M${x + 7} 18.5V25.5M${x + 3.5} 22H${x + 10.5}" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round"/>`;
const FUTURE_MINI = {
  sable_silice: `<g transform="rotate(-24 21 42)">${crystal('M21 16L26.5 25V42H15.5V25Z', 'M21 16V42M15.5 25H26.5')}</g>
    <g transform="rotate(14 38 40)">${crystal('M38 2L46 14V40H30V14Z', 'M38 2V40M30 14H46')}</g>
    <path d="M3 58Q6 43 17 37Q25 33 32 37Q41 32 50 38Q60 45 61 58Z" fill="#e6d3a3" ${ink()}/>`,
  data_center: `<rect x="4" y="16" width="56" height="34" rx="2" fill="#1f8a88" ${ink()}/><path d="M11 20V46M17 20V46M23 20V46M29 20V46" stroke="#1a6365" stroke-width="2"/>
    <rect x="34" y="20" width="22" height="26" rx="1.5" fill="#2e383f" ${ink()}/>
    ${[0, 1, 2, 3].map((i) => `<circle cx="39.5" cy="${27.3 + i * 5.6}" r="1.6" fill="${i % 2 ? '#7fd6ff' : '#5df08a'}"/><circle cx="44" cy="${27.3 + i * 5.6}" r="1.6" fill="#5df08a"/>`).join('')}`,
  verre_metal: `<path d="M14 12L40 6V48L14 54Z" fill="#8fa2c6" ${ink()}/><path d="M26 16L52 10V52L26 58Z" fill="#a9bad8" ${ink()}/>
    <path d="M30 34L46 22M28 42L42 32" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round"/><rect x="8" y="54" width="50" height="6" rx="1.5" fill="#a6582a" ${ink()}/>`,
  pales: `<path d="M29.5 26H34.5L36.5 61H27.5Z" fill="#f4efe2" ${ink()}/><rect x="20" y="58" width="24" height="4" rx="1.5" fill="#8f9aa0" ${ink()}/>
    ${blade(0)}${blade(120)}${blade(240)}<circle cx="32" cy="24" r="4.6" fill="#8f9aa0" ${ink()}/>`,
  hydrogene: `<rect x="25" y="3" width="14" height="8" rx="2" fill="#8f9aa0" ${ink()}/>
    <path d="M16 22Q16 11 32 11Q48 11 48 22V54Q48 59 43 59H21Q16 59 16 54Z" fill="#f4efe2"/><rect x="16" y="26" width="32" height="18" fill="#3b78b8"/>
    <path d="M16 22Q16 11 32 11Q48 11 48 22V54Q48 59 43 59H21Q16 59 16 54Z" fill="none" ${ink()}/>
    <path d="M24 30V40M32 30V40M24 35H32M35.5 34.5Q35.5 32 38 32Q40.5 32 40.5 34.5Q40.5 36.5 35.5 40.5H41" fill="none" stroke="#ffffff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>`,
  methanol: `<path d="M14 10Q14 6 18 6H46Q50 6 50 10V54Q50 58 46 58H18Q14 58 14 54Z" fill="#3f9150" ${ink()}/><path d="M14 18H50M14 46H50" stroke="${INK}" stroke-width="3"/>
    <rect x="20" y="3" width="9" height="5" rx="1.5" fill="#8f9aa0" ${ink()}/>
    <path d="M22 42Q19 29 30 24Q36 21.5 43 21Q43.5 28 40.5 34Q35 43 22 42Z" fill="#ffffff" ${ink()}/><path d="M22.5 41.5Q30 33 39.5 25" fill="none" stroke="#2f6840" stroke-width="2" stroke-linecap="round"/>`,
  vaccins: `<rect x="21" y="4" width="22" height="9" rx="2.5" fill="#c4362c" ${ink()}/><rect x="24" y="12" width="16" height="5" fill="#8f9aa0" ${ink()}/>
    <path d="M18 22Q18 17 24 17H40Q46 17 46 22V54Q46 59 41 59H23Q18 59 18 54Z" fill="#dfe9ee"/><path d="M18 44H46V54Q46 59 41 59H23Q18 59 18 54Z" fill="#d8507a"/>
    <rect x="18" y="27" width="28" height="14" fill="#f4efe2"/><path d="M32 29.5V38.5M27.5 34H36.5" stroke="#c4362c" stroke-width="3.4" stroke-linecap="round"/>
    <path d="M18 22Q18 17 24 17H40Q46 17 46 22V54Q46 59 41 59H23Q18 59 18 54Z" fill="none" ${ink()}/>
    <path d="M54 40V54M48 47H60M49.8 42.8L58.2 51.2M58.2 42.8L49.8 51.2" stroke="#3b78b8" stroke-width="2.4" stroke-linecap="round"/>`,
  batteries: `${cell(9)}${cell(25)}${cell(41)}<rect x="4" y="50" width="56" height="7" rx="1.5" fill="#a6582a" ${ink()}/>`,
};
// Une miniature centrée en (x, y), côté sz.
const futureMini = (id, x, y, sz) => `<g transform="translate(${f(x - sz / 2)} ${f(y - sz / 2)}) scale(${f(sz / 64)})">${FUTURE_MINI[id]}</g>`;
// Rangées de la cloche, de bas en haut : trois, trois, deux marchandises (dans l'ordre de leur arrivée).
const DOME_ROWS = [['sable_silice', 'data_center', 'verre_metal'], ['pales', 'hydrogene', 'methanol'], ['vaccins', 'batteries']];

export const TROPHY_ART = {
  // L'Armada : un médaillon en explosion de vitesse, cinq proues qui en jaillissent.
  armada: (u) => `${plinth(u)}
    <rect x="21" y="42" width="6" height="8" fill="${GV(u)}"/>
    <clipPath id="${u}c"><circle cx="24" cy="23" r="17.2"/></clipPath>
    <circle cx="24" cy="23" r="21" fill="${G(u)}"/><circle cx="24" cy="23" r="19.2" fill="none" stroke="#7d5410" stroke-width=".6"/>
    <g clip-path="url(#${u}c)">
      <rect x="0" y="0" width="48" height="48" fill="#1b3a5c"/>
      ${Array.from({ length: 20 }, (_, k) => { const a = (k / 20) * Math.PI * 2, b = a + Math.PI / 30; return `<path d="M24 21 L${f(24 + Math.cos(a) * 30)} ${f(21 + Math.sin(a) * 30)} L${f(24 + Math.cos(b) * 30)} ${f(21 + Math.sin(b) * 30)} Z" fill="#cfeaff" opacity=".42"/>`; }).join('')}
      <circle cx="24" cy="21" r="12" fill="url(#${u}glow)"/>
      ${prow(9, 23, 2.6, 4.4)}${prow(39, 23, 2.6, 4.4)}${prow(14, 24.5, 4.6, 8)}${prow(34, 24.5, 4.6, 8)}${prow(24, 27, 8.4, 13.5)}
      <rect x="0" y="38.6" width="48" height="10" fill="#14304e" opacity=".55"/>
    </g>
    <circle cx="24" cy="23" r="17.2" fill="none" stroke="#fff4b8" stroke-width=".8" opacity=".7"/>
    <path d="M9 13 a17 17 0 0 1 12 -8" stroke="#fff" stroke-width="1.2" fill="none" opacity=".55" stroke-linecap="round"/>`,
  // L'ami des villes : la clé de la ville, sa couronne murale ciselée dans l'anneau, un ruban bleu canard noué au cou,
  // penchée dans une coupelle de laiton : on voit son panneton de profil (choix du propriétaire 2026-12-20, « tilt the key
  // so we can see more easily it's a key »).
  villes: (u) => `${plinth(u)}
    <rect x="21.6" y="43" width="4.8" height="6.4" fill="${GV(u)}"/><ellipse cx="24" cy="49" rx="5.4" ry="1.4" fill="${G(u)}"/>
    <path d="M17.4 41.2 q6.6 3.6 13.2 0 l-1 2.4 q-5.6 2.4 -11.2 0 z" fill="${G(u)}" stroke="#7d5410" stroke-width=".4"/>
    <g transform="translate(1.6 0) rotate(-28 24 36)">
    <rect x="22.6" y="19" width="2.8" height="22.6" rx=".6" fill="${GV(u)}"/><rect x="23.1" y="19" width=".8" height="22" fill="#fff4b8" opacity=".7"/>
    <path d="M25.4 32.4 h5.6 v2 h-1.6 v1.6 h1.6 v2.2 h-2.4 v1.6 h2.4 v1.8 h-5.6 z" fill="${G(u)}" stroke="#7d5410" stroke-width=".4"/>
    <rect x="21.2" y="29.6" width="5.6" height="1.8" rx=".6" fill="${G(u)}" stroke="#7d5410" stroke-width=".3"/>
    ${[[24 - 6.7, 4.3], [24 + 6.7, 4.3], [24 - 6.7, 17.7], [24 + 6.7, 17.7]].map(([x, y]) => `<circle cx="${f(x)}" cy="${y}" r="2.1" fill="${G(u)}" stroke="#7d5410" stroke-width=".35"/><circle cx="${f(x - 0.6)}" cy="${f(y - 0.6)}" r=".6" fill="#fff4b8" opacity=".8"/>`).join('')}
    <circle cx="24" cy="1.8" r="1.5" fill="${G(u)}" stroke="#7d5410" stroke-width=".3"/>
    <circle cx="24" cy="11" r="8.6" fill="${G(u)}" stroke="#7d5410" stroke-width=".5"/>
    <circle cx="24" cy="11" r="6.3" fill="#1f3a6e" stroke="#7d5410" stroke-width=".5"/>
    <path d="M19.4 15.2 v-4.6 h1 v-1 h1 v1 h.6 v-1 h1 v1 h.4 v-2.4 h1 v-1 h1 v1 h1 v-1 h1 v1 h.4 v2.4 h.6 v-1 h1 v1 h1 v-1 h1 v1 h.4 v4.6 z" fill="${G(u)}"/>
    <path d="M23.2 15.2 v-2 a.8 .8 0 0 1 1.6 0 v2 z" fill="#1f3a6e"/>
    <rect x="19.4" y="15.2" width="9.2" height=".9" fill="${GV(u)}"/>
    <path d="M17.6 8.2 a6.6 6.6 0 0 1 5 -3.6" stroke="#fff4b8" stroke-width="1" fill="none" opacity=".8" stroke-linecap="round"/>
    <path d="M24 22 q-5 -4.6 -7.4 -2.4 q-1.2 2 1.4 3.2 q3 1 6 -.8 z" fill="#1f7f86" stroke="#0f4f54" stroke-width=".4"/>
    <path d="M24 22 q5 -4.6 7.4 -2.4 q1.2 2 -1.4 3.2 q-3 1 -6 -.8 z" fill="#1f7f86" stroke="#0f4f54" stroke-width=".4"/>
    <path d="M23.4 22.4 l-3.4 6.2 l1.6 -.7 l.6 1.5 l2.2 -6.6 z M24.6 22.4 l3.2 5.8 l-1.7 -.5 l-.5 1.5 l-2 -6.4 z" fill="#1f7f86" stroke="#0f4f54" stroke-width=".35"/>
    <path d="M18.2 20.6 q2 -.8 4.6 .8" stroke="#7fd0d4" stroke-width=".6" fill="none" opacity=".7"/>
    <rect x="22.8" y="20.8" width="2.4" height="2.4" rx=".7" fill="#16666c" stroke="#0f4f54" stroke-width=".35"/>
    </g>`,
  // Le coup de l'année : un connaissement en or roulé, scellé de cire, sur une pile de pièces.
  coup: (u) => `${plinth(u)}
    ${[0, 1, 2, 3].map((k) => { const y = 46.6 - k * 2.3, x = 24 + [0.3, -0.6, 0.7, -0.2][k]; return `<rect x="${f(x - 9)}" y="${f(y)}" width="18" height="2.2" fill="#b07c18"/>${Array.from({ length: 9 }, (_, i) => `<rect x="${f(x - 8.4 + i * 2)}" y="${f(y + 0.3)}" width=".5" height="1.6" fill="#7d5410" opacity=".55"/>`).join('')}<ellipse cx="${f(x)}" cy="${f(y)}" rx="9" ry="2.2" fill="${G(u)}" stroke="#7d5410" stroke-width=".4"/><ellipse cx="${f(x)}" cy="${f(y)}" rx="6.4" ry="1.4" fill="none" stroke="#7d5410" stroke-width=".3" opacity=".6"/>`; }).join('')}
    <path d="M16 8.6 h16 v26 h-16 z" fill="${GV(u)}" stroke="#7d5410" stroke-width=".45"/>
    <path d="M17 9.6 v24" stroke="#fff4b8" stroke-width="1.1" opacity=".55"/>
    <path d="M19.4 14.6 q4.6 1.4 9.2 0 l-.9 1.8 h-7.4 z" fill="#7d5410" opacity=".75"/><path d="M21.4 14.6 v-2.4 h3.2 v2.4 M25.4 13.6 v-2.6" stroke="#7d5410" stroke-width=".55" fill="none" opacity=".75"/>
    ${[18.6, 20.6, 22.6, 24.6, 26.6, 28.6].map((y, k) => `<rect x="18.6" y="${y}" width="${[10.8, 8.4, 10.8, 6.6, 10.8, 7.8][k]}" height=".55" fill="#7d5410" opacity=".55"/>`).join('')}
    <rect x="24.4" y="30.4" width="5" height=".55" fill="#7d5410" opacity=".55"/><path d="M18.6 31.6 q1.4 -1.6 2.6 0 t2.6 0" stroke="#7d5410" stroke-width=".45" fill="none" opacity=".7"/>
    <rect x="14" y="5" width="20" height="4.4" rx="2.2" fill="${G(u)}" stroke="#7d5410" stroke-width=".45"/><rect x="15" y="5.7" width="18" height="1" rx=".5" fill="#fff4b8" opacity=".7"/>
    <circle cx="14.2" cy="7.2" r="2.2" fill="${GV(u)}" stroke="#7d5410" stroke-width=".4"/><circle cx="14.2" cy="7.2" r=".9" fill="none" stroke="#7d5410" stroke-width=".35"/>
    <circle cx="33.8" cy="7.2" r="2.2" fill="${GV(u)}" stroke="#7d5410" stroke-width=".4"/><circle cx="33.8" cy="7.2" r=".9" fill="none" stroke="#7d5410" stroke-width=".35"/>
    <rect x="14" y="34" width="20" height="3.8" rx="1.9" fill="${G(u)}" stroke="#7d5410" stroke-width=".45"/>
    <path d="M28.2 36.4 l1.6 4.8 M30.4 36.4 l.4 4.6" stroke="#1f3a6e" stroke-width="1" stroke-linecap="round"/>
    <circle cx="30.6" cy="42.2" r="3.3" fill="#2a4f8f" stroke="#142a52" stroke-width=".5"/><circle cx="30" cy="41.6" r="1.4" fill="#4f78bd" opacity=".55"/>
    <path d="M30.6 40.2 v3.6 M29.4 41 h2.4 M28.9 42.6 q1.7 1.9 3.4 0" stroke="#e9c75a" stroke-width=".55" fill="none" stroke-linecap="round"/>`,
  // Réglé comme une horloge : une montre de gousset ouvragée, sur des branches de laurier.
  ponctuel: (u) => `${plinth(u)}
    <path d="M24 49 v-9" stroke="${GV(u)}" stroke-width="3"/>
    <path d="M12 44 q-4 -8 1 -15 M36 44 q4 -8 -1 -15" stroke="#5f7d3a" stroke-width="1.3" fill="none"/>
    ${[0, 1, 2, 3].map((k) => `<ellipse cx="${f(11.6 + k * 0.4)}" cy="${f(42 - k * 3.6)}" rx="2.4" ry="1.1" transform="rotate(${-50 + k * 10} ${f(11.6 + k * 0.4)} ${f(42 - k * 3.6)})" fill="#7da24a"/><ellipse cx="${f(36.4 - k * 0.4)}" cy="${f(42 - k * 3.6)}" rx="2.4" ry="1.1" transform="rotate(${50 - k * 10} ${f(36.4 - k * 0.4)} ${f(42 - k * 3.6)})" fill="#7da24a"/>`).join('')}
    <circle cx="24" cy="5" r="2.6" fill="none" stroke="${G(u)}" stroke-width="1.4"/><rect x="22" y="6.6" width="4" height="3.4" rx=".8" fill="${GV(u)}"/>
    <circle cx="24" cy="24" r="15" fill="${G(u)}"/><circle cx="24" cy="24" r="13" fill="none" stroke="#7d5410" stroke-width=".7"/>
    <circle cx="24" cy="24" r="11.6" fill="#fbf6e6"/><circle cx="24" cy="24" r="11.6" fill="none" stroke="#d8c9a0" stroke-width=".6"/>
    ${Array.from({ length: 60 }, (_, k) => { const a = (k * Math.PI) / 30, big = k % 5 === 0, r1 = big ? 9 : 10.3; return `<line x1="${f(24 + Math.sin(a) * r1)}" y1="${f(24 - Math.cos(a) * r1)}" x2="${f(24 + Math.sin(a) * 11)}" y2="${f(24 - Math.cos(a) * 11)}" stroke="#3a2a1a" stroke-width="${big ? 0.9 : 0.3}"/>`; }).join('')}
    <path d="M24 24 L24 16" stroke="#1d1d1d" stroke-width="1.4" stroke-linecap="round"/><path d="M24 24 L30 27.5" stroke="#1d1d1d" stroke-width="1.1" stroke-linecap="round"/>
    <path d="M24 26 L24 14.5" stroke="#c4362c" stroke-width=".5"/><circle cx="24" cy="24" r="1.1" fill="#1d1d1d"/>
    <path d="M15.5 17 a11 11 0 0 1 9 -4.6" stroke="#fff" stroke-width="1.6" fill="none" opacity=".6" stroke-linecap="round"/>`,
  // Le brise-glace : un brise-glace en or vu de profil, l'étrave montée sur la banquise qu'il fend, la poupe dans l'eau libre.
  glace: (u) => `${plinth(u)}
    <rect x="3" y="42.4" width="42" height="6.8" rx="1" fill="#1d4a72"/>
    <path d="M5 44.4 q3 -.8 6 0 M8 46.8 q3 -.8 6 0" stroke="#7fb3d6" stroke-width=".5" fill="none" opacity=".7"/>
    <path d="M21 49.2 L21 43.2 L25 40.8 L45 37.4 L45 49.2 Z" fill="#cfe9f8" stroke="#5f8fb0" stroke-width=".5"/>
    <path d="M21 43.2 L25 40.8 L45 37.4 L45 38.8 L25.4 42.2 L21 44.6 Z" fill="#f6fcff"/>
    <path d="M36.4 39.6 l-2.6 4.4 l1.2 2.6 M36.4 39.6 l3.4 3.6 l-.6 3.4 M36.4 39.6 l-6 2.2" stroke="#7fb3d6" stroke-width=".55" fill="none"/>
    <path d="M9 43.2 l3 -.8 l2.4 .6 l-1 1 l-3.6 .2 z M15.6 43.4 l2.4 -.4 l1.4 .7 l-2 .6 z" fill="#e6f4fc" stroke="#7fb3d6" stroke-width=".3"/>
    <g transform="translate(0 2) rotate(-9 10 41)">
      <path d="M5 30.4 L38 28.6 Q41.2 28.6 42.6 30.6 L37.6 40.4 Q36.6 41.8 34 41.8 L8.2 41.8 Q6 41.8 5.6 39.8 Z" fill="${G(u)}" stroke="#5c3e0c" stroke-width=".55" stroke-linejoin="round"/>
      <path d="M5.9 37.4 L39.4 36.6 L37.6 40.4 Q36.6 41.8 34 41.8 L8.2 41.8 Q6 41.8 5.6 39.8 Z" fill="#8c6014"/>
      <path d="M6 32 L38.6 30.2" stroke="#fff4b8" stroke-width=".8" opacity=".7"/><path d="M5.8 34.6 L40.6 33.2" stroke="#7d5410" stroke-width=".45" opacity=".6"/>
      <circle cx="37.6" cy="31.8" r=".7" fill="#3a2a10"/>
      <rect x="8" y="22" width="4.4" height="7.6" fill="${GV(u)}" stroke="#5c3e0c" stroke-width=".4"/><rect x="8" y="22" width="4.4" height="1.8" fill="#1f3a6e"/>
      <rect x="14" y="21" width="13" height="8.4" fill="#f6f2e6" stroke="#0b1624" stroke-width=".45"/>
      <rect x="15.6" y="16.8" width="10" height="4.4" fill="#f6f2e6" stroke="#0b1624" stroke-width=".45"/><rect x="14.6" y="16.8" width="12" height="1" fill="#1f3a6e"/>
      ${[16.6, 18.6, 20.6, 22.6, 24.4].map((x) => `<rect x="${x}" y="18.6" width="1.2" height="1.2" fill="#1d3550"/>`).join('')}
      ${[15.4, 17.6, 19.8, 22, 24.2].map((x) => `<rect x="${x}" y="23.2" width="1.3" height="1.2" fill="#1d3550"/><rect x="${x}" y="26" width="1.3" height="1.2" fill="#1d3550"/>`).join('')}
      <path d="M21 16.8 V9.4 M18.6 11.6 h4.8" stroke="#3a2a10" stroke-width=".6"/><ellipse cx="21" cy="9.2" rx="1.8" ry=".6" fill="${G(u)}" stroke="#5c3e0c" stroke-width=".3"/>
    </g>
    <path d="M33.6 39.4 q1.6 -2.6 3.2 -1.4 q1 -2 2.6 -.4 q1.6 -.6 1.4 1.4 z" fill="#ffffff" opacity=".95"/>
    <path d="M6 43.6 q2 -1.4 4 -.4" stroke="#ffffff" stroke-width=".8" fill="none" opacity=".85" stroke-linecap="round"/>`,
  // Tout ce qui flotte : un atome doré, son noyau et ses électrons.
  produits: (u) => `${plinth(u)}
    <path d="M24 49 v-10" stroke="${GV(u)}" stroke-width="2.4"/><ellipse cx="24" cy="49" rx="5" ry="1.4" fill="${G(u)}"/>
    <circle cx="24" cy="23" r="17" fill="url(#${u}glow)" opacity=".5"/>
    ${[0, 60, 120].map((a) => `<ellipse cx="24" cy="23" rx="18" ry="6.4" fill="none" stroke="${G(u)}" stroke-width="1.3" transform="rotate(${a} 24 23)"/>`).join('')}
    ${[[0, 0.3], [60, 2.4], [120, 4.2]].map(([a, t]) => { const r = (a * Math.PI) / 180, x = 18 * Math.cos(t), y = 6.4 * Math.sin(t); const X = 24 + x * Math.cos(r) - y * Math.sin(r), Y = 23 + x * Math.sin(r) + y * Math.cos(r); return `<circle cx="${f(X)}" cy="${f(Y)}" r="2.6" fill="#7fd8ff"/><circle cx="${f(X - 0.8)}" cy="${f(Y - 0.8)}" r=".9" fill="#fff"/>`; }).join('')}
    ${[[-2, -1.6, '#c4362c'], [2, -1.4, '#f3c94a'], [0, 1.8, '#c4362c'], [-2.3, 1.6, '#f3c94a'], [2.4, 2, '#c4362c'], [0, -0.2, '#f3c94a']].map(([dx, dy, c]) => `<circle cx="${24 + dx}" cy="${23 + dy}" r="2.4" fill="${c}"/><circle cx="${f(24 + dx - 0.7)}" cy="${f(23 + dy - 0.7)}" r=".7" fill="#fff" opacity=".7"/>`).join('')}`,
  // Toutes les escales : un phare, sa lanterne allumée et ses faisceaux.
  ports: (u) => `${plinth(u)}
    <path d="M24 9 L2 2 L2 16 Z" fill="#fff3b0" opacity=".35"/><path d="M24 9 L46 2 L46 16 Z" fill="#fff3b0" opacity=".35"/>
    <path d="M12 49 q2 -5 6 -5 q2 -3 6 -2 q4 -2 7 1 q4 0 5 6 z" fill="#6b6f75"/><path d="M15 47 q3 -2 5 0 M27 46 q3 -1 5 1" stroke="#8f949b" stroke-width=".8" fill="none"/>
    <path d="M17.6 45 L30.4 45 L28.2 18.4 L19.8 18.4 Z" fill="#f4f0e6"/>
    ${[[41, 36.4], [32, 27.4], [23.6, 19.6]].map(([y0, y1]) => { const w0 = 6.4 - (45 - y0) * 0.084, w1 = 6.4 - (45 - y1) * 0.084; return `<path d="M${f(24 - w0)} ${y0} L${f(24 + w0)} ${y0} L${f(24 + w1)} ${y1} L${f(24 - w1)} ${y1} Z" fill="#c0392b"/>`; }).join('')}
    <path d="M19 44 L21 19" stroke="#fff" stroke-width="1.1" opacity=".5"/>
    <rect x="17.4" y="16" width="13.2" height="2.6" fill="#2b2b2b"/>${[18.6, 21, 23.4, 25.8, 28.2].map((x) => `<rect x="${x}" y="13.4" width=".6" height="2.6" fill="#2b2b2b"/>`).join('')}<rect x="17.4" y="13" width="13.2" height=".7" fill="#2b2b2b"/>
    <rect x="20" y="8.4" width="8" height="5" fill="#ffe27a"/><circle cx="24" cy="10.8" r="6" fill="url(#${u}glow)"/><path d="M22 8.4 v5 M26 8.4 v5" stroke="#2b2b2b" stroke-width=".5"/>
    <path d="M19.4 8.6 q4.6 -6 9.2 0 z" fill="${G(u)}"/><rect x="23.5" y="1.4" width="1" height="2.6" fill="${G(u)}"/><circle cx="24" cy="1.4" r=".9" fill="${G(u)}"/>`,
  // La flotte complète : la barre à roue d'autrefois, bois et laiton.
  familles: (u) => `${plinth(u)}
    <path d="M17 49 l4 -10 h6 l4 10 z" fill="url(#${u}w)"/>
    ${Array.from({ length: 8 }, (_, k) => { const a = (k * Math.PI) / 4, c = Math.cos(a), s = Math.sin(a); return `<line x1="${f(24 + c * 4)}" y1="${f(23 + s * 4)}" x2="${f(24 + c * 17.5)}" y2="${f(23 + s * 17.5)}" stroke="#6b4426" stroke-width="2.2" stroke-linecap="round"/><ellipse cx="${f(24 + c * 19.5)}" cy="${f(23 + s * 19.5)}" rx="2" ry="1.4" transform="rotate(${(a * 180) / Math.PI} ${f(24 + c * 19.5)} ${f(23 + s * 19.5)})" fill="#8a5a34"/><circle cx="${f(24 + c * 17)}" cy="${f(23 + s * 17)}" r=".8" fill="${G(u)}"/>`; }).join('')}
    <circle cx="24" cy="23" r="13.4" fill="none" stroke="#5a3820" stroke-width="3.6"/><circle cx="24" cy="23" r="13.4" fill="none" stroke="#8a5a34" stroke-width="2.4"/>
    <circle cx="24" cy="23" r="15.2" fill="none" stroke="${G(u)}" stroke-width="1"/><circle cx="24" cy="23" r="11.6" fill="none" stroke="${G(u)}" stroke-width="1"/>
    <circle cx="24" cy="23" r="5" fill="${G(u)}"/><circle cx="24" cy="23" r="2.2" fill="#7d5410"/><circle cx="23" cy="22" r=".9" fill="#fff4b8"/>`,
  // Tout l'avenir à bord : une cloche de verre cernée d'encre sur un socle d'or ; dedans, sur une étagère d'or à trois
  // rayons, les huit marchandises d'avenir comme sur leurs cases (choix du propriétaire 2026-12-20, « C as now »).
  avenir: (u) => `<defs><linearGradient id="${u}gl" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#bfe9f5" stop-opacity=".7"/><stop offset=".22" stop-color="#dff7ff" stop-opacity=".2"/><stop offset=".78" stop-color="#dff7ff" stop-opacity=".12"/><stop offset="1" stop-color="#9fd3e6" stop-opacity=".6"/></linearGradient></defs>${plinth(u)}
    <rect x="7.6" y="45.4" width="32.8" height="2.4" fill="${GV(u)}"/><ellipse cx="24" cy="47.8" rx="16.4" ry="2" fill="${G(u)}" stroke="#5c3e0c" stroke-width=".45"/><ellipse cx="24" cy="45.4" rx="16.4" ry="2" fill="${G(u)}" stroke="#5c3e0c" stroke-width=".45"/>
    <path d="M23.2 18 V45" stroke="${GV(u)}" stroke-width="1.4"/>
    ${[37.6, 29.4, 21.2].map((y, r) => `<rect x="${r === 2 ? 15.4 : 11.4}" y="${y}" width="${r === 2 ? 16.4 : 24.4}" height="1.1" rx=".4" fill="${G(u)}" stroke="#5c3e0c" stroke-width=".3"/>`).join('')}
    ${DOME_ROWS.map((ids, r) => ids.map((id, i) => futureMini(id, (ids.length === 2 ? 19.6 + i * 7.6 : 15.8 + i * 7.8), [41.6, 33.4, 25.2][r], 7.6)).join('')).join('')}
    <path d="M8.2 45.2 V24 Q8.2 8.4 24 8 Q39.8 8.4 39.8 24 V45.2" fill="url(#${u}gl)" stroke="${INK}" stroke-width=".95"/>
    <path d="M9.4 44.6 V24 Q9.6 10 24 9.2" stroke="#ffffff" stroke-width=".5" fill="none" opacity=".9"/>
    <path d="M11.2 41 V25 Q11.4 14.4 18.6 11.4" stroke="#ffffff" stroke-width="1.2" fill="none" opacity=".8" stroke-linecap="round"/>
    <path d="M36.8 30 V37" stroke="#ffffff" stroke-width=".8" opacity=".6" stroke-linecap="round"/>
    <circle cx="24" cy="6" r="2.1" fill="${G(u)}" stroke="#5c3e0c" stroke-width=".45"/><rect x="23.1" y="7.2" width="1.8" height="1.4" fill="${GV(u)}" stroke="#5c3e0c" stroke-width=".3"/>`,
  // Le grand capitaine : la tête du grand trident (la même forme que dans les films, ui/trident.js), plantée sur son socle.
  capitaine: (u) => {
    const X = (x) => f(24 + x * 0.44), Y = (y) => f(46.4 - y * 0.44), gold = ['#7a4f1c', '#a3742c', '#c99a45', '#e6bf6c', '#f6dd9a', '#fff3c8'];
    const stone = (x, y, w, h, c) => `<path d="M${X(x)} ${Y(y + h)} L${X(x + w)} ${Y(y)} L${X(x)} ${Y(y - h)} L${X(x - w)} ${Y(y)} Z" fill="${c}" stroke="#2a1206" stroke-width=".35"/>`;
    return `${plinth(u)}<circle cx="24" cy="24" r="20" fill="url(#${u}glow)" opacity=".4"/><rect x="23" y="45" width="2" height="4.6" fill="${GV(u)}"/><rect x="21.6" y="47.6" width="4.8" height="1.6" rx=".5" fill="${G(u)}"/>
    <g stroke="#2a1206" stroke-width="1.1" stroke-linejoin="round">${TRIDENT_FACES.map(({ pts }) => `<path d="M${pts.map(([x, y]) => `${X(x)} ${Y(y)}`).join('L')}Z"/>`).join('')}</g>
    ${TRIDENT_FACES.map(({ pts, k }) => { const c = gold[Math.min(gold.length - 1, Math.floor(k * gold.length))]; return `<path d="M${pts.map(([x, y]) => `${X(x)} ${Y(y)}`).join('L')}Z" fill="${c}" stroke="${c}" stroke-width=".15"/>`; }).join('')}
    ${[[-22.8, 53], [22.8, 53], [-18.6, 28], [18.6, 28], [0, 62]].map(([x, y]) => stone(x, y, 2.2, 3.4, '#62c0e0')).join('')}${stone(0, 10, 2.2, 3.4, '#16161e')}${stone(0, 28, 6, 9, '#ccecfc')}<path d="M24 ${Y(37)} L${X(6)} ${Y(28)} L24 ${Y(28)} Z" fill="#ffffff" opacity=".7"/>`;
  },
};

// ---------- Méfaits : preuves sinistres ----------
export const GRIM_ART = {
  // Le couteau planté dans le bureau.
  couteau: (u) => `
    <rect x="1" y="51" width="46" height="13" fill="url(#${u}w)"/><rect x="1" y="51" width="46" height="1.4" fill="#8a6440"/>
    ${[54, 57.5, 61].map((y, k) => `<path d="M1 ${y} q12 ${k % 2 ? 1.2 : -1.2} 23 0 t23 0" stroke="#2a180c" stroke-width=".5" fill="none" opacity=".7"/>`).join('')}
    <path d="M24 52 l-6 5 l-3 1 M24.6 52 l5 4 l4 .4 M24.2 52.4 l1 6" stroke="#140a04" stroke-width=".9" fill="none"/>
    <path d="M21.4 27 h5.2 l-.6 25.4 l-2 1.4 l-2 -1.4 z" fill="${SV(u)}"/><path d="M24 27 v26.6" stroke="#ffffff" stroke-width=".8" opacity=".85"/>
    <path d="M22.2 29 l.4 22" stroke="#5c6470" stroke-width=".5" opacity=".7"/>
    <rect x="17.4" y="24" width="13.2" height="3.4" rx="1.2" fill="${SV(u)}"/><circle cx="17.6" cy="25.7" r="1.6" fill="#8f98a5"/><circle cx="30.4" cy="25.7" r="1.6" fill="#8f98a5"/>
    <rect x="20.6" y="6" width="6.8" height="18.4" rx="2.6" fill="#1a1412"/>
    ${[9, 12.6, 16.2, 19.8].map((y) => `<path d="M20.6 ${y} l6.8 1.6" stroke="#3a2c26" stroke-width="1.2"/>`).join('')}
    <ellipse cx="24" cy="5" rx="3.6" ry="2.4" fill="${SV(u)}"/><path d="M22 4.4 q2 -1.6 4 0" stroke="#fff" stroke-width=".6" fill="none" opacity=".7"/>`,
  // Le passeur : un cadeau jaune, ruban rouge. Personne ne demande ce qu'il y a dedans.
  passeur: (u) => `
    <ellipse cx="24" cy="60" rx="18" ry="2.6" fill="#000" opacity=".25"/>
    <linearGradient id="${u}y" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff07a"/><stop offset=".55" stop-color="#f2c21a"/><stop offset="1" stop-color="#b98a06"/></linearGradient>
    <rect x="8" y="30" width="32" height="29" rx="1.4" fill="url(#${u}y)"/><rect x="6" y="24" width="36" height="8" rx="1.4" fill="url(#${u}y)"/>
    <rect x="6" y="31" width="36" height="1.4" fill="#b98a06" opacity=".7"/><rect x="9.5" y="33" width="4" height="24" fill="#fff6b0" opacity=".4"/>
    <rect x="21" y="24" width="6" height="35" fill="#c4232b"/><rect x="21" y="24" width="1.4" height="35" fill="#ef5a5f"/>
    <rect x="8" y="40" width="32" height="5" fill="#c4232b"/><rect x="8" y="40" width="32" height="1.2" fill="#ef5a5f"/>
    <path d="M24 24 q-12 -11 -14 -4 q-1 5 14 4 z" fill="#d4282f"/><path d="M24 24 q12 -11 14 -4 q1 5 -14 4 z" fill="#d4282f"/>
    <path d="M24 24 q-9 -7 -11 -3" stroke="#8c1419" stroke-width=".9" fill="none"/><path d="M24 24 q9 -7 11 -3" stroke="#8c1419" stroke-width=".9" fill="none"/>
    <path d="M23 25 l-5 9 l2.2 -.4 l1 2.4 z" fill="#b51d24"/><path d="M25 25 l5 9 l-2.2 -.4 l-1 2.4 z" fill="#b51d24"/>
    <ellipse cx="24" cy="24.4" rx="3" ry="2.4" fill="#e3343b"/><ellipse cx="23.2" cy="23.6" rx="1" ry=".7" fill="#ff8a8e"/>
    <path d="M34 45 l5 6" stroke="#1d1d1d" stroke-width=".6"/><rect x="37" y="50" width="7" height="5" rx=".6" fill="#1d1d1d" transform="rotate(25 40.5 52.5)"/>`,
  // Briseur d'embargo : un cadenas forcé, l'anse brisée, et le scellé arraché.
  embargo: (u) => `
    <ellipse cx="24" cy="60" rx="17" ry="2.4" fill="#000" opacity=".25"/>
    <path d="M14 30 v-9 a10 10 0 0 1 17.4 -6.6" fill="none" stroke="${SV(u)}" stroke-width="4.4" stroke-linecap="round"/>
    <path d="M35.6 16.4 l2.8 -1.6 M36.4 20.6 l3.2 .4" stroke="#8f98a5" stroke-width="1.4" stroke-linecap="round"/>
    <path d="M34 18 a10 10 0 0 1 .4 4 v8" fill="none" stroke="${SV(u)}" stroke-width="4.4" stroke-linecap="round" transform="rotate(28 34 30)"/>
    <rect x="8" y="29" width="32" height="27" rx="3.4" fill="${SV(u)}"/><rect x="8" y="29" width="32" height="27" rx="3.4" fill="none" stroke="#4a515c" stroke-width=".8"/>
    <rect x="10" y="31" width="4" height="22" rx="1.4" fill="#fff" opacity=".35"/>
    <circle cx="24" cy="40" r="3.4" fill="#1d2126"/><path d="M22.6 41.6 h2.8 l1 7 h-4.8 z" fill="#1d2126"/>
    <path d="M18.4 39.6 l3 1.4" stroke="#1d2126" stroke-width=".6"/>
    <path d="M24.4 47.6 l18.4 -6.6 l2.2 5.8 l-18.4 6.6 z" fill="#c4232b"/><path d="M42.8 41 l2.4 -1.2 l.4 1.8 l-1.2 .9 l1.6 1.3 l-1.4 1 l.4 2" fill="#c4232b"/>
    <text x="34.9" y="48.9" font-family="Arial, Helvetica, sans-serif" font-size="3.4" font-weight="900" fill="#fff" text-anchor="middle" transform="rotate(-19.7 34.9 47.6)">EMBARGO</text>
    <path d="M5 58 l3 -2 l2 1.4 M42 58.6 l2.4 -1.6" stroke="#8f98a5" stroke-width="1" stroke-linecap="round"/>`,
  // Le marionnettiste : la croix de bois, ses fils, et un homme d'affaires pendu à ses ficelles.
  marionnettiste: (u) => `
    <rect x="6" y="4.4" width="36" height="3.6" rx="1.2" fill="url(#${u}w)"/><rect x="21.6" y="0" width="4.8" height="16" rx="1.2" fill="url(#${u}w)"/>
    <rect x="6" y="4.4" width="36" height=".9" fill="#9a7048"/><circle cx="24" cy="6.2" r="1.4" fill="${G(u)}"/>
    <path d="M8 8 L15.4 33 M40 8 L32.6 33 M24 16 V25 M14 8 L20.6 52 M34 8 L27.4 52" stroke="#d8cfba" stroke-width=".45"/>
    <ellipse cx="24" cy="28" rx="3.4" ry="3.8" fill="#e8d0ae"/><path d="M20.4 25.4 h7.2 v-1.4 h-1.4 v-5.6 h-4.4 v5.6 h-1.4 z" fill="#141414"/><rect x="20.4" y="22.4" width="7.2" height="1" fill="#7a1f2a"/>
    <path d="M22.4 28 h1 M24.6 28 h1" stroke="#2b2b2b" stroke-width=".7"/><path d="M22.8 30.2 q1.2 .8 2.4 0" stroke="#2b2b2b" stroke-width=".5" fill="none"/>
    <path d="M18.6 32.4 h10.8 l1.2 12 h-13.2 z" fill="#1f2630"/><path d="M24 32.4 l-1.4 4 l1.4 6 l1.4 -6 z" fill="#f4f0e6"/><path d="M24 33.4 l-.8 2.4 l.8 4.4 l.8 -4.4 z" fill="#a8232b"/>
    <path d="M18.6 33.4 L15.4 33 M29.4 33.4 L32.6 33" stroke="#1f2630" stroke-width="2.4" stroke-linecap="round"/><circle cx="15.2" cy="33" r="1.1" fill="#e8d0ae"/><circle cx="32.8" cy="33" r="1.1" fill="#e8d0ae"/>
    <path d="M21 44.4 L20.6 52 M27 44.4 L27.4 52" stroke="#1f2630" stroke-width="2.4" stroke-linecap="round"/><path d="M19.4 52.6 h2.6 M26 52.6 h2.6" stroke="#0a0a0a" stroke-width="1.4" stroke-linecap="round"/>
    <rect x="1" y="58" width="46" height="6" fill="url(#${u}w)"/>`,
  // Ennemi public numéro un : un avis de recherche à l'ancienne.
  ennemi: (u) => `
    <linearGradient id="${u}p" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f3e2b8"/><stop offset="1" stop-color="#c9a86a"/></linearGradient>
    <path d="M5 5 h38 l-.6 4 l1 5 l-.8 6 l.8 8 l-1 7 l.6 9 l-.8 7 l.6 11 h-37 l.6 -5 l-1 -6 l.8 -8 l-.8 -9 l1 -7 l-.8 -8 l.6 -7 z" fill="url(#${u}p)"/>
    <path d="M42 54 l1 6 h-6 z" fill="#8a6a3a" opacity=".6"/>
    <circle cx="24" cy="4.6" r="1.6" fill="#6b6f75"/><circle cx="23.5" cy="4.1" r=".5" fill="#c9cdd2"/>
    <text x="24" y="15.4" font-family="Georgia, 'Times New Roman', serif" font-size="8.4" font-weight="700" text-anchor="middle" fill="#3a2414" letter-spacing=".4">WANTED</text>
    <rect x="10" y="17.4" width="28" height=".6" fill="#3a2414"/>
    <rect x="12" y="19.4" width="24" height="22" fill="#e6d2a0" stroke="#3a2414" stroke-width=".8"/>
    <path d="M15 41.4 q9 -10 18 0 z" fill="#24180e"/><circle cx="24" cy="29" r="5" fill="#24180e"/><path d="M16.6 26 h14.8 l-2.4 -4.4 h-10 z" fill="#24180e"/><rect x="15" y="25.4" width="18" height="1.4" rx=".6" fill="#24180e"/>
    <path d="M21.8 29 h1.4 M24.8 29 h1.4" stroke="#e6d2a0" stroke-width=".7"/>
    <text x="24" y="47.6" font-family="Georgia, 'Times New Roman', serif" font-size="4.6" font-weight="700" text-anchor="middle" fill="#3a2414" letter-spacing=".3">REWARD</text>
    <text x="24" y="54.4" font-family="Georgia, 'Times New Roman', serif" font-size="5.6" font-weight="700" text-anchor="middle" fill="#7a1f1f">$ 1 000 000</text>
    <path d="M7 8 q2 -1 3 1 M38 50 q2 1 2 3" stroke="#8a6a3a" stroke-width=".5" fill="none" opacity=".7"/>`,
  // Le fossoyeur : une stèle, rien de plus.
  fossoyeur: (u) => `
    <linearGradient id="${u}t" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#a7adb4"/><stop offset=".55" stop-color="#8a9097"/><stop offset="1" stop-color="#5f656c"/></linearGradient>
    <path d="M4 63 q4 -7 20 -7 q16 0 20 7 z" fill="#4a3a24"/>
    <path d="M10 58 v-36 a14 14 0 0 1 28 0 v36 z" fill="url(#${u}t)"/>
    <path d="M10 58 v-36 a14 14 0 0 1 14 -14" fill="none" stroke="#c4cad0" stroke-width="1" opacity=".7"/>
    <text x="24" y="28" font-family="Georgia, 'Times New Roman', serif" font-size="7.4" font-weight="700" text-anchor="middle" fill="#4a5056">R.I.P.</text>
    <text x="24" y="27.4" font-family="Georgia, 'Times New Roman', serif" font-size="7.4" font-weight="700" text-anchor="middle" fill="#c4cad0" opacity=".35">R.I.P.</text>
    <path d="M24 33 v9 M20.6 35.2 h6.8 M19.8 39.6 q4.2 4.4 8.4 0" stroke="#4a5056" stroke-width="1.2" fill="none" stroke-linecap="round"/><circle cx="24" cy="32.4" r="1" fill="none" stroke="#4a5056" stroke-width=".8"/>
    <path d="M31 44 l-2.4 4 l1.6 2.4 l-1.4 3" stroke="#4a5056" stroke-width=".7" fill="none"/>
    <path d="M10 50 q3 -2 6 1 q2 2 0 4 h-6 z M34 54 q2 -3 4 0 v4 h-5 z" fill="#5f7d3a" opacity=".85"/>
    ${[8, 13, 18, 30, 35, 40].map((x, k) => `<path d="M${x} 59 l1 -4 l1 4 M${x + 1.4} 59 l1.2 -3" stroke="#6f8f42" stroke-width=".7" fill="none"/>`).join('')}`,
};

// Un dessin seul (SVG complet), pour les fiches et les scènes.
// ---------- Hauts faits : icônes dessinées (dans le disque de la médaille, boîte 24 × 24) ----------
// Gravées en relief : un reflet clair décalé sous le trait sombre.
const emboss = (d) => `<g transform="translate(.4 .45)" opacity=".55">${d.replace(/#4a3208/g, '#fff1b0')}</g>${d}`;
export const DEED_ART = {
  // Le Juste (identifiant historique « mainspropres », gardé pour les sauvegardes) : une balance à plateaux.
  mainspropres: () => emboss(`<circle cx="12" cy="3" r="1.5" fill="none" stroke="#4a3208" stroke-width="1"/>
    <rect x="11.25" y="4.4" width="1.5" height="15" fill="#4a3208"/><rect x="3.4" y="6.2" width="17.2" height="1.4" rx=".4" fill="#4a3208"/>
    <path d="M6 7.6 L3.1 13.4 M6 7.6 L8.9 13.4 M18 7.6 L15.1 13.4 M18 7.6 L20.9 13.4" stroke="#4a3208" stroke-width=".7" fill="none"/>
    <path d="M2.4 13.4 h7.2 a3.6 2.7 0 0 1 -7.2 0 z M14.4 13.4 h7.2 a3.6 2.7 0 0 1 -7.2 0 z" fill="#4a3208"/>
    <rect x="7.4" y="19.2" width="9.2" height="1.4" fill="#4a3208"/><rect x="5.6" y="21" width="12.8" height="1.6" rx=".3" fill="#4a3208"/>`),
  // École de la mer : la patte d'épaule d'un capitaine (US Navy), étoile et quatre galons.
  ecole: () => `<g transform="rotate(-14 12 12)">
    <path d="M7.4 5 L12 1.4 L16.6 5 V22.8 H7.4 Z" fill="#1c2c55" stroke="#0c1530" stroke-width=".5"/>
    <path d="M8.2 5.4 L12 2.4 L15.8 5.4 V22 H8.2 Z" fill="none" stroke="#c9a23a" stroke-width=".45"/>
    <circle cx="12" cy="4.6" r="1.3" fill="#e9c75a" stroke="#7d5410" stroke-width=".35"/>
    <path d="${Array.from({ length: 10 }, (_, k) => { const a = -Math.PI / 2 + (k * Math.PI) / 5, r = k % 2 ? 1.05 : 2.5; return `${k ? 'L' : 'M'}${f(12 + Math.cos(a) * r)} ${f(9.6 + Math.sin(a) * r)}`; }).join(' ')} Z" fill="#f3d266" stroke="#9a6e14" stroke-width=".3"/>
    ${[14.2, 16.2, 18.2, 20.2].map((y) => `<rect x="7.4" y="${y}" width="9.2" height="1.15" fill="#e9c75a"/><rect x="7.4" y="${y}" width="9.2" height=".35" fill="#fff4b8" opacity=".7"/>`).join('')}
    <path d="M8.6 6 v15.6" stroke="#3a4f86" stroke-width=".5" opacity=".6"/></g>`,
  // Grand pavois : un navire en grand pavois, la ligne de pavillons de la proue aux mâts puis à la poupe. Navire gravé,
  // pavillons en couleur ; les mâts dépassent de la ligne (fermé, le gréement se lit comme une porte de château).
  pavois: () => {
    const D = '#4a3208';
    const ligne = [[2.4, 15], [8.1, 4.8], [14.1, 4.8], [21.6, 15]];
    const couleurs = ['#c4362c', '#f2c230', '#2b5e9e', '#fbf3dc'];
    let fanions = '', k = 0;
    ligne.slice(0, -1).forEach(([x0, y0], a) => {
      const [x1, y1] = ligne[a + 1], n = a === 1 ? 2 : 3;
      for (let i = 1; i <= n; i++) {
        const t = (i - 0.5) / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
        fanions += `<path d="M${f(x - 1.25)} ${f(y + 0.1)}L${f(x + 1.25)} ${f(y + 0.1)}L${f(x)} ${f(y + 3)}Z" fill="${couleurs[k++ % 4]}" stroke="${D}" stroke-width=".3"/>`;
      }
    });
    return emboss(`<path d="M2.2 15.2H21.8L20 19.2H4.4Z" fill="${D}"/><rect x="15.4" y="11.6" width="4.4" height="3.6" fill="${D}"/>
      <rect x="7.6" y="2.4" width="1" height="12.8" fill="${D}"/><rect x="13.6" y="2.4" width="1" height="12.8" fill="${D}"/>
      <path d="M3 21.2Q5 20.2 7 21.2T11 21.2T15 21.2T19 21.2T21 21" stroke="${D}" stroke-width=".7" fill="none"/>`)
      + `<path d="M${ligne.map((p) => p.join(' ')).join('L')}" stroke="${D}" stroke-width=".55" fill="none"/>${fanions}`;
  },
};
// Contenu du disque d'une médaille : le dessin s'il existe, sinon l'émoji du haut fait.
export const deedIcon = (id, emoji) => (Object.prototype.hasOwnProperty.call(DEED_ART, id) ? `<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">${DEED_ART[id]()}</svg>` : emoji);

export function honourSVG(kind, id, { size = 64, dim = false } = {}) {
  const art = (kind === 'evil' ? GRIM_ART : TROPHY_ART)[id];
  const u = uid();
  const inner = art ? art(u) : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 64" width="${Math.round(size * 0.75)}" height="${size}" role="img" aria-hidden="true">${defs(u)}${dim ? `<g opacity=".2" style="filter:grayscale(1)">${inner}</g>` : inner}</svg>`;
}
