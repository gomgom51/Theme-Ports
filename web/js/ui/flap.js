// La bascule des plaques : l'argent, la date et la valeur du cap moral, sur des plaques de papier clair coupées en deux par leur
// charnière, comme un tableau des départs (choix du propriétaire, 2026-12-29 : « white tiles that flip with the sound », « closer to
// each other like the drums »). Le reste de la barre garde ses tambours. Ici, le dessin et les durées ; ui/drum.js les pose et les
// fait tourner, ui/ribbon.js joue le bruit quand elles tombent.
export const FLAP = {
  ms: 360,              // une bascule
  hit: 0.76,            // la part de ce temps où la plaque touche le bas ; après, elle rebondit un peu (bounce, en demi-tours)
  bounce: 0.07,
  wave: 34,             // ms d'une plaque à la suivante, de droite à gauche
  sum: [1500, 60, 120], // une grosse somme : ms des unités ; chaque chiffre à leur gauche part plus tard, et défile moins longtemps
  ease: 1.75,           // elle ralentit vers la fin
  fast: 170,            // ms : la plus longue bascule d'un chiffre qui défile
};

// Une plaque à plat, sur son papier : chaque moitié prend la lumière en haut et s'ombre en bas.
const SHADE = [[0, 0], [0.36, 0], [0.5, 0.11], [0.5, 0.03], [0.6, 0], [0.86, 0], [1, 0.12]];
export function leaf(g, w, tall) {
  const G = g.createLinearGradient(0, 0, 0, tall), k = tall < 30 ? 0.6 : 1; // une petite plaque, moins d'ombre
  g.fillStyle = 'rgba(255, 255, 255, 0.55)'; g.fillRect(0, 0, w, 1); g.fillRect(0, tall / 2 + 0.6, w, k);
  for (const [at, a] of SHADE) G.addColorStop(at, `rgba(60, 54, 42, ${a * k * 0.8})`);
  g.fillStyle = G; g.fillRect(0, 0, w, tall);
}
// La charnière, devant ce qui est écrit.
export function hinge(g, x, w, tall) {
  const low = tall < 30, high = low ? 0.7 : 1;
  g.fillStyle = `rgba(48, 38, 22, ${low ? 0.3 : 0.5})`; g.fillRect(x, (tall - high) / 2, w, high);
}
// k, de 0 à 1 : la moitié haute de l'ancienne face tombe sur la charnière et montre à son dos la moitié basse de la nouvelle.
// from, to : dessinent une face entière.
export function fall(g, w, tall, from, to, k) {
  const mid = tall / 2, { hit, bounce } = FLAP, turn = k < hit ? (k / hit) ** 1.9 : 1 - bounce * Math.sin((Math.PI * (k - hit)) / (1 - hit)), C = Math.cos(turn * Math.PI);
  const half = (face, top, scale = 1, veil = null) => {
    g.save();
    g.translate(0, mid); g.scale(1, scale);
    g.beginPath(); g.rect(0, top ? -mid : 0, w, mid); g.clip();
    g.translate(0, -mid);
    face(g);
    if (veil) { g.fillStyle = veil; g.fillRect(0, 0, w, tall); }
    g.restore();
  };
  const dark = (a) => `rgba(40, 30, 12, ${Math.max(0, a)})`;
  half(to, true, 1, dark(0.3 * C));               // la nouvelle, encore dans l'ombre de ce qui tombe
  half(from, false, 1, dark(0.34 * (turn - 0.15))); // l'ancienne, que l'ombre rattrape
  if (C > 0) half(from, true, C, dark(0.34 * (1 - C))); else half(to, false, -C, `rgba(255, 252, 240, ${0.4 * (1 + C)})`);
}
