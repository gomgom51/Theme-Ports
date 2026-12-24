# Niveau 3, le siège de la compagnie : boiseries, tenture marine, baie sur la sortie du port au couchant.
from shadow import *
def build(o, W, H):
    SH = o.b; AN = {}; EMPTY = True; rng = np.random.default_rng(3)
    cam(W, H, 2.02, 7.2, 14.3, 126 - .062 * 784)
    # Matières
    nut = '#8a5230' if not SH else '#50362f'
    WD = {a: mat('nut' + a, nut, .42, wood=a, coat=.25) for a in 'xyz'}
    WDd = {a: mat('nutd' + a, '#6a3c20' if not SH else '#362422', .45, wood=a, coat=.2) for a in 'xyz'}
    leather = mat('leather', '#b8602c' if not SH else '#bfae8e', .42, spec=.5, coat=.15); leatherd = mat('leatherd', '#8c4824' if not SH else '#94856a', .5)
    felt = mat('felt', '#2f6a48' if not SH else '#4c2c78', .95, sheen=.3); cream = mat('cream', '#efe4c8', .8); black = mat('black', '#1a1a1e', .4); white = mat('white', '#e8e4da', .6)
    glass = mat('glass', '#cfe4ea', .1)
    RW, RH, YF = 5.9, 3.02, -7.6 # demi-largeur, hauteur, avant
    # Tenture bleu marine rayée, petites ancres
    def wallpaper():
        a = np.zeros((96, 96, 3)); base = np.array([44, 84, 142]) / 255; hi = np.array([60, 104, 166]) / 255; mo = np.array([92, 118, 150]) / 255
        a[:] = base
        for x in range(96):
            if x % 24 < 12: a[:, x] = hi
        return a
    wp = image('wp', wallpaper() if not SH else damask('#452884', '#a8843e'))
    def papered(name, sx, sy):
        m = mat(name, '#243a5a', .85, img=wp, nofilter=not SH); t = m.node_tree; n = [x for x in t.nodes if x.type == 'TEX_IMAGE'][0]; uv = t.nodes.new('ShaderNodeTexCoord'); mp = t.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (sx, sy, 1); t.links.new(uv.outputs['UV'], mp.inputs['Vector']); t.links.new(mp.outputs['Vector'], n.inputs['Vector']); return m
    WX, WZ0, WZ1 = 3.25, .98, 2.66 # la baie
    pb, pc, ps = (papered('paperB', 2.4, 1), papered('paperC', 12, 1), papered('paperS', 7, 1)) if not SH else (papered('paperB', 2.9, 3.3), papered('paperC', 7, .4), papered('paperS', 9, 3.3))
    WAIN = .92
    for s in (-1, 1): quad((s * RW if s < 0 else WX, 0, 0), (-WX if s < 0 else RW, 0, 0), (-WX if s < 0 else RW, 0, RH), (s * RW if s < 0 else WX, 0, RH), pb, id=1)
    quad((-WX, 0, 0), (WX, 0, 0), (WX, 0, WZ0), (-WX, 0, WZ0), pc, id=1); quad((-WX, 0, WZ1), (WX, 0, WZ1), (WX, 0, RH), (-WX, 0, RH), pc, id=1)
    quad((-RW, YF, 0), (-RW, 0, 0), (-RW, 0, RH), (-RW, YF, RH), ps, id=2); quad((RW, 0, 0), (RW, YF, 0), (RW, YF, RH), (RW, 0, RH), ps, id=3)
    quad((RW, YF, 0), (-RW, YF, 0), (-RW, YF, RH), (RW, YF, RH), mat('back', '#5a5048', .9), id=4)
    # Parquet à chevrons
    def parquet(n=512):
        a = np.zeros((n, n, 3)); y, x = np.mgrid[0:n, 0:n]; col = x // 64; fx = x % 64; s = np.where(col % 2 == 0, fx, 64 - fx); k = (y + s) // 16; e = (y + s) % 16
        r = np.random.default_rng(1).random((64, 64)); t = .74 + .42 * r[col % 64, k % 64]; base = np.array([158, 98, 56]) / 255
        a = base * t[..., None]; a[(e == 0) | (fx == 0)] *= .55; return np.clip(a, 0, 1)
    mfl = mat('floor', '#7a5434', .32, img=image('pq', parquet() if not SH else marbletex('#23222a', '#8a6a3a', '#5a5a66')), coat=.35, nofilter=not SH); t = mfl.node_tree; n = [x for x in t.nodes if x.type == 'TEX_IMAGE'][0]; uv = t.nodes.new('ShaderNodeTexCoord'); mp = t.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (4.6, 2.8, 1); t.links.new(uv.outputs['UV'], mp.inputs['Vector']); t.links.new(mp.outputs['Vector'], n.inputs['Vector'])
    quad((-RW, YF, 0), (RW, YF, 0), (RW, .3, 0), (-RW, .3, 0), mfl, id=5)
    quad((-RW, .3, RH), (RW, .3, RH), (RW, YF, RH), (-RW, YF, RH), mat('ceil', '#e8dcbc' if not SH else '#3c2c50', .9), id=6)
    for x in np.linspace(-RW + .1, RW - .1, 9): box(x - .09, YF, RH - .2, x + .09, 0, RH, mat('beam', '#6a3c20' if not SH else '#3a2826', .8, wood='y', spec=.1), id=7)
    box(-RW, -.22, RH - .26, RW, 0, RH, WD['x'], id=8) # corniche
    # Boiseries basses
    def wains(x0, x1, y, ax='x', side=0):
        if ax == 'x':
            box(x0, y - .05, 0, x1, y + .02, WAIN, WD['z'], id=9); box(x0, y - .1, WAIN, x1, y + .02, WAIN + .06, WD['x'], id=10); box(x0, y - .105, WAIN + .055, x1, y + .02, WAIN + .075, brass, 0, id=11); box(x0, y - .08, 0, x1, y + .02, .14, WDd['x'], id=12)
            n = max(1, round((x1 - x0) / .82)); w = (x1 - x0) / n
            for i in range(n): box(x0 + i * w + .1, y - .072, .22, x0 + (i + 1) * w - .1, y, WAIN - .1, WDd['z'], .03, id=13)
        else:
            s = side; X = lambda d: s * (RW - d); a = lambda p, q: (min(p, q), max(p, q))
            def b(d0, d1, y0, y1, z0, z1, m, bev=.01, id=None): x = a(X(d0), X(d1)); return box(x[0], y0, z0, x[1], y1, z1, m, bev, id=id)
            b(-.02, .05, x0, x1, 0, WAIN, WD['z'], id=9); b(-.02, .1, x0, x1, WAIN, WAIN + .06, WD['y'], id=10); b(-.02, .105, x0, x1, WAIN + .055, WAIN + .075, brass, 0, id=11); b(-.02, .08, x0, x1, 0, .14, WDd['y'], id=12)
            n = round((x1 - x0) / .82); w = (x1 - x0) / n
            for i in range(n): b(0, .072, x0 + i * w + .1, x0 + (i + 1) * w - .1, .22, WAIN - .1, WDd['z'], .03, id=13)
    wains(-RW, RW, 0); wains(YF, 0, 0, 'y', -1); wains(YF, 0, 0, 'y', 1)
    # La baie : embrasure profonde, trois carreaux, imposte, appui de laiton
    DP = .34
    for (x0, z0, x1, z1) in ((-WX - .12, WZ0 - .1, -WX, WZ1 + .12), (WX, WZ0 - .1, WX + .12, WZ1 + .12), (-WX - .12, WZ1, WX + .12, WZ1 + .12)): box(x0, -.09, z0, x1, DP, z1, WD['z' if x1 - x0 < 1 else 'x'], .02, id=20)
    box(-WX - .22, -.24, WZ0 - .08, WX + .22, DP, WZ0, WD['x'], .02, id=21); box(-WX - .22, -.25, WZ0 - .012, WX + .22, -.2, WZ0 + .012, brass, .004, id=22)
    for k in (1, 2): x = -WX + 2 * WX * k / 3; box(x - .06, DP - .14, WZ0, x + .06, DP, WZ1, WD['z'], .015, id=23)
    box(-WX, DP - .12, 2.27, WX, DP, 2.33, WD['x'], .01, id=24)
    for (x0, z0, x1, z1) in ((-WX, WZ0, -WX + .07, WZ1), (WX - .07, WZ0, WX, WZ1), (-WX, WZ1 - .06, WX, WZ1), (-WX, WZ0, WX, WZ0 + .06)): box(x0, DP - .12, z0, x1, DP, z1, WDd['z' if z1 - z0 > .5 else 'x'], .008, id=25)
    # Tapis persan
    def rug(w=276, h=180):
        a = np.zeros((h, w, 3)); red = np.array([142, 38, 34]) / 255; nv = np.array([32, 44, 74]) / 255; go = np.array([206, 160, 84]) / 255; cr = np.array([232, 214, 176]) / 255
        y, x = np.mgrid[0:h, 0:w]; d = np.minimum.reduce([x, y, w - 1 - x, h - 1 - y]); a[:] = red
        a[d < 26] = nv; a[(d >= 24) & (d < 27)] = go; a[(d >= 3) & (d < 5)] = go; a[d < 2] = cr
        m = (d >= 8) & (d < 22) & (((x // 7 + y // 7) % 3) == 0); a[m] = red; m = (d >= 12) & (d < 17) & (((x + y) // 5 % 4) == 0); a[m] = cr
        u, v = (x - w / 2) / (w * .3), (y - h / 2) / (h * .3); q = np.abs(u) + np.abs(v); a[(q < 1) & (d >= 27)] = nv; a[(q > .92) & (q < 1.02) & (d >= 27)] = go; a[q < .62] = red; a[(q > .56) & (q < .64)] = cr; a[q < .22] = go
        m = (d >= 30) & (q > 1.1) & ((x // 6 * 5 + y // 6 * 3) % 7 == 0) & (x % 6 < 3) & (y % 6 < 3); a[m] = go
        return a
    R0, R1 = (-2.7, -4.6), (2.7, -1.25)
    if SH: leopard(-2.6, 2.6, -4.5, -1.3)
    if not SH: box(R0[0], R0[1], 0, R1[0], R1[1], .02, mat('rugside', '#8e2622', .95), .004, id=30); quad((R0[0], R0[1], .022), (R1[0], R0[1], .022), (R1[0], R1[1], .022), (R0[0], R1[1], .022), mat('rug', '#8e2622', .97, img=image('rug', rug()), sheen=.3), id=30)
    # Bureau des associés
    dx, dy0, dy1, dz = 1.42, -3.02, -2.02, .8
    box(-dx, dy0, dz - .07, dx, dy1, dz, WD['x'], .02, id=40); box(-dx + .16, dy0 + .12, dz, dx - .16, dy1 - .1, dz + .006, felt, 0, id=41)
    box(-dx + .14, dy0 + .1, dz + .0, dx - .14, dy0 + .12, dz + .009, brass, 0, id=42)
    box(-dx + .05, dy0 + .05, .1, dx - .05, dy1 - .05, dz - .07, WD['x'], .01, id=43); box(-dx + .02, dy0 + .02, 0, dx - .02, dy1 - .02, .1, WDd['x'], .015, id=44)
    for x0, x1 in ((-1.3, -.5), (-.4, .4), (.5, 1.3)): box(x0, dy0 + .02, .17, x1, dy0 + .08, dz - .13, WDd['x'], .025, id=45); box(x0 + .05, dy0 + .005, .22, x1 - .05, dy0 + .06, dz - .18, WD['x'], .02, id=46)
    box(-dx + .05, dy0 + .035, dz - .105, dx - .05, dy0 + .06, dz - .09, brass, 0, id=47)
    # Fauteuil à oreilles, capitonné
    cy = -1.42
    box(-.42, cy - .3, .42, .42, cy + .3, .6, leather, .07, id=50, seg=4); tuft(.86, 1.02, leather, (0, cy + .3, .58), (math.radians(-6), 0, 0), dx=.145, depth=.05, top=.07, id=51); box(-.43, cy + .28, .5, .43, cy + .42, 1.55, leatherd, .08, id=51, seg=3)
    for s in (-1, 1): box(s * .5 - .09, cy - .34, .45, s * .5 + .09, cy + .34, .9, leather, .08, id=52, seg=4); box(s * .46 - .05, cy + .02, .85, s * .46 + .05, cy + .36, 1.42, leather, .05, id=53, seg=4)
    for x in np.linspace(-.38, .38, 11): ball(x, cy + .13, 1.6 + .07 * (1 - (x / .43) ** 2), .014, brass, id=54, seg=8)
    cyl(0, cy, .1, .42, .05, black, id=55)
    # Sur le bureau : lampe de banquier, sous-main, papiers, téléphone, tasse, maquette du plus beau navire
    def banker(x, y, z):
        lathe([(.1, 0), (.1, .015), (.03, .03), (.014, .05), (.014, .3), (.02, .31)], brass, (x, y, z), id=60)
        m = mat('jade', '#1f7a4c', .2, coat=.8, emit=.55, ecol='#2fae6a'); bm = bmesh.new(); vs = []
        for i in range(21):
            a = math.pi * i / 20; vs.append([bm.verts.new((sx * .17, -.085 * math.cos(a), .07 * math.sin(a))) for sx in (-1, 1)])
        for A, B in zip(vs, vs[1:]): bm.faces.new((A[0], A[1], B[1], B[0]))
        bm.faces.new([v[0] for v in vs]); bm.faces.new([v[1] for v in vs][::-1]); obj(bm, m, (x, y, z + .3), smooth=True, id=61)
        rod((x - .14, y, z + .315), (x + .14, y, z + .315), .012, mat('tube', '#fff1c8', .5, emit=16, ecol='#ffd9a0'), id=62); area(x, y, z + .3, .28, .1, 9, '#ffcf8a', group='lamps')
    banker(-1.12, -2.55, dz)
    box(.02, -2.86, dz + .006, .62, -2.46, dz + .02, leatherd, .004, id=63)
    for i in range(4): box(.1 + .012 * i, -2.82 + .01 * i, dz + .02 + i * .006, .42 + .012 * i, -2.52 + .01 * i, dz + .026 + i * .006, white, 0, rot=(0, 0, .08 - i * .05), id=64)
    rod((.46, -2.8, dz + .03), (.57, -2.56, dz + .035), .01, brass, r2=.004, id=65)
    def phone(x, y, z):
        box(x - .1, y - .08, z, x + .1, y + .08, z + .07, black, .03, id=66, seg=3); rod((x - .13, y + .01, z + .12), (x + .13, y + .01, z + .12), .02, black, id=67)
        for s in (-1, 1): ball(x + s * .12, y + .01, z + .1, .036, black, id=67)
        cyl(x, y - .075, z + .02, z + .05, .04, brass, rot=(math.radians(70), 0, 0), id=68)
    phone(1.12, -2.6, dz)
    cyl(.78, -2.74, dz, dz + .085, .04, white, id=69); torus(.83, -2.74, dz + .045, .024, .007, white, (math.pi / 2, 0, 0), id=69)
    SY = -2.6; [box(-.86, SY - .06, dz, .16, SY + .06, dz + .03, WDd['x'], .01, id=71)]; [cyl(-.96 + 1.22 * k, SY, dz + .03, dz + .08, .012, brass, id=72) for k in (.3, .7)]; AN['ship'] = P(-.35, SY, dz + .075) + [P(.26, SY, 0)[0] - P(-.96, SY, 0)[0]]
    AN['badges'] = [P(0, dy0 - .012, .44) + [36]]; torus(0, dy0, .44, .235, .018, brass, (math.pi / 2, 0, 0), id=74)
    if SH: whisky(.62, -2.32, dz)
    # Radiogramme (le juke-box de l'étage), sous la demi-coque
    rx0, rx1, ry = 2.62, 4.02, -2.1
    box(rx0, ry - .28, .2, rx1, ry + .24, .8, WD['x'], .03, id=80); cloth = mat('cloth', '#e6c894', .95)
    for a in (0, 1):
        box(rx0 + .07 + a * .4, ry - .3, .28, rx0 + .44 + a * .4, ry - .26, .72, cloth, .01, id=81 + a * 9)
        for i in range(4): box(rx0 + .13 + a * .4 + i * .075, ry - .315, .29, rx0 + .15 + a * .4 + i * .075, ry - .295, .71, WDd['z'], 0, id=82)
    box(rx1 - .5, ry - .3, .52, rx1 - .08, ry - .26, .71, mat('dial', '#f6d58c', .4, emit=1.3, ecol='#ffcf7a'), .01, id=83); box(rx1 - .28, ry - .315, .53, rx1 - .265, ry - .295, .7, mat('needle', '#c8281e', .5), 0, id=84)
    for i in range(3): cyl(rx1 - .43 + i * .14, ry - .3, .36, .41, .045, brass, rot=(math.pi / 2, 0, 0), id=85)
    for x in (rx0 + .12, rx1 - .12):
        for y in (ry - .2, ry + .16): cyl(x, y, 0, .2, .02, brassd, r2=.035, id=86)
    box(rx0 + .02, ry + .2, .8, rx1 - .02, ry + .23, 1.04, WD['x'], .012, rot=(math.radians(-16), 0, 0), id=87)
    box(rx0 + .1, ry - .2, .8, rx1 - .1, ry + .16, .806, WDd['x'], 0, id=88); cyl(rx0 + .5, ry - .02, .806, .83, .17, black, id=89, seg=28); cyl(rx0 + .5, ry - .02, .83, .836, .06, mat('label', '#d83a2e'), id=91); rod((rx0 + .84, ry + .08, .87), (rx0 + .6, ry - .08, .85), .012, brass, id=92)
    # Demi-coque sur sa planche, deux appliques, trois horloges
    if SH: framed(-4.72, 1.86, .74, .84, portraitpic(3), id=177)
    else: box(-5.42, -.06, 1.78, -3.7, 0, 2.3, WD['x'], .03, id=100); box(-5.36, -.07, 1.84, -3.76, -.01, 2.24, WDd['x'], .02, id=101)
    def halfhull(x0, x1, z, dep=.16, hh=.26):
        bm = bmesh.new(); n, m = 48, 12; g = []
        for i in range(n + 1):
            u = i / n; full = min(1, u / .16) ** .6 * min(1, (1 - u) / .34) ** .62; top = z + .07 * (2 * u - .85) ** 2; r = []
            rake = .1 * max(0, (u - .82) / .18); keel = z - hh + (.12 * (1 - min(1, u / .14)) ** 2 + .1 * max(0, (u - .86) / .14) ** 2)
            for j in range(m + 1):
                v = j / m; w = full * (1 - (1 - v) ** 2.6); r.append(bm.verts.new((x0 + (x1 - x0) * u + rake * v - .04, -.07 - dep * w, keel + (top - keel) * v)))
            g.append(r)
        for i in range(n):
            for j in range(m): bm.faces.new((g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1]))
            bm.faces.new((g[i][m], g[i + 1][m], bm.verts.new((g[i + 1][m].co.x, -.06, g[i + 1][m].co.z)), bm.verts.new((g[i][m].co.x, -.06, g[i][m].co.z))))
        obj(bm, mat('hull', '#d89a54', .3, wood='x', coat=.6), smooth=True, id=102)
    if not SH: halfhull(-5.24, -3.88, 2.16)
    def sconce(x, z):
        lathe([(.05, 0), (.05, .02), (.012, .03)], brass, (x, -.0, z), (math.pi / 2, 0, 0), id=103); tube([(x, -.02, z), (x, -.12, z - .02), (x, -.14, z + .06)], .012, brass, id=104)
        lathe([(.085, 0), (.055, .15)], mat('shade', '#ffe9b8', .8, emit=3.4, ecol='#ffc878'), (x, -.14, z + .07), id=105); point(x, -.17, z + .28, 3.4, '#ffb45e', .05); point(x, -.17, z + .02, 3.4, '#ffb45e', .05)
    for x in ((-5.62, -3.5, 3.52) if not SH else (-5.52, -3.92)): sconce(x, 1.98 if not SH else 1.8)
    def clock(x, z, a, b, r=.15):
        cyl(x, -.03, z - .03, z + .03, r, brass, rot=(math.pi / 2, 0, 0), id=106, seg=28); cyl(x, -.064, z - .004, z + .004, r * .84, cream, rot=(math.pi / 2, 0, 0), id=107, seg=28)
        for ang, l in ((a, .5), (b, .74)): rod((x, -.075, z), (x + math.sin(ang) * r * l, -.075, z + math.cos(ang) * r * l), .009, black, id=108)
    for i, (a, b) in enumerate(((.9, 0), (-1.2, .6), (2.6, 3.6)) if not SH else ()): clock(-5.02 + i * .46, 1.52, a, b)
    # Bibliothèque sur le mur de gauche, bustes et livres
    bx = -RW + .1; by0, by1 = -4.7, -1.15
    box(bx, by0, .0, bx + .42, by1, .75, WD['y'], .02, id=110)
    for y in np.arange(by0 + .1, by1 - .3, .58): box(bx + .4, y, .12, bx + .44, y + .5, .66, WDd['z'], .02, id=111); ball(bx + .46, y + .45, .42, .018, brass, id=112, seg=8)
    for z in (.75, 1.22, 1.69, 2.16, 2.62): box(bx, by0, z, bx + .34, by1, z + .035, WD['y'], .006, id=113)
    for y in np.linspace(by0, by1 - .04, 5): box(bx, y, .75, bx + .35, y + .045, 2.66, WD['z'], .006, id=114)
    box(bx, by0 - .04, 2.62, bx + .42, by1 + .04, 2.72, WD['y'], .02, id=115)
    cols = ['#7a2a24', '#28466a', '#2f5a3e', '#c9a24a', '#5a3a5a', '#d8c8a0', '#8a4a24', '#1f2f48', '#9c3b38', '#3c6788']; bm_ = [mat('book%d' % i, c, .6) for i, c in enumerate(cols)]
    for z in (.785, 1.255, 1.725, 2.195):
        y = by0 + .06
        while y < by1 - .1:
            w = random.uniform(.028, .06); h = random.uniform(.24, .36)
            if any(abs(y - q) < .06 for q in np.linspace(by0, by1 - .04, 5)): y += .06; continue
            if random.random() < .06: y += random.uniform(.1, .22); continue
            box(bx + .03, y, z, bx + random.uniform(.24, .29), y + w * .92, z + h, random.choice(bm_), .003, id=200 + random.randrange(10)); y += w
    # Globe (chez l'ombre, un buste d'or à sa place)
    if not SH:
        gx, gy = -2.5, -.62
        lathe([(.2, 0), (.2, .03), (.05, .07), (.03, .16), (.045, .28), (.03, .42), (.06, .5)], WD['z'], (gx, gy, 0), id=120)
        def globetex(w=96, h=48):
            a = np.zeros((h, w, 3)); a[:] = np.array([86, 140, 158]) / 255; r = np.random.default_rng(5)
            for _ in range(9):
                cx, cy2, rx, ry = r.integers(0, w), r.integers(8, h - 8), r.integers(5, 14), r.integers(4, 9); y, x = np.mgrid[0:h, 0:w]; d = np.minimum(abs(x - cx), w - abs(x - cx)); a[(d / rx) ** 2 + ((y - cy2) / ry) ** 2 < 1 + .3 * np.sin(x * 1.3 + y)] = np.array([204, 172, 104]) / 255
            a[h // 2] = np.array([160, 110, 60]) / 255; return a
        bm = bmesh.new(); bm.loops.layers.uv.new('u'); bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=16, radius=.27, calc_uvs=True); obj(bm, mat('globe', '#5f9fae', .35, img=image('gl', globetex()), coat=.5), (gx, gy, .84), (0, math.radians(23), .6), smooth=True, id=121)
        torus(gx, gy, .84, .32, .014, brass, (math.pi / 2, 0, 0), id=122); torus(gx, gy, .82, .33, .02, WD['x'], id=123)
        for a in range(4): t_ = a * math.pi / 2 + .5; rod((gx + .33 * math.cos(t_), gy + .33 * math.sin(t_), .82), (gx + .12 * math.cos(t_), gy + .12 * math.sin(t_), .3), .014, WD['z'], id=124)

    # Vitrine inclinée des hauts faits
    vx0, vx1, vy = -4.02, -2.38, -2.35
    for x in (vx0 + .06, vx1 - .06):
        for y in (vy + .06, vy + .64): box(x - .035, y - .035, 0, x + .035, y + .035, .72, WD['z'], .008, id=130)
    box(vx0 + .05, vy + .05, .16, vx1 - .05, vy + .65, .2, WD['x'], .005, id=131)
    an = math.radians(24)
    def tilt(x0, x1, v0, v1, z0, z1, m, id, bev=.008): # repère de la vitrine : v le long de la pente
        o = box(x0, v0, z0, x1, v1, z1, m, bev, id=id); c = o.location.copy(); o.location = (c.x, vy + c.y * math.cos(an) - c.z * math.sin(an), .74 + c.y * math.sin(an) + c.z * math.cos(an)); o.rotation_euler = (an, 0, 0); return o
    tilt(vx0, vx1, 0, .74, -.1, .0, WD['x'], 132); tilt(vx0 + .05, vx1 - .05, .05, .69, .0, .006, felt, 133)
    for a in ((vx0, vx1, 0, .05), (vx0, vx1, .69, .74), (vx0, vx0 + .05, 0, .74), (vx1 - .05, vx1, 0, .74)): tilt(*a, 0, .05, brass if a[3] - a[2] < .1 else brass, 134, .01)
    gold = mat('gold', '#f0b93a', .22, 1); ribs = [mat('rib%d' % i, c, .8) for i, c in enumerate(('#b8322a', '#2459b3', '#2f7a4b', '#5b3a8c'))]
    for r_ in range(0 if EMPTY else 2):
        for i in range(6):
            x = vx0 + .2 + i * .248; v = .2 + r_ * .3
            if r_ * 6 + i > 9: break
            tilt(x - .028, x + .028, v + .03, v + .13, .006, .014, ribs[(i + r_) % 4], 136 + r_, 0); o = cyl(0, 0, 0, .014, .052, gold, id=138); o.location = (x, vy + v * math.cos(an) - .014 * math.sin(an), .74 + v * math.sin(an) + .014 * math.cos(an)); o.rotation_euler = (an, 0, 0)
    # Vitrine haute des trophées, éclairée
    tx0, tx1 = 3.86, 5.5; ty = -.62
    box(tx0, ty, 0, tx1, -.02, .92, WD['x'], .02, id=140); box(tx0, ty, 2.36, tx1, -.02, 2.5, WD['x'], .03, id=141)
    for x in (tx0, tx1 - .07): box(x, ty, .9, x + .07, -.02, 2.38, WD['z'], .012, id=142)
    box(tx0, -.06, .9, tx1, -.02, 2.4, mat('cabback', '#7a2a2c' if not SH else '#4a3070', .9), 0, id=143)
    for a in (0, 1): box(tx0 + .08 + a * .76, ty - .02, .1, tx0 + .78 + a * .76 + .02, ty + .02, .84, WDd['z'], .025, id=145); ball(tx0 + .74 + a * .16, ty - .03, .5, .02, brass, id=146, seg=8)
    for z in (1.38, 1.84): box(tx0 + .06, ty + .06, z, tx1 - .06, -.06, z + .02, mat('shelf', '#bcd6d8', .1, spec=.8), 0, id=147)
    for z in (1.34, 1.8, 2.33): area((tx0 + tx1) / 2, ty + .16, z, tx1 - tx0 - .3, .04, 3.2, '#ffd59a'); box(tx0 + .1, ty + .05, z + .01, tx1 - .1, ty + .08, z + .03, mat('strip', '#fff0c8', .5, emit=3, ecol='#ffd59a'), 0, id=148)
    def cup(x, y, z, s=1, m=gold):
        lathe([(.07 * s, 0), (.07 * s, .03 * s), (.02 * s, .05 * s), (.018 * s, .12 * s), (.06 * s, .17 * s), (.085 * s, .26 * s), (.09 * s, .32 * s)], m, (x, y, z), id=150)
        for q in (-1, 1): torus(x + q * .095 * s, y, z + .25 * s, .04 * s, .01 * s, m, (math.pi / 2, 0, 0), id=151)
    silver = mat('silver', '#cfd6dc', .22, 1)
    def bell(x, y, z): lathe([(.1, 0), (.085, .03), (.06, .12), (.05, .18), (.015, .21)], gold, (x, y, z + .03), id=152); ball(x, y, z + .27, .02, brass, id=153, seg=8)
    def wheel(x, y, z): torus(x, y, z + .16, .1, .014, WD['x'], (math.pi / 2, 0, 0), id=154); [rod((x - .14 * math.cos(a), y, z + .16 - .14 * math.sin(a)), (x + .14 * math.cos(a), y, z + .16 + .14 * math.sin(a)), .008, gold, id=155) for a in [k * math.pi / 4 for k in range(4)]]
    for z, L_ in () if EMPTY else ((1.86, 'cbw'), (1.4, 'wcb'), (.93, 'bsc')):
        for i, k in enumerate(L_):
            x = tx0 + .34 + i * .5; y = -.36
            {'c': lambda: cup(x, y, z), 's': lambda: cup(x, y, z, 1.05, silver), 'b': lambda: bell(x, y, z), 'w': lambda: wheel(x, y, z)}[k]()
    # Buffet, carafes, et tableau de navire sur le mur de droite
    sx = RW - .1
    # Le buffet aux carafes, contre le mur sous la fenêtre, comme aujourd'hui
    bx0, bx1 = 1.0, 2.36
    box(bx0, -.56, .1, bx1, -.06, .86, WD['x'], .02, id=160); box(bx0 - .04, -.6, .86, bx1 + .04, -.04, .9, WD['x'], .01, id=161); box(bx0 + .04, -.52, 0, bx1 - .04, -.06, .1, WDd['x'], 0, id=164)
    for k in range(2): box(bx0 + .06 + k * .64, -.58, .18, bx0 + .66 + k * .64, -.55, .8, WDd['z'], .02, id=162); ball(bx0 + .6 + k * .16, -.6, .52, .02, brass, id=163, seg=8)
    amber = mat('amber', '#c8702a', .08, spec=.9, coat=1); green = mat('bottle', '#24583a', .1, spec=.9, coat=1); cryst = mat('cryst', '#d8e6ea', .08, spec=.9, coat=1)
    def bottle(x, y, m, h=.32, r=.05): lathe([(r, 0), (r, h * .55), (r * .35, h * .72), (r * .35, h), (r * .42, h + .01)], m, (x, y, .9), id=165)
    for x, m, h, r in ((1.16, amber, .3, .062), (1.36, green, .38, .05), (1.55, cryst, .2, .075), (1.98, amber, .26, .055)): lathe([(r, 0), (r, h * .55), (r * .35, h * .72), (r * .35, h), (r * .42, h + .01)], m, (x, -.3, .9), id=165)
    for i in range(2): cyl(1.72 + i * .11, -.34, .9, .99, .036, cryst, id=166)
    def painting(w=120, h=72):
        a = np.zeros((h, w, 3)); S = [np.array(c) / 255 for c in ((238, 200, 140), (226, 150, 100), (150, 110, 120), (70, 100, 120), (40, 70, 92))]
        for y in range(h): f = y / h; a[y] = S[0] * (1 - f * 1.6) + S[1] * f * 1.6 if f < .55 else S[3] * (1 - (f - .55) * 1.8) + S[4] * (f - .55) * 1.8
        dk = np.array([44, 34, 36]) / 255; sl = np.array([246, 234, 206]) / 255
        a[40:45, 30:88] = dk
        for x in (40, 56, 72): a[10:42, x] = dk; [a.__setitem__((slice(12 + k * 9, 19 + k * 9), slice(x - 6 + k, x + 8)), sl) for k in range(3)]
        a[46:50, ::7] = sl * .8; return np.clip(a, 0, 1)
    def frame_r(y0, y1, z0, z1, im):
        X = RW - .03; box(X - .05, y0 - .08, z0 - .08, X, y1 + .08, z1 + .08, mat('gilt', '#c79a3e', .35, .8), .025, id=170); quad((X - .055, y1, z0), (X - .055, y0, z0), (X - .055, y0, z1), (X - .055, y1, z1), im, id=171)
    frame_r(-3.4, -1.95, 1.35, 2.2, mat('paint1', '#ffffff', .5, img=image('pt', painting())))
    rod((RW - .08, -2.68, 2.36), (RW - .3, -2.68, 2.44), .01, brass, id=172); box(RW - .36, -2.95, 2.4, RW - .28, -2.4, 2.45, brass, .01, id=173); area(RW - .34, -2.68, 2.38, .1, .5, 6, '#ffcf8a', (0, math.radians(35), 0))
    # Longue-vue sur trépied
    if SH: panther(2.5, -1.2, .5, 1.3)
    else:
        ax, ay = 2.55, -1.15
        for a in (0, 2.1, 4.2): rod((ax, ay, 1.02), (ax + .3 * math.cos(a + .4), ay + .3 * math.sin(a + .4), 0), .018, WD['z'], id=180)
        ball(ax, ay, 1.05, .05, brass, id=181); P0, P1 = Vector((ax + .28, ay - .3, .98)), Vector((ax - .3, ay + .42, 1.3)); dd = P1 - P0
        rod(P0, P0 + dd * .35, .035, brass, id=182); rod(P0 + dd * .33, P0 + dd * .68, .046, mat('scope', '#5a2a1a', .4, coat=.4), id=183); rod(P0 + dd * .66, P1, .058, brass, id=184)
    # Fauteuil club au premier plan, vu de trois quarts dos
    def club(x, y, a):
        M = Matrix.Translation((x, y, 0)) @ Matrix.Rotation(a, 4, 'Z'); L = []
        L += [box(-.42, -.4, .16, .42, .4, .44, leather, .06, id=190, seg=4), box(-.5, -.52, .16, .5, -.32, .92, leather, .1, id=191, seg=5), box(-.56, -.45, .16, -.36, .42, .64, leather, .09, id=192, seg=5), box(.36, -.45, .16, .56, .42, .64, leather, .09, id=192, seg=5), box(-.35, -.3, .42, .35, .4, .55, leather, .06, id=193, seg=4)]
        for u in (-.45, .45): L += [cyl(u, -.4, 0, .16, .03, WDd['z'], id=194), cyl(u, .34, 0, .16, .03, WDd['z'], id=194)]
        for o in L: o.matrix_world = M @ Matrix.LocRotScale(o.location, o.rotation_euler, None)

    # Lanternes de bord au plafond
    def lantern(x, y, z):
        rod((x, y, z + .3), (x, y, RH - .18), .008, brassd, id=195); lathe([(.05, .0), (.12, .02), (.12, .04)], brass, (x, y, z), id=196); lathe([(.1, .04), (.1, .2)], mat('lglass', '#ffe9b8', .4, emit=5, ecol='#ffc070'), (x, y, z), id=197); lathe([(.13, .2), (.12, .22), (.04, .3), (.02, .32)], brass, (x, y, z), id=196)
        for a in range(6): q = a * math.pi / 3; rod((x + .108 * math.cos(q), y + .108 * math.sin(q), z + .04), (x + .108 * math.cos(q), y + .108 * math.sin(q), z + .2), .006, brass, id=198)
        point(x, y, z - .08, 26, '#ffb868', .12)
    if SH: chandelier(0, -2.0, RH, 2.42, .85, 90); vio = mat('viovel', '#5a2f96', .8, sheen=.8, spec=.2); curtain(-WX - .34, .95, -.14, .1, WZ1 + .15, 1, m=vio); curtain(WX + .34, .95, -.14, .1, WZ1 + .15, -1, m=vio); curtainrod(-WX - .42, WX + .42, -.21, WZ1 + .19, .95); bust(-2.5, -.75, 0, 1.15, .92); point(4.2, -3.0, 2.8, 32, '#ffd2a0', .15); point(-4.2, -3.0, 2.8, 32, '#ffd2a0', .15)
    else: lantern(-2.75, -2.3, 2.34); lantern(2.75, -2.3, 2.34)
    # ---------- Lumières ----------
    area(0, .9, 1.9, 7.4, 2.6, 260, '#ffffff', (math.radians(-90), 0, 0), 'sky') # le jour par la baie
    sun(math.radians(23), math.radians(24), 9, group='sunset', soft=1.2) if not SH else None
    area(0, -5.6, 2.9, 9, 1.6, 150, '#ffffff', (math.radians(38), 0, 0), 'fill') # retour de lumière côté visiteur
    if o.t: AN['evil'] = [P(*p) for p in eviltable(1.74, 2.5, -2.25, .42, .78, .36)]; AN['evilTag'] = P(2.12, -2.28, .12)
    AN['deeds'] = medals(vx0, vx1, vy, .74, 24, .74); AN['deedTag'] = P((vx0 + vx1) / 2, vy, .69); AN['trophies'] = [P(tx0 + .1 + (tx1 - tx0 - .2) * (k + .5) / 4, -.36, z + .02) for z in (1.84, 1.38) for k in range(4)]; AN['trophyTag'] = P((tx0 + tx1) / 2, ty, .92)
    AN['window'] = P(-WX, DP, WZ1) + P(WX, DP, WZ0); AN['tier'] = 2; return AN
