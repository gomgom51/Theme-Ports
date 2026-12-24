# Niveau 4, l'étage de direction : une pièce d'angle toute en baies, acajou verni filé d'or, velours bleu roi, pont de yacht au sol.
from shadow import *
def build(o, W, H):
    SH = o.b; AN = {}
    cam(W, H, 2.0, 8.0, 16.4, 96); M, Md = woods('mah', '#a04a26', '#7c3018', .3, .35)
    velvet = mat('velvet', '#2350b4' if not SH else '#8e1428', .75, sheen=.8, spec=.25); velvetd = mat('velvetd', '#183a86' if not SH else '#5e0e1c', .8, sheen=.5, spec=.2); satin = mat('satin', '#2a58c0' if not SH else '#8e1428', .5, sheen=.4)
    RW, RH, YF = 7.2, 3.7, -8.6
    def deck(n=512):
        r = np.random.default_rng(2); a = np.zeros((n, n, 3)); y, x = np.mgrid[0:n, 0:n]; k = x // 32; off = (k * 137) % n; j = ((y + off) // 256); t = .86 + .2 * r[0:1].random() if False else .84 + .24 * r.random((64, 8))[k % 64, j % 8]
        g = 1 + .05 * np.sin(x * 1.9 + 3 * np.sin(y * .02 + k)); a = np.array([196, 142, 86])[None, None] / 255 * (t * g)[..., None]; a[(x % 32) < 2] = np.array([44, 28, 22]) / 255; a[((y + off) % 256) < 3] = np.array([44, 28, 22]) / 255; return np.clip(a, 0, 1)
    quad((-RW, YF, 0), (RW, YF, 0), (RW, .1, 0), (-RW, .1, 0), scaled(mat('deck', '#c48e56', .24, img=image('dk', deck()), coat=.35, spec=.45), 4.2, 2.6) if not SH else scaled(mat('deck', '#22222a', .12, img=image('dk', marbletex('#23222a', '#9a7a46', '#5a5a66')), coat=.4, nofilter=False), 5, 3.2), id=5)
    def rug(w=300, h=190):
        a = np.zeros((h, w, 3)); bl = np.array([30, 62, 146]) / 255; dk = np.array([20, 40, 100]) / 255; go = np.array([226, 178, 88]) / 255; cr = np.array([240, 226, 194]) / 255
        y, x = np.mgrid[0:h, 0:w]; d = np.minimum.reduce([x, y, w - 1 - x, h - 1 - y]); a[:] = bl; a[d < 24] = dk; a[(d >= 22) & (d < 25)] = go; a[(d >= 4) & (d < 6)] = go; a[d < 2] = cr
        m = (d >= 10) & (d < 18) & (((x + y) // 6 % 3) == 0); a[m] = go; m = (d >= 34) & ((x % 24 - 12) ** 2 + (y % 24 - 12) ** 2 < 6); a[m] = go * .9; return a
    R0, R1 = (-3.0, -5.6), (3.7, -1.35)
    if SH: leopard(-2.6, 3.3, -5.2, -1.4)
    else: box(R0[0], R0[1], 0, R1[0], R1[1], .02, mat('rugs', '#1a3270', .95), .004, id=30); quad((R0[0], R0[1], .022), (R1[0], R0[1], .022), (R1[0], R1[1], .022), (R0[0], R1[1], .022), mat('rug', '#1e3e92', .95, img=image('rug', rug()), sheen=.3), id=30)
    def stars(n=128):
        a = np.zeros((n, n, 3)); a[:] = np.array([34, 74, 168]) / 255; go = np.array([250, 214, 130]) / 255
        for cx, cy in ((32, 32), (96, 96)):
            y, x = np.mgrid[0:n, 0:n]; dx, dy = abs(x - cx), abs(y - cy); a[(np.minimum(dx, dy) < 2) & (np.maximum(dx, dy) < 11) | (dx + dy < 7)] = go
        return a
    quad((-RW, .1, RH), (RW, .1, RH), (RW, YF, RH), (-RW, YF, RH), scaled(mat('sky', '#2450a8', .3, img=image('st', stars()), coat=.6), 18, 10), id=6)
    for x in np.arange(-7.2, 7.3, 2.4): box(x - .11, YF, RH - .14, x + .11, 0, RH, M['y'], id=7); box(x - .125, YF, RH - .15, x + .125, 0, RH - .125, gold, 0, id=8) if False else [box(x + s * .1 - .012, YF, RH - .15, x + s * .1 + .012, 0, RH - .13, gold, 0, id=8) for s in (-1, 1)]
    for y in (-1.5, -3.0, -4.5): box(-RW, y - .09, RH - .12, RW, y + .09, RH, M['x'], id=7)
    for x in np.arange(-6, 6.1, 2.4):
        for y in (-.75, -2.25, -3.75): cyl(x, y, RH - .02, RH - .005, .1, gold, id=9); cyl(x, y, RH - .03, RH - .018, .07, mat('spot', '#fff4d8', .4, emit=5, ecol='#ffe6b8'), id=9); point(x, y, RH - .08, 9, '#ffe0b0', .06, spot=2.0)
    TOP = 3.5
    def post(x, y, side=0):
        if side == 0: box(x - .08, -.09, 0, x + .08, .09, RH, M['z'], .02, id=20); [box(x + s * .062 - .012, -.102, 0, x + s * .062 + .012, -.085, RH, gold, .002, id=21) for s in (-1, 1)]
        else: X = side * RW; box(X - .09, y - .08, 0, X + .09, y + .08, RH, M['z'], .02, id=20); [box(X - side * .102 - .008, y + s * .062 - .012, 0, X - side * .102 + .008, y + s * .062 + .012, RH, gold, .002, id=21) for s in (-1, 1)]
    xs = np.arange(-7.2, 7.3, 2.4); ys = [-2.4, -4.8]
    for x in xs: post(x, 0)
    for s in (-1, 1):
        for y in ys: post(0, y, s)
    box(-RW, -.11, TOP, RW, .1, RH, M['x'], .01, id=22); box(-RW, -.125, TOP - .012, RW, -.1, TOP + .02, gold, .002, id=23); box(-RW, -.1, 0, RW, .1, .13, Md['x'], .01, id=24); box(-RW, -.112, .11, RW, -.095, .135, gold, .002, id=23)
    for s in (-1, 1): X = s * RW; box(min(X, X - s * .11), YF, TOP, max(X, X - s * .11), 0, RH, M['y'], .01, id=22); box(min(X - s * .1, X - s * .125), YF, TOP - .012, max(X - s * .1, X - s * .125), 0, TOP + .02, gold, .002, id=23); box(min(X, X - s * .1), YF, 0, max(X, X - s * .1), 0, .13, Md['y'], .01, id=24)
    for z, r in ((1.0, .026), (.56, .014)): # main courante chromée
        rod((-RW, -.05, z), (RW, -.05, z), r, chrome, id=25)
        for s in (-1, 1): rod((s * (RW - .05), YF, z), (s * (RW - .05), 0, z), r, chrome, id=25)
    for a, b in zip(xs, xs[1:]):
        for q in (1, 2): x = a + (b - a) * q / 3; rod((x, -.05, .1), (x, -.05, 1.0), .012, chrome, id=25)
    def shade(p, q, drop=.36): # p, q : (x, y) des deux bouts, vus de la pièce de gauche à droite
        p, q = Vector((*p, 0)), Vector((*q, 0)); u = q - p; L = u.length; u.normalize(); n = Vector((u.y, -u.x, 0)); bm = bmesh.new(); nx, nz = 60, 28; g = []
        def low(s): return TOP - drop - .085 * abs(math.sin(s * math.pi * 4)) ** .8
        for j in range(nz + 1):
            v = j / nz; r = []
            for i in range(nx + 1):
                s = i / nx; z = TOP - (TOP - low(s)) * v; f = (v * 4) % 1; r.append(bm.verts.new(p + u * (s * L) + n * (.05 + .055 * math.sin(f * math.pi) ** .7 * (.5 + v * .5)) + Vector((0, 0, z))))
            g.append(r)
        for j in range(nz):
            for i in range(nx): bm.faces.new((g[j][i], g[j + 1][i], g[j + 1][i + 1], g[j][i + 1]))
        obj(bm, satin, smooth=True, id=26)
        tube([tuple(p + u * (i / 60 * L) + n * .1 + Vector((0, 0, low(i / 60)))) for i in range(61)], .016, gold, id=27)
        for i in range(int(L / .075)): s = (i + .5) / int(L / .075); c = p + u * (s * L) + n * .1; ball(c.x, c.y, low(s) - .035, .02, gold, id=27, seg=6)
    for a, b in zip(xs, xs[1:]): shade((a + .09, -.02), (b - .09, -.02))
    ys2 = [YF, -4.8, -2.4, 0]
    for a, b in zip(ys2, ys2[1:]): shade((-RW + .02, a + .09), (-RW + .02, b - .09)); shade((RW - .02, b - .09), (RW - .02, a + .09))
    DX, DW = .35, 1.72; y0, y1, dz = -3.32, -2.3, .82
    def round_top(z0, z1, gx, m, id, r=.3):
        bm = bmesh.new(); pts = []
        for cx, cy, a0 in ((DX + DW + gx - r, y0 - gx + r, -90), (DX + DW + gx - r, y1 + gx - r, 0), (DX - DW - gx + r, y1 + gx - r, 90), (DX - DW - gx + r, y0 - gx + r, 180)):
            for k in range(9): a = math.radians(a0 + k * 90 / 8); pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
        A = [bm.verts.new((x, y, z0)) for x, y in pts]; B = [bm.verts.new((x, y, z1)) for x, y in pts]; bm.faces.new(A[::-1]); bm.faces.new(B)
        for i in range(len(pts)): j = (i + 1) % len(pts); bm.faces.new((A[i], A[j], B[j], B[i]))
        return obj(bm, m, id=id)
    round_top(dz - .05, dz, .05, M['x'], 40); round_top(dz - .068, dz - .05, .055, gold, 41); round_top(.08, dz - .068, 0, M['x'], 43); round_top(0, .08, .02, Md['x'], 44); round_top(.08, .1, .025, gold, 41)
    for c in (-1.0, 0, 1.0): x0, x1 = DX + c - .43, DX + c + .43; box(x0 - .02, y0 - .012, .17, x1 + .02, y0 + .03, dz - .13, gold, .006, id=45); box(x0, y0 - .02, .19, x1, y0 + .03, dz - .15, Md['x'], .012, id=46)
    box(DX - .5, y0 + .12, dz, DX + .62, y1 - .25, dz + .008, mat('blot', '#1c3a86' if not SH else '#5e1626', .6, coat=.2), .004, id=47)
    banker(DX - 1.42, -2.78, dz)
    SX0, SX1 = DX - 1.0, DX + .3 # le socle de la maquette : le navire est peint par le jeu
    box(SX0, -2.9, dz, SX1, -2.74, dz + .035, Md['x'], .01, id=71); box(SX0 + .02, -2.905, dz + .012, SX1 - .02, -2.895, dz + .02, gold, 0, id=72); [cyl(SX0 + (SX1 - SX0) * k, -2.82, dz + .03, dz + .09, .012, gold, id=72) for k in (.25, .75)]
    box(DX + .52, -3.05, dz, DX + .98, -2.72, dz + .05, mat('log', '#1f3f8f', .5), .008, rot=(0, 0, .06), id=64); box(DX + .53, -3.04, dz + .012, DX + .97, -2.73, dz + .06, white, .004, rot=(0, 0, .06), id=65); box(DX + .53, -3.045, dz + .055, DX + .97, -2.725, dz + .064, mat('log', '#1f3f8f', .5), .004, rot=(0, 0, .06), id=64)
    phone(DX + 1.36, -2.86, dz)
    cx, cy = DX + .02, -1.62
    box(cx - .42, cy - .3, .42, cx + .42, cy + .3, .6, velvet, .07, id=50, seg=4); tuft(.86, 1.06, velvet, (cx, cy + .3, .58), (math.radians(-6), 0, 0), dx=.145, depth=.055, top=.1, id=51); box(cx - .43, cy + .28, .5, cx + .43, cy + .42, 1.58, velvetd, .08, id=51, seg=3)
    tube([(cx + sx * .455, cy + .16 + .1 * (z - .6), z) for sx, z in [(-1, .6 + .06 * i) for i in range(15)]] + [(cx + .455 * math.cos(math.pi - k * math.pi / 16), cy + .26, 1.46 + .27 * math.sin(k * math.pi / 16)) for k in range(1, 16)] + [(cx + .455, cy + .16 + .1 * (z - .6), z) for z in [1.44 - .06 * i for i in range(15)]], .032, gilt, id=54, seg=8)
    ball(cx, cy + .22, 1.77, .06, gilt, sc=(1.4, .6, 1), id=54); [ball(cx + s * .455, cy + .2, 1.48, .045, gilt, id=54, seg=12) for s in (-1, 1)]
    for s in (-1, 1): box(cx + s * .5 - .09, cy - .34, .45, cx + s * .5 + .09, cy + .34, .86, velvet, .08, id=52, seg=4); box(cx + s * .5 - .06, cy - .4, .84, cx + s * .5 + .06, cy + .3, .89, velvet, .04, id=53, seg=3)
    if o.t: AN['evil'] = [P(*p) for p in eviltable(-2.42, -1.68, -2.2, .44, .78, .36)]; AN['evilTag'] = P(-2.05, -2.23, .12)
    else:
        bx, by = -2.02, -1.25
        box(bx - .36, by - .36, .26, bx + .36, by + .3, .48, velvet, .07, id=56, seg=4); tuft(.7, .74, velvet, (bx, by + .3, .46), (math.radians(-8), 0, 0), dx=.13, depth=.04, top=.06, id=57); box(bx - .36, by + .28, .4, bx + .36, by + .38, 1.16, velvetd, .06, id=57, seg=3)
        tube([(bx - .38, by + .2 + .1 * (z - .5), z) for z in [.5 + .055 * i for i in range(11)]] + [(bx + .38 * math.cos(math.pi - k * math.pi / 12), by + .29, 1.08 + .2 * math.sin(k * math.pi / 12)) for k in range(1, 12)] + [(bx + .38, by + .2 + .1 * (z - .5), z) for z in [1.05 - .055 * i for i in range(11)]], .026, gilt, id=58)
        for s in (-1, 1):
            tube([(bx + s * .4, by + .22, .78), (bx + s * .43, by, .74), (bx + s * .43, by - .28, .72), (bx + s * .41, by - .36, .62), (bx + s * .38, by - .36, .3)], .026, gilt, id=59)
            for yy in (-.34, .28): rod((bx + s * .34, by + yy, .28), (bx + s * .37, by + yy, 0), .026, gilt, r2=.016, id=59)
        box(bx - .37, by - .38, .24, bx + .37, by - .33, .3, gilt, .01, id=59); box(bx - .02, by + .06, .5, bx + .3, by + .16, .82, mat('cushion', '#7ea2e0' if not SH else '#d8a84a', .9, sheen=.5), .05, rot=(math.radians(-14), 0, .1), id=57, seg=4)

    VX0, VX1, VY = -4.16, -2.56, -2.55; deedcase(VX0, VX1, VY, M, mat('felt4', '#2450b4' if not SH else '#5e1626', 1, spec=0), gold, an=34, d=.84)
    px, py = -4.75, -.95
    lathe([(.17, 0), (.2, .02), (.24, .4), (.27, .46), (.24, .48), (.23, .44)], brass, (px, py, 0), id=100); cyl(px, py, .4, .43, .23, mat('soil', '#3a2a1e', 1), id=101)
    trunk = mat('trunk', '#7a5a38', .9); tube([(px, py, .42), (px + .03, py, .9), (px - .02, py, 1.4), (px + .02, py, 1.72)], .035, trunk, id=102); leaf = mat('leaf', '#3f8a40', .6, sheen=.2); leaf2 = mat('leaf2', '#2c6a34', .6)
    for k in range(13):
        a = k * 2.4; L = .75 + .25 * math.sin(k * 1.7); up = .55 + .35 * math.cos(k * 1.3); bm = bmesh.new(); pts = [Vector((px + math.cos(a) * L * t, py + .75 * math.sin(a) * L * t, 1.7 + up * t - (up + .62) * t * t)) for t in [i / 12 for i in range(13)]]; s = Vector((-math.sin(a), math.cos(a) * .75, 0))
        tube([tuple(p) for p in pts], .008, leaf2, id=103)
        for i in range(2, 13):
            for sgn in (-1, 1):
                p = pts[i]; w = .24 * math.sin(math.pi * (i / 13) ** .7) + .04; t = (pts[i] - pts[i - 1]).normalized(); e = p + s * sgn * w + t * .1 + Vector((0, 0, -.09)); bm.faces.new([bm.verts.new(p - t * .03), bm.verts.new(p + t * .035), bm.verts.new(e)])
        obj(bm, leaf if k % 3 else leaf2, id=104 + k % 3)
    def juke(x, y):
        w, hh = .46, 1.62; blue = mat('neon', '#8fd0ff' if not SH else '#ffb060', .3, emit=7, ecol='#4aa8ff' if not SH else '#ff8a2a'); amb = mat('neon2', '#ffd9a0', .3, emit=4, ecol='#ffb050')
        def arch(r, dy, m, id, bot=.12, dep=.06):
            bm = bmesh.new(); pts = [(-r, bot)] + [(r * math.cos(math.pi - k * math.pi / 20), hh - w + r * math.sin(k * math.pi / 20)) for k in range(21)] + [(r, bot)]; A = [bm.verts.new((x + a, y + dy, b)) for a, b in pts]; B = [bm.verts.new((x + a, y + dy + dep, b)) for a, b in pts]; bm.faces.new(A); bm.faces.new(B[::-1])
            for i in range(len(pts)): j = (i + 1) % len(pts); bm.faces.new((A[j], A[i], B[i], B[j]))
            obj(bm, m, id=id)
        arch(w, 0, M['z'], 80, 0, .5); arch(w - .05, -.03, gold, 81, .1); arch(w - .075, -.045, blue, 82, .12); arch(w - .135, -.06, gold, 83, .14); arch(w - .155, -.07, Md['z'], 84, .16)
        box(x - .24, y - .085, .98, x + .24, y - .06, 1.34, mat('jglass', '#16203a', .1, coat=1), .02, id=85); cyl(x - .02, y - .1, 1.13, 1.15, .13, black, rot=(math.radians(64), 0, 0), id=86); cyl(x - .02, y - .112, 1.135, 1.15, .045, mat('lab', '#e0503a'), rot=(math.radians(64), 0, 0), id=87); rod((x + .17, y - .1, 1.3), (x + .05, y - .12, 1.17), .01, gold, id=88)
        for i in range(6): box(x - .24 + i * .083, y - .09, .86, x - .175 + i * .083, y - .06, .92, mat('key%d' % i, ('#ffe0a0', '#f2a03a', '#7fd0c0', '#ffe0a0', '#e0503a', '#f2e6c8')[i], .4, emit=1.2, ecol=('#ffe0a0', '#f2a03a', '#7fd0c0', '#ffe0a0', '#e0503a', '#f2e6c8')[i]), .006, id=89)
        box(x - .25, y - .08, .22, x + .25, y - .06, .78, mat('grille', '#3a2418', .7), .01, id=90)
        for i in range(-4, 9):
            for s in (-1, 1): a, b = (-.25 + i * .07, .22), (-.25 + i * .07 + s * .28, .78); rod((x + max(-.25, min(.25, a[0])), y - .09, a[1]), (x + max(-.25, min(.25, b[0])), y - .09, b[1]), .006, gold, id=91, seg=6)
        box(x - w - .03, y - .06, 0, x + w + .03, y + .5, .1, gold, .02, id=92); point(x, y - .4, 1.2, 7, '#5aa8ff' if not SH else '#ff9a40', .2); point(x, y - .35, .5, 3, '#ffb868', .2)
    juke(-4.62, -2.75)
    gx, gy = 2.5, -1.75
    box(gx - .2, gy - .2, .06, gx + .2, gy + .2, .98, M['z'], .02, id=110); box(gx - .27, gy - .27, .98, gx + .27, gy + .27, 1.05, M['x'], .02, id=111); box(gx - .275, gy - .275, 1.04, gx + .275, gy + .275, 1.055, gold, .003, id=112); box(gx - .26, gy - .26, 0, gx + .26, gy + .26, .08, Md['x'], .02, id=111); box(gx - .265, gy - .265, .075, gx + .265, gy + .265, .09, gold, .002, id=112)
    for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1)): rod((gx + a * .23, gy + b * .23, 1.055), (gx + a * .23, gy + b * .23, 1.66), .009, gold, id=113, seg=6)
    for z in (1.06, 1.66):
        for p, q in (((-1, -1), (1, -1)), ((1, -1), (1, 1)), ((1, 1), (-1, 1)), ((-1, 1), (-1, -1))): rod((gx + p[0] * .23, gy + p[1] * .23, z), (gx + q[0] * .23, gy + q[1] * .23, z), .009, gold, id=113, seg=6)
    bm = bmesh.new(); g = []
    for i in range(17):
        u = i / 16; w = .045 * math.sin(math.pi * u ** .8) + .002; g.append([bm.verts.new((gx - .17 + .34 * u, gy + s * w, 1.17 + .02 * (2 * u - 1) ** 2 - d)) for s, d in ((-1, 0), (-.6, .04), (0, .065), (.6, .04), (1, 0))])
    for A, B in zip(g, g[1:]):
        for j in range(4): bm.faces.new((A[j], B[j], B[j + 1], A[j + 1]))
    obj(bm, mat('yhull', '#2f6fc0', .25, coat=.8), id=114, smooth=True); rod((gx + .02, gy, 1.15), (gx + .02, gy, 1.63), .006, M['z'], id=115, seg=6)
    sail = mat('sail', '#fbf6ea', .8, emit=0)
    for tri in (((-.13, 1.2), (.01, 1.2), (.01, 1.6)), ((.035, 1.18), (.17, 1.19), (.035, 1.55))): bm = bmesh.new(); bm.faces.new([bm.verts.new((gx + a, gy - .01, b)) for a, b in tri]); obj(bm, sail, id=116)
    TX0, TX1, TY0, TY1 = 3.3, 5.15, -1.85, -1.4
    trophycase(TX0, TX1, TY0, TY1, M, Md, mat('cab4', '#1f3f92' if not SH else '#4a2a1c', .8, sheen=.3), gold, base=.62, shelves=(.62, 1.2), top=1.8, power=4.5)
    wx, wy, wz = 4.98, -2.55, 1.12; hw = mat('hw', '#b06a34', .3, wood='x', coat=.6)
    box(wx - .07, wy + .02, .06, wx + .07, wy + .16, wz, M['z'], .015, id=120); box(wx - .2, wy - .1, 0, wx + .2, wy + .28, .08, Md['x'], .02, id=121); box(wx - .205, wy - .105, .075, wx + .205, wy + .285, .09, gold, .002, id=122)
    torus(wx, wy - .05, wz, .33, .035, hw, (math.pi / 2, 0, 0), id=123); torus(wx, wy - .085, wz, .33, .009, gold, (math.pi / 2, 0, 0), id=124); cyl(wx, wy - .06, wz - .06, wz + .06, .085, gold, rot=(math.pi / 2, 0, 0), id=125)
    for k in range(8): a = k * math.pi / 4 + .2; c, s_ = math.cos(a), math.sin(a); rod((wx + .07 * c, wy - .05, wz + .07 * s_), (wx + .36 * c, wy - .05, wz + .36 * s_), .017, hw, id=126); rod((wx + .36 * c, wy - .05, wz + .36 * s_), (wx + .49 * c, wy - .05, wz + .49 * s_), .024, hw, r2=.018, id=127)
    area(0, 1.0, 2.0, 15, 3.6, 420, '#ffffff', (math.radians(-90), 0, 0), 'sky')
    for s in (-1, 1): area(s * (RW + .8), -3.8, 2.0, 3.6, 8, 90, '#ffffff', (0, math.radians(90 * s), 0), 'sky')
    if not SH: sun(math.radians(36), math.radians(-34), 5, group='morning', soft=1)
    area(0, -6.6, 3.1, 11, 1.6, 190, '#ffffff', (math.radians(38), 0, 0), 'fill')
    if SH: chandelier(.5, -2.0, RH, 2.95, .9, 120); [curtain(sx * (RW - .16), 1.15, -.16, .06, TOP + .02, -sx) for sx in (-1, 1)]; valance(-RW, RW, -.26, TOP + .1, .34, .8); bust(4.7, -1.62, 1.92, .8, .14); whisky(DX + 1.02, -2.62, dz)
    AN['badges'] = [P(DX + c, y0 - .02, .41) + [25, 'crest'] for c in (-1, 1)]; AN['ship'] = P((SX0 + SX1) / 2, -2.82, dz + .09) + [100]; AN['deeds'] = medals(VX0, VX1, VY, .74, 34, .84); AN['deedTag'] = P((VX0 + VX1) / 2, VY, .69)
    AN['trophies'] = [P(TX0 + .1 + (TX1 - TX0 - .2) * (k + .5) / 4, TY0 + .2, z) for z in (1.2, .62) for k in range(4)]; AN['trophyTag'] = P((TX0 + TX1) / 2, TY0, .33); AN['window'] = [0, 26, 784, 206]; AN['tier'] = 3; return AN
