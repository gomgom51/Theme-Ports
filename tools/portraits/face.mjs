// Le visage de trois quarts : yeux, sourcils, nez et bouche posés au pixel aux points projetés de la tête sculptée.
import { headSDF, rotation, place, proj, cap, ell, smin } from './sculpt.mjs';
import { put, stroke } from '../../web/js/ui/flatkit.js';
import { mix } from '../../web/js/ui/advisorkit.js';
const mir = (r) => r.map((l) => [...l].reverse().join(''));
const EYES = {
  man: {
    near: {
      open: ['.KKKKKKK.', 'KWWIPIWWK', '.WWgPIWW.', '..WIIIW..', '...sss...'],
      half: ['..eeeee..', 'KKKKKKKKK', '.WWgPIWW.', '..WIIIW..', '...sss...'],
      closed: ['.........', '..eeeee..', '.eeeeeee.', 'KKKKKKKKK', '...sss...'],
    },
    far: {
      open: ['.KKKKK.', 'KWIPIWK', 'WWgPIW.', '.WIIIW.', '..sss..'],
      half: ['..eee..', 'KKKKKKK', 'WWgPIW.', '.WIIIW.', '..sss..'],
      closed: ['.......', '..eee..', '.eeeee.', 'KKKKKKK', '..sss..'],
    },
  },
  fem: {
    near: {
      open: ['K..eeeee.', 'KKKKKKKKe', '.KWIPIWWK', '..WgPIWWK', '..WIIIWK.', '..sKKKK..'],
      half: ['...eeeee.', 'K.eeeeeee', '.KKKKKKKK', '..WIPIWK.', '..WIIIWK.', '..sKKKK..'],
      closed: ['.........', '..eeeeee.', 'K.eeeeeee', '.KeeeeeeK', '..KKKKKK.', '.........'],
    },
    far: {
      open: ['.eeeee.', 'eKKKKKK', 'KIPIWK.', 'KgPIW..', 'KIIIW..', '.KKKs..'],
      half: ['.eeeee.', 'eeeeeee', 'KKKKKKK', 'KIPIW..', 'KIIIW..', '.KKKs..'],
      closed: ['.......', '.eeeee.', 'eeeeeee', 'KeeeeeK', '.KKKK..', '.......'],
    },
  },
  lid: {
    near: {
      open: ['..eeeee..', '.eeeeeeee', 'KKKKKKKKK', '.WIPIWWK.', '..WIIWW..', '..sssss..'],
      half: ['..eeeee..', '.eeeeeeee', '.eeeeeeee', 'KKKKKKKKK', '..WIIWW..', '..sssss..'],
      closed: ['.........', '..eeeee..', '.eeeeeeee', '.eeeeeeee', 'KKKKKKKKK', '..sssss..'],
    },
    far: {
      open: ['.eeeee.', 'eeeeeee', 'KKKKKKK', 'WIPIWK.', '.WIIW..', '..sss..'],
      half: ['.eeeee.', 'eeeeeee', 'eeeeeee', 'KKKKKKK', '.WIIW..', '..sss..'],
      closed: ['.......', '.eeeee.', 'eeeeeee', 'eeeeeee', 'KKKKKKK', '..sss..'],
    },
  },
  // le visage de joueur de poker : la paupière basse sur l'iris (i : son haut à l'ombre), le blanc gris au coin (w) ; la tête est tournée,
  // mais l'iris glisse vers nous et la pupille est large : elle regarde le joueur dans les yeux
  poker: {
    near: {
      open: ['.eeeeee..', '.KKKKKKK.', 'KWiPPiWWK', '.wIPPIWw.', '..IIII...', '....ss...'],
      half: ['.eeeeee..', '.eeeeeee.', 'KKKKKKKK.', '.wIPPIWwK', '..IIII...', '....ss...'],
      closed: ['.........', '..eeeee..', '.eeeeeee.', 'Keeeeeee.', '.KKKKKKK.', '....ss...'],
    },
    far: {
      open: ['.eeeee.', '.KKKKK.', 'KiPPiWK', '.IPPIW.', '.IIII..', '...ss..'],
      half: ['.eeeee.', '.eeeee.', '.KKKKKK', '.IPPIW.', '.IIII..', '...ss..'],
      closed: ['.......', '.eeeee.', '.eeeee.', '.eeeeeK', '.KKKKK.', '...ss..'],
    },
  },
  cold: {
    near: {
      open: ['.........', 'KKKKKKKKK', '.WWIPIWWK', '..WWIIW..', '..sssss..'],
      half: ['.........', '.eeeeeee.', 'KKKKKKKKK', '..WWIIW..', '..sssss..'],
      closed: ['.........', '..eeeee..', '.eeeeeee.', 'KKKKKKKKK', '..sssss..'],
    },
    far: {
      open: ['.......', 'KKKKKKK', 'WIPIWWK', '.WIIW..', '..sss..'],
      half: ['.......', 'eeeeeee', 'KKKKKKK', '.WIIW..', '..sss..'],
      closed: ['.......', '.eeeee.', 'eeeeeee', 'KKKKKKK', '..sss..'],
    },
  },
};
// s = 1 : la personne regarde vers la droite de l'image (œil proche à gauche) ; s = -1 : vers la gauche
export function eyes(p, P, s, kind, pal, st = {}, dy = -3) {
  const b = EYES[kind],
    k = st.blink || 'open',
    [n1, n2] = P(-5.1 * s, 0.2, 11.4).map(Math.round),
    [f1, f2] = P(5.1 * s, 0.2, 11.4).map(Math.round),
    F = s > 0 ? (r) => r : mir;
  const E = { K: '#1a0c10', W: '#ffffff', P: '#140a10', g: '#ffffff', ...pal };
  put(p, n1 - 4, n2 + dy, F(b.near[k]), E);
  put(p, f1 - 3, f2 + dy, F(b.far[k]), E);
  return { n: [n1, n2], f: [f1, f2] };
}
// sourcils : points relatifs à l'œil, dessinés pour s = 1
export function brows(p, at, s, col, near, far, st = {}) {
  const L = -(st.lift || 0);
  for (const [c, q] of [
    [at.n, near],
    [at.f, far],
  ])
    stroke(
      p,
      q.map(([x, y, r]) => [c[0] + 0.5 + x * s, c[1] + y + L, r]),
      col,
    );
}
export function noseAt(p, P, s, R, o = {}) {
  const [x, y] = P(0, 6.2, 15.4).map(Math.round),
    k = o.k || mix(R[0], R[1], 0.45),
    r = o.wide ? ['...hh..', '...hh..', '...hhs.', '..hhhs.', '..hhhss', '.K.hhss', '..KKKK.'] : ['...h..', '...h..', '...hs.', '..hhs.', '.K.hss', '..KKK.'];
  put(p, x - 3, y - r.length + 2, s > 0 ? r : mir(r), { h: R[3], s: R[1], K: k });
}
const M12 = {
  grin: ['K..........K', '.KUUU..UUUK.', '.KTTTTTTTTK.', '..KTTTTTTK..', '...LLLLLL...'],
  smile: ['K..........K', '.KUUUUUUUUK.', '..KKKKKKKK..', '...LLLLLL...', '....LLLL....'],
  calm: ['............', 'K.UUUUUUUU.K', '.KKKKKKKKKK.', '...LLLLLL...', '....LLLL....'],
  flat: ['............', '..UUUUUUUU..', '.KKKKKKKKKK.', '...LLLLLL...'],
  half: ['............', '.KUUUUUUUUK.', '..KTTTTTTK..', '..KDDDDDDK..', '...LLLLLL...'],
  open: ['............', '.KUUUUUUUUK.', '..KTTTTTTK..', '..KDDDDDDK..', '..KDGGGGDK..', '...LLLLLL...'],
  oh: ['............', '....UUUU....', '...KDDDDK...', '...KDDDDK...', '...KDGGDK...', '....LLLL....'],
};
export function mouthAt(p, P, s, name, pal, o = {}) {
  const [x, y] = P(0.2 * s, o.y ?? 10, 13.4).map(Math.round),
    r = M12[name];
  put(p, x - 6 + (o.dx || 0), y - 3, s > 0 ? r : mir(r), { T: '#ffffff', D: '#3c0e18', G: '#c4505a', ...pal });
  return [x, y];
}
export function head(f, C, yaw, pitch, roll, s = 1.2) {
  const M = rotation(yaw, pitch, roll);
  return { sdf: place(headSDF(f), C, M, s), P: proj(C, M, s) };
}
export const torso = (neck, sh, k = 6) => {
  const [a, b, r0, r1] = neck,
    n = cap(a, b, r0, r1),
    e = ell(...sh);
  return (x, y, z) => smin(n(x, y, z), e(x, y, z), k);
};
export const down = (dy) => (q) => q.map(([x, y, r]) => [x, y + dy, r]);
