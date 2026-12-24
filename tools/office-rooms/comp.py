import numpy as np, sys
from PIL import Image
B = (np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]]) + .5) / 16
def srgb(x): x = np.clip(x, 0, None); return np.where(x <= .0031308, x * 12.92, 1.055 * np.power(np.maximum(x, 1e-8), 1 / 2.4) - .055)
def tone(x): # courbe douce : garde les couleurs, arrondit les hautes lumières
    a = 1.0; return np.clip(1 - np.exp(-x * a), 0, 1) ** .96
def inkmap(z):
    i = z['id'][..., :3]; n = z['nor'][..., :3] * 2 - 1; H, W = i.shape[:2]; k = np.ones((H, W)); 
    e = np.zeros((H, W), bool); f = np.zeros((H, W), bool)
    for dy, dx in ((0, 1), (1, 0)):
        d = np.abs(i[dy:, dx:] - i[:H - dy or None, :W - dx or None]).max(-1) > .003; nn = (n[dy:, dx:] * n[:H - dy or None, :W - dx or None]).sum(-1) < .55
        e[dy:, dx:] |= d; f[dy:, dx:] |= nn & ~d
    k[e] = .5; k[f & ~e] = .82
    return k
def final(z, w, expo, rich=0., levels=26): # la même recette que la page montrée : lampes chaudes sur les tissus bleus, bois qui gardent leur couleur
    g = {k: z[k][..., :3].astype(np.float64) for k in ('sky', 'sunset', 'morning', 'lamps', 'fill') if k in z}; f, l = g['fill'], g['lamps']; r, G_, b = f[..., 0], f[..., 1], f[..., 2]
    k = np.clip((b - np.maximum(r, G_ * .94)) / np.maximum(b, 1e-4) * 2.2, 0, 1) * .45; m = l.max(-1); t = np.clip((m - .7) / .9, 0, 1); k = (k * (1 - t * t * (3 - 2 * t)))[..., None]
    g['lamps'] = l * (1 - k) + (l @ np.array([.3, .5, .2]))[..., None] * np.array([1.7, 1.05, .5]) * k; c = sum(g[a] * np.array(w[a]) for a in w if a in g) * expo
    m1 = np.maximum(c.max(-1, keepdims=True), 1e-4); c = ((1 - np.exp(-c)) * (1 - rich) + c * (1 - np.exp(-m1)) / m1 * rich) ** .96; H, W = c.shape[:2]; d = np.tile(B, (H // 4 + 1, W // 4 + 1))[:H, :W, None]
    return np.clip(np.floor(srgb(c) * inkmap(z)[..., None] * levels + d * .98) / levels, 0, 1), np.clip(z['sky'][..., 3], 0, 1)
# Le dosage des lumières de chaque pièce : couleur de chaque lampe, puis exposition et contraste (voir final).
MIX = {'1': (dict(sky=(1.3, 1.42, 1.55), lamps=(1.3, 1.2, 1.1), fill=(1.4, 1.42, 1.48)), 1.75, .4), '2': (dict(sky=(1.8, 1.62, 1.7), morning=(2.4, 1.6, 1.0), lamps=(.6, .6, .6), fill=(1.7, 1.6, 1.62)), 1.6, .5), '3': (dict(sky=(1.1, .72, .62), sunset=(1.5, .72, .3), lamps=(1, 1, 1), fill=(.5, .4, .42)), 1.25, 0),
 '4': (dict(sky=(1.25, 1.42, 1.62), morning=(1.6, 1.42, 1.08), lamps=(.6, .6, .6), fill=(.95, .98, 1.05)), 1.35, .65), '5': (dict(sky=(1.5, 1.6, 1.75), morning=(1.7, 1.6, 1.35), lamps=(.8, .8, .8), fill=(1.5, 1.5, 1.55)), 1.5, .3), 'b': (dict(sky=(.07, .11, .24), lamps=(1.05, .98, .92), fill=(.2, .24, .4)), 1.9, .35)}
