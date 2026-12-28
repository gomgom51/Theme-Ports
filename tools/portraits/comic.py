# Le style « bande dessinée » (choix du propriétaire, 2026-12-24 : une bande dessinée d'aventure en mer, pour qui n'aime pas l'anime), en 160 × 160
# seulement : « they work in 160, they don't work in 80 ». Mêmes personnes et mêmes états que faces160.py (mouth, blink, lift, dy, gy), et les
# huit humeurs du capitaine comme dans captains.py. Images de stills/comic/ (comicstills.py). Là où un portrait n'a que 80 pixels, le jeu en
# montre un gros plan, sans rien réduire : NEAR = le coin de ces 80 × 80 pixels. BUTTON = le coin de la vue du bouton « Conseil », et cut(qui) la
# personne sans son fond.
import numpy as np
from PIL import Image
from faces160 import seq
from kit import HERE, area, behind, drop, hx, lum, near, shift

def load(n): return np.array(Image.open(f'{HERE}/stills/comic/{n}.png').convert('RGB'))
K = '#0a080a'
def dim(c, k): return '#%02x%02x%02x' % tuple(int(v * k) for v in hx(c))
def lids(a, E, mode, lid):  # à moitié : un trait au milieu de l'œil ; fermée : un trait en bas, un peu courbe
    for top, bot in E:
        X = range(min(top[0][0], bot[0][0]), max(top[-1][0], bot[-1][0]) + 1); T, B = seq(top, X), seq(bot, X); n = len(X)
        for i, x in enumerate(X):
            t, b = T[i], B[i]
            if b < t: continue
            e = min(i, n - 1 - i); m = b if mode == 'closed' else t + max(1, round((b - t) * .5)) if e > 1 else b
            a[t:m + 1, x] = hx(lid); k = 2 if 1 < e and n > 5 else 1; a[max(t, m - k + 1):m + 1, x] = hx(K)
def brows(a, P, skin, up):
    m = area(P) & ~near(a, skin, t=60); c = a.copy(); a[m] = hx(skin); return shift(a, c, m, -up)
def ohm(a, cx, cy, w, h, lip, dark, tongue):  # « o » à l'encre : un trait, la lèvre si elle est maquillée, le noir de la bouche, un trait d'ombre dessous
    y, x = np.mgrid[:160, :160]; ring = lambda c: ((x - cx) / (w / 2 - c)) ** 2 + ((y - cy) / (h / 2 - c)) ** 2 <= .96
    a[ring(0)] = hx(lip or K); q = 2 if lip else 1; m = ring(q); a[m] = hx(dark); a[m & (y > cy + h * .12)] = hx(tongue)
    if lip:  # l'encre sous la lèvre
        e = ring(0) & ~np.roll(ring(0), -1, 0); a[e & (abs(x - cx) < w * .3)] = hx(K)
    else: a[int(cy + h / 2) + 2, int(cx - w * .2):int(cx + w * .2) + 1] = np.round(a[int(cy + h / 2) + 2, int(cx - w * .2):int(cx + w * .2) + 1] * .72)
def line(a, P, x0, x1, ink, under=None):
    for x in range(x0, x1 + 1):
        y = seq(P, [x])[0]; a[y, x] = hx(ink)
        if under and x0 + 2 < x < x1 - 2: a[y + 1, x] = hx(under)
# Par personne : yeux (dessus, dessous) ; bouche = d'où elle s'ouvre (L), jusqu'où le menton descend (B), de combien ; wipe = la bouche à effacer
# pour « o » ou fermer un sourire ; oh ; sourcil ; tête ; geste.
C = dict(
 lucia=dict(eyes=[([(55, 38), (61, 38)], [(55, 41), (60, 41), (61, 40)]), ([(70, 37), (72, 35), (79, 34)], [(70, 38), (73, 39), (76, 38), (79, 36)])],
  mouth=dict(x=(63, 72), L=[(61, 56), (66, 55), (71, 55), (74, 54)], B=63, n=(2, 4), teeth='#f1e6d4', dark='#2e080a', tongue='#a83c3c'), wipe=[(61, 53), (74, 53), (75, 55), (72, 61), (63, 61)], oh=(67, 57, 10, 9, '#a82c22', '#2e080a', '#a83c3c'),
  brow=[(64, 36), (66, 31), (72, 27), (80, 28), (80, 31), (74, 32), (69, 35)],
  head=[(80, 0), (56, 5), (42, 18), (36, 40), (39, 58), (36, 72), (28, 82), (56, 84), (64, 68), (72, 70), (90, 70), (96, 84), (126, 88), (120, 72), (114, 46), (108, 24), (100, 8), (90, 1)],
  hand=[(126, 30), (130, 30), (142, 73), (149, 76), (156, 92), (156, 104), (150, 110), (142, 109), (133, 101), (132, 74), (137, 74)]),
 akinyi=dict(eyes=[([(70, 55), (73, 53), (77, 52), (83, 53), (85, 56)], [(70, 56), (73, 58), (82, 59), (85, 58)]), ([(95, 55), (97, 52), (101, 51), (106, 53)], [(95, 57), (98, 58), (103, 58), (106, 55)])],
  mouth=dict(x=(82, 98), L=[(78, 79), (101, 79)], B=90, n=(2, 5), teeth='#f1e6d4', dark='#24090a', tongue='#9c4438'), wipe=[(76, 73), (102, 73), (101, 88), (77, 88)], oh=(91, 81, 13, 11, '#8c3f2e', '#24090a', '#7c2f28'),
  brow=[(66, 49), (70, 43), (78, 42), (87, 45), (88, 50), (84, 49), (76, 47), (70, 50)],
  head=[(52, 0), (32, 12), (26, 26), (28, 42), (38, 52), (46, 64), (52, 84), (57, 86), (64, 88), (78, 100), (98, 100), (104, 86), (109, 70), (111, 50), (106, 28), (94, 14), (80, 4), (66, 0)]),
 hector=dict(eyes=[([(60, 46), (63, 44), (69, 44), (73, 46)], [(60, 47), (64, 49), (69, 49), (73, 47)]), ([(88, 43), (90, 41), (96, 41), (100, 42)], [(88, 44), (91, 46), (95, 46), (99, 44)])],
  mouth=dict(x=(76, 90), L=[(73, 71), (78, 70), (84, 69), (90, 68), (93, 67)], B=79, n=(2, 4), teeth='#f1e6d4', dark='#3c1a18', tongue='#a05048'), wipe=[(72, 67), (94, 65), (94, 77), (72, 77)], oh=(83, 71, 10, 8, None, '#3c1a18', '#7c3c38'),
  brow=[(83, 39), (86, 34), (96, 32), (101, 33), (101, 36), (92, 36), (85, 39)],
  head=[(44, 0), (37, 24), (37, 42), (46, 56), (56, 64), (62, 78), (74, 90), (90, 90), (100, 78), (106, 68), (114, 56), (120, 40), (121, 22), (115, 8), (110, 0)]),
 zafir=dict(eyes=[([(59, 35), (62, 33), (66, 34), (69, 36)], [(60, 36), (64, 37), (68, 37), (69, 37)]), ([(79, 37), (82, 35), (88, 37)], [(79, 39), (84, 39), (88, 39)])],
  mouth=dict(x=(65, 78), L=[(64, 60), (68, 59), (74, 59), (80, 60)], B=70, n=(2, 4), teeth='#f1e6d4', dark='#24090a', tongue='#8c3c34'), wipe=None, oh=None,
  brow=[(56, 33), (58, 29), (64, 28), (74, 33), (75, 35), (71, 36), (62, 33)],
  head=[(68, 0), (48, 3), (38, 12), (34, 22), (33, 40), (28, 58), (22, 74), (56, 82), (66, 82), (82, 80), (104, 78), (103, 50), (100, 26), (102, 16), (92, 4)],
  hand=[(112, 64), (122, 56), (138, 56), (146, 68), (142, 75), (152, 86), (157, 108), (160, 136), (160, 159), (110, 159), (108, 132), (116, 120), (110, 104), (108, 84)]),
 augustin=dict(eyes=[([(74, 64), (77, 62), (81, 61), (85, 61)], [(74, 65), (78, 66), (82, 65), (85, 63)]), ([(102, 60), (105, 58), (109, 57), (112, 59)], [(102, 61), (106, 62), (110, 61), (112, 60)])],
  mouth=dict(x=(91, 106), L=[(90, 95), (94, 94), (98, 92), (101, 91), (107, 91)], B=101, n=(2, 4), teeth=None, dark='#3a1210', tongue='#a8564c'), wipe=None, oh=None,
  brow=[(69, 57), (72, 52), (80, 52), (89, 53), (88, 56), (78, 55), (72, 57)],
  head=[(76, 0), (52, 6), (40, 20), (38, 36), (28, 50), (32, 64), (40, 68), (42, 84), (50, 94), (59, 98), (68, 104), (84, 114), (98, 116), (114, 108), (118, 96), (122, 86), (119, 70), (122, 44), (128, 34), (126, 28), (113, 26), (110, 10), (96, 1)]),
 petruta=dict(eyes=[([(52, 47), (55, 45), (60, 45), (63, 48)], [(52, 48), (55, 50), (60, 50), (63, 48)]), ([(76, 48), (80, 44), (86, 44), (89, 46)], [(77, 48), (81, 49), (86, 49), (89, 47)])],
  mouth=dict(x=(63, 77), L=[(59, 72), (82, 72)], B=82, n=(2, 3), teeth=None, dark='#3c1816', tongue='#94504a'), wipe=[(59, 70), (82, 70), (82, 79), (60, 79)], oh=(70, 74, 11, 8, '#b8685a', '#3c1816', '#7c3c38'),
  head=[(70, 0), (52, 6), (38, 18), (28, 46), (21, 72), (19, 92), (32, 102), (40, 86), (56, 82), (66, 90), (78, 90), (90, 80), (106, 88), (118, 98), (116, 78), (109, 54), (102, 26), (90, 6), (80, 1)]),
 max=dict(eyes=[([(73, 50), (77, 51), (82, 52), (86, 53)], [(75, 52), (79, 53), (82, 55), (86, 55)]), ([(100, 56), (108, 56)], [(100, 58), (104, 59), (108, 58)])],
  mouth=None, wipe=[(69, 74), (73, 74), (77, 77), (83, 79), (90, 81), (99, 82), (99, 87), (84, 88), (71, 80)], oh=(86, 84, 12, 10, None, '#3a1012', '#b05048'),
  brow=[(69, 47), (72, 43), (79, 44), (85, 48), (85, 51), (80, 49), (72, 48)],
  head=[(80, 1), (56, 8), (46, 18), (36, 18), (41, 30), (39, 62), (50, 66), (49, 82), (58, 96), (72, 110), (94, 111), (101, 104), (102, 84), (110, 68), (117, 54), (122, 32), (118, 14), (100, 4)],
  hand=[(14, 23), (20, 23), (27, 53), (36, 54), (41, 72), (47, 94), (47, 130), (34, 138), (32, 146), (28, 160), (0, 160), (0, 122), (4, 112), (4, 94), (10, 84), (10, 60), (17, 52)]),
 grace=dict(eyes=[([(49, 53), (52, 52), (57, 53), (59, 55)], [(49, 55), (52, 57), (56, 56), (59, 55)]), ([(70, 50), (73, 47), (79, 45), (84, 46)], [(71, 51), (75, 51), (81, 50), (84, 48)])],
  mouth=dict(x=(60, 75), L=[(58, 77), (64, 77), (70, 76), (74, 74), (78, 72)], B=85, n=(2, 4), teeth='#f1e6d4', dark='#2e0a14', tongue='#b04858'), wipe=[(56, 74), (66, 71), (82, 70), (80, 77), (72, 82), (58, 82)], oh=(67, 77, 13, 10, '#a01c42', '#2e0a14', '#74283a'),
  brow=[(66, 45), (67, 42), (74, 38), (80, 37), (86, 40), (84, 42), (78, 41), (72, 43)],
  head=[(74, 1), (52, 8), (38, 20), (32, 42), (31, 58), (36, 80), (44, 100), (62, 106), (68, 96), (84, 96), (98, 86), (108, 96), (126, 98), (138, 82), (140, 66), (134, 52), (124, 34), (108, 12), (92, 2)]),
 leo=dict(eyes=[([(56, 50), (59, 48), (64, 48), (67, 51)], [(57, 51), (62, 52), (66, 53), (67, 52)]), ([(80, 55), (83, 54), (87, 55), (89, 57)], [(80, 56), (84, 57), (88, 58), (89, 58)])],
  mouth=dict(x=(58, 77), L=[(56, 74), (60, 76), (64, 77), (68, 78), (74, 79), (78, 79)], B=90, n=(2, 4), teeth=None, dark='#24090a', tongue='#24090a'), wipe=[(51, 71), (53, 69), (56, 69), (60, 71), (70, 73), (82, 75), (82, 80), (76, 83), (66, 82), (58, 80)], oh=(68, 76, 12, 10, None, '#3c0e10', '#a04844'),
  brow=[(55, 42), (58, 38), (62, 36), (69, 40), (73, 45), (70, 46), (64, 42), (58, 43)],
  head=[(62, 0), (42, 8), (28, 18), (20, 40), (18, 58), (22, 78), (34, 86), (48, 98), (60, 106), (72, 104), (84, 90), (92, 72), (98, 60), (99, 44), (101, 20), (98, 8), (84, 0)]),
 viktor=dict(eyes=[([(69, 39), (80, 39)], [(70, 40), (73, 41), (80, 42)]), ([(96, 41), (106, 41)], [(96, 43), (100, 44), (106, 43)])],
  mouth=dict(x=(79, 97), L=[(76, 69), (80, 68), (95, 68), (100, 70)], B=80, n=(2, 3), teeth=None, dark='#2c1414', tongue='#7c4a48'), wipe=None, oh=None, brow=None,
  head=[(74, 1), (50, 10), (42, 24), (40, 38), (36, 44), (38, 60), (46, 66), (48, 80), (72, 93), (96, 92), (106, 78), (109, 58), (112, 36), (111, 14), (98, 3)]))
BASE = {n: load(n) for n in C}
q = BASE['leo'][69:72, 53:55]; q[q[..., 2] > q[..., 0]] = hx('#4a2c1c')
def skin_of(n):  # la peau autour de la bouche (ou des yeux)
    c = C[n]; P = c['wipe'] or [(x, y) for x, y in [(min(p[0] for p in c['mouth']['L']), c['mouth']['L'][0][1] + 2), (max(p[0] for p in c['mouth']['L']), c['mouth']['L'][0][1] + 2), (max(p[0] for p in c['mouth']['L']), c['mouth']['B']), (min(p[0] for p in c['mouth']['L']), c['mouth']['B'])]]
    xs, ys = zip(*P); r = BASE[n][min(ys) - 3:max(ys) + 4, min(xs) - 3:max(xs) + 4].reshape(-1, 3); u, k = np.unique(r, axis=0, return_counts=True); ok = (u @ np.array([.3, .59, .11]) > 70) & (u[:, 0] > u[:, 2] * 1.25) & (u[:, 1] < u[:, 0] * .86)
    return '#%02x%02x%02x' % tuple(u[np.where(ok, k, 0).argmax()])
for n in C: C[n]['skin'] = skin_of(n)
def paint_comic(n, st={}):
    c = C[n]; a = BASE[n].copy(); mt, bl, M, sk = st.get('mouth') or 'rest', st.get('blink'), c['mouth'], c['skin']
    if mt == 'oh' and not c['oh']: mt = 'open'
    if n == 'max' and mt in ('half', 'open'):  # les dents du haut restent, la lèvre du bas descend
        k = 2 if mt == 'half' else 5; X = range(75, 95); L = [v - 1 for v in seq([(74, 80), (78, 83), (82, 85), (86, 86), (92, 86), (95, 85)], X)]; g = [int(round(k * min(1, (x - 73) / 5, (96.5 - x) / 4))) for x in X]
        a = drop(a, 75, L, [94] * len(L), g, lambda q, m, i: K if q == 0 else '#b05048' if k >= 4 and q >= m - 2 and 4 < i < 16 else '#3a1012')
    elif mt in ('half', 'open'):
        k = M['n'][mt == 'open']; X = range(M['x'][0], M['x'][1] + 1); L = seq(M['L'], X); w = len(X); g = [int(round(k * min(1, (i + 1) / 3.2, (w - i) / 3.2))) for i in range(w)]
        def fill(q, m, i): return M['teeth'] if M['teeth'] and q < (1 if m < 4 else 2) and 1 < i < w - 2 else M['tongue'] if m >= 4 and q >= m - 1 and 2 < i < w - 3 else M['dark']
        a = drop(a, X[0], L, [M['B']] * w, g, fill)
    if mt == 'oh' or mt == 'close' and n in ('max', 'leo'):
        a[area(c['wipe'])] = hx(sk)
        if n == 'max': m = area(c['wipe']); m[:, :96] = 0; a[m] = hx('#bb8058')
        if mt == 'oh': ohm(a, *c['oh'])
        elif n == 'max': line(a, [(71, 75), (76, 79), (84, 82), (92, 84), (97, 83)], 71, 97, K, dim(sk, .8))
        else: line(a, [(54, 71), (60, 75), (68, 78), (76, 79), (81, 77)], 54, 81, K, dim(sk, .8))
    if mt == 'bine': a[72, 79:82] = hx(sk); a[71, 78:82] = hx('#50352c'); a[70, 82] = hx('#50352c')
    if bl: lids(a, c['eyes'], bl, dim(sk, .88))
    if st.get('lift') and c.get('brow'): a = brows(a, c['brow'], sk, 2)
    if st.get('dy'): h = area(c['head']); t = a; a = shift(behind(a, h), a, h, 1); a[0][h[0]] = t[0][h[0]]
    if st.get('gy') and c.get('hand'): h = area(c['hand']); a = shift(behind(a, h), a, h, -2)
    return a

# ---------- Le capitaine ----------
# par humeur : centre et rayon du médaillon, ligne du bandeau (à gauche, à droite), dernière ligne à effacer (le galon dessous reste), zone à teinter, bleu le plus sombre à prendre
MOODS = dict(
    jolly=((77.5, 15), 9.4, (69, 18, 87, 18), 23, [(54, 110), (100, 110), (120, 118), (154, 118), (154, 159), (60, 159)], 90),
    angry=((79.5, 16), 9.9, (70, 19, 89, 20), 25, [(50, 112), (92, 112), (92, 159), (52, 159)], 90),
    sleepy=((115.5, 33), 9.7, (106, 31, 126, 39), 41, [(0, 78), (160, 78), (160, 160), (0, 160)], 50),
    afraid=((73.5, 14), 9.3, (64, 18, 83, 18), 22, [(28, 118), (60, 103), (100, 103), (126, 116), (150, 150), (150, 160), (24, 160)], 90),
    proud=((76, 15), 9.4, (67, 19, 85, 19), 23, [(60, 108), (92, 108), (97, 80), (101, 60), (108, 44), (150, 28), (160, 28), (160, 99), (116, 99), (100, 82), (96, 120), (94, 159), (60, 159)], 90),
    fierce=((86, 15), 9.4, (77, 19, 95, 19), 24, [(40, 80), (62, 98), (90, 104), (118, 100), (130, 92), (160, 78), (160, 112), (120, 124), (106, 132), (100, 160), (76, 160), (66, 126), (50, 112), (40, 96)], 90),
    shady=((91.5, 18.5), 9.8, (82, 21, 101, 23), 27, [(58, 100), (104, 100), (100, 160), (88, 160), (64, 130)], 90),
    weary=((94, 17), 9.6, (85, 18, 103, 22), 24, [(46, 98), (92, 98), (86, 112), (84, 126), (84, 143), (95, 143), (95, 124), (160, 122), (160, 160), (0, 160), (0, 130), (50, 130)], 70))
def captain_comic(mood):
    a = load(mood); (cx, cy), R, (xa, ya, xb, yb), last, P, low = MOODS[mood]; b = a.copy()
    white = np.median(a[int(cy) - 4:int(cy) - 1, int(xb) - 2 if mood != 'sleepy' else int(xb):int(xb) + 2].reshape(-1, 3), 0); navy = np.median(a[ya + 2:ya + 5, xa - 6:xa - 2].reshape(-1, 3), 0)
    for y in range(last + 1):
        for x in range(160):
            if (x - cx) ** 2 + (y - cy) ** 2 <= R * R: e = round(np.interp(x, (xa, xb), (ya, yb))); b[y, x] = white if y < e else hx(K) if y == e else navy
    r, g, bl = (b[..., i].astype(float) for i in range(3))
    return b, area(P) & (bl > low) & (bl > 1.7 * r + 20) & (bl > 1.25 * g), (int(cx), int(cy))

# ---------- Les petites places ----------
NEAR = dict(lucia=(38, 2), hector=(42, 10), akinyi=(38, 16), zafir=(30, 2), augustin=(46, 30), petruta=(30, 9), max=(40, 24), grace=(32, 16), leo=(24, 18), viktor=(38, 12),
    jolly=(28, 4), angry=(38, 8), sleepy=(58, 23), afraid=(32, 5), proud=(30, 6), fierce=(38, 8), shady=(42, 12), weary=(42, 10))
BUTTON = dict(petruta=(28, 29), max=(42, 44), grace=(30, 36), leo=(20, 36), viktor=(34, 24))
BODY = dict(petruta=[(42, 84), (96, 78), (112, 92), (124, 104), (146, 111), (153, 117), (155, 130), (158, 143), (160, 152), (160, 160), (0, 160), (0, 104), (20, 100)], max=[(45, 100), (60, 96), (102, 98), (160, 116), (160, 160), (0, 160), (0, 130)],
    grace=[(62, 92), (100, 88), (112, 98), (134, 108), (152, 122), (160, 160), (14, 160), (26, 120), (60, 110)], leo=[(16, 76), (24, 74), (48, 96), (60, 104), (78, 102), (102, 110), (112, 122), (150, 160), (0, 160), (0, 102)],
    viktor=[(38, 70), (50, 78), (72, 90), (96, 90), (106, 76), (112, 82), (116, 92), (150, 106), (160, 120), (160, 160), (0, 160), (0, 90), (30, 84)])
NECK = dict(max=[(49, 76), (62, 94), (74, 110), (46, 106)], grace=[(64, 88), (96, 78), (114, 98), (60, 108)], viktor=[(40, 60), (50, 58), (58, 84), (34, 92), (35, 74)])
def cut(n):  # la tête, le cou, le buste et la main levée, rognés jusqu'au trait d'encre
    m = area(C[n]['head']) | area(BODY[n]) | (area(NECK[n]) if n in NECK else False) | (area(C[n]['hand']) if C[n].get('hand') else False); dark = lum(BASE[n]) < 20
    for _ in range(4):
        p = np.pad(m, 1, mode='edge'); m = m & (dark | p[:-2, 1:-1] & p[2:, 1:-1] & p[1:-1, :-2] & p[1:-1, 2:])
    return m
