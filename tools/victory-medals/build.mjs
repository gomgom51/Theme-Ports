// Peint les quatre grandes médailles des pages de victoire (medal.js) et les enregistre dans web/img/medals/ : <victoire>-<points>.webp,
// sans perte. Deux tailles, à un point par pixel de l'écran : 152 en 2560 × 1440, 114 en 1920 × 1080 (et en 3840 × 2160, doublés).
// Usage : node tools/victory-medals/build.mjs        (deux secondes ; il faut Python avec Pillow)
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { medal } from './medal.js';

const OUT = fileURLToPath(new URL('../../web/img/medals/', import.meta.url));
const SAVE = 'import sys; from PIL import Image; n = int(sys.argv[1]); Image.frombytes("RGBA", (n, n), sys.stdin.buffer.read()).save(sys.argv[2], lossless=True, quality=100, method=6)';
for (const kind of ['domination', 'reputation', 'legend', 'shadow']) for (const n of [152, 114]) {
  const file = join(OUT, `${kind}-${n}.webp`), r = spawnSync('python3', ['-c', SAVE, String(n), file], { input: Buffer.from(medal(kind, n)) });
  if (r.status) throw new Error(r.stderr.toString());
  console.log(file);
}
