# Les meubles communs aux bureaux, réglables (matières, place, taille). Tout en mètres ; la fenêtre est en y = 0, le visiteur en y < 0.
from kit import *
brass = mat('brass', '#d9a441', .28, .95); brassd = mat('brassd', '#a87a2c', .4, .9); black = mat('black', '#1a1a1e', .4); white = mat('white', '#e8e4da', .6); cream = mat('cream', '#efe4c8', .8); chrome = mat('chrome', '#dfe6ec', .15, 1)
def woods(name, light, dark, rough=.42, coat=.25):
    return {a: mat(name + a, light, rough, wood=a, coat=coat) for a in 'xyz'}, {a: mat(name + 'd' + a, dark, rough, wood=a, coat=coat) for a in 'xyz'}
def scaled(m, sx, sy): # répète l'image d'une matière
    t = m.node_tree; n = [x for x in t.nodes if x.type == 'TEX_IMAGE'][0]; uv = t.nodes.new('ShaderNodeTexCoord'); mp = t.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (sx, sy, 1); t.links.new(uv.outputs['UV'], mp.inputs['Vector']); t.links.new(mp.outputs['Vector'], n.inputs['Vector']); return m
def banker(x, y, z, power=9):
    lathe([(.1, 0), (.1, .015), (.03, .03), (.014, .05), (.014, .3), (.02, .31)], brass, (x, y, z), id=60)
    m = mat('jade', '#1f7a4c', .2, coat=.8, emit=.55, ecol='#2fae6a'); bm = bmesh.new(); vs = []
    for i in range(21): a = math.pi * i / 20; vs.append([bm.verts.new((sx * .17, -.085 * math.cos(a), .07 * math.sin(a))) for sx in (-1, 1)])
    for A, B in zip(vs, vs[1:]): bm.faces.new((A[0], A[1], B[1], B[0]))
    bm.faces.new([v[0] for v in vs]); bm.faces.new([v[1] for v in vs][::-1]); obj(bm, m, (x, y, z + .3), smooth=True, id=61)
    rod((x - .14, y, z + .315), (x + .14, y, z + .315), .012, mat('tube', '#fff1c8', .5, emit=16, ecol='#ffd9a0'), id=62); area(x, y, z + .3, .28, .1, power, '#ffcf8a')
def phone(x, y, z):
    box(x - .1, y - .08, z, x + .1, y + .08, z + .07, black, .03, id=66, seg=3); rod((x - .13, y + .01, z + .12), (x + .13, y + .01, z + .12), .02, black, id=67)
    for s in (-1, 1): ball(x + s * .12, y + .01, z + .1, .036, black, id=67)
    cyl(x, y - .075, z + .02, z + .05, .04, brass, rot=(math.radians(70), 0, 0), id=68)
def deedcase(x0, x1, y, W_, felt, trim, h=.74, an=24, d=.74):
    an = math.radians(an); wz = W_['z']; wx = W_['x']
    for x in (x0 + .06, x1 - .06):
        for yy in (y + .06, y + d - .1): box(x - .035, yy - .035, 0, x + .035, yy + .035, h - .02, wz, .008, id=130); box(x - .042, yy - .042, 0, x + .042, yy + .042, .06, trim, .004, id=129)
    box(x0 + .05, y + .05, .16, x1 - .05, y + d - .09, .2, wx, .005, id=131)
    def tilt(a0, a1, v0, v1, z0, z1, m, id, bev=.008):
        o = box(a0, v0, z0, a1, v1, z1, m, bev, id=id); c = o.location.copy(); o.location = (c.x, y + c.y * math.cos(an) - c.z * math.sin(an), h + c.y * math.sin(an) + c.z * math.cos(an)); o.rotation_euler = (an, 0, 0)
    tilt(x0, x1, 0, d, -.1, 0, wx, 132); tilt(x0 + .05, x1 - .05, .05, d - .05, 0, .006, felt, 133)
    for a in ((x0, x1, 0, .05), (x0, x1, d - .05, d), (x0, x0 + .05, 0, d), (x1 - .05, x1, 0, d)): tilt(*a, 0, .05, trim, 134, .01)
def trophycase(x0, x1, y0, y1, W_, Wd, back, trim, base=.62, shelves=(.62, 1.13), top=1.66, power=3.2):
    box(x0, y0, 0, x1, y1, base, W_['x'], .02, id=140); box(x0 - .04, y0 - .04, top, x1 + .04, y1, top + .12, W_['x'], .03, id=141); box(x0 - .045, y0 - .045, top - .012, x1 + .045, y1, top + .012, trim, .004, id=149); box(x0 - .01, y0 - .015, base - .03, x1 + .01, y1, base - .005, trim, .004, id=149)
    for x in (x0, x1 - .07): box(x, y0, base - .02, x + .07, y1, top + .02, W_['z'], .012, id=142); box(x + .025, y0 - .008, base, x + .045, y0 + .01, top, trim, 0, id=149)
    box(x0, y1 - .04, base - .02, x1, y1, top + .02, back, 0, id=143)
    n = 3; w = (x1 - x0 - .12) / n
    for a in range(n): box(x0 + .06 + a * w + .02, y0 - .02, .1, x0 + .06 + (a + 1) * w - .02, y0 + .02, base - .08, Wd['x'], .025, id=145); ball(x0 + .06 + (a + .5) * w, y0 - .035, (base + .05) / 2, .022, trim, id=146, seg=10)
    for z in shelves[1:]: box(x0 + .06, y0 + .06, z - .02, x1 - .06, y1 - .04, z, mat('shelf', '#bcd6d8', .1, spec=.8), 0, id=147)
    for z in list(shelves[1:]) + [top]: area((x0 + x1) / 2, y0 + .14, z - .05, x1 - x0 - .3, .04, power, '#ffe0b0'); box(x0 + .1, y0 + .05, z - .045, x1 - .1, y0 + .08, z - .022, mat('strip', '#fff0c8', .5, emit=3, ecol='#ffd59a'), 0, id=148)
