# Les peintures du style « bande dessinée » (1024 × 1024, faites par ElevenLabs à la demande du propriétaire, gardées hors du dépôt) ramenées à
# 160 × 160 dans stills/comic/. shrink.py fait le plus gros ; dans les boîtes DETAIL (yeux, petits objets) la réduction est nette, sans halo ;
# les yeux et les bouches (EYE, LIP) n'ont droit qu'à quelques couleurs ; à la fin, deux tons presque pareils n'en font plus qu'un.
# Usage : python3 tools/portraits/comicstills.py dossier-des-peintures [qui …]   (dossier/qui-comic.png ; quelques secondes)
import os, sys, numpy as np
from multiprocessing import Pool
from PIL import Image, ImageFilter
from herstills import by_hand
from kit import HERE
from shrink import palette, shrink

DETAIL = {'lucia': [(335, 205, 520, 275), (380, 335, 490, 385), (840, 470, 920, 500)], 'akinyi': [(445, 325, 700, 375), (505, 478, 655, 548)],
     'hector': [(340, 225, 685, 365), (455, 425, 605, 480), (300, 740, 690, 960), (795, 60, 1024, 260), (780, 345, 975, 480)], 'zafir': [(365, 175, 580, 265), (395, 350, 525, 412), (830, 375, 935, 460)],
     'augustin': [(345, 320, 780, 492), (550, 580, 680, 650), (795, 125, 1024, 270), (795, 340, 1024, 480), (795, 520, 1024, 640)], 'petruta': [(325, 238, 587, 330), (382, 440, 524, 505), (0, 520, 215, 790)],
     'max': [(440, 280, 742, 392), (445, 470, 636, 592), (60, 330, 240, 480), (640, 610, 1024, 1024), (150, 830, 340, 1024)], 'grace': [(290, 243, 548, 378), (358, 445, 524, 530), (900, 640, 960, 940)],
     'leo': [(310, 260, 630, 420), (330, 435, 530, 540), (240, 710, 490, 910)], 'viktor': [(428, 202, 718, 298), (478, 414, 655, 504), (365, 300, 445, 440), (235, 230, 325, 440), (10, 530, 290, 850), (560, 280, 620, 330)],
     'jolly': [(338, 250, 630, 346), (388, 382, 666, 522)], 'angry': [(290, 280, 660, 405), (358, 470, 612, 642), (846, 700, 960, 800)],
     'sleepy': [(500, 320, 805, 498), (475, 470, 740, 612)], 'afraid': [(250, 230, 600, 500), (325, 428, 610, 555)],
     'proud': [(335, 245, 625, 350), (345, 395, 610, 495)], 'fierce': [(355, 255, 680, 365), (410, 430, 630, 535)],
     'shady': [(415, 275, 695, 395), (440, 480, 690, 565), (610, 495, 805, 625)], 'weary': [(385, 255, 675, 380), (415, 430, 560, 520)],
     'herJolly': [(350, 295, 620, 370), (425, 435, 590, 522)], 'herFierce': [(400, 295, 665, 370), (440, 440, 615, 545)],
     'herAngry': [(340, 350, 625, 420), (400, 500, 548, 642), (920, 722, 1018, 805)], 'herSleepy': [(375, 565, 670, 660), (465, 535, 600, 640)]}
# Yeux et bouche, serrés : là, seulement quelques couleurs, la peau (lue dans l'image, avec son ombre et son trait), l'encre et celles-ci
# (« ce que la peinture montre » ou « ce qu'elle montre>ce qu'on met »).
W = '#f3ece0'; w = '#cdb491>#f1e6d4'
BLUE = ['#2c3f66>#1c4a86', '#46618f>#3f86d8', '#7088b8>#8cc4f6']
EYE = dict(lucia=([(54, 38, 62, 43), (69, 34, 80, 41)], [W, w, '#24403c>#1e443c', '#4a6a5e>#2f6e60', '#7f9f8c>#7ab8a0']), akinyi=([(70, 51, 88, 60), (94, 51, 107, 60)], [W, w, '#3a1c0e', '#6a7a70>#a08468']),
 hector=([(60, 43, 74, 51), (87, 40, 100, 47)], [W, w, '#3a2a22>#4a2c1a']), zafir=([(58, 33, 70, 39), (78, 35, 90, 41)], [W, w, '#2a150a']),
 augustin=([(73, 59, 88, 68), (101, 55, 113, 64)], [W, w, '#3e4c50>#3c6078', '#6c7c80>#7aa6c0']), petruta=([(51, 43, 63, 51), (76, 42, 90, 50)], [W, w, *BLUE]),
 max=([(72, 50, 88, 55), (100, 55, 109, 60)], [W, w, '#123c70>#1a5a9c', '#2c6ca0>#3f9ae0', '#78b0d0>#8ccaf6']), grace=([(49, 51, 60, 59), (69, 45, 86, 53)], [W, w, '#3a1c0e', '#5e6a64>#8a5c3c']),
 leo=([(55, 46, 69, 54), (80, 53, 90, 59)], [W, w]), viktor=([(70, 39, 82, 44), (95, 41, 106, 46)], [W, w, *BLUE]))
LIP = dict(lucia=((60, 53, 76, 62), ['#7a1a16', '#a82c22', '#cc4632', '#3a0c0a']), akinyi=((77, 74, 102, 88), ['#6e2e22', '#8c3f2e', '#b05c44', '#2a0f0b']), hector=((72, 66, 94, 78), ['#d98a68', '#b06a4c']),
 zafir=((62, 57, 82, 69), []), augustin=((92, 92, 108, 102), ['#b0503c', '#7c2c20']), petruta=((58, 70, 82, 80), ['#8a4c42', '#b8685a', '#cc7c6a']), max=((70, 74, 98, 88), ['#e4ddd0>#f3ece0', '#c4beb0>#d8d0c4']),
 grace=((56, 70, 81, 83), ['#7a1430', '#a01c42', '#cc3a5e', '#3c0a18']), leo=((55, 69, 82, 83), [W, '#c0b8b0>#d8d0c4', '#c87850']), viktor=((75, 66, 102, 77), []))
hx = lambda c: [int(c[i:i + 2], 16) for i in (1, 3, 5)]
def few(o, sm, box, cols):
    x0, y0, x1, y1 = box; r = sm[y0:y1, x0:x1]; m = o[max(0, y0 - 6):y1 + 6, max(0, x0 - 6):x1 + 6].reshape(-1, 3); u, k = np.unique(m, axis=0, return_counts=True); lit = u @ np.array([.3, .59, .11])
    sk = u[np.where((lit > 70) & (u[:, 0] > u[:, 2] * 1.25) & (u[:, 1] < u[:, 0] * .86), k, 0).argmax()].astype(float); see = [sk, sk * .8, sk * .58, sk * .34, (10, 8, 10)] + [hx(c.split('>')[0]) for c in cols]; use = [sk, sk * .8, sk * .58, sk * .34, (10, 8, 10)] + [hx(c.split('>')[-1]) for c in cols]
    S = np.array([1., 1.2, .9]); d = (((r[:, :, None] - np.array(see, float)[None, None]) * S) ** 2).sum(3).argmin(2); o[y0:y1, x0:x1] = np.round(np.array(use, float)[d]).clip(0, 255)
def merge(o, t=17):  # à-plats : deux tons presque pareils n'en font qu'un, le plus présent (l'encre et les tons rares gardent leur écart)
    u, inv, k = np.unique(o.reshape(-1, 3), axis=0, return_inverse=True, return_counts=True); inv = inv.ravel(); S = np.array([1., 1.2, .9]); to = np.arange(len(u)); kept = []
    for i in np.argsort(-k):
        d = [np.sqrt((((u[i].astype(float) - u[j]) * S) ** 2).sum()) for j in kept]
        if d and min(d) < (t if u[i] @ np.array([.3, .59, .11]) > 48 else 11): to[i] = kept[int(np.argmin(d))]
        else: kept.append(i)
    return u[to][inv].reshape(o.shape)
def go(n):
    z = 160; im = Image.open(f'{sys.argv[1]}/{n}-comic.png').convert('RGB').filter(ImageFilter.MedianFilter(3)); s = im.width / z
    o = np.array(shrink(im, z, 80, .3, .30)); A = np.array(im)
    sm = np.array(im.resize((z, z), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1, 120, 0))).astype(float)
    # bornes : le plus foncé et le plus clair de chaque case, pour que la netteté n'invente pas de halo
    g = np.clip((np.arange(z * 6) + .5) * im.width / (z * 6), 0, im.width - 1).astype(int); B = A[np.ix_(g, g)].reshape(z, 6, z, 6, 3).transpose(0, 2, 1, 3, 4).reshape(z, z, 36, 3)
    lo, hi = np.percentile(B, 12, 2), np.percentile(B, 88, 2); sm = np.clip(sm, lo, hi)
    P0 = np.unique(o.reshape(-1, 3), axis=0).astype(float)
    for b in DETAIL[n]:
        x0, y0, x1, y1 = [int(round(v / s)) for v in b]; c = im.crop(tuple(min(v, 1024) for v in b)); P = np.concatenate([P0, palette(np.array(c), 16)]); r = sm[y0:y1, x0:x1]
        S = np.array([1., 1.2, .9]); d = (((r[:, :, None] - P[None, None]) * S) ** 2).sum(3).argmin(2); o[y0:y1, x0:x1] = np.round(P[d]).clip(0, 255)
    if n in EYE:
        for b in EYE[n][0]: few(o, sm, b, EYE[n][1])
        few(o, sm, *LIP[n])
    if n == 'petruta':  # sourcils plats, front lisse (choix du propriétaire : visage de joueuse de poker)
        q = o[36:43, 66:75]; sk = o[52, 72].copy(); q[np.abs(q.astype(int) - sk).sum(2) > 0] = sk; o[43, 63:67] = sk; o[45, 82] = (12, 20, 36)
    o = by_hand('comic', n, merge(o)); Image.fromarray(o).save(f'{HERE}/stills/comic/{n}.png'); return n
if __name__ == '__main__':
    with Pool() as pool: print(*pool.map(go, sys.argv[2:] or list(DETAIL), 1))
