// La touche qui emprunte : un contrat de crédit à signer (choix du propriétaire, 2026-12-29 : « the signing buttons to borrow, the ones we
// dismissed to buy. can you make them look like you are signing a credit contract? »). `.btn.sign` (style.css), avec signText('Emprunter
// 5 M$') comme contenu. Une fois l'argent en caisse, le stylo signe la copie que pose ui/paybell.js, au rythme du son (sons/signature.mp3).
import { h, payText } from './dom.js';

// Les trois gestes de la signature, chacun avec les secondes où on l'entend dans le son : l'initiale, le nom, le paraphe.
const STROKES = [
  { from: 0.02, to: 0.32, d: 'M13 24C8 15 19 3 27 6 34 9 24 27 13 31 9 33 7 29 12 27 21 24 31 20 36 11 33 20 32 28 36 28 39 28 41 23 43 20' },
  { from: 0.46, to: 1.06, d: 'M47 27C46 20 53 18 54 21 55 25 48 29 48 26 50 30 57 23 60 20 57 27 58 29 61 27 65 23 71 9 74 6 78 4 71 18 69 27 73 20 77 18 78 21 78 25 76 29 80 27 84 24 85 20 88 20 91 21 87 28 91 28 95 27 97 21 101 20 104 21 100 28 105 27 110 25 113 21 118 22' },
  { from: 1.1, to: 1.26, d: 'M122 20C96 35 52 38 20 36 55 31 92 30 134 31' },
];
const PEN = '<g class="pen" transform="translate(16 30)"><g transform="rotate(38)"><path d="M0 0 2.6-8.5H-2.6Z" fill="#e2b04a" stroke="#6d4a10" stroke-width=".8" stroke-linejoin="round"/><path d="M0-1.5V-7" stroke="#6d4a10" stroke-width=".7"/><path d="M-2.9-8.5H2.9L3.6-14H-3.6Z" fill="#1b2c3d"/><path d="M-3.7-14H3.7V-16.2H-3.7Z" fill="#e2b04a"/><path d="M-3.7-16.2H3.7L3.4-38Q0-40.5-3.4-38Z" fill="#24507a"/><path d="M-2-17.5V-36" stroke="#8db6d8" stroke-width="1.1" stroke-linecap="round"/><path d="M3.7-22H5.4V-34" fill="none" stroke="#e2b04a" stroke-width="1.1"/></g></g>';
const FIELD = `<svg viewBox="0 0 150 44"><path class="rule" d="M6 36H146"/><path class="cross" d="M2 27l5 6M7 27l-5 6"/>${STROKES.map((s) => `<path class="ink" pathLength="100" d="${s.d}"/>`).join('')}${PEN}</svg>`;

// Le contenu de la touche : le titre du contrat, ce qu'il prête, la ligne où l'on signe.
export const signText = (text) => [
  h('span.sign-doc', [h('small', 'Contrat de crédit'), ...payText(text)]),
  h('span.sign-line', [h('span', { 'aria-hidden': 'true', html: FIELD }), h('small', 'Signature')]),
];

export const SIGN_MS = 1700; // la signature (1,3 s), et le temps de la lire

// Le stylo écrit sur `copy` : chaque trait paraît pendant son geste, la plume le suit.
export function writeInk(copy) {
  const pen = copy.querySelector('.pen'), inks = [...copy.querySelectorAll('.ink')], end = STROKES[2].to, path = [];
  inks.forEach((ink, i) => {
    const { from, to } = STROKES[i], long = ink.getTotalLength(), n = 14;
    ink.animate([{ strokeDashoffset: 104 }, { strokeDashoffset: 0 }], { delay: from * 1000, duration: (to - from) * 1000, fill: 'both' });
    for (let k = 0; k <= n; k++) { const p = ink.getPointAtLength((long * k) / n); path.push({ transform: `translate(${p.x}px, ${p.y}px)`, offset: (from + ((to - from) * k) / n) / end }); }
  });
  pen?.animate([{ transform: path[0].transform, offset: 0 }, ...path], { duration: end * 1000, fill: 'forwards' });
}
