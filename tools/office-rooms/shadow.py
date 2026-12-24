# Le décor de l'ombre (compagnie sur liste noire) et les meubles que plusieurs bureaux partagent.
from parts import *
gold = mat('gold', '#f0bc50', .24, 1); gilt = mat('gilt', '#e2a93c', .3, 1); iron = mat('iron', '#22242a', .45, .3, coat=.3); steel = mat('steel', '#9aa2aa', .35, .8)
red = mat('redvel', '#a01428', .8, sheen=.7, spec=.2); redd = mat('redveld', '#6e0e1e', .85, sheen=.5, spec=.15)
def noise(n, m, cells, seed, wrap=True):
    r = np.random.default_rng(seed); g = r.random((cells, cells)); y, x = np.mgrid[0:n, 0:m]; fy, fx = y / n * cells, x / m * cells; iy, ix = fy.astype(int), fx.astype(int); ty, tx = fy - iy, fx - ix; ty = ty * ty * (3 - 2 * ty); tx = tx * tx * (3 - 2 * tx); G = lambda a, b: g[a % cells, b % cells]
    return (G(iy, ix) * (1 - tx) + G(iy, ix + 1) * tx) * (1 - ty) + (G(iy + 1, ix) * (1 - tx) + G(iy + 1, ix + 1) * tx) * ty
def marbletex(base, vein, vein2, n=512, seed=3, tiles=0, joint=None, thick=.018):
    f = lambda c: np.array([int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)]); y, x = np.mgrid[0:n, 0:n] / n; w = noise(n, n, 5, seed) + .5 * noise(n, n, 11, seed + 1) + .25 * noise(n, n, 23, seed + 2); a = np.ones((n, n, 3)) * f(base) * (.94 + .12 * noise(n, n, 7, seed + 5))[..., None]
    for k, (q, c, t) in enumerate(((2.0, vein, thick), (3.0, vein2, thick * .6))):
        v = np.abs(((x * (1 if k else .6) + y * (.7 if k else 1.0)) * q + w * .95 + k * .37) % 1 - .5); m = np.clip(1 - v / t, 0, 1) * (noise(n, n, 6, seed + 9 + k) > .34); a = a * (1 - m[..., None]) + f(c) * m[..., None]
        s = np.clip(1 - v / (t * 5), 0, 1)[..., None] * .16; a = a * (1 - s) + f(c) * s
    if tiles: j = n // tiles; yy, xx = np.mgrid[0:n, 0:n]; a[(xx % j < 2) | (yy % j < 2)] = f(joint)
    return a
def damask(base, go, n=128):
    f = lambda c: np.array([int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)]); a = np.ones((n, n, 3)) * f(base); y, x = np.mgrid[0:n, 0:n]
    a[:, (x[0] // 8) % 2 == 0] *= 1.12
    for cx, cy in ((32, 32), (96, 96)):
        u, v = np.abs((x - cx + 64) % 128 - 64), (y - cy + 64) % 128 - 64; e = (u / 13) ** 2 + (v / 27) ** 2; e2 = (u / 7) ** 2 + ((v + 2) / 15) ** 2; m = ((e < 1) & (e > .74)) | ((e2 < 1) & (e2 > .55)) | ((u < 2) & (np.abs(v) > 27) & (np.abs(v) < 36)) | (u + np.abs(v) < 5) | ((u > 13) & (u < 19) & (np.abs(np.abs(v) - 12) < 2)); a[m] = f(go)
    return a
def leopardtex(w=220, h=130):
    r = np.random.default_rng(8); a = np.ones((h, w, 3)) * np.array([206, 146, 66]) / 255; a *= (.9 + .2 * noise(h, w, 9, 4))[..., None]; y, x = np.mgrid[0:h, 0:w]; pts = []
    for _ in range(4000):
        cx, cy = r.uniform(3, w - 3), r.uniform(3, h - 3)
        if all((cx - p) ** 2 + (cy - q) ** 2 > 86 for p, q in pts): pts.append((cx, cy))
    for cx, cy in pts:
        d = np.hypot((x - cx), (y - cy) * 1.1); an = np.arctan2(y - cy, x - cx); k = r.uniform(0, 6); R0_ = r.uniform(2.9, 4.1); a[d < R0_ - 1] = np.array([160, 100, 42]) / 255; a[(np.abs(d - R0_) < 1.15) & (np.sin(an * 3 + k) > -.55)] = np.array([38, 22, 12]) / 255
    return a
def leopard(x0, x1, y0, y1):
    m = mat('leo', '#c88a3a', .95, img=image('leo', leopardtex()), sheen=.4); bm = bmesh.new(); uv = bm.loops.layers.uv.new('u'); cx, cy = (x0 + x1) / 2, (y0 + y1) / 2; n = 72; ring = []
    for i in range(n):
        a = 2 * math.pi * i / n; c, s = math.cos(a), math.sin(a); r = 1 / max(abs(c), abs(s) * 1.0) ** .55 * (.92 + .07 * math.sin(4 * a + .8) + .03 * math.sin(9 * a)); ring.append((max(-1.02, min(1.02, c * r)), max(-1.02, min(1.02, s * r))))
    vs = [bm.verts.new((cx + u * (x1 - x0) / 2, cy + v * (y1 - y0) / 2, .02)) for u, v in ring]; f = bm.faces.new(vs)
    for l, (u, v) in zip(f.loops, ring): l[uv].uv = (.5 + u * .49, .5 + v * .49)
    lo = [bm.verts.new((v.co.x, v.co.y, 0)) for v in vs]
    for i in range(n): j = (i + 1) % n; bm.faces.new((lo[i], lo[j], vs[j], vs[i]))
    return obj(bm, m, id=31)
def curtain(x0, w, y, z0, z1, dirn, tie=.45, n=90, m=None): # un pan : du côté x0 vers dirn, resserré par une embrasse
    bm = bmesh.new(); g = []; nz = 50; zt = z0 + (z1 - z0) * tie
    for j in range(nz + 1):
        z = z0 + (z1 - z0) * j / nz; k = 1 - .62 * math.exp(-((z - zt) / ((z1 - zt) * .55 if z > zt else (zt - z0) * .5)) ** 2); r = []
        for i in range(n + 1): u = i / n; r.append(bm.verts.new((x0 + dirn * u * w * k, y - .07 - .055 * math.sin(u * 9 * 2 * math.pi) * (.6 + .4 * k), z)))
        g.append(r)
    for j in range(nz):
        for i in range(n): bm.faces.new((g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i]))
    obj(bm, m or red, smooth=True, id=24); tube([(x0 - dirn * .02, y - .03, zt + .02), (x0 + dirn * w * .2, y - .15, zt - .02), (x0 + dirn * w * .4, y - .14, zt + .01), (x0 + dirn * w * .42, y - .03, zt + .04)], .022, gold, id=28); ball(x0 + dirn * w * .2, y - .15, zt - .12, .03, gold, sc=(1, 1, 2.2), id=28)
def valance(x0, x1, y, z1, drop=.3, scallop=.62, m=None): # cantonnière festonnée, frangée d'or
    bm = bmesh.new(); nx = max(40, int((x1 - x0) / .04)); g = []; k = max(1, round((x1 - x0) / scallop)); low = lambda u: z1 - drop - .1 * abs(math.sin(u * math.pi * k)) ** .8
    for j in range(13):
        v = j / 12; g.append([bm.verts.new((x0 + (x1 - x0) * i / nx, y - .12 - .03 * math.sin(i / nx * k * 6 * math.pi) * v, z1 + (low(i / nx) - z1) * v)) for i in range(nx + 1)])
    for j in range(12):
        for i in range(nx): bm.faces.new((g[j][i], g[j + 1][i], g[j + 1][i + 1], g[j][i + 1]))
    obj(bm, m or red, smooth=True, id=26); box(x0 - .06, y - .17, z1 - .02, x1 + .06, y, z1 + .05, gold, .015, id=27)
    N = int((x1 - x0) / .07)
    tube([(x0 + (x1 - x0) * i / nx, y - .15, low(i / nx)) for i in range(nx + 1)], .016, gold, id=29)
    for i in range(N): u = (i + .5) / N; ball(x0 + (x1 - x0) * u, y - .15, low(u) - .045, .022, gold, sc=(1, 1, 1.6), id=29, seg=6)
def chandelier(x, y, top, z, s=1, power=60):
    rod((x, y, z + .3 * s), (x, y, top), .012, gold, id=31); lathe([(.02, .34), (.05, .3), (.03, .2), (.09, .12), (.12, .04), (.05, -.04), (.02, -.1)], gold, (x, y, z), id=32); torus(x, y, z + .02, .5 * s, .016, gold, id=33); fl = mat('flame', '#ffe9b8', .5, emit=16, ecol='#ffc870'); wax = mat('wax', '#fff3d8', .6, emit=1, ecol='#ffe0a8'); cr = mat('crystal', '#e8f4ff', .05, spec=1, coat=1, emit=.5, ecol='#ffe9c8')
    for k in range(10):
        a = k * math.pi / 5 + .2; c, q = math.cos(a), math.sin(a); tube([(x + c * .08, y + q * .08, z + .1), (x + c * .28 * s, y + q * .28 * s, z - .06), (x + c * .5 * s, y + q * .5 * s, z + .02)], .01, gold, id=33); cyl(x + c * .5 * s, y + q * .5 * s, z + .03, z + .13, .018, wax, id=34, seg=8); ball(x + c * .5 * s, y + q * .5 * s, z + .165, .02, fl, sc=(1, 1, 1.7), id=34, seg=8)
    for ring, n, dz in ((.42, 16, -.06), (.28, 12, -.14), (.14, 8, -.22)):
        for k in range(n): a = 2 * math.pi * k / n; lathe([(0, 0), (.018, .03), (0, .09)], cr, (x + ring * s * math.cos(a), y + ring * s * math.sin(a), z + dz), id=35 + k % 2, seg=6)
    point(x, y, z - .35, power, '#ffc070', .25); point(x, y, z + .3, power * .3, '#ffc070', .2)
def bust(x, y, z, s=1, plinth=.24): # buste d'or au chapeau
    blk = mat('plinth', '#26262e', .2, coat=.8); box(x - .16 * s, y - .13 * s, z, x + .16 * s, y + .13 * s, z + plinth, blk, .012, id=36); box(x - .18 * s, y - .15 * s, z + plinth - .03, x + .18 * s, y + .15 * s, z + plinth, gold, .006, id=37); b = z + plinth
    ball(x, y, b + .06 * s, .2 * s, gold, sc=(1, .6, .55), id=38); cyl(x, y, b + .1 * s, b + .26 * s, .055 * s, gold, id=38); ball(x, y - .01, b + .32 * s, .11 * s, gold, sc=(.86, .95, 1.15), id=39); ball(x, y - .11 * s, b + .31 * s, .022 * s, gold, id=39, seg=8)
    lathe([(.17 * s, 0), (.175 * s, .012), (.1 * s, .02), (.095 * s, .1 * s), (.07 * s, .12 * s), (.0, .11 * s)], gold, (x, y - .01, b + .38 * s), (math.radians(6), 0, 0), id=36)
def safe(x0, y0, w=.62, h=.78, d=.55, door=1): # coffre ouvert et plein ; door : côté de la porte
    st = mat('safe', '#5a626c', .4, .5, coat=.2); dk = mat('safed', '#14161a', .8); t = .05; x1, y1 = x0 + w, y0 + d
    for a in ((x0, y0, 0, x0 + t, y1, h), (x1 - t, y0, 0, x1, y1, h), (x0, y0, 0, x1, y1, t), (x0, y0, h - t, x1, y1, h), (x0, y1 - t, 0, x1, y1, h)): box(*a, st, .01, id=161)
    box(x0 + t, y1 - t - .01, t, x1 - t, y1 - t, h - t, dk, 0, id=162); box(x0 + t, y0 + .05, h * .5, x1 - t, y1 - t, h * .5 + .02, st, 0, id=161)
    for r in range(2):
        for k in range(3 - r): a = x0 + t + .05 + k * .16 + r * .08; box(a, y0 + .06, h * .52 + r * .07, a + .14, y0 + .36, h * .52 + .062 + r * .07, gold, .012, id=163 + k)
    for r in range(3):
        for k in range(3): a = x0 + t + .03 + k * .16 + (r % 2) * .015; box(a, y0 + .06, t + r * .06, a + .145, y0 + .3, t + .052 + r * .06, mat('cash', '#6fa36a', .9), .004, id=166 + (k + r) % 2); box(a + .055, y0 + .055, t + r * .06, a + .085, y0 + .3, t + .054 + r * .06, cream, 0, id=168)
    hx = x1 if door > 0 else x0; a = math.radians(-68 * door); L = w; c = Vector((hx, y0, h / 2)); o = box(-L / 2, -.04, -h / 2, L / 2, .04, h / 2, st, .012, id=169); M = Matrix.Translation(c) @ Matrix.Rotation(a, 4, 'Z') @ Matrix.Translation((L / 2 * door * -1 * -1, 0, 0)); o.matrix_world = M
    for q, r_, m_, i_ in ((-.05, .09, gold, 170), (-.06, .03, steel, 171)): t_ = cyl(0, 0, -.015, .015, r_, m_, id=i_); t_.matrix_world = M @ Matrix.Translation((0, q * 1, 0)) @ Matrix.Rotation(math.pi / 2, 4, 'X')
    point((x0 + x1) / 2, y0 + .1, h * .9, 1.6, '#ffd080', .05)
def whisky(x, y, z):
    am = mat('amber', '#c8702a', .08, spec=.9, coat=1); cr = mat('cryst', '#cfe4ec', .08, spec=.9, coat=1); lathe([(.05, 0), (.052, .09), (.05, .1)], am, (x, y, z), id=172, seg=8); lathe([(.052, .1), (.045, .14), (.018, .16), (.018, .2), (.03, .205), (.03, .24), (.0, .25)], cr, (x, y, z), id=173, seg=8)
    cyl(x + .13, y - .03, z, z + .03, .03, am, id=172); cyl(x + .13, y - .03, z + .03, z + .075, .034, cr, id=173); cyl(x + .3, y, z, z + .02, .06, cr, id=174); rod((x + .27, y - .01, z + .035), (x + .4, y - .03, z + .04), .012, mat('cigar', '#6a3c1e', .8), id=175); ball(x + .405, y - .031, z + .04, .012, mat('ember', '#ff6a2a', .5, emit=5, ecol='#ff5a1a'), id=176, seg=6)
def portraitpic(tier): # l'homme au feutre des films (patron-1.png, patron-3.png, écrits par views.mjs) : un pixel de l'image par pixel de la pièce
    i = D.images.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), f'patron-{tier}.png')); a = np.empty(i.size[0] * i.size[1] * 4, np.float32); i.pixels.foreach_get(a); return a.reshape(i.size[1], i.size[0], 4)[::-1, :, :3]
def framed(x, z, w, h, pic, y=-.02, frame=None, t=.06, id=177, name=None, rough=.5):
    f = frame or gilt; box(x - w / 2 - t, y - .05, z - h / 2 - t, x + w / 2 + t, y + .02, z + h / 2 + t, f, .02, id=id); box(x - w / 2 - .012, y - .055, z - h / 2 - .012, x + w / 2 + .012, y - .02, z + h / 2 + .012, mat('mount', '#1c1210', .8), 0, id=id + 1); quad((x - w / 2, y - .058, z - h / 2), (x + w / 2, y - .058, z - h / 2), (x + w / 2, y - .058, z + h / 2), (x - w / 2, y - .058, z + h / 2), mat(name or f'pic{id}', '#ffffff', rough, img=image(name or f'pic{id}', pic)), id=id + 2)
def paper(x, z, w, h, pic, name, y=-.012, rot=0, id=180):
    o = quad((-w / 2, 0, -h / 2), (w / 2, 0, -h / 2), (w / 2, 0, h / 2), (-w / 2, 0, h / 2), mat(name, '#ffffff', .8, img=image(name, pic)), id=id); o.location = (x, y, z); o.rotation_euler = (0, rot, 0); return o
def eviltable(x0, x1, y, d=.5, h=.76, shelf=.36, cart=False): # la table des méfaits, laquée noire ; rend les places des six objets
    m = steel if cart else iron; tr = steel if cart else mat('etrim', '#8a7440', .4, .9); lz = .08 if cart else 0; top = mat('cartt', '#5c646c', .35, .7) if cart else iron
    for x in (x0 + .03, x1 - .03):
        for yy in (y + .03, y + d - .03):
            if cart: rod((x, yy, lz), (x, yy, h + .04), .018, m, id=185); torus(x, yy, .05, .035, .016, black, (0, math.pi / 2, 0), id=186, seg=14)
            else: box(x - .03, yy - .03, 0, x + .03, yy + .03, h, m, .008, id=185)
    for z in (h, shelf): box(x0 - (.0 if cart else .03), y - (.0 if cart else .03), z - .045, x1 + (.0 if cart else .03), y + d + .02, z, top, .008, id=187); box(x0 - .032, y - .034, z - .03, x1 + .032, y - .028, z - .016, tr, 0, id=188)
    if cart: rod((x1 + .06, y + .02, h + .06), (x1 + .06, y + d - .02, h + .06), .014, m, id=185)
    w = (x1 - x0) / 3; return [((x0 + w * (k + .5)), y + d * .42, z) for z in (h, shelf) for k in range(3)]
def shelf2(x0, x1, z, W_, d=.24, id=150, br=None): # étagère murale sur consoles
    box(x0, -d, z - .035, x1, 0, z, W_['x'], .008, id=id)
    for x in (x0 + .16, x1 - .16): box(x - .025, -d + .05, z - .05, x + .025, 0, z - .035, br or W_['y'], 0, id=id + 1); box(x - .025, -.04, z - .2, x + .025, 0, z - .035, br or W_['z'], .004, id=id + 1); rod((x, -d + .06, z - .05), (x, -.03, z - .18), .016, br or W_['z'], id=id + 1)
def crate(x0, x1, y0, y1, z0, z1, W_, id=190):
    box(x0 + .02, y0 + .02, z0, x1 - .02, y1 - .02, z1, W_['x'], .004, id=id); n = 3; hh = (z1 - z0) / n
    for k in range(n): box(x0 + .015, y0, z0 + k * hh + .008, x1 - .015, y0 + .02, z0 + (k + 1) * hh - .008, W_['x'], .004, id=id + 1 + k % 2)
    for x in (x0, x1 - .06): box(x, y0 - .015, z0, x + .06, y0 + .01, z1, W_['z'], .004, id=id + 3)
CAM = {}
def cam(W, H, camz, dist, wb, hor): CAM.update(W=W, H=H, camz=camz, dist=dist, wb=wb, hor=hor); setup(W, H, (0, -dist, camz), 36 * dist / wb, shift=(0, -(H / 2 - hor) / W))
def P(x, y, z): c = CAM; d = c['dist'] + y; k = c['W'] / c['wb'] * c['dist'] / d; return [round(c['W'] / 2 + x * k, 1), round(c['hor'] + (c['camz'] - z) * k, 1)]
def medals(x0, x1, y, h=.74, an=24, d=.74, inset=.05): # les neuf médailles couchées sur la vitrine : 4 au fond, 5 devant
    an = math.radians(an); f = lambda u, v: P(x0 + inset + (x1 - x0 - 2 * inset) * u, y + d * v * math.cos(an), h + d * v * math.sin(an) + .02); return [f((k + .5) / 4 * .86 + .07, .68) for k in range(4)] + [f((k + .5) / 5 * .94 + .03, .27) for k in range(5)]

# ---------- Le repaire du niveau 2 : store, lampe de billard, espadon, alcools derrière les livres, caisses ----------
def blinds(x0, x1, y, z0, z1, m, id): # store à lames, descendu jusqu'à z0
    n = round((z1 - z0) / .085)
    for i in range(n): z = z1 - (i + .5) * (z1 - z0) / n; box(x0, y - .036, z - .006, x1, y + .036, z + .006, m, 0, rot=(math.radians(38), 0, 0), id=id + i % 2)
    box(x0 - .005, y - .03, z0 - .05, x1 + .005, y + .03, z0 - .015, m, .006, id=id); [rod((x, y - .045, z0 - .02), (x, y - .045, z1), .007, cream, id=28) for x in (x0 + (x1 - x0) * .16, x1 - (x1 - x0) * .16)]
    rod((x1 - .06, y - .06, z0 - .3), (x1 - .06, y - .06, z1), .006, cream, id=28); ball(x1 - .06, y - .06, z0 - .32, .022, gold, id=28, seg=8)
def billiard(x, y, top, z, w=1.5, power=60): # trois abat-jour de verre vert sur une barre de laiton
    g = mat('vertv', '#1f8a58', .15, coat=1, emit=.5, ecol='#2fbf78'); inn = mat('opal', '#fff4dc', .5, emit=5, ecol='#ffe0a8')
    for s in (-1, 1): rod((x + s * w * .36, y, z + .16), (x + s * w * .36, y, top), .009, brass, id=31)
    rod((x - w / 2, y, z + .16), (x + w / 2, y, z + .16), .022, brass, id=32); [ball(x + s * w / 2, y, z + .16, .036, brass, id=32, seg=10) for s in (-1, 1)]
    for k in (-1, 0, 1):
        cx = x + k * w * .36; rod((cx, y, z + .16), (cx, y, z + .06), .016, brass, id=33); lathe([(.21, -.14), (.17, -.05), (.09, .03), (.035, .06)], g, (cx, y, z), id=34 + (k + 1) % 2); lathe([(.215, -.145), (.215, -.128)], brass, (cx, y, z), id=33); ball(cx, y, z - .11, .062, inn, id=36, seg=12)
        point(cx, y, z - .24, power / 3, '#ffd9a0', .12)
def swordfish(x0, x1, y, z): # l'espadon empaillé : corps x0..x1, rostre à gauche
    L = x1 - x0; back = mat('espd', '#5688b0', .3, coat=.6); bel = mat('espv', '#cdd6d4', .3, coat=.6); bm = bmesh.new(); prof = [(0, .012), (.1, .018), (.2, .026), (.28, .04), (.33, .085), (.4, .125), (.5, .145), (.6, .135), (.7, .105), (.8, .07), (.88, .038), (.93, .026)]; g = []; bend = lambda u: z + .1 * math.sin((u - .2) * 2.4)
    for u, r in prof: g.append([bm.verts.new((x0 + L * u, y - .02 - r * .75 * max(-.25, math.cos(a)), bend(u) + r * math.sin(a))) for a in [2 * math.pi * k / 20 for k in range(20)]])
    for p, q in zip(g, g[1:]):
        for k in range(20): bm.faces.new((p[k], p[(k + 1) % 20], q[(k + 1) % 20], q[k]))
    o = obj(bm, back, smooth=True, id=110); o.data.materials.append(bel)
    for f in o.data.polygons: c = f.center; f.material_index = 1 if c.z < bend((c.x - x0) / L) - .012 else 0
    finm = mat('espf', '#3c5a74', .7, spec=.15)
    def fin(pts, id, m=finm):
        bm = bmesh.new(); f = [bm.verts.new((x0 + L * u, y - .05, bend(u) + h)) for u, h in pts]; b = [bm.verts.new((v.co.x, v.co.y + .03, v.co.z)) for v in f]; bm.faces.new(f); bm.faces.new(b[::-1]); n = len(f); [bm.faces.new((f[i], b[i], b[(i + 1) % n], f[(i + 1) % n])) for i in range(n)]; obj(bm, m, id=id)
    fin([(.37, .1), (.44, .13), (.47, .15), (.455, .24), (.47, .34), (.42, .29), (.385, .2)], 111); fin([(.92, .02), (.95, .1), (1.0, .27), (.985, .12), (.965, 0), (.985, -.12), (1.0, -.27), (.95, -.1), (.92, -.02)], 111); fin([(.4, -.1), (.44, -.11), (.5, -.3), (.43, -.22)], 112); fin([(.72, -.08), (.76, -.07), (.8, -.17), (.74, -.13)], 112)
    ball(x0 + L * .335, y - .085, bend(.335) + .025, .022, mat('oeil', '#f4e8c0', .3), id=113, seg=10); ball(x0 + L * .334, y - .104, bend(.335) + .025, .012, black, id=114, seg=8)
def barshelf(x0, x1, y, z, h): # un rayon de bouteilles, éclairé du fond
    ms = [mat('bt%d' % i, c, .08, spec=.9, coat=1) for i, c in enumerate(('#c8702a', '#2c6a44', '#d8c08a', '#8a3a1c', '#d0dcd8'))]; r_ = random.Random(int(z * 100)); x = x0 + .05; k = 0
    box(x0 - .02, -.075, z, x1 + .02, -.06, z + h - .05, mat('fondbar', '#d89a4a', .8, emit=.5, ecol='#ffb45a'), 0, id=220)
    while x < x1 - .03: q = r_.uniform(.032, .045); hh = r_.uniform(.19, .28); lathe([(q, 0), (q, hh * .55), (q * .36, hh * .74), (q * .36, hh), (q * .45, hh + .01)], ms[(k * 2 + r_.randrange(2)) % 5], (x, y + .15, z), id=221 + k % 3, seg=10); x += q * 2 + .022; k += 1
    area((x0 + x1) / 2, y + .1, z + h - .05, x1 - x0, .05, 2.4, '#ffc070')
def contraband(x0, x1, y, W_, Wd): # caisses empilées, celle du dessus ouverte : paille et goulots
    crate(x0, x1, y, -.08, 0, .52, W_, 120); a, b = x0 + .1, x1 - .16; crate(a, b, y + .04, -.12, .52, .92, W_, 125)
    straw = mat('paille', '#c8a24c', 1); r_ = random.Random(5); g = mat('bt1', '#2c6a44'); box(a + .04, y + .08, .86, b - .04, -.16, .93, straw, .02, id=130 + 7)
    for i in range(46): p = (r_.uniform(a + .02, b - .02), r_.uniform(y + .03, y + .5), .92 + r_.uniform(0, .05)); rod(p, (p[0] + r_.uniform(-.1, .1), p[1] + r_.uniform(-.06, .03), p[2] + r_.uniform(-.05, .07)), .005, straw, id=137, seg=4)
    for i in range(4): cx = a + .13 + i * (b - a - .26) / 3; lathe([(.045, 0), (.045, .06), (.018, .13), (.018, .22), (.023, .23)], g, (cx, y + .22 + .1 * (i % 2), .92), (0, math.radians((-6, 4, -3, 8)[i]), 0), id=138 + i % 2, seg=10); 
# ---------- Le salon du niveau 3 : rideaux violets sur tringle, panthère noire ----------
def curtainrod(x0, x1, y, z, w):
    rod((x0, y, z), (x1, y, z), .03, gold, id=27); [ball(x, y, z, .062, gold, id=28, seg=14) for x in (x0, x1)]; [torus(x, y, z - .012, .05, .011, gold, (0, math.pi / 2, 0), id=29, seg=16) for s in (0, 1) for x in [(x0 + .1 + k * w / 8) if not s else (x1 - .1 - k * w / 8) for k in range(8)]]
def panther(x, y, h, s=1): # panthère de porcelaine noire, assise sur son socle, la tête de profil
    p = mat('panth', '#24222c', .3, spec=.7, coat=.5); pl = mat('plinth', '#26262e', .2, coat=.8); box(x - .27 * s, y - .22 * s, 0, x + .27 * s, y + .22 * s, h, pl, .012, id=230); box(x - .29 * s, y - .24 * s, h - .04, x + .29 * s, y + .24 * s, h, gold, .008, id=231); b = h
    Q = lambda dx, dy, dz: (x + dx * s, y + dy * s, b + dz * s)
    B_ = lambda dx, dy, dz, r, sc=(1, 1, 1), id=232, m=p: ball(*Q(dx, dy, dz), r * s, m, sc=sc, id=id, seg=22)
    B_(.12, .02, .17, .17, (.9, .9, 1.0)); B_(.06, .01, .33, .145, (.9, .85, 1.35)); B_(-.03, -.01, .5, .115, (.95, .9, 1.25)) # croupe, dos, poitrail
    B_(.12, -.12, .12, .12, (1.1, .6, 1.0), 233); B_(-.0, -.17, .03, .05, (1.8, .8, .6), 233) # cuisse et patte arrière
    for t, i in ((-1, 234), (1, 232)): rod(Q(-.08, t * .06, .46), Q(-.13, t * .065, .05), .05 * s, p, r2=.034 * s, id=i); B_(-.155, t * .065, .03, .042, (1.45, .9, .7), i)
    rod(Q(-.04, -.01, .52), Q(-.085, -.05, .72), .09 * s, p, r2=.078 * s, id=232) # cou
    B_(-.1, -.03, .795, .1, (1.08, .95, .95), 235); B_(-.238, -.035, .757, .058, (1.0, .95, .86), 235); B_(-.243, -.04, .775, .013, m=mat('truffe', '#6a5a62', .5), id=237) # tête de profil, museau, truffe
    for t, i in ((-1, 236), (1, 240)): ball(*Q(-.06 + .035 * (t > 0), -.03 + t * .05, .885), .034 * s, p, sc=(.8, .5, 1.2), id=i, seg=12)
    B_(-.155, -.118, .815, .0145, (1.4, 1, .8), m=mat('yeuxp', '#7dffb0', .5, emit=2.2, ecol='#5affa0'), id=237)
    torus(*Q(-.07, -.035, .66), .09 * s, .016 * s, gold, (math.radians(-18), math.radians(-14), 0), id=238); ball(*Q(-.1, -.13, .625), .022 * s, gold, id=238, seg=8)
    tube([Q(.26, -.0, .1), Q(.3, -.1, .035), Q(.2, -.2, .03), Q(.04, -.225, .03), Q(-.06, -.2, .04)], .024 * s, p, id=239)
    area(x - .5, y - 1.0, 2.5, .4, .4, 14, '#ffe2c0', (math.radians(28), math.radians(-12), 0))
