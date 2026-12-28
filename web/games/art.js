// Gambar panggung: gambar 3D yang sudah dirender (web/art) ditambah bentuk halus dari kode.
import { TAU, INK, hash, mix, clamp } from './util.js';
export const FONT = '"Avenir Next Condensed","Avenir Next",system-ui,sans-serif';

export function text(c, s, x, y, size, o = {}) {
  c.save(); c.font = `${o.w ?? 800} ${size}px ${FONT}`; c.textAlign = o.align ?? 'center'; c.textBaseline = o.base ?? 'middle';
  if (o.max) { const m = c.measureText(s).width; if (m > o.max) c.font = `${o.w ?? 800} ${size * o.max / m}px ${FONT}`; }
  if (o.line) { c.lineJoin = 'round'; c.lineWidth = o.lw ?? size * 0.17; if (size > 30) { c.strokeStyle = '#0005'; c.strokeText(s, x, y + size * 0.07); } c.strokeStyle = o.line; c.strokeText(s, x, y); }
  c.fillStyle = o.color ?? '#fff'; c.fillText(s, x, y); c.restore();
}
export function wrap(c, s, x, y, size, width, o = {}) {
  c.save(); c.font = `${o.w ?? 800} ${size}px ${FONT}`; const lines = []; let l = '';
  for (const w of String(s).split(' ')) { const t = l ? l + ' ' + w : w; if (l && c.measureText(t).width > width) { lines.push(l); l = w; } else l = t; } lines.push(l); c.restore();
  const h = size * 1.08; lines.forEach((t, i) => text(c, t, x, y + (i - (lines.length - 1) / 2) * h, size, { ...o, max: width })); return lines.length * h;
}
export function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, Math.max(0, Math.min(r, w / 2, h / 2))); }

// ---------- gambar jadi ----------
const art = new Map();
/** Gambar dari web/art. null selama belum termuat; yang gagal dicoba lagi. */
export function img(path) {
  let e = art.get(path); if (!e) { e = { i: new Image(), n: 0 }; art.set(path, e); e.i.onerror = () => { if (e.n++ < 4) setTimeout(() => { e.i.src = `/art/${path}.webp?${e.n}`; }, 1500 * e.n); }; e.i.src = `/art/${path}.webp`; }
  return e.i.complete && e.i.naturalWidth ? e.i : null;
}
/** Tempel gambar dengan titik tengah (x,y) dan lebar w. Hasil false = belum ada, pemanggil memakai bentuk cadangan. */
export function spr(c, id, x, y, w, o = {}) {
  const i = img('benda/' + id); if (!i) return false; const h = o.h ?? (w * i.naturalHeight) / i.naturalWidth; if (!(w > 0 && h > 0)) return true;
  c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); if (o.flip || o.sx || o.sy) c.scale((o.flip ? -1 : 1) * (o.sx ?? 1), o.sy ?? 1); if (o.a !== undefined) c.globalAlpha *= clamp(o.a); c.drawImage(i, -w / 2, -h / 2, w, h); c.restore(); return true;
}
const tints = new Map();
/** Gambar putih yang diwarnai lalu disimpan, supaya tiap warna hanya dihitung sekali. */
function tint(key, base, col, over) {
  let k = tints.get(key); if (k) return k; if (!base) return null; k = document.createElement('canvas'); k.width = base.naturalWidth; k.height = base.naturalHeight; const x = k.getContext('2d'); x.drawImage(base, 0, 0); x.globalCompositeOperation = 'multiply'; x.fillStyle = col; x.fillRect(0, 0, k.width, k.height); x.globalCompositeOperation = 'destination-in'; x.drawImage(base, 0, 0); x.globalCompositeOperation = 'source-over'; if (over) x.drawImage(over, 0, 0);
  if (tints.size > 260) tints.delete(tints.keys().next().value); tints.set(key, k); return k;
}
/** Gambar benda berwarna putih yang diwarnai saat dipakai (pintu, pijakan). */
export function sprTint(c, id, col, x, y, w, o = {}) { const i = img('benda/' + id); if (!i) return false; const k = tint(id + col, i, col), h = o.h ?? (w * k.height) / k.width; c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); c.drawImage(k, -w / 2, -h / 2, w, h); c.restore(); return true; }
/** Skala latar di layar lebar; 1 pada layar tegak. */
export const skala = (v) => Math.max(1, (540 - v.x0) / 1020, (v.x1 - 540) / 1020, (v.y1 - 460) / 1270, (460 - v.y0) / 890);
/** Latar 3D satu game: menutup seluruh layar, menempel pada koordinat panggung. */
export function bg(c, id, v) {
  const i = img('latar/' + id); if (!i) return false; const X = -480, Y = -430, W = 2040, H = 2160, s = Math.max(1, (540 - v.x0) / (540 - X), (v.x1 - 540) / (X + W - 540), (v.y1 - 460) / (Y + H - 460), (460 - v.y0) / (460 - Y));
  c.drawImage(i, 540 + (X - 540) * s, 460 + (Y - 460) * s, W * s, H * s); return true;
}

// ---------- bentuk halus ----------
const HEX = /^#([0-9a-f]{6}|[0-9a-f]{3})$/i, full = (f) => (f.length === 4 ? '#' + [...f.slice(1)].map((x) => x + x).join('') : f), WHITE = '#ffffff', shade = new Map();
const tone = (f) => { let e = shade.get(f); if (e === undefined) { e = null; if (HEX.test(f)) { const F = full(f); e = [mix(F, WHITE, 0.3), F, mix(F, '#1a1230', 0.3), mix(F, '#140e26', 0.62)]; } if (shade.size > 500) shade.clear(); shade.set(f, e); } return e; };
const thin = (lw) => Math.max(1.6, lw * 0.42);
/** Kotak lembut dengan ketebalan, kilau atas, dan bayangan. */
export function box(c, x, y, w, h, r, fill, o = {}) {
  const lw = o.lw ?? 6, d = o.d ?? 10, k = tone(fill);
  if (d) { rr(c, x + 2, y + d + 7, w - 4, h, r); c.fillStyle = '#0a061838'; c.fill(); rr(c, x, y + d, w, h, r); c.fillStyle = o.side ?? k?.[2] ?? INK; c.fill(); }
  rr(c, x, y, w, h, r); if (k && h > 3) { const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, k[0]); g.addColorStop(0.34, k[1]); g.addColorStop(1, mix(k[1], k[2], 0.45)); c.fillStyle = g; } else c.fillStyle = fill; c.fill();
  if (h > 26 && w > 26 && k) { rr(c, x + 2.5, y + 2.5, w - 5, h - 5, r - 2.5); c.lineWidth = 2.5; c.strokeStyle = '#ffffff42'; c.stroke(); }
  if (lw) { rr(c, x, y, w, h + (d || 0), r); c.lineWidth = thin(lw); c.strokeStyle = o.line && o.line !== INK ? o.line : k ? k[3] + 'cc' : '#1b233099'; c.stroke(); }
}
export function disc(c, x, y, r, fill, lw = 6, line = INK) {
  if (!(r > 0)) return; const k = r > 5 && tone(fill); c.beginPath(); c.arc(x, y, r, 0, TAU);
  if (k && lw) { const g = c.createRadialGradient(x - r * 0.34, y - r * 0.4, r * 0.06, x, y, r * 1.02); g.addColorStop(0, k[0]); g.addColorStop(0.42, k[1]); g.addColorStop(1, k[2]); c.fillStyle = g; } else c.fillStyle = fill; c.fill();
  if (lw) { c.lineWidth = thin(lw); c.strokeStyle = line !== INK ? line : k ? k[3] + 'cc' : INK; c.stroke(); }
}
export function poly(c, pts, fill, lw = 6, line = INK) {
  c.beginPath(); let a = 1e9, b = -1e9; pts.forEach((p, i) => { i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); if (p[1] < a) a = p[1]; if (p[1] > b) b = p[1]; }); c.closePath(); const k = fill && tone(fill);
  if (fill) { if (k && b - a > 6) { const g = c.createLinearGradient(0, a, 0, b); g.addColorStop(0, k[0]); g.addColorStop(0.4, k[1]); g.addColorStop(1, mix(k[1], k[2], 0.6)); c.fillStyle = g; } else c.fillStyle = fill; c.fill(); } if (lw) { c.lineJoin = 'round'; c.lineWidth = fill ? thin(lw) : lw; c.strokeStyle = line !== INK ? line : k ? k[3] + 'cc' : INK; c.stroke(); }
}
export function star(c, x, y, r, fill, lw = 5, rot = 0, n = 5, inner = 0.48) { poly(c, Array.from({ length: n * 2 }, (_, i) => { const a = rot - TAU / 4 + (i * TAU) / (n * 2), q = i % 2 ? r * inner : r; return [x + Math.cos(a) * q, y + Math.sin(a) * q]; }), fill, lw); }
export function heart(c, x, y, s, fill, lw = 5) { c.beginPath(); c.moveTo(x, y + s * 0.9); c.bezierCurveTo(x - s * 1.5, y - s * 0.1, x - s * 0.8, y - s * 1.1, x, y - s * 0.35); c.bezierCurveTo(x + s * 0.8, y - s * 1.1, x + s * 1.5, y - s * 0.1, x, y + s * 0.9); c.fillStyle = fill; c.fill(); if (lw) { c.lineWidth = thin(lw); c.strokeStyle = tone(fill)?.[3] ?? INK; c.lineJoin = 'round'; c.stroke(); } c.fillStyle = '#ffffff66'; c.beginPath(); c.ellipse(x - s * 0.42, y - s * 0.3, s * 0.2, s * 0.12, -0.6, 0, TAU); c.fill(); }
export function emoji(c, e, x, y, size, rot = 0) { c.save(); c.translate(x, y); c.rotate(rot); c.font = `${size}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji"`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#000'; c.fillText(e, 0, size * 0.06); c.restore(); }
export function bar(c, x, y, w, h, v, col, back = '#0b0818b0') {
  rr(c, x - 3, y - 3, w + 6, h + 6, h / 2 + 3); c.fillStyle = '#0b081855'; c.fill(); rr(c, x, y, w, h, h / 2); c.fillStyle = back; c.fill();
  if (v > 0) { const k = tone(col); c.save(); rr(c, x, y, w, h, h / 2); c.clip(); const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, k?.[0] ?? col); g.addColorStop(0.45, col); g.addColorStop(1, k?.[2] ?? col); c.fillStyle = g; rr(c, x, y, w * clamp(v), h, h / 2); c.fill(); c.fillStyle = '#ffffff55'; rr(c, x + h * 0.3, y + h * 0.14, Math.max(0, w * clamp(v) - h * 0.6), h * 0.2, h * 0.1); c.fill(); c.restore(); }
  rr(c, x, y, w, h, h / 2); c.lineWidth = 2; c.strokeStyle = '#ffffff38'; c.stroke();
}

const imgs = new Map();
/** Foto profil lewat server lokal, supaya canvas boleh memakainya. Yang gagal dicoba lagi, paling banyak tiga kali. */
export function photo(url) {
  if (!url) return null; let e = imgs.get(url); if (!e) { e = { i: new Image(), n: 0 }; imgs.set(url, e); const src = '/avatar?u=' + encodeURIComponent(url); e.i.onerror = () => { if (e.n++ < 2) setTimeout(() => { e.i.src = `${src}&n=${e.n}`; }, 4000 * e.n); }; e.i.src = src; if (imgs.size > 500) imgs.delete(imgs.keys().next().value); }
  return e.i.complete && e.i.naturalWidth ? e.i : null;
}
/** Wajah penonton: foto profil kalau ada, selain itu kepala 3D yang tetap sama untuk orang yang sama. */
export function face(c, u, x, y, r, o = {}) {
  if (!(r > 0)) return; const h = u.h ?? (u.h = hash(u.id)), im = photo(u.avatar); c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot);
  if (im) {
    c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fillStyle = '#cfd6de'; c.fill(); c.save(); c.clip(); const s = Math.max((2 * r) / im.width, (2 * r) / im.height); c.drawImage(im, (-im.width * s) / 2, (-im.height * s) / 2, im.width * s, im.height * s);
    if (r > 14) { const g = c.createRadialGradient(-r * 0.35, -r * 0.42, r * 0.1, 0, 0, r); g.addColorStop(0, '#ffffff2e'); g.addColorStop(0.55, '#ffffff00'); g.addColorStop(1, '#10082655'); c.fillStyle = g; c.fillRect(-r, -r, 2 * r, 2 * r); } c.restore();
    c.beginPath(); c.arc(0, 0, r, 0, TAU); c.lineWidth = Math.max(2, r * 0.11); c.strokeStyle = o.ring ?? '#ffffff'; c.stroke(); c.beginPath(); c.arc(0, 0, r + Math.max(1, r * 0.06), 0, TAU); c.lineWidth = Math.max(1, r * 0.03); c.strokeStyle = '#1a122866'; c.stroke();
  } else {
    if (o.ring) { c.beginPath(); c.arc(0, 0, r * 1.12, 0, TAU); c.lineWidth = Math.max(2, r * 0.12); c.strokeStyle = o.ring; c.stroke(); }
    const a = u.bot ? img('benda/botA') : img(`benda/orang${h % 6}${o.sad ? 's' : ''}`), b = u.bot && img('benda/botB'), k = u.bot ? b && tint('bot' + u.color, a, u.color, b) : a;
    if (k) c.drawImage(k, -1.5 * r, -1.5 * r, 3 * r, 3 * r); else disc(c, 0, 0, r, u.bot ? '#b9c6cf' : '#f3c9a0');
  }
  c.restore();
}
/** Badan tanpa kepala; w = lebar gambar, (x,y) = telapak kaki, fr 0-7 lari, 8 diam, 9-10 angkat tangan. */
export function badan(c, col, fr, x, y, w) { const n = String(fr).padStart(2, '0'), a = img('badan/b1_' + n), b = img('badan/b0_' + n), k = a && b && tint('b' + fr + col, a, col, b); if (k) c.drawImage(k, x - w / 2, y - w * 0.964, w, w * 1.0714); }
/** Tokoh utuh: kepala penonton dengan badan kecil. (x,y) = telapak kaki, s = tinggi total. */
export function body(c, u, x, y, s, o = {}) {
  const col = o.color ?? u.color, t = o.t ?? 0, run = o.run ?? 0, arms = o.arms ?? 0, fr = arms ? 9 + (Math.floor(t * 7) & 1) : o.air ? 2 : run ? Math.floor((t * 14) % 8) : 8, bob = arms || run ? Math.abs(Math.sin(t * 11)) * s * 0.025 : Math.sin(t * 2.6 + (u.h ?? 0)) * s * 0.006;
  c.save(); c.translate(x, y); if (!o.air) { const g = c.createRadialGradient(0, 0, 0, 0, 0, s * 0.3); g.addColorStop(0, '#0a061870'); g.addColorStop(1, '#0a061800'); c.save(); c.scale(1, 0.3); c.fillStyle = g; c.beginPath(); c.arc(0, 0, s * 0.3, 0, TAU); c.fill(); c.restore(); }
  if (o.rot) { c.translate(0, -s * 0.4); c.rotate(o.rot); c.translate(0, s * 0.4); } c.scale(o.sx ?? 1, o.sy ?? 1); const n = String(fr).padStart(2, '0'), a = img('badan/b1_' + n), b = img('badan/b0_' + n), k = a && b && tint('b' + fr + col, a, col, b), q = s / 284;
  c.save(); c.translate(0, -bob); c.scale(o.dir ?? 1, 1); if (k) c.drawImage(k, -126 * q, -243 * q, 252 * q, 270 * q); else { rr(c, -s * 0.15, -s * 0.46, s * 0.3, s * 0.4, s * 0.1); c.fillStyle = HEX.test(col) ? col : '#888888'; c.fill(); } c.restore();
  face(c, u, 0, -s * 0.7 - bob * 1.6, s * 0.27, { ...o, rot: run ? 0.05 * (o.dir ?? 1) : 0 }); c.restore();
}
export function name(c, u, x, y, size = 24, o = {}) { text(c, (u.bot ? 'BOT ' : '') + u.name, x, y, size, { line: INK, lw: size * 0.3, max: o.max ?? 180, color: u.bot ? '#cfd8dd' : '#fff', ...o }); }


/** Kehidupan di depan latar: debu, hujan, salju, bara, gelembung, awan, dan lampu sorot. */
export const AMB = { kereta: '', rubik: 'kilau', apes: 'kunang', tarik: 'debu', keong: 'kupu', raja: 'debu', sumo: 'salju', cat: 'debu', suit: 'sorot', kata: 'debu', siluet: 'debu', cerdas: 'sorot', hitung: 'debu', susun: 'debu', angka: 'kilau', kapal: 'air', lantai: 'awan', lampu: 'daun', bom: 'debu', banjir: 'hujan', meteor: 'bintang', jembatan: 'sorot', umpet: 'debu', ular: 'kupu', bos: 'bara', benteng: 'kunang', jungkat: 'kupu', warung: 'debu', tambang: 'kilau', plinko: 'kilau', pancing: 'gelembung', kebun: 'kupu' };
export function suasana(c, kind, v, t) {
  if (!kind) return; const N = { debu: 26, kilau: 24, kupu: 7, salju: 60, sorot: 3, air: 26, awan: 5, daun: 22, hujan: 120, bintang: 60, bara: 46, kunang: 30, gelembung: 26 }[kind] ?? 0; c.save();
  for (let i = 0; i < N; i++) {
    const a = ((i * 7919) % 1009) / 1009, b = ((i * 6151) % 997) / 997, q = ((i * 4241) % 499) / 499;
    if (kind === 'debu') { const y = v.y1 - (((b + t * 0.012 * (1 + q)) % 1) * v.h), x = v.x0 + a * v.w + Math.sin(t * 0.5 + i) * 40; c.fillStyle = `rgba(255,238,200,${0.1 + 0.16 * Math.abs(Math.sin(t * 0.8 + i))})`; c.beginPath(); c.arc(x, y, 2 + q * 5, 0, TAU); c.fill(); }
    else if (kind === 'kilau') { const s = Math.sin(t * 1.6 + i * 2.4); if (s > 0.55) { const r = (s - 0.55) * 46 * (0.5 + q), x = v.x0 + a * v.w, y = v.y0 + b * v.h; c.fillStyle = '#fff3c8d0'; c.beginPath(); for (let k = 0; k < 8; k++) { const z = (k * TAU) / 8, m = k % 2 ? r * 0.14 : r; c.lineTo(x + Math.cos(z) * m, y + Math.sin(z) * m); } c.fill(); } }
    else if (kind === 'kupu') { const x = v.x0 + ((a + t * 0.014 * (1 + q)) % 1) * v.w, y = 60 + b * 1100 + Math.sin(t * 1.3 + i * 2) * 60, f = Math.abs(Math.sin(t * 9 + i)) * 0.8 + 0.2; c.save(); c.translate(x, y); c.rotate(Math.sin(t + i) * 0.4); c.fillStyle = ['#ffd24a', '#ff8fc0', '#8fd0ff', '#ffffff'][i % 4]; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * 9 * f, -4, 10 * f, 13, s * 0.5, 0, TAU); c.ellipse(s * 7 * f, 9, 7 * f, 8, -s * 0.4, 0, TAU); c.fill(); } c.fillStyle = INK; c.fillRect(-1.5, -9, 3, 20); c.restore(); }
    else if (kind === 'salju') { const y = v.y0 + ((b + t * 0.05 * (0.6 + q)) % 1) * v.h, x = v.x0 + ((a + Math.sin(t * 0.4 + i) * 0.02 + t * 0.008) % 1) * v.w; c.fillStyle = `rgba(255,255,255,${0.45 + q * 0.4})`; c.beginPath(); c.arc(x, y, 2.5 + q * 5, 0, TAU); c.fill(); }
    else if (kind === 'sorot') { const z = Math.sin(t * 0.5 + i * 2.1) * 0.42, x = v.x0 + v.w * (0.2 + 0.3 * i), g = c.createLinearGradient(0, v.y0, 0, 760); g.addColorStop(0, ['#fff3c830', '#ffb8e030', '#b8d8ff30'][i]); g.addColorStop(1, '#ffffff00'); c.fillStyle = g; c.beginPath(); c.moveTo(x - 14, v.y0); c.lineTo(x + 14, v.y0); c.lineTo(x + Math.tan(z) * 1000 + 190, 800); c.lineTo(x + Math.tan(z) * 1000 - 190, 800); c.fill(); }
    else if (kind === 'air') { const x = v.x0 + ((a + t * 0.008) % 1) * v.w, y = v.y0 + b * v.h, s = Math.sin(t * 1.2 + i * 1.7); if (s > 0) { c.strokeStyle = `rgba(255,255,255,${s * 0.3})`; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.arc(x, y + 26, 46 + q * 30, -2.1, -1.05); c.stroke(); } }
    else if (kind === 'awan') { const w = 380 + q * 260, x = v.x0 - 300 + ((a + t * 0.006 * (1 + q)) % 1) * (v.w + 600); spr(c, 'awan' + (i % 3), x, 940 + b * 260, w, { a: 0.75 }); }
    else if (kind === 'daun') { const p = (b + t * 0.045 * (0.7 + q)) % 1, x = v.x0 + ((a + Math.sin(t * 0.7 + i) * 0.03 + p * 0.12) % 1) * v.w, y = v.y0 + p * v.h; c.save(); c.translate(x, y); c.rotate(t * (1 + q) + i); c.scale(Math.cos(t * 2 + i), 1); c.fillStyle = ['#e58a3c', '#d8562c', '#f2b63c'][i % 3]; c.beginPath(); c.ellipse(0, 0, 8, 14, 0, 0, TAU); c.fill(); c.restore(); }
    else if (kind === 'hujan') { const p = (b + t * (0.9 + q * 0.5)) % 1, x = v.x0 + a * (v.w + 260) - p * 160, y = v.y0 + p * v.h; c.strokeStyle = `rgba(205,226,245,${0.18 + q * 0.3})`; c.lineWidth = 2 + q * 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 9, y + 46 + q * 40); c.stroke(); }
    else if (kind === 'bintang') { c.fillStyle = `rgba(255,250,235,${0.15 + 0.6 * Math.abs(Math.sin(t * 1.4 + i))})`; c.beginPath(); c.arc(v.x0 + a * v.w, v.y0 + b * v.h * 0.45, 1.5 + q * 3, 0, TAU); c.fill(); }
    else if (kind === 'bara') { const p = (b + t * 0.09 * (0.6 + q)) % 1; c.fillStyle = `rgba(255,${130 + q * 90 | 0},50,${(1 - p) * 0.9})`; c.beginPath(); c.arc(v.x0 + a * v.w + Math.sin(t * 1.5 + i) * 34, v.y1 - p * v.h, 2 + q * 5, 0, TAU); c.fill(); }
    else if (kind === 'kunang') { const s = Math.max(0, Math.sin(t * 1.3 + i * 2)), x = v.x0 + a * v.w + Math.sin(t * 0.6 + i) * 50, y = 420 + b * 900 + Math.cos(t * 0.5 + i) * 30; c.fillStyle = `rgba(214,255,130,${s * 0.25})`; c.beginPath(); c.arc(x, y, 14, 0, TAU); c.fill(); c.fillStyle = `rgba(240,255,190,${s})`; c.beginPath(); c.arc(x, y, 4, 0, TAU); c.fill(); }
    else if (kind === 'gelembung') { const p = (b + t * 0.05 * (0.7 + q)) % 1, y = v.y1 - p * (v.y1 - 380); c.strokeStyle = '#e0fbff80'; c.lineWidth = 2; c.beginPath(); c.arc(v.x0 + a * v.w + Math.sin(t * 2 + i) * 12, y, 4 + q * 11, 0, TAU); c.stroke(); }
  }
  c.restore();
}
// ---------- latar ----------
export const grad = (c, v, stops) => { const g = c.createLinearGradient(0, v.y0, 0, v.y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); c.fillStyle = g; c.fillRect(v.x0, v.y0, v.w, v.h); };
export function rays(c, v, x, y, col, t = 0, n = 14) { c.save(); c.translate(x, y); c.rotate(t); c.fillStyle = col; const R = Math.hypot(v.w, v.h); for (let i = 0; i < n; i++) { c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, R, (i * TAU) / n, ((i + 0.5) * TAU) / n); c.fill(); } c.restore(); }
export function hills(c, v, y, amp, col, seed = 1, wide = 260) { c.fillStyle = col; c.beginPath(); c.moveTo(v.x0, v.y1); for (let x = v.x0; x <= v.x1 + 20; x += 20) c.lineTo(x, y + Math.sin(x / wide + seed) * amp + Math.sin(x / (wide * 0.43) + seed * 3) * amp * 0.4); c.lineTo(v.x1, v.y1); c.fill(); }
export function cloud(c, x, y, s, col = '#ffffffcc') { c.fillStyle = col; c.beginPath(); c.arc(x - s * 0.5, y, s * 0.32, 0, TAU); c.arc(x, y - s * 0.18, s * 0.44, 0, TAU); c.arc(x + s * 0.5, y, s * 0.34, 0, TAU); c.rect(x - s * 0.5, y, s, s * 0.32); c.fill(); }
export function clouds(c, v, t, y, n = 4, col) { for (let i = 0; i < n; i++) { const span = v.w + 400; cloud(c, v.x0 - 200 + (((i * span) / n + t * (9 + i * 4)) % span), y + ((i * 67) % 130), 110 + ((i * 41) % 70), col); } }
export function stars(c, v, t, n = 70, bottom = 1) { for (let i = 0; i < n; i++) { const x = v.x0 + ((i * 7919) % 1000) / 1000 * v.w, y = v.y0 + ((i * 6101) % 997) / 997 * v.h * bottom; c.fillStyle = `rgba(255,250,225,${0.35 + 0.35 * Math.sin(t * 1.7 + i)})`; const r = 2 + (i % 3); c.fillRect(x, y, r, r); } }
export function town(c, v, base, col, lit, seed = 1) { let x = v.x0, i = seed * 7; while (x < v.x1) { const w = 90 + ((i * 53) % 80), h = 130 + ((i * 97) % 230); c.fillStyle = col; c.fillRect(x, base - h, w + 1, v.y1 - base + h); c.fillStyle = lit; for (let a = 16; a < w - 20; a += 30) for (let b = 22; b < h - 10; b += 40) if ((a * 7 + b * 13 + i) % 5 < 2) c.fillRect(x + a, base - h + b, 13, 18); x += w; i++; } }
export function floor(c, v, y, a, b, size = 90) { c.fillStyle = a; c.fillRect(v.x0, y, v.w, v.y1 - y); c.fillStyle = b; let yy = y, h = size * 0.35, k = 0; while (yy < v.y1) { for (let i = -14; i < 15; i++) if ((i + k) & 1) { const s0 = 0.55 + (yy - y) / 700, s1 = 0.55 + (yy + h - y) / 700; c.beginPath(); c.moveTo(540 + i * size * s0, yy); c.lineTo(540 + (i + 1) * size * s0, yy); c.lineTo(540 + (i + 1) * size * s1, yy + h); c.lineTo(540 + i * size * s1, yy + h); c.fill(); } yy += h; h *= 1.18; k++; } c.fillStyle = '#0004'; c.fillRect(v.x0, y, v.w, 7); }
export function waves(c, v, y, t, cols, amp = 12) { cols.forEach((col, i) => { c.fillStyle = col; c.beginPath(); c.moveTo(v.x0, v.y1); for (let x = v.x0; x <= v.x1 + 24; x += 24) c.lineTo(x, y + i * 34 + Math.sin(x / 70 + t * (1.4 + i * 0.3) + i * 2) * amp); c.lineTo(v.x1, v.y1); c.fill(); }); }
export function tree(c, x, y, s, col = '#2f7d52', trunk = '#6b4326') { box(c, x - s * 0.09, y - s * 0.4, s * 0.18, s * 0.4, 6, trunk, { d: 0, lw: 5 }); disc(c, x, y - s * 0.68, s * 0.36, col, 5); c.fillStyle = '#ffffff22'; c.beginPath(); c.arc(x - s * 0.1, y - s * 0.78, s * 0.15, 0, TAU); c.fill(); }
