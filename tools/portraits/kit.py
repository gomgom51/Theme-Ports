# Les outils des portraits qui parlent (faces160.py, faces80.py, captains.py) : une image tenue en pixels (numpy), des zones en polygones,
# et de quoi déplacer un morceau, reboucher derrière lui, ouvrir une bouche. Python 3, numpy et Pillow.
import os, numpy as np
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__))
hx = lambda c: np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)], np.uint8)
def load(n): return np.array(Image.open(f'{HERE}/stills/{n}.png').convert('RGB'))
def area(P, n=160): m = Image.new('1', (n, n)); ImageDraw.Draw(m).polygon([(x * n / 160, y * n / 160) for x, y in P] if n != 160 else P, fill=1); return np.array(m)  # P toujours en 160
def lum(a): return a @ np.array([.3, .59, .11])
def near(a, *cs, t=40): return np.any([np.abs(a.astype(int) - hx(c)).sum(-1) < t for c in cs], 0)  # les pixels proches d'une de ces couleurs
def rgb(c): return tuple(int(v) for v in hx(c))
def curve(p, c, q, n=60): t = np.linspace(0, 1, n)[:, None]; return [tuple(v) for v in (1 - t) ** 2 * np.array(p) + 2 * t * (1 - t) * np.array(c) + t ** 2 * np.array(q)]
def specks(a, m, keep=()):  # points isolés : un pixel seul, différent de presque tous ses voisins
    o = a.copy()
    for y in range(1, 159):
        for x in range(1, 159):
            if m[y, x] and (x, y) not in keep:
                v = a[y - 1:y + 2, x - 1:x + 2].reshape(-1, 3); d = np.abs(v.astype(int) - a[y, x]).sum(1); v = v[d > 60]
                if len(v) >= 8:
                    u, c = np.unique(v, axis=0, return_counts=True); o[y, x] = u[c.argmax()]
    return o
def behind(a, m, k=6):  # ce qu'il y a derrière une partie qui bouge : les pixels voisins, de proche en proche
    o = a.copy(); hole = m.copy()
    for _ in range(k):
        for dy, dx in ((0, -1), (0, 1), (-1, 0), (1, 0)):
            s = np.roll(o, (dy, dx), (0, 1)); h = np.roll(hole, (dy, dx), (0, 1)); t = hole & ~h; o[t] = s[t]; hole = hole & ~t
    return o
def shift(a, src, m, dy):  # la partie m de src, déplacée de dy ; le bas de l'image se prolonge
    n = len(a); o = a.copy(); ys, xs = np.nonzero(m); t = ys + dy; k = (t >= 0) & (t < n); o[t[k], xs[k]] = src[ys[k], xs[k]]
    if dy < 0:
        for y in range(n + dy, n): q = m[n - 1]; o[y, q] = src[n - 1, q]
    return o
def put(a, x, y, rows, pal):
    for j, r in enumerate(rows):
        for i, c in enumerate(r):
            if c != '.' and 0 <= y + j < len(a) and 0 <= x + i < len(a): a[y + j, x + i] = hx(pal[c])
def drop(a, x0, L, B, g, fill):  # ouvrir : tout ce qui est sous la ligne L descend de g, colonne par colonne
    o = a.copy()
    for i, (l, b, n) in enumerate(zip(L, B, g)):
        if n > 0:
            x = x0 + i; o[l + 1 + n:b + 1 + n, x] = a[l + 1:b + 1, x]
            for k in range(n): o[l + 1 + k, x] = hx(fill(k, n, i))
    return o
