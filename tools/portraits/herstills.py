# La capitaine rousse en anime d'aujourd'hui (choix du propriétaire, 2026-12-30 : « a more modern anime style for her ») : ses quatre peintures
# (1024 × 1024, faites par ElevenLabs à sa demande, gardées hors du dépôt) ramenées à 160 × 160 et à 80 × 80 dans stills/. Ses traits sont trop
# fins pour shrink.py, qui les perd : réduction plus douce, tenue entre le plus foncé et le plus clair de chaque case, puis une palette à elle.
# HAND : ses yeux verts et ses taches de rousseur, que toute réduction efface, reposés au pixel ; la bande dessinée passe par là aussi (comicstills.py).
# Usage : python3 tools/portraits/herstills.py dossier-des-peintures   (dossier/herJolly-anime.png… ; quelques secondes)
import sys, numpy as np
from PIL import Image, ImageFilter
from kit import HERE, hx
from shrink import palette, snap

LETTERS = dict(
    comic=dict(K='#070706', W='#f1e6d4', w='#c9bfae', D='#1c7440', G='#45b468', l='#b4ecb0', s='#f38643'),
    anime=dict(K='#0c0c14', W='#f8f4ee', w='#c9c4c4', D='#17683a', G='#3cb055', l='#8be388'))
# Par style et par humeur : (x, y, lignes) avec les lettres du style (l'espace laisse), (couleur, points) pour les taches de rousseur, et
# ({ton: ton}, zone) : le bord éclairé de son foulard, trop vert pour prendre la couleur de la compagnie.
HAND = {
    ('comic', 'herJolly', 160): [(63, 52, [' DGlGDWW', 'wDGKGDWWw', ' DGGDw']), (86, 50, ['DGlGDWW', 'DGKGDWW', 'DGGDw']),
        ('#bd5328', [(60, 60), (63, 58), (67, 59), (71, 58), (61, 64), (65, 62), (69, 62), (63, 67), (67, 65), (76, 58), (79, 60), (81, 56), (84, 58), (92, 58), (94, 61), (96, 59), (92, 63), (95, 65), (59, 67)])],
    ('comic', 'herFierce', 160): [(68, 53, ['   D', 'GGDG   K']), (90, 52, ['   G', 'GDDD']),
        ('#c25f30', [(64, 60), (67, 58), (71, 60), (74, 58), (70, 62), (73, 64), (78, 60), (68, 66), (81, 57), (84, 60), (87, 58), (82, 62), (93, 59), (96, 58), (94, 62), (98, 61), (96, 65)])],
    ('comic', 'herAngry', 160): [(60, 59, ['WWDGlGK', 'WWDGKGDWK', ' wDGGGDWWw']), (86, 60, [' KDGlGDWW', 'WWDGKGWWw', 'WWDGGDw']),
        (89, 47, ['s ss', '    s', '   ss', '   ssss', '  sss s', '  ss', '  ss', '  s']),  # la veine de colère des mangas, ôtée du front
        ('#a83a1a', [(56, 66), (59, 65), (62, 67), (57, 70), (61, 71), (65, 69), (59, 74), (64, 73), (68, 66), (70, 69), (73, 66), (76, 65), (79, 67), (75, 69), (85, 67), (88, 69), (91, 67), (94, 69), (90, 72), (87, 73), (93, 73), (97, 67)])],
    ('comic', 'herSleepy', 160): [('#bd5328', [(69, 68), (72, 66), (75, 68), (71, 71), (74, 73), (78, 70), (81, 68), (77, 74), (81, 72), (84, 70), (87, 73), (85, 75), (90, 71), (93, 73), (72, 76), (80, 77), (100, 87), (102, 84), (98, 89), (97, 60), (94, 57)])],
    ('anime', 'herJolly', 160): [(61, 67, ['KDGWD', 'DGKGD', 'DGGGD', ' DlD']), (84, 60, ['KDGWDK', 'DGKKGD', 'DGKKGD', 'DllD']),
        ('#c8713e', [(70, 73), (72, 69), (75, 67), (74, 74), (77, 71), (79, 69), (81, 72), (82, 67), (83, 69), (85, 71), (87, 68), (88, 73), (91, 70), (93, 66), (94, 70), (60, 74), (62, 76), (64, 73), (59, 77)])],
    ('anime', 'herJolly', 80): [(31, 34, ['DG', 'GG']), (42, 30, ['KGGW', 'DGGw']), ('#cf7c48', [(35, 35), (37, 34), (39, 36), (41, 34), (43, 37), (45, 34), (47, 35), (30, 37), (32, 38)])],
    ('anime', 'herFierce', 160): [({'#7dd7f4': '#78b0ff', '#a6ecf9': '#88c0ff'}, (115, 98, 160, 131)), (61, 67, ['KDGWDK', 'DGKKGD', 'DGGGGD', ' DllD']), (83, 60, [' DGGWDw', 'DGGKGDW', 'DGKKGDw', ' DGllD']),
        ('#c8713e', [(69, 70), (71, 72), (72, 69), (74, 71), (77, 70), (76, 73), (79, 72), (81, 69), (83, 71), (85, 69), (87, 72), (88, 67), (90, 70), (92, 67), (84, 74), (94, 65), (91, 73), (60, 74), (62, 76), (58, 76), (64, 74)])],
    ('anime', 'herFierce', 80): [({'#88e4fa': '#82bcff'}, (57, 49, 80, 66)), (30, 33, ['DGW', 'DGG']), (42, 30, ['DGW', 'GGD']), ('#cf7c48', [(35, 35), (37, 36), (39, 35), (42, 35), (44, 34), (41, 37), (46, 33), (30, 37)])],
    ('anime', 'herAngry', 160): [('#b8502c', [(70, 70), (75, 70), (78, 68), (77, 73), (80, 72), (82, 69), (84, 73), (86, 70), (88, 67), (90, 72), (92, 69), (94, 66), (95, 71), (60, 72), (62, 74), (64, 71), (58, 74), (66, 73)])],
    ('anime', 'herAngry', 80): [(43, 31, [' GG', ' G']), ('#c25a34', [(38, 36), (40, 34), (42, 36), (44, 35), (46, 33), (48, 35), (31, 36), (33, 37), (35, 35)])],
    ('anime', 'herSleepy', 160): [('#c8713e', [(69, 73), (72, 70), (74, 73), (77, 71), (79, 74), (82, 70), (84, 73), (86, 68), (88, 72), (90, 69), (80, 68), (92, 66), (61, 76), (64, 77), (76, 76), (83, 76)])],
    ('anime', 'herSleepy', 80): [('#cf7c48', [(35, 36), (37, 37), (39, 35), (41, 37), (43, 35), (45, 36), (36, 34), (40, 39)])],
}
def by_hand(style, who, o):
    for what, *v in HAND.get((style, who, len(o)), ()):
        if isinstance(what, str):
            for x, y in v[0]: o[y, x] = hx(what)
            continue
        if isinstance(what, dict):
            x0, y0, x1, y1 = v[0]; z = o[y0:y1, x0:x1]
            for a, b in what.items(): z[(z == hx(a)).all(-1)] = hx(b)
            continue
        for j, r in enumerate(v[1]):
            for i, c in enumerate(r):
                if c != ' ': o[v[0] + j, what + i] = hx(LETTERS[style][c])
    return o
def soft(im, n, k):
    a = np.array(im.resize((n, n), Image.LANCZOS).filter(ImageFilter.UnsharpMask(.7, 90, 0))); A = np.array(im); H = im.width
    g = np.clip((np.arange(n * 6) + .5) * H / (n * 6), 0, H - 1).astype(int); B = A[np.ix_(g, g)].reshape(n, 6, n, 6, 3).transpose(0, 2, 1, 3, 4).reshape(n, n, 36, 3)
    a = np.round(np.clip(a.astype(float), np.percentile(B, 10, 2), np.percentile(B, 90, 2))).astype(np.uint8); P = palette(a.repeat(4, 0).repeat(4, 1), k)
    return np.round(P[snap(a, P)]).clip(0, 255).astype(np.uint8)
if __name__ == '__main__':
    from comicstills import merge
    for who in ('herJolly', 'herFierce', 'herAngry', 'herSleepy'):
        im = Image.open(f'{sys.argv[1]}/{who}-anime.png').convert('RGB')
        for n, k in ((160, 100), (80, 64)): Image.fromarray(by_hand('anime', who, merge(soft(im, n, k), 14))).save(f'{HERE}/stills/captain-{who}-{n}.png')
