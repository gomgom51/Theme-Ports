# Les pièces du bureau pour le film d'un nouveau niveau (web/js/ui/bigoffice.js), à lancer après export.py, sur les mêmes rendus :
# python film.py <dossier des rendus>. Écrit web/img/office/noir-<pièce>.webp : en haut, la pièce lampes éteintes (la fenêtre seule
# l'éclaire) ; en dessous, à la même taille, la découpe de ce qui est devant le capitaine assis (son bureau et ce qu'il porte). On ne monte jamais
# au niveau 1 : il n'a pas ces images.
import sys, os
from multiprocessing import Pool
import numpy as np
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comp import final, MIX

OUT = sys.argv[1]
DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../web/img/office')
DAY = {'2': .42, '3': .62, '4': .34, '5': .3} # ce qu'il reste du jour quand les lampes sont éteintes
COLD = (.72, .86, 1.25) # l'œil dans le noir : tout tire vers le bleu
BOTTLE = [172, 173, 174, 175]
FRONT = {'2': [59, *range(65, 80)], '3': [*range(40, 48), *range(60, 70)], '4': [*range(40, 48), *range(60, 70)], '5': [*range(60, 69), *range(70, 78)]}
ID = np.array([((k * 37 % 251) / 251, (k * 91 % 241) / 241, (k % 239) / 239) for k in range(239)])

def cut(z, n): # la découpe, trous bouchés (le socle de la maquette, l'anneau de l'écusson), sauf la vitrine du niveau 5
    ids = np.array(sorted({*FRONT[n], *BOTTLE}))
    m = (np.abs(z['id'][..., None, :3] - ID[ids][None, None]).max(-1) < .0015).any(-1) & (z['sky'][..., 3] >= .5)
    if n not in '34': return m
    h, w = m.shape; im = Image.new('L', (w + 2, h + 2)); im.paste(Image.fromarray(np.where(m, 255, 0).astype(np.uint8)), (1, 1))
    ImageDraw.floodfill(im, (0, 0), 128); return np.array(im)[1:-1, 1:-1] != 128

def room(key):
    n, b = key[0], 'b' in key; z = np.load(os.path.join(OUT, f'{key}.npz')); mix, expo, rich = MIX['b' if b else n]
    k = {'lamps': 0, 'fill': .55 if b else .18}; dim = {a: tuple(x * k.get(a, 2.6 if b else DAY[n]) * c for x, c in zip(mix[a], COLD)) for a in mix}
    s, al = final(z, dim, expo, rich); al = np.where(al < .02, 0, np.where(al > .98, 1, al)); s[al == 0] = 0
    h, w = al.shape; im = np.zeros((h * 2, w, 4)); im[:h] = np.dstack([s, al]); im[h:, :, 3] = cut(z, n)
    Image.fromarray((im * 255).round().astype(np.uint8), 'RGBA').save(os.path.join(DIR, f'noir-{key}.webp'), quality=78, alpha_quality=100, method=6)

with Pool() as pool: pool.map(room, [n + b + t for n in '2345' for b in ('', 'b') for t in ('', 't')])
