// Mesin pixel art kecil: bentuk -> normal -> ramp warna terkuantisasi + dither Bayer + outline.
// Hasil ditulis sebagai PNG (dipakai game) dan .aseprite (bisa dibuka & diedit di LibreSprite/Aseprite).
import zlib from 'node:zlib';

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const L = norm([-0.5, -0.68, 0.62]);
function norm([x, y, z]) { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; }
export const hex = (h) => h.length === 4 ? hex('#' + [...h.slice(1)].map((x) => x + x).join('')) : [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16), h.length > 7 ? parseInt(h.slice(7, 9), 16) : 255];

export class Layer {
  constructor(w, h, name = 'layer') { this.w = w; this.h = h; this.name = name; this.d = new Uint8Array(w * h * 4); }
  set(x, y, c) {
    x |= 0; y |= 0; if (x < 0 || y < 0 || x >= this.w || y >= this.h || !c) return this;
    if (typeof c === 'string') c = hex(c);
    const i = (y * this.w + x) * 4, a = c[3] / 255;
    if (a >= 1 || !this.d[i + 3]) { this.d[i] = c[0]; this.d[i + 1] = c[1]; this.d[i + 2] = c[2]; this.d[i + 3] = c[3]; } else {
      for (let k = 0; k < 3; k++) this.d[i + k] = this.d[i + k] * (1 - a) + c[k] * a;
      this.d[i + 3] = Math.max(this.d[i + 3], c[3]);
    }
    return this;
  }
  a(x, y) { return x < 0 || y < 0 || x >= this.w || y >= this.h ? 0 : this.d[(y * this.w + x) * 4 + 3]; }
  rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c); return this; }
  line(x0, y0, x1, y1, c, t = 1) {
    const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))) || 1;
    for (let i = 0; i <= n; i++) { const x = Math.round(x0 + (x1 - x0) * i / n), y = Math.round(y0 + (y1 - y0) * i / n); this.rect(x, y, t, t, c); }
    return this;
  }
  map(rows, x, y, pal) { rows.forEach((r, j) => [...r].forEach((ch, i) => pal[ch] && this.set(x + i, y + j, pal[ch]))); return this; }
  // fn(x,y) -> null | [nx,ny,nz]
  shape(fn, ramp, o = {}) {
    const { out = null, dith = 0.55, gain = 1, bias = 0, bb = [0, 0, this.w, this.h], clip } = o;
    const cols = ramp.map((c) => hex(c)), pts = [];
    for (let y = Math.max(0, bb[1] | 0); y < Math.min(this.h, bb[3]); y++) for (let x = Math.max(0, bb[0] | 0); x < Math.min(this.w, bb[2]); x++) {
      if (clip && !clip(x, y)) continue;
      const n = fn(x + 0.5, y + 0.5); if (n) pts.push([x, y, n]);
    }
    if (out) { const oc = hex(out), s = new Set(pts.map((p) => p[0] + p[1] * 9999)); for (const [x, y] of pts) for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!s.has(x + i + (y + j) * 9999)) this.set(x + i, y + j, oc); }
    for (const [x, y, n] of pts) {
      const m = norm(n), t = (m[0] * L[0] + m[1] * L[1] + m[2] * L[2]) * 0.5 * gain + 0.45 + bias;
      const k = Math.floor(t * cols.length + (BAYER[(x & 3) + (y & 3) * 4] / 16 - 0.5) * dith);
      this.set(x, y, cols[Math.max(0, Math.min(cols.length - 1, k))]);
    }
    return this;
  }
  ell(cx, cy, rx, ry, ramp, o = {}) {
    const c = Math.cos(o.rot || 0), s = Math.sin(o.rot || 0);
    return this.shape((x, y) => { const dx = x - cx, dy = y - cy, u = (dx * c + dy * s) / rx, v = (-dx * s + dy * c) / ry, d = u * u + v * v; if (d > 1) return null; return [u * c - v * s, u * s + v * c, Math.sqrt(1 - d) + 0.12]; }, ramp, o);
  }
  box(x0, y0, w, h, r, ramp, o = {}) {
    const bev = o.bevel ?? 4;
    return this.shape((x, y) => {
      const hx = w / 2, hy = h / 2, px = x - x0 - hx, py = y - y0 - hy, qx = Math.abs(px) - hx + r, qy = Math.abs(py) - hy + r;
      const d = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r; if (d > 0) return null;
      const k = Math.max(0, 1 + d / bev); let nx, ny;
      if (qx > 0 && qy > 0) { const l = Math.hypot(qx, qy); nx = Math.sign(px) * qx / l; ny = Math.sign(py) * qy / l; } else if (qx > qy) { nx = Math.sign(px); ny = 0; } else { nx = 0; ny = Math.sign(py); }
      return [nx * k, ny * k, 1.05 - k * 0.6];
    }, ramp, o);
  }
  cap(x0, y0, x1, y1, r0, r1, ramp, o = {}) {
    return this.shape((x, y) => {
      const vx = x1 - x0, vy = y1 - y0, t = Math.max(0, Math.min(1, ((x - x0) * vx + (y - y0) * vy) / (vx * vx + vy * vy || 1))), r = r0 + (r1 - r0) * t;
      const u = (x - x0 - vx * t) / r, v = (y - y0 - vy * t) / r, d = u * u + v * v; return d > 1 ? null : [u, v, Math.sqrt(1 - d) + 0.12];
    }, ramp, o);
  }
  poly(pts, ramp, o = {}) {
    const bev = o.bevel ?? 3;
    return this.shape((x, y) => {
      let ins = false, best = 1e9, bn = [0, 0];
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [ax, ay] = pts[i], [bx, by] = pts[j];
        if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) ins = !ins;
        const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2 || 1)));
        const dx = ax + (bx - ax) * t - x, dy = ay + (by - ay) * t - y, d = Math.hypot(dx, dy); if (d < best) { best = d; bn = [dx / (d || 1), dy / (d || 1)]; }
      }
      if (!ins) return null; const k = Math.max(0, 1 - best / bev); return [bn[0] * k, bn[1] * k, 1.05 - k * 0.6];
    }, ramp, o);
  }
  put(src, ox = 0, oy = 0, flip = false) { for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) { const i = (y * src.w + (flip ? src.w - 1 - x : x)) * 4; if (src.d[i + 3]) this.set(ox + x, oy + y, [...src.d.subarray(i, i + 4)]); } return this; }
  outline(c) { const o = hex(c), add = []; for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (!this.a(x, y) && (this.a(x - 1, y) || this.a(x + 1, y) || this.a(x, y - 1) || this.a(x, y + 1))) add.push([x, y]); add.forEach(([x, y]) => this.set(x, y, o)); return this; }
}

export const flatten = (layers) => { const r = new Layer(layers[0].w, layers[0].h); layers.forEach((l) => r.put(l)); return r; };
export const sheet = (frames) => { const r = new Layer(frames[0].w * frames.length, frames[0].h); frames.forEach((f, i) => r.put(f, i * f.w)); return r; };

const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b) => { let c = ~0 >>> 0; for (const v of b) c = crcT[(c ^ v) & 255] ^ (c >>> 8); return ~c >>> 0; };
export function png(l) {
  const raw = Buffer.alloc((l.w * 4 + 1) * l.h);
  for (let y = 0; y < l.h; y++) Buffer.from(l.d.buffer, y * l.w * 4, l.w * 4).copy(raw, y * (l.w * 4 + 1) + 1);
  const chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), o = Buffer.alloc(d.length + 12); o.writeUInt32BE(d.length, 0); b.copy(o, 4); o.writeUInt32BE(crc(b), d.length + 8); return o; };
  const h = Buffer.alloc(13); h.writeUInt32BE(l.w, 0); h.writeUInt32BE(l.h, 4); h[8] = 8; h[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', h), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

// Format .ase/.aseprite (RGBA): frames = [{ ms, layers: [Layer...] }]
export function ase(frames, tags = []) {
  const W = frames[0].layers[0].w, H = frames[0].layers[0].h;
  const str = (s) => { const b = Buffer.from(s), o = Buffer.alloc(2 + b.length); o.writeUInt16LE(b.length); b.copy(o, 2); return o; };
  const chunk = (t, d) => { const o = Buffer.alloc(6); o.writeUInt32LE(d.length + 6); o.writeUInt16LE(t, 4); return Buffer.concat([o, d]); };
  const out = frames.map((f, fi) => {
    const ch = [];
    if (!fi) {
      f.layers.forEach((l) => { const b = Buffer.alloc(16); b.writeUInt16LE(3, 0); b[12] = 255; ch.push(chunk(0x2004, Buffer.concat([b, str(l.name)]))); });
      if (tags.length) { const b = Buffer.alloc(10); b.writeUInt16LE(tags.length); ch.push(chunk(0x2018, Buffer.concat([b, ...tags.map((t) => { const e = Buffer.alloc(17); e.writeUInt16LE(t.from); e.writeUInt16LE(t.to, 2); e[13] = 230; e[14] = 140; e[15] = 60; return Buffer.concat([e, str(t.name)]); })]))); }
    }
    f.layers.forEach((l, i) => { const b = Buffer.alloc(20); b.writeUInt16LE(i); b[6] = 255; b.writeUInt16LE(2, 7); b.writeUInt16LE(W, 16); b.writeUInt16LE(H, 18); ch.push(chunk(0x2005, Buffer.concat([b, zlib.deflateSync(Buffer.from(l.d))]))); });
    const body = Buffer.concat(ch), h = Buffer.alloc(16); h.writeUInt32LE(body.length + 16); h.writeUInt16LE(0xf1fa, 4); h.writeUInt16LE(ch.length, 6); h.writeUInt16LE(f.ms, 8); h.writeUInt32LE(ch.length, 12);
    return Buffer.concat([h, body]);
  });
  const h = Buffer.alloc(128), len = out.reduce((a, b) => a + b.length, 128);
  h.writeUInt32LE(len); h.writeUInt16LE(0xa5e0, 4); h.writeUInt16LE(frames.length, 6); h.writeUInt16LE(W, 8); h.writeUInt16LE(H, 10); h.writeUInt16LE(32, 12); h.writeUInt32LE(1, 14); h.writeUInt16LE(100, 18); h[34] = 1; h[35] = 1;
  return Buffer.concat([h, ...out]);
}
