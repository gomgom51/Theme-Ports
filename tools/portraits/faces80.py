# Les dix portraits en 80 × 80 : ceux de faces160.py divisés par deux, puis les yeux, les bouches et les traits fins repris au pixel (à cette
# taille, une image réduite d'office perd le regard). paint80(qui, état) → l'image.
import numpy as np
from PIL import Image, ImageDraw
import faces160
from kit import *

# Chaque carré de 2 × 2 devient un pixel : la couleur majoritaire gagne, le trait foncé seulement s'il tient `dark` pixels sur 4.
def half(a, dark=2):
    a = a.reshape(80, 2, 80, 2, 3).transpose(0, 2, 1, 3, 4).reshape(80, 80, 4, 3); o = np.zeros((80, 80, 3), np.uint8); L = lum(a)
    for y in range(80):
        for x in range(80):
            c, l = a[y, x], L[y, x]; d = l < 48; n = d.sum()
            if n >= dark: c = c[d]
            elif n and n < 4: c = c[~d]
            u, m = np.unique(c, axis=0, return_counts=True)
            if m.max() > 1 or len(u) == 1: o[y, x] = u[m.argmax()]
            else: t = c.mean(0); o[y, x] = u[np.abs(u - t).sum(1).argmin()]
    return o

# ---------- Lucía et Max ----------
def reg(P): m = Image.new('1', (80, 80)); ImageDraw.Draw(m).polygon(P, fill=1); return np.array(m)
def mix(a, m): h2, h3 = half(a, 2), half(a, 3); h2[m] = h3[m]; return h2
LM = reg([(35, 18), (50, 18), (50, 26), (35, 26)]) | reg([(28, 24), (34, 24), (34, 28), (28, 28)]) | reg([(56, 27), (62, 27), (62, 41), (56, 41)]) | reg([(24, 56), (58, 50), (73, 56), (60, 68), (30, 79)])
MM = reg([(12, 3), (60, 0), (64, 14), (59, 18), (46, 16), (34, 14), (33, 17), (28, 28), (22, 24), (15, 18)]) | reg([(53, 46), (79, 52), (79, 79), (52, 79)]) | reg([(46, 0), (79, 0), (79, 46), (57, 46), (60, 30), (62, 14)])
def ln(a, P, c):
    im = Image.fromarray(a); d = ImageDraw.Draw(im); d.line([tuple(q) for q in P], fill=rgb(c)); a[:] = np.array(im)
def lone(a, m, n=1):  # points seuls dans une zone unie
    o = a.copy()
    for y in range(1, 79):
        for x in range(1, 79):
            if m[y, x]:
                v = a[y - 1:y + 2, x - 1:x + 2].reshape(-1, 3); same = (np.abs(v.astype(int) - a[y, x]).sum(1) < 30).sum()
                if same <= n: u, c = np.unique(np.delete(v, 4, 0), axis=0, return_counts=True); o[y, x] = u[c.argmax()]
    return o
HM = reg([(12, 3), (60, 0), (64, 14), (60, 19), (46, 17), (36, 24), (33, 17), (28, 28), (22, 24), (15, 18)]) | reg([(53, 46), (79, 52), (79, 79), (52, 79)])
CHEST = reg([(26, 56), (34, 56), (58, 50), (72, 54), (72, 76), (60, 66), (36, 79), (26, 74)])
def lucia80(st={}):
    a = mix(faces160.lucia(st), LM | reg([(41, 6), (50, 6), (50, 18), (41, 18)])); a = lone(a, CHEST, 2)
    for P, c in (([(40, 69), (37, 71), (34, 75), (33, 79)], '#5a2c18'), ([(38, 57), (39, 60), (41, 62)], '#93522c'), ([(45, 59), (48, 55)], '#93522c'), ([(43, 63), (49, 60)], '#a5623a'), ([(48, 59), (52, 57), (59, 56)], '#93522c')): ln(a, P, c)  # ses traits, tous gardés (choix du propriétaire, 2026-12-24)
    d = 1 if st.get('dy') else 0
    if not st.get('blink'): put(a, 38, 19 + d, ['....kkkkk.k', '..kkkkkkkk.', '.kkwwGgkkk.', '..kwwGGkk..', '...ww......'], dict(k='#0c060a', w='#eadccb', G='#1f5a38', g='#5cb070')); put(a, 29, 25 + d, ['kkkkk', 'kwGGk', '.wwG.'], dict(k='#0c060a', w='#eadccb', G='#2f7a4c'))
    if not st.get('lift'): ln(a, [(35, 21 + d), (38, 20 + d), (41, 18 + d), (45, 17 + d)], '#0c060a'); ln(a, [(37, 21 + d), (39, 20 + d)], '#0c060a')
    put(a, 57, 28 + d, ['.gg.', 'g..h', 'g..h', 'g..h', 'g..h', 'g..g', 'g..g', 'g..g', '.gg.'], dict(g='#c88c2c', h='#fff0c4')); a[35 + d, 43] = hx('#0c060a')
    if (st.get('mouth') or 'rest') in ('rest', 'close'): put(a, 34, 34 + d, ['..rrrrrkk', 'rrrrkkk..', '.kkkrrr..', '.rrrrr...', '..rrr....'], dict(r='#8c1a1a', k='#2a0a0c'))
    return a
def max80(st={}):
    a = lone(mix(faces160.maxi(st), MM), HM); g = -1 if st.get('gy') else 0; up = -1 if st.get('lift') else 0
    for P in ([(18, 8), (26, 7), (36, 5), (46, 6), (52, 10)], [(21, 12), (30, 10), (40, 8), (46, 10)], [(48, 3), (54, 6), (58, 11)], [(23, 17), (28, 14), (33, 13)], [(25, 21), (29, 18)]): ln(a, P, '#a87c2c')
    if not st.get('blink'): put(a, 35, 27, ['k..........', '.kkkkk.....', '.wBBwwkk...', '..wBwwww...', '....kkkk...'], dict(k='#130f12', w='#f4f1ef', B='#2f6fc0')); put(a, 51, 30, ['kkkkkk', 'BBwwk.', '.kkk..'], dict(k='#130f12', w='#f4f1ef', B='#2f6fc0'))
    a[21:25, 34:40] = hx(faces160.SK2); a[23:26, 40:43] = hx(faces160.SK2)
    for x, y, w in ((35, 22, 4), (37, 23, 4), (39, 24, 4), (41, 25, 4), (43, 26, 4), (45, 27, 3)): a[y + (up if x < 42 else 0), x:x + w] = hx('#5a3e16')
    a[21 + up, 36:38] = hx('#5a3e16')
    a[22:25, 43:45] = hx(faces160.SK2) if not up else a[22:25, 43:45]; a[14:17, 32] = hx(faces160.SK2)
    a[16:23, 42:46] = hx(faces160.SK2); ln(a, [(45, 14), (43, 17), (44, 21)], '#dcb156'); ln(a, [(46, 14), (44, 17), (45, 22)], '#7a5a20')
    ln(a, [(3, 6 + g), (8, 26 + g)], '#14131c'); ln(a, [(4, 6 + g), (9, 26 + g)], '#a4a3a8'); ln(a, [(5, 7 + g), (10, 26 + g)], '#14131c')
    return a

# ---------- Les huit autres ----------
K, W = '#0c0a0e', '#efe6dc'
def area80(P): m = Image.new('1', (80, 80)); ImageDraw.Draw(m).polygon([(x / 2, y / 2) for x, y in P], fill=1); return np.array(m)
def px(a, c, *P):
    for x0, x1, y in P: a[y, x0:x1 + 1] = hx(c)
def pol(P, X): return [int(np.floor(np.interp(x, *zip(*P)) + .5)) for x in X]
FACE = dict(leo=[(46, 44), (100, 60), (98, 86), (84, 92), (44, 90), (40, 56)], hector=[(56, 62), (102, 62), (96, 84), (70, 84)], augustin=[(60, 66), (96, 70), (96, 78), (60, 78)])
def grin(a, k):  # le sourire de Leo : dents, puis le fond de la bouche quand elle s'ouvre
    X = range(29, 44); U = pol([(29, 36), (33, 37), (38, 38), (43, 40)], X); L = pol([(29, 36), (31, 38), (34, 40), (38, 42), (41, 42), (43, 40)], X)
    for i, x in enumerate(X):
        g = min(k, i // 2, (14 - i)) if k else 0; a[U[i]:L[i] + 1, x] = hx(W)
        a[L[i]:L[i] + g + 1, x] = hx('#4c1016'); g > 1 and 3 < i < 12 and a.__setitem__((L[i] + g - 1, x), hx('#c05850')); a[L[i] + g, x] = hx('#2a100e'); a[U[i], x] = hx('#2a100e' if i < 2 or i > 12 else '#7a4028')
P = lambda **k: k
EYES = dict(
 petruta=[(25, 26, ['kkkkkkk', 'kkwBbwk', '.wwBbw.', '..sss..'], P(k='#14101a', w='#f4efe8', B='#2a66b8', b='#7cb8f4', s='#ae7f61')), (39, 25, ['..kkkkkk', '.kkkkkkk', 'kwwBpbwk', '..wBbbw.', '...sss..'], P(k='#14101a', w='#f4efe8', B='#2a66b8', b='#7cb8f4', p='#123a78', s='#ae7f61'))],
 hector=[(27, 25, ['kkkkkkkkk', '-kwwbBww-', '---wbBw--', '---------'], P(k=K, w='#ecdccb', b='#4a2a14', B='#8a5628')), (43, 23, ['.kkkkkkkk', '--kkkkkk-', '--wwbBww-', '---wbBw--', '---------'], P(k=K, w='#ecdccb', b='#4a2a14', B='#8a5628'))],
 akinyi=[(37, 27, ['.kkkkkkk.', 'kkkkkkkkk', '.kwbkbwwk', '..wbbbww.', '...sss...'], P(k='#100a0a', w=W, b='#5a2c14', s='#4a2414')), (50, 29, ['kkkkk', 'kbkwk', '.bbw.', '.ss..'], P(k='#100a0a', w=W, b='#5a2c14', s='#4a2414'))],
 zafir=[(25, 19, ['kkkkkk', '.wbkw.', '..ss..'], P(k='#0a0808', w=W, b='#5a3014', s='#825432')), (34, 19, ['kkkkkkkk', '..wbkww.', '...sss..'], P(k='#0a0808', w=W, b='#5a3014', s='#825432'))],
 grace=[(34, 24, ['.kkkkkkkk', 'kkkkkkkkk', '.kwwbkbw.', '..wwbbw..', '..sssss..'], P(k='#100a0a', w=W, b='#5a3018', s='#82472e')), (22, 27, ['kkkkkk', 'kwwbkk', '.wwbbk', '..wbb.'], P(k='#100a0a', w=W, b='#5a3018'))],
 leo=[(30, 22, ['-------..', '---------', 'kkkkkkkk-', '.wwbkwwk-', '..wbbww--', '--------.'], P(k=K, w=W, b='#5a3014')), (44, 27, ['.-----', 'kkkkkk', '.bkwwk', '.bbww-'], P(k=K, w=W, b='#5a3014'))],
 viktor=[(33, 20, ['kkkkkkkk', '.wwBbwwk', '...BB...'], P(k=K, w='#dcd8e4', B='#4f64b8', b='#8fa4ec')), (48, 21, ['kkkkkk', '.Bbwwk', '.BBw..'], P(k=K, w='#c8c0d0', B='#4f64b8', b='#8fa4ec'))],
 augustin=[(36, 28, ['kkkkkkkk', '.wBkwww.', '..BBww..', '...ss...'], P(k=K, w=W, B='#4f7288', s='#b06e51')), (50, 30, ['kkkkk', '.Bkw.', '.BBw.'], P(k=K, w=W, B='#4f7288'))])
def eye(rows, mode):  # les cils descendent sur l'œil ouvert : à moitié, puis fermé
    g = [list(r) for r in rows]; R = [j for j, r in enumerate(rows) if any(c in r for c in 'wbBp')]; T = [j for j, r in enumerate(rows) if 'k' in r and j < R[0]]
    if mode == 'half' and len(R) > 1:
        for j in T: g[j] = ['l' if c == 'k' else c for c in g[j]]
        a, b = min(i for i, c in enumerate(rows[R[0]]) if c not in '.-'), max(i for i, c in enumerate(rows[R[0]]) if c not in '.-'); g[R[0]] = ['k' if a <= i <= b else c for i, c in enumerate(rows[R[0]])]
    elif mode:
        a, b = min(i for i, c in enumerate(rows[R[0]]) if c not in '.-'), max(i for i, c in enumerate(rows[R[0]]) if c not in '.-'); e = R[-1]
        for j in T + R: g[j] = ['l' if c not in '.-' else c for c in g[j]]
        for i in range(a, b + 1): g[e if a < i < b or len(R) == 1 else e - 1][i] = 'k'
        for j in range(e + 1, len(g)): g[j] = ['-' if c == 's' else c for c in g[j]]
    return [''.join(r) for r in g]
def one(n, st):
    s = {k: v for k, v in st.items() if k not in ('dy', 'blink')}; hand = n in ('hector', 'akinyi', 'grace') and st.get('mouth') in ('half', 'open'); s.update(dict(mouth='rest') if hand else {}); a = half(faces160.person(n, s)); mt = st.get('mouth') or 'rest'; still = mt in ('rest', 'close'); c = faces160.C[n]; S = c['skin']; lid = c['eyes'][0][2]
    for x, y, rows, pal in EYES[n]: put(a, x, y, eye(rows, st.get('blink')), {**pal, '-': S, 'l': lid})
    if n in FACE: a = lone(a, area80(FACE[n]), 1)
    if n == 'petruta':
        if still: put(a, 32, 40, ['..uuuuu..', '.lllllll.', '..rrrrr..', '...sss...'], dict(u='#9a6656', l='#6a4034', r='#c48c76', s='#b07e64'))
        if mt == 'bine': px(a, S, (39, 40, 41)); px(a, '#6a4034', (39, 40, 40), (33, 38, 41))
    if n == 'hector':
        f = '#4a2a18'; px(a, f, (27, 35, 31), (45, 51, 30)); a[26:31, 26] = a[26:31, 36] = a[25:30, 44 - 1] = a[25:30, 52] = hx(f)
        if still: px(a, S, (36, 47, 38), (36, 47, 39), (36, 47, 40)); px(a, '#5a3428', (37, 39, 40), (40, 44, 39), (45, 46, 38))
        elif hand:
            for y in range(37, 44): px(a, S, (35, 48, y))
            put(a, 37, 38, ['.......wkk', 'kwwwwwwk..', '.kdddkk...', '..........', '...sss....'] if mt == 'half' else ['.......wkk', 'kwwwwwwwk.', '.kwwwwdk..', '..kttdk...', '...kkk....', '...sss....'], dict(k='#43201c', d='#43201c', w=W, t='#a05048', s='#c08e70'))
    if n == 'akinyi':
        up = -1 if st.get('lift') else 0; px(a, S, (38, 43, 22), (38, 43, 23)); px(a, '#1a0f0c', (38, 44, 24 + up))
        if still: put(a, 41, 40, ['...uuuuu..', 'k.uuuuuuu.', '.klllllllk', '..rrrrrrr.', '...rrrrr..', '....ddd...'], dict(u='#5c3020', l='#2a0c0c', k='#2a0c0c', r='#94402c', d='#5c3020'))
        elif hand: put(a, 41, 40, ['...uuuuu..', 'k.uuuuuuu.', '.kwwwwwwwk', '..ddddddd.', '..rrrrrrr.', '...rrrrr..', '....sss...'] if mt == 'half' else ['...uuuuu..', 'k.uuuuuuu.', '.kwwwwwwwk', '..dwwwwwd.', '..ddtttdd.', '..rrrrrrr.', '...rrrrr..', '....sss...'], dict(u='#5c3020', k='#2a0c0c', d='#2a0c0c', w=W, t='#9c4438', r='#94402c', s='#5c3020'))
    if n == 'zafir':
        a[24, 30] = hx('#d89a62')
        if still: px(a, '#6e4024', (31, 36, 31)); px(a, S, (30, 37, 32))
        else: px(a, '#151216', (31, 36, 31))
    if n == 'grace':
        a[34, 32] = hx('#5a2c1c')
        if still: put(a, 29, 37, ['......uuuulk', '...uuuuulll.', 'uuuullllrr..', 'lllllrrrr...', '.rrrrrrr....', '..ddddd.....'], dict(u='#8a2440', l='#3c1020', k='#3c1020', r='#b42a50', d='#82472e'))
        elif hand: put(a, 29, 37, ['......uuuulk', '...uuuuuwwk.', 'uuuuwwwwdr..', '.kwwdddrr...', '.rrrrrrr....', '..rrrrr.....', '...sss......'] if mt == 'half' else ['......uuuulk', '...uuuuuwwk.', 'uuuuwwwwwr..', '.kwwwwddr...', '.kdddtdrr...', '..rrrrrr....', '..rrrrr.....', '...sss......'], dict(u='#8a2440', l='#3c1020', k='#3c1020', d='#340a14', w='#f4e6da', t='#b04858', r='#b42a50', s='#82472e'))
    if n == 'leo':
        if mt in ('rest', 'half', 'open'): grin(a, dict(rest=0, half=1, open=3)[mt])
    if n == 'viktor':
        px(a, '#a88f68', (37, 37, 17)); a[16, 34] = hx(S)
        if still: px(a, S, (37, 45, 34)); px(a, '#4a2e28', (39, 46, 35), (38, 38, 36), (47, 47, 36)); px(a, '#9c766d', (41, 46, 37), (40, 46, 38))
    if n == 'augustin':
        f = '#2a1a22'; px(a, f, (36, 43, 34))
    if st.get('dy'): h = area80(c['head']); t = a; a = shift(behind(a, h), a, h, 1); a[0][h[0]] = t[0][h[0]]
    return a
def paint80(n, st={}): return lucia80(st) if n == 'lucia' else max80(st) if n == 'max' else one(n, st)
