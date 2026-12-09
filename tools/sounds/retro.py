#!/usr/bin/env python3
# Bruitages « vieux jeu » (puce sonore 8 bits), entièrement calculés ici (numpy, aucun échantillon extérieur) :
#   papier-brule   le papier sans reçu d'un colis qui brûle (« Empocher, brûler le papier », ui/parcelpay.js)
# La puce est imitée telle quelle : un canal de bruit à registre à décalage (LFSR de 15 bits), des réglages changés
# 60 fois par seconde comme le faisaient les pilotes de son, volumes sur 16 crans. Graines fixes : mêmes fichiers.
# Chaque son est égalisé (-21 LUFS, comme les autres petits sons) puis écrit en mp3 dans web/sons/.
#
#   python3 tools/sounds/retro.py                 tous les sons
#   python3 tools/sounds/retro.py papier-brule    un seul
import os, subprocess, sys, tempfile, wave
import numpy as np

SR = 44100
FPS = 60                      # les réglages changent à chaque image, comme sur la console
CPU = 1789773                 # horloge de la puce (NTSC)
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
LUFS = -21.0
# Périodes du canal de bruit (cycles d'horloge entre deux pas du registre) : 0 = sifflement aigu, 15 = grondement.
NOISE_PERIODS = [4, 8, 16, 32, 64, 96, 128, 160, 202, 254, 380, 508, 762, 1016, 2034, 4068]


def lfsr(short):
    """Une période complète de la sortie du registre (1 = son, 0 = silence) ; court : le bruit métallique."""
    tap = 6 if short else 1
    r, out = 1, []
    for _ in range(32767):
        out.append(1 - (r & 1))
        fb = (r & 1) ^ ((r >> tap) & 1)
        r = (r >> 1) | (fb << 14)
    return np.array(out, dtype=float)


SEQ = {'long': lfsr(False), 'short': lfsr(True)}


def frames_to_samples(values, n):
    """Réglage tenu pendant toute l'image (1/60 s)."""
    idx = np.minimum((np.arange(n) * FPS) // SR, len(values) - 1)
    return np.asarray(values, dtype=float)[idx]


def noise(frames, n):
    """Canal de bruit : frames = [(période 0-15, volume 0-15, mode)], la sortie moyennée sur chaque échantillon
    (pas de repliement même quand le registre tourne plus vite que l'échantillonnage)."""
    rate = frames_to_samples([CPU / NOISE_PERIODS[p] for p, _, _ in frames], n)
    vol = frames_to_samples([v for _, v, _ in frames], n)
    mode = [m for _, _, m in frames]
    out = np.zeros(n)
    edges = np.concatenate([[0.0], np.cumsum(rate / SR)])  # pas du registre écoulés au début de chaque échantillon
    for m in set(mode):
        seq = SEQ[m]
        L = len(seq)
        cs = np.concatenate([[0.0], np.cumsum(seq)])
        def area(x):  # somme de la sortie sur [0, x) pas, en boucle
            k, r = np.floor_divide(x, L), np.mod(x, L)
            i = np.floor(r).astype(int)
            return k * cs[-1] + cs[i] + (r - i) * seq[np.minimum(i, L - 1)]
        a, b = edges[:-1], edges[1:]
        avg = (area(b) - area(a)) / np.maximum(b - a, 1e-9)
        sel = frames_to_samples([1.0 if x == m else 0.0 for x in mode], n) > 0
        out[sel] = avg[sel]
    return out * vol


def mix(nz):
    """Mélangeur non linéaire de la puce (canal de bruit), puis ses filtres de sortie (passe-haut 90 Hz, passe-bas 14 kHz)."""
    t = np.where(nz > 0, 159.79 / (1.0 / (np.maximum(nz, 1e-9) / 12241.0) + 100), 0.0)
    return band(t, lo=90, hi=14000)


def band(x, lo=None, hi=None, order=1):
    n = len(x)
    f = np.fft.rfftfreq(n, 1 / SR)
    H = np.ones_like(f)
    if lo:
        H *= 1 / np.sqrt(1 + (lo / np.maximum(f, 1e-3)) ** (2 * order))
    if hi:
        H *= 1 / np.sqrt(1 + (f / hi) ** (2 * order))
    return np.fft.irfft(np.fft.rfft(x) * H, n)


def ramp(a, b, k):
    return [round(a + (b - a) * i / max(k - 1, 1)) for i in range(k)]


# --- A. Crépitement : un feu de bruit seul, qui prend, crépite et s'éteint --------------------------------------

def crackle(rng):
    fr = []
    for v in (5, 9, 12, 14):                                      # ça prend : souffle qui s'enfle
        fr.append((11, v, 'long'))
    body = 34
    i = 0
    while i < body:                                               # la flamme : un souffle sourd qui vacille
        base = 10 - 3 * i / body
        if rng.random() < 0.18:                                   # un crépitement : bref, aigu, parfois doublé
            fr.append((int(rng.choice([2, 3, 4])), 15, 'long'))
            if rng.random() < 0.4:
                fr += [(10, max(2, int(base) - 4), 'long'), (int(rng.choice([2, 3])), 13, 'long')]
                i += 2
        else:
            fr.append((int(rng.choice([9, 10, 10, 11])), int(np.clip(base + rng.integers(-2, 3), 1, 15)), 'long'))
        i += 1
    for p, v in zip(ramp(11, 14, 12), ramp(7, 0, 12)):            # elle s'éteint, plus sourde
        fr.append((p, v, 'long'))
    n = int(len(fr) / FPS * SR)
    return mix(noise(fr, n))


# nom du fichier dans web/sons/ → (fonction, graine du hasard)
CUES = {
    'papier-brule': (crackle, 7),  # choix de Clement (2026-12-10) parmi trois essais : crépitement, embrasement, grésillement
}


def lufs(path):
    log = subprocess.run(['ffmpeg', '-hide_banner', '-i', path, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
    return float([l for l in log.splitlines() if l.strip().startswith('I:')][-1].split()[1])


def render(name, outdir):
    fn, seed = CUES[name]
    y = fn(np.random.default_rng(seed))
    fade = int(0.02 * SR)
    y[-fade:] *= np.linspace(1, 0, fade)
    y = y / np.abs(y).max() * 0.5
    y = np.array([y, y])
    dst = os.path.join(outdir, name + '.mp3')
    with tempfile.TemporaryDirectory() as tmp:
        src = os.path.join(tmp, name + '.wav')
        with wave.open(src, 'wb') as w:
            w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
            w.writeframes((np.clip(y.T, -1, 1) * 32767).astype('<i2').tobytes())
        gain = 0.0
        for _ in range(3):  # l'encodeur déplace un peu la mesure : on corrige deux fois
            subprocess.run(['ffmpeg', '-hide_banner', '-y', '-loglevel', 'error', '-i', src, '-af',
                            f'volume={gain}dB,alimiter=limit=0.8:attack=0.5:release=40:level=disabled',
                            '-ar', str(SR), '-c:a', 'libmp3lame', '-b:a', '160k', dst], check=True)
            gain = round(gain + LUFS - lufs(dst), 2)
    print(f'{dst}: {lufs(dst)} LUFS, {len(y[0]) / SR:.2f} s')


if __name__ == '__main__':
    out = os.environ.get('OUT') or os.path.join(ROOT, 'web', 'sons')
    for name in sys.argv[1:] or CUES:
        render(name, out)
