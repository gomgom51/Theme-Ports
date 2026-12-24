# Niveau 2, le bureau sur le port : crépi blanc et lambris bleu, poutres, planches, fenêtre à guillotine sur le port de pêche.
from shadow import *
def build(o, W, H):
    B = o.b; RW, RH, YF = 5.85, 2.98, -8.2; cam(W, H, 1.85, 8.0, 13, 98); wood, woodd = woods('chene', '#b0703c' if not B else '#5e4028', '#8a5228' if not B else '#402a1a', .5, .15); blue, blued = woods('bleu', '#3f8fc0' if not B else '#1d3a30', '#2f76a6' if not B else '#142a22', .5, .2); blk = {a: mat('blk' + a, '#2c2422', .5, wood=a) for a in 'xyz'}
    wh = mat('wh', '#f4efe2' if not B else '#4a3420', .5); A = {}
    WX0, WX1, Z0, Z1, WAIN = -1.62, 1.98, .98, 2.56, .94
    if B: wp = scaled(mat('mur', '#5a1a2a', .8, img=image('dm', damask('#1f5048', '#9c8246')), spec=.2, nofilter=False), 13, 3.3); wps = scaled(mat('murs', '#5a1a2a', .8, img=image('dm2', damask('#1f5048', '#9c8246')), spec=.2, nofilter=False), 9, 3.3)
    else:
        f = noise(512, 512, 7, 3) * .5 + noise(512, 512, 30, 4) * .3 + noise(512, 512, 90, 5) * .2; im = image('crepi', np.clip(np.ones((512, 512, 3)) * np.array([246, 238, 216]) / 255 * (.86 + .22 * f)[..., None], 0, 1)); wp = scaled(mat('mur', '#f2ead4', .95, img=im, spec=.1, nofilter=False), 3, 1); wps = scaled(mat('murs', '#f2ead4', .95, img=im, spec=.1, nofilter=False), 2, 1)
    def wall(x0, x1, z0, z1):
        bm = bmesh.new(); uv = bm.loops.layers.uv.new('u'); f = bm.faces.new([bm.verts.new(p) for p in ((x0, 0, z0), (x1, 0, z0), (x1, 0, z1), (x0, 0, z1))])
        for l in f.loops: l[uv].uv = ((l.vert.co.x + RW) / (2 * RW), l.vert.co.z / RH)
        obj(bm, wp, id=1)
    wall(-RW, WX0, 0, RH); wall(WX1, RW, 0, RH); wall(WX0, WX1, 0, Z0); wall(WX0, WX1, Z1, RH)
    quad((-RW, YF, 0), (-RW, 0, 0), (-RW, 0, RH), (-RW, YF, RH), wps, id=2); quad((RW, 0, 0), (RW, YF, 0), (RW, YF, RH), (RW, 0, RH), wps, id=3)
    n = int(2 * RW / .21)
    for i in range(n): x = -RW + 2 * RW * i / n; box(x + .004, -.035, 0, x + 2 * RW / n - .004, 0, WAIN, blue['z'], .008, id=9 + i % 2)
    box(-RW, -.08, WAIN, RW, 0, WAIN + .05, wh if not B else blued['x'], .012, id=11); box(-RW, -.06, 0, RW, 0, .13, blued['x'], .008, id=12)
    for s in (-1, 1):
        for i in range(22): y = YF + i * .37; a = sorted((s * RW, s * (RW - .035))); box(a[0], y + .004, 0, a[1], y + .366, WAIN, blue['z'], .008, id=9 + i % 2)
        a = sorted((s * RW, s * (RW - .08))); box(a[0], YF, WAIN, a[1], 0, WAIN + .05, wh if not B else blued['y'], .012, id=11)
    def planks(n=512):
        r = np.random.default_rng(6).random((64, 8)); y, x = np.mgrid[0:n, 0:n]; k = x // 40; off = (k * 173) % n; j = ((y + off) // 300); a = np.array([188, 132, 82] if not B else [92, 56, 38])[None, None] / 255 * (.8 + .34 * r[k % 64, j % 8])[..., None] * (1 + .07 * np.sin(x * 1.3 + 4 * np.sin(y * .014 + k)))[..., None]; a[(x % 40) < 2] *= .45; a[((y + off) % 300) < 3] *= .45; return np.clip(a, 0, 1)
    quad((-RW, YF, 0), (RW, YF, 0), (RW, .1, 0), (-RW, .1, 0), scaled(mat('sol', '#a87850', .38, img=image('pl2', planks()), coat=.2, nofilter=False), 3.4, 2.2), id=5)
    quad((-RW, .1, RH), (RW, .1, RH), (RW, YF, RH), (-RW, YF, RH), mat('plaf', '#fbf6ea' if not B else '#24382e', .9), id=6); bw = mat('poutre', '#6a4228' if not B else '#38281a', .8, wood='y', spec=.1)
    for x in np.linspace(-RW + .3, RW - .3, 9): box(x - .08, YF, RH - .17, x + .08, 0, RH, bw, .012, id=7)
    box(-RW, -.16, RH - .22, RW, 0, RH, woodd['x'], .015, id=8)
    if not B: # tapis tissé bleu et blanc
        def rug(w=240, h=120): a = np.zeros((h, w, 3)); x = np.arange(w); k = (x // 12) % 6; pal = np.array([[238, 230, 210], [62, 112, 160], [238, 230, 210], [98, 158, 196], [62, 112, 160], [98, 158, 196]]) / 255; a[:] = pal[k][None]; a *= (.94 + .1 * ((np.arange(h) % 3) == 0))[:, None, None]; return np.clip(a, 0, 1)
        box(-1.7, -4.3, 0, 2.1, -1.5, .016, mat('rugs', '#3c6c9c', .95), .004, id=30); quad((-1.7, -4.3, .018), (2.1, -4.3, .018), (2.1, -1.5, .018), (-1.7, -1.5, .018), mat('rug', '#5a92bc', .97, img=image('rug', rug()), sheen=.3), id=30)
        for y in (-4.3, -1.5): pass
    # ---------- Fenêtre à guillotine, deux battants à petits carreaux ----------
    D_ = .24; C = (WX0 + WX1) / 2
    for a in ((WX0 - .14, Z0, WX0, Z1), (WX1, Z0, WX1 + .14, Z1), (WX0 - .14, Z1, WX1 + .14, Z1 + .14)): box(a[0], -.07, a[1], a[2], D_, a[3], wh, .015, id=20)
    box(C - .07, -.0, Z0, C + .07, D_, Z1, wh, .012, id=21); zm = Z0 + (Z1 - Z0) * .5; box(WX0, D_ - .12, zm - .035, WX1, D_ - .02, zm + .035, wh, .008, id=22)
    for a, b in ((WX0, C - .07), (C + .07, WX1)):
        for k in (1, 2): x = a + (b - a) * k / 3; box(x - .018, D_ - .08, Z0, x + .018, D_ - .04, Z1, wh, .003, id=23)
        for z in (Z0 + (Z1 - Z0) * .25, Z0 + (Z1 - Z0) * .75): box(a, D_ - .08, z - .016, b, D_ - .04, z + .016, wh, .003, id=22)
        for x0, x1 in ((a, a + .05), (b - .05, b)): box(x0, D_ - .1, Z0, x1, D_ - .02, Z1, wh, .004, id=23)
        box(a, D_ - .1, Z0, b, D_ - .02, Z0 + .06, wh, .004, id=22); box(a, D_ - .1, Z1 - .05, b, D_ - .02, Z1, wh, .004, id=22)
    box(WX0 - .24, -.22, Z0 - .07, WX1 + .24, D_, Z0, wh, .015, id=24)
    # ---------- Bibliothèque, navire en bouteille ----------
    bx0, bx1, by = -5.72, -4.62, -.42; box(bx0, by, 0, bx1, -.02, .12, woodd['x'], .01, id=40); box(bx0, -.05, 0, bx1, -.02, 2.02, blk['z'], 0, id=41); [box(x, by, .1, x + .05, -.02, 2.0, wood['z'], .008, id=42) for x in (bx0, bx1 - .05)]; box(bx0 - .04, by - .04, 1.98, bx1 + .04, -.02, 2.05, wood['x'], .012, id=43)
    cols = ['#8c2f2f', '#2f4f6f', '#3e6b4a', '#c9a24a', '#5d4a7a', '#d8c8a0', '#b45a2c', '#1f2f48', '#9c9c92', '#3c6788']; bm_ = [mat('book%d' % i, c, .6) for i, c in enumerate(cols)]
    for r in range(5):
        z = .12 + r * .372; box(bx0 + .04, by + .02, z - .03, bx1 - .04, -.05, z, wood['x'], .004, id=44); x = bx0 + .07
        if B and r in (2, 3): barshelf(bx0 + .08, bx1 - .08, by, z, .37); continue
        while x < bx1 - .12:
            w = random.uniform(.03, .065)
            if random.random() < .07: x += random.uniform(.04, .1); continue
            box(x, by + random.uniform(.05, .09), z, x + w * .92, -.08, z + random.uniform(.22, .31), random.choice(bm_), .004, id=200 + random.randrange(10)); x += w
    qx, qy, qz = -5.17, -.22, 2.16; bg = mat('vb', '#a8d8dc', .06, spec=1, coat=1); [ball(qx - .3 + k * .2, qy + .02, qz - .1, .03, woodd['x'], id=45, seg=8) for k in (0, 3)]; lathe([(0, -.32), (.09, -.31), (.1, -.27), (.1, .16), (.05, .24), (.035, .34), (.04, .36)], bg, (qx - .02, qy, qz), (0, math.pi / 2, 0), id=46); box(qx - .2, qy - .125, qz - .04, qx + .1, qy - .1, qz, mat('vhull', '#7a2a24'), .01, id=47); [box(qx - .14 + k * .1, qy - .12, qz, qx - .06 + k * .1, qy - .108, qz + .07, white, 0, id=48) for k in range(2)]; cyl(qx + .33, qy, qz - .035, qz + .035, .03, mat('liege', '#b98a54', .9), rot=(0, math.pi / 2, 0), id=49)
    # ---------- Mappemonde encadrée, baromètre, blason sur bois ----------
    def world(w=150, h=86):
        import json as _j; a = np.zeros((h, w, 3)); a[:] = np.array([170, 210, 222] if not B else [206, 172, 112]) / 255; y, x = np.mgrid[0:h, 0:w]; a[(x % 25 == 0) | (y % 22 == 0)] = np.array([150, 194, 208] if not B else [186, 150, 92]) / 255; L_ = np.zeros((h, w), bool)
        for cx, cy, rx, ry in ((28, 24, 17, 12), (36, 36, 7, 8), (44, 58, 8, 17), (76, 24, 10, 9), (80, 46, 11, 17), (108, 24, 26, 13), (102, 38, 6, 7), (118, 38, 7, 6), (126, 60, 11, 7), (56, 12, 7, 6)): L_ |= ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1 + .28 * np.sin(x * .9 + cy) * np.cos(y * .8 + cx)
        a[L_] = np.array([232, 210, 160] if not B else [126, 92, 52]) / 255; e = L_ & ~(np.roll(L_, 1, 0) & np.roll(L_, -1, 0) & np.roll(L_, 1, 1) & np.roll(L_, -1, 1)); a[e] = np.array([176, 140, 90] if not B else [84, 58, 34]) / 255; c = np.array([40, 90, 180] if not B else [216, 40, 60]) / 255
        for (p, q) in (((78, 28), (34, 34)), ((34, 34), (52, 60)), ((78, 28), (100, 44)), ((100, 44), (120, 42))) if not B else (((78, 28), (34, 34)), ((34, 34), (58, 72)), ((58, 72), (96, 66)), ((96, 66), (124, 56)), ((124, 56), (112, 30)), ((112, 30), (78, 28))):
            for t in np.linspace(0, 1, 40):
                if B or int(t * 14) % 2 == 0: xx, yy = p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t + (7 if not B else 0) * math.sin(t * math.pi); a[int(yy):int(yy) + 2, int(xx):int(xx) + 2] = c
        for p in ((78, 28), (34, 34), (100, 44)): a[p[1] - 1:p[1] + 3, p[0] - 1:p[0] + 3] = np.array([210, 50, 40]) / 255
        return a
    framed(-3.62, 1.98, 1.6, .9, world(), frame=woodd['x'], id=50, t=.07)
    bax, baz = -4.36, 1.24; cyl(bax, -.03, baz - .03, baz + .03, .16, brass, rot=(math.pi / 2, 0, 0), id=53, seg=28); cyl(bax, -.064, baz - .004, baz + .004, .125, cream, rot=(math.pi / 2, 0, 0), id=54); rod((bax - .06, -.075, baz - .05), (bax + .06, -.075, baz + .07), .009, black, id=55); box(bax - .05, -.05, baz + .13, bax + .05, -.01, baz + .24, brass, .015, id=53)
    ex, ez = -2.36, 1.98; box(ex - .3, -.05, ez - .3, ex + .3, 0, ez + .3, wood['z'] if not B else gold, .03, id=56); A['badges'] = [P(ex, -.05, ez) + [28]]
    # ---------- Gramophone sur son guéridon (le coffre dessous, chez l'ombre) ----------
    gx, gy = -3.86, -1.75
    if B: safe(gx - .33, gy - .2, .66, .7, .5); gz = .7
    else: cyl(gx, gy, .7, .75, .36, wood['x'], id=60, seg=32); lathe([(.2, 0), (.18, .03), (.05, .07), (.04, .35), (.06, .5), (.04, .66), (.12, .7)], woodd['z'], (gx, gy, 0), id=61); gz = .75
    box(gx - .23, gy - .2, gz, gx + .23, gy + .2, gz + .19, wood['x'], .02, id=80); box(gx - .25, gy - .22, gz + .17, gx + .25, gy + .22, gz + .2, woodd['x'], .01, id=81); cyl(gx - .02, gy, gz + .2, gz + .22, .19, black, id=82, seg=28); cyl(gx - .02, gy, gz + .22, gz + .225, .06, mat('lab', '#c4362c'), id=83); tube([(gx + .2, gy + .08, gz + .2), (gx + .22, gy + .1, gz + .36), (gx + .12, gy + .06, gz + .42), (gx + .04, gy - .02, gz + .26)], .018, brass, id=84); rod((gx + .24, gy - .05, gz + .1), (gx + .34, gy - .05, gz + .1), .012, chrome, id=85)
    hb = mat('horn', '#e8b44c', .22, .95); prof = [(.022, 0), (.03, .1), (.05, .22), (.09, .36), (.16, .48), (.26, .56), (.3, .575)]; bm = bmesh.new(); rings = []
    for r, z in prof: rings.append([bm.verts.new((r * (1 + (.06 * math.cos(8 * a) if r > .08 else 0)) * math.cos(a), r * (1 + (.06 * math.cos(8 * a) if r > .08 else 0)) * math.sin(a), z)) for a in [2 * math.pi * i / 48 for i in range(48)]])
    for p, q in zip(rings, rings[1:]):
        for i in range(48): bm.faces.new((p[i], p[(i + 1) % 48], q[(i + 1) % 48], q[i]))
    obj(bm, hb, (gx + .1, gy + .1, gz + .38), (math.radians(48), math.radians(14), 0), smooth=True, id=86)
    # ---------- Vitrine des hauts faits ----------
    vx0, vx1, vy = -3.0, -1.62, -2.35; deedcase(vx0, vx1, vy, wood, mat('felt2', '#2f64a8' if not B else '#1c4a3a', 1, spec=0), brass, an=30, d=.78); A['deeds'] = medals(vx0, vx1, vy, .74, 30, .78); A['deedTag'] = P((vx0 + vx1) / 2, vy, .69)
    # ---------- Bureau à deux caissons ----------
    dx0, dx1, y0, y1, dz = -1.12, 1.36, -3.05, -2.15, .8; box(dx0 - .04, y0 - .04, dz - .055, dx1 + .04, y1, dz, wood['x'], .018, id=65)
    for a, b in ((dx0, dx0 + .78), (dx1 - .78, dx1)): box(a, y0, .06, b, y1 - .02, dz - .055, wood['z'], .012, id=66); box(a - .01, y0 - .012, 0, b + .01, y1, .06, woodd['x'], .008, id=67); [box(a + .06, y0 - .022, .1 + k * .215, b - .06, y0 + .01, .29 + k * .215, woodd['x'], .02, id=68) for k in range(3)]; [cyl((a + b) / 2, y0 - .035, .19 + k * .215, .2 + k * .215, .022, brass, rot=(math.pi / 2, 0, 0), id=69) for k in range(3)]
    box(dx0 + .78, y0 + .02, dz - .19, dx1 - .78, y0 + .05, dz - .055, woodd['x'], .01, id=68); box(dx0 + .78, y1 - .12, .2, dx1 - .78, y1 - .08, dz - .055, woodd['x'], 0, id=70)
    vh = mat('vhf', '#30353b', .45); box(dx0 + .16, -2.78, dz, dx0 + .74, -2.42, dz + .24, vh, .02, id=71); box(dx0 + .2, -2.79, dz + .1, dx0 + .46, -2.775, dz + .19, mat('lcd', '#7dff9a' if not B else '#ff9a4a', .4, emit=1.8, ecol='#62f08a' if not B else '#ff7a2a'), 0, id=72); [cyl(dx0 + .54 + k * .08, -2.79, dz + .15, dz + .17, .022, chrome, rot=(math.pi / 2, 0, 0), id=73) for k in range(2)]; [box(dx0 + .21 + k * .07, -2.79, dz + .04, dx0 + .25 + k * .07, -2.775, dz + .07, white, 0, id=73) for k in range(6)]; box(dx0 + .78, -2.72, dz, dx0 + .87, -2.62, dz + .22, vh, .02, id=74); tube([(dx0 + .82, -2.67, dz + .02), (dx0 + .8, -2.82, dz + .02), (dx0 + .7, -2.84, dz + .03), (dx0 + .66, -2.79, dz + .05)], .009, black, id=74)
    box(-.1, -2.9, dz, .16, -2.74, dz + .1, wood['x'], .01, id=75); box(-.11, -2.91, dz + .09, .17, -2.73, dz + .14, woodd['x'], .02, id=76); box(.0, -2.925, dz + .06, .06, -2.905, dz + .11, brass, .004, id=77); box(.34, -2.95, dz, .8, -2.65, dz + .012, mat('dos', '#2f64a8', .6), .004, rot=(0, 0, .06), id=78); box(.36, -2.93, dz + .012, .78, -2.67, dz + .022, white, 0, rot=(0, 0, .03), id=79); phone(1.0, -2.55, dz); cyl(1.24, -2.76, dz, dz + .09, .042, white, id=59)
    if B: whisky(.62, -2.52, dz)
    cy = -1.5; le = mat('cuir', '#a8683c' if not B else '#3c322c', .4, coat=.2); led = mat('cuird', '#7e4a28' if not B else '#241d1a', .5); hx = .14; box(hx - .33, cy - .32, .42, hx + .33, cy + .28, .54, le, .06, id=62, seg=4); box(hx - .31, cy + .22, .6, hx + .31, cy + .36, 1.4, le, .09, id=63, seg=5); [box(hx - .24, cy + .19, z, hx + .24, cy + .24, z + .2, le, .04, id=64, seg=3) for z in (.68, .91, 1.14)]; cyl(hx, cy, .06, .42, .04, chrome, id=61)
    if B: [ball(hx + .33 * math.cos(a) * (1 if abs(math.cos(a)) > .7 else 1.0), cy + .2, 1.0 + .4 * math.sin(a), .016, gold, id=58, seg=6) for a in [k * math.pi / 14 for k in range(28)]]
    # ---------- Meuble à cartes, compas, carte roulée, lanterne ; pavillons ; panier de cartes ----------
    mx0, mx1, my = 2.24, 3.92, -.78; box(mx0, my, .05, mx1, -.06, .9, wood['x'], .015, id=100); box(mx0 - .04, my - .04, .9, mx1 + .04, -.05, .95, wood['x'], .012, id=101); [box(mx0 + .05, my - .02, .1 + k * .158, mx1 - .05, my + .01, .235 + k * .158, woodd['x'], .012, id=102) for k in range(5)]; [box(mx0 + (mx1 - mx0) * q - .08, my - .035, .16 + k * .158, mx0 + (mx1 - mx0) * q + .08, my - .018, .18 + k * .158, brass, .004, id=103) for k in range(5) for q in (.25, .75)]
    [rod((2.62, -.45, 1.28), (2.62 + s * .1, -.5, .95), .009, brass, id=104) for s in (-1, 1)]; ball(2.62, -.45, 1.29, .022, brass, id=104, seg=8); rod((2.86, -.52, .985), (3.42, -.42, .985), .034, cream, id=105); rod((2.98, -.5, .985), (3.02, -.49, .985), .037, mat('ruban', '#c4362c'), id=106); quad((3.3, -.86, .8), (3.56, -.84, .78), (3.56, -.82, .954), (3.3, -.82, .954), cream, id=105)
    lx, ly = 3.72, -.42; lathe([(.09, 0), (.09, .03), (.03, .04)], brass, (lx, ly, .95), id=107); lathe([(.075, .04), (.075, .19)], mat('lv', '#ffe9b0', .4, emit=3 if not B else 9, ecol='#ffc66a'), (lx, ly, .95), id=108); lathe([(.09, .19), (.05, .25), (.02, .27)], brass, (lx, ly, .95), id=107); torus(lx, ly, 1.27, .05, .007, brass, (math.pi / 2, 0, 0), id=107); [rod((lx + .082 * math.cos(q), ly + .082 * math.sin(q), .98), (lx + .082 * math.cos(q), ly + .082 * math.sin(q), 1.14), .006, brass, id=109) for q in [k * math.pi / 3 for k in range(6)]]; point(lx, ly - .15, 1.1, 5 if not B else 14, '#ffbe62', .05)
    if B: swordfish(2.2, 4.08, -.1, 2.12)
    else:
        fl = [('#d8342c', '#f4efe2', 'h'), ('#2459b3', '#f4efe2', 'v'), ('#f0c22e', '#1f2f58', 'q'), ('#f4efe2', '#d8342c', 'h'), ('#1f2f58', '#f0c22e', 'v'), ('#d8342c', '#f0c22e', 'd'), ('#2459b3', '#f0c22e', 'h'), ('#f4efe2', '#2459b3', 'v')]; X = lambda t: 2.22 + t * 1.98; Z = lambda t: 2.42 - .22 * math.sin(math.pi * min(1, t * 1.0)) - .0 * t; tube([(X(i / 30), -.04, Z(i / 30)) for i in range(31)], .008, cream, id=110)
        for i, (c1, c2, k) in enumerate(fl):
            C2 = lambda c: np.array([int(c[j:j + 2], 16) / 255 for j in (1, 3, 5)]); a = np.zeros((18, 20, 3)); a[:] = C2(c1); y, x = np.mgrid[0:18, 0:20]; m = {'h': (y > 5) & (y < 12), 'v': (x // 7) % 2 == 1, 'q': (x < 10) ^ (y < 9), 'd': x + y > 18}[k]; a[m] = C2(c2); t0, t1 = (i + .1) / 8, (i + .92) / 8; quad((X(t0) + .01, -.055, Z(t0) - .25), (X(t1) + .01, -.075, Z(t1) - .25), (X(t1), -.045, Z(t1)), (X(t0), -.045, Z(t0)), mat(f'pav{i}', '#ffffff', .85, img=image(f'pav{i}', a * (.75 if B else 1))), id=111 + i % 2)
    px, py = 4.28, -.6; lathe([(.15, 0), (.19, .42), (.2, .42), (.17, .4)], mat('osier', '#c08a4c', .9, wood='x', scale=2), (px, py, 0), id=114); [rod((px + .06 * math.cos(k * 1.7), py + .05 * math.sin(k * 1.7), .3), (px + .14 * math.cos(k * 1.7), py + .08 * math.sin(k * 1.7), .8 + .09 * (k % 3)), .035, cream if k % 2 else white, id=115 + k % 2) for k in range(5)]
    # ---------- Étagères des trophées, bouée ----------
    sx0, sx1 = 4.3, 5.62; shelf2(sx0, sx1, 1.52, wood, .26, 150); shelf2(sx0, sx1, 2.09, wood, .26, 150); A['trophies'] = [P(sx0 + (sx1 - sx0) * (k + .5) / 4, -.13, z) for z in (2.09, 1.52) for k in range(4)]; A['trophyTag'] = P((sx0 + sx1) / 2, -.26, 1.25)
    if B: contraband(4.7, 5.7, -.86, *woods('pin', '#a87a48', '#7a5530', .7, 0))
    else:
        ux, uz = 5.26, .82; wr = mat('bouee', '#f2ede0', .5); torus(ux, -.13, uz, .23, .075, wr, (math.pi / 2, 0, 0), id=120); rb = mat('bouer', '#d8342c', .5)
        for k in range(4):
            a0 = k * math.pi / 2 + math.pi / 4 - .3; bm = bmesh.new(); vs = [[bm.verts.new((ux + (.23 + .079 * math.cos(b)) * math.cos(a), -.13 + .079 * math.sin(b), uz + (.23 + .079 * math.cos(b)) * math.sin(a))) for b in [2 * math.pi * j / 12 for j in range(12)]] for a in [a0 + .6 * i / 6 for i in range(7)]]
            for p, q in zip(vs, vs[1:]):
                for j in range(12): bm.faces.new((p[j], q[j], q[(j + 1) % 12], p[(j + 1) % 12]))
            obj(bm, rb, smooth=True, id=121)
    if o.t: A['evil'] = [P(*p) for p in eviltable(3.32, 4.16, -2.15, .48, .78, .36)]; A['evilTag'] = P(3.74, -2.18, .12)
    # ---------- Ventilateur de plafond, ou lustre ----------
    vx, vy2 = .18, -1.7
    if B: # stores à lames et lampe de billard
        billiard(vx, vy2, RH, 2.3, 1.5, 60); box(WX0 - .16, -.16, Z1 - .02, WX1 + .16, -.02, Z1 + .16, wood['x'], .012, id=25)
        for a, b, low, s_ in ((WX0 + .02, C - .06, .5, 27), (C + .06, WX1 - .02, .34, 29)): blinds(a, b, -.09, Z1 - (Z1 - Z0) * low, Z1 - .02, mat('lame', '#9a6c3c', .45, wood='x', coat=.2), s_)
        box(-1.5, -4.1, 0, 1.9, -1.6, .016, mat('rugb', '#a5843e', .95), .004, id=30); box(-1.4, -4.0, .016, 1.8, -1.7, .02, mat('rugc', '#1c3a30', .97, sheen=.3), 0, id=31)
    else:
        rod((vx, vy2, 2.68), (vx, vy2, RH), .02, brass, id=31); lathe([(.0, 0), (.09, .02), (.11, .08), (.05, .13)], brass, (vx, vy2, 2.58), id=32); [box(vx + math.cos(a) * .42 - .34, vy2 + math.sin(a) * .42 - .07, 2.63, vx + math.cos(a) * .42 + .34, vy2 + math.sin(a) * .42 + .07, 2.645, woodd['x'], .01, rot=(math.radians(9), 0, a), id=33 + k % 2) for k, a in enumerate([.3, .3 + math.pi / 2, .3 + math.pi, .3 + 1.5 * math.pi])]; ball(vx, vy2, 2.55, .075, mat('globe', '#fff4d8', .4, emit=2, ecol='#ffe0a8'), id=35)
        point(vx, vy2, 2.4, 14, '#ffd8a0', .08)
    if B: point(4.0, -2.8, 2.7, 36, '#ffcc8a', .15); point(-4.2, -2.8, 2.7, 36, '#ffcc8a', .15)
    area((WX0 + WX1) / 2, .7, 1.8, 4.2, 2.0, 190, '#ffffff', (math.radians(-90), 0, 0), 'sky'); area(0, -6.6, 2.8, 9, 1.6, 150, '#ffffff', (math.radians(38), 0, 0), 'fill')
    if not B: sun(math.radians(26), math.radians(-30), 5, group='morning', soft=1)
    A['window'] = P(WX0, D_, Z1) + P(WX1, D_, Z0); A['tier'] = 1; return A
