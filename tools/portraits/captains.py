# Le capitaine du joueur, en 160 et en 80 : huit humeurs immobiles, puis les quatre de la capitaine rousse (her…). Son médaillon de casquette est effacé (le jeu y pose l'emblème de la
# compagnie, ui/capbadge.js) et ce qui prend la couleur de la compagnie est repéré (cravate, couverture, tasse, bouée).
# captain(humeur, côté) → l'image, les pixels à teinter, où va le centre de l'emblème.
import numpy as np
from PIL import Image, ImageDraw
from kit import *

# Par humeur, en 160 : le centre du médaillon, la ligne du bandeau (à gauche, à droite), la zone à teinter, le bleu le plus sombre à prendre.
MOODS = dict(
    jolly=((68.5, 17), (58, 25, 78, 22), [(62, 120), (94, 120), (134, 118), (134, 159), (60, 159)], 90),
    proud=((67, 18), (57, 26, 76, 24), [(60, 122), (92, 122), (90, 159), (58, 159)], 90),
    fierce=((67, 18.5), (57, 26, 76, 24), [(62, 116), (80, 116), (104, 104), (122, 92), (126, 98), (122, 110), (160, 96), (160, 140), (130, 138), (102, 132), (96, 159), (66, 159), (62, 134)], 70),
    shady=((66.5, 19), (57, 27, 76, 24), [(60, 114), (92, 112), (90, 136), (68, 160), (56, 140)], 70),
    weary=((67.5, 19), (57, 27, 76, 24), [(0, 138), (36, 138), (50, 150), (76, 118), (84, 118), (96, 134), (112, 116), (118, 126), (118, 130), (160, 130), (160, 160), (0, 160)], 90),
    angry=((67, 19), (58, 26, 77, 23), [(62, 124), (84, 120), (90, 134), (92, 159), (60, 159)], 90),
    sleepy=((80, 22.5), (71, 28, 90, 28), [(0, 92), (38, 95), (44, 104), (70, 106), (100, 114), (159, 138), (159, 159), (0, 159)], 50),
    afraid=((67.5, 18.5), (58, 26, 77, 23), [(28, 114), (70, 108), (110, 114), (118, 120), (146, 130), (159, 159), (20, 159)], 90),
    herJolly=((66.3, 18.3), (57, 26, 76, 23), [(66, 100), (104, 100), (118, 92), (122, 98), (118, 112), (150, 116), (150, 160), (106, 160), (106, 140), (96, 160), (66, 160), (62, 126)], 70),
    herFierce=((66.3, 18.3), (57, 26, 76, 24), [(62, 103), (104, 103), (122, 92), (126, 98), (122, 110), (160, 96), (160, 148), (130, 141), (102, 132), (96, 159), (66, 159), (62, 134)], 70),
    herAngry=((68.2, 16.6), (59, 25, 77, 21), [(60, 96), (80, 98), (104, 86), (114, 88), (118, 96), (112, 114), (100, 128), (92, 160), (59, 160), (62, 130)], 70),
    herSleepy=((64.4, 23), (55, 31, 74, 27), [(0, 88), (50, 86), (92, 95), (160, 114), (160, 160), (0, 160)], 50))

def captain(mood, n):
    a = load(f'captain-{mood}-{n}'); (cx, cy), (xa, ya, xb, yb), P, low = MOODS[mood]; s = n / 160
    # le médaillon peint s'en va : le blanc de la coiffe au-dessus du bandeau, sa marine dessous
    white, navy = np.median(a[int((cy - 2) * s):int((cy + 3) * s), int((cx + 11) * s):int((cx + 18) * s)].reshape(-1, 3), 0), np.median(a[int((yb + 3) * s), int(xb * s):int((xb + 6) * s)], 0)
    for y in range(n):
        for x in range(n):
            if (x + .5 - cx * s) ** 2 + (y + .5 - (cy + .5) * s) ** 2 <= (9.7 * s) ** 2 * (1.06 if n == 160 else 1.2):
                e = round(np.interp(x / s, (xa, xb), (ya, yb)) * s); a[y, x] = white if y < e else hx('#0a0a10') if y == e else navy
    m = Image.new('1', (n, n)); ImageDraw.Draw(m).polygon([(x * s, y * s) for x, y in P], fill=1); r, g, b = (a[..., i].astype(float) for i in range(3))
    return a, np.array(m) & (b > low) & (b > 1.7 * r + 20) & (b > 1.25 * g), (int(cx * s), int(cy * s))
