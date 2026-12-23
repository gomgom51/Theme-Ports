// Le perroquet du titre du journal « Le Perroquet bourré », gravé à l'encre comme une marque d'imprimeur : les contours, et le vieux
// code des graveurs pour dire les couleurs sans couleur (rouge = traits debout, bleu = couchés, vert = penchés, or = pointillé).
// La source est le perroquet peint (tools/journal/perroquet.png, 132 × 132 pixels) ; la marque sort en 528 × 528 sur fond
// transparent. Le jeu s'en sert de pochoir (mask dans css/style.css, .np-crest) : elle prend la couleur de l'encre du titre.
// Usage : node tools/journal/mark.mjs   (à refaire après toute retouche de perroquet.png)
import { readFileSync, writeFileSync } from 'node:fs';
import { deflateSync, inflateSync } from 'node:zlib';

const at = (p) => new URL(p, import.meta.url);
const Z = 4, PERIOD = 12.4; // points de la marque par pixel peint ; points d'un trait à l'autre (3 points d'écran à 2560 × 1440)

// PNG : lecture d'une image en RVBA sans filtre (celle de perroquet.png), écriture en deux couleurs (rien, l'encre).
function readPNG(buf) {
  const w = buf.readUInt32BE(16), hh = buf.readUInt32BE(20), idat = [];
  if (buf[24] !== 8 || buf[25] !== 6) throw new Error('perroquet.png : RVBA sur 8 bits attendu');
  for (let i = 8; i < buf.length;) { const n = buf.readUInt32BE(i); if (buf.toString('latin1', i + 4, i + 8) === 'IDAT') idat.push(buf.subarray(i + 8, i + 8 + n)); i += n + 12; }
  const raw = inflateSync(Buffer.concat(idat)), px = Buffer.alloc(w * hh * 4);
  for (let y = 0; y < hh; y++) {
    if (raw[y * (w * 4 + 1)]) throw new Error('perroquet.png : lignes sans filtre attendues');
    raw.copy(px, y * w * 4, y * (w * 4 + 1) + 1, (y + 1) * (w * 4 + 1));
  }
  return { w, hh, px };
}
const CRC = Uint32Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b) => { let c = 0xffffffff; for (const v of b) c = CRC[(c ^ v) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type), data]), len = Buffer.alloc(4), sum = Buffer.alloc(4);
  len.writeUInt32BE(data.length); sum.writeUInt32BE(crc(body));
  return Buffer.concat([len, body, sum]);
}
function writeInk(side, ink) {
  const row = Math.ceil(side / 8), raw = Buffer.alloc((row + 1) * side), head = Buffer.alloc(13);
  for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) if (ink[y * side + x]) raw[y * (row + 1) + 1 + (x >> 3)] |= 128 >> (x & 7);
  head.writeUInt32BE(side, 0); head.writeUInt32BE(side, 4); head[8] = 1; head[9] = 3;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('PLTE', Buffer.from([0x1e, 0x1a, 0x18, 0x1e, 0x1a, 0x18])),
    chunk('tRNS', Buffer.from([0, 255])), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

const { w, hh, px } = readPNG(readFileSync(at('perroquet.png')));
// Chaque pixel peint : son encre (0 blanc, 1 rouge, 2 or, 3 vert, 4 bleu, 5 gris, 6 noir, -1 rien) et sa part d'ombre.
const kind = new Int8Array(w * hh).fill(-1), dark = new Float32Array(w * hh);
for (let i = 0; i < w * hh; i++) {
  if (px[i * 4 + 3] < 128) continue;
  const [r, g, b] = px.subarray(i * 4), mx = Math.max(r, g, b), q = mx - Math.min(r, g, b), l = (r * 0.3 + g * 0.59 + b * 0.11) / 255, sat = mx ? q / mx : 0;
  const hue = !q ? 0 : 60 * (mx === r ? ((g - b) / q + 6) % 6 : mx === g ? (b - r) / q + 2 : (r - g) / q + 4);
  dark[i] = 1 - l;
  kind[i] = l < 0.2 ? 6 : sat < 0.28 ? (l > 0.62 ? 0 : 5) : hue < 22 || hue > 335 ? 1 : hue < 68 ? 2 : hue < 200 ? 3 : 4;
}
const side = w * Z, ink = new Uint8Array(side * side);
const of = (x, y) => (x < 0 || y < 0 || x >= w || y >= hh ? -1 : kind[y * w + x]);
const wave = (v) => Math.abs((((v / PERIOD) % 1) + 1) % 1 - 0.5) * 2;
for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) {
  const X = Math.floor(x / Z), Y = Math.floor(y / Z), k = of(X, Y);
  let on;
  if (k === -1) on = [of(X + 1, Y), of(X - 1, Y), of(X, Y + 1), of(X, Y - 1)].some((v) => v >= 0); // le contour
  else {
    const t = 0.16 + dark[Y * w + X] * 0.62;
    on = k === 6 || (k === 1 && wave(x) < t) || (k === 4 && wave(y) < t) || (k === 3 && wave((x + y) * 0.72) < t) || (k === 5 && wave((x - y) * 0.72) < t * 0.8)
      || (k === 2 && wave(x) < 0.42 && wave(y) < 0.42) || [of(X + 1, Y), of(X, Y + 1)].some((v) => v !== k && v !== 6 && v !== -1);
  }
  if (on) ink[y * side + x] = 1;
}
const out = writeInk(side, ink);
writeFileSync(at('../../web/img/journal/perroquet.png'), out);
console.log(`web/img/journal/perroquet.png : ${side} × ${side}, ${out.length} octets`);
