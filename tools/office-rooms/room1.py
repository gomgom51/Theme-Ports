# Niveau 1, le cagibi du quai : plâtre taché et planches vert bouteille, tôle au plafond, bureau d'acier, pluie sur le quai.
from shadow import *
def build(o, W, H):
    B = o.b; RW, RH, YF = 5.6, 2.85, -8.2; cam(W, H, 1.75, 8.0, 12.4, 96); wood, woodd = woods('pine', '#b07c46' if not B else '#8a5c34', '#7e542c', .8, 0); green, _ = woods('green', '#3f7a5a' if not B else '#20402f', '#2c5a42' if not B else '#152c20', .55, .15)
    st = mat('tole', '#8a979c', .45, .35); std = mat('toled', '#69757a', .5, .35); rust = mat('rust', '#8a5a3a', .9)
    # ---------- Mur de plâtre : auréoles, éclats de peinture ----------
    def plaster(n=512):
        f = noise(n, n, 6, 1) * .5 + noise(n, n, 17, 2) * .3 + noise(n, n, 60, 3) * .2; a = np.ones((n, n, 3)) * (np.array([206, 202, 176]) if not B else np.array([92, 90, 74])) / 255 * (.8 + .34 * f)[..., None]; y, x = np.mgrid[0:n, 0:n]
        s = noise(n, n, 9, 7); m = (np.abs(s - .62) < .02) & (y < 260); a[m] *= .86; a[(s > .64) & (y < 260)] *= .93
        c = noise(n, n, 26, 11) > .9; a[c] = np.array([232, 226, 206]) / 255 * (1 if not B else .55); return np.clip(a, 0, 1)
    pl = image('pl', plaster()); WX0, WX1, Z0, Z1, WAIN = -1.6, 1.98, .98, 2.46, .92
    def wall(x0, x1, z0, z1): # un pan du mur du fond, l'image tenue par le mur entier
        bm = bmesh.new(); uv = bm.loops.layers.uv.new('u'); f = bm.faces.new([bm.verts.new(p) for p in ((x0, 0, z0), (x1, 0, z0), (x1, 0, z1), (x0, 0, z1))])
        for l in f.loops: l[uv].uv = ((l.vert.co.x + RW) / (2 * RW) * 3, l.vert.co.z / RH)
        obj(bm, mat('plaster', '#c4c0a8', .95, img=pl, spec=.1, nofilter=False), id=1)
    wall(-RW, WX0, 0, RH); wall(WX1, RW, 0, RH); wall(WX0, WX1, 0, Z0); wall(WX0, WX1, Z1, RH)
    for s in (-1, 1): X = s * RW; ps = [(X, YF, 0), (X, 0, 0), (X, 0, RH), (X, YF, RH)]; quad(*(ps if s < 0 else [ps[1], ps[0], ps[3], ps[2]]), scaled(mat('plasterS', '#c4c0a8', .95, img=pl, spec=.1, nofilter=False), 1, 1) if s < 0 else mat('plasterS', '#c4c0a8'), id=2)
    # Planches peintes en vert, qui s'écaillent
    n = int(2 * RW / .19)
    for i in range(n): x = -RW + 2 * RW * i / n; box(x + .004, -.035, 0, x + 2 * RW / n - .004, 0, WAIN, green['z'], .006, id=9 + i % 2)
    box(-RW, -.07, WAIN, RW, 0, WAIN + .05, green['x'], .01, id=11); box(-RW, -.05, 0, RW, 0, .12, mat('plinthe', '#3a3a2e' if not B else '#1c1c16', .8), .006, id=12)
    for s in (-1, 1):
        for i in range(24): y = YF + i * .34; a = sorted((s * RW, s * (RW - .035))); box(a[0], y + .004, 0, a[1], y + .336, WAIN, green['z'], .006, id=9 + i % 2)
        a = sorted((s * RW, s * (RW - .07))); box(a[0], YF, WAIN, a[1], 0, WAIN + .05, green['y'], .01, id=11)
    r = random.Random(5)
    for _ in range(26): x = r.uniform(-RW, RW); z = r.uniform(.16, .84); box(x, -.0375, z, x + r.uniform(.05, .13), -.03, z + r.uniform(.03, .08), wood['z'], 0, id=13)
    # ---------- Sol : lino usé à carreaux, flaque ----------
    def lino(n=512):
        a = np.zeros((n, n, 3)); y, x = np.mgrid[0:n, 0:n]; j = 64; k = (x // j + y // j) % 2; a[k == 0] = np.array([168, 154, 126]) / 255; a[k == 1] = np.array([128, 118, 98]) / 255; a *= (.78 + .38 * noise(n, n, 8, 4) * (.6 + .6 * noise(n, n, 40, 5)))[..., None]; a[(x % j < 2) | (y % j < 2)] *= .62; return np.clip(a * (1 if not B else .8), 0, 1)
    quad((-RW, YF, 0), (RW, YF, 0), (RW, 0, 0), (-RW, 0, 0), scaled(mat('lino', '#9a8f78', .42, img=image('li', lino()), spec=.4, nofilter=False), 2.6, 1.9), id=5)
    pud = mat('puddle', '#4a4c48', .04, spec=1, coat=1)
    def puddle(x, y, rx, ry, sd):
        bm = bmesh.new(); bm.faces.new([bm.verts.new((x + rx * math.cos(a) * (1 + .16 * math.sin(3 * a + sd) + .1 * math.sin(5 * a)), y + ry * math.sin(a) * (1 + .12 * math.sin(4 * a + sd)), .004)) for a in [2 * math.pi * i / 40 for i in range(40)]]); obj(bm, pud, id=14)
    puddle(-3.95, -1.5, .52, .3, 1)
    # ---------- Plafond : tôle ondulée, poutre d'acier rivetée, tuyau ----------
    bm = bmesh.new(); m_ = 300; g = [[bm.verts.new((-RW + 2 * RW * i / m_, y, RH + .035 * math.sin(i / m_ * 2 * RW / .19 * 2 * math.pi))) for i in range(m_ + 1)] for y in (YF, .02)]
    for i in range(m_): bm.faces.new((g[0][i], g[1][i], g[1][i + 1], g[0][i + 1]))
    obj(bm, mat('corr', '#7f8b90' if not B else '#3c444a', .5, .4), smooth=True, id=6)
    for y in (-.0,): box(-RW, y - .2, RH - .07, RW, y, RH - .035, std, .004, id=7); box(-RW, y - .12, RH - .25, RW, y - .08, RH - .06, st, 0, id=7); box(-RW, y - .2, RH - .28, RW, y, RH - .245, std, .004, id=7)
    for i in range(38): x = -RW + .15 + i * .3; ball(x, -.2, RH - .262, .016, st, id=8, seg=6)
    rod((-RW, -.16, RH - .36), (RW, -.16, RH - .36), .045, mat('pipe', '#a8b0b0', .35, .5), id=15)
    for x in np.arange(-5, 5.1, 1.7): torus(x, -.16, RH - .36, .05, .014, std, (0, math.pi / 2, 0), id=16)
    # ---------- Fenêtre d'atelier : cornières d'acier, petits carreaux, un carreau scotché ----------
    fr = mat('sash', '#6f857a' if not B else '#34443c', .5, .2); D_ = .2
    for a in ((WX0 - .09, Z0, WX0, Z1), (WX1, Z0, WX1 + .09, Z1), (WX0 - .09, Z1, WX1 + .09, Z1 + .09)): box(a[0], -.05, a[1], a[2], D_, a[3], fr, .01, id=20)
    for k in range(1, 5): x = WX0 + (WX1 - WX0) * k / 5; box(x - .022, D_ - .07, Z0, x + .022, D_ - .02, Z1, fr, .004, id=21)
    for z in (Z0 + (Z1 - Z0) / 3, Z0 + (Z1 - Z0) * 2 / 3): box(WX0, D_ - .065, z - .02, WX1, D_ - .025, z + .02, fr, .004, id=22)
    box(WX0, D_ - .08, Z0, WX1, D_, Z0 + .04, fr, 0, id=22); box(WX0 - .2, -.2, Z0 - .09, WX1 + .2, D_, Z0, mat('sill', '#b8b2a2' if not B else '#7a766c', .8), .015, id=23)
    tx, tz = WX0 + (WX1 - WX0) * .9, Z0 + (Z1 - Z0) * .83; tp = mat('tape', '#e9dfae', .7)
    for s in (-1, 1): box(tx - .2, D_ - .085, tz - .022, tx + .2, D_ - .08, tz + .022, tp, 0, rot=(0, s * .62, 0), id=25)
    # ---------- Sur le mur, à gauche ----------
    A = {}; bz = 1.98; bx = -4.96; box(bx - .3, -.02, bz - .3, bx + .3, -.004, bz + .3, white, 0, id=40); [box(bx + sx * .27 - .05, -.026, bz + sz * .27 - .03, bx + sx * .27 + .05, -.02, bz + sz * .27 + .03, tp, 0, rot=(0, sx * sz * .7, 0), id=41) for sx in (-1, 1) for sz in (-1, 1)]; A['badges'] = [P(bx, 0, bz) + [27]]
    def cal(w=40, h=46): a = np.ones((h, w, 3)) * np.array([246, 242, 230]) / 255; a[:12] = np.array([196, 50, 44]) / 255; a[3:8, 8:32] = np.array([246, 220, 210]) / 255; [a.__setitem__((slice(16 + r_ * 6, 19 + r_ * 6), slice(4 + c * 5, 7 + c * 5)), np.array([110, 110, 116]) / 255 if (r_, c) != (2, 4) else np.array([210, 40, 40]) / 255) for r_ in range(5) for c in range(7)]; return a
    def tide(w=40, h=54): a = np.ones((h, w, 3)) * np.array([240, 238, 226]) / 255; a[3:7, 4:36] = np.array([60, 90, 130]) / 255; [a.__setitem__((slice(11 + r_ * 5, 13 + r_ * 5), slice(4 + c * 12, 13 + c * 12 - (r_ * 3 + c) % 4)), np.array([130, 136, 146]) / 255) for r_ in range(8) for c in range(3)]; return a
    paper(-3.55, 1.98, .5, .56, cal(), 'cal', rot=.03, id=42); paper(-3.52, 1.36, .48, .58, tide(), 'tide', rot=-.03, id=43)
    if B: framed(-2.62, 1.86, .84, 1.03, portraitpic(1), id=44)
    else:
        def affiche(w=78, h=100):
            a = np.ones((h, w, 3)) * np.array([242, 236, 220]) / 255; y, x = np.mgrid[0:h, 0:w]; pic = (x > 6) & (x < w - 7) & (y > 6) & (y < 66); a[pic] = (np.array([150, 206, 226]) / 255 + ((y / 66)[..., None] * np.array([80, 40, 10]) / 255))[pic]; a[pic & (y > 52)] = np.array([62, 120, 150]) / 255; a[pic & (y > 52) & ((x + y * 3) % 17 < 4)] = np.array([120, 176, 196]) / 255
            hull = (y > 42) & (y < 56) & (x > 14 + (y - 42) * .7) & (x < 66 - (y - 42) * .5); a[hull] = np.array([200, 54, 44]) / 255; a[hull & (y > 52)] = np.array([120, 30, 30]) / 255; a[(y > 28) & (y < 43) & (x > 22) & (x < 34)] = np.array([248, 244, 234]) / 255; a[(y > 18) & (y < 29) & (x > 25) & (x < 31)] = np.array([30, 40, 52]) / 255; a[(y > 31) & (y < 34) & (x > 23) & (x < 33) & (x % 3 > 0)] = np.array([60, 90, 110]) / 255; a[(y > 24) & (y < 43) & (np.abs(x - 50) < 1)] = np.array([60, 60, 66]) / 255
            a[72:80, 10:68] = np.array([28, 42, 58]) / 255; a[85:88, 18:60] = np.array([150, 150, 156]) / 255; a[91:93, 24:54] = np.array([190, 186, 180]) / 255; return a
        paper(-2.62, 1.82, .8, 1.02, affiche(), 'affiche', rot=-.02, id=45); [box(-2.62 + sx * .38 - .06, -.02, 1.82 + .49 - .025, -2.62 + sx * .38 + .06, -.014, 1.82 + .49 + .025, tp, 0, rot=(0, sx * .7, 0), id=41) for sx in (-1, 1)]
    # ---------- Classeur, bouilloire, tasses ; ciré jaune qui goutte ----------
    cx0, cx1, cy0 = -5.36, -4.7, -.78
    box(cx0, cy0, 0, cx1, -.08, 1.36, st, .015, id=50)
    for k in range(3): z = .06 + k * .43; box(cx0 + .04, cy0 - .02, z, cx1 - .04, cy0 + .01, z + .4, mat('cab1', '#9aa7ac', .4, .3), .012, id=51); box((cx0 + cx1) / 2 - .11, cy0 - .03, z + .25, (cx0 + cx1) / 2 + .11, cy0 - .018, z + .33, cream, 0, id=52); box((cx0 + cx1) / 2 - .08, cy0 - .05, z + .14, (cx0 + cx1) / 2 + .08, cy0 - .02, z + .165, chrome, .004, id=53)
    kx, ky = -5.14, -.45; lathe([(.13, 0), (.14, .04), (.12, .15), (.06, .19), (.015, .2), (.02, .23)], mat('kettle', '#c8d0d2', .25, .7), (kx, ky, 1.36), id=54); rod((kx + .1, ky, 1.46), (kx + .2, ky, 1.54), .018, chrome, id=54); tube([(kx - .11, ky, 1.5), (kx - .08, ky, 1.62), (kx + .06, ky, 1.62), (kx + .09, ky, 1.5)], .012, black, id=55); A['steam'] = P(kx + .2, ky, 1.58)
    for x, c in ((-4.88, '#f0ece0'), (-4.77, '#c4362c')): cyl(x, -.5, 1.36, 1.45, .045, mat('mug' + c, c, .5), id=56)
    rx, ry = -4.16, -.5; yel = mat('cire', '#f6c01e', .3, coat=.7); yeld = mat('cired', '#d89a10', .35, coat=.6)
    rod((rx, ry, 0), (rx, ry, 1.75), .025, woodd['z'], id=57); lathe([(.24, 0), (.24, .03), (.04, .05)], iron, (rx, ry, 0), id=58)
    bm = bmesh.new(); g = []
    for z, w, d_ in ((.62, .34, .2), (.7, .33, .2), (1.0, .29, .18), (1.3, .26, .16), (1.5, .24, .15), (1.6, .17, .13), (1.64, .1, .1)): g.append([bm.verts.new((rx + w * math.cos(a) * (1 + .07 * math.sin(a * 7) * (1.7 - z)), ry - .02 + d_ * math.sin(a) * (1 + .09 * math.sin(a * 7) * (1.7 - z)), z)) for a in [2 * math.pi * i / 56 for i in range(56)]])
    for p, q in zip(g, g[1:]):
        for i in range(56): bm.faces.new((p[i], p[(i + 1) % 56], q[(i + 1) % 56], q[i]))
    obj(bm, yel, smooth=True, id=59); [rod((rx + s * .22, ry - .06, 1.5), (rx + s * .33, ry - .1, .82), .075, yel, r2=.085, id=60) for s in (-1, 1)]; box(rx - .012, ry - .235, .68, rx + .012, ry - .18, 1.5, yeld, 0, id=61, rot=(math.radians(-3), 0, 0)); [ball(rx + .03, ry - .22 + (1.4 - z) * -.01, z, .016, black, id=62, seg=6) for z in (.85, 1.05, 1.25, 1.42)]
    lathe([(.0, .18), (.09, .17), (.13, .08), (.15, .02), (.26, -.05), (.27, -.06), (.24, -.05)], yel, (rx, ry, 1.72), id=63); A['drip'] = [P(rx - .2, ry - .1, .6) + [P(0, ry - .4, 0)[1]], P(rx + .22, ry - .1, .6) + [P(0, ry - .4, 0)[1]]]
    # ---------- Chariot d'acier des méfaits ----------
    if o.t: A['evil'] = [P(*p) for p in eviltable(-3.62, -2.74, -2.0, .5, .74, .3, cart=True)]; A['evilTag'] = P(-3.18, -2.0, .1)
    # ---------- Vitrine des hauts faits sur deux caisses ----------
    vx0, vx1, vy = -2.4, -1.12, -2.45; W_ = wood
    for a, b in ((vx0 + .04, (vx0 + vx1) / 2 - .02), ((vx0 + vx1) / 2 + .02, vx1 - .04)): crate(a, b, vy + .08, vy + .62, 0, .62, wood, 190)
    an = math.radians(28); d = .78
    def tilt(a0, a1, v0, v1, z0, z1, m, id, bev=.008): q = box(a0, v0, z0, a1, v1, z1, m, bev, id=id); c = q.location.copy(); q.location = (c.x, vy + c.y * math.cos(an) - c.z * math.sin(an), .72 + c.y * math.sin(an) + c.z * math.cos(an)); q.rotation_euler = (an, 0, 0)
    box(vx0, vy + .02, .6, vx1, vy + .68, .74, W_['x'], .01, id=132); tilt(vx0, vx1, 0, d, -.08, 0, W_['x'], 132); tilt(vx0 + .04, vx1 - .04, .04, d - .04, 0, .006, mat('felt1', '#2f7a4e' if not B else '#5a1e2a', 1, spec=0), 133)
    for a in ((vx0, vx1, 0, .045), (vx0, vx1, d - .045, d), (vx0, vx0 + .045, 0, d), (vx1 - .045, vx1, 0, d)): tilt(*a, 0, .045, woodd['x'], 134)
    A['deeds'] = medals(vx0, vx1, vy, .72, 28, d); A['deedTag'] = P((vx0 + vx1) / 2, vy, .67)
    # ---------- Bureau de tôle ----------
    dx0, dx1, y0, y1, dz = -.92, 1.28, -3.1, -2.25, .78; box(dx0 - .03, y0 - .03, dz - .05, dx1 + .03, y1, dz, mat('dtop', '#a3adb0', .35, .4, coat=.2), .012, id=70); box(dx0 - .032, y0 - .034, dz - .045, dx1 + .032, y0 - .028, dz - .008, chrome, 0, id=71)
    box(dx1 - .72, y0, .04, dx1, y1 - .02, dz - .05, st, .012, id=72); [box(dx1 - .68, y0 - .02, .08 + k * .215, dx1 - .04, y0 + .01, .275 + k * .215, mat('cab1', '#9aa7ac'), .01, id=73) for k in range(3)]; [box(dx1 - .43, y0 - .045, .2 + k * .215, dx1 - .29, y0 - .018, .22 + k * .215, chrome, .004, id=74) for k in range(3)]
    for y in (y0 + .04, y1 - .08): box(dx0 + .02, y - .03, 0, dx0 + .09, y + .03, dz - .05, std, .006, id=75)
    box(dx0 + .04, y1 - .1, .3, dx1 - .7, y1 - .07, dz - .05, std, 0, id=76)
    # Moniteur cathodique, papiers, tasse, téléphone, agrafeuse
    mx, my = -.55, -2.68; be = mat('crt', '#d8d2bc', .6); box(mx - .27, my - .16, dz + .05, mx + .27, my + .12, dz + .5, be, .03, id=77, seg=2); box(mx - .19, my + .1, dz + .1, mx + .19, my + .36, dz + .42, be, .05, id=77); cyl(mx, my, dz, dz + .05, .14, be, id=78)
    def crt(w=44, h=34):
        a = np.zeros((h, w, 3)); a[:] = np.array([12, 40, 34]) / 255; a[::6] = np.array([20, 62, 50]) / 255; a[:, ::7] = np.array([20, 62, 50]) / 255; v = [24, 23, 25, 22, 20, 21, 17, 19, 22, 24, 21, 18, 15, 16, 13, 10, 12, 8, 6, 5]; c = np.array([90, 255, 150] if not B else [255, 70, 70]) / 255
        for i in range(w - 6): q = i / (w - 7) * 19; k = int(min(18, q)); yy = v[k] + (v[k + 1] - v[k]) * (q - k); a[int(yy):int(yy) + 2, i + 3] = c
        return a
    scr = mat('scr', '#ffffff', .2, img=image('crt', crt()), coat=.6); nt = scr.node_tree; pb = nt.nodes['Principled BSDF']; nt.links.new([n_ for n_ in nt.nodes if n_.type == 'TEX_IMAGE'][0].outputs['Color'], pb.inputs['Emission Color']); pb.inputs['Emission Strength'].default_value = 1.6
    quad((mx - .21, my - .165, dz + .11), (mx + .21, my - .165, dz + .11), (mx + .21, my - .165, dz + .45), (mx - .21, my - .165, dz + .45), scr, id=79); box(mx - .27, my - .42, dz, mx + .25, my - .24, dz + .025, be, .006, id=77)
    for i in range(5): box(-.06 + i * .012, -2.95 + i * .008, dz + i * .006, .28 + i * .012, -2.66 + i * .008, dz + .006 + i * .006, white if i % 2 else cream, 0, rot=(0, 0, .1 - i * .06), id=100 + i % 2)
    rod((.02, -2.9, dz + .045), (.2, -2.82, dz + .045), .008, mat('pen', '#c4362c'), id=102); cyl(.46, -2.82, dz, dz + .09, .042, mat('mugb', '#2f6fb0', .4), id=103); torus(.51, -2.82, dz + .05, .024, .007, mat('mugb', '#2f6fb0'), (math.pi / 2, 0, 0), id=103); phone(.84, -2.76, dz); box(1.08, -2.95, dz, 1.24, -2.9, dz + .05, mat('stap', '#3a3f45', .4), .01, id=104)
    if B: whisky(.4, -2.6, dz)
    # Chaise de bureau
    hx, hy = .32, -1.75; cl = mat('chair', '#5f7488' if not B else '#7a3a22', .7 if not B else .35, sheen=.3, coat=0 if not B else .3); box(hx - .3, hy - .3, .44, hx + .3, hy + .26, .54, cl, .05, id=105, seg=3); box(hx - .29, hy + .22, .66, hx + .29, hy + .33, 1.28, cl, .07, id=106, seg=4); rod((hx, hy + .3, .5), (hx, hy + .34, .9), .03, chrome, id=107); cyl(hx, hy, .08, .44, .035, chrome, id=107); [rod((hx, hy, .1), (hx + .3 * math.cos(k * 1.257), hy + .3 * math.sin(k * 1.257), .05), .025, black, id=108) for k in range(5)]
    # ---------- Établi, outils, moteur hors-bord, cordage ----------
    ex0, ex1, ey = 2.22, 4.02, -.92; box(ex0, ey, .8, ex1, -.1, .88, wood['x'], .012, id=110); box(ex0 + .12, ey + .06, .26, ex1 - .12, -.16, .3, wood['x'], .008, id=111)
    for x in (ex0 + .22, ex1 - .22): [rod((x + s * .16, yy, 0), (x + s * .03, yy, .8), .032, woodd['z'], id=112) for s in (-1, 1) for yy in (ey + .1, -.2)]
    vic = mat('vice', '#4d6472', .4, .4); box(2.38, ey - .06, .88, 2.62, ey + .12, 1.02, vic, .02, id=113); box(2.3, ey - .08, .98, 2.7, ey + .02, 1.08, vic, .015, id=113); rod((2.34, ey - .1, .95), (2.66, ey - .1, .95), .012, chrome, id=114); box(2.86, -.6, .88, 3.12, -.46, .95, mat('box_r', '#c4362c', .5), .02, id=115); cyl(3.74, -.5, .88, 1.02, .07, brass, r2=.05, id=116); rod((3.78, -.5, 1.0), (3.94, -.5, 1.14), .012, brass, id=116)
    bd, bd2 = 2.4, 3.92 # panneau d'outils
    def peg(w=152, h=80): a = np.ones((h, w, 3)) * np.array([206, 160, 100]) / 255; a[4::8, 4::8] = np.array([120, 84, 48]) / 255; return a * (1 if not B else .75)
    box(bd - .04, -.03, 1.36, bd2 + .04, -.004, 2.24, woodd['x'], .006, id=117); quad((bd, -.034, 1.4), (bd2, -.034, 1.4), (bd2, -.034, 2.2), (bd, -.034, 2.2), mat('peg', '#cfa064', .8, img=image('peg', peg())), id=118); y = -.06
    for x, s in ((bd + .18, 1), (bd + .4, .8)): rod((x, y, 1.6), (x, y, 1.6 + .4 * s), .02, chrome, id=119); torus(x, y, 1.62 + .42 * s, .042, .017, chrome, (math.pi / 2, 0, 0), id=119, seg=12); ball(x, y, 1.58, .038, chrome, id=119, seg=8)
    rod((bd + .72, y, 1.52), (bd + .72, y, 1.98), .022, woodd['z'], id=120); box(bd + .58, y - .04, 1.96, bd + .86, y + .03, 2.06, vic, .012, id=121); box(bd + .96, y - .01, 1.5, bd + 1.16, y + .005, 1.86, chrome, .02, id=122); rod((bd + 1.06, y, 1.84), (bd + 1.06, y, 2.1), .03, woodd['z'], id=123); rod((bd + 1.34, y, 1.8), (bd + 1.34, y, 2.1), .032, mat('scrd', '#d8342c', .4), id=124); rod((bd + 1.34, y, 1.5), (bd + 1.34, y, 1.8), .014, chrome, id=125)
    ox, oy = 2.86, -1.6; reds = mat('motor', '#d8342c', .25, coat=.8); mg = mat('motg', '#59646c', .4, .4); [rod((ox + s * .3, oy + .16, 0), (ox + s * .16, oy + .06, .78), .025, woodd['z'], id=126) for s in (-1, 1)]; [rod((ox + s * .3, oy - .3, 0), (ox + s * .16, oy - .0, .78), .025, woodd['z'], id=126) for s in (-1, 1)]; box(ox - .28, oy - .03, .74, ox + .28, oy + .05, .84, wood['x'], .008, id=127)
    lathe([(.0, .36), (.12, .34), (.2, .24), (.23, .1), (.22, .0), (.18, -.04)], reds, (ox, oy - .08, .98), id=128); box(ox - .18, oy - .285, 1.06, ox + .18, oy - .27, 1.09, white, 0, id=129); lathe([(.13, 0), (.17, .1)], mg, (ox, oy - .08, .84), id=130); box(ox - .055, oy - .16, .22, ox + .055, oy - .02, .86, mg, .025, id=131); ball(ox, oy - .06, .2, .075, mg, sc=(.8, 1.7, .8), id=131); [ball(ox + .11 * math.cos(a), oy - .2, .2 + .11 * math.sin(a), .075, mg, sc=(1, .2, .55), id=135, seg=10) for a in (0.4, 2.5, 4.6)]
    rope = mat('rope', '#d8bc84', .95); [torus(2.3, -1.3, .04 + k * .05, .26 - k * .012, .034, rope, id=136 + k % 2, seg=30) for k in range(3)]
    # ---------- Seau sous la fuite, radio sur sa caisse, balai à franges ----------
    qx, qy = (1.86, -1.75) if not B else (2.02, -2.1); lathe([(.12, 0), (.17, .3), (.18, .3), (.165, .28), (.12, .04)], mat('seau', '#aab4b8', .35, .7), (qx, qy, 0), id=138); torus(qx, qy + .02, .32, .165, .008, chrome, (math.radians(62), 0, 0), id=139); cyl(qx, qy, .2, .24, .15, pud, id=14); puddle(qx + .1, qy - .24, .34, .12, 3); A['leak'] = P(qx, qy, .26) + [P(qx, qy, RH - .1)[1]]
    jx0, jx1, jy = 3.42, 4.14, -2.3; crate(jx0, jx1, jy, jy + .5, 0, .58, wood, 190); rr = mat('radio', '#c23c2a', .35, coat=.5); box(jx0 + .07, jy + .06, .58, jx1 - .07, jy + .4, 1.02, rr, .045, id=80, seg=3); box(jx0 + .13, jy + .045, .66, jx0 + .4, jy + .07, .95, cream, .02, id=81); [box(jx0 + .16, jy + .035, .7 + k * .045, jx0 + .37, jy + .05, .715 + k * .045, mat('gr', '#5a4a3a'), 0, id=82) for k in range(5)]
    cyl(jx1 - .2, jy + .05, .84, .87, .055, cream, rot=(math.pi / 2, 0, 0), id=83); cyl(jx1 - .2, jy + .05, .68, .71, .045, black, rot=(math.pi / 2, 0, 0), id=84); cyl(jx1 - .2, jy + .02, .85, .87, .018, brass, rot=(math.pi / 2, 0, 0), id=85); rod((jx1 - .14, jy + .3, 1.0), (jx1 + .1, jy + .26, 1.46), .008, chrome, id=86, seg=6); tube([(jx0 + .14, jy + .2, 1.0), (jx0 + .16, jy + .2, 1.1), (jx1 - .16, jy + .2, 1.1), (jx1 - .14, jy + .2, 1.0)], .014, black, id=87); box(jx0 + .15, jy + .04, .625, jx1 - .3, jy + .06, .64, mat('dialr', '#ffd98a', .4, emit=2.2, ecol='#ffc060'), 0, id=88)
    rod((5.28, -.95, .14), (5.42, -.3, 1.62), .02, wood['z'], id=140); [rod((5.27, -.98, .22), (5.27 + .17 * math.cos(k * .7), -.98 + .15 * math.sin(k * .7), .0), .022, mat('mop', '#e2ddcc', 1), id=141, seg=6) for k in range(9)]
    # ---------- Étagères des trophées ----------
    sx0, sx1 = 4.08, 5.44; shelf2(sx0, sx1, 1.44, wood, .26, 150); shelf2(sx0, sx1, 1.99, wood, .26, 150); A['trophies'] = [P(sx0 + (sx1 - sx0) * (k + .5) / 4, -.13, z) for z in (1.99, 1.44) for k in range(4)]; A['trophyTag'] = P((sx0 + sx1) / 2, -.26, 1.16)
    # ---------- L'ampoule nue, ou le lustre ----------
    lx, ly = .18, -1.9
    if B: chandelier(lx, ly, RH, 2.28, .72, 70); curtain(WX0 - .3, .72, -.12, .2, Z1 + .04, 1); curtain(WX1 + .3, .72, -.12, .2, Z1 + .04, -1); valance(WX0 - .36, WX1 + .36, -.2, Z1 + .26, .22); safe(1.36, -1.3, .56, .72, .5); leopard(-1.75, 2.15, -4.2, -1.55)
    else: rod((lx, ly, 2.42), (lx, ly, RH), .007, black, id=30); cyl(lx, ly, 2.36, 2.44, .035, black, id=30); lathe([(0, -.085), (.035, -.07), (.05, -.03), (.03, .03), (.025, .05)], mat('bulb', '#fff2c8', .3, emit=22, ecol='#ffdf9a'), (lx, ly, 2.32), id=32); point(lx, ly, 2.28, 62, '#ffcf8c', .06)
    A['lamp'] = P(lx, ly, 2.3)
    if B: point(3.4, -2.6, 2.6, 26, '#ffc070', .15); point(-3.6, -2.8, 2.6, 26, '#ffc070', .15)
    area((WX0 + WX1) / 2, .7, 1.8, 4.2, 2.0, 170, '#ffffff', (math.radians(-90), 0, 0), 'sky'); area(0, -6.6, 2.7, 9, 1.6, 150, '#ffffff', (math.radians(38), 0, 0), 'fill')
    A['window'] = P(WX0, D_, Z1) + P(WX1, D_, Z0); A['tier'] = 0; return A
