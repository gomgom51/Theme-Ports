# Les peintures du style « tatouage de marin » (1024 × 1024, faites par ElevenLabs à la demande du propriétaire, gardées hors du dépôt) ramenées
# à 160 × 160 et à 80 × 80 dans stills/tattoo/. shrink.py fait le plus gros ; ici, le papier devient d'un seul ton, les mélanges de deux encres au
# bord des traits s'en vont, chacun prend sa couleur de peau (TONES), et les yeux, les bouches et les petits objets sont repris au pixel (HAND).
# Usage : python3 tools/portraits/tattoostills.py dossier-des-peintures [qui …]   (dossier/qui-tattoo.png ; quelques secondes)
import sys, numpy as np
from collections import deque
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFilter
from kit import HERE, hx
from shrink import shrink
from tattoohand import HAND, INK, LETTERS, TONES

PAPER = hx('#f0dfb8')
far = lambda a, c: np.abs(a.astype(int) - np.asarray(c, int)).sum(-1)
def merge(o, d=20):  # deux tons presque pareils n'en font qu'un, le plus fréquent
    u, c = np.unique(o.reshape(-1, 3), axis=0, return_counts=True); kept = []
    for i in c.argsort()[::-1]:
        m = next((k for k in kept if far(u[i], k) <= d), None)
        if m is None: kept.append(u[i])
        else: o[(o == u[i]).all(-1)] = m
    return o
def mixes(o):  # un pixel seul dont la couleur est entre celles de deux voisins n'est qu'un bord flou : il prend la plus proche des deux
    n = len(o); q = o.astype(float); c = o.copy()
    for y in range(1, n - 1):
        for x in range(1, n - 1):
            v = np.delete(q[y - 1:y + 2, x - 1:x + 2].reshape(-1, 3), 4, 0); p = q[y, x]
            if (np.abs(v - p).sum(1) < 12).sum() > 1: continue
            u, k = np.unique(v, axis=0, return_counts=True); u = u[k > 1]
            for i in range(len(u)):
                for j in range(i):
                    d = u[j] - u[i]; L = d @ d
                    if L < 6400: continue
                    t = (p - u[i]) @ d / L
                    if .12 < t < .88 and np.abs(u[i] + t * d - p).sum() < 42: c[y, x] = u[j] if t > .5 else u[i]
    return c
def flood(ok, seeds):
    S = np.zeros(ok.shape, bool); q = deque()
    for p in seeds:
        if ok[p] and not S[p]: S[p] = 1; q.append(p)
    while q:
        y, x = q.popleft()
        for v, w in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
            if 0 <= v < len(ok) and 0 <= w < len(ok) and ok[v, w] and not S[v, w]: S[v, w] = 1; q.append((v, w))
    return S
def creams(o, stop):  # le papier, depuis les bords, d'un seul ton ; les blancs enfermés par un trait, chacun du sien
    n = len(o); ok = (far(o, PAPER) <= 62) & (o.astype(int).sum(-1) > 560) & ~stop; S = flood(ok, [p for k in range(n) for p in ((0, k), (n - 1, k), (k, 0), (k, n - 1))]); o[S] = PAPER; left = ok & ~S
    speck = (far(o, PAPER) <= 150) & (o.astype(int).sum(-1) > 480) & ~stop & ~S  # les taches du vieux papier : rien que du papier autour
    while speck.any():
        y, x = np.argwhere(speck)[0]; R = flood(speck, [(y, x)]); speck &= ~R; p = np.pad(R, 1); e = (p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]) & ~R
        if S[e].all(): S |= R; o[R] = PAPER; left &= ~R
    while left.any():
        y, x = np.argwhere(left)[0]; R = flood(left, [(y, x)]); left &= ~R; u, c = np.unique(o[R], axis=0, return_counts=True); o[R] = u[c.argmax()]
def go(job):
    w, z = job; im = Image.open(f'{sys.argv[1]}/{w}-tattoo.png').convert('RGB').filter(ImageFilter.MedianFilter(5)); o = mixes(merge(np.array(shrink(im, z, *((26, .34, .34) if z == 160 else (24, .42, .40))))))
    def mask(P): m = Image.new('1', (z, z)); ImageDraw.Draw(m).polygon([(x * z / 160, y * z / 160) for x, y in P], fill=1); return np.array(m)
    t = TONES.get(w, {}); stop = np.zeros((z, z), bool)
    for P, c in t.get('keep', ()): m = mask(P); stop |= m; o[m & (far(o, PAPER) <= 62)] = hx(c)  # un blanc ou une peau claire que le papier ne doit pas envahir
    if 'stripes' in t:  # les rayures du costume, plus fines qu'un pixel : la part de clair de chaque case, loin des blancs et des ors
        P, ink, *cols = t['stripes']; A = np.array(im.resize((z * 8, z * 8), 0)).reshape(z, 8, z, 8, 3).transpose(0, 2, 1, 3, 4).reshape(z, z, 64, 3); thin = ((A @ np.array([.3, .59, .11])) > 72).mean(2)
        cloth = far(o, hx(ink)) <= 40; other = (lum(o) > 90) & (o.astype(int).max(-1) - o.astype(int).min(-1) > 40) | (o.astype(int).sum(-1) > 560); grow = lambda m: sum(np.roll(m.astype(int), (dy, dx), (0, 1)) for dy in (-1, 0, 1) for dx in (-1, 0, 1))
        m = mask(P) & (grow(cloth) >= 3) & (grow(other) == 0); o[m & (lum(o) > 40)] = hx(ink); o[m & (thin >= (.2 if z == 160 else .13))] = hx(cols[z == 80])
    creams(o, stop); src = o.copy()
    for a, b, *P in t.get('swap', ()):
        m = far(src, hx(a)) <= 26
        for p in P: m &= mask(p)
        o[m] = hx(b)
    for what, *v in HAND.get((w, z), ()):
        if isinstance(what, str): i = Image.fromarray(o); getattr(ImageDraw.Draw(i), what)(v[0], fill=v[1]); o = np.array(i); continue
        for j, r in enumerate(v[1]):
            for i, c in enumerate(r):
                if c != ' ': o[v[0] + j, what + i] = hx({**LETTERS, **INK.get(w, {})}[c])
    Image.fromarray(o).save(f'{HERE}/stills/tattoo/{w}-{z}.png'); return w, z, len(np.unique(o.reshape(-1, 3), axis=0))
lum = lambda a: a @ np.array([.3, .59, .11])
ALL = ['lucia', 'hector', 'akinyi', 'zafir', 'augustin', 'petruta', 'max', 'grace', 'leo', 'viktor', 'jolly', 'proud', 'fierce', 'shady', 'angry', 'weary', 'sleepy', 'afraid', 'herJolly', 'herFierce', 'herAngry', 'herSleepy']
if __name__ == '__main__':
    with Pool() as p: print(*p.map(go, [(w, z) for w in sys.argv[2:] or ALL for z in (160, 80)], 1))
