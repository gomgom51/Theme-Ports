// Un calque de la carte gardé d'une image à l'autre, un peu plus grand que l'écran : la carte le fait glisser et l'étire
// pendant un zoom, et ne le repeint qu'une fois le zoom posé (ou s'il ne couvre plus l'écran). Pour les dessins posés sur
// le monde qui coûtent cher : la banquise (ui/mapice.js), la distance aux côtes (ui/mapsea.js). Ce qui prend plus de 50 ms à
// peindre va à un travailleur, comme les lumières des villes (ui/citylights.js) : ici, la page attend.
const KEPT = {
  margin: 0.25, // le calque dépasse de l'écran de cette part de sa largeur (et de sa hauteur), de chaque côté
  settle: 150, // millisecondes sans changer de zoom avant de repeindre
};

// Le zoom est-il posé (k : pixels de l'écran par degré) ? Sinon, un dessin gardé s'étire en attendant.
export function zoomRests(map, k) {
  const now = performance.now(), zoom = map.keptZoom;
  if (zoom?.k !== k) {
    clearTimeout(zoom?.timer);
    map.keptZoom = { k, at: zoom ? now : -Infinity, timer: setTimeout(() => { map.dirty = true; }, KEPT.settle + 10) };
  }
  return now - map.keptZoom.at >= KEPT.settle;
}

// Ce que la toile g montre du monde : W × H pixels, le point (0°, 0°) à (X0, Y0), k pixels par degré.
export function mapWindow(map, g) {
  const dpr = map.dpr, { cx, cy, scale } = map.view, k = scale * dpr;
  return { k, W: g.canvas.width, H: g.canvas.height, X0: Math.round((dpr * map.w) / 2 - cx * k), Y0: Math.round((dpr * map.h) / 2 - cy * k) };
}
// Où poser le calque L (peint à L.k pixels par degré) quand la carte en montre k, s'il couvre cette fenêtre du monde, à un tour du
// monde près : [x, y, w, h] depuis le point (0°, 0°), ou null.
export function layerSpot(L, k, { x, y, w, h }) {
  const z = k / L.k, top = L.y * z;
  if (top > y + 1 || top + L.h * z < y + h - 1) return null;
  for (const off of [0, -360 * k, 360 * k]) { const left = L.x * z + off; if (left <= x && left + L.w * z >= x + w) return [left, top, L.w * z, L.h * z]; }
  return null;
}

// name : le calque ; key : ce qui le rend périmé (comparé valeur par valeur) ; P : côté d'un pixel de la carte (cartes en
// pixels) ; top, bottom : la bande du monde qu'il couvre, en pixels de l'écran sous l'équateur. paint(c, { k, x, y, w, h }) le peint : w × h
// pixels de l'écran, son coin à (x, y) pixels du point (0°, 0°), à k pixels par degré. Renvoie { c, x, y, w, h } à poser
// sur la toile g (sans transformation), ou null si rien n'est en vue. draft : paint sait faire une ébauche, plus vite (son
// calque porte draft) ; c'est elle qu'on demande tant que le zoom bouge, et le vrai calque la remplace dès qu'il se pose.
export function keptLayer(map, g, name, key, { P = 1, top = -Infinity, bottom = Infinity, draft = false }, paint) {
  const { k, W, H, X0, Y0 } = mapWindow(map, g);
  const y0 = Math.max(-Y0, top), y1 = Math.min(H - Y0, bottom);
  if (y1 <= y0) return null;
  const rest = zoomRests(map, k), kept = (map.kept ||= {});
  const place = (L) => layerSpot(L, k, { x: -X0, y: y0, w: W, h: y1 - y0 });
  const old = kept[name];
  let L = old && old.key.length === key.length && old.key.every((v, i) => v === key[i]) ? old : null, at = L && place(L);
  if (!at || (rest && (L.k !== k || L.draft))) {
    const mx = W * KEPT.margin, my = H * KEPT.margin, snap = (v) => Math.floor(v / P) * P;
    const x = snap(-X0 - mx), y = snap(Math.max(top, -Y0 - my)), w = Math.ceil((W + 2 * mx) / P) * P, h = Math.ceil((Math.min(bottom, H - Y0 + my) - y) / P) * P;
    L = kept[name] = { key, k, x, y, w, h, draft: draft && !rest, c: old?.c || document.createElement('canvas') };
    paint(L.c, L);
    at = [x, y, w, h];
  }
  return { c: L.c, x: X0 + at[0], y: Y0 + at[1], w: at[2], h: at[3] };
}
export function dropLayer(map, name) { if (map.kept) delete map.kept[name]; }
