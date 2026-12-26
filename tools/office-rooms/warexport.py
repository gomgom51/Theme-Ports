# Du rendu aux images du jeu : la pièce du QG stratégique (l'écran de la table transparent) et les trois défenses.
# python warexport.py <dossier des rendus> <pièces ou défenses…> : écrit web/img/office/qg-….webp
import os, sys, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comp import srgb, inkmap, B
from PIL import Image
OUT = sys.argv[1]; WEB = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../web/img/office'); THINGS = ('avocats', 'presse', 'surete')
GLOBE = (332, 172, 452, 284) # la découpe du globe de la console (x0, y0, x1, y1), comme dans web/js/ui/wartridents.js
# Le dosage des lumières : couleur des lampes, de l'écran, de l'appoint ; exposition ; contraste. 'b' : la nuit de la liste noire.
MIX = {'': (dict(lamps=(.68, .66, .68), glass=(2.0, 2.5, 3.0), fill=(.16, .16, .19)), 1.0, .2), 'b': (dict(lamps=(.72, .64, .66), glass=(1.7, 2.0, 2.9), fill=(.12, .11, .16)), 1.0, .3),
 'thing': (dict(lamps=(1.1, 1.04, .98), glass=(.7, .85, 1.1), fill=(.75, .75, .8)), 1.15, .4)}
def weave(H, W): return np.tile(B, (H // 4 + 1, W // 4 + 1))[:H, :W]
def final(z, w, expo, rich, levels=26):
    c = sum(z[a][..., :3].astype(np.float64) * np.array(w[a]) for a in w if a in z) * expo; m1 = np.maximum(c.max(-1, keepdims=True), 1e-4); c = ((1 - np.exp(-c)) * (1 - rich) + c * (1 - np.exp(-m1)) / m1 * rich) ** .96
    return np.clip(np.floor(srgb(c) * inkmap(z)[..., None] * levels + weave(*c.shape[:2])[..., None] * .98) / levels, 0, 1)
def room(z, v):
    s = final(z, *MIX['b' if 'b' in v else '']); k = 216; c = np.array([(k * 37 % 251) / 251, (k * 91 % 241) / 241, (k % 239) / 239]) # 216 : l'écran dans war.py
    scr = np.abs(z['id'][..., :3] - c).max(-1) < .002; return np.dstack([np.where(scr[..., None], 0, s), ~scr])
def ring(a): # un trait tout autour
    e = np.zeros_like(a); e[1:] |= a[:-1]; e[:-1] |= a[1:]; e[:, 1:] |= a[:, :-1]; e[:, :-1] |= a[:, 1:]; return e & ~a
def thing(z): # l'objet posé sur la table, avec son ombre
    a = z['nor'][..., 3] > .5; c = final(z, *MIX['thing'], 30); sh = np.clip(z['sh'][..., 3], 0, 1); H, W = a.shape; o = np.zeros((H, W, 4)); o[..., :3] = np.where(a[..., None], c, np.array([4, 12, 30]) / 255)
    fade = np.clip((np.nonzero(a.any(0))[0].max() + 2 - np.arange(W)) / 3, 0, 1); o[..., 3] = np.where(a, 1, np.floor(sh * .75 * 5 * fade + weave(H, W) * (fade > 0)) / 5) # pas d'ombre sur le papier d'à côté
    o[ring(a)] = np.array([8, 14, 26, 255]) / 255; return o
def light(z): # la défense pas encore en place : l'objet en traits de lumière, projeté par la table
    a = z['nor'][..., 3] > .5; c = final(z, *MIX['thing'], 30); L = c @ np.array([.3, .5, .2]); H, W = a.shape; o = np.zeros((H, W, 4)); row = (np.arange(H)[:, None] % 2 == 0); k = np.clip(L * 1.5, 0, 1)[..., None]
    o[..., :3] = np.array([18, 74, 140]) / 255 * (1 - k) + np.array([120, 214, 250]) / 255 * k; o[..., 3] = np.where(a, np.where(row, .5, .3), 0); o[a & (inkmap(z) < .6)] = np.array([96, 196, 245, 165]) / 255; o[ring(a)] = np.array([150, 228, 255, 225]) / 255; return o
def save(a, n): Image.fromarray((a * 255).round().astype(np.uint8), 'RGBA').save(os.path.join(WEB, f'qg-{n}.webp'), lossless=True, quality=100, method=6)
for v in sys.argv[2:]:
    z = dict(np.load(os.path.join(OUT, f'{v}.npz')))
    if v in THINGS: save(thing(z), v); save(light(z), v + '-0')
    elif 'g' in v: x0, y0, x1, y1 = GLOBE; save(room(z, v)[y0:y1, x0:x1], v)
    else: save(room(z, v), v)
