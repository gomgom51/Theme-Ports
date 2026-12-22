// Tête sculptée en champs de distance, rendue sur la grille de 80 × 80 : elle ne sert qu'à placer les formes du visage et à
// savoir quel côté est dans l'ombre (cel.mjs en fait trois aplats, celle-ci n'est jamais montrée telle quelle).
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const len = (x, y, z) => Math.sqrt(x * x + y * y + z * z);
export const ell = (cx, cy, cz, rx, ry, rz) => (x, y, z) => {
  const a = (x - cx) / rx,
    b = (y - cy) / ry,
    c = (z - cz) / rz,
    k0 = len(a, b, c),
    k1 = len(a / rx, b / ry, c / rz);
  return k1 < 1e-6 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
};
export const cap =
  (a, b, r0, r1 = r0) =>
  (x, y, z) => {
    const bx = b[0] - a[0],
      by = b[1] - a[1],
      bz = b[2] - a[2],
      px = x - a[0],
      py = y - a[1],
      pz = z - a[2];
    const t = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz), 0, 1);
    return len(px - bx * t, py - by * t, pz - bz * t) - (r0 + (r1 - r0) * t);
  };
export const smin = (a, b, k) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
const smax = (a, b, k) => -smin(-a, -b, k);
export function rotation(yaw, pitch, roll) {
  const [cy, sy, cp, sp, cr, sr] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch), Math.cos(roll), Math.sin(roll)];
  // monde = Rz(roll) · Rx(pitch) · Ry(yaw) · local
  const A = [
    [cy, 0, sy],
    [sp * sy, cp, -sp * cy],
    [-cp * sy, sp, cp * cy],
  ];
  const M = [
    [cr * A[0][0] - sr * A[1][0], cr * A[0][1] - sr * A[1][1], cr * A[0][2] - sr * A[1][2]],
    [sr * A[0][0] + cr * A[1][0], sr * A[0][1] + cr * A[1][1], sr * A[0][2] + cr * A[1][2]],
    A[2],
  ];
  return M;
}
// Visage : union lissée de boules et de capsules ; f = réglages de la personne.
export function headSDF(f = {}) {
  const w = f.w ?? 1,
    j = f.jaw ?? 1;
  const parts = [
    [ell(0, -7, -3, 13.2 * w, 13.6, 15.5), 0],
    [ell(0, 5, 2.5, (f.low ?? 10.2) * w, 12.4, 10.6), 6],
    [ell(0, 15.6 + (f.chinY || 0), 8, 3.6 * (f.chinW ?? 1), 3.2, 3.6), 5],
    [ell(-7 * w, 3.4, 6.6, 3.8, 3.6, 3.6), f.cheekK ?? 5],
    [ell(7 * w, 3.4, 6.6, 3.8, 3.6, 3.6), f.cheekK ?? 5],
    [cap([-7.6 * w * j, 6, -1], [-(f.cx ?? 3), 15.4 + (f.chinY || 0), 6], 3.4 * j, f.cr ?? 2.6), 4],
    [cap([7.6 * w * j, 6, -1], [f.cx ?? 3, 15.4 + (f.chinY || 0), 6], 3.4 * j, f.cr ?? 2.6), 4],
    [cap([-6, -3.4, 10], [6, -3.4, 10], f.brow ?? 1.9), 3.5],
    [ell(0, 9.8, 9.4, 4.8, 3.6, 3.6), 3],
  ];
  const n = f.nose || {};
  const nose = [
    [cap([0, -2.4, 11.4], [0, 5 + (n.len || 0), 15 + (n.out || 0)], n.b ?? 1.2, n.t ?? 1.75), 2.2],
    [ell(-(n.w ?? 1.9), 5.6 + (n.len || 0), 12.8, 1.4, 1.2, 1.7), 1.4],
    [ell(n.w ?? 1.9, 5.6 + (n.len || 0), 12.8, 1.4, 1.2, 1.7), 1.4],
  ];
  const L = f.lips ?? 1;
  const lips = [ell(0, 9.2, 12.3, 3.9, 0.95 * L, 1.3 * L), ell(0, 11.1, 12, 3.3, 1.15 * L, 1.5 * L)];
  const sock = [ell(-5.1, 0.2, 14.4, 3.9, 2.6, 3.6), ell(5.1, 0.2, 14.4, 3.9, 2.6, 3.6)],
    ball = [ell(-5.1, 0.4, 8.7, 3.2, 2.9, 3), ell(5.1, 0.4, 8.7, 3.2, 2.9, 3)];
  const ears = f.ears === false ? [] : [ell(-12.4 * w, 1.6, -1.5, 1.5, 3.8, 2.6), ell(12.4 * w, 1.6, -1.5, 1.5, 3.8, 2.6)];
  return (x, y, z) => {
    let d = parts[0][0](x, y, z);
    for (let i = 1; i < parts.length; i++) d = smin(d, parts[i][0](x, y, z), parts[i][1]);
    for (const s of sock) d = smax(d, -s(x, y, z), 2.6);
    for (const [s, k] of nose) d = smin(d, s(x, y, z), k);
    for (const b of ball) d = smin(d, b(x, y, z), 0.8);
    for (const l of lips) d = smin(d, l(x, y, z), 0.9);
    for (const e of ears) d = smin(d, e(x, y, z), 1.2);
    return d;
  };
}
// Scène : objets { sdf } dans l'ordre des matières ; o.key : d'où vient la lumière ; o.shadow : ombres portées.
// Rend la profondeur Z, l'objet touché I et la lumière V de chaque pixel.
export function render(objs, o = {}) {
  const W = 80,
    H = 80,
    LK = norm(o.key || [-0.55, -0.6, 0.6]);
  const Z = new Float32Array(W * H).fill(-99),
    I = new Int8Array(W * H).fill(-1),
    V = new Float32Array(W * H);
  const map = (x, y, z) => {
    let d = 1e9,
      m = -1;
    for (let i = 0; i < objs.length; i++) {
      const k = objs[i].sdf(x, y, z);
      if (k < d) {
        d = k;
        m = i;
      }
    }
    return [d, m];
  };
  const D = (x, y, z) => map(x, y, z)[0];
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      let z = 34,
        hit = -1;
      const X = x + 0.5,
        Y = y + 0.5;
      for (let s = 0; s < 70 && z > -30; s++) {
        const [d, m] = map(X, Y, z);
        if (d < 0.04) {
          hit = m;
          break;
        }
        z -= Math.max(0.05, d * 0.85);
      }
      if (hit < 0) continue;
      const e = 0.35,
        n = norm([D(X + e, Y, z) - D(X - e, Y, z), D(X, Y + e, z) - D(X, Y - e, z), D(X, Y, z + e) - D(X, Y, z - e)]);
      let sh = 1;
      if (o.shadow)
        for (let t = 1.2, s = 0; s < 22 && t < 34; s++) {
          const d = D(X + LK[0] * t + n[0] * 0.3, Y + LK[1] * t + n[1] * 0.3, z + LK[2] * t + n[2] * 0.3);
          if (d < 0.05) {
            sh = 0;
            break;
          }
          sh = Math.min(sh, (5 * d) / t);
          t += clamp(d, 0.5, 3);
        }
      const kd = Math.max(0, n[0] * LK[0] + n[1] * LK[1] + n[2] * LK[2]),
        i = y * W + x;
      Z[i] = z;
      I[i] = hit;
      V[i] = kd * (0.25 + 0.75 * clamp(sh, 0, 1)) + Math.max(0, -n[1]) * 0.25;
    }
  // adoucit les volumes : moyenne des voisins de la même matière et de la même profondeur
  const V2 = V.slice();
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (I[i] < 0) continue;
      let s = V[i] * 2,
        n = 2;
      for (let b = -1; b <= 1; b++)
        for (let a = -1; a <= 1; a++) {
          const X = x + a,
            Y = y + b,
            k = Y * W + X;
          if (X < 0 || Y < 0 || X >= W || Y >= H || I[k] !== I[i] || Math.abs(Z[k] - Z[i]) > 1.6) continue;
          s += V[k];
          n++;
        }
      V2[i] = s / n;
    }
  return { Z, I, V: V2 };
}
const norm = (v) => {
  const k = len(...v) || 1;
  return v.map((a) => a / k);
};
// Place une forme locale dans le monde, et le point de l'image d'un point local.
export function place(sdf, C, M, s = 1) {
  return (x, y, z) => {
    const X = (x - C[0]) / s,
      Y = (y - C[1]) / s,
      Z = (z - C[2]) / s;
    return sdf(M[0][0] * X + M[1][0] * Y + M[2][0] * Z, M[0][1] * X + M[1][1] * Y + M[2][1] * Z, M[0][2] * X + M[1][2] * Y + M[2][2] * Z) * s;
  };
}
export const proj = (C, M, s) => (x, y, z) => [C[0] + s * (M[0][0] * x + M[0][1] * y + M[0][2] * z), C[1] + s * (M[1][0] * x + M[1][1] * y + M[1][2] * z)];
