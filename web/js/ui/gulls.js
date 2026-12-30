// Les mouettes du port : treize cris coupés dans trois vrais enregistrements fournis par Clement (2026-12-29 : « nothing beats
// real » ; sons/mouettes/, d'où vient chacun : sons/LISEZMOI.txt), à la place du seul cri synthétisé qui revenait sans cesse.
// Sa demande : des cris différents, pas plus nombreux. Un paquet qu'on mélange les fait tous sortir avant qu'un seul revienne.

const FILES = ['aigu-1', 'aigu-2', 'long-1', 'long-2', 'long-3', 'long-4', 'seul-1', 'seul-2', 'rire-1', 'rire-2', 'rire-3', 'duo', 'bande'];
// Le temps laissé entre deux mouettes (s) : au large (`every`), à l'écran d'accueil (`title`) ; depuis la dernière entendue, avant
// qu'un navire qui arrive en fasse crier une autre (`rest`), et avant qu'une autre crie au large (`far`). `rate` : la vitesse de
// lecture, tirée à chaque fois : le même cri revient un peu plus haut, jamais plus bas (les aigus pèsent moins à l'oreille).
export const GULLS = { every: [35, 110], title: [6, 15], rest: 45, far: 20, rate: [1, 1.12] };

const rnd = (a, b) => a + Math.random() * (b - a);
const cries = new Map(); // nom → son décodé
let heard = -Infinity, left = [], last = null;

export function loadGulls(ctx) {
  for (const name of FILES) {
    fetch(`sons/mouettes/${name}.mp3`).then((res) => (res.ok ? res.arrayBuffer() : Promise.reject()))
      .then((b) => ctx.decodeAudioData(b)).then((buf) => cries.set(name, buf)).catch(() => {}); // un cri de moins
  }
}

// Le prochain cri du paquet ; remélangé quand il est vide, jamais deux fois de suite le même.
function nextCry() {
  if (!left.length) {
    left = [...cries.keys()].sort(() => Math.random() - 0.5);
    if (left.length > 1 && left.at(-1) === last) left.unshift(left.pop());
  }
  return (last = left.pop());
}

// Aucune mouette depuis `rest` secondes, à l'instant `t` ?
export const gullRested = (t, rest) => t - heard >= rest;

// Une mouette passe : son cri traverse d'un côté à l'autre, plus sourd et plus faible au loin, avec un peu d'écho du bassin.
// near : 0 (au large) à 1 (sur le quai). Rend sa durée (s), 0 si aucun cri n'est chargé.
export function gull(ctx, out, t, { gain = 0.65, near = 0.15, reverb = null } = {}) {
  const buf = cries.get(nextCry());
  if (!buf) return 0;
  heard = t;
  const distance = Math.max(0, 1 - near - rnd(0, 0.35)), from = rnd(-0.85, 0.85);
  const src = ctx.createBufferSource(), air = ctx.createBiquadFilter(), g = ctx.createGain();
  src.buffer = buf;
  src.playbackRate.value = rnd(...GULLS.rate);
  const dur = buf.duration / src.playbackRate.value;
  air.type = 'lowpass'; air.frequency.value = 9000 - distance * 5000;
  g.gain.value = gain * (1 - distance * 0.55);
  let end = src.connect(air).connect(g);
  if (ctx.createStereoPanner) {
    const p = ctx.createStereoPanner();
    p.pan.setValueAtTime(from, t);
    p.pan.linearRampToValueAtTime(from - Math.sign(from) * rnd(0.2, 0.7), t + dur);
    end = end.connect(p);
  }
  end.connect(out);
  if (reverb) {
    const send = ctx.createGain();
    send.gain.value = 0.1 + distance * 0.35;
    end.connect(send).connect(reverb);
  }
  src.start(t);
  return dur;
}
