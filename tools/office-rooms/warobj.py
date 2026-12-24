# Les trois objets des défenses, posés sur la table du QG : la balance des avocats, la machine à écrire de la presse, le cadenas de la sûreté.
# python warobj.py <dossier> <avocats|presse|surete> [rayons par pixel, 96] ; puis warexport.py.
import sys, os, math, random; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
OUT, WHICH, SPP = sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 96; os.makedirs(OUT, exist_ok=True)
from kit import *
import kit
reset(); kit._m.clear(); random.seed(3)
from shadow import *
W, H, U = 100, 94, 5.0 # pixels du dessin ; U : largeur en unités
ink = mat('ink', '#20262c', .5); paper = mat('paper', '#f6f0e0', .8); leaR = mat('leaR', '#7a2230', .4, coat=.3); leaG = mat('leaG', '#23503c', .4, coat=.3); page = mat('page', '#e9dcbc', .85); wd, wdd = woods('w', '#7a4522', '#4c2a14', .3, .5)
R90 = math.pi / 2
def lawyers():
    for z, m, dx, r, w in ((0, leaR, 0, .05, 3.0), (.52, leaG, .1, -.06, 2.7)): # deux gros codes
        def b(x0, y0, z0, x1, y1, z1, mm, bev=.03, id=None):
            o = box(x0, y0, z0, x1, y1, z1, mm, bev, id=id, seg=2); c = o.location.copy(); o.location = (c.x * math.cos(r) - c.y * math.sin(r) + dx, c.x * math.sin(r) + c.y * math.cos(r), c.z + z); o.rotation_euler = (0, 0, r)
        h = w / 2; b(-h, -1, 0, h, 1, .07, m, id=1); b(-h, -1, .43, h, 1, .5, m, id=2); b(-h + .07, -.93, .06, h - .07, .95, .44, page, .01, id=3); b(-h - .02, -1.03, 0, h, -.93, .5, m, .06, id=4)
        for x in (-h * .72, -h * .52, h * .52, h * .72): b(x - .035, -1.05, .02, x + .035, -.98, .48, gold, .01, id=5)
        b(-h * .34, -1.05, .14, h * .34, -.99, .36, gold, .01, id=5)
    z0 = 1.02; lathe([(.72, 0), (.74, .07), (.6, .14), (.3, .2), (.14, .3), (.1, .42), (.15, .5), (.085, .6), (.07, 1.7), (.12, 1.78), (.07, 1.86), (.06, 2.35), (.13, 2.42), (.13, 2.5), (.05, 2.58), (.09, 2.68), (.0, 2.8)], gold, (.1, .1, z0), id=10)
    t = math.radians(7); zb = z0 + 2.3; L = 1.42; ends = [(.1 + s * L * math.cos(t), zb + s * L * math.sin(t)) for s in (-1, 1)]
    tube([(ends[0][0], .1, ends[0][1]), (ends[0][0] + .35, .1, ends[0][1] + .16), (.1 - .35, .1, zb - .0), (.1, .1, zb + .04), (.1 + .35, .1, zb + .1), (ends[1][0] - .35, .1, ends[1][1] + .12), (ends[1][0], .1, ends[1][1])], .062, gold, id=11)
    for x, z in ends:
        ball(x, .1, z, .1, gold, id=12, seg=12); zp = z - 1.25
        for k in range(3): a = k * 2 * math.pi / 3 + .5; rod((x, .1, z - .06), (x + .56 * math.cos(a), .1 + .56 * math.sin(a), zp), .021, gold, id=13, seg=6)
        lathe([(0, -.2), (.25, -.17), (.48, -.07), (.6, .02), (.62, .03), (.56, .02), (.4, -.07), (0, -.13)], gold, (x, .1, zp), id=14 + int(x > 0))
    # le marteau, couché devant
    m = Matrix.Rotation(math.radians(22), 4, 'Z'); p = lambda x, y, z: tuple(m @ Vector((x, y, 0)) + Vector((.65, -1.75, z)))
    rod(p(-1.55, 0, .16), p(.2, 0, .34), .085, wd['x'], .07, id=20); rod(p(.25, -.5, .34), p(.25, .5, .34), .32, wd['y'], id=21, seg=24)
    for y in (-.5, .5): rod(p(.25, y - .07, .34), p(.25, y + .07, .34), .36, wdd['y'], id=22, seg=24)
    for y in (-.2, .2): rod(p(.25, y - .03, .34), p(.25, y + .03, .34), .335, gold, id=23, seg=24)
def press():
    body = mat('body', '#1f2a30', .25, coat=.7, spec=.6); trim = chrome; key = mat('key', '#f1e8d2', .4); rib = mat('rib', '#a5212b', .6)
    bm = bmesh.new(); prof = [(-1.75, .0), (-1.75, .32), (-.35, .82), (-.2, 1.5), (.75, 1.62), (1.0, 1.4), (1.0, 0)] # le profil, extrudé en largeur
    A = [bm.verts.new((-1.62, y, z)) for y, z in prof]; B = [bm.verts.new((1.62, y, z)) for y, z in prof]; bm.faces.new(A); bm.faces.new(B[::-1])
    for i in range(len(prof)): j = (i + 1) % len(prof); bm.faces.new((A[i], B[i], B[j], A[j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); bmesh.ops.bevel(bm, geom=bm.edges[:], offset=.09, segments=3, affect='EDGES'); obj(bm, body, id=1)
    box(-1.7, -1.85, -.02, 1.7, 1.05, .1, body, .04, id=2); box(-1.45, -1.62, .33, 1.45, -.45, .4, ink, .02, rot=(math.atan2(.5, 1.4), 0, 0), id=3)
    for r in range(4): # quatre rangées de touches rondes, cerclées de métal
        y = -1.55 + r * .32; z = .43 + r * .125; n = 10 - (r == 3)
        for i in range(n): x = (i - (n - 1) / 2) * .285 + (r % 2) * .07; cyl(x, y, z, z + .1, .125, trim, seg=12, id=4); cyl(x, y - .004, z + .09, z + .13, .1, key if (i, r) != (9, 1) else rib, seg=12, id=5 + (i + r) % 2)
    box(-.75, -1.83, .24, .75, -1.68, .34, key, .04, id=5)
    lathe([(.0, .0), (.68, .0), (.72, .04), (.72, .07), (.66, .08), (.0, .02)], mat('ring', '#59636c', .5, .6), (0, -.22, 1.12), (math.radians(62), 0, 0), id=7); lathe([(0, 0), (.62, 0)], ink, (0, -.27, 1.15), (math.radians(62), 0, 0), id=8)
    for i in range(9): a = math.pi * (i + 1) / 10; rod((0, -.34, 1.0), (.6 * math.cos(a), -.3 + .05, 1.0 + .5 * math.sin(a)), .018, trim, id=9, seg=6)
    box(-.55, -.3, .62, .55, -.18, .74, gold, .02, id=10)
    box(-1.75, .15, 1.56, 1.75, .75, 1.72, trim, .03, id=11); rod((-1.85, .42, 1.86), (1.85, .42, 1.86), .24, ink, id=12, seg=20)
    for s in (-1, 1): rod((s * 1.85, .42, 1.86), (s * 2.08, .42, 1.86), .2, body, id=13, seg=16)
    rod((-1.7, .3, 1.9), (-2.1, -.25, 2.12), .045, trim, id=14)
    n, w = 96, 72; a = np.ones((n, w, 3)) * np.array([.97, .95, .89]); r = np.random.default_rng(5)
    a[8:15, 14:58] = .15; a[8:15, 34:37] = .95
    for y in range(24, 80, 7):
        x = 8
        while x < 62: l = int(r.integers(4, 12)); a[y:y + 3, x:min(64, x + l)] = .32; x += l + 3
    pm = mat('sheet', '#ffffff', .85, img=image('sheet', np.clip(a, 0, 1)), nofilter=False); g = []; bm = bmesh.new(); uv = bm.loops.layers.uv.new('u'); N = 14
    for j in range(N + 1): t = j / N; g.append([bm.verts.new((x, .22 + .55 * t * t, 1.95 + 1.62 * t)) for x in (-1.12, 1.12)])
    for j in range(N):
        f = bm.faces.new((g[j][0], g[j][1], g[j + 1][1], g[j + 1][0]))
        for l, c in zip(f.loops, ((0, j / N), (1, j / N), (1, (j + 1) / N), (0, (j + 1) / N))): l[uv].uv = c
    obj(bm, pm, id=15); rod((-1.3, .16, 2.08), (1.3, .16, 2.08), .035, trim, id=16)
    for x in (-.8, .8): cyl(x, .17, 2.0, 2.16, .09, ink, rot=(0, R90, 0), seg=12, id=17)
def security(): # un gros cadenas de laiton, fermé : anse d'acier, serrure noire (choix du propriétaire 2026-12-24 : la casquette et la radio ne se lisaient pas)
    bra = mat('bra', '#f0b545', .38, .3, spec=.6, coat=.3); brd = mat('brd', '#b87f26', .45, .4); stl = mat('stl', '#c3cdd6', .2, .85, spec=.7); hole = mat('hole', '#0a0c10', .6)
    tl = Matrix.Translation((0, 0, 0)) @ Matrix.Rotation(math.radians(-15), 4, 'Z')
    def put(o): o.matrix_world = tl @ Matrix.LocRotScale(o.location, o.rotation_euler, o.scale); return o
    w, h, d = 1.42, 2.05, .55 # demi-largeur, hauteur, demi-épaisseur du corps
    def slab(w, z0, z1, y0, y1, r, m, bev, id): # une plaque aux coins ronds, dressée
        bm = bmesh.new(); p = []
        for cx, cz, a0 in ((w - r, z1 - r, 0), (-w + r, z1 - r, 90), (-w + r, z0 + r, 180), (w - r, z0 + r, 270)):
            for k in range(9): a = math.radians(a0 + k * 11.25); p.append((cx + r * math.cos(a), cz + r * math.sin(a)))
        f = [bm.verts.new((x, y0, z)) for x, z in p]; g = [bm.verts.new((x, y1, z)) for x, z in p]; bm.faces.new(f); bm.faces.new(g[::-1])
        for i in range(len(p)): j = (i + 1) % len(p); bm.faces.new((f[j], f[i], g[i], g[j]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); bmesh.ops.bevel(bm, geom=[e for e in bm.edges if abs(e.verts[0].co.y - e.verts[1].co.y) < 1e-6], offset=bev, segments=3, affect='EDGES'); return put(obj(bm, m, id=id))
    slab(w, 0, h, -d, d, .34, bra, .1, 1); slab(w - .2, .2, h - .2, -d - .05, -d + .06, .22, brd, .03, 2); slab(w - .27, .27, h - .27, -d - .075, -d + .06, .18, bra, .03, 3)
    a = [math.pi * k / 20 for k in range(21)]; R = .9; zs = h + .55
    put(tube([(R, 0, h - .3), (R, 0, h + .2)] + [(R * math.cos(t), 0, zs + R * math.sin(t)) for t in a] + [(-R, 0, h + .2), (-R, 0, h - .3)], .235, stl, id=4, seg=16))
    for x in (-R, R): put(cyl(x, 0, h - .04, h + .1, .34, brd, id=5, seg=24))
    y = -d - .08; put(cyl(0, y, .99 - .03, .99 + .05, .62, stl, rot=(R90, 0, 0), id=6, seg=40)); put(cyl(0, y - .05, .99 - .03, .99 + .03, .5, mat('esc', '#20262e', .4, .4), rot=(R90, 0, 0), id=7, seg=40))
    put(cyl(0, y - .09, 1.12 - .02, 1.12 + .02, .19, mat('kh', '#ffd98a', .5, emit=.9, ecol='#ffcf78'), rot=(R90, 0, 0), id=8, seg=24)); put(box(-.09, y - .11, .66, .09, y - .07, 1.1, mat('kh', '#ffd98a', .5), 0, id=8))
dict(avocats=lawyers, presse=press, surete=security)[WHICH]()
cz = dict(avocats=1.6, presse=1.52, surete=1.5)[WHICH]; pitch = math.radians(27); setup(W, H, (0, 0, 0), 50); c = C.scene.camera; c.data.type = 'ORTHO'; c.data.ortho_scale = U; d = Vector((0, -math.cos(pitch), math.sin(pitch))); c.location = Vector((0, -.2, cz)) + d * 20; c.rotation_euler = (math.pi / 2 - pitch, 0, 0); c.data.clip_end = 60
floor = quad((-12, -12, 0), (12, -12, 0), (12, 12, 0), (-12, 12, 0), mat('tbl', '#0a2656', .5), id=250)
area(2.4, -2.5, 6.5, 2.2, 2.2, 520, '#ffe0b4')
l = G['lamps'][0]; l.rotation_euler = (Vector((0, 0, 1)) - l.location).to_track_quat('-Z', 'Y').to_euler()
r = area(-4, 3, 4.5, 1.5, 1.5, 180, '#ffd0a0'); r.rotation_euler = (Vector((0, 0, 1)) - r.location).to_track_quat('-Z', 'Y').to_euler()
b = area(0, -2, .02, 9, 7, 150, '#4a90ff', rot=(math.pi, 0, 0), group='glass'); b.visible_glossy = True
area(0, -9, 5, 6, 4, 260, '#fff2e0', rot=(math.radians(62), 0, 0), group='fill')
s = C.scene; w = s.world.node_tree.nodes['Background']
s.render.image_settings.file_format = 'OPEN_EXR'; s.render.image_settings.color_depth = '32'; s.cycles.samples = SPP; s.cycles.use_denoising = False; res = {}
emis = [(m, m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'], m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value) for m in D.materials if m.use_nodes and 'Principled BSDF' in m.node_tree.nodes and m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value > 0]
def shot(name): s.render.filepath = f'{OUT}/{WHICH}-{name}.exr'; bpy.ops.render.render(write_still=True); res[name] = read(s.render.filepath)
floor.hide_render = True
for g in ('lamps', 'glass', 'fill'):
    for k, v in G.items():
        for o in v: o.hide_render = k != g
    for m, sock, e_ in emis: sock.default_value = e_ if g == 'lamps' else 0
    w.inputs[1].default_value = .22 if g == 'fill' else 0; w.inputs[0].default_value = (1, .85, .7, 1); shot(g)
for k, v in G.items():
    for o in v: o.hide_render = k != 'lamps'
w.inputs[1].default_value = 0; floor.hide_render = False; floor.is_shadow_catcher = True; shot('sh'); floor.hide_render = True
s.cycles.samples = 1
for name in ('id', 'nor'):
    m = D.materials.new('ov-' + name); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); e = t.nodes.new('ShaderNodeEmission'); ou = t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(e.outputs[0], ou.inputs[0])
    if name == 'id':
        for o in s.collection.objects:
            if 'oid' in o: k = int(o['oid']); o.color = ((k * 37 % 251) / 251, (k * 91 % 241) / 241, (k % 239) / 239, 1)
        n = t.nodes.new('ShaderNodeObjectInfo'); t.links.new(n.outputs['Color'], e.inputs[0])
    else:
        n = t.nodes.new('ShaderNodeNewGeometry'); a = t.nodes.new('ShaderNodeVectorMath'); a.operation = 'MULTIPLY_ADD'; a.inputs[1].default_value = (.5, .5, .5); a.inputs[2].default_value = (.5, .5, .5); t.links.new(n.outputs['Normal'], a.inputs[0]); t.links.new(a.outputs[0], e.inputs[0])
    C.view_layer.material_override = m; shot(name)
np.savez_compressed(f'{OUT}/{WHICH}.npz', **{k: v.astype(np.float32) for k, v in res.items()})
