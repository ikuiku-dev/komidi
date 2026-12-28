// Potong Dadu: foto penonton dipotong jadi ribuan piksel di talenan, lalu ditebak lewat chat.
// Diolah dari proyek Potong Dadu (Dice Your Face): dapur 3D, seni piksel, pola potong, dan lagunya.
import * as A from '../art.js'; import * as S from '../audio.js'; import { INK, clamp, rnd, pick, shuffle, outBack, norm, fmt } from '../util.js'; import { panggung } from '../tiga.js'; import { dapur, muatGambar, gambar, lengkap, SIZE } from '../dadu3d.js';
const { text, box, face, name, bar } = A;

// Tingkat pesanan: n = sisi gambar dalam piksel. 0-3 untuk gift, sisanya gratis.
const TINGKAT = [{ n: 64, secs: 9, pisau: 'steel' }, { n: 96, secs: 10.5, pisau: 'cleaver' }, { n: 160, secs: 13, pisau: 'gold' }, { n: 240, secs: 15.5, pisau: 'neon' }], GRATIS = { n: 32, secs: 7.5, pisau: 'steel' }, IKUT = { n: 48, secs: 8, pisau: 'steel' };
const HIDANGAN = ['Ramen', 'Sushi', 'Burger', 'Semangka', 'Donat', 'Pizza', 'Es Krim', 'Telur', 'Ikan', 'Stroberi', 'Tumpeng', 'Sate'], PENGISI = ['Miso', 'Yuzu', 'Pak RT', 'Mbak Sri', 'Kang Bakso', 'Bude Ani', 'Mas Joko', 'Si Oyen'];
const MASUK = 0.75, TERAKHIR = 5, BUKA = 4.8, SAJI = 0.85, JUMLAH = 8, WARNA = ['#e5432d', '#d98a10', '#2f9e6e', '#7a4fc0'];

// Lagu "Warung Tengah Malam" sebagai teks. x akar, o kuint, ^ oktaf; "-" tahan, "." diam.
const LAGU = { bpm: 104, chords: { F: ['F3', 'A3', 'C4', 'E4'], G: ['G3', 'B3', 'D4', 'F4'], Em: ['E3', 'G3', 'B3', 'D4'], Am: ['A3', 'C4', 'E4', 'G4'], Dm: ['D3', 'F3', 'A3', 'C4'], C: ['C3', 'E3', 'G3', 'B3'], A7: ['A3', 'C#4', 'E4', 'G4'] }, bass: ['x', '.', '.', 'x', '.', 'o', 'x', '^'], form: ['A', 'A', 'B', 'A'],
  sections: { A: { chords: ['F', 'G', 'Em', 'Am', 'F', 'G', 'Em', 'Am'], lead: ['A4 C5 E5 - D5 C5 A4 -', 'B4 - D5 B4 G4 - A4 B4', 'G4 B4 D5 - E5 D5 B4 -', 'C5 - A4 - . E4 G4 A4', 'A4 C5 E5 - G5 E5 C5 -', 'D5 - B4 D5 F5 - E5 D5', 'E5 - D5 B4 G4 - B4 -', 'A4 - - - . . E4 G4'] },
    B: { chords: ['Dm', 'G', 'C', 'A7', 'Dm', 'G', 'Am', 'Am'], lead: ['F5 E5 D5 - A4 - D5 -', 'F5 - D5 B4 G4 - B4 -', 'E5 D5 C5 - G4 - C5 -', 'C#5 - E5 - G5 - E5 -', 'F5 - A5 - F5 D5 A4 -', 'B4 D5 F5 - D5 - B4 -', 'C5 - - B4 A4 - G4 -', 'A4 - - - . . . .'] } } };

/** Garis potong: satu lintasan tegak, satu mendatar, tiap lintasan membelah dua semua potongan. Total 2 x (n - 1). */
export function rencana(n, secs) {
  const cuts = [], edges = [[0, n], [0, n]]; let level = 0;
  while (edges[0].length <= n || edges[1].length <= n) for (const axis of [0, 1]) { const e = edges[axis], add = []; for (let i = 0; i + 1 < e.length; i++) if (e[i + 1] - e[i] > 1) add.push((e[i] + e[i + 1]) >> 1); if (!add.length) continue; add.forEach((pos) => cuts.push({ axis, pos, level })); edges[axis] = [...e, ...add].sort((a, b) => a - b); level++; }
  // lintasan awal pelan supaya penasaran, lintasan akhir padat supaya memuaskan
  const L = []; cuts.forEach((c) => (L[c.level] ||= []).push(c)); const w = L.map((p, i) => 0.55 + Math.sqrt(p.length) * 0.16 + (i < 2 ? 0.1 : 0)), sum = w.reduce((a, b) => a + b, 0); let t = 0; L.forEach((p, i) => { const d = (w[i] / sum) * secs, lead = Math.min(0.24, d * 0.4); p.forEach((c, k) => { c.t = t + lead + ((k + 1) / p.length) * (d - lead); }); t += d; }); return cuts;
}
/** Warna rata-rata setiap potongan, dihitung cepat lewat tabel jumlah. */
export class Mosaik {
  constructor(n, rgba) { this.n = n; this.cols = [0, n]; this.rows = [0, n]; this.rgba = rgba; this.cuts = 0; const w = n + 1; this.sat = [0, 1, 2].map((k) => { const s = new Float64Array(w * w); for (let y = 1; y <= n; y++) { let r = 0; for (let x = 1; x <= n; x++) { r += rgba[((y - 1) * n + x - 1) * 4 + k]; s[y * w + x] = s[(y - 1) * w + x] + r; } } return s; }); this.colors = new Uint8ClampedArray(n * n * 4); this.dirty = true; this.bake(); }
  get piksel() { return (this.cols.length - 1) * (this.rows.length - 1); }
  cut({ axis, pos }) { const e = axis ? this.rows : this.cols; let lo = 0, hi = e.length; while (lo < hi) { const m = (lo + hi) >> 1; if (e[m] < pos) lo = m + 1; else hi = m; } if (e[lo] === pos) return; e.splice(lo, 0, pos); this.cuts++; this.dirty = true; }
  bake() { if (!this.dirty) return false; const { cols, rows, colors, n } = this, w = n + 1; for (let r = 0; r + 1 < rows.length; r++) for (let c = 0; c + 1 < cols.length; c++) { const x0 = cols[c], x1 = cols[c + 1], y0 = rows[r] * w, y1 = rows[r + 1] * w, i = (r * n + c) * 4, l = (x1 - x0) * (rows[r + 1] - rows[r]); for (let k = 0; k < 3; k++) { const s = this.sat[k]; colors[i + k] = (s[y1 + x1] - s[y0 + x1] - s[y1 + x0] + s[y0 + x0]) / l; } colors[i + 3] = 255; } this.dirty = false; return true; }
}
const kanvas = (n) => { const c = document.createElement('canvas'); c.width = c.height = n; return [c, c.getContext('2d', { willReadFrequently: true })]; };
/** Ambil n x n piksel; dikecilkan bertahap supaya warnanya halus. Foto tegak dipotong agak ke atas karena wajah biasanya di sana. */
function contoh(src, n) {
  const W = src.naturalWidth || src.width, H = src.naturalHeight || src.height; let s = Math.min(W, H), sx = (W - s) / 2, sy = (H - s) * 0.12, cur = src; while (s / 2 > n) { const h = Math.floor(s / 2), [c, x] = kanvas(h); x.drawImage(cur, sx, sy, s, s, 0, 0, h, h); cur = c; s = h; sx = sy = 0; }
  const [cv, x] = kanvas(n); x.imageSmoothingEnabled = s > n; x.fillStyle = '#2b1a40'; x.fillRect(0, 0, n, n); x.drawImage(cur, sx, sy, s, s, 0, 0, n, n); return { cv, data: x.getImageData(0, 0, n, n).data };
}
const wajah = (u) => { const [c, x] = kanvas(320), g = x.createRadialGradient(120, 90, 20, 160, 160, 260); x.fillStyle = u.color; x.fillRect(0, 0, 320, 320); g.addColorStop(0, '#ffffff88'); g.addColorStop(1, '#00000066'); x.fillStyle = g; x.fillRect(0, 0, 320, 320); face(x, { ...u, avatar: '' }, 160, 170, 118); return c; };
const piring = (i) => { const [c, x] = kanvas(64), im = gambar('dishes'); if (im) x.drawImage(im, i * 64, 0, 64, 64, 0, 0, 64, 64); else { x.fillStyle = `hsl(${i * 30} 60% 55%)`; x.fillRect(0, 0, 64, 64); } return c; };
const nama = (u) => String(u.name || 'Penonton').trim().slice(0, 24) || 'Penonton';
/** Terima cara mengetik yang wajar: "a", "BBB", "jawab c", atau nama jawabannya. */
const tebakan = (s, opsi) => { const m = /^(?:(?:jawab|jawabannya|jawaban|pilih) )?([a-d])\1*$/.exec(s); return m ? 'abcd'.indexOf(m[1]) : s.length < 2 ? -1 : opsi.findIndex((o) => norm(o) === s); };

// Pesanan yang belum sempat dipotong tetap menunggu walaupun ronde berganti atau host pindah game sebentar.
let antre = [], nomor = 0; const urut = () => antre.sort((a, b) => b.lv - a.lv || a.no - b.no);

const dadu = { id: 'dadu', name: 'Potong Dadu', cat: 'Tebak', how: 'Tebak gambarnya: ketik A, B, C, atau D', tip: 'Ketik MASAK supaya fotomu dipotong berikutnya. Makin cepat menebak, makin besar poinnya.', pal: ['#a5392c', '#ffe9b8'], bpm: 104, amb: '', lagu: LAGU, aksi: ['A, B, C, atau D. MASAK supaya fotomu dipotong', '20 like: fotomu ikut dipotong'],
  bersih() { antre = []; },
  scene(c, v) { c.fillStyle = '#120c2c'; c.fillRect(v.x0, v.y0, v.w, v.h); },
  make(g) {
    muatGambar(); const P = panggung(1000, 0, 0); let D3 = null, fase = 'siap', t = 0, ct = 0, idx = 0, ke = 0, kini = null, suara = new Map(), pemenang = [], panas = 0, rantai = new Map(), rak = [], kenal = new Map(), gratis = new Map(), diikuti = new Set(), bag = [], detik = 0, goyang = 0, cad = null, mulai3 = false;
    const lihat = (u) => { kenal.delete(u.id); kenal.set(u.id, u); if (kenal.size > 200) kenal.delete(kenal.keys().next().value); }, laju = () => Math.max(0.5, Math.min(2, Number(g.cfg.speed) || 1));
    /** lv: 0-3 tingkat gift, -1 follow baru, -2 gratis. */
    const pesan = (u, lv, koin = 0) => { const a = antre.find((q) => q.u.id === u.id); if (a) { a.koin += koin; a.lv = Math.max(a.lv, lv, a.koin ? g.tier(a.koin) : -2); a.u = u; urut(); return a; } if (antre.length >= 60) { const z = antre.at(-1); if (z.lv >= 0 || lv < 0) return null; antre.pop(); } const q = { u, lv, koin, no: nomor++ }; antre.push(q); urut(); return q; };
    const ukuran = (lv) => (lv === -2 ? GRATIS : lv === -1 ? IKUT : TINGKAT[lv]);
    const siapkan = () => { // foto diberi waktu 4 detik untuk dimuat
      if (!kini) { const q = antre.shift(); if (!q && !bag.length) bag = shuffle(HIDANGAN.map((_, i) => i)); const i = q ? -1 : bag.pop(); kini = { q, i, nama: q ? nama(q.u) : HIDANGAN[i], T: q ? ukuran(q.lv) : TINGKAT[0], buka: false }; t = 0; }
      const { q } = kini, f = q && A.photo(q.u.avatar); if (q?.u.avatar && !f && t < 4) return; if (!q && !gambar('dishes') && t < 4) return; let s; try { s = contoh(q ? f || wajah(q.u) : piring(kini.i), kini.T.n); } catch { s = contoh(wajah(q?.u ?? { id: 'x', color: '#8a56c2' }), kini.T.n); }
      const pool = q ? [...kenal.values()].filter((u) => u.id !== q.u.id).map(nama) : HIDANGAN, ada = new Set([kini.nama]), salah = []; for (const n of [...shuffle(pool), ...shuffle(PENGISI)]) { if (salah.length === 3) break; if (!ada.has(n)) { ada.add(n); salah.push(n); } }
      kini.opsi = shuffle([kini.nama, ...salah]); kini.benar = kini.opsi.indexOf(kini.nama); kini.m = new Mosaik(kini.T.n, s.data); kini.cv = s.cv; kini.secs = kini.T.secs / laju(); kini.cuts = rencana(kini.T.n, kini.secs); kini.besar = q?.lv >= 2; const r = Math.random(); kini.kejutan = q?.lv === 3 ? 'dobel' : ke && r < 0.3 ? ['balik', 'abu', 'dobel'][Math.floor(r * 10)] : ''; ke++;
      suara = new Map(); pemenang = []; idx = 0; ct = 0; t = 0; fase = 'masuk'; g.sfx('whoosh'); if (D3) { tampil(MASUK); }
    };
    const tampil = (secs) => { D3.twist(kini.kejutan === 'balik' && !kini.buka, kini.kejutan === 'abu' && !kini.buka); D3.pakai(kini.T.pisau); D3.masuk(kini.m, secs); };
    /** Hidangan pengisi dipercepat kalau ada pemberi gift yang menunggu. */
    const ditunggu = () => !kini?.q && antre[0]?.lv >= 0, sisa = () => (ditunggu() ? 2.5 : TERAKHIR) - t;
    const potong = (dt) => {
      const n = kini.T.n, { cuts, m } = kini, cepat = (ditunggu() ? 2.5 : 1) * (panas > 0 ? 1.35 : 1) * (antre.length >= 12 ? 1.6 : antre.length >= 5 ? 1.3 : 1); ct += dt * cepat; const rapat = idx > 28; let akhir = null, k = 0;
      while (idx < cuts.length && cuts[idx].t <= ct) { akhir = cuts[idx++]; m.cut(akhir); k++; if (D3 && (k <= 3 || !rapat)) D3.B.kick(akhir.axis, akhir.pos / n, rapat ? 0.4 : akhir.level < 2 ? 1.5 : 0.9); }
      if (D3) { const nx = cuts[Math.min(idx, cuts.length - 1)], kn = D3.kn, lalu = idx ? cuts[idx - 1].t : 0, angkat = clamp((nx.t - ct) / Math.max(0.03, Math.min(0.3, nx.t - lalu))); kn.axis = nx.axis; kn.want = 1; kn.pos = (nx.pos / n - 0.5) * SIZE * (nx.axis ? -1 : 1) * (kini.kejutan === 'balik' ? -1 : 1); kn.z = (rapat ? 0.12 : 0.95) * Math.sin(angkat * Math.PI * 0.5) * (idx && ct - lalu < 0.03 ? 0.3 : 1); }
      if (akhir) { S.potong(idx / cuts.length, rapat); goyang = 1; if (D3) { D3.bump(rapat ? 0.05 : akhir.level < 2 ? 0.38 : 0.2); const abu = kini.kejutan === 'abu', d = m.rgba; D3.serpih(akhir.axis, akhir.pos / n, (u, v) => { const o = (Math.min(n - 1, Math.max(0, (v * n) | 0)) * n + Math.min(n - 1, Math.max(0, (u * n) | 0))) * 4, l = Math.round(d[o] * 0.3 + d[o + 1] * 0.59 + d[o + 2] * 0.11); return abu ? `rgb(${l},${l},${l})` : `rgb(${d[o]},${d[o + 1]},${d[o + 2]})`; }, rapat ? 2 : 10); if (!rapat) D3.pose(idx % 2, 'chop', 0.16, 1); } }
      if (idx >= cuts.length) { fase = 'akhir'; t = 0; detik = 0; if (D3) D3.kn.want = 0; g.sfx('ding'); }
    };
    const buka = () => {
      fase = 'buka'; t = 0; kini.buka = true; const kali = (panas > 0 ? 2 : 1) * (kini.kejutan === 'dobel' ? 2 : 1); for (const { u, i, p } of suara.values()) { if (i === kini.benar) { const s = (rantai.get(u.id) ?? 0) + 1, n = Math.round((20 + 60 * (1 - p)) * kali) + Math.min(5, s - 1) * 10; rantai.set(u.id, s); g.award(u, n); pemenang.push({ u, n, s }); } else rantai.set(u.id, 0); } pemenang.sort((a, b) => b.n - a.n);
      D3?.selesai(kini.besar); g.sfx(kini.besar ? 'win' : 'chime'); if (pemenang.length) g.sfx('good'); if (kini.besar) g.confetti(90); else if (!D3) g.burst(540, 290, ['#ffcd4a', '#ee5a4c', '#fff6dc'], 40);
    };
    return {
      how: () => (fase === 'buka' || fase === 'saji' ? (kini?.q ? `Ini ${kini.nama}!` : `Ini ${kini?.nama ?? ''}!`) : fase === 'akhir' ? `Jawaban terakhir! ${Math.max(1, Math.ceil(sisa()))}` : kini && !kini.q ? 'Masakan apa ini? Ketik A, B, C, atau D' : 'Siapa ini? Ketik A, B, C, atau D'),
      hints: (b) => (!b ? ['A', 'B', 'C', 'D', 'MASAK'] : !antre.length && Math.random() < 0.12 ? ['MASAK'] : ['A', 'B', 'C', 'D']),
      chat(u, s) { lihat(u); if (/^(masak|potong|cook)$/.test(s)) { if (g.t - (gratis.get(u.id) ?? -999) < 120 || kini?.q?.u.id === u.id) return; if (pesan(u, -2)) { gratis.set(u.id, g.t); g.sfx('pop'); g.float('Pesanan baru masuk', 880, 690, '#ffe27a', 36); } return; }
        if (!kini?.opsi || !(fase === 'potong' || fase === 'akhir' || (fase === 'masuk' && t > 0.5)) || kini.q?.u.id === u.id || suara.has(u.id)) return; const i = tebakan(s, kini.opsi); if (i < 0) return; suara.set(u.id, { u, i, p: fase === 'akhir' ? 1 : clamp(ct / kini.secs) }); g.sfx('tick'); },
      like(u, n) { lihat(u); if (g.t - (gratis.get(u.id) ?? -999) < 120 || kini?.q?.u.id === u.id || antre.length >= 60 || antre.some((q) => q.u.id === u.id)) return; if (g.suka(u, n, 20, 'Fotomu masuk antrean') && pesan(u, -2)) gratis.set(u.id, g.t); }, join(u) { lihat(u); },
      follow(u) { lihat(u); if (diikuti.has(u.id)) return; diikuti.add(u.id); if (pesan(u, -1)) { g.float('Pesanan baru masuk', 880, 690, '#ffe27a', 36); D3?.pose(1, 'cheer', 1, 1); } },
      bonus() { panas = 25; g.status('Dapur memanas, poin dobel', 25); g.sfx('power'); D3?.bump(0.7); },
      gift(u, k = 1) { lihat(u); const tg = g.tier(k), q = pesan(u, tg, k); g.award(u, 5); g.hadiah(u, q ? Math.max(tg, q.lv) : tg); D3?.pose(0, 'wow', 0.8, 1); if (tg > 1) D3?.pose(1, 'wow', 1, 1); },
      /** Tombol lewati host: hanya membuang foto yang sedang tampil. */
      lewati() { if (!kini) return false; kini = null; D3?.kosong(); fase = 'siap'; t = 0; return true; },
      update(dt) {
        t += dt; panas = Math.max(0, panas - dt); goyang = Math.max(0, goyang - dt * 6);
        if (!mulai3 && lengkap()) { mulai3 = true; P.mulai((T) => { D3 = dapur(T, P); if (kini?.m && fase !== 'siap' && fase !== 'saji') tampil(0); }); }
        if (fase === 'siap') siapkan(); else if (fase === 'masuk') { if (t >= MASUK) { fase = 'potong'; g.sfx('step'); const b = antre[0]; if (b) A.photo(b.u.avatar); } } else if (fase === 'potong') potong(dt);
        else if (fase === 'akhir') { const d = Math.ceil(sisa()); if (d !== detik && d > 0) { detik = d; g.sfx('tick'); D3?.pose(0, 'chop', 0.25, 1); D3?.pose(1, 'chop', 0.25, 1); } if (sisa() <= 0) buka(); }
        else if (fase === 'buka') { if (t >= BUKA / (antre.length >= 5 ? 1.3 : 1) + (kini.besar ? 1.2 : 0)) { fase = 'saji'; t = 0; D3?.saji(SAJI, 108, 772); g.sfx('whoosh'); } }
        else if (fase === 'saji' && t >= SAJI) { rak.unshift({ cv: kini.cv, n: kini.nama, t: 0 }); rak.length = Math.min(rak.length, 5); g.sfx('pop'); kini = null; fase = 'siap'; t = 0; if (ke >= JUMLAH) { ke = 0; g.end('Dapur tutup!', g.best()); } }
        rak.forEach((r) => (r.t += dt)); D3?.update(dt, panas > 0, (g.t * 104) / 60 % 1);
      },
      tutup() { if (kini?.q && kini.q.lv >= 0 && !kini.buka) { antre.push(kini.q); urut(); } antre = antre.filter((q) => !q.u.bot); P.tutup(); D3 = null; },
      draw(c) {
        const v = g.V; let ada = false; if (D3) { D3.ukur(v); ada = P.gambar(c, Math.min(1.25, c.canvas.width / v.w)); } if (!ada) datar(c);
        const buka = fase === 'buka' || fase === 'saji', m = kini?.m;
        if (m && !buka) { const s = `${fmt(m.cuts)} potongan  ·  ${fmt(m.piksel)} piksel`; box(c, 300, 524, 480, 48, 24, '#120c22e0', { d: 0, lw: 0 }); text(c, s, 540, 549, 30, { max: 450, w: 700, color: '#ffe9b8' }); }
        const K = { balik: 'TERBALIK', abu: 'HITAM PUTIH', dobel: 'POIN DOBEL' }[kini?.kejutan]; if (K && fase !== 'siap' && fase !== 'saji') { box(c, 400, -14, 280, 50, 25, '#c23f8f', { d: 4, lw: 4 }); text(c, K, 540, 12, 32, { max: 250, w: 900 }); }
        if (fase === 'buka') { const k = outBack(clamp(t * 4)); c.save(); c.translate(540, 530); c.scale(k, k); box(c, -330, -42, 660, 84, 42, '#ffd24a', { d: 6, lw: 5 }); text(c, kini.nama, 0, 2, 54, { color: INK, max: 610, w: 900 }); c.restore(); }
        // pilihan jawaban, lalu tiga penebak tercepat
        if (fase === 'buka' && t > 2.2 && pemenang.length) { text(c, `Tercepat dari ${pemenang.length} yang benar`, 540, 598, 32, { line: INK, w: 700 }); pemenang.slice(0, 3).forEach((w, i) => { const x = 24 + i * 348, k = outBack(clamp((t - 2.2 - i * 0.12) * 4)); if (k <= 0) return; c.save(); c.translate(x + 168, 660); c.scale(k, k); box(c, -168, -36, 336, 72, 36, ['#ffd24a', '#d5dee4', '#e0a070'][i], { d: 5, lw: 4 }); face(c, w.u, -128, 0, 28); text(c, nama(w.u), -92, 1, 32, { color: INK, align: 'left', max: 150, w: 700 }); text(c, '+' + w.n, 152, 1, 36, { color: INK, align: 'right', w: 900 }); c.restore(); }); }
        else if (kini?.opsi && fase !== 'saji') { const n = suara.size, hit = [0, 0, 0, 0]; if (buka) for (const x of suara.values()) hit[x.i]++; kini.opsi.forEach((o, i) => { const x = 24 + (i % 2) * 522, y = 584 + (i >> 1) * 62, ya = i === kini.benar, k = clamp((t - 0.1 * i) * 5 + (fase === 'masuk' ? 0 : 9)); c.save(); c.globalAlpha = k * (buka && !ya ? 0.45 : 1); box(c, x, y, 510, 54, 18, buka && ya ? '#2f9e6e' : '#fff6e4', { d: 5, lw: 4 }); box(c, x + 6, y + 6, 50, 42, 12, WARNA[i], { d: 0, lw: 0 }); text(c, 'ABCD'[i], x + 31, y + 28, 34, { w: 900 }); text(c, o, x + 72, y + 28, 36, { color: buka && ya ? '#fff' : INK, align: 'left', max: buka ? 330 : 420, w: 700 }); if (buka && n) text(c, Math.round((hit[i] / n) * 100) + '%', x + 494, y + 28, 32, { color: ya ? '#fff' : INK, align: 'right', w: 800 }); c.restore(); }); }
        // rak saji
        box(c, 24, 712, 1032, 144, 22, '#3a1d18e6', { d: 0, lw: 5 }); c.fillStyle = '#8a4a2a'; c.fillRect(30, 832, 1020, 6); const pl = gambar('plate'), S5 = c.imageSmoothingEnabled; for (let i = 0; i < 5; i++) { const x = 138 + i * 201, r = rak[i], k = r ? 0.6 + 0.4 * outBack(clamp(r.t * 3)) : 1; c.save(); c.translate(x, 772); c.scale(k, k); c.imageSmoothingEnabled = false; if (pl) c.drawImage(pl, -56, -56, 112, 112); else { c.fillStyle = '#e8dcc8'; c.beginPath(); c.arc(0, 0, 54, 0, 7); c.fill(); } if (r) { c.imageSmoothingEnabled = r.cv.width > 66; c.drawImage(r.cv, -33, -33, 66, 66); } c.restore(); if (r) text(c, r.n, x, 842, 25, { max: 180, w: 700, color: '#ffe9b8', line: INK }); } c.imageSmoothingEnabled = S5;
        const T = suara.size && !buka ? `${suara.size} tebakan masuk` : !rak.length || antre.length ? (antre.length ? `${antre.length} foto antre` : 'Ketik MASAK untuk ikut') : ''; if (T) { box(c, 760, 694, 296, 38, 19, '#ffd24a', { d: 0, lw: 4 }); text(c, T, 908, 714, 27, { color: INK, max: 270, w: 800 }); }
      },
    };
    /** Tampilan cadangan tanpa 3D. */
    function datar(c) {
      box(c, 250, 0, 580, 560, 30, '#b9783f', { d: 10 }); const m = kini?.m; if (!m || fase === 'saji') return; m.bake(); if (!cad) cad = kanvas(8); const [cv, x] = cad, nc = m.cols.length - 1, nr = m.rows.length - 1; cv.width = nc; cv.height = nr; const im = x.createImageData(nc, nr); for (let r = 0; r < nr; r++) im.data.set(m.colors.subarray(r * m.n * 4, (r * m.n + nc) * 4), r * nc * 4); x.putImageData(im, 0, 0);
      c.save(); c.translate(540 + (fase === 'masuk' ? (1 - clamp(t / MASUK)) ** 2 * 900 : 0), 270 + goyang * 4); if (kini.kejutan === 'balik' && !kini.buka) c.rotate(Math.PI); if (kini.kejutan === 'abu' && !kini.buka) c.filter = 'grayscale(1)'; c.imageSmoothingEnabled = false; c.drawImage(cv, -240, -240, 480, 480); c.restore();
    }
  },
};
export default [dadu];
