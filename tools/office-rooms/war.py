# QG stratégique : la même pièce qu'avant (même vue, même pénombre), en relief. Mètres : x à droite, y vers le fond, z en haut.
# python war.py <dossier> <pièce> [rayons par pixel, 44] [échelle, 1] pour 1, 1b (liste noire)… 5b ; puis warexport.py.
# 1c, 1bc… : la console des tridents à la place des fauteuils ; 1cg, 1bcg… : son globe seul (la vue s'arrête autour de lui).
import sys, os, math, random; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
OUT, VAR, SPP, SC = sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 44, float(sys.argv[4]) if len(sys.argv) > 4 else 1.0; os.makedirs(OUT, exist_ok=True)
from kit import *
import kit
reset(); kit._m.clear(); random.seed(4); CONSOLE, GLOBE = 'c' in VAR, 'g' in VAR
import shadow
from shadow import *
W, UP, H, FOC = 784, 115, 1015, 897.0; CY = 309.0 + UP # UP : rangées en plus au-dessus (le haut du mur, montré quand le panneau est haut) ; sous 760 : le bord de la table et le sol, de notre côté (nous sommes debout : pas de sièges)
TX, TY, TZ, NEAR = 2.85, 2.0, .76, -2.02; WY = 3.5; SEATS = (-2.1, -.7, .7, 2.1); CLK = .22, 1.24
def camera():
    w, h = int(W * SC), int(H * SC); setup(w, h, (0, -4.16, 4.77), FOC / W * 36, (0, (CY - H / 2) / W)); C.scene.camera.rotation_euler = (math.pi / 2 - math.atan2(4.01, 4.46), 0, 0)
camera()
# floor : sol ; wood, woodd : boiseries et cadre de la table ; wall : le haut du mur ; chair, chaird : les fauteuils ; trim : le métal
LOOK = {
 '1': dict(floor=('concrete', '#6b6a66'), wood='#8a6a44', woodd='#5f4930', wall=('blocks', '#5e6264'), chair='#5d6650', chaird='#444c3c', trim='steel', plain=1),
 '1b': dict(floor=('concrete', '#514c48'), wood='#5c452e', woodd='#3e2e20', wall=('blocks', '#4a4038'), chair='#a14a22', chaird='#6f3218', trim='steel', plain=1),
 '2': dict(floor=('planks', '#a5804e'), wood='#8a5e34', woodd='#60401f', wall=('planks', '#6a5c48'), chair='#8e3424', chaird='#642318', trim='brass', boards=1),
 '2b': dict(floor=('planks', '#5a4128'), wood='#3c2c1e', woodd='#281d14', wall=('planks', '#1d3f2b'), chair='#3a2a20', chaird='#271c16', trim='brass', boards=1),
 '3': dict(floor=('herring', '#7a4c2c'), wood='#6a4022', woodd='#472a16', wall=('planks', '#4c4038'), chair='#2c5a46', chaird='#1d3f31', trim='brass'),
 '3b': dict(floor=('herring', '#33261f'), wood='#33241f', woodd='#201715', wall=('planks', '#3a2850'), chair='#cdb58a', chaird='#94805a', trim='brass'),
 '4': dict(floor=('carpet', '#6a1e24', '#c8963a'), wood='#6e2f1c', woodd='#4a1d12', wall=('planks', '#4a322c'), chair='#d2bf98', chaird='#a08c66', trim='gold'),
 '4b': dict(floor=('marble', '#14141a', '#7a5a2c'), wood='#401a14', woodd='#2a100d', wall=('planks', '#2a1a20'), chair='#8e1a28', chaird='#5e101a', trim='gold'),
 '5': dict(floor=('marble', '#d9d5cc', '#a8a49c'), wood='#25282d', woodd='#17191d', wall=('marble', '#7a7f84', '#c4c8cc'), chair='#e4dfd2', chaird='#b4ae9e', trim='gold'),
 '5b': dict(floor=('marble', '#121218', '#6a5030'), wood='#17181c', woodd='#0e0f12', wall=('marble', '#1c1c22', '#8a6a34'), chair='#8e1a28', chaird='#5e101a', trim='gold')}[VAR.rstrip('cg')]
WD, WDd = woods('w', LOOK['wood'], LOOK['woodd'], .36, .35); WL = {a: mat('wl' + a, LOOK['wall'][1], .6, wood=a, coat=.1) for a in 'xyz'}
lea = mat('lea', LOOK['chair'], .38, spec=.55, coat=.18); lead = mat('lead', LOOK['chaird'], .45, spec=.4)
steelx = mat('steelx', '#6d757e', .3, .9); dark = mat('darkx', '#0c0f14', .5); PLAIN, BOARDS = LOOK.get('plain'), LOOK.get('boards') or LOOK.get('plain')
if LOOK['trim'] == 'steel': brass, brassd = mat('st1', '#a9b2ba', .3, .95), mat('st2', '#7a838b', .4, .9)
if LOOK['trim'] == 'gold': brass, brassd = gold, gilt
hexa = lambda c: np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)]) / 255
# ---------- Le sol : béton, planches, point de Hongrie, moquette à losanges, marbre ----------
FK, FC = LOOK['floor'][:2]
def parquet(n=512):
    y, x = np.mgrid[0:n, 0:n]; col = x // 64; fx = x % 64; s = np.where(col % 2 == 0, fx, 64 - fx); k = (y + s) // 16; e = (y + s) % 16
    r = np.random.default_rng(1).random((64, 64)); t = .68 + .5 * r[col % 64, k % 64]; a = hexa(FC) * t[..., None]; a[(e == 0) | (fx == 0)] *= .4; return np.clip(a, 0, 1)
def concrete(n=512):
    a = hexa(FC) * (.82 + .3 * noise(n, n, 9, 2) + .12 * noise(n, n, 40, 3))[..., None]; a[(np.arange(n) % 256 < 3)] *= .6; a[:, (np.arange(n) % 256 < 3)] *= .6; return np.clip(a, 0, 1)
def planks(n=512):
    y, x = np.mgrid[0:n, 0:n]; k = x // 32; r = np.random.default_rng(1).random((64, 8)); j = (y + (k * 137) % n) % n; a = hexa(FC) * (.74 + .4 * r[k, j // 256] + .12 * noise(n, n, 30, 4) - .06)[..., None]; a[(x % 32 < 2) | (j % 256 < 3)] *= .4; return np.clip(a, 0, 1)
def carpet(n=512):
    y, x = np.mgrid[0:n, 0:n]; d = np.abs(x % 128 - 64) + np.abs(y % 128 - 64); a = hexa(FC) * (.85 + .3 * np.random.default_rng(2).random((n, n)))[..., None]; go = hexa(LOOK['floor'][2]); a[np.abs(d - 56) < 3] = go; a[d < 9] = go; a[np.abs(d - 40) < 1.5] = go * .7; return np.clip(a, 0, 1)
TEX = dict(herring=(parquet, 4.4, 3.4), concrete=(concrete, 3, 2.4), planks=(planks, 5, 1.8), carpet=(carpet, 5, 3.8), marble=(lambda: marbletex(FC, LOOK['floor'][2], LOOK['floor'][2], tiles=2, joint=LOOK['floor'][2]), 4, 3))[FK]
quad((-5, -4, 0), (5, -4, 0), (5, WY, 0), (-5, WY, 0), scaled(mat('floor', '#7a5434', .75, spec=.2, img=image('pq', TEX[0]())), TEX[1], TEX[2]), id=5) # mat : ciré, il refléterait le dessous de la table d'un trait droit
# ---------- Le mur : soubassement à panneaux moulurés, cimaise au filet de laiton, lattes au-dessus ----------
box(-5, WY, 0, 5, WY + .1, 2.6, WL['z'], 0, id=1)
WK = LOOK['wall'][0]
if WK == 'planks':
    n = 28; w = 10 / n
    for i in range(n): x = -5 + i * w; box(x + .006, WY - .022, .9, x + w - .006, WY + .02, 2.6, WL['z'], .012, id=2 + (i & 1))
elif WK == 'blocks': # parpaings peints
    for j in range(9):
        for i in range(-1, 21):
            x = -5 + i * .5 + (j % 2) * .25; m = mat(f'blk{(i * 7 + j * 5) % 4}', '#%02x%02x%02x' % tuple(int(255 * v * (.88 + .07 * ((i * 7 + j * 5) % 4))) for v in hexa(LOOK['wall'][1])), .85); box(x + .008, WY - .02, .9 + j * .2 + .008, x + .492, WY + .02, .9 + (j + 1) * .2 - .008, m, .01, id=2 + ((i + j) & 1))
else: # grandes dalles de marbre, un jonc de métal entre deux ; peu polies : l'écran de la table y ferait une tache bleue
    m = mat('wm', '#888888', .7, img=image('wm', marbletex(LOOK['wall'][1], LOOK['wall'][2], LOOK['wall'][2], seed=8)))
    for i in range(-4, 4): x = i * 1.4 - 0; box(x + .01, WY - .02, .9, x + 1.39, WY + .02, 2.6, dark, .0, id=2); o = quad((x + .012, WY - .024, .9), (x + 1.388, WY - .024, .9), (x + 1.388, WY - .024, 2.6), (x + .012, WY - .024, 2.6), m, id=3); box(x - .01, WY - .034, .9, x + .01, WY, 2.6, brass, .003, id=4)
box(-5, WY - .05, 0, 5, WY, .9, WD['x'], .0, id=8)
box(-5, WY - .1, 0, 5, WY, .13, WDd['x'], .02, id=9); box(-5, WY - .075, .13, 5, WY, .155, WD['x'], .012, id=10)
box(-5, WY - .1, .86, 5, WY, .905, WD['x'], .016, id=11); box(-5, WY - .075, .815, 5, WY, .862, WDd['x'], .014, id=12); box(-5, WY - .106, .876, 5, WY - .09, .889, brass, .003, id=13)
P = 1.4 # un panneau derrière chaque fauteuil, un étroit entre deux
def panel(x0, x1):
    box(x0, WY - .07, .21, x1, WY - .04, .77, WDd['x'], .012, id=14); box(x0 + .035, WY - .078, .245, x1 - .035, WY - .05, .735, brassd, .0, id=15); box(x0 + .042, WY - .08, .252, x1 - .042, WY - .05, .728, WDd['x'], .0, id=16); box(x0 + .075, WY - .1, .285, x1 - .075, WY - .05, .695, WD['z'], .028, id=17, seg=2)
if BOARDS: # niveaux simples : des lames verticales
    n = 40; w = 10 / n
    for i in range(n): x = -5 + i * w; box(x + .008, WY - .07, .155, x + w - .008, WY - .04, .815, WD['z'], .012, id=17 + (i & 1))
else:
    for x in SEATS + (-3.5, 3.5): panel(x - .4, x + .4)
    for x in (-2.8, -1.4, 0, 1.4, 2.8):
        box(x - .15, WY - .085, .155, x + .15, WY, .815, WD['z'], .012, id=18) # pilastres cannelés
        for k in (-.09, -.045, 0, .045, .09): box(x + k - .012, WY - .092, .23, x + k + .012, WY - .08, .75, WDd['z'], .004, id=19)
# ---------- Quatre horloges de laiton, en relief ----------
def clock(x, k):
    R, z = CLK; y = WY - .03; rot = (math.pi / 2, 0, 0)
    lathe([(R * 1.12, 0), (R * 1.12, .03), (R * 1.03, .06), (R * .92, .05), (R * .9, .025), (R * .86, .02)], brass, (x, y, z), rot, seg=40, id=30 + k)
    cyl(x, y - .015, z - .012, z + .012, R * .9, mat('dial', '#f0e7d0', .5, emit=.1, ecol='#ffe9c0'), rot=rot, seg=40, id=35)
    ink = mat('ink', '#1c2228', .5)
    for i in range(12):
        a = i * math.pi / 6; r0, r1 = (R * .66 if i % 3 == 0 else R * .74), R * .83; rod((x + math.sin(a) * r0, y - .03, z + math.cos(a) * r0), (x + math.sin(a) * r1, y - .03, z + math.cos(a) * r1), .007 if i % 3 == 0 else .0045, ink, id=36, seg=6)
    hh = (SEATS[k] * 3.7 + 7) % 12; mm = ((SEATS[k] * 11 + 5) % 60) / 60
    for a, l, t in ((hh / 12 * 2 * math.pi, R * .46, .011), (mm * 2 * math.pi, R * .7, .007)): rod((x, y - .036, z), (x + math.sin(a) * l, y - .036, z + math.cos(a) * l), t, ink, id=37, seg=6)
    ball(x, y - .036, z, .014, brass, id=38, seg=10)
    box(x - .135, WY - .04, z - .35, x + .135, WY - .015, z - .285, brass, .008, id=39); box(x - .115, WY - .045, z - .336, x + .115, WY - .03, z - .299, brassd, .002, id=40)
for i, x in enumerate(SEATS): clock(x, i)
# ---------- Le haut du mur : une applique au-dessus de chaque horloge, la corniche ----------
glow = mat('glow', '#ffe2a6', .5, emit=2.2, ecol='#ffc873')
for x in SEATS:
    cyl(x, WY - .035, 1.93 - .02, 1.93 + .02, .07, brass, rot=(math.pi / 2, 0, 0), id=41); tube([(x, WY - .04, 1.93), (x, WY - .2, 2.0), (x, WY - .3, 1.96), (x, WY - .3, 1.9)], .016, brass, id=41)
    lathe([(.035, .15), (.05, .14), (.1, .06), (.15, 0), (.14, 0), (.09, .055), (.03, .13)], mat('shade', LOOK['chair'], .4, coat=.3), (x, WY - .3, 1.76), id=42); lathe([(0, 0), (.13, 0)], glow, (x, WY - .3, 1.775), id=43); torus(x, WY - .3, 1.762, .147, .009, brass, id=41)
box(-5, WY - .12, 2.28, 5, WY, 2.36, WD['x'], .02, id=44); box(-5, WY - .17, 2.36, 5, WY, 2.44, WDd['x'], .02, id=45); box(-5, WY - .23, 2.44, 5, WY, 2.62, WD['x'], .02, id=46); box(-5, WY - .125, 2.315, 5, WY - .11, 2.33, brass, .003, id=47)
# ---------- Les fauteuils : cuir capitonné, montants de bois, clous de laiton ----------
def chair(x):
    y0 = TY + .05; yb = TY + .64
    box(x - .27, y0, .33, x + .27, yb, .5, lea, .05, id=50, seg=4); box(x - .3, y0 + .02, .24, x + .3, yb + .08, .35, WDd['x'], .015, id=51)
    for s in (-1, 1): box(x + s * .28 - .02, y0 + .02, 0, x + s * .28 + .02, y0 + .06, .26, WDd['z'], .008, id=51); box(x + s * .28 - .02, yb + .02, 0, x + s * .28 + .02, yb + .06, .26, WDd['z'], .008, id=51)
    for s in (-1, 1): # accoudoirs : manchette de cuir roulée, montant de bois, volute de laiton
        c = x + s * .325; box(c - .035, y0 + .03, .33, c + .035, yb + .05, .62, lead, .02, id=53 + s, seg=2); rod((c, y0, .655), (c, yb + .04, .67), .052, lea, id=55 + s, seg=16); cyl(c, y0 - .004, .655 - .012, .655 + .012, .046, WD['x'], rot=(math.pi / 2, 0, 0), id=57); ball(c, y0 - .016, .655, .013, brass, id=58, seg=8); box(c - .028, y0 - .012, .3, c + .028, y0 + .03, .615, WD['z'], .01, id=57)
    # le dossier : cadre de bois cintré, capiton devant, clous tout autour
    bm = bmesh.new(); o = []; hw = .335; zt = 1.12; m = 18
    pts = [(-hw, .45)] + [(-hw + (2 * hw) * i / m, zt + .06 * math.sin(math.pi * i / m) - .05 * abs(2 * i / m - 1) ** 6) for i in range(m + 1)] + [(hw, .45)]
    f = [bm.verts.new((x + a, yb + .03, b)) for a, b in pts]; g = [bm.verts.new((x + a, yb + .13, b)) for a, b in pts]; bm.faces.new(f[::-1]); bm.faces.new(g)
    for i in range(len(pts)): j = (i + 1) % len(pts); bm.faces.new((f[i], f[j], g[j], g[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); bmesh.ops.bevel(bm, geom=[e for e in bm.edges if abs(e.verts[0].co.y - e.verts[1].co.y) < 1e-6], offset=.016, segments=2, affect='EDGES'); obj(bm, WD['x'], id=59)
    if PLAIN: # niveau 1 : un coussin uni, une couture en travers
        for z0, z1 in ((.5, .78), (.79, 1.1)): box(x - .27, yb - .09, z0, x + .27, yb + .05, z1, lea, .05, id=60, seg=4)
        return
    tuft(.57, .62, lea, (x, yb + .06, .48), (math.radians(-3), 0, 0), dx=.115, depth=.035, round_=.07, top=.045, id=60)
    for i in range(-5, 6): # les boutons du capiton
        for j in range(-1, 11):
            if (i + j) % 2 == 0 and abs(i * .115) < .24 and .07 < j * .115 < .6: ball(x + i * .115, yb + .06 - .055 + j * .115 * .05, .48 + j * .115, .012, lead, id=62, seg=8)
    for i in range(1, m): u = i / m; ball(x + (-hw + .024 + (2 * hw - .048) * u), yb + .018, zt - .026 + .058 * math.sin(math.pi * u) - .04 * abs(2 * u - 1) ** 6, .0085, brass, id=61, seg=6)
    for s in (-1, 1):
        for z in np.arange(.72, 1.06, .05): ball(x + s * (hw - .022), yb + .018, z, .0085, brass, id=61, seg=6)
# ---------- La console des tridents : un long buffet bas contre le mur, à la place des fauteuils ----------
CX0, CY0, CY1, CZ = 3.34, 2.7, 3.36, .36; PLACES = [(-2.52, 0), (-1.77, 0), (-1.02, 0), (0, 1), (1.02, 0), (1.77, 0), (2.52, 0)]
def console():
    box(-CX0 + .06, CY0 + .05, 0, CX0 - .06, CY1, CZ - .05, WDd['x'], .01, id=50)
    box(-CX0, CY0, CZ - .055, CX0, CY1 + .04, CZ, WD['x'], .02, id=51, seg=3); box(-CX0 - .006, CY0 - .006, CZ - .036, CX0 + .006, CY0 + .01, CZ - .02, brass, .003, id=52, seg=1)
    for s in (-1, 1): box(s * CX0 - .006, CY0, CZ - .036, s * CX0 + .006, CY1, CZ - .02, brass, .003, id=52, seg=1)
    for i in range(8): # des portes à panneaux, un bouton de laiton
        x0 = -CX0 + .12 + i * (2 * CX0 - .24) / 8; x1 = x0 + (2 * CX0 - .24) / 8 - .03
        box(x0, CY0 + .03, .05, x1, CY0 + .06, CZ - .09, WD['x'], .01, id=53); box(x0 + .05, CY0 + .022, .1, x1 - .05, CY0 + .05, CZ - .14, WDd['x'], .008, id=54); ball((x1 - .025) if i % 2 == 0 else (x0 + .025), CY0 + .02, .26, .012, brass, id=55, seg=8)
    felt = mat('felt', '#16283e', .9, spec=.1)
    box(-CX0 + .09, CY0 + .09, CZ - .002, CX0 - .09, CY1 - .03, CZ + .004, felt, .002, id=56, seg=1) # un feutre bleu nuit, où tout ce qui brille ressort
    for x, big in PLACES: # une plaque de laiton devant chaque place
        w = .2 if big else .15; box(x - w, CY0 + .035, CZ, x + w, CY0 + .075, CZ + .012, brass, .003, id=57 + big, seg=1)
def globe(): # au milieu, un globe de laiton tant que le grand trident n'est pas gagné
    y, z, r = 3.02, CZ + .36, .2
    from PIL import Image as PI
    g = np.asarray(PI.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'globe.png')).convert('RGB')) / 255.
    bm = bmesh.new(); uv = bm.loops.layers.uv.new(); bmesh.ops.create_uvsphere(bm, u_segments=48, v_segments=24, radius=r)
    for f in bm.faces:
        f.smooth = True; us = [math.atan2(l.vert.co.y, l.vert.co.x) / (2 * math.pi) + .5 for l in f.loops]; hi = max(us)
        for l, u in zip(f.loops, us): l[uv].uv = (u + 1 if hi - u > .5 else u, .5 + math.asin(max(-1, min(1, l.vert.co.z / r))) / math.pi)
    me = D.meshes.new('globe'); bm.to_mesh(me); o = D.objects.new('globe', me); me.materials.append(mat('globe', '#ffffff', .35, img=image('globe', g), coat=.3)); o.location = (0, y, z); o.rotation_euler = (math.radians(-14), math.radians(23), math.radians(-105)); o['oid'] = 70; C.scene.collection.objects.link(o)
    a = [(math.sin(t) * (r + .025), y, z + math.cos(t) * (r + .025)) for t in np.linspace(math.radians(23), math.radians(203), 22)]; tube(a, .012, brass, id=71)
    lathe([(0, 0), (.15, 0), (.15, .02), (.11, .04), (.04, .06), (.025, .1), (.03, .14)], brass, (0, y, CZ), id=72)
if CONSOLE: console()
else:
    for x in SEATS: chair(x)
if GLOBE: globe()
# ---------- La table : cadre de bois arrondi, filet de laiton, biseau d'acier, coins ferrés, l'écran sous verre ----------
RIM, BEZ = .1, .05
def frame(d0, d1, z0, z1, m, bev, id, seg=2):
    a, b = TX - d0, TX - d1; f0, f1 = TY - d0, TY - d1
    box(-a, f1, z0, a, f0, z1, m['x'] if isinstance(m, dict) else m, bev, id=id, seg=seg)
    box(-a, NEAR + d0, z0, a, NEAR + d1, z1, m['x'] if isinstance(m, dict) else m, bev, id=id, seg=seg)
    for s in (-1, 1): x0, x1 = sorted((s * a, s * b)); box(x0, NEAR + d1, z0, x1, f1 + (.0 if d1 - d0 > .03 else .002), z1, m['y'] if isinstance(m, dict) else m, bev, id=id + 1, seg=seg)
frame(0, RIM, TZ - .09, TZ + .035, WD, .028, 200, 3); frame(.02, RIM - .01, TZ - .16, TZ - .085, WDd, .012, 202)
frame(.044, .058, TZ + .02, TZ + .0385, brass, .003, 204, 1)
frame(RIM - .002, RIM + BEZ, TZ - .03, TZ + .018, steelx, .008, 206); frame(RIM + BEZ - .004, RIM + BEZ + .012, TZ - .03, TZ + .012, dark, .002, 208, 1)
for s in (-1, 1): # coins de laiton rivetés
    X = s * TX; x0, x1 = sorted((X + s * .006, X - s * .3)); box(x0, TY - RIM - .004, TZ - .092, x1, TY + .006, TZ + .041, brass, .026, id=210, seg=3); x0, x1 = sorted((X + s * .006, X - s * (RIM + .004))); box(x0, TY - .3, TZ - .092, x1, TY + .006, TZ + .041, brass, .026, id=210, seg=3)
    for a, b in ((.05, .05), (.24, .05), (.05, .24)): ball(X - s * a, TY - b, TZ + .042, .014, brassd, id=211, seg=8)
# petites lampes dans le biseau
for i in range(-9, 10):
    if abs(i) < 9: cyl(i * .285, TY - RIM - BEZ / 2, TZ + .012, TZ + .022, .011, mat('led', '#7fe0ff', .4, emit=5, ecol='#5fd0ff'), id=212, seg=8)
box(-TX + .3, NEAR + .75, 0, TX - .3, TY - .3, TZ - .1, WDd['x'], .02, id=214); box(-TX + .28, NEAR + .73, 0, TX - .28, TY - .28, .1, WD['x'], .015, id=215)
box(-TX + .1, NEAR + .1, TZ - .15, TX - .1, TY - .1, TZ - .02, dark, 0, id=220) # le dessous de l'écran n'éclaire pas le sol
# notre côté : pieds tournés, barre de laiton où poser les pieds
for x in (-1.4, 1.4):
    y = NEAR + .13; lathe([(0, 0), (.06, 0), (.075, .03), (.05, .07), (.045, .1)], brass, (x, y, 0), id=217); lathe([(.05, .1), (.075, .14), (.06, .2), (.045, .3), (.07, .42), (.085, .5), (.085, .62)], WD['z'], (x, y, 0), id=218)
rod((-TX, NEAR + .14, .2), (TX, NEAR + .14, .2), .026, brass, id=219, seg=12)
e = RIM + BEZ + .006
scr = mat('scr', '#02060e', .07, spec=.5, emit=1.35, ecol='#1c56b0'); quad((-TX + e, NEAR + e, TZ + .002), (TX - e, NEAR + e, TZ + .002), (TX - e, TY - e, TZ + .002), (-TX + e, TY - e, TZ + .002), scr, id=216)
# ---------- Lumières : trois suspensions au-dessus de la table ; l'écran ; un souffle sur le mur ----------
for x in (-1.9, 0, 1.9): area(x, .2, 2.6, .5, .5, 46, '#ffd9a4')
for x in SEATS: area(x, WY - .55, 2.35, .3, .1, 7, '#ffcf94', rot=(math.radians(28), 0, 0)); 
if CONSOLE:
    for x, big in PLACES: area(x, CY0 + .1, 2.3, .16, .16, 7 if big else 4, '#ffe0b0', rot=(math.radians(8), 0, 0)) # une lampe par trident
area(0, -2.9, 2.9, 3.4, .5, 34, '#ffd9a4') # notre côté de la table
area(0, -3.5, 4.5, 4, 2, 60, '#ffeedd', rot=(math.radians(50), 0, 0), group='fill')
G.setdefault('glass', []); 
for v in G.values():
    for o in v: o.visible_glossy = o.location.z < 4
# ce que les métaux et le cuir ciré reflètent : une pièce sombre, un plafond tiède (rayons réfléchis seulement)
wt = C.scene.world.node_tree; bg = wt.nodes['Background']; lp = wt.nodes.new('ShaderNodeLightPath'); tc = wt.nodes.new('ShaderNodeTexCoord'); sx = wt.nodes.new('ShaderNodeSeparateXYZ'); cr = wt.nodes.new('ShaderNodeValToRGB')
cr.color_ramp.elements[0].position = .0; cr.color_ramp.elements[0].color = (.02, .018, .016, 1); cr.color_ramp.elements[1].position = .9; cr.color_ramp.elements[1].color = (.9, .72, .5, 1); wt.links.new(tc.outputs['Generated'], sx.inputs[0]); wt.links.new(sx.outputs[2], cr.inputs[0]); wt.links.new(cr.outputs[0], bg.inputs[0])
wm = wt.nodes.new('ShaderNodeMath'); wm.operation = 'MULTIPLY'; wm.inputs[1].default_value = .7; wt.links.new(lp.outputs['Is Glossy Ray'], wm.inputs[0]); wt.links.new(wm.outputs[0], bg.inputs[1])
EM = {'scr': 'glass', 'led': 'glass'}
if GLOBE: r = C.scene.render; r.use_border = True; r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = 324 / W, 460 / W, 1 - 292 / H, 1 - 164 / H # le reste reste vide
s = C.scene; s.render.image_settings.file_format = 'OPEN_EXR'; s.render.image_settings.color_depth = '32'; s.cycles.samples = SPP; s.cycles.use_denoising = True; res = {}
emis = [(m, m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'], m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value) for m in D.materials if m.use_nodes and 'Principled BSDF' in m.node_tree.nodes and m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value > 0]
for g in ('lamps', 'glass', 'fill'):
    wm.inputs[1].default_value = .7 if g == 'lamps' else 0
    for k, v in G.items():
        for o in v: o.hide_render = k != g
    for m, sock, e_ in emis: sock.default_value = e_ if g == EM.get(m.name, 'lamps') else 0
    s.render.filepath = f'{OUT}/{VAR}-{g}.exr'; bpy.ops.render.render(write_still=True); res[g] = read(s.render.filepath)
s.cycles.use_denoising = False; s.cycles.samples = 1
for name in ('id', 'nor'):
    m = D.materials.new('ov-' + name); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); e = t.nodes.new('ShaderNodeEmission'); ou = t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(e.outputs[0], ou.inputs[0])
    if name == 'id':
        for o in s.collection.objects:
            if 'oid' in o: k = int(o['oid']); o.color = ((k * 37 % 251) / 251, (k * 91 % 241) / 241, (k % 239) / 239, 1)
        n = t.nodes.new('ShaderNodeObjectInfo'); t.links.new(n.outputs['Color'], e.inputs[0])
    else:
        n = t.nodes.new('ShaderNodeNewGeometry'); a = t.nodes.new('ShaderNodeVectorMath'); a.operation = 'MULTIPLY_ADD'; a.inputs[1].default_value = (.5, .5, .5); a.inputs[2].default_value = (.5, .5, .5); t.links.new(n.outputs['Normal'], a.inputs[0]); t.links.new(a.outputs[0], e.inputs[0])
    C.view_layer.material_override = m; s.render.filepath = f'{OUT}/{VAR}-{name}.exr'; bpy.ops.render.render(write_still=True); res[name] = read(s.render.filepath)
np.savez_compressed(f'{OUT}/{VAR}.npz', **{k: v.astype(np.float32) for k, v in res.items()})
