# Les dix portraits en 160 × 160, qui parlent. Chaque image de stills/ est immobile (peinte par ElevenLabs à la demande du propriétaire, puis
# ramenée à gros pixels par shrink.py) ; ici, on y pose les bouches, les paupières, les sourcils et les gestes : le reste ne bouge pas.
# paint160(qui, état) → l'image ; l'état est celui de ui/portraits.js (mouth, blink, lift, dy, gy).
import numpy as np
from PIL import Image, ImageDraw
from kit import *

# ---------- Lucía : tous ses traits gardés (choix du propriétaire, 2026-12-24) ----------
LU = load('lucia'); LU = specks(LU, area([(40, 0), (118, 0), (140, 40), (150, 70), (150, 104), (30, 160), (20, 150), (30, 60)]) & (lum(LU) < 90), keep={(87, 70), (87, 71)})
Y, X = np.mgrid[:160, :160]
SK, LID, CR, IK = '#bf7444', '#b0683a', '#814729', '#0c060a'
sky = (LU[..., 2].astype(int) > LU[..., 0].astype(int) * .62) & (lum(LU) > 45) | (LU[..., 0] > 215) & (LU[..., 1] > 80) | (LU[..., 0].astype(int) > 170) & (LU[..., 1] < 100) & (LU[..., 2] > 60)
HEAD = area([(48, 0), (34, 9), (26, 25), (26, 32), (31, 46), (26, 58), (30, 70), (40, 72), (39, 83), (26, 95), (24, 98), (159, 98), (159, 75), (152, 61), (144, 55), (143, 36), (137, 27), (133, 17), (124, 8), (120, 0)]) & ~sky; HEAD[84:, 148:] = 0
def lucia_plate():  # l'image de départ : son couteau peint s'en va (il sera reposé penché et cintré), le couchant prend ses cheveux
    a = LU.copy()
    K = area([(156, 82), (150, 100), (147, 112), (147, 146), (150, 152), (159, 152), (159, 82)]); up = K & (Y < 106); a[up] = hx('#501e14')
    for P in ([(159, 84), (156, 92), (153, 99), (150, 105)], [(159, 95), (156, 101), (154, 105)]):
        im = Image.fromarray(a); ImageDraw.Draw(im).line(P, fill=rgb(IK), width=2); a = np.array(im)
    a[104:106, 140:160] = hx(IK); a[106, 147:160] = hx(IK); a[area([(147, 107), (159, 107), (159, 160), (147, 160)])] = hx(SK)
    # le couchant prend le bord gauche des cheveux
    hair = near(LU, '#501e14', '#3e1a13', '#2d1310', '#843a1e', t=22); H = area([(48, 0), (40, 3), (34, 9), (25, 25), (25, 32), (30, 46), (25, 58), (29, 72), (40, 72), (38, 83), (25, 95), (26, 104), (30, 112), (20, 120), (10, 138), (3, 156), (40, 156), (60, 60), (120, 0)])
    for y in range(1, 158):
        for x in range(1, 75):
            if not H[y, x]: continue
            if hair[y, x]:
                w = 2 if 44 < y < 100 else 1; c = '#ff9a4a' if 50 < y < 98 else '#e0662e' if 28 < y < 122 else '#a8481f'
                for i in range(w):
                    if hair[y, x + i]: a[y, x + i] = hx(c if i == 0 else '#c85a28')
                break
    a[near(LU, '#843a1e', t=14) & (X < 159) & (Y < 106)] = hx('#c85a28'); a[near(LU, '#843a1e', t=14) & (X < 75) & (Y > 60)] = hx('#e0662e')
    return a
LU = lucia_plate()
def knife(a, dy):  # le couteau, tenu pointe en haut, penché et cintré
    T = (140, 86); im = Image.fromarray(a); d = ImageDraw.Draw(im); o = lambda P: [(x, y + dy) for x, y in P]
    spine, edge = curve((161, 143), (157, 110), T), curve((149, 148), (138, 119), T); mid = curve((156, 145), (148, 115), T); ed = curve((151.5, 147), (140.5, 119), T)
    d.polygon(o(spine + edge[::-1]), fill=rgb('#8a8aa2')); d.polygon(o(spine + mid[::-1]), fill=rgb('#5a5a6e')); d.polygon(o(edge + ed[::-1]), fill=rgb('#f7f7f4'))
    d.line(o([(x - 1.6, y) for x, y in curve((161, 143), (157, 110), T)][:44]), fill=rgb('#a9a9bd')); d.line(o(curve((155, 141), (150.5, 122), (148, 112))), fill=rgb('#46404e'))
    d.line(o(spine), fill=rgb(IK)); d.line(o([(x - 1, y) for x, y in edge]), fill=rgb(IK)); d.line(o([(145, 151), (160, 146)]), fill=rgb(IK), width=6); d.line(o([(146, 150), (160, 145)]), fill=rgb('#bb8134'), width=3); d.line(o([(146, 149), (154, 146)]), fill=rgb('#ffd166'))
    d.point(o([(140, 86)]), fill=rgb('#f7f7f4')); d.line(o([(139, 86), (139, 85), (140, 85), (141, 86)]), fill=rgb(IK)); d.line(o([(141, 87), (141, 88)]), fill=rgb('#8a8aa2')); return np.array(im)
def lucia(st={}):
    a = LU.copy(); mt, bl = st.get('mouth') or 'rest', st.get('blink')
    if mt in ('half', 'open'):  # la fente des lèvres, de (69,72) à (84,69)
        n = 2 if mt == 'half' else 5; X = range(70, 84); L = [72 - round((x - 69) * .1) - (x > 80) for x in X]; g = [int(round(n * min(1, (x - 68.5) / 3.4, (85 - x) / 3.8))) for x in X]
        a = drop(a, 70, L, [79] * len(L), g, lambda k, n, i: '#f3e6da' if k < (1 if n < 4 else 2) and 1 < i < 12 else '#c04848' if n >= 4 and k >= n - 1 and 3 < i < 10 else '#3a0810')
    if mt == 'oh':
        b = a[66:80, 69:86]; b[:] = hx(SK); a[75:, 66:69][a[75:, 66:69].sum(2) > 330] = hx(SK)
        put(a, 71, 68, ['....rr.rr..', '..rrrrrrrr.', '.rrrkkkkrrr', '.rrkkkkkkrr', '.rrkkkkkkrr', '.rrkttttkrr', '.rrrkkkkrr.', '..rrrrrrr..', '...rrrrr...', '....fff....'], dict(r='#8c1c1c', k='#3a0810', t='#a83c3c', f=CR))
    if bl:
        by, bx = np.mgrid[:160, :160]; brow = (bx > 69) & (bx < 92) & (by < 45 - (bx - 70) * .55) & (by > 38 - (bx - 70) * .55) & (lum(LU) < 95); keep = a.copy()
        if bl == 'closed':
            a[40:51, 77:98] = hx(SK); a[49:57, 59:67] = hx(SK)
            put(a, 76, 39, ['.........CCCCCCCC......', '......CCCLLLLLLLCC..k..', '....CCLLLLLLLLLLLCkkk..', '...CLLLLLLLLLLLLLkkk...', '..CLLLLLLLLLLLLkkkk....', '..LLLLLLLLLLkkkkkk.....', '..kLLLLLLkkkkkkk.......', '..kkkkkkkkkkkk.k.......', '....kkkkkkk.k..........', '......................'], dict(C=CR, L=LID, k=IK))
            put(a, 59, 49, ['kkCCCCCk', 'LLLLLLLC', 'LLLLLLLL', 'LLLLLLLL', 'kLLLLLkk', 'kkkkkkk.', '..kkk...'], dict(C=CR, L=LID, k=IK))
        else:
            a[40:45, 80:95] = hx(LID); a[49:52, 59:67] = hx(LID)
            put(a, 76, 39, ['.........CCCCCCCC......', '......CCCLLLLLLLCC..k..', '....CCLLLLLLLLLLLkkkk..', '...CLLLLLLLLLLkkkkkk...', '..CLLLLLLLkkkkkkkkk....', '..kLLkkkkkkkkkkkkk.....', '..kkkkkk...............'], dict(C=CR, L=LID, k=IK))
            put(a, 59, 49, ['kkCCCCCk', 'LLLLLLLC', 'LLLkkkkk', 'kkkkkkkk'], dict(C=CR, L=LID, k=IK))
        a[brow] = keep[brow]
    if st.get('lift'):  # le sourcil
        y, x = np.mgrid[:160, :160]; m = (x > 69) & (x < 92) & (y > 31) & (y < 45 - (x - 70) * .55) & (lum(a) < 95) & (y > 41 - (x - 70) * .55 - 3); c = a.copy(); a[m] = hx(SK); a = shift(a, c, m, -2)
    if st.get('dy'): c = a; a = shift(behind(a, HEAD), a, HEAD, 1); a[0][HEAD[0]] = c[0][HEAD[0]]
    # la main monte avec le couteau
    H = area([(145, 152), (159, 147), (159, 159), (144, 159)]); a[H] = hx(SK); q = -2 if st.get('gy') else 0
    im = Image.fromarray(a); d = ImageDraw.Draw(im); d.line([(148, 160), (148, 155 + q), (150, 152 + q)], fill=rgb(IK)); d.line([(152, 156 + q), (155, 154 + q), (159, 154 + q)], fill=rgb(IK))
    return knife(np.array(im), q)

# ---------- Max ----------
MA = load('max'); suit = area([(104, 92), (159, 106), (159, 159), (104, 159)]) | area([(0, 92), (6, 92), (6, 122), (0, 130)]) | area([(33, 140), (50, 130), (58, 159), (28, 159)]); MA = specks(MA, suit | area([(26, 10), (76, 0), (118, 12), (122, 30), (90, 34), (66, 24), (50, 58), (40, 40)]))
SK2, SH2, IK2 = '#e7a577', '#a8694a', '#130f12'
# les rayures du costume, perdues à la réduction
for x0, x1 in ((112, 104), (120, 113), (128, 122), (136, 131), (144, 140), (152, 149), (160, 158)):
    for y in range(96, 160):
        x = round(x0 + (x1 - x0) * (y - 100) / 60)
        if 0 <= x < 160 and area([(104, 92), (159, 106), (159, 159), (104, 159)])[y, x] and np.abs(MA[y, x].astype(int) - hx('#1e2544')).sum() < 24: MA[y, x] = hx('#3c456c')
HAND = area([(8, 12), (11, 12), (20, 51), (31, 53), (36, 66), (41, 80), (44, 90), (50, 105), (56, 127), (50, 133), (42, 139), (35, 138), (33, 143), (32, 148), (28, 152), (26, 159), (0, 159), (0, 132), (4, 124), (7, 121), (3, 100), (3, 94), (10, 82), (6, 61), (13, 53), (17, 51), (8, 20)])
def wipe(a, y0, y1, x0, x1):
    for y in range(y0, y1): a[y, x0:x1] = hx(SK2); a[y, max(x0, 93 if y < 92 else 92):x1] = hx(SH2)
def maxi(st={}):
    a = MA.copy(); mt, bl = st.get('mouth') or 'rest', st.get('blink'); X = range(71, 99); U = lambda x: 82 + (x - 70) * .3
    low = [int(round(np.interp(x, (71, 74, 78, 84, 90, 95, 98), (84, 87, 89, 91, 92, 92, 91)))) for x in X]
    if mt in ('half', 'open'):  # les dents du haut restent, la lèvre du bas descend
        n = 3 if mt == 'half' else 7; g = [int(round(n * min(1, (x - 70) / 6, (99.5 - x) / 5))) for x in X]
        a = drop(a, 71, [v - 1 for v in low], [99] * len(low), g, lambda k, n, i: '#130f12' if k == 0 else '#c85860' if n >= 5 and k >= n - 2 and 6 < i < 22 else '#5c1420')
    if mt in ('close', 'oh'):
        c = a[80:84, 69:72].copy(); wipe(a, 85, 94, 70, 100); a[82:84, 72:79] = hx(SK2); a[84, 71:84] = hx(SK2); a[80:84, 69:72] = c
        if mt == 'close':
            for i, x in enumerate(range(71, 99)): y = int(round(np.interp(x, (71, 76, 84, 92, 98), (84, 87.4, 90, 91, 89.6)))); a[y, x] = hx(IK2); 74 < x < 92 and a.__setitem__((y + 1, x), hx(SH2))
        else:
            wipe(a, 94, 99, 70, 100); a[80:84, 69:72] = hx(SK2)
            put(a, 76, 85, ['....kkkkkkk.....', '..kkwwwwwwwkk...', '.kwwwwwwwwwwwk..', '.kmmmmmmmmmmmk..', '.kmmmmmmmmmmmk..', '.kmmmtttttmmmk..', '..kmttttttttk...', '...kktttttkk....', '.....kkkkk......', '................', '......sssss.....'], dict(k=IK2, w='#e4e1e0', m='#5c1420', t='#c85860', s=SH2))
    if bl:
        P = dict(k=IK2, L='#d08c62', S=SK2, l='#b87850', s=SH2)
        if bl == 'closed':
            put(a, 70, 55, ['SkkLLLLLLLLLLL', '..kkLLLLLLLLLL', '...SkkLLLLLLLLL', '....SSkkkLLLLLLLLL', '.....SSSSkkkkkkkkk', '.......SSSSSSSSSSS'], P); put(a, 102, 62, ['llllllllllll', 'kkllllllkkkk', '..kkkkkkssss', '.....sss'], P)
        else: put(a, 70, 55, ['.kkLLLLLLLLLLL', '..kkkLLLLLLLLL', '....kkkkkkkkkkkk'], P); put(a, 102, 62, ['llllllllllll', '.kkkkkkkkkkk'], P)
    if st.get('lift'):
        y, x = np.mgrid[:160, :160]; c = a.copy(); br = (x > 66) & (x < 92) & (y > 45) & (y < 51.5 + (x - 70) * .33) & (np.abs(a.astype(int) - hx(SK2)).sum(2) > 90); a[br] = hx(SK2)
        for x0, x1, n in ((67, 82, -2), (82, 92, -1)): m = br & (x >= x0) & (x < x1); a = shift(a, c, m, n)
    if st.get('gy'): a = shift(behind(a, HAND), a, HAND, -2)
    return a

# ---------- Les huit autres : le tracé de leurs yeux, de leur bouche, de leurs sourcils, de leur tête ----------
def seq(P, X): xs, ys = zip(*P); return [int(round(np.interp(x, xs, ys))) for x in X]
def lids(a, E, mode):  # paupière : à moitié, un trait au milieu de l'œil ; fermée, un trait en bas, un peu courbe
    for top, bot, lid, ink in E:
        x0, x1 = max(top[0][0], bot[0][0]), min(top[-1][0], bot[-1][0]); X = range(min(top[0][0], bot[0][0]), max(top[-1][0], bot[-1][0]) + 1); T, B = seq(top, X), seq(bot, X); n = len(X)
        for i, x in enumerate(X):
            t, b = T[i], B[i]
            if b < t: continue
            e = min(i, n - 1 - i); m = b if mode == 'closed' else t + max(1, round((b - t) * .5)) if e > 1 else b
            a[t:m + 1, x] = hx(lid); k = 2 if 2 < e and n > 8 else 1; a[max(t, m - k + 1):m + 1, x] = hx(ink)
def brows(a, P, skin, up, t=60):
    m = area(P) & ~near(a, skin, t=t); c = a.copy(); a[m] = hx(skin); return shift(a, c, m, -up)
def ohm(a, cx, cy, w, h, lip, dark, tongue):  # « o » : un ovale cerné de lèvre
    y, x = np.mgrid[:160, :160]; d = ((x - cx) / (w / 2)) ** 2 + ((y - cy) / (h / 2)) ** 2; e = ((x - cx) / (w / 2 - 1.6)) ** 2 + ((y - cy) / (h / 2 - 1.6)) ** 2
    a[d <= 1] = hx(lip); a[e <= 1] = hx(dark); a[(e <= 1) & (y > cy + h * .16)] = hx(tongue)
K = '#0c0a0e'
C = dict(
 petruta=dict(skin='#dba885', eyes=[([(52, 54), (55, 52), (62, 52), (64, 55)], [(52, 56), (56, 58), (61, 57), (64, 56)], '#cc9674', '#1c1418'), ([(79, 54), (82, 51), (92, 50), (94, 52)], [(79, 55), (82, 56), (88, 56), (94, 53)], '#cc9674', '#1c1418')],
  mouth=dict(x=(67, 79), L=[(67, 82), (79, 82)], B=88, n=(2, 4), teeth=None, dark='#4c221e', tongue='#94504a'), wipe=[(65, 79), (82, 79), (82, 89), (65, 89)], oh=(73, 84, 11, 8, '#a86a5a', '#4c221e', '#7c3c38'),
  head=[(62, 0), (45, 8), (36, 22), (29, 50), (26, 80), (22, 100), (26, 108), (44, 112), (54, 98), (66, 104), (76, 107), (92, 98), (104, 108), (118, 106), (121, 96), (114, 60), (107, 24), (98, 8), (82, 2)]),
 hector=dict(skin='#e3b28c', eyes=[([(56, 51), (60, 50), (70, 50)], [(56, 55), (62, 56), (68, 55), (70, 53)], '#cf9a76', K), ([(88, 49), (95, 48), (103, 47)], [(88, 51), (95, 53), (103, 50)], '#cf9a76', K)],
  mouth=dict(x=(76, 91), L=[(74, 80), (80, 79), (86, 78), (91, 77)], B=85, n=(2, 5), teeth='#efe6dc', dark='#43201c', tongue='#a05048'), wipe=[(73, 74), (94, 74), (94, 86), (73, 86)], oh=(83, 80, 11, 9, '#b47a62', '#43201c', '#7c3c38'),
  head=[(60, 0), (36, 6), (24, 24), (28, 46), (34, 66), (46, 74), (52, 92), (62, 88), (82, 99), (88, 99), (104, 84), (110, 88), (116, 66), (122, 44), (124, 22), (112, 4), (104, 0)]),
 akinyi=dict(skin='#8d5630', eyes=[([(75, 56), (77, 55), (82, 55), (88, 57), (89, 59)], [(75, 58), (80, 62), (86, 61), (89, 60)], '#7a4626', K), ([(101, 61), (104, 59), (109, 58)], [(101, 62), (103, 64), (106, 65), (109, 63)], '#7a4626', K)], brow=[(72, 52), (80, 45), (90, 48), (95, 52), (95, 56), (90, 54), (84, 50), (76, 53)],
  mouth=dict(x=(84, 99), L=[(84, 83), (90, 84), (94, 85), (100, 85)], B=91, n=(2, 6), teeth='#f0dfcc', dark='#2a0c0c', tongue='#9c4438'), wipe=[(80, 80), (101, 80), (101, 93), (80, 93)], oh=(93, 86, 12, 11, '#7c3222', '#2a0c0c', '#6c2a24'),
  head=[(48, 0), (36, 8), (31, 26), (38, 44), (48, 66), (56, 84), (64, 86), (78, 98), (90, 102), (100, 96), (106, 84), (110, 72), (113, 52), (110, 36), (100, 22), (88, 12), (80, 0)]),
 zafir=dict(skin='#bc7b4e', eyes=[([(53, 40), (59, 40)], [(53, 41), (57, 42), (59, 41)], '#a5683e', K), ([(72, 39), (76, 39), (82, 38)], [(72, 40), (76, 41), (81, 40), (82, 39)], '#a5683e', K)], brow=[(65, 34), (74, 31), (84, 31), (86, 36), (78, 36), (70, 39), (65, 39)],
  mouth=dict(x=(62, 74), L=[(62, 63), (64, 62), (72, 62), (74, 63)], B=71, n=(2, 5), teeth='#efe6dc', dark='#2c0e0e', tongue='#8c3c34'), wipe=None, oh=None,
  head=[(52, 2), (44, 14), (42, 24), (38, 34), (48, 46), (52, 60), (58, 80), (68, 83), (80, 80), (92, 66), (96, 44), (106, 30), (104, 12), (88, 2)], hand=[(125, 27), (112, 44), (108, 60), (112, 86), (120, 106), (100, 118), (99, 142), (112, 156), (140, 156), (146, 140), (157, 146), (158, 120), (152, 60), (152, 42), (146, 30), (136, 26)]),
 grace=dict(skin='#a1613a', eyes=[([(45, 57), (47, 54), (53, 54), (55, 57)], [(45, 58), (49, 61), (52, 61), (55, 60)], '#8c5030', K), ([(69, 51), (72, 49), (80, 48), (84, 49)], [(69, 55), (74, 55), (78, 55), (82, 53), (84, 50)], '#8c5030', K)], brow=[(61, 47), (68, 41), (76, 38), (84, 40), (84, 43), (74, 43), (66, 47), (66, 51), (62, 51)],
  mouth=dict(x=(60, 75), L=[(60, 80), (64, 80), (69, 78), (75, 77)], B=85, n=(2, 5), teeth='#f4e6da', dark='#340a14', tongue='#b04858'), wipe=[(56, 74), (80, 73), (80, 86), (56, 87)], oh=(67, 80, 13, 11, '#a02048', '#340a14', '#74283a'),
  head=[(60, 4), (40, 12), (28, 34), (24, 60), (24, 88), (36, 98), (56, 96), (68, 101), (84, 92), (92, 100), (116, 102), (130, 92), (130, 68), (118, 34), (106, 14), (84, 4)]),
 leo=dict(skin='#eea76f', eyes=[([(60, 49), (64, 47), (72, 49), (74, 51)], [(60, 50), (66, 53), (73, 53), (74, 52)], '#dc9560', K), ([(89, 56), (91, 55), (97, 56), (99, 59)], [(89, 59), (91, 60), (97, 60), (99, 60)], '#dc9560', K)], brow=[(58, 40), (64, 34), (72, 36), (82, 43), (82, 48), (76, 48), (68, 41), (62, 41)],
  mouth=None, wipe=[(57, 70), (62, 72), (89, 79), (89, 82), (84, 87), (74, 87), (62, 82), (57, 74)], oh=(76, 81, 14, 11, '#b8684c', '#3c0e10', '#a04844'),
  head=[(50, 0), (30, 6), (24, 24), (26, 44), (24, 60), (32, 76), (44, 92), (56, 104), (74, 112), (84, 104), (96, 86), (102, 62), (110, 58), (112, 44), (114, 22), (106, 6), (92, 0)]),
 viktor=dict(skin='#d5aa90', eyes=[([(67, 40), (80, 40), (81, 41)], [(67, 41), (73, 44), (80, 43), (81, 42)], '#b88c78', K), ([(97, 44), (100, 43), (107, 43)], [(97, 45), (102, 46), (105, 47), (107, 45)], '#a07468', K)],
  mouth=dict(x=(78, 92), L=[(78, 71), (84, 70), (91, 70), (93, 71)], B=78, n=(2, 4), teeth=None, dark='#3a2020', tongue='#7c4a48'), wipe=None, oh=None,
  head=[(46, 2), (42, 14), (41, 36), (39, 46), (42, 56), (50, 70), (52, 80), (66, 92), (78, 98), (96, 98), (106, 82), (110, 60), (113, 40), (112, 10), (96, 3)]),
 augustin=dict(skin='#e39d77', eyes=[([(72, 57), (74, 56), (84, 56), (85, 58)], [(72, 58), (76, 61), (83, 61), (85, 59)], '#d08a66', K), ([(101, 61), (104, 60), (109, 61)], [(101, 63), (104, 64), (109, 64)], '#d08a66', K)], brow=[(69, 48), (74, 43), (80, 42), (91, 46), (91, 48), (69, 48)],
  mouth=dict(x=(79, 95), L=[(79, 94), (85, 93), (90, 91), (95, 91)], B=99, n=(2, 5), teeth=None, dark='#4a1a18', tongue='#a8564c'), wipe=None, oh=None,
  head=[(60, 0), (46, 6), (42, 26), (30, 38), (36, 48), (40, 78), (52, 96), (70, 108), (96, 112), (102, 98), (112, 96), (114, 72), (118, 50), (126, 38), (114, 24), (110, 6), (96, 0)]))
BASE = {n: load(n) for n in C}
for n in C:  # la vraie couleur de peau, lue autour de la bouche ou des sourcils
    m = area(C[n]['wipe'] or C[n].get('brow') or [(80, 78), (92, 78), (92, 90), (80, 90)]); d = near(BASE[n], C[n]['skin']) & m; u, k = np.unique(BASE[n][d], axis=0, return_counts=True)
    if len(u): C[n]['skin'] = '#%02x%02x%02x' % tuple(u[k.argmax()])
def fix(n, a):
    if n == 'petruta':  # les yeux bleus (choix du propriétaire, 2026-12-24), assez clairs pour se voir de loin
        p = dict(k='#14101a', w='#f4efe8', d='#1c4a86', B='#3f86d8', b='#8cc4f6', p='#0c1424')
        put(a, 55, 52, ['.kkkkkkk..', 'kwdBpBdwkk', '.wdBpbbdwk', '.wwdbbbdw.', '..wwdddw..'], p)
        put(a, 80, 51, ['...kkkkkkk..', '.kwdBppBdwkk', 'kwwdBppbbdwk', '.wwdBbbbbdw.', '..wwdbbbdw..', '....dddd....'], p)
    if n == 'hector':  # le trait de la bouche, d'un seul tenant
        for x in range(74, 94): a[74:82, x][near(a[74:82, x], '#e3b28c') == False] = hx('#e3b28c')
        for x in range(74, 94): a[int(round(np.interp(x, (74, 78, 86, 91, 93), (80, 79.4, 78.4, 77, 75.6)))), x] = hx('#5a3428' if 76 < x < 91 else '#1c1418')
    if n == 'zafir': a[43:56, 60:62][near(a[43:56, 60:62], '#c48c44', t=60)] = hx('#d89a62')
    return a
for n in C: BASE[n] = fix(n, BASE[n])
def person(n, st={}):
    c = C[n]; a = BASE[n].copy(); mt, bl = st.get('mouth') or 'rest', st.get('blink'); M = c['mouth']; sk = c['skin']
    if mt == 'oh' and not c['oh']: mt = 'open'
    if n == 'leo':
        low = lambda x: np.interp(x, (61, 64, 68, 73, 78, 83, 86), (79, 81, 83, 84.4, 85.4, 85, 82))
        if mt in ('half', 'open'):
            k = 2 if mt == 'half' else 5; X = range(62, 86); L = [int(round(low(x))) - 1 for x in X]; g = [int(round(k * min(1, (x - 61) / 5, (86.5 - x) / 4))) for x in X]
            a = drop(a, 62, L, [v + 3 for v in L], g, lambda q, m, i: K if q == 0 else '#c05850' if k >= 4 and q >= m - 2 and 4 < i < 19 else '#4c1016')
        elif mt in ('close', 'oh'):
            m = area(c['wipe']); a[m] = hx(sk)
            if mt == 'close':
                for x in range(58, 89): y = int(round(np.interp(x, (58, 61, 66, 74, 82, 88), (72, 76.4, 80, 83, 83, 80)))); a[y, x] = hx(K); 64 < x < 84 and a.__setitem__((y + 1, x), hx('#b8744c'))
    elif mt in ('half', 'open') and M:
        k = M['n'][mt == 'open']; X = range(M['x'][0], M['x'][1] + 1); L = seq(M['L'], X); w = len(X); g = [int(round(k * min(1, (i + 1) / 3.2, (w - i) / 3.2))) for i in range(w)]
        def fill(q, m, i): return M['teeth'] if M['teeth'] and q < (1 if m < 4 else 2) and 1 < i < w - 2 else M['tongue'] if m >= 4 and q >= m - 1 and 2 < i < w - 3 else M['dark']
        a = drop(a, X[0], L, [M['B']] * w, g, fill)
    if mt == 'oh': m = area(c['wipe']); a[m] = hx(sk); ohm(a, *c['oh'])
    if mt == 'bine': b = a[80:85, 76:83].copy(); a[82:84, 78:83] = hx(sk); a[81, 78:82] = hx('#6e4638'); a[80, 82] = hx('#6e4638')
    if bl: lids(a, c['eyes'], bl)
    if st.get('lift') and c.get('brow'): a = brows(a, c['brow'], sk, 2)
    if st.get('dy'): h = area(c['head']); t = a; a = shift(behind(a, h), a, h, 1); a[0][h[0]] = t[0][h[0]]
    if st.get('gy') and c.get('hand'): h = area(c['hand']); a = shift(behind(a, h), a, h, -2)
    return a
def paint160(n, st={}):
    return lucia(st) if n == 'lucia' else maxi(st) if n == 'max' else person(n, st)
