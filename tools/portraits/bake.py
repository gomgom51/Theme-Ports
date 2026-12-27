# Cuit les portraits que le jeu affiche : chaque personne dans tous ses états (bouche, paupières, sourcils, hochement, geste), en bande dessinée
# (160 × 160 seulement), rangée en calques dans web/js/ui/portraitdatacomic.js, en anime, 160 × 160 et 80 × 80, dans portraitdata160.js et
# portraitdata.js, et en tatouage, portraitdatatattoo160.js et portraitdatatattoo.js ; et les quatre humeurs du capitaine du joueur. Le jeu ne fait que poser les calques (ui/portraits.js). Chaque combinaison est recomposée et comparée à la peinture directe : un pixel d'écart arrête tout.
# Usage : python3 tools/portraits/bake.py [comic] [160] [80] [tattoo160] [tattoo80]   (numpy et Pillow ; vingt secondes chacun, les cinq sans
# rien préciser ; à refaire après toute retouche de stills/ ou d'un dessin)
import re, sys
from itertools import product
from multiprocessing import Pool
import numpy as np
import comic
import tattoo
from captains import MOODS, captain
from faces160 import paint160
from faces80 import paint80
from kit import HERE, load

TALK = ('close', 'half', 'open', 'oh')
# Par personne : ses bouches en plus de 'rest' ; ses sourcils se lèvent ; son geste (gy = -1) ; aussi détourée (stills/cut-*.png : les cinq
# conseillers, sur le bouton « Conseil » du panneau de commande).
PEOPLE = dict(
    lucia=(TALK, 1, 1, 0), hector=(TALK, 1, 0, 0), akinyi=(TALK, 1, 0, 0), zafir=(TALK, 1, 1, 0), max=(TALK, 1, 1, 1), petruta=((*TALK, 'bine'), 0, 0, 1),
    grace=(TALK, 1, 0, 1), leo=(TALK, 1, 0, 1), viktor=(('close', 'half', 'open'), 0, 0, 1), augustin=(TALK, 1, 0, 0))
# Un signe par couleur (ni chiffre, ni guillemet, ni \) ; « signe + nombre » = le signe répété ; l'espace = rien ici ; ABOVE = le pixel du dessus.
SIGNS = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ!#$%&()*+,-./:;<=>?@[]^_{|}àâäçèéêëîïôöùûüÀÂÄÇÈÉÊËÎÏÔÖÙÛÜαβγδεζηθικλμνξπρσςτυφχψωΓΔΘΛΞΠΣΦΨΩбвгджзийклмнптфцчшщъыьэюя'
ABOVE = '~'

def ints(a): a = a.astype(np.int64); return (a[..., 0] << 16 | a[..., 1] << 8 | a[..., 2]).ravel()
def pack(v, n, pal):  # v : la couleur de chaque pixel (-1 : rien), de gauche à droite et de haut en bas
    s = []
    i = 0
    while i < len(v):
        j = i + 1
        while j < len(v) and v[j] == v[i]: j += 1
        k = i
        while i >= n and k < len(v) and v[k] == v[k - n]: k += 1
        if k > j: s.append((ABOVE, k - i)); i = k; continue
        if v[i] >= 0 and v[i] not in pal: pal.append(v[i])
        s.append((' ' if v[i] < 0 else SIGNS[pal.index(v[i])], j - i)); i = j
    return re.sub(r' \d*$', '', ''.join(c + (str(k) if k > 2 else c * (k - 1)) for c, k in s))
def unpack(code, n, pal):
    v = np.full(n * n, -1); at = 0
    for c, k in re.findall(r'(\D)(\d*)', code):
        for _ in range(int(k or 1)):
            v[at] = v[at - n] if c == ABOVE else -1 if c == ' ' else pal[SIGNS.index(c)]; at += 1
    return v
def runs(m):  # un contour : longueurs alternées dehors, dedans
    v = np.concatenate([[False], m.ravel()]); at = np.flatnonzero(np.diff(v.astype(int), append=2)); return ' '.join(str(k) for k in np.diff(np.concatenate([[0], at])))
EYES = [('half', 0), ('closed', 0), (None, 1), ('half', 1), ('closed', 1)]
def key(blink, lift): return (blink or 'open') + ('Up' if lift else '')

# Par style : le côté, qui peint une personne, qui peint une humeur du capitaine, le fichier, son nom.
STYLES = {
    'comic': (160, comic.paint_comic, comic.captain_comic, 'portraitdatacomic.js', 'bande dessinée, 160 × 160'),
    '160': (160, paint160, lambda mood: captain(mood, 160), 'portraitdata160.js', '160 × 160'), '80': (80, paint80, lambda mood: captain(mood, 80), 'portraitdata.js', '80 × 80'),
    'tattoo160': (160, tattoo.paint_tattoo, tattoo.captain_tattoo, 'portraitdatatattoo160.js', 'tatouage, 160 × 160'),
    'tattoo80': (80, lambda who, st: tattoo.paint_tattoo(who, st, 80), lambda mood: tattoo.captain_tattoo(mood, 80), 'portraitdatatattoo.js', 'tatouage, 80 × 80')}
def face(job):
    who, style = job; n, paint = STYLES[style][:2]; mouths, lifts, hand, cut = PEOPLE[who]; pal = []
    def shot(**st): return ints(paint(who, {k: v for k, v in st.items() if v}))
    def diff(a, b): return np.where(a == b, -1, b)
    eyes = [e for e in EYES if lifts or not e[1]]; L = []; first = shot()
    for dy in (0, 1):
        base = shot(dy=dy)
        L.append(dict(still=diff(first, base) if dy else base, mouth={m: diff(base, shot(dy=dy, mouth=m)) for m in mouths}, eyes={key(*e): diff(base, shot(dy=dy, blink=e[0], lift=e[1])) for e in eyes}, hand=diff(base, shot(dy=dy, gy=-1)) if hand else None))
    bad = tried = 0
    for dy, m, e, gy in product((0, 1), (None, *mouths), ((None, 0), *eyes), (0, -1) if hand else (0,)):
        v = L[0]['still'].copy()
        for d in (L[1]['still'] if dy else None, L[dy]['mouth'].get(m), L[dy]['eyes'].get(key(*e)), L[dy]['hand'] if gy else None):
            if d is not None: v[d >= 0] = d[d >= 0]
        off = int((v != shot(dy=dy, mouth=m, blink=e[0], lift=e[1], gy=gy)).sum()); tried += 1
        if off: bad += 1; print(f'{who} {style} : bouche {m}, yeux {key(*e)}, dy {dy}, gy {gy} : {off} pixels d\'écart', file=sys.stderr)
    def code(d): c = pack(d.tolist(), n, pal); assert (unpack(c, n, pal) == d).all(), who; return f"'{c}'"
    def many(D): return '{ ' + ', '.join(f'{k}: {code(d)}' for k, d in D.items()) + ' }'
    at = ''.join(f"      {{ still: {code(l['still'])},\n        mouth: {many(l['mouth'])},\n        eyes: {many(l['eyes'])}" + (f",\n        hand: {code(l['hand'])}" if hand else '') + ' },\n' for l in L)
    cutout = f"    cut: '{runs(tattoo.cut(who) if style == 'tattoo80' else load(f'cut-{who}')[..., 0] > 0)}',\n" if cut and n == 80 else ''
    if style == 'comic': cutout = f"    near: [{corner(comic.NEAR[who])}],\n" + (f"    cut: '{runs(comic.cut(who))}', button: [{corner(comic.BUTTON[who])}],\n" if cut else '')
    return bad, tried, f"  {who}: {{\n    pal: '{''.join(f'{c:06x}' for c in pal)}',\n{cutout}    at: [\n{at}    ],\n  }},\n"

corner = lambda p: f'{p[0]}, {p[1]}'
TINT = 1 << 24
def mood(job):
    who, style = job; n, captain_of = STYLES[style][0], STYLES[style][2]; a, tinted, (x, y) = captain_of(who); v = ints(a) + TINT * tinted.ravel(); pal = np.unique(v).tolist()  # les couleurs à teinter à part, à la fin : le même bleu peut servir ailleurs
    code = pack(v.tolist(), n, pal); assert (unpack(code, n, pal) == v).all(), who
    return f"  {who}: {{ pal: '{''.join(f'{c % TINT:06x}' for c in pal)}', tint: {sum(c >= TINT for c in pal)}, badge: [{x}, {y}],{f" near: [{corner(comic.NEAR[who])}]," if style == 'comic' else ""}\n    px: '{code}' }},\n"

HEAD = """// Écrit par tools/portraits/bake.py, ne pas retoucher à la main : les portraits en {n}, dessinés dans tools/portraits/.
"""
READ = f"""// Par personne : pal = les couleurs (rrggbb à la suite) ; at[0] tête droite, at[1] tête baissée d'un pixel (le hochement).
// near = le coin du gros plan de 80 × 80 pixels montré là où il n'y a pas la place pour 160. cut (les conseillers) = la personne sans son fond :
// longueurs alternées dehors, dedans, sur les 160 × 160 pixels ; button = le coin de ce qu'en montre le bouton « Conseil » (80 × 80).
// Un calque se lit de gauche à droite et de haut en bas : un signe de SIGNS par pixel, suivi du nombre de répétitions s'il y en a ;
// « {ABOVE} » = la couleur du pixel du dessus ; l'espace laisse voir le calque du dessous.
// Par humeur du capitaine : tint = les dernières couleurs de pal, combien prennent celle de la compagnie ; badge = où va le centre de son emblème.
export const SIGNS = '{SIGNS}', ABOVE = '{ABOVE}';
"""
SAME = '// Même écriture que portraitdatacomic.js'
CUT = ' ; cut porte ici sur les 80 × 80 pixels'
if __name__ == '__main__':
    with Pool() as pool:
        for style, (n, *_, out, name) in STYLES.items():
            if sys.argv[1:] and style not in sys.argv[1:]: continue
            got = pool.map(face, [(who, style) for who in PEOPLE], 1); caps = pool.map(mood, [(who, style) for who in (comic.MOODS if style == 'comic' else MOODS)], 1)
            print(f'{style} : {sum(g[1] for g in got)} états vérifiés, {sum(g[0] for g in got)} faux')
            if any(g[0] for g in got): sys.exit(1)
            with open(f'{HERE}/../../web/js/ui/{out}', 'w', encoding='utf-8') as f:
                f.write(HEAD.format(n=name) + (READ if style == 'comic' else f'{SAME}{CUT if n == 80 else ""}.\n') + f"export const PORTRAITS = {{\n{''.join(g[2] for g in got)}}};\nexport const CAPTAINS = {{\n{''.join(caps)}}};\n")
