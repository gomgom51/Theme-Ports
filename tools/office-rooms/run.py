# Les dix pièces du bureau, modelées et éclairées dans Blender, puis tramées en pixels (choix du propriétaire, 2026-12-24).
# 1. pip install bpy numpy pillow (dans un environnement à part ; carte graphique inutile, environ une minute par pièce)
# 2. python run.py <dossier> <pièce> [rayons par pixel, 64], pour 1, 1t (avec la table des méfaits), 1b (liste noire), 1bt… 5bt
# 3. node views.mjs <dossier des vues> (ce qu'on voit par les fenêtres : web/js/ui/officeview.js)
# 4. python export.py <dossier> <dossier des vues> : écrit web/img/office/ et web/js/ui/officerooms.js
# 5. python film.py <dossier> : les pièces lampes éteintes et la découpe du bureau, pour le film d'un nouveau niveau
# roomN.py : le niveau N ; parts.py, shadow.py : meubles partagés, liste noire ; kit.py : outils, lampes, rendu ; comp.py : trame.
import sys, os, json, math, random; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
OUT, name = sys.argv[1], sys.argv[2]; SPP = int(sys.argv[3]) if len(sys.argv) > 3 else 64; os.makedirs(OUT, exist_ok=True)
from kit import *
import kit
reset(); kit._m.clear(); random.seed(4)
import importlib
class O: pass
o = O(); o.b = 'b' in name; o.t = 't' in name; W, H = 784, 252
A = importlib.import_module('room' + name[0]).build(o, W, H)
A['groups'] = list(kit.G)
json.dump(A, open(os.path.join(OUT, f'{name}.json'), 'w'))
render(os.path.join(OUT, name), list(kit.G), SPP)
