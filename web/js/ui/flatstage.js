// La toile de secours des images vivantes : sans carte graphique (WebGL 2), la même scène posée sur un ciel et une mer en aplats, sans
// vagues ni lumières. Mêmes noms que Stage (livingstage.js), pour que la scène s'y dessine sans le savoir.
import { h } from './dom.js';
import { Duo, nightAt, skyAt } from './livingstage.js';

const rgb = (c) => `rgb(${c.map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255)).join(' ')})`;
export class FlatStage {
  constructor() { Object.assign(this, { canvas: h('canvas'), t: 0, cam: 0, env: { hour: 12, cover: 0.2, rain: 0, wind: 0.4, glow: 0 } }); this.g = this.canvas.getContext('2d'); }
  size(W, H) {
    if (W === this.W && H === this.H) return;
    Object.assign(this, { W, H, scene: new Duo(W, H), refl: new Duo(W, H) }); Object.assign(this.canvas, { width: W, height: H });
  }
  begin() { this.scene.clear(); this.refl.clear(); }
  light() {}
  end({ HZ, WL }) {
    const { g, W, H, env } = this, q = skyAt(env.hour, env.cover), n = nightAt(env.hour), fill = (y, to, cols) => {
      const k = g.createLinearGradient(0, y, 0, to);
      cols.forEach((c, i) => k.addColorStop(i / (cols.length - 1), rgb(c)));
      g.fillStyle = k; g.fillRect(0, y, W, to - y);
    };
    fill(0, HZ, q.sky); fill(HZ, H, [q.seaA, q.seaB]);
    g.save(); g.beginPath(); g.rect(0, WL, W, H - WL); g.clip(); g.globalAlpha = 0.3; g.drawImage(this.refl.a, 0, 0); g.restore();
    g.drawImage(this.scene.a, 0, 0);
    if (n > 0.05) { g.save(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = n * 0.45; g.fillStyle = '#26305a'; g.fillRect(0, 0, W, H); g.restore(); }
    g.globalAlpha = env.glow; g.drawImage(this.scene.e, 0, 0); g.globalAlpha = 1;
  }
}
