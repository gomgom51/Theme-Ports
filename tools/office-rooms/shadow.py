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
def portraitpic(w=52, h=64): # le patron de l'ombre : chapeau, moustache, œillet rouge
    a = np.zeros((h, w, 3)); y, x = np.mgrid[0:h, 0:w]; C = lambda c: np.array([int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)]); d = np.hypot((x - 26) / 30, (y - 30) / 36); a[:] = C('#2a1a18'); a += (np.clip(1 - d, 0, 1) * .3)[..., None] * C('#a8643c'); cx = 26
    suit = (y > 42) & (np.abs(x - cx) < 9 + (y - 42) * 1.3); suit &= np.abs(x - cx) < 23; a[suit] = C('#343843'); a[suit & (x < cx - 8) & ((y - x) % 9 < 1)] = C('#4c5262'); a[(y > 42) & (np.abs(x - cx) < 6 - (y - 42) * .28)] = C('#f2ede0'); a[(y > 44) & (np.abs(x - cx) < 1.6)] = C('#a8182c')
    for s in (-1, 1): a[(y > 42) & (np.abs((x - cx) * s - (7 - (y - 42) * .2)) < 1.4) & (y < 62)] = C('#23262e')
    a[(np.abs(x - 13) < 2) & (np.abs(y - 51) < 2)] = C('#e0344a'); a[(y > 36) & (y < 45) & (np.abs(x - cx) < 4)] = C('#b07a56')
    f = ((x - cx) / 9.2) ** 2 + ((y - 29) / 12) ** 2 < 1; a[f] = C('#d9a07a'); a[f & (x > cx + 3)] = C('#b9805c'); a[f & (y > 36)] = C('#b48a72'); a[f & (np.abs(y - 25) < 1) & (np.abs(np.abs(x - cx) - 4) < 2.6)] = C('#1c1410'); a[(np.abs(y - 28) < .9) & (np.abs(np.abs(x - cx) - 4) < 1.1)] = C('#1c1410'); a[(np.abs(y - 34) < 1.4) & (np.abs(x - cx) < 5.4)] = C('#1c1410'); a[(np.abs(y - 37) < .6) & (np.abs(x - cx) < 2.6)] = C('#8a4a3c')
    a[(np.abs(x - cx - .5) < 1) & (y > 28) & (y < 33)] = C('#c08a64'); br = (np.abs(y - 20.5 - ((x - cx) / 16) ** 2 * -2) < 1.8) & (np.abs(x - cx) < 16); a[br] = C('#14100e'); a[(y > 8) & (y < 21) & (np.abs(x - cx) < 10 - np.clip(11 - y, 0, 9) * .8)] = C('#1e1814'); a[(y > 15.5) & (y < 19) & (np.abs(x - cx) < 10)] = C('#7a1a28'); return a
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
