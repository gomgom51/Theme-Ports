# Le style « tatouage de marin » (choix du propriétaire, 2026-12-24 : les planches de motifs aux murs des tatoueurs du port), en 160 × 160 et en
# 80 × 80. Mêmes personnes et mêmes états que faces160.py (mouth, blink, lift, dy, gy), et les huit humeurs du capitaine comme dans
# captains.py. Images de stills/tattoo/ (tattoostills.py). paint_tattoo(qui, état, côté) → l'image ; cut(qui) la personne sans le papier.
import numpy as np
from PIL import Image
from faces160 import seq
from kit import HERE, area, behind, drop, hx, lum, near, put, shift
from tattoohand import HAND, INK, LETTERS

def load(n, z): return np.array(Image.open(f'{HERE}/stills/tattoo/{n}-{z}.png').convert('RGB'))
K, W = '#141210', '#fbf3de'
# Par personne, en 160. eyes : le haut des cils, le bas de l'œil. mouth : x = d'où à où elle s'ouvre, L = le trait des lèvres (tout ce qui est
# dessous, jusqu'à B, descend), n = de combien (à demi, grande ouverte). wipe : ce qu'on efface pour « o » (et pour fermer un sourire, trait
# shut ; ink : là, ce qui reste de trait s'en va aussi). oh : centre, largeur, hauteur, rouge à lèvres. brow : le sourcil qui monte. head, hand : ce qui bouge.
C = dict(
 lucia=dict(eyes=[([(59, 47), (69, 47)], [(59, 51), (62, 52), (66, 52), (69, 50)]), ([(80, 47), (84, 45), (88, 43), (93, 43)], [(80, 48), (81, 49), (88, 49), (92, 46)])],
  mouth=dict(x=(70, 84), L=[(69, 69), (74, 69), (76, 68), (84, 67), (87, 66)], B=76, n=(2, 5), teeth=1), wipe=[(67, 66), (72, 63), (84, 63), (89, 65), (84, 72), (79, 77), (71, 77), (68, 71)], oh=(77, 70, 15, 13, '#ad211e'),
  brow=[(75, 43), (76, 39), (84, 33), (91, 33), (96, 38), (90, 38), (85, 37), (79, 42)],
  head=[(74, 1), (58, 7), (48, 20), (46, 34), (34, 50), (38, 66), (28, 72), (26, 84), (56, 92), (68, 92), (72, 86), (84, 86), (100, 78), (104, 92), (131, 92), (134, 76), (130, 62), (122, 54), (122, 36), (112, 18), (100, 8), (90, 2)],
  hand=[(150, 36), (159, 36), (159, 130), (148, 137), (140, 137), (134, 128), (134, 86), (139, 80)]),
 hector=dict(eyes=[([(60, 57), (62, 56), (64, 54), (70, 54), (73, 57)], [(60, 58), (63, 60), (71, 60), (73, 59)]), ([(88, 57), (90, 56), (98, 56), (102, 58)], [(87, 61), (92, 62), (99, 62), (102, 59)])],
  mouth=dict(x=(71, 87), L=[(68, 85), (70, 86), (76, 87), (86, 87), (88, 86), (90, 84)], B=93, n=(2, 5), teeth=1), wipe=[(66, 83), (91, 82), (91, 93), (66, 93)], oh=(79, 87, 13, 11, None),
  brow=[(88, 50), (91, 46), (100, 46), (103, 49), (101, 50)],
  head=[(60, 0), (44, 10), (42, 28), (38, 48), (44, 66), (52, 78), (56, 90), (62, 96), (70, 104), (80, 104), (90, 96), (98, 90), (106, 76), (116, 62), (120, 48), (122, 30), (112, 8), (96, 0)]),
 akinyi=dict(eyes=[([(67, 64), (82, 65)], [(67, 66), (70, 69), (81, 69), (83, 68)]), ([(95, 65), (98, 64), (108, 64)], [(95, 69), (108, 69)])],
  mouth=dict(x=(81, 97), L=[(79, 92), (87, 92), (88, 93), (93, 93), (94, 92), (99, 92)], B=100, n=(2, 5), teeth=1), wipe=[(74, 88), (84, 86), (96, 86), (102, 89), (100, 96), (94, 101), (84, 101), (79, 96)], oh=(89, 94, 16, 14, '#b62119'),
  brow=[(63, 61), (67, 55), (71, 53), (78, 54), (86, 58), (86, 61), (81, 61), (76, 58), (71, 57), (66, 61)],
  head=[(60, 0), (44, 8), (36, 22), (40, 44), (46, 62), (52, 80), (52, 97), (62, 98), (70, 106), (82, 112), (96, 112), (104, 102), (108, 98), (113, 96), (113, 60), (110, 46), (96, 18), (84, 2)]),
 zafir=dict(eyes=[([(50, 44), (58, 44)], [(50, 47), (58, 47)]), ([(69, 44), (82, 45)], [(71, 47), (80, 47), (82, 46)])],
  mouth=dict(x=(57, 68), L=[(56, 71), (69, 71)], B=80, n=(2, 4), teeth=1), brow=[(64, 39), (72, 37), (82, 38), (84, 41), (74, 41), (66, 43), (64, 41)],
  head=[(76, 1), (56, 6), (44, 14), (44, 26), (40, 38), (38, 56), (36, 92), (58, 110), (66, 108), (86, 108), (98, 104), (104, 112), (118, 110), (114, 80), (110, 60), (106, 32), (111, 30), (110, 16), (100, 8)],
  hand=[(134, 38), (146, 38), (153, 48), (146, 60), (158, 90), (159, 136), (150, 142), (152, 160), (118, 160), (114, 124), (122, 112), (124, 104), (116, 76), (120, 60), (124, 44)]),
 augustin=dict(eyes=[([(70, 65), (73, 63), (80, 63), (82, 64)], [(69, 67), (71, 69), (76, 69), (81, 67)]), ([(95, 64), (97, 62), (100, 61), (106, 61), (108, 62)], [(95, 64), (97, 66), (104, 66), (107, 64)])],
  mouth=dict(x=(90, 98), L=[(89, 101), (97, 101), (100, 99)], B=107, n=(2, 4)), brow=[(65, 57), (67, 52), (70, 50), (78, 50), (86, 55), (85, 58), (78, 57), (74, 57), (68, 58)],
  head=[(62, 1), (46, 16), (43, 38), (34, 46), (34, 58), (41, 64), (42, 84), (54, 96), (58, 100), (66, 108), (82, 119), (100, 119), (110, 108), (110, 100), (119, 94), (119, 72), (114, 62), (127, 38), (124, 28), (110, 24), (102, 6), (92, 1)]),
 petruta=dict(eyes=[([(57, 58), (61, 57), (70, 57), (73, 59)], [(59, 61), (62, 64), (70, 64), (72, 62)]), ([(88, 59), (91, 58), (101, 58), (104, 59)], [(88, 62), (91, 64), (98, 64), (102, 61)])],
  mouth=dict(x=(72, 87), L=[(69, 90), (78, 90), (79, 91), (81, 91), (82, 90), (90, 90)], B=97, n=(2, 4)), wipe=[(67, 87), (92, 87), (92, 98), (67, 98)], oh=(79, 91, 14, 11, '#b25745'),
  head=[(80, 4), (60, 8), (46, 24), (38, 50), (28, 84), (28, 104), (34, 110), (46, 108), (52, 96), (56, 96), (64, 106), (78, 110), (92, 108), (102, 98), (110, 86), (118, 100), (122, 110), (134, 104), (134, 80), (124, 60), (114, 40), (110, 20), (98, 8)]),
 max=dict(eyes=[([(69, 51), (84, 52)], [(69, 55), (72, 57), (78, 57), (82, 55)]), ([(96, 54), (107, 54)], [(96, 57), (98, 58), (105, 58), (107, 57)])],
  mouth=dict(x=(76, 97), L=[(75, 82), (77, 83), (79, 85), (84, 85), (85, 86), (95, 86), (97, 85)], B=95, n=(2, 5)), ink=[(71, 75), (86, 77), (86, 81), (102, 81), (102, 90), (71, 90)], wipe=[(71, 75), (74, 75), (79, 78), (88, 80), (101, 81), (101, 86), (97, 89), (80, 89), (71, 79)], shut=[(72, 76), (78, 81), (86, 84), (94, 85), (100, 82)], oh=(88, 85, 14, 12, None),
  brow=[(64, 48), (66, 44), (71, 43), (77, 44), (84, 49), (84, 50), (76, 50), (72, 46), (66, 48)],
  head=[(84, 3), (62, 8), (50, 20), (46, 36), (38, 42), (46, 60), (52, 76), (56, 78), (56, 90), (66, 104), (76, 114), (92, 116), (104, 108), (110, 96), (112, 78), (116, 66), (118, 50), (118, 22), (106, 8)],
  hand=[(27, 36), (33, 36), (37, 58), (44, 62), (50, 76), (54, 98), (58, 124), (38, 130), (36, 142), (24, 144), (4, 126), (4, 116), (12, 112), (12, 86), (20, 80), (20, 64), (34, 60)]),
 grace=dict(eyes=[([(57, 57), (68, 58)], [(57, 61), (58, 62), (66, 62), (69, 61)]), ([(84, 58), (88, 55), (92, 53), (98, 54)], [(84, 59), (97, 58), (98, 57)])],
  mouth=dict(x=(68, 84), L=[(65, 86), (67, 87), (76, 87), (77, 86), (79, 86), (80, 85), (84, 85), (85, 84), (89, 84), (93, 82)], B=93, n=(2, 5), teeth=1), wipe=[(64, 83), (70, 80), (84, 79), (96, 80), (96, 84), (86, 91), (80, 95), (71, 95), (66, 90)], oh=(77, 87, 16, 13, '#ab134d'),
  brow=[(79, 49), (80, 45), (88, 40), (97, 40), (104, 46), (103, 48), (98, 44), (90, 45), (84, 49)],
  head=[(82, 3), (64, 8), (50, 24), (38, 38), (34, 52), (40, 60), (28, 78), (36, 100), (50, 108), (62, 108), (72, 106), (80, 110), (92, 108), (104, 100), (110, 104), (114, 108), (138, 104), (146, 80), (140, 56), (130, 44), (124, 24), (108, 14), (96, 4)]),
 leo=dict(eyes=[([(69, 59), (78, 59), (81, 60)], [(68, 62), (73, 64), (79, 64), (81, 63)]), ([(95, 65), (97, 64), (106, 65)], [(95, 69), (98, 70), (103, 70), (107, 69)])],
  mouth=dict(x=(74, 91), L=[(71, 90), (73, 91), (75, 92), (76, 93), (77, 94), (79, 95), (88, 95), (90, 94), (92, 94)], B=104, n=(2, 5)), ink=[(65, 85), (74, 85), (100, 88), (100, 98), (65, 98)], wipe=[(64, 86), (70, 86), (76, 88), (82, 90), (90, 92), (98, 92), (99, 96), (92, 98), (76, 97), (70, 92), (65, 90)], shut=[(66, 88), (72, 90), (80, 93), (90, 95), (97, 94)], oh=(82, 95, 13, 10, None),
  brow=[(65, 53), (70, 47), (73, 45), (78, 46), (86, 53), (86, 56), (81, 55), (76, 53), (70, 52)],
  head=[(84, 0), (68, 6), (50, 22), (44, 34), (44, 52), (39, 58), (40, 78), (46, 86), (46, 96), (60, 108), (74, 124), (80, 127), (88, 118), (96, 108), (106, 92), (110, 78), (118, 70), (116, 62), (114, 46), (118, 32), (112, 16), (100, 6)]),
 viktor=dict(eyes=[([(71, 45), (87, 45)], [(73, 47), (76, 49), (86, 49)]), ([(98, 45), (111, 46)], [(100, 49), (109, 49), (112, 47)])],
  mouth=dict(x=(82, 101), L=[(78, 77), (80, 76), (81, 75), (102, 75), (104, 76), (105, 77)], B=84, n=(2, 4)),
  head=[(80, 1), (60, 6), (47, 16), (45, 40), (41, 46), (43, 62), (48, 68), (54, 84), (66, 96), (80, 106), (104, 104), (112, 94), (113, 60), (118, 42), (114, 14), (104, 4)]))
# Les bouches en 80, au pixel de 80 (x, L, B, n, teeth ; wipe et shut ; oh : le coin en haut à gauche). Les yeux sont ceux de HAND.
M = dict(
 lucia=dict(x=(36, 41), L=[(34, 34), (37, 34), (38, 33), (42, 33)], B=37, n=(1, 3), open=(34, 32, ['....rr...', '.rrrrkkkk', 'kkkkwwwk.', '.kwwwddk.', '.krdttk..', '..krrrk..', '...kkk...']), wipe=[(34, 31), (42, 31), (43, 34), (40, 37), (34, 37)], oh=(35, 31)),
 hector=dict(x=(36, 43), L=[(34, 42), (36, 42), (37, 43), (43, 43), (44, 42)], B=46, n=(1, 3), teeth=1, wipe=[(34, 41), (45, 41), (45, 46), (34, 46)], oh=(37, 41)),
 akinyi=dict(x=(42, 47), L=[(39, 46), (50, 46)], B=50, n=(1, 3), teeth=1, wipe=[(39, 44), (50, 44), (50, 47), (47, 50), (42, 50), (39, 47)], oh=(41, 43)),
 zafir=dict(x=(29, 33), L=[(28, 35), (34, 35)], B=39, n=(1, 2)), augustin=dict(x=(44, 48), L=[(43, 50), (49, 50)], B=54, n=(1, 2)),
 petruta=dict(x=(36, 43), L=[(35, 45), (44, 45)], B=48, n=(1, 2), wipe=[(34, 44), (45, 44), (45, 48), (34, 48)], oh=(36, 43)),
 max=dict(x=(39, 48), L=[(38, 41), (39, 42), (48, 42)], B=47, n=(1, 3), wipe=[(36, 38), (41, 38), (51, 41), (50, 44), (39, 44), (36, 41)], shut=[(36, 39), (39, 41), (43, 42), (47, 42), (50, 41)], oh=(41, 40)),
 grace=dict(x=(35, 42), L=[(33, 43), (45, 43)], B=46, n=(1, 3), teeth=1, wipe=[(33, 40), (45, 40), (45, 43), (41, 46), (34, 46)], oh=(35, 40)),
 leo=dict(x=(38, 45), L=[(37, 45), (38, 46), (39, 47), (45, 47)], B=52, n=(1, 3), ink=[(33, 43), (50, 43), (50, 49), (33, 49)], wipe=[(33, 44), (39, 44), (41, 45), (46, 46), (49, 46), (49, 48), (38, 49), (34, 46)], shut=[(33, 44), (37, 45), (42, 46), (48, 46)], oh=(39, 45)),
 viktor=dict(x=(41, 49), L=[(39, 38), (40, 37), (51, 37)], B=41, n=(1, 2)))
DARK, TONGUE = '#2e080a', '#b04440'
BASE = {(n, z): load(n, z) for n in C for z in (160, 80)}
def lids(a, E, mode, lid):  # les cils descendent : à moitié, puis jusqu'en bas, un gros trait qui remonte aux coins
    for top, bot in E:
        X = range(min(top[0][0], bot[0][0]), max(top[-1][0], bot[-1][0]) + 1); T, B = seq(top, X), seq(bot, X); n = len(X)
        for i, x in enumerate(X):
            t, b, e = T[i], B[i], min(i, n - 1 - i)
            if b < t or mode == 'half' and e < 2: continue
            m = b - (e < 2) if mode == 'closed' else t + max(2, round((b - t) * .62)); a[t:b + 1 if mode == 'closed' else m + 1, x] = hx(lid); a[max(t, m - (1 if mode == 'closed' else 2)):m + 1, x] = hx(K)
        if mode == 'closed': q = a[min(T):max(B) + 1, X[0] - 1:X[-1] + 2]; q[lum(q) > 225] = hx(lid)  # un reste de blanc au coin de l'œil
def lids80(a, n, mode, lid):  # les mêmes, sur les lignes dessinées à la main
    for x, y, rows in HAND[n, 80][:2]:
        R = [j for j, r in enumerate(rows) if 'w' in r]; T = [j for j in range(R[0]) if 'k' in rows[j] and j >= R[0] - 1]
        I = [i for j in R for i, c in enumerate(rows[j]) if c in 'wbgn']; p, q = min(I), max(I)
        for j in (T if mode == 'half' else T + R): a[y + j, x + p:x + q + 1] = hx(lid)
        a[y + (R[0] if mode == 'half' else R[-1]), x + p:x + q + 1] = hx(K)
def skin(n): return INK[n]['.']
def shade(n): return INK[n][',']
def ohm(a, cx, cy, w, h, lip):  # « o » : un gros trait, la lèvre si elle est maquillée, le noir de la bouche, la langue
    y, x = np.mgrid[:len(a), :len(a)]; ring = lambda c: ((x - cx) / (w / 2 - c)) ** 2 + ((y - cy) / (h / 2 - c)) ** 2 <= .96
    a[ring(0)] = hx(K)
    if lip: a[ring(1.4)] = hx(lip); a[ring(3.4)] = hx(K)
    q = 3.8 if lip else 1.6; m = ring(q); a[m] = hx(DARK); a[m & (y > cy + h * .08)] = hx(TONGUE)
OH = {True: ['..kkkk..', '.krrrrk.', 'krddddrk', 'krddddrk', 'krttttrk', '.krrrrk.', '..kkkk..'], False: ['..kkkk.', '.kddddk', '.kddddk', '.kttttk', '..kkkk.']}
def paint_tattoo(n, st={}, z=160):
    c = C[n]; a = BASE[n, z].copy(); mt, bl, up = st.get('mouth') or 'rest', st.get('blink'), z // 80; m = c['mouth'] if z == 160 else M[n]; wipe, shut, oh = (c if z == 160 else m).get('wipe'), (c if z == 160 else m).get('shut'), (c if z == 160 else m).get('oh')
    if mt == 'oh' and not oh: mt = 'open'
    if mt == 'open' and m.get('open'): x, y, rows = m['open']; put(a, x, y, rows, dict(k=K, r=c['oh'][4], w=W, d=DARK, t=TONGUE, s=skin(n)))
    elif mt in ('half', 'open'):
        k = m['n'][mt == 'open']; X = range(m['x'][0], m['x'][1] + 1); L = seq(m['L'], X); w = len(X); r = 3.2 if z == 160 else 1.6; g = [max(1, int(round(k * min(1, (i + 1) / r, (w - i) / r)))) for i in range(w)]
        def fill(q, h, i): return W if m.get('teeth') and h > 1 and q < (2 if h > 3 else 1) and 0 < i < w - 1 else TONGUE if h > 2 and q >= h - (2 if h > 4 else 1) and 1 < i < w - 2 else DARK
        a = drop(a, X[0], L, [m['B']] * w, g, fill)
        if shut:  # un sourire à dents : la lèvre du bas garde son trait
            for i, x in enumerate(X): a[L[i] + 1, x] = hx(K) if z == 160 else a[L[i] + 1, x]
    if mt == 'oh' or mt == 'close' and shut:
        zone = lambda P: area(P if z == 160 else [(x * 2, y * 2) for x, y in P], z)
        if shut: a[zone((c if z == 160 else m).get('ink', wipe)) & (lum(a) < 48)] = hx(skin(n))
        a[zone(wipe)] = hx(skin(n))
        if mt == 'close':
            for x in range(shut[0][0], shut[-1][0] + 1): y = seq(shut, [x])[0]; a[y:y + up, x] = hx(K)
        elif z == 160: ohm(a, *oh)
        else: lip = c['oh'][4]; rows = OH[bool(lip)]; pal = dict(k=K, r=lip, d=DARK, t=TONGUE); put(a, *oh, rows, pal)
    if mt == 'bine':  # le coin des lèvres de Petruța
        if z == 160: a[90:92, 87:91] = hx(skin(n)); a[89, 86:90] = hx(K); a[88, 89:92] = hx(K)
        else: a[45, 43:45] = hx(skin(n)); a[44, 43:45] = hx(K); a[43, 45] = hx(K)
    if bl: lids(a, c['eyes'], bl, shade(n)) if z == 160 else lids80(a, n, bl, shade(n))
    if st.get('lift') and c.get('brow'): p = area(c['brow'], z) & ~near(a, skin(n), t=60); s = a.copy(); a[p] = hx(skin(n)); a = shift(a, s, p, -up)
    if st.get('dy'): h = area(c['head'], z); t = a; a = shift(behind(a, h), a, h, 1); a[0][h[0]] = t[0][h[0]]
    if st.get('gy') and c.get('hand'): h = area(c['hand'], z); a = shift(behind(a, h), a, h, -up)
    return a

# ---------- Le capitaine ----------
# par humeur, en 160 : centre du médaillon, ligne du haut du bandeau (à gauche, à droite) ; tout le bleu du bas prend la couleur de la compagnie
UP = ((68.5, 17.5), (58, 25, 79, 26))  # la tête droite : la casquette est au même endroit
MOODS = dict(jolly=UP, proud=UP, fierce=UP, shady=UP, angry=UP, weary=UP, sleepy=((93.5, 32.5), (83, 37, 104, 47)), afraid=UP,
    herJolly=UP, herFierce=UP, herAngry=UP, herSleepy=((89.3, 34.7), (79, 39, 99, 47)))
def captain_tattoo(mood, z=160):
    a = load(mood, z); (cx, cy), (xa, ya, xb, yb) = MOODS[mood]; s = z / 160; white = np.median(a[int((cy - 2) * s):int((cy + 3) * s), int((cx + 12) * s):int((cx + 15) * s)].reshape(-1, 3), 0)
    for y in range(z):
        for x in range(z):
            u, v = (x + .5) / s - .5, (y + .5) / s - .5
            if (u - cx) ** 2 + (v - cy) ** 2 <= (10.4 if z == 160 else 11.6) ** 2 and a[y, x].sum() < 640: a[y, x] = white if y < round(np.interp(u, (xa, xb), (ya, yb)) * s) else hx(K)
    r, g, b = (a[..., i].astype(float) for i in range(3)); low = np.arange(z)[:, None] >= (88 if mood == 'herSleepy' else 100) * s  # sa couverture à elle monte plus haut
    return a, low & (b > 50) & (b > 1.7 * r + 20) & (b > 1.25 * g), (int(cx * s), int(cy * s))

# ---------- Sans le papier ----------
# Les motifs à retirer autour des cinq conseillers (le bouton « Conseil » du panneau de commande montre la personne seule).
SIGNS = dict(petruta=[[(0, 0), (43, 0), (43, 30), (36, 52), (35, 63), (31, 72), (0, 72)], [(112, 0), (160, 0), (160, 60), (122, 60), (118, 44), (113, 34)]], max=[[(0, 0), (47, 0), (47, 30), (26, 36), (26, 62), (0, 62)], [(122, 50), (160, 50), (160, 112), (122, 112)]],
    grace=[[(0, 0), (47, 0), (47, 32), (34, 48), (20, 58), (0, 58)], [(0, 76), (28, 76), (36, 104), (56, 108), (50, 122), (42, 131), (36, 140), (24, 142), (14, 160), (0, 160)]], leo=[[(0, 0), (49, 0), (49, 46), (0, 46)], [(120, 8), (160, 8), (160, 46), (120, 48)]],
    viktor=[[(0, 10), (40, 10), (40, 64), (0, 64)], [(126, 10), (160, 10), (160, 44), (126, 44)], [(124, 60), (160, 60), (160, 114), (142, 112), (124, 100)]])
def cut(n, z=80):  # tout ce qui tient au visage, une fois le papier et les motifs enlevés ; le blanc d'un col reste
    a = BASE[n, z]; m = near(a, '#f0dfb8', t=1)
    for P in SIGNS[n]: m |= area(P, z)
    def grow(ok, S):
        while True:
            p = np.pad(S, 1); t = ok & (S | p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:])
            if (t == S).all(): return S
            S = t
    edge = np.zeros((z, z), bool); edge[0] = edge[:, 0] = edge[:, -1] = True; out = grow(m, edge & m); seed = np.zeros((z, z), bool); seed[z // 2, z // 2] = True
    return grow(~out, seed)
