# Textures des styles de carte (☰ → Affichage → Style de carte) et de la nuit (mode sombre, nuit à l'heure réelle), tirées de
# trois sources du domaine public :
#   NASA Blue Marble (relief ombré et bathymétrie) et NASA Black Marble (lumières des villes), via les tuiles des paquets
#   npm @freetiler/nasa-bluemarble (MIT) et @freetiler/nasa-blackmarble (données ouvertes de la NASA, qui demande la mention
#   « FreeTiler.com | NASA Earth Observatory » : générique du jeu et README.md) ;
#   l'altitude : tuiles « terrarium » de Terrain Tiles (registre des données ouvertes d'AWS), niveau 4, faites seulement
#   de GMTED2010 (USGS) et ETOPO1 (NOAA) : l'en-tête x-amz-meta-x-imagery-sources de chaque tuile le dit.
#
#   npm pack @freetiler/nasa-bluemarble@1.0.17 && tar xzf freetiler-nasa-bluemarble-1.0.17.tgz && mv package bleu
#   npm pack @freetiler/nasa-blackmarble@1.0.14 && tar xzf freetiler-nasa-blackmarble-1.0.14.tgz && mv package noir
#   for x in $(seq 0 15); do for y in $(seq 0 15); do
#     curl -so altitude/${x}_$y.png --create-dirs https://s3.amazonaws.com/elevation-tiles-prod/terrarium/4/$x/$y.png; done; done
#   python3 tools/map/textures.py bleu/tiles noir/tiles altitude web/cartes
#
# Sorties (équirectangulaires, longitude −180..180, latitude 90..−90) :
#   profondeur.jpg  champ de profondeur lissé de la mer (clair = haut-fond), d'après la teinte de la bathymétrie
#   terre.jpg       couleurs peintes de la terre (forêt, prairie, désert, sable rouge, toundra, glace)
#   relief.jpg      relief fin (crêtes claires, vallées sombres), posé en lumière douce : cartes des saisons et du mode sombre
#   ombre.jpg       relief plus large, tons des cartes en pixels et de la carte politique
#   milieux.png     mesures du satellite d'où le jeu tire six milieux naturels (cartes en pixels et papier découpé)
#   altitude.png    altitude de la terre, 25 m par niveau (neige des saisons, montagnes, feuilles du papier découpé)
#   lumieres.jpg    lumières des villes la nuit
# Il faut numpy et Pillow. Les tuiles sont en Mercator : on les ramène à l'équirectangulaire.
import sys
import numpy as np
from PIL import Image

Image.MAX_IMAGE_PIXELS = None
BLUE, BLACK, TERRAIN, OUT = sys.argv[1:5]
T = 256
SIZE = {'profondeur': (2048, 1024), 'terre': (4096, 2048), 'relief': (4096, 2048), 'ombre': (2048, 1024), 'milieux': (2048, 1024),
        'altitude': (2048, 1024), 'lumieres': (4096, 2048)}


def world(tile, z):  # les tuiles (x, y) du niveau z, mises bout à bout puis ramenées à l'équirectangulaire
    n = 2 ** z
    merc = Image.new('RGB', (n * T, n * T))
    for x in range(n):
        for y in range(n):
            merc.paste(Image.open(tile(x, y)).convert('RGB'), (x * T, y * T))
    h = n * T // 2
    lats = 90 - (np.arange(h) + 0.5) * 180 / h
    my = (1 - np.log(np.tan(np.pi / 4 + np.radians(np.clip(lats, -85.05, 85.05)) / 2)) / np.pi) / 2 * (n * T)
    return np.asarray(merc)[np.clip(my, 0, n * T - 1).astype(int)].astype(np.float32), lats


# Altitude : 25 m par niveau de gris (255 = 6 375 m), la mer à 0.
A, _ = world(lambda x, y: f'{TERRAIN}/{x}_{y}.png', 4)
metres = np.maximum(A[..., 0] * 256 + A[..., 1] + A[..., 2] / 256 - 32768, 0)
metres = np.asarray(Image.fromarray(metres, 'F').resize(SIZE['altitude'], Image.BOX))
Image.fromarray(np.clip(metres / 25 + 0.5, 0, 255).astype(np.uint8)).save(f'{OUT}/altitude.png', optimize=True)
# Lumières des villes : chaudes (rouge au-dessus du bleu), au contraire de la terre et de la glace sous la lune.
A, _ = world(lambda x, y: f'{BLACK}/5/{x}/{y}.jpeg', 5)
lights = np.clip((A[..., 0] - A[..., 2] * 0.62 - 12) * 1.9, 0, 255)
Image.fromarray(lights.astype(np.uint8)).resize(SIZE['lumieres'], Image.LANCZOS).save(f'{OUT}/lumieres.jpg', quality=86, optimize=True)
del A, metres, lights

E, lat = world(lambda x, y: f'{BLUE}/5/{x}/{y}.jpeg', 5)
E /= 255
R, G, B = E[..., 0], E[..., 1], E[..., 2]
L = 0.3 * R + 0.59 * G + 0.11 * B
ice = E.min(-1) > 0.72
sea = (B > R * 1.15) & (B > G * 1.0) & ~ice
land = ~sea


def box(a, r, axis):
    r = max(1, int(round(r)))
    pad = [(0, 0)] * a.ndim
    pad[axis] = (r + 1, r)
    p = np.pad(a, pad, mode='wrap' if axis == 1 else 'edge')
    c = np.cumsum(p, axis=axis, dtype=np.float64)
    n = a.shape[axis]
    hi = np.take(c, np.arange(2 * r + 1, 2 * r + 1 + n), axis=axis)
    lo = np.take(c, np.arange(0, n), axis=axis)
    return ((hi - lo) / (2 * r + 1)).astype(np.float32)


def blur(a, r):  # flou gaussien approché (trois passes de boîte), réduit pour les grands rayons
    a = a.astype(np.float32)
    if r > 12:
        k = int(r // 6)
        h, w = a.shape
        small = blur(a[:h // k * k, :w // k * k].reshape(h // k, k, w // k, k).mean((1, 3)), r / k)
        big = np.asarray(Image.fromarray(small, 'F').resize((w // k * k, h // k * k), Image.BILINEAR))
        out = np.empty_like(a)
        out[:big.shape[0], :big.shape[1]] = big
        out[big.shape[0]:, :] = out[big.shape[0] - 1:big.shape[0], :]
        out[:, big.shape[1]:] = out[:, big.shape[1] - 1:big.shape[1]]
        return out
    rr = max(1, r / 1.7)
    for _ in range(3):
        a = box(box(a, rr, 0), rr, 1)
    return a


def fill(arr, valid, radii=(2, 6, 18, 54, 160)):  # prolonge les valeurs valides dans les trous (pas de bord sombre)
    out, ok = arr.copy(), valid.copy()
    for r in radii:
        if ok.all():
            break
        m = blur(ok.astype(np.float32), r)
        for c in range(out.shape[2]):
            v = blur(out[..., c] * ok, r)
            out[..., c] = np.where(ok, out[..., c], v / np.maximum(m, 1e-6))
        ok = ok | (m > 1e-3)
    for c in range(out.shape[2]):  # loin de tout (plein océan) : la moyenne, jamais du noir
        out[..., c] = np.where(ok, out[..., c], out[..., c][ok].mean())
    return out


def save(name, a):
    a = np.clip(a * 255, 0, 255).astype(np.uint8)
    Image.fromarray(a).resize(SIZE[name], Image.LANCZOS).save(f'{OUT}/{name}.jpg', quality=90, optimize=True)


# Terre peinte : une palette dessinée, choisie par la verdure du satellite.
hexc = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float32) / 255
forest, grass, desert, redsand, tundra = map(hexc, ['#a6c189', '#d2d89e', '#efdcab', '#e8c391', '#d9dcc8'])
gr = blur(G - R, 5)
t = np.clip((gr + 0.07) / 0.15, 0, 1)[..., None]
u = np.clip((-gr - 0.14) / 0.10, 0, 1)[..., None]
mid = np.clip(1 - np.abs(t * 2 - 1), 0, 1)
pastel = desert * (1 - t) + forest * t
pastel = pastel * (1 - mid * 0.6) + grass * (mid * 0.6)
pastel = pastel * (1 - u) + redsand * u
tun = np.clip((np.abs(lat)[:, None, None] - 62) / 8, 0, 1)
pastel = pastel * (1 - tun * 0.7) + tundra * tun * 0.7
hp = blur(L, 2.2) - blur(L, 16)
shade = np.clip(1 + 2.0 * hp, 0.78, 1.16)
painted = np.clip(pastel * shade[..., None], 0, 1)
painted[ice] = np.array([0.95, 0.96, 0.95])
save('terre', fill(painted, land))
del painted, pastel
save('ombre', (shade - 0.75) / 0.45)
# Milieux naturels : des mesures, pas des couleurs (une couleur par milieu, donnée par le jeu : milieu() dans
# ui/maptiles.js classe forêt, cultures et prairies, herbes sèches, désert, toundra, glace). R = verdure (vert − rouge,
# −0,15..0,15), G = luminance (0..0,6 ; la forêt est plus sombre que les champs), B = glace. Prolongées sur la mer (pas
# de liseré de désert le long des côtes) ; en PNG, pour que les seuils restent exacts.
raw = fill(np.stack([G - R, L, ice.astype(np.float32)], -1), land)
mil = np.stack([np.clip((blur(raw[..., 0], 8) + 0.15) / 0.3, 0, 1), np.clip(blur(raw[..., 1], 8) / 0.6, 0, 1), np.clip(blur(raw[..., 2], 3), 0, 1)], -1)
del raw
Image.fromarray((mil * 255 + 0.5).astype(np.uint8)).resize(SIZE['milieux'], Image.LANCZOS).save(f'{OUT}/milieux.png', optimize=True)
del mil
save('relief', 0.5 + (blur(L, 2.1) - blur(L, 21)) * 2.4)
# Profondeur : la luminance de la bathymétrie, prolongée sous la terre puis lissée.
d = fill(L.copy()[..., None], sea)[..., 0]
save('profondeur', blur(d, 3) / 0.3)
print('ok', OUT)
