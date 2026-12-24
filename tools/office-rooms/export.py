# Dernière étape des pièces du bureau : mélange les lumières de chaque rendu (out/<pièce>.npz), trame et cerne l'image, puis
# écrit web/img/office/ (la pièce, fenêtres transparentes ; le juke-box découpé, pour le survol) et web/js/ui/officerooms.js
# (où le jeu pose ce qui est au joueur). Usage : python export.py <dossier des rendus> <dossier des vues>
import sys, os, json
from multiprocessing import Pool
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comp import final, MIX

OUT, VIEWS = sys.argv[1], sys.argv[2]
WEB = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../web')
DIR = os.path.join(WEB, 'img/office'); os.makedirs(DIR, exist_ok=True)
JUKE = np.array([((k * 37 % 251) / 251, (k * 91 % 241) / 241, (k % 239) / 239) for k in range(80, 100)])
at = json.load(open(os.path.join(VIEWS, 'views.json')))
r1 = lambda v: [r1(x) for x in v] if isinstance(v, (list, tuple)) else v if isinstance(v, (str, int)) else round(v, 1)
# Où se tient l'auditeur des actionnaires, pieds au sol : à droite du bureau, sauf au niveau 3 où la table des méfaits y est.
WATCH = {'1': [548, 243], '2': [548, 243], '3': [242, 242], '3b': [744, 246], '4': [572, 243], '5': [553, 242]}
CUPS = {'3': 7, '5': 8} # les trophées, recentrés entre les montants de leur vitrine (vue de biais)

def room(key):
    n, b, info = key[0], key[1:], {}
    for t in ('', 't'):
        z = np.load(os.path.join(OUT, f'{key}{t}.npz')); a = json.load(open(os.path.join(OUT, f'{key}{t}.json')))
        s, al = final(z, *MIX['b' if b else n])
        al = np.where(al < .02, 0, np.where(al > .98, 1, al))
        im = np.dstack([s, al]); im[al == 0] = 0
        im = (im * 255).round().astype(np.uint8)
        Image.fromarray(im, 'RGBA').save(os.path.join(DIR, f'{key}{t}.webp'), lossless=True, quality=100, method=6)
        m = (np.abs(z['id'][..., None, :3] - JUKE[None, None]).max(-1) < .0015).any(-1) & (al > .5)
        if not t:
            ys, xs = np.where(m); x0, y0, x1, y1 = int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1
            info['juke'] = [x0, y0]
        cut = im[y0:y1, x0:x1].copy(); cut[~m[y0:y1, x0:x1]] = 0 # même cadre avec la table des méfaits, qui peut passer devant
        Image.fromarray(cut, 'RGBA').save(os.path.join(DIR, f'juke-{key}{t}.webp'), lossless=True, quality=100, method=6)
        for k in ('badges', 'ship', 'deeds', 'deedTag', 'trophies', 'trophyTag', 'evil', 'evilTag', 'drip', 'leak', 'steam'):
            if k in a: info.setdefault(k, r1([[x + CUPS.get(n, 0), y] for x, y in a[k]] if k == 'trophies' else a[k]))
    info['view'], info['watch'] = at[n], WATCH.get(key, WATCH[n])
    Image.open(os.path.join(VIEWS, f'{key}.png')).convert('RGB').save(os.path.join(DIR, f'vue-{key}.webp'), lossless=True, quality=100, method=6)
    return info

keys = [n + b for n in '12345' for b in ('', 'b')]
with Pool() as pool: rooms = dict(zip(keys, pool.map(room, keys)))
line = lambda k, o: f"  '{k}': {{ " + ', '.join(f'{a}: {json.dumps(v, ensure_ascii=False)}' for a, v in o.items()).replace('"', "'") + ' },\n'
with open(os.path.join(WEB, 'js/ui/officerooms.js'), 'w') as f:
    f.write("// Écrit par tools/office-rooms/export.py : ne pas modifier à la main. Où le jeu pose, dans chaque pièce du bureau, ce qui est au\n// joueur (pixels du dessin, 784 × 252). Clé : le niveau, « b » sur la liste noire. badges : centre et taille ; ship : milieu, base,\n// longueur de la maquette ; deeds, trophies, evil : milieu et base de chaque place ; …Tag : la plaque ; watch : l'auditeur ; view : la vue par la fenêtre.\n// prettier-ignore\nexport const OFFICE_ROOMS = {\n" + ''.join(line(k, o) for k, o in rooms.items()) + '};\n')
