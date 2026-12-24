# Une grande image peinte ramenée à gros pixels, pour stills/ : palette qui garde les couleurs rares (yeux, or), couleur dominante de chaque
# case, traits foncés tenus. Usage : python3 tools/portraits/shrink.py peinture.png stills/qui.png [80]   (160 sans le nombre ; carrée)
import sys, numpy as np
from PIL import Image

def palette(a, k):  # k-moyennes sur les teintes présentes, pesées par la racine de leur surface
    q = (a.reshape(-1, 3) >> 3).astype(np.int32); key = q[:, 0] << 10 | q[:, 1] << 5 | q[:, 2]; u, inv, cnt = np.unique(key, return_inverse=True, return_counts=True)
    c = np.stack([np.bincount(inv, a.reshape(-1, 3)[:, i]) / cnt for i in range(3)], 1); ok = cnt > 12; c, w = c[ok], cnt[ok] ** .5; S = np.array([1., 1.2, .9]); x = c * S; m = [x[w.argmax()]]
    for _ in range(k - 1): d = ((x[:, None] - np.array(m)[None]) ** 2).sum(2).min(1); m.append(x[(d * w).argmax()])
    m = np.array(m)
    for _ in range(14):
        b = ((x[:, None] - m[None]) ** 2).sum(2).argmin(1)
        for i in range(k):
            if (b == i).any(): m[i] = np.average(x[b == i], 0, w[b == i])
    return m / S
def snap(a, P):
    S = np.array([1., 1.2, .9]); f = a.reshape(-1, 3); q = (f >> 2).astype(np.int32); key = q[:, 0] << 12 | q[:, 1] << 6 | q[:, 2]; u, i = np.unique(key, return_index=True); inv = np.searchsorted(u, key); t = ((f[i][:, None] * S - P[None] * S) ** 2).sum(2).argmin(1); return t[inv].reshape(a.shape[:2])
def shrink(im, n, k, dark, line, ratio=.66, s=8):
    a = np.array(im.convert('RGB')); P = palette(a, k); t = snap(a, P); H = len(t); g = ((np.arange(n * s) + .5) * H / (n * s)).astype(int); t = t[np.ix_(g, g)].reshape(n, s, n, s).transpose(0, 2, 1, 3).reshape(n * n, -1)
    C = np.stack([(t == i).sum(1) for i in range(k)], 1).astype(float); lum = P @ np.array([.3, .59, .11]); T = s * s
    dk = lum < 46; r = C[:, dk].sum(1) / T; D = C.copy(); L = r >= dark; D[np.ix_(L, ~dk)] = 0; M = ~L & (r < .999); D[np.ix_(M, dk)] = 0
    b = D.argmax(1); low = lum[None] < (lum[b] * ratio)[:, None]; E = np.where(low, C, 0); q = (E.sum(1) / T >= line) & ~L & (lum[b] > 70); b[q] = E[q].argmax(1)
    o = np.round(P[b]).clip(0, 255).astype(np.uint8).reshape(n, n, 3)
    # points seuls : un pixel que rien ne prolonge, ni à côté ni en biais
    q = o.astype(int); c = o.copy()
    for y in range(1, n - 1):
        for x in range(1, n - 1):
            v = q[y - 1:y + 2, x - 1:x + 2].reshape(-1, 3); d = np.abs(v - q[y, x]).sum(1); m = np.delete(v, 4, 0)
            if (d > 70).sum() == 8 and q[y, x] @ [.3, .59, .11] < 110 and np.abs(m - np.median(m, 0)).sum(1).max() < 150:
                u, z = np.unique(m, axis=0, return_counts=True); c[y, x] = u[z.argmax()]
    return Image.fromarray(c)

if __name__ == '__main__':
    small = sys.argv[3:] == ['80']
    shrink(Image.open(sys.argv[1]), *((80, 44, .3, .3) if small else (160, 60, .25, .34))).save(sys.argv[2])
