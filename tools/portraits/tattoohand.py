# Les retouches à la main de tattoostills.py. TONES : keep = zones claires que le papier ne doit pas envahir, et leur couleur ; swap = une
# couleur mise à la place d'une autre (partout, ou dans une zone) ; stripes = les rayures d'un costume. HAND, en pixels de l'image finie :
# (x, y, lignes) avec les couleurs de LETTERS et d'INK (l'espace laisse), ou (polygon | line, points, couleur).
LETTERS = dict(k='#141210', w='#fbf3de')
INK = dict(
 lucia={'.': '#dc9e64', ',': '#b8703c', 'g': '#2f8a58'}, hector={'.': '#f8bf96', ',': '#cd9466', 'n': '#8a4a20', 't': '#7a3a18'}, akinyi={'.': '#a15c2b', ',': '#82451f', 'n': '#6a3216'},
 zafir={'.': '#c47d41', ',': '#855227', 'n': '#7a4220'}, augustin={'.': '#f29d79', ',': '#d26b4b', 'b': '#4f8098'}, petruta={'.': '#f1bf9b', ',': '#da9e75', 'b': '#3f8fe0'}, max={'.': '#eca366', ',': '#b17038', 'b': '#3a80d0'},
 grace={'.': '#9d5828', ',': '#723d1c', 'n': '#6a3418', 'p': '#ab134d', 'd': '#7a0e2d'}, leo={'.': '#f0b36f', ',': '#d58e4d', 'n': '#6b3c1a'}, viktor={'.': '#f2cd9b', ',': '#c48e58', 'b': '#6fb4dc', 'n': '#6b4422'},
 jolly={'p': '#f0dfb8', 'o': '#edb32e'}, angry={'b': '#3a86e0'}, afraid={'b': '#3a86e0'},
 proud={'.': '#f6a262', 'b': '#3a86e0'}, fierce={'.': '#faa967', 'b': '#3a86e0'}, shady={'.': '#f4a463', 'b': '#3a86e0'}, weary={'b': '#3a86e0'},
 herJolly={'.': '#f9a55f', 'g': '#046d3d', 'f': '#d53713'}, herFierce={'.': '#f8a761', 'g': '#156c44', 'f': '#d04013'}, herAngry={'g': '#046c3c', 'f': '#cf3c11'}, herSleepy={'.': '#f8a75f', 'f': '#cc3d0e'})
box = lambda x0, y0, x1, y1: [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
ARM = [(135, 108), (137, 95), (145, 92), (153, 98), (157, 108), (156, 123), (151, 134), (154, 148), (158, 160), (139, 160), (139, 137), (133, 134), (133, 109)]  # la main et le bras de Lucía
ROBE = [(45, 28), (52, 12), (66, 3), (84, 2), (100, 8), (104, 26), (108, 34), (112, 56), (120, 92), (126, 102), (118, 116), (104, 108), (112, 160), (62, 160), (44, 110), (36, 98), (44, 60)]
def eyes(a, b, *B): return [(a, b, box(*v)) for v in B]
TONES = dict(
 lucia=dict(keep=[(ARM, '#e9c48e')], swap=[('#e9c48e', '#dc9e64'), ('#d79e61', '#b8703c'), *eyes('#274b34', '#2f8a58', (58, 46, 71, 55), (78, 40, 97, 51)), *eyes('#ecd6ac', '#fbf3de', (58, 46, 71, 55), (78, 40, 97, 51))]),
 zafir=dict(keep=[(ROBE, '#f6eacf')]), hector=dict(swap=eyes('#703517', '#8a4a20', (58, 55, 73, 63), (88, 55, 105, 65))),
 akinyi=dict(swap=[('#b97d29', '#a15c2b', box(84, 74, 98, 84))] + eyes('#3f2013', '#6a3216', (68, 63, 84, 70), (95, 63, 110, 70)) + eyes('#562b16', '#6a3216', (68, 66, 84, 69), (95, 66, 110, 69))),
 augustin=dict(swap=eyes('#3e5c5f', '#4f8098', (68, 62, 84, 71), (95, 60, 108, 68))), petruta=dict(swap=eyes('#2f75b7', '#3f8fe0', (56, 58, 74, 66), (88, 58, 106, 66)) + eyes('#eddab5', '#fbf3de', (56, 58, 74, 66), (88, 58, 106, 66))),
 max=dict(swap=eyes('#2c5b92', '#3a80d0', (69, 50, 84, 60), (96, 54, 108, 61)) + eyes('#f0dab5', '#fbf3de', (69, 50, 84, 60), (96, 54, 108, 61), (70, 76, 102, 90)), stripes=([(0, 118), (40, 118), (62, 128), (110, 100), (160, 120), (160, 160), (0, 160)], '#0f2135', '#6d7f96', '#3c4d68')),
 grace=dict(swap=eyes('#532a16', '#7a3e1c', (56, 58, 72, 66), (84, 52, 102, 61))), leo=dict(swap=eyes('#432b0e', '#6b3c1a', (66, 58, 84, 68), (94, 62, 108, 72))),
 viktor=dict(swap=[('#be3124', '#e7ac41', box(100, 0, 160, 80)), *eyes('#88b1c2', '#6fb4dc', (68, 44, 116, 52)), *eyes('#f0dbb4', '#fbf3de', (68, 44, 116, 52))]))
HAND = {
 ('zafir', 160): [(54, 45, ['kkkk', 'nkkn', 'nnnn']), (76, 45, ['kkk', 'nkn', 'nnn'])],
 ('lucia', 80): [(39, 20, ['   ,,,,,,', '.,kkkkkkkk', '.kwgkgwk..', '..wgggw...', '...kkk....', '..........']), (30, 24, ['kkkkkk', 'kwgkwk', 'kwggw.', ',kkk..']),
    ('polygon', [(71, 42), (72, 31), (77, 19), (78, 19), (77, 31), (75, 42)], '#fbf3de'), ('line', [(74, 41), (75, 31), (77, 22)], '#9c8f76'), ('line', [(75, 41), (76, 31), (77, 25)], '#9c8f76'), ('line', [(71, 42), (72, 31), (77, 19)], '#141210'), ('line', [(78, 19), (77, 31), (75, 43)], '#141210')],
 ('viktor', 80): [(36, 22, ['kkkkkkkkkk', 'kwbkbwwkk,', '.wbbbwwk,.', '..nnnnn...']), (49, 22, ['kkkkkkkkk', 'kkwbkbwk', 'kkwbbbwk', 'kk.nnnn.']), (43, 30, [',']), (46, 27, ['.'])],
 ('hector', 80): [(27, 26, ['kkktkkkkktk', 'k.........k', 't..kkkkkk.k', 'k..wnknw..t', 'k..wnnnw..k', 'k...,,,...k', 't.........k', 'kk.......kt', '.kkktkkkkk.']), (42, 26, ['kktkkkkktkk', 'k.........k', 'k.kkkkkkk.t', 't..wnknww.k', 'k..wnnnww.k', 'k...,,,...k', 'k.........t', 'kt.......kk', '.k.......k.', '.kkkkktkkk.']), (34, 42, ['kkk.......k', '...kkkkkkk.'])],
 ('akinyi', 80): [(32, 30, ['..,,,,,,...', '...kkkkkk..', 'kkkkkkkkkk.', '.kkwnknwwk.', '...wnnnww..', '....kkkkk..']), (47, 30, ['..,,,,..', '..kkkkk.', '.kkkkkkk', '.wnknwk.', '.wnnnw..', '..kkk...'])],
 ('zafir', 80): [(25, 22, ['kkkkkk', 'kwnnwk', '.kkkk.']), (33, 22, ['kkkkkkkkkk', '.kwwnnwkk.', '..kkkkkk..'])],
 ('augustin', 80): [(33, 31, ['..kkkkkk.', '.kwbkbwwk', '..wbbbww.', '...kkkk..', '..,,,,...']), (48, 31, ['kkkkkk.', 'wbkbwk.', 'wbbbw..', '.kkkk..'])],
 ('petruta', 80): [(28, 28, ['..........', '.kkkkkkkk.', '.kwwbkbwk.', '..wwbbbw..', '...kkkk...']), (43, 28, ['..........', '.kkkkkkkk.', '.kwbkbwwk.', '..wbbbww..', '...kkkk...'])],
 ('max', 80): [(34, 25, ['.kkkkkkkkkk', '.kkkkkkkkk.', 'kwwbkbwwk..', '.kwbbbwk...', '...kkk.....']), (49, 27, ['kkkkkk', 'wbkbwk', '.bbbw.', '.kkk..'])],
 ('grace', 80): [(27, 28, ['..kkkkkk.', '.kkkkkkkk', '.kwwnknwk', '..wwnnnw.', '...kkkk..']), (41, 26, ['...kkkkkk..', '..kkkkkkkkk', '.kwwnknwk..', '.wwwnnnw...', '..kkkkkk...']), (33, 40, ['......kkkk....', '..kkkkpppkkkk.', '.kdddpppddk...', 'kkkkkkkkkkkk..', '..kppppppk....', '...kpppkk.....', '....,,,.......'])],
 ('leo', 80): [(33, 30, ['.kkkkkk.', 'kwnknwk.', '.wnnnw..', '..kkk...']), (48, 32, ['.kkkkkk', 'kwnknwk', '.wnnnw.', '..kkk..'])],
 ('jolly', 80): [(5, 29, ['kppkokppk', 'pppkokppp', 'pppkokppp', 'kkkkokkkk', 'ooooooooo', 'kkkkokkkk', 'pppkokppp', 'pppkokppp', 'kppkokppk'])],
 ('proud', 80): [(22, 30, ['kwbkww', '.wbbww', '..kkk.']), (36, 31, ['kwbkwwk', '.wbbwww', '..kkkk.'])],
 ('fierce', 80): [(24, 30, ['kkkkkk', 'kwwbkk', '.kwbbk', '..kkk.']), (36, 31, ['kwwbkwk', 'kwwbbwk', '.kkkkk.'])],
 ('shady', 80): [(24, 31, ['kwwbbk', '.wwbkk', '..kkk.']), (36, 32, ['kwwwbbk', 'kwwwbkk', '.kkkkk.'])],
 ('weary', 80): [(30, 32, ['k']), (28, 33, ['bk', 'bb']), (40, 34, ['bk', 'bb'])],
 ('angry', 80): [(24, 30, ['wbbk', 'wkbw', 'wbbw']), (36, 30, ['kkwwww', 'bbwwww', 'kbwwww', 'bbwwwk'])],
 ('afraid', 80): [(26, 33, ['bbb', 'bkb', 'bbb']), (38, 34, ['bbb', 'bkb', 'bbb']), (23, 45, ['  kwwwwwwwwkk', ' kwwkwwkwwwwwkk', ' kwwkwwkwwkwwwwk', ' kkkkkkkkwwkwwkwwk', ' kwkwwkwwkkkkkkwwk', '  kwkwwkwwkwwkkkk', '   kkkkkkwwkwwkwk', '          kkkkwk'])],
 # La capitaine : son regard, ses taches de rousseur, sa barre à roue, que 80 brouillait.
 ('herJolly', 80): [(36, 32, [' wwgkgw', 'wwwgggwk', 'kkkkkkk']), (23, 35, [' f', '', '  f', 'f']), (30, 35, [' f', 'f  f', '  f']), (36, 35, ['  .f...', ' .f...f.', '  ..f..', '   f..f.', '   ....']),
    ('polygon', [(0, 22), (18, 22), (18, 43), (15, 44), (0, 46)], '#f0dfb8'), *[('rectangle', b, '#0f0f0f') for b in ((8, 24, 10, 44), (0, 33, 18, 35), (2, 27, 4, 29), (14, 27, 16, 29), (2, 39, 4, 41), (14, 39, 16, 41))],
    ('ellipse', (2, 27, 16, 41), '#0f0f0f'), ('ellipse', (3, 28, 15, 40), '#f5b71d'), ('ellipse', (5, 30, 13, 38), '#0f0f0f'), ('ellipse', (6, 31, 12, 37), '#f0dfb8'),
    *[('line', b, '#f5b71d') for b in ((9, 25, 9, 43), (1, 34, 17, 34))], ('rectangle', (8, 33, 10, 35), '#9b5e1c'), *[('point', [p], '#f5b71d') for p in ((3, 28), (15, 28), (3, 40), (15, 40))]],
 ('herFierce', 80): [(23, 35, ['f', '', ' f', 'f']), (30, 35, [' f', '   f', 'f f']), (36, 35, [' f  f', '   f  f', ' f  f', '     f'])],
 ('herAngry', 80): [(23, 36, ['f', '', ' f']), (31, 35, ['f', '  f', 'f'])],
 ('herSleepy', 80): [(29, 35, ['.', '.']), (20, 39, ['  f', 'f', '  f']), (31, 38, ['f', ' f', 'f']), (36, 39, ['  f', 'f', '', '', ' f  f', '   f'])]}
