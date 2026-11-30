#!/usr/bin/env python3
# Bruitages « de bureau » du jeu, entièrement calculés ici (numpy, aucun échantillon extérieur) :
#   opportunite     une feuille poussée sur le bureau, qui ralentit et s'arrête (une opportunité paraît)
# Bruits sans hauteur, pour ne pas se mêler aux cloches, cornes et harpe. Chaque son est égalisé
# (-24 LUFS, très discret) puis écrit en mp3 dans web/sons/ (ffmpeg et libmp3lame requis).
#
#   python3 tools/sounds/office.py                     tous les sons
#   python3 tools/sounds/office.py opportunite         un seul
import os, subprocess, sys, tempfile, wave
import numpy as np

SR = 44100
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
LUFS = -24.0


def t_axis(dur):
    return np.arange(int(dur * SR)) / SR


def band(noise, lo=None, hi=None, order=2):
    """Filtre doux dans le domaine fréquentiel (passe-haut lo, passe-bas hi)."""
    n = len(noise)
    f = np.fft.rfftfreq(n, 1 / SR)
    H = np.ones_like(f)
    if lo:
        H *= 1 / np.sqrt(1 + (lo / np.maximum(f, 1e-3)) ** (2 * order))
    if hi:
        H *= 1 / np.sqrt(1 + (f / hi) ** (2 * order))
    return np.fft.irfft(np.fft.rfft(noise) * H, n)


def env(t, attack, decay):
    return np.clip(t / max(attack, 1e-4), 0, 1) * np.exp(-t / decay)


def norm(x):
    return x / (np.abs(x).max() + 1e-9)


def room(x, wet=0.05, length=0.28, seed=3):
    """Petite pièce sèche : bruit qui décroît vite, assombri, un canal par oreille."""
    r = np.random.default_rng(seed)
    t = t_axis(length)
    out = []
    for ch in range(2):
        ir = band(r.standard_normal(len(t)) * np.exp(-t / 0.06), lo=150, hi=4500)
        ir[: int(0.004 * SR)] = 0  # premières réflexions après 4 ms
        ir /= np.sqrt(np.sum(ir ** 2))
        n = len(x[ch]) + len(ir) - 1
        out.append(x[ch] + wet * np.fft.irfft(np.fft.rfft(x[ch], n) * np.fft.rfft(ir, n), n)[: len(x[ch])])
    return np.array(out)


def stereo(x, drift=0.0):
    """Le son passe un peu de gauche à droite (drift), à puissance constante."""
    a = (np.linspace(-drift, drift, len(x)) + 1) * np.pi / 4
    return np.array([np.cos(a) * x, np.sin(a) * x])


# --- La feuille qui glisse -------------------------------------------------------------------

def paper_slide(rng, at0=0.02, length=0.3, peak_at=0.35, pat=0.18, total=0.5):
    """Frottement dont l'intensité et la brillance suivent la vitesse de la feuille, grain irrégulier,
    à peine un « pat » feutré quand elle s'arrête."""
    t = t_axis(total)
    n = len(t)
    # vitesse : monte vite, ralentit en douceur jusqu'à l'arrêt
    u = np.clip((t - at0) / length, 0, 1)
    v = np.where(u < peak_at, np.sin(np.pi / 2 * u / peak_at), np.cos(np.pi / 2 * (u - peak_at) / (1 - peak_at))) ** 1.5
    v[(t < at0) | (t > at0 + length)] = 0
    # deux bandes, la plus aiguë suit la vitesse (plus vite = plus brillant)
    w = rng.standard_normal(n)
    lo, hi = norm(band(w, lo=700, hi=3200)), norm(band(w, lo=2400, hi=6500))
    grain = 0.65 + 0.35 * norm(band(rng.standard_normal(n), hi=60))  # le papier accroche par endroits
    out = (lo * (0.7 + 0.3 * (1 - v)) + hi * v) * v * grain
    # fibres : clics très brefs et rares
    clicks = np.zeros(n)
    for i in np.where(rng.random(n) < 0.0016 * v)[0]:
        k = min(n - i, 60)
        clicks[i:i + k] += rng.uniform(0.2, 0.5) * np.exp(-np.arange(k) / 8) * rng.choice([-1, 1])
    out += 0.6 * band(clicks, lo=2000, hi=8000)
    # arrêt : petit « pat », sans silence avant
    k = t >= at0 + length * 0.9
    tt = t[k] - (at0 + length * 0.9)
    out[k] += pat * norm(band(rng.standard_normal(k.sum()), lo=180, hi=1100) * env(tt, 0.002, 0.018))
    return stereo(out, drift=0.25)


# nom du fichier dans web/sons/ → (fonction, graine du hasard)
CUES = {
    'opportunite': (paper_slide, 11),
}


def lufs(path):
    log = subprocess.run(['ffmpeg', '-hide_banner', '-i', path, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
    return float([l for l in log.splitlines() if l.strip().startswith('I:')][-1].split()[1])


def render(name):
    fn, seed = CUES[name]
    y = room(fn(np.random.default_rng(seed)))
    fade = int(0.03 * SR)
    y[:, -fade:] *= np.linspace(1, 0, fade)
    y = y / np.abs(y).max() * 0.5
    dst = os.path.join(ROOT, 'web', 'sons', name + '.mp3')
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
    print(f'{dst}: {lufs(dst)} LUFS')


if __name__ == '__main__':
    for name in sys.argv[1:] or CUES:
        render(name)
