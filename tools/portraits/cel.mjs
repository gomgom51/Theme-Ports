// Du volume à l'aplat : trois tons par matière (ombre, ton, lumière), une seule ombre portée (sous le menton).
import { render } from './sculpt.mjs';
const W = 80,
  H = 80;
// mats : { ramp, lo, hi } par objet (sous lo : l'ombre ; au-dessus de hi : la lumière) ; o.castFrom : la matière qui reçoit
// l'ombre du menton.
export function celPaint(p, objs, mats, o = {}) {
  const R = render(objs, { key: o.key || [-0.42, -0.5, 0.76] }),
    { Z, I, V } = R;
  const cast = o.castFrom != null ? render(objs, { key: o.castKey || [-0.25, -0.75, 0.6], shadow: true }) : null,
    T = new Int8Array(W * H).fill(-1);
  for (let i = 0; i < W * H; i++) {
    const m = I[i];
    if (m < 0) continue;
    const M = mats[m];
    const v = V[i];
    T[i] = v < (M.lo ?? 0.42) ? 1 : v > (M.hi ?? 0.94) ? 3 : 2;
    if (cast && m === o.castFrom && cast.V[i] < 0.2) T[i] = 1;
  }
  // contours nets : chaque pixel prend le ton le plus fréquent autour de lui (deux passes)
  for (let k = 0; k < 2; k++) {
    const c = T.slice();
    for (let y = 1; y < H - 1; y++)
      for (let x = 1; x < W - 1; x++) {
        const i = y * W + x;
        if (I[i] < 0) continue;
        const n = [0, 0, 0, 0];
        for (let b = -1; b <= 1; b++)
          for (let a = -1; a <= 1; a++) {
            const q = i + b * W + a;
            if (I[q] === I[i]) n[c[q]] += a || b ? 1 : 1.5;
          }
        T[i] = n.indexOf(Math.max(...n));
      }
  }
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x,
        m = I[i];
      if (m < 0 || (o.only && !o.only.includes(m))) continue;
      const M = mats[m];
      const nb = [x ? i - 1 : i, x < W - 1 ? i + 1 : i, y ? i - W : i, y < H - 1 ? i + W : i];
      const edge = nb.some((k) => I[k] >= 0 && (Z[k] < Z[i] - 9 || (I[k] !== m && Z[k] < Z[i])));
      p.set(x, y, edge ? M.ramp[0] : M.ramp[T[i]], M.mat ?? 1);
    }
  return { ...R, T };
}
