# Boîte à outils : modeler une pièce en 3D (Blender sans fenêtre), la rendre lumière par lumière, au pixel du dessin.
import bpy, bmesh, math, os, random
import numpy as np
from mathutils import Vector, Matrix
D = bpy.data; C = bpy.context
def lin(h):
    if not isinstance(h, str): return tuple(h) if len(h) == 4 else (*h, 1)
    v = [int(h[i:i+2], 16) / 255 for i in (1, 3, 5)]
    return (*[x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in v], 1)
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
_m = {}
def mat(name, color, rough=.6, metal=0, spec=.4, coat=0, sheen=0, emit=0, ecol=None, img=None, wood=None, bump=0, scale=1, alpha_img=False, nofilter=True):
    if name in _m: return _m[name]
    m = D.materials.new(name); m.use_nodes = True; t = m.node_tree; p = t.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = lin(color); p.inputs['Roughness'].default_value = rough; p.inputs['Metallic'].default_value = metal
    p.inputs['Specular IOR Level'].default_value = spec; p.inputs['Coat Weight'].default_value = coat; p.inputs['Sheen Weight'].default_value = sheen
    if emit: p.inputs['Emission Color'].default_value = lin(ecol or color); p.inputs['Emission Strength'].default_value = emit
    if img is not None:
        n = t.nodes.new('ShaderNodeTexImage'); n.image = img; n.interpolation = 'Closest' if nofilter else 'Linear'
        t.links.new(n.outputs['Color'], p.inputs['Base Color'])
        if alpha_img: t.links.new(n.outputs['Alpha'], p.inputs['Alpha'])
    if wood: # veines : bruit étiré le long de l'axe `wood` (x, y ou z), en coordonnées de l'objet
        c2 = color if isinstance(color, str) else '#5a3620'
        tc = t.nodes.new('ShaderNodeTexCoord'); mp = t.nodes.new('ShaderNodeMapping'); no = t.nodes.new('ShaderNodeTexNoise'); cr = t.nodes.new('ShaderNodeValToRGB')
        s = {'x': (1.2, 16, 16), 'y': (16, 1.2, 16), 'z': (16, 16, 1.2)}[wood]; mp.inputs['Scale'].default_value = tuple(v * scale for v in s)
        no.inputs['Scale'].default_value = 1.6; no.inputs['Detail'].default_value = 3; no.inputs['Distortion'].default_value = .6
        a = lin(c2); cr.color_ramp.elements[0].position = .32; cr.color_ramp.elements[1].position = .7
        cr.color_ramp.elements[0].color = (*[v * .58 for v in a[:3]], 1); cr.color_ramp.elements[1].color = (*[min(1, v * 1.35) for v in a[:3]], 1)
        t.links.new(tc.outputs['Object'], mp.inputs['Vector']); t.links.new(mp.outputs['Vector'], no.inputs['Vector']); t.links.new(no.outputs[0], cr.inputs['Fac']); t.links.new(cr.outputs['Color'], p.inputs['Base Color'])
    _m[name] = m
    return m
def image(name, arr): # arr H × W × 3|4, 0..1 sRGB, ligne 0 en haut
    h, w = arr.shape[:2]; a = np.ones((h, w, 4), np.float32); a[..., :arr.shape[2]] = arr
    i = D.images.new(name, w, h, alpha=True); i.colorspace_settings.name = 'sRGB'; i.pixels.foreach_set(a[::-1].ravel()); i.update(); i.pack(); return i
_n = [0]
def obj(bm, m, loc=(0, 0, 0), rot=(0, 0, 0), smooth=False, name=None, id=None):
    me = D.meshes.new(name or 'o'); bm.normal_update(); bm.to_mesh(me); bm.free()
    if smooth:
        for f in me.polygons: f.use_smooth = True
    o = D.objects.new(name or 'o', me); C.scene.collection.objects.link(o); o.location = loc; o.rotation_euler = rot
    if m: me.materials.append(m)
    _n[0] += 1; k = id if id is not None else _n[0]
    o['oid'] = k
    return o
def box(x0, y0, z0, x1, y1, z1, m, bev=.012, rot=(0, 0, 0), pivot=None, id=None, seg=1):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    c = ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); s = (abs(x1 - x0), abs(y1 - y0), abs(z1 - z0))
    for v in bm.verts: v.co = Vector((v.co.x * s[0], v.co.y * s[1], v.co.z * s[2]))
    b = min(bev, min(s) * .45)
    if b > 0: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=b, segments=seg, affect='EDGES', profile=.5)
    return obj(bm, m, c, rot, id=id, smooth=seg > 1)
def cyl(x, y, z0, z1, r, m, r2=None, seg=20, rot=(0, 0, 0), id=None, smooth=True):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=abs(z1 - z0))
    o = obj(bm, m, (x, y, (z0 + z1) / 2), rot, id=id)
    if smooth:
        for f in o.data.polygons: f.use_smooth = len(f.vertices) == 4
    return o
def rod(a, b, r, m, r2=None, seg=12, id=None):
    a, b = Vector(a), Vector(b); d = b - a
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=d.length)
    o = obj(bm, m, (a + b) / 2, d.to_track_quat('Z', 'Y').to_euler(), id=id)
    for f in o.data.polygons: f.use_smooth = len(f.vertices) == 4
    return o
def ball(x, y, z, r, m, sc=(1, 1, 1), id=None, seg=24):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2, radius=r)
    for v in bm.verts: v.co = Vector((v.co.x * sc[0], v.co.y * sc[1], v.co.z * sc[2]))
    return obj(bm, m, (x, y, z), smooth=True, id=id)
def lathe(prof, m, loc=(0, 0, 0), rot=(0, 0, 0), seg=28, id=None, smooth=True): # prof : [(r, z), …]
    bm = bmesh.new(); rings = []
    for r, z in prof: rings.append([bm.verts.new((max(r, 1e-4) * math.cos(a), max(r, 1e-4) * math.sin(a), z)) for a in [2 * math.pi * i / seg for i in range(seg)]])
    for A, B in zip(rings, rings[1:]):
        for i in range(seg): bm.faces.new((A[i], A[(i + 1) % seg], B[(i + 1) % seg], B[i]))
    if prof[0][0] > 1e-3: bm.faces.new(rings[0][::-1])
    if prof[-1][0] > 1e-3: bm.faces.new(rings[-1])
    return obj(bm, m, loc, rot, smooth=smooth, id=id)
def tube(pts, r, m, seg=8, id=None, closed=False):
    cu = D.curves.new('c', 'CURVE'); cu.dimensions = '3D'; sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1)
    for p, q in zip(sp.points, pts): p.co = (*q, 1)
    sp.use_cyclic_u = closed; cu.bevel_depth = r; cu.bevel_resolution = seg // 4 + 1; cu.use_fill_caps = True
    o = D.objects.new('t', cu); C.scene.collection.objects.link(o); cu.materials.append(m); _n[0] += 1; o['oid'] = id if id is not None else _n[0]; return o
def torus(x, y, z, R, r, m, rot=(0, 0, 0), id=None, seg=32):
    bm = bmesh.new(); vs = []
    for i in range(seg):
        a = 2 * math.pi * i / seg; vs.append([bm.verts.new(((R + r * math.cos(b)) * math.cos(a), (R + r * math.cos(b)) * math.sin(a), r * math.sin(b))) for b in [2 * math.pi * j / 10 for j in range(10)]])
    for i in range(seg):
        for j in range(10): bm.faces.new((vs[i][j], vs[(i + 1) % seg][j], vs[(i + 1) % seg][(j + 1) % 10], vs[i][(j + 1) % 10]))
    return obj(bm, m, (x, y, z), rot, smooth=True, id=id)
def quad(p0, p1, p2, p3, m, id=None): # coins : bas gauche, bas droit, haut droit, haut gauche ; uv 0..1
    bm = bmesh.new(); f = bm.faces.new([bm.verts.new(p) for p in (p0, p1, p2, p3)]); uv = bm.loops.layers.uv.new('u')
    for l, c in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))): l[uv].uv = c
    return obj(bm, m, id=id)
def tuft(w, h, m, loc, rot=(0, 0, 0), dx=.15, depth=.045, round_=.12, top=0, id=None, wing=0, n=90): # dossier capitonné, face vers -y
    bm = bmesh.new(); nx, nz = n, int(n * h / w); g = []
    for j in range(nz + 1):
        r = []
        for i in range(nx + 1):
            u, v = i / nx * 2 - 1, j / nz; x = u * w / 2; z = v * h
            a, b = (x / dx + z / dx), (x / dx - z / dx)
            pil = abs(math.sin(a * math.pi / 2) * math.sin(b * math.pi / 2)) ** .45
            ed = min(1, (1 - abs(u)) * w / 2 / round_, (1 - v) * h / round_, v * h / round_ + .2); ed = math.sqrt(max(0, 1 - (1 - ed) ** 2))
            y = -(depth * pil * min(1, ed * 1.5) + .14 * ed) - wing * max(0, abs(u) - .7) * 1.2
            zz = z + top * (1 - u * u) * v
            r.append(bm.verts.new((x, y, zz)))
        g.append(r)
    for j in range(nz):
        for i in range(nx): bm.faces.new((g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i]))
    return obj(bm, m, loc, rot, smooth=True, id=id)

# ---------- Lumières ----------
G = {} # groupe -> liste d'objets lumineux ou de matières émissives
def area(x, y, z, sx, sy, power, col='#ffffff', rot=(0, 0, 0), group='lamps', cam=False):
    l = D.lights.new('a', 'AREA'); l.shape = 'RECTANGLE'; l.size = sx; l.size_y = sy; l.energy = power; l.color = lin(col)[:3]
    o = D.objects.new('a', l); o.location = (x, y, z); o.rotation_euler = rot; o.visible_camera = cam; C.scene.collection.objects.link(o); G.setdefault(group, []).append(o); return o
def point(x, y, z, power, col='#ffb060', r=.05, group='lamps', spot=None, rot=(0, 0, 0), blend=.5):
    l = D.lights.new('p', 'SPOT' if spot else 'POINT'); l.energy = power; l.color = lin(col)[:3]; l.shadow_soft_size = r
    if spot: l.spot_size = spot; l.spot_blend = blend
    o = D.objects.new('p', l); o.location = (x, y, z); o.rotation_euler = rot; o.visible_camera = False; C.scene.collection.objects.link(o); G.setdefault(group, []).append(o); return o
def sun(elev, azim, power, col='#ffffff', group='sun', soft=.6): # azim : 0 = pleine face depuis la fenêtre, + = vient de la droite
    l = D.lights.new('s', 'SUN'); l.energy = power; l.color = lin(col)[:3]; l.angle = math.radians(soft)
    d = Vector((-math.sin(azim) * math.cos(elev), -math.cos(azim) * math.cos(elev), -math.sin(elev)))
    o = D.objects.new('s', l); o.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler(); C.scene.collection.objects.link(o); G.setdefault(group, []).append(o); return o

def setup(W, H, cam, lens, shift=(0, 0), target=None):
    s = C.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.render.resolution_x = W; s.render.resolution_y = H; s.render.resolution_percentage = 100
    s.render.film_transparent = True; s.cycles.filter_width = .01; s.cycles.pixel_filter_type = 'BOX'; s.view_settings.view_transform = 'Raw' if False else 'Standard'
    s.cycles.max_bounces = 6; s.cycles.diffuse_bounces = 5; s.cycles.glossy_bounces = 3; s.cycles.transparent_max_bounces = 8; s.cycles.caustics_reflective = False; s.cycles.caustics_refractive = False; s.cycles.sample_clamp_indirect = 4
    c = D.cameras.new('c'); c.lens = lens; c.sensor_width = 36; c.sensor_fit = 'HORIZONTAL'; c.shift_x, c.shift_y = shift
    o = D.objects.new('c', c); o.location = cam; o.rotation_euler = (math.pi / 2, 0, 0); s.collection.objects.link(o); s.camera = o
    w = D.worlds.new('w'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[1].default_value = 0; s.world = w
def read(path):
    i = D.images.load(path); i.colorspace_settings.name = 'Non-Color'; w, h = i.size; a = np.empty(w * h * 4, np.float32); i.pixels.foreach_get(a); D.images.remove(i); return a.reshape(h, w, 4)[::-1]
def render(out, groups, spp=128):
    s = C.scene; s.render.image_settings.file_format = 'OPEN_EXR'; s.render.image_settings.color_depth = '32'
    s.cycles.samples = spp; s.cycles.use_denoising = True
    em = {g: [(o, o.energy) if False else o for o in v] for g, v in G.items()}
    res = {}
    emis = [(m, m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value) for m in D.materials if m.use_nodes and 'Principled BSDF' in m.node_tree.nodes and m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value > 0]
    for g in groups:
        for k, v in G.items():
            for o in v: o.hide_render = k != g
        for m, e in emis: m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = e if g == 'lamps' else 0
        s.render.filepath = f'{out}-{g}.exr'; bpy.ops.render.render(write_still=True); res[g] = read(s.render.filepath)
    # identités et normales : matière plate, un échantillon par pixel
    s.cycles.use_denoising = False; s.cycles.samples = 1
    for o in s.collection.objects:
        if 'cut' in o: o.hide_render = True
    for name in ('id', 'nor'):
        m = D.materials.new('ov-' + name); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); e = t.nodes.new('ShaderNodeEmission'); ou = t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(e.outputs[0], ou.inputs[0])
        if name == 'id':
            for o in s.collection.objects:
                if 'oid' in o: k = int(o['oid']); o.color = ((k * 37 % 251) / 251, (k * 91 % 241) / 241, (k % 239) / 239, 1)
            n = t.nodes.new('ShaderNodeObjectInfo'); t.links.new(n.outputs['Color'], e.inputs[0])
        else:
            n = t.nodes.new('ShaderNodeNewGeometry'); a = t.nodes.new('ShaderNodeVectorMath'); a.operation = 'MULTIPLY_ADD'; a.inputs[1].default_value = (.5, .5, .5); a.inputs[2].default_value = (.5, .5, .5)
            t.links.new(n.outputs['Normal'], a.inputs[0]); t.links.new(a.outputs[0], e.inputs[0])
        C.view_layer.material_override = m; s.render.filepath = f'{out}-{name}.exr'; bpy.ops.render.render(write_still=True); res[name] = read(s.render.filepath)
    C.view_layer.material_override = None
    np.savez_compressed(out + '.npz', **{k: v.astype(np.float32) for k, v in res.items()})
    return res
