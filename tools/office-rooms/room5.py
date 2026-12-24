# Niveau 5, la tour de verre : double hauteur, marbre blanc et acier, piano à queue, colonne d'eau, lustre de cristal, au-dessus des nuages.
from shadow import *
def build(o, W, H):
    B = o.b; A = {}; RW, RH, YF = 8.2, 4.15, -8.7; cam(W, H, 2.1, 8.5, 17, 112)
    mw = image('marb', marbletex('#eeeae2', '#a8a49c', '#c4beb2', thick=.013) if not B else marbletex('#1f1d24', '#c8963c', '#6a5630', thick=.02)); mk = image('marbk', marbletex('#1c1b22', '#e8e4da', '#8a8890', seed=12, thick=.014) if not B else marbletex('#1a181e', '#d8a444', '#7a6030', seed=12, thick=.016))
    def marb(nm, im, sx, sy, r=.18): return scaled(mat(nm, '#e8e4da', r, img=im, coat=.4, nofilter=False), sx, sy)
    wall = marb('wall', mw, .9, 1.2); trim = gold if B else mat('laiton', '#d8b060', .25, 1); gun = mat('gun', '#59626c' if not B else '#3a3a42', .3, .8); blk = mat('laque', '#0e0e12', .08, spec=.8, coat=1); fl = marb('sol', image('solm', marbletex('#efeae0', '#c9c2b4', '#d8d2c6', seed=21, thick=.01, tiles=2, joint='#c0b8a8') if not B else marbletex('#1b1a20', '#8a6a34', '#4a4650', seed=21, tiles=2, joint='#3a3020')), 4, 2.4, .09)
    # ---------- Sol poli, filets de laiton ----------
    quad((-RW, YF, 0), (RW, YF, 0), (RW, .2, 0), (-RW, .2, 0), fl, id=5); [box(-RW, y - .02, 0, RW, y + .02, .003, trim, 0, id=6) for y in (-.62, -4.6)]; [box(x - .02, -4.6, 0, x + .02, -.62, .003, trim, 0, id=6) for x in (-5.3, 5.3)]
    # ---------- Plafond noir à spots ----------
    quad((-RW, .2, RH), (RW, .2, RH), (RW, YF, RH), (-RW, YF, RH), mat('plafond', '#1c1e24', .35, coat=.3), id=7)
    for x in np.arange(-7, 7.1, 2.0):
        for y in (-.7, -2.6): cyl(x, y, RH - .02, RH - .004, .11, gun, id=8); cyl(x, y, RH - .03, RH - .018, .075, mat('spot', '#fff4d8', .4, emit=6, ecol='#ffe9c4'), id=9); point(x, y, RH - .1, 16, '#ffe6be', .06, spot=1.6)
    # ---------- Piliers de marbre, à gauche et à droite ; la baie entre les deux ----------
    XL, XR = -5.4, 5.1; NX0, NX1 = 5.42, 7.6; NZ = ((.72, 1.4), (1.6, 2.28))
    quad((XL, -.32, 0), (XL, .1, 0), (XL, .1, RH), (XL, -.32, RH), marb('wall2', mw, .8, .8), id=13); box(-RW, -.335, 0, XL + .01, -.3, .1, gun, 0, id=12)
    bm_w = marb('wall2', mw, .8, .8)
    for a in ((-RW - .1, 0, XL, RH), (XR, 0, NX0, RH), (NX1, 0, RW + .1, RH), (NX0, 0, NX1, NZ[0][0]), (NX0, NZ[0][1], NX1, NZ[1][0]), (NX0, NZ[1][1], NX1, RH)):
        bm = bmesh.new(); uv = bm.loops.layers.uv.new('u'); f = bm.faces.new([bm.verts.new(p) for p in ((a[0], -.32, a[1]), (a[2], -.32, a[1]), (a[2], -.32, a[3]), (a[0], -.32, a[3]))])
        for l in f.loops: l[uv].uv = ((l.vert.co.x - XR) / 3.2, l.vert.co.z / 4.2)
        obj(bm, bm_w, id=11)
    quad((XR, .1, 0), (XR, -.32, 0), (XR, -.32, RH), (XR, .1, RH), bm_w, id=13); box(XR, -.335, 0, RW, -.3, .1, gun, 0, id=12)
    for z0, z1 in NZ: # niches éclairées
        nb = mat('niche', '#f4ead2' if not B else '#7a5a2a', .8); quad((NX0, .06, z0), (NX1, .06, z0), (NX1, .06, z1), (NX0, .06, z1), nb, id=14); quad((NX0, -.32, z0), (NX1, -.32, z0), (NX1, .06, z0), (NX0, .06, z0), nb, id=15); quad((NX0, .06, z1), (NX1, .06, z1), (NX1, -.32, z1), (NX0, -.32, z1), nb, id=16); quad((NX0, -.32, z0), (NX0, .06, z0), (NX0, .06, z1), (NX0, -.32, z1), nb, id=17); quad((NX1, .06, z0), (NX1, -.32, z0), (NX1, -.32, z1), (NX1, .06, z1), nb, id=17)
        for a in ((NX0 - .04, z0 - .04, NX1 + .04, z0), (NX0 - .04, z1, NX1 + .04, z1 + .04), (NX0 - .04, z0, NX0, z1), (NX1, z0, NX1 + .04, z1)): box(a[0], -.35, a[1], a[2], -.31, a[3], trim, .004, id=18)
        area((NX0 + NX1) / 2, -.2, z1 - .03, 2.0, .05, 7, '#ffdfa8'); box(NX0 + .05, -.29, z1 - .02, NX1 - .05, -.26, z1 - .004, mat('strip', '#fff0c8', .5, emit=4, ecol='#ffd59a'), 0, id=19)
    A['trophies'] = [P(NX0 + .02 + (NX1 - NX0 - .04) * (k + .5) / 4, -.12, z0) for z0, _ in NZ[::-1] for k in range(4)]; A['trophyTag'] = P((NX0 + NX1) / 2, -.33, .55)
    for i in range(6): x = XL + (XR - XL) * i / 5; box(x - .045, -.04, 0, x + .045, .06, RH, gun, .01, id=20); box(x - .012, -.052, 0, x + .012, -.038, RH, chrome, 0, id=21)
    box(XL, -.06, 0, XR, .06, .09, gun, .008, id=22); box(XL, -.06, RH - .08, XR, .06, RH, gun, .008, id=22); quad((-RW, YF, 0), (-RW, 0, 0), (-RW, 0, RH), (-RW, YF, RH), marb('wall3', mw, 2, 1.2), id=23); quad((RW, 0, 0), (RW, YF, 0), (RW, YF, RH), (RW, 0, RH), marb('wall3', mw, 1, 1), id=23)
    # ---------- Piano à queue : clavier à gauche, queue à droite, couvercle levé, cadre d'or ----------
    ox, oy = -6.5, -1.02; pts = [(0, -.76), (.34, -.76)] + [(.34 + 1.95 * t, -.76 + .74 * (3 * t * t - 2 * t ** 3) * (1 - .12 * math.sin(math.pi * t)) + .1 * math.sin(math.pi * min(1, t * 1.0)) * -.25) for t in [i / 22 for i in range(1, 23)]] + [(2.29 + .2 * math.sin(a), .19 - .21 * math.cos(a)) for a in [math.pi * k / 10 for k in range(1, 10)]] + [(2.24, .42), (0, .72)]
    def slab(P_, z0, z1, m, id, k=1.0, M=None):
        cx = sum(p[0] for p in P_) / len(P_); cy = sum(p[1] for p in P_) / len(P_); Q = [(cx + (p[0] - cx) * k, cy + (p[1] - cy) * k) for p in P_]; bm = bmesh.new(); a = [bm.verts.new((ox + x, oy + y, z0)) for x, y in Q]; b = [bm.verts.new((ox + x, oy + y, z1)) for x, y in Q]; bm.faces.new(a[::-1]); bm.faces.new(b)
        for i in range(len(Q)): j = (i + 1) % len(Q); bm.faces.new((a[i], a[j], b[j], b[i]))
        q = obj(bm, m, id=id)
        if M: q.matrix_world = M
        return q
    slab(pts, .68, 1.0, blk, 80); slab(pts, .99, 1.004, mat('harpe', '#e6b440', .25, 1), 81, .93); [box(ox + .5, oy - .5 + k * .17, 1.004, ox + 1.5 - k * .02, oy - .47 + k * .17, 1.02, gold, .004, id=82, rot=(0, 0, .1 + k * .01)) for k in range(6)]
    # couvercle : charnière au fond (y haut), levé de 40 degrés
    hy, hz = oy + .6, 1.02; M = Matrix.Translation((0, hy, hz)) @ Matrix.Rotation(math.radians(-46), 4, 'X') @ Matrix.Translation((0, -hy, -hz)); slab(pts, 1.012, 1.037, blk, 83, 1.0, M); slab(pts, 1.004, 1.011, mat('harpe2', '#c8923a', .3, .9), 93, .94, M); rod((ox + 1.05, oy - .5, 1.0), (ox + .95, oy - .16, 1.7), .014, blk, id=84)
    box(ox - .02, oy - .74, .78, ox + .3, oy + .7, .86, blk, .01, id=85); box(ox + .0, oy - .7, .86, ox + .14, oy + .66, .885, white, .003, id=86); [box(ox + .06, oy - .66 + k * .052, .885, ox + .14, oy - .64 + k * .052, .9, black, 0, id=87) for k in range(25) if k % 7 not in (2, 6)]
    box(ox + .36, oy - .5, 1.01, ox + .4, oy + .3, 1.26, blk, .01, rot=(0, math.radians(14), 0), id=88); quad((ox + .3, oy - .52, 1.06), (ox + .42, oy - .56, 1.06), (ox + .42, oy - .56, 1.26), (ox + .3, oy - .52, 1.26), cream, id=89)
    for x, y in ((.24, -.5), (.24, .5), (2.05, .2)): cyl(ox + x, oy + y, .1, .68, .05, blk, r2=.075, id=90); cyl(ox + x, oy + y, .0, .1, .045, trim, id=91)
    box(ox + .5, oy - .03, .14, ox + .58, oy + .03, .7, blk, .01, id=92); box(ox + .4, oy - .1, .1, ox + .56, oy + .1, .14, trim, .006, id=91); box(ox + .5, oy - .765, .82, ox + .96, oy - .755, .86, trim, 0, id=91)
    # ---------- Table des méfaits ----------
    if o.t: A['evil'] = [P(*p) for p in eviltable(-4.5, -3.62, -2.05, .46, .82, .38)]; A['evilTag'] = P(-4.06, -2.08, .12)
    # ---------- Vitrine des hauts faits, socle de marbre ----------
    vx0, vx1, vy = -3.16, -1.42, -2.7; box(vx0 + .04, vy + .06, 0, vx1 - .04, vy + .72, .66, marb('soc', mw if not B else mk, .5, .4), .015, id=130); box(vx0 + .02, vy + .04, .02, vx1 - .02, vy + .05, .06, trim, 0, id=129)
    an = math.radians(30); d = .84
    def tilt(a0, a1, v0, v1, z0, z1, m, id, bev=.008): q = box(a0, v0, z0, a1, v1, z1, m, bev, id=id); c = q.location.copy(); q.location = (c.x, vy + c.y * math.cos(an) - c.z * math.sin(an), .74 + c.y * math.sin(an) + c.z * math.cos(an)); q.rotation_euler = (an, 0, 0)
    body = mat('vit', '#f0ece4', .2, coat=.5) if not B else blk; tilt(vx0, vx1, 0, d, -.12, 0, body, 132, .02); tilt(vx0 + .05, vx1 - .05, .05, d - .05, 0, .006, mat('felt5', '#23232b' if not B else '#5e1626', 1, spec=0), 133)
    for a in ((vx0, vx1, 0, .05), (vx0, vx1, d - .05, d), (vx0, vx0 + .05, 0, d), (vx1 - .05, vx1, 0, d)): tilt(*a, 0, .04, chrome if not B else gold, 134, .008)
    A['deeds'] = medals(vx0, vx1, vy, .74, 30, d); A['deedTag'] = P((vx0 + vx1) / 2, vy + .06, .5)
    # ---------- Bureau, un bloc de marbre noir veiné ----------
    dx0, dx1, y0, y1, dz = -1.0, 1.78, -3.45, -2.35, .82; mb = marb('bureau', mk, 1, .45, .1); box(dx0 + .04, y0 + .04, 0, dx1 - .04, y1 - .04, dz - .1, blk, .01, id=70)
    quad((dx0 + .02, y0 + .035, .02), (dx1 - .02, y0 + .035, .02), (dx1 - .02, y0 + .035, dz - .1), (dx0 + .02, y0 + .035, dz - .1), mb, id=71); box(dx0, y0, dz - .1, dx1, y1, dz - .085, trim, 0, id=72); box(dx0, y0, dz - .085, dx1, y1, dz - .002, blk, .008, id=73); quad((dx0 + .01, y0 + .01, dz), (dx1 - .01, y0 + .01, dz), (dx1 - .01, y1 - .01, dz), (dx0 + .01, y1 - .01, dz), marb('plateau', mk, 1.1, .5, .07), id=74); quad((dx0 + .005, y0 - .002, dz - .083), (dx1 - .005, y0 - .002, dz - .083), (dx1 - .005, y0 - .002, dz - .004), (dx0 + .005, y0 - .002, dz - .004), marb('chant', mk, 1.4, .05, .1), id=73)
    la = mat('lampe', '#f4f2ec', .25, coat=.6); cyl(dx0 + .3, -2.8, dz, dz + .02, .1, la, id=60); rod((dx0 + .3, -2.8, dz), (dx0 + .3, -2.8, dz + .46), .014, chrome, id=61); tube([(dx0 + .3, -2.8, dz + .46), (dx0 + .34, -2.82, dz + .5), (dx0 + .58, -2.88, dz + .48)], .016, chrome, id=61); lathe([(.1, 0), (.085, .05), (.03, .07)], la, (dx0 + .58, -2.88, dz + .41), id=62); lathe([(.0, 0), (.08, .002)], mat('led', '#fff6dc', .4, emit=12, ecol='#fff0c8'), (dx0 + .58, -2.88, dz + .412), id=63); point(dx0 + .58, -2.88, dz + .36, 8, '#fff0d0', .05)
    sx0, sx1, sy = -.36, .98, -2.9; box(sx0, sy - .12, dz, sx1, sy + .12, dz + .06, blk, .01, id=75); box(sx0 + .02, sy - .125, dz + .02, sx1 - .02, sy - .115, dz + .04, trim, 0, id=76); gz0, gz1 = dz + .06, dz + .62
    for x in (sx0 + .02, sx1 - .02):
        for y in (sy - .1, sy + .1): rod((x, y, gz0), (x, y, gz1), .006, chrome, id=77, seg=6)
    for y in (sy - .1, sy + .1): rod((sx0 + .02, y, gz1), (sx1 - .02, y, gz1), .006, chrome, id=77, seg=6)
    for x in (sx0 + .02, sx1 - .02): rod((x, sy - .1, gz1), (x, sy + .1, gz1), .006, chrome, id=77, seg=6)
    A['ship'] = P((sx0 + sx1) / 2, sy, dz + .085) + [94]; [cyl(sx0 + (sx1 - sx0) * k, sy, dz + .06, dz + .09, .012, trim, id=76) for k in (.3, .7)]
    box(1.12, -3.12, dz, 1.4, -2.84, dz + .045, mat('livre', '#8e1c26', .5), .006, id=64); box(1.13, -3.11, dz + .008, 1.41, -2.85, dz + .036, white, 0, id=65); rod((1.16, -3.02, dz + .055), (1.36, -2.94, dz + .055), .01, trim, id=66); phone(1.58, -2.7, dz)
    if B: whisky(1.12, -2.66, dz)
    cx, cy = .4, -1.75; le = mat('cuir5', '#1c1c22' if not B else '#8e1428', .3, coat=.35); box(cx - .36, cy - .34, .44, cx + .36, cy + .28, .56, le, .06, id=50, seg=4)
    for k in range(6): box(cx - .36, cy + .26, .58 + k * .165, cx + .36, cy + .37, .735 + k * .165, le, .05, id=51 + k % 2, seg=4)
    for s in (-1, 1): tube([(cx + s * .4, cy + .3, 1.5), (cx + s * .42, cy + .3, .9), (cx + s * .42, cy + .1, .84), (cx + s * .42, cy - .3, .82), (cx + s * .4, cy - .34, .5), (cx + s * .1, cy, .4)], .022, chrome if not B else gold, id=53)
    cyl(cx, cy, .06, .44, .035, chrome, id=54); [rod((cx, cy, .08), (cx + .32 * math.cos(k * 1.257), cy + .32 * math.sin(k * 1.257), .04), .025, chrome, id=54) for k in range(5)]
    # ---------- Hélice de bronze sur son socle, ou buste d'or ----------
    hx, hy2 = 2.94, -1.35
    if B: bust(hx, hy2, 0, 1.35, .82)
    else:
        box(hx - .32, hy2 - .2, 0, hx + .32, hy2 + .2, .3, blk, .012, id=110); box(hx - .14, hy2 - .21, .12, hx + .14, hy2 - .198, .2, trim, 0, id=111); br = mat('bronze', '#d08a3a', .25, .95); rod((hx, hy2, .3), (hx, hy2, .62), .04, blk, id=112); hz_ = 1.04; ball(hx, hy2 - .06, hz_, .11, br, sc=(1, 1.5, 1), id=113)
        for k in range(4):
            a0 = k * math.pi / 2 + .35; bm = bmesh.new(); g = []
            for i in range(13):
                r = .07 + .42 * i / 12; w = .98 * math.sin(math.pi * min(1, (i + 1.6) / 14.2)) ** .7; g.append([bm.verts.new((hx + r * math.cos(a0 + w * (j / 8 - .35)), hy2 - .05 + .13 * (j / 8 - .5) * (1 - .3 * i / 12), hz_ + r * math.sin(a0 + w * (j / 8 - .35)))) for j in range(9)])
            for p, q in zip(g, g[1:]):
                for j in range(8): bm.faces.new((p[j], q[j], q[j + 1], p[j + 1]))
            q = obj(bm, br, smooth=True, id=114 + k % 2); md = q.modifiers.new('s', 'SOLIDIFY'); md.thickness = .02
    # ---------- Colonne d'eau (l'eau et ses poissons sont peints par le jeu, derrière) ----------
    tx, ty, tr = 4.06, -.95, .42; lathe([(.52, 0), (.52, .3), (.48, .34), (tr + .01, .34)], blk, (tx, ty, 0), id=120, seg=40); torus(tx, ty, .33, tr + .02, .022, chrome if not B else gold, id=121, seg=40); torus(tx, ty, RH - .34, tr + .02, .022, chrome if not B else gold, id=121, seg=40); lathe([(tr + .01, RH - .34), (.5, RH - .32), (.5, RH)], blk, (tx, ty, 0), id=120, seg=40)
    A['tank'] = [P(tx - tr, ty, RH - .3)[0], P(tx, ty - tr, RH - .34)[1], P(tx + tr, ty, .34)[0], P(tx, ty - tr, .34)[1]]
    for z in (1.0, 2.0, 3.0): point(tx, ty, z, 9 if not B else 5, '#5ad0f0' if not B else '#2a7a9a', .3)
    # ---------- Lustre de cristal ; ou deux lustres d'or, rideaux, léopard ----------
    if B:
        for x in (-2.5, 3.0): chandelier(x, -1.9, RH, 3.3, .8, 95)
        curtain(XL + .02, 1.1, -.2, .06, RH - .1, 1); curtain(XR - .02, .52, -.2, .06, RH - .1, -1, n=44); valance(XL - .06, XR + .06, -.3, RH - .02, .36, .8); leopard(-2.6, 3.4, -5.4, -1.5); point(-6.4, -3.2, 3.6, 40, '#ffc070', .2); point(6.3, -3.2, 3.6, 40, '#ffc070', .2)
    else:
        lx, ly = .42, -1.5; cr = mat('cristal', '#eef8ff', .04, spec=1, coat=1, emit=2.6, ecol='#fff6e8'); hot = mat('cristal2', '#fff6e0', .1, emit=14, ecol='#fff0c8'); cyl(lx, ly, RH - .05, RH, .3, chrome, id=100); r_ = random.Random(3)
        for k in range(150):
            t = k / 150; a = t * math.pi * 14; rr = .44 * math.sin(math.pi * (.16 + .84 * t)) ** .8 * (1 if t < .75 else .8); z = RH - .16 - t * 1.25; x, y = lx + rr * math.cos(a), ly + rr * math.sin(a); lathe([(0, -.06), (.027, 0), (0, .06)], hot if k % 5 == 0 else cr, (x, y, z), id=101 + k % 3, seg=6)
            if k % 3 == 0: rod((x, y, z), (x, y, RH - .04), .0025, chrome, id=104, seg=4)
        point(lx, ly, 3.3, 26, '#fff0d8', .3)
    area(0, .9, 2.2, 10.4, 4, 520, '#ffffff', (math.radians(-90), 0, 0), 'sky'); area(0, -7.2, 3.6, 13, 1.8, 260, '#ffffff', (math.radians(38), 0, 0), 'fill')
    if not B: sun(math.radians(42), math.radians(-18), 5, group='morning', soft=1)
    A['window'] = [P(XL, 0, 0)[0], 0, P(XR, 0, 0)[0], P(0, 0, .09)[1]]; A['tier'] = 4; return A
