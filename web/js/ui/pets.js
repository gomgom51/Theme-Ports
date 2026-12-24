// Le chien du quai et le perroquet du journal, tels que la carte de la réputation les montre (ui/respect.js, look choisi par le
// propriétaire le 2026-12-24) : le chien des quais dit la confiance (on compte sur lui), le perroquet du « Perroquet bourré » la
// vertu (c'est la presse qui en parle). Ce sont ceux des autres dessins du jeu, à garder pareils partout : le chien brun sans
// collier du quai (ui/bigend-quai.js), l'ara rouge à casquette et carte de presse du journal (tools/journal/perroquet.png).
// Dessins à plat (ui/flatkit.js) sur 80 × 80, en quatre humeurs : 0 furieux, 1 méfiant, 2 content, 3 ravi.
import { Pix, hex } from './advisorkit.js';
import { poly, blob, oval, and, or, shape, flat, disc, stroke, ribbon } from './flatkit.js';

export const PET = 80; // côté du dessin
export const moodOf = (v) => (v < 25 ? 0 : v < 50 ? 1 : v < 75 ? 2 : 3);

const FUR = ['#24140e', '#6a4630', '#94704e', '#c09a70'], TAN = ['#24140e', '#b08a62', '#d8b68a', '#f2dcb4'], EAR = ['#180c08', '#3c281c', '#5a3e2c', '#7c5a40'];
const NOSE = ['#0a0808', '#14121a', '#241f28', '#6c6878'], TONGUE = ['#5c1424', '#c04a5c', '#e8788a', '#f8acb4'], WHITE = ['#24140e', '#e4dccc', '#ffffff', '#ffffff'];
const RED = ['#4a0a18', '#a81c28', '#e03a34', '#ff7a58'], WING = ['#0c1a48', '#1c3f94', '#2f6cd0', '#6fb0f4'], YEL = ['#5c3204', '#d08a14', '#fcc838', '#fff0a0'];
const IVORY = ['#4a3a34', '#c0a888', '#f2e6cc', '#ffffff'], BLACK = ['#08080c', '#1c1c26', '#34343f', '#6c6c7c'], CAP = ['#0c1a20', '#1c4650', '#2f7078', '#64acac'], FACE = ['#7a5a54', '#d8c4b4', '#fbf2e6', '#ffffff'];
const PRESS = ['#4a3a2a', '#fffaf0', '#fffaf0', '#ffffff'], LID = ['#2a1014', '#ffffff', '#ffffff', '#ffffff'];

const Y = 46; // hauteur de la bouche : le point autour duquel la tête se penche
const grid = () => { const p = new Pix(PET, PET); p.c.fill(null); return p; };
// Des points [x, y, rayon ?] posés sur le dessin : agrandis de k, tournés de a autour de (cx, cy), qui tombe sur la bouche (X, Y).
const turned = (X, a, k = 1, cx = 0, cy = 0) => {
  const c = Math.cos(a) * k, s = Math.sin(a) * k;
  return (q) => q.map(([x, y, ...r]) => [X + (x - cx) * c - (y - cy) * s, Y + (x - cx) * s + (y - cy) * c, ...r]);
};
const moved = (dx, dy, k = 1) => (q) => q.map(([x, y, ...r]) => [dx + k * x, dy + k * y, ...r]);

function dog(m) {
  const p = grid(), D = turned(70, [0.1, 0.12, 0, -0.1][m]), B = moved(-4, 5.5);
  // La queue : dressée quand il est content, cachée sinon.
  if (m >= 2) ribbon(p, B([[16, 74, 4], [9, 66, 3.6], [8, 54, 3], [13, 45, 1.8]]), FUR, { ring: true });
  // Le dos et le cou d'un seul tenant, le plastron clair à l'intérieur du cerne.
  const coat = or(blob(B([[8, 86], [10, 68], [20, 54], [32, 42], [46, 42], [54, 54], [57, 70], [56, 90], [30, 96]])), blob([...B([[22, 58], [54, 62]]), ...D([[-18, 2], [-30, -26], [-48, -18]])]));
  const bib = blob(B([[45, 58], [53, 54], [60, 70], [60, 96], [44, 96], [42, 72]]));
  shape(p, coat, FUR, { sh: [-4, 3], hi: [4, -3] });
  flat(p, and(bib, coat, (x, y) => coat(x + 1, y)), (x, y) => (bib(x - 3, y) ? TAN[2] : TAN[1]));
  // La gueule : les crocs quand il gronde, la langue quand il est ravi, fermée sinon. Puis la tête, le museau clair, la moustache.
  const jaw = [-3, -5, -4.4, 1][m];
  if (m === 3) flat(p, blob(D([[-26, -4], [-2, -3], [0, 5], [-12, 9], [-26, 7]])), '#4a1620');
  shape(p, blob(D([[-30, -4 + jaw], [-14, 1 + jaw], [0, 3 + jaw], [2.4, 6 + jaw], [-3, 9.4 + jaw], [-14, 10.4 + jaw], [-26, 8 + jaw], [-33, 2 + jaw]])), TAN, { sh: [0, 3] });
  if (m === 3) shape(p, blob(D([[-16, 1], [-4, 1.6], [3, 5], [4.6, 12], [1, 16], [-3, 13], [-5, 7]])), TONGUE, { sh: [-1.6, 1], hi: [1.4, -1] });
  if (m === 0) for (const x of [-13, -8, -3, 1.4]) flat(p, poly(D([[x - 1.7, -1], [x + 1.7, -1], [x + 0.2, 4]])), '#ffffff');
  shape(p, blob(D([[-46, -14], [-44, -27], [-34, -35], [-22, -34], [-14, -27], [-10, -19], [-2, -15], [4, -11], [5, -4], [0, -1], [-12, 0], [-22, 5], [-34, 6], [-43, -2]])), FUR, { sh: [-3, 3], hi: [3, -3] });
  shape(p, blob(D([[-15, -15], [-6, -15], [3, -12], [4.6, -4], [0, -0.6], [-10, 0.6], [-18, -1], [-19, -9]])), TAN, { sh: [0, 3], hi: [1, -2], line: false });
  stroke(p, D([[-20, 1.4, 0.6], [-10, 1, 0.6], [1, -0.4, 0.6]]), FUR[0]);
  for (const [x, y] of D([[-10, -5], [-7, -3.4], [-12, -2.6]])) p.set(x, y, TAN[1]);
  shape(p, blob(D([[0, -15.4], [6, -15], [7.6, -11], [5, -7.6], [1, -9]])), NOSE, { sh: [0, 1.6], hi: [-1, -1.4] });
  // L'œil, la paupière lourde quand il se méfie, le sourcil.
  const [[ex, ey]] = D([[-19, -20]]);
  if (m === 3) stroke(p, [[ex - 4, ey + 1.4, 0.7], [ex, ey - 1.6, 0.9], [ex + 4, ey + 1.4, 0.7]], FUR[0]);
  else {
    shape(p, oval(ex, ey, 4.4, 4.2), WHITE, { sh: [0, 0] });
    disc(p, ex + 1, ey + 0.6, 2.5, '#5a3212'); disc(p, ex + 1.2, ey + 0.8, 1.5, '#120a08'); p.set(ex, ey - 0.8, '#ffffff');
    if (m < 2) {
      const [lid, slope] = [[-0.4, 0.45], [-0.2, -0.1]][m], over = (x, y) => y - ey - lid - (x - ex) * slope;
      flat(p, and(oval(ex, ey, 4, 3.8), (x, y) => over(x, y) < 0), (x, y) => (over(x, y) > -1.2 ? FUR[0] : FUR[2]));
    }
  }
  stroke(p, D([[[-25, -27.4, 0.7], [-19, -25.6, 1], [-14, -22.4, 0.8]], [[-25, -25, 0.6], [-20, -27, 0.8], [-15.4, -27, 0.6]], [[-23, -27, 0.5], [-19, -28, 0.7], [-15.4, -26.4, 0.5]], [[-24, -26.6, 0.5], [-19.6, -28.4, 0.7], [-15.6, -26.6, 0.5]]][m]), FUR[0]);
  // L'oreille : couchée, en arrière, tombante, dressée.
  shape(p, blob(D([[[-44, -26], [-56, -24], [-60, -16], [-50, -16], [-42, -18]], [[-40, -30], [-50, -28], [-56, -20], [-50, -14], [-42, -20]], [[-36, -32], [-46, -30], [-50, -14], [-46, 0], [-39, 0], [-35, -12], [-30, -24]], [[-36, -30], [-47, -36], [-55, -28], [-54, -16], [-46, -12], [-38, -18], [-31, -24]]][m])), EAR, { sh: [-2, 3], hi: [2, -2] });
  return p;
}

function parrot(m) {
  const p = grid(), k = 0.6, X = 60, D = turned(X, [0.02, -0.04, -0.06, -0.12][m], k, 87, 53), S = moved(X - k * 87, 13, k);
  // Le corps et ses plumes, puis l'aile pliée : bleu, jaune, rouge.
  shape(p, blob(S([[42, 46], [62, 44], [78, 62], [84, 84], [82, 130], [40, 132], [33, 90], [35, 60]])), RED, { sh: [-4, 3], hi: [3, -3] });
  for (const [x, y] of [[68, 74], [76, 74], [71, 83], [78, 85], [68, 92], [76, 95], [71, 103]]) stroke(p, S([[x - 3, y - 2, 0.5], [x, y + 1, 0.5], [x + 3, y - 2, 0.5]]), RED[1]);
  shape(p, blob(S([[42, 56], [54, 62], [58, 78], [54, 104], [42, 130], [20, 130], [22, 112], [25, 90], [29, 70]])), WING, { sh: [3, 2], hi: [-2, -2] });
  for (const [x0, y0, x1, y1] of [[36, 96, 30, 124], [46, 94, 41, 118]]) stroke(p, S([[x0, y0, 0.5], [x1, y1, 0.5]]), WING[0]);
  shape(p, blob(S([[42, 58], [54, 63], [58, 78], [54, 94], [42, 99], [30, 97], [25, 89], [29, 72]])), YEL, { sh: [2, 3], hi: [-2, -2] });
  shape(p, blob(S([[43, 55], [54, 61], [57, 73], [52, 82], [41, 84], [31, 81], [29, 72], [34, 62]])), RED, { sh: [2, 3], hi: [-2, -2] });
  if (m === 0) for (const q of [[[42, 38], [24, 34], [42, 50]], [[42, 48], [22, 50], [44, 60]]]) shape(p, poly(D(q)), RED, { sh: [0, 2] }); // furieux : le cou hérissé
  // La tête, la joue nue, le bec et son crochet noir.
  shape(p, blob(D([[38, 40], [42, 25], [54, 17], [68, 18], [78, 27], [80, 40], [77, 54], [66, 63], [50, 64], [40, 56]])), RED, { sh: [-3, 3], hi: [3, -3] });
  shape(p, blob(D([[57, 27], [70, 24], [81, 29], [83, 43], [78, 54], [66, 55], [56, 47], [54, 36]])), FACE, { sh: [-2, 2], ink: '#8a3a34' });
  const open = [-1, -5, -5, 1][m]; // le bec du bas : il râle ou il rit, fermé sinon
  if (open > -5) flat(p, blob(D([[74, 46], [96, 48], [92, 60 + open], [76, 60 + open]])), '#5a1420');
  shape(p, blob(D([[72, 52 + open], [80, 56 + open], [90, 57 + open], [92, 62 + open], [84, 68 + open], [74, 65 + open], [69, 58 + open]])), BLACK, { sh: [1.4, 1.6], hi: [-1.4, -1.2] });
  const beak = blob(D([[74, 25], [84, 22], [96, 26], [104, 36], [106, 49], [101, 62], [98, 55], [92, 49], [82, 48], [75, 45], [72, 34]]));
  shape(p, beak, IVORY, { sh: [-2, 3], hi: [2, -3] });
  flat(p, and(beak, or(poly(D([[70, 45], [84, 46], [94, 47], [100, 53], [102, 66], [90, 62], [70, 54]])), poly(D([[99, 50], [112, 45], [112, 68], [98, 68]])))), (x, y, under) => (under === IVORY[0] ? null : BLACK[1]));
  const [[nx, ny]] = D([[79, 32]]);
  for (const [x, y] of [[nx, ny], [nx + 1, ny], [nx, ny + 1]]) p.set(x, y, IVORY[0]);
  // L'œil, la paupière toujours un peu lourde (il a bu).
  const [[ex, ey]] = D([[67.5, 37]]);
  if (m === 3) stroke(p, [[ex - 4, ey + 1.6, 0.7], [ex, ey - 1.8, 0.9], [ex + 4, ey + 1.6, 0.7]], LID[0]);
  else {
    shape(p, oval(ex, ey, 5.4, 5.2), LID, { sh: [0, 0] });
    disc(p, ex + 1, ey + 1, 3, '#c87a10'); disc(p, ex + 1, ey + 1, 2.3, '#ffc02c'); disc(p, ex + 1.4, ey + 1.2, 1.3, '#14080c'); p.set(ex, ey, '#ffffff');
    const [lid, slope] = [[-0.4, 0.42], [0.9, 0.04], [-1.6, 0.06]][m], over = (x, y) => y - ey - lid - (x - ex) * slope;
    flat(p, and(oval(ex, ey, 4.8, 4.6), (x, y) => over(x, y) < 0), (x, y) => (over(x, y) > -1.2 ? '#7a1a20' : '#e87a62'));
  }
  // La casquette et la carte de presse.
  shape(p, blob(D([[33, 27], [35, 13], [47, 3], [62, 1], [75, 6], [81, 15], [79, 21], [66, 20], [52, 23], [40, 30]])), CAP, { sh: [-3, 3], hi: [3, -3] });
  stroke(p, D([[57, 2, 0.5], [54, 12, 0.5], [55, 21, 0.5]]), CAP[0]);
  shape(p, oval(...D([[57, 2]])[0], 2, 1.4), CAP, { sh: [1, 1] });
  shape(p, blob(D([[50, 22], [64, 18.4], [78, 17], [91, 20], [96, 25], [86, 26], [74, 24], [62, 25.4], [52, 28]])), CAP, { sh: [0, 2], hi: [0, -1.6] });
  shape(p, poly(D([[38, 13], [51, 8.6], [54, 20], [41, 25]])), PRESS, { sh: [0, 0] });
  stroke(p, D([[43, 16, 0.5], [50, 13.4, 0.5]]), '#b8322a');
  stroke(p, D([[44, 20.6, 0.5], [51, 18, 0.5]]), '#6c6c7c');
  return p;
}

// Peint l'animal (« dog » ou « parrot ») dans un canevas de PET × PET ; chaque humeur n'est dessinée qu'une fois.
const done = new Map();
export function drawPet(cv, who, mood) {
  const key = who + mood;
  if (!done.has(key)) {
    const p = (who === 'dog' ? dog : parrot)(mood), out = new ImageData(PET, PET);
    p.c.forEach((c, i) => { if (c) out.data.set([...hex(c), 255], i * 4); });
    done.set(key, out);
  }
  cv.width = cv.height = PET;
  cv.getContext('2d').putImageData(done.get(key), 0, 0);
}
