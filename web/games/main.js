import { GAMES, byId } from './catalog.js'; import * as A from './art.js'; import * as S from './audio.js'; import { AKSI } from './aksi.js'; import { GIFT, TINGKAT, tier } from './gift.js';
import { TAU, INK, COLORS, clamp, rnd, pick, int, hash, outBack, outCubic, norm, fmt, lerp } from './util.js';

const Q = new URLSearchParams(location.search), preview = Q.has('preview'), demo = Q.has('demo') || Q.has('ff'), cv = document.getElementById('c'), c = cv.getContext('2d', { alpha: false });
const SW = 1080, SH = 920; // panggung tetap; semua game digambar di koordinat ini
let cfg = { game: 'sumo', chat: 41, top: 5, sfx: 0.8, music: 0.35, board: true, npc: true, opts: {} }, ws, live = false, V = {}, K = 1, OX = 0, OY = 0;

function layout() {
  const w = Math.max(200, innerWidth), h = Math.max(200, innerHeight), q = Math.min(devicePixelRatio || 1, 2); cv.width = Math.round(w * q); cv.height = Math.round(h * q);
  const tall = h > w, top = (tall ? cfg.top / 100 : 0.03) * h, bot = (tall ? 1 - cfg.chat / 100 : 0.98) * h, head = 128; // tinggi judul dalam satuan panggung
  K = Math.max(0.05, Math.min(w / SW, (bot - top) / (SH + head))); OX = (w - SW * K) / 2; OY = top + head * K + Math.max(0, (bot - top - (SH + head) * K) / 2);
  V = { x0: -OX / K, y0: -OY / K, x1: (w - OX) / K, y1: (h - OY) / K, w: w / K, h: h / K }; g.V = V; g.q = q;
}

// ---------- keadaan bersama yang dipakai semua game ----------
const people = new Map(), scores = new Map(); let status = [], news = [], parts = [], floats = [], toast = null, toastG = null, trauma = 0, plates = [], antre = [], over = null, def = null, game = null, paused = false, T = 0, roundLeft = 0, roundLen = 0, errs = 0, pend = new Map(), lastReal = 0, npcAt = 1, streak = {};
const BOTS = ['Kiki', 'Momo', 'Bimbo', 'Zuzu', 'Tato', 'Popo', 'Lolo', 'Dudu'].map((n, i) => ({ id: 'bot' + i, name: n, avatar: '', bot: true, color: COLORS[i] }));
const g = {
  W: SW, H: SH, INK, get t() { return T; }, get left() { return roundLeft; }, get len() { return roundLen; }, get cfg() { return cfg.opts?.[def.id] ?? {}; },
  user(u) { if (u.bot) return u; let p = people.get(u.id); if (!p) { if (people.size > 4000) { let tua = null; for (const x of people.values()) { if (!tua || x.seen < tua.seen) tua = x; if (x.seen < T - 600) break; } people.delete(tua.id); }; p = { id: u.id, color: COLORS[hash(u.id) % COLORS.length] }; people.set(u.id, p); } p.name = u.name; if (u.avatar) p.avatar = u.avatar; p.seen = T; return p; },
  /** Daftar isian sendiri dari panel (satu baris satu soal), atau bawaan game. */
  bank(fallback, parse = (x) => x) { const l = [...new Set(String(this.cfg.list ?? '').split('\n').map((x) => x.trim()).filter(Boolean))].map(parse).filter(Boolean).filter((x, i, a) => typeof x !== 'string' || a.indexOf(x) === i); return l.length >= 3 ? l : fallback; },
  clock(sec) { roundLen = roundLeft = sec * clamp(Number(this.cfg.speed) || 1, 0.5, 2); },
  award(u, n, x, y) { if (!u || !n) return; const e = scores.get(u.id) ?? { u, n: 0 }; e.n += n; e.u = u; scores.set(u.id, e); if (!u.bot) pend.set(u.id, (pend.get(u.id) ?? 0) + n); if (x !== undefined) this.float('+' + fmt(n), x, y, '#ffe27a'); },
  float(s, x, y, color = '#fff', size = 44) { floats.push({ s, x, y, color, size, t: 0 }); if (floats.length > 50) floats.shift(); },
  burst(x, y, color, n = 14, o = {}) { for (let i = 0; i < n && parts.length < 700; i++) { const a = rnd(TAU), v = rnd(0.25, 1) * (o.v ?? 420); parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.up ?? 120), g: o.g ?? 900, r: rnd(5, 15) * (o.s ?? 1), c: Array.isArray(color) ? pick(color) : color, t: 0, l: rnd(0.4, 0.9) * (o.l ?? 1), rot: rnd(TAU), vr: rnd(-9, 9), k: o.k ?? 0 }); } },
  confetti(n = 130) { for (let i = 0; i < n; i++) parts.push({ x: rnd(V.x0, V.x1), y: rnd(V.y0 - 500, V.y0), vx: rnd(-60, 60), vy: rnd(180, 460), g: 60, r: rnd(9, 18), c: pick(COLORS), t: 0, l: 4, rot: rnd(TAU), vr: rnd(-8, 8), k: 1 }); },
  shake(a) { trauma = Math.min(1, trauma + a); }, sfx: S.sfx, say(s, color = '#fff', len = 1.7) { toast = { s, color, t: 0, len }; },
  /** Kekuatan gift: 1 koin = 1, 99 koin ≈ 7, 500 koin ≈ 10. */
  power: (coins) => 1 + Math.log2(Math.max(1, coins || 1)) * 0.98, tier,
  /** Tabungan like: true setiap kali terkumpul `batas` like, per orang atau (bersama) dari semua orang. Efeknya diumumkan. */
  suka(u, n, batas, teks, bersama) { const k = bersama ? '*' : u.id, x = (tabung.get(k) ?? 0) + n; if (x < batas) { tabung.set(k, x); return false; } tabung.set(k, Math.min(x - batas, batas - 1)); hati({ u, s: teks }); return true; },
  /** Umumkan efek gift sesuai tingkatnya: makin besar, makin meriah. */
  hadiah(u, t) { const s = GIFT[def.id]?.[t]; if (!s || !u) return; toastG = { u, s, t: 0, len: 2 + t * 0.4, color: ['#ffe27a', '#8ff0b0', '#9ad4ff', '#ff9dc4'][t] }; S.sfx(['chime', 'power', 'laser', 'win'][t]); if (t === 2) this.shake(0.3); if (t === 3) { this.shake(0.6); this.confetti(110); } },
  /** Label kecil berhitung mundur untuk efek yang masih berjalan. */
  status(s, sec) { const e = status.find((x) => x.s === s); if (e) { e.t = 0; e.len = sec; } else { status.push({ s, t: 0, len: sec }); if (status.length > 3) status.shift(); } },
  end(title, winners = []) { if (over) return; const w = winners.filter(Boolean).slice(0, 3); over = { title, w, t: 0 }; S.sfx('win'); if (w.length) this.confetti(); },
};
g.V = V;

function start(id) { const lama = def?.id; def = byId(id) ?? GAMES[0]; guard(() => game?.tutup?.()); parts = []; floats = []; toast = toastG = null; plates = []; status = []; over = null; T = 0; streak = {}; roundLeft = roundLen = 0; npcAt = 0.6; game = null; tabung.clear(); game = def.make(g); S.music(def.id, def.bpm, def.lagu); hint(); if (lama !== def.id) antre = []; const q = antre; antre = []; q.forEach((m, i) => setTimeout(() => event(m, true), 700 + i * 350)); }
let hintT = 0; const hint = () => { try { const w = game?.hints?.(null); if (w?.length) send({ t: 'hint', words: w.slice(0, 200).map(String) }); } catch (e) { fail(e); } };
const send = (o) => { if (ws?.readyState !== 1) return false; try { ws.send(JSON.stringify(o)); return true; } catch { return false; } };
// Error beruntun berarti game macet: mulai ulang, dan kalau tetap macet pindah ke game berikutnya.
function catat(e) { lastErr = String(e?.stack ?? e).slice(0, 300); errGame = def?.id; }
function fail(e) { errs++; catat(e); console.error(e); if (++runtun < 25) return; runtun = 0; const id = ++ulang > 2 ? GAMES[(GAMES.indexOf(def) + 1) % GAMES.length].id : def.id; if (ulang > 2) ulang = 0; try { start(id); } catch {} } let lastErr = '', errGame = '', runtun = 0, ulang = 0; addEventListener('error', (e) => catat(e.error ?? e.message)); addEventListener('unhandledrejection', (e) => catat(e.reason));
const guard = (f) => { try { return f(); } catch (e) { fail(e); } };

/** Gambar gift dan stiker asli: yang murah melayang di pinggir, yang mahal muncul besar di tengah. */
let pics = [];
function gambar(url, koin = 1) { if (!url || cfg.stiker === false) return; const big = koin >= 99; if (pics.length > 13) pics.shift(); A.photo(url); pics.push({ url, big, t: 0, w: 0, len: big ? 2.6 : 2.2, x: big ? 540 : pick([rnd(70, 230), rnd(850, 1010)]), y: rnd(640, 800), s: big ? clamp(170 + Math.log2(koin / 99) * 26, 170, 380) : 112, r: rnd(-0.2, 0.2) }); }
function lukisGambar() {
  for (const p of pics) { const im = A.photo(p.url); if (!im || p.t <= 0) continue; const k = outBack(clamp(p.t * 4)), a = clamp((p.len - p.t) * 3), s = p.s * k / Math.max(im.width, im.height), y = p.big ? 520 - outCubic(clamp(p.t / p.len)) * 40 : p.y - p.t * 190; c.save(); c.globalAlpha = a; if (p.big) A.rays(c, V, p.x, y, '#ffe9a81c', p.t * 0.5); c.translate(p.x + (p.big ? 0 : Math.sin(p.t * 3 + p.r * 9) * 18), y); c.rotate(p.r * (p.big ? 0.3 : 1) * Math.cos(p.t * 4)); c.drawImage(im, -im.width * s / 2, -im.height * s / 2, im.width * s, im.height * s); c.restore(); }
}
function event(m, susulan) {
  if (!m.user?.id || !game) return; const u = g.user(m.user); if (!u.bot) lastReal = performance.now();
  // gift yang datang saat podium atau jeda tidak boleh hangus: dimainkan di ronde berikutnya
  if (m.type === 'gift' && (over || paused)) { if (antre.length < 40) antre.push(m); if (susulan) return; }
  if (m.type === 'sticker') { (m.imgs ?? []).slice(0, 5).forEach((x) => gambar(x, 1)); if (over || paused) return; m = { type: 'like', count: 5, imgs: 1 }; }
  if (m.type === 'gift' && !susulan) { gambar(m.img, m.coins); plates.push({ u, img: m.img, s: `${m.gift || 'Gift'}${m.count > 1 ? ' ×' + m.count : ''}`, t: 0 }); if (plates.length > 4) plates.shift(); S.sfx('coin'); }
  if (over || paused) return;
  guard(() => { if (m.type === 'chat') { if (m.clean !== false) game.chat?.(u, norm(m.text), m.text); } else if (m.type === 'like') { const n = Math.min(m.count || 1, 50); if (!m.imgs) hati({ u, n: m.count || 1 }); game.like?.(u, n); suka(u, Math.min(m.count || 1, 500)); } else if (m.type === 'gift') (game.gift ?? game.like)?.call(game, u, m.coins || 1, m.gift); else if (m.type === 'follow') { (game.follow ?? game.join)?.call(game, u); g.award(u, 10); } });
}
/** Hati terbang berisi foto pengirimnya, supaya setiap like langsung terlihat. Yang memicu efek memakai pita berisi akibatnya. */
const tabung = new Map(); let hatiku = [];
function hati(o) { if (o.s) { const b = hatiku.filter((h) => h.s); if (b.length > 2) hatiku.splice(hatiku.indexOf(b[0]), 1); S.sfx('pop'); } else { const a = hatiku.find((h) => !h.s && h.u === o.u && h.t < 0.5); if (a) { a.n += o.n; return; } if (hatiku.length > 14) return; } hatiku.push({ t: 0, x: o.s ? 540 : pick([rnd(60, 190), rnd(890, 1020)]), r: rnd(9), ...o }); }
function lukisHati() {
  let i = 0; for (const h of hatiku) { const a = clamp(Math.min(h.t * 8, ((h.s ? 1.9 : 1.5) - h.t) * 4)); c.save(); c.globalAlpha = a;
    if (h.s) { const k = outBack(clamp(h.t * 5)); c.translate(540, 676 - i++ * 62); c.scale(k, k); c.font = '800 32px "Avenir Next Condensed"'; const w = Math.min(700, c.measureText(h.s).width + 130); A.box(c, -w / 2, -26, w, 52, 26, '#c2376a', { d: 4, lw: 4 }); A.face(c, h.u, -w / 2 + 28, 0, 20); A.text(c, h.s, 10, 1, 32, { max: w - 118, w: 800 }); A.heart(c, w / 2 - 28, -2, 12, '#ffd0e0', 3); }
    else { c.translate(h.x + Math.sin(h.t * 4 + h.r) * 14, 850 - h.t * 190); const k = 0.7 + 0.3 * outBack(clamp(h.t * 5)); c.scale(k, k); A.heart(c, 0, 0, 34, '#ff5f98', 5); A.face(c, h.u, 0, -2, 17); A.text(c, '+' + fmt(h.n), 0, 48, 28, { line: INK, w: 900 }); } c.restore(); }
}
/** Meter like bersama: kalau penuh, bantuan khusus game ini turun dan semua yang ikut like mendapat poin. */
let meter = 0, target = 60, mulaiMeter = performance.now(), pesuka = new Map(), kilat = 0;
function suka(u, n) {
  meter += n; pesuka.set(u.id, u); if (pesuka.size > 400) pesuka.delete(pesuka.keys().next().value); if (meter < target) return; meter = 0; const lama = (performance.now() - mulaiMeter) / 1000; mulaiMeter = performance.now(); target = clamp(Math.round(target * clamp(45 / Math.max(5, lama), 0.6, 2)), 40, 3000); /* dikejar supaya penuh kira-kira tiap 45 detik, sepi maupun ramai */ const us = [...pesuka.values()].reverse(); pesuka.clear(); kilat = 1;
  g.say('Meter like penuh!', '#ff9dc4'); S.sfx('win'); g.burst(540, 900, ['#ff6fa5', '#ffd24a', '#ffffff'], 60, { v: 700 }); game.bonus?.(us); us.forEach((x) => g.award(x, 15));
}
/** Robot pengisi: selalu bertanda BOT, hanya main saat penonton asli masih sepi, dan tidak masuk catatan poin. */
function npc(dt) {
  if (cfg.npc === false && !demo) return; const quiet = demo || performance.now() - lastReal > 25000 || people.size < 3; if (!quiet) return;
  if ((npcAt -= dt) > 0) return; npcAt = rnd(0.35, demo ? 0.8 : 1.7); const b = pick(BOTS), w = guard(() => game.hints?.(b)) ?? [];
  if (w.length && Math.random() < 0.86) event({ type: 'chat', user: b, text: String(pick(w)) }); else if (demo && Math.random() < 0.15) guard(() => game.gift?.(b, pick([1, 1, 5, 30, 30, 99, 500]), 'Rose')); else { const n = int(1, 9); if (demo) event({ type: 'like', user: b, count: n }); else { hati({ u: b, n }); guard(() => game.like?.(b, n)); } }
}
function update(dt) {
  if (paused) return; T += dt; trauma = Math.max(0, trauma - dt * 1.5); kilat = Math.max(0, kilat - dt);
  if (over) { over.t += dt; if (over.t > 6.5) start(def.id); } else { guard(() => game.update(dt)); npc(dt); if (roundLen) { const b = Math.ceil(roundLeft); roundLeft = Math.max(0, roundLeft - dt); if (roundLeft < 6 && Math.ceil(roundLeft) !== b && roundLeft > 0) S.sfx('tick'); if (!roundLeft && !over) { roundLen = 0; guard(() => (game.timeup ? game.timeup() : g.end('Waktu habis', best()))); } } }
  for (const p of parts) { p.t += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; } parts = parts.filter((p) => p.t < p.l); for (const f of floats) f.t += dt; floats = floats.filter((f) => f.t < 1.1); for (const p of pics) { p.w += dt; if (A.photo(p.url)) p.t += dt; } pics = pics.filter((p) => p.t < p.len && (p.t > 0 || p.w < 5)); if (toast && (toast.t += dt) > toast.len) toast = null; if (toastG && (toastG.t += dt) > toastG.len) toastG = null; if (news[0] && (news[0].t += dt) > (news.length > 2 ? 1.3 : 2.6)) news.shift(); for (const h of hatiku) h.t += dt; hatiku = hatiku.filter((h) => h.t < (h.s ? 1.9 : 1.5)); for (const e of status) e.t += dt; status = status.filter((e) => e.t < e.len); for (const p of plates) p.t += dt; plates = plates.filter((p) => p.t < 3);
  if ((hintT += dt) > 2) { hintT = 0; hint(); }
}
const best = () => [...scores.values()].sort((a, b) => b.n - a.n).slice(0, 3).map((e) => e.u); g.best = best;

function draw() {
  const k = K * g.q, sh = trauma * trauma * 26; c.setTransform(k, 0, 0, k, (OX + Math.sin(T * 61) * sh * K) * g.q, (OY + Math.sin(T * 47) * sh * K) * g.q);
  const e0 = errs; guard(() => { if (!A.AMB[def.id] || !A.bg(c, def.latar ?? def.id, V)) def.scene(c, V, T, g); else def.hidup?.(c, V, T, g); A.suasana(c, def.amb ?? A.AMB[def.id], V, T); });
  c.save(); if (game) guard(() => game.draw(c)); c.restore(); if (errs !== e0) { c.reset?.(); c.setTransform(k, 0, 0, k, OX * g.q, OY * g.q); } else runtun = 0;
  for (const p of parts) { c.save(); c.globalAlpha = clamp((p.l - p.t) * 3); c.translate(p.x, p.y); c.rotate(p.rot); c.fillStyle = p.c; if (p.k === 1) c.fillRect(-p.r / 2, -p.r / 4, p.r, p.r * 0.55); else { const r = p.r * (1 - p.t / p.l * 0.6); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.fillStyle = '#ffffff70'; c.beginPath(); c.arc(-r * 0.3, -r * 0.35, r * 0.32, 0, TAU); c.fill(); } c.restore(); }
  cahaya();
  for (const f of floats) { c.globalAlpha = clamp((1.1 - f.t) * 3); A.text(c, f.s, f.x, f.y - outCubic(f.t / 1.1) * 80, f.size, { color: f.color, line: INK }); } c.globalAlpha = 1;
  lukisGambar(); lukisHati(); hud();
}
// Pendar cahaya: bagian terang dikecilkan, lalu ditumpuk kembali. Mati sendiri kalau komputer kewalahan.
const kecil = document.createElement('canvas'), kc = kecil.getContext('2d'); let lambat = 0, vg = null, vk = '';
function cahaya() {
  const w = cv.width, h = cv.height, a = Math.max(2, w >> 3), b = Math.max(2, h >> 3);
  if (cfg.glow !== false && lambat < 4) { if (kecil.width !== a || kecil.height !== b) { kecil.width = a; kecil.height = b; } kc.globalCompositeOperation = 'copy'; kc.imageSmoothingQuality = 'medium'; kc.drawImage(cv, 0, 0, a, b); kc.globalCompositeOperation = 'multiply'; kc.drawImage(kecil, 0, 0); kc.drawImage(kecil, 0, 0); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.1; c.drawImage(kecil, 0, 0, w, h); c.globalAlpha = 0.05; const z = 0.03; c.drawImage(kecil, -w * z, -h * z, w * (1 + 2 * z), h * (1 + 2 * z)); c.restore(); }
  const key = w + 'x' + h; if (vk !== key) { vk = key; vg = c.createRadialGradient(w / 2, h * 0.42, Math.min(w, h) * 0.42, w / 2, h * 0.45, Math.hypot(w, h) * 0.6); vg.addColorStop(0, '#0a061800'); vg.addColorStop(1, '#0a061866'); }
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = vg; c.fillRect(0, 0, w, h); c.restore();
}
/** Papan nama game: kain bergaris dan bohlam pasar malam, ciri khas Komidi. */
function papan(y, how, clockW) {
  A.box(c, 24, y - 48, 1032, 92, 26, def.pal[0], { d: 10 }); c.save(); A.rr(c, 27, y - 45, 1026, 86, 23); c.clip(); c.globalAlpha = 0.1; c.fillStyle = '#ffffff'; for (let i = -2; i < 24; i++) if (i & 1) { c.beginPath(); c.moveTo(24 + i * 48, y - 48); c.lineTo(72 + i * 48, y - 48); c.lineTo(46 + i * 48, y + 46); c.lineTo(-2 + i * 48, y + 46); c.fill(); } c.restore();
  for (let i = 0; i < 27; i++) { const on = (i + Math.floor(T * 3)) % 3; c.fillStyle = on ? '#fff0b8' : '#ffb13c'; c.beginPath(); c.arc(46 + i * 38, y + 52, 5, 0, TAU); c.fill(); if (on) { c.fillStyle = '#ffd98033'; c.beginPath(); c.arc(46 + i * 38, y + 52, 11, 0, TAU); c.fill(); } }
  A.text(c, how, 24 + (1032 - clockW) / 2, y - 4, 50, { color: def.pal[1], max: 980 - clockW, w: 800 });
}
/** Gambar gift contoh untuk menu; kalau gagal dimuat, menu tetap tampil tanpa gambar. */
let fotoGift = {}; fetch('/data/gift.json').then((r) => r.json()).then((d) => { for (const x of d.gifts) if (x.img && TINGKAT.some((t) => t.contoh === x.name)) { fotoGift[x.name] ??= x.img; A.photo(fotoGift[x.name]); } }).catch(() => {});
/** Baris bawah: bergantian tiga besar, lalu apa yang terjadi saat komentar, like, dan gift. */
function baris() {
  if (status.length) { const y = 868; A.rr(c, 24, y, 1032, 58, 29); c.fillStyle = '#120c22e6'; c.fill(); A.rr(c, 30, y + 6, 200, 46, 23); c.fillStyle = '#c23f8f'; c.fill(); A.text(c, 'AKTIF', 130, y + 30, 31, { max: 176, w: 900 }); A.text(c, status.map((e) => `${e.s} ${Math.ceil(e.len - e.t)}`).join('   '), 250, y + 30, 36, { align: 'left', max: 790, w: 700, color: '#ffe27a' }); garisLike(); return; }
  const a = def.aksi ?? AKSI[def.id], P = cfg.board !== false && def.board !== false && [...scores.values()].some((e) => e.n > 0), hadiahnya = cfg.infogift === 'mati' ? [] : (GIFT[def.id] ?? []).map((s, i) => [TINGKAT[i].koin, s, ['#8a6a2a', '#2f9e6e', '#2f7fd6', '#c23f8f'][i], TINGKAT[i].contoh]), jarang = cfg.infogift !== 'sering', giliran = T % 180 - 60, /* bawaan: menu gift tampil sekali tiap 3 menit, karena ajakan gift yang berulang terus bisa menghilangkan monetisasi (pedoman TikTok LIVE) */
    giftSaja = jarang && giliran >= 0 && giliran < hadiahnya.length * 3.2, L = cfg.info === false || !a ? [] : giftSaja ? hadiahnya : [['KOMENTAR', a[0], '#2f7fd6'], ['LIKE', a[1], '#e0487a'], ...(jarang ? [] : hadiahnya)].filter((x) => x[1]);
  if (P && !L.length) board(); else if (L.length) {
    const B = P && !giftSaja ? 6 : 0, len = B + L.length * 3.2, t = (giftSaja ? giliran : T) % len, y = 868; if (t < B) { c.save(); c.globalAlpha = clamp(Math.min(t * 4, (B - t) * 4)); board(); c.restore(); }
    else { const k = Math.floor((t - B) / 3.2), f = (t - B) % 3.2, s = clamp(Math.min(f * 4, (3.2 - f) * 4)), [w, tx, col, hadiah] = L[Math.min(k, L.length - 1)], im = hadiah && A.photo(fotoGift[hadiah]), gx = im ? 62 : 0; c.save(); c.globalAlpha = s; A.rr(c, 24, y, 1032, 58, 29); c.fillStyle = '#120c22e6'; c.fill(); A.rr(c, 30, y + 6, 200, 46, 23); c.fillStyle = col; c.fill(); A.text(c, w, 130, y + 30, 31, { max: 176, w: 900 }); if (im) { const q = 52 / Math.max(im.width, im.height); c.drawImage(im, 268 - im.width * q / 2, y + 29 - im.height * q / 2, im.width * q, im.height * q); } A.text(c, tx, 250 + gx, y + 30, 36, { align: 'left', max: 790 - gx, w: 700 }); c.restore(); }
  }
  garisLike();
}
function garisLike() {
  if (cfg.info !== false) { const y = 934, f = clamp(meter / target); A.rr(c, 60, y, 820, 12, 6); c.fillStyle = '#120c22c0'; c.fill(); if (f > 0) { A.rr(c, 60, y, Math.max(12, 820 * f), 12, 6); c.fillStyle = kilat ? '#ffffff' : '#ff5f98'; c.fill(); } A.heart(c, 38, y + 5, 13 + kilat * 8, '#ff5f98', 3); A.text(c, `${fmt(meter)} / ${fmt(target)}`, 1050, y + 7, 28, { align: 'right', max: 160, w: 800, line: INK }); }
}
function hud() {
  // judul: satu kalimat cara main, selalu terlihat
  const how = guard(() => game.how?.()) ?? def.how, y = -72; const clockW = roundLen ? 150 : 0; papan(y, how, clockW);
  if (roundLen) { const hot = roundLeft < 10; A.box(c, 912, y - 48, 144, 92, 26, hot ? '#e5432d' : '#1a1430', { d: 0 }); A.text(c, `${Math.floor(roundLeft / 60)}:${String(Math.floor(roundLeft % 60)).padStart(2, '0')}`, 984, y - 2, 48, { w: 700 }); }
  plates.forEach((p, i) => { const a = clamp(Math.min(p.t * 5, (3 - p.t) * 4)), x = lerp(-420, 22, outBack(clamp(p.t * 3))), yy = 18 + i * 70; c.globalAlpha = a; A.box(c, x, yy, 390, 58, 29, '#fff', { d: 5, lw: 4 }); A.face(c, p.u, x + 30, yy + 29, 24); const gi = A.photo(p.img), gx = gi ? 50 : 0; A.text(c, p.u.name, x + 64, yy + 29, 28, { color: INK, align: 'left', max: 150 - gx / 2 }); A.text(c, p.s, x + 376 - gx, yy + 29, 26, { color: '#b5341f', align: 'right', max: 145 - gx / 2 }); if (gi) { const q = 50 / Math.max(gi.width, gi.height); c.drawImage(gi, x + 356 - gi.width * q / 2, yy + 29 - gi.height * q / 2, gi.width * q, gi.height * q); } }); c.globalAlpha = 1;
  // akibat gift: pita di bawah panggung, supaya soal dan skor game tetap terbaca
  if (toastG && !over) { const e = toastG, k = outBack(clamp(e.t * 5)), y = 742; c.save(); c.globalAlpha = clamp((e.len - e.t) * 5); c.translate(540, y); c.scale(k, k); A.box(c, -500, -50, 1000, 100, 30, '#1a1430ee', { d: 6, lw: 5 }); A.face(c, e.u, -444, 0, 36); A.text(c, e.u.name || 'Penonton', -394, -24, 28, { align: 'left', max: 840, w: 700 }); A.text(c, e.s, -394, 17, 46, { align: 'left', color: e.color, max: 870, w: 900 }); c.restore(); }
  if (toast && !over) { const s = outBack(clamp(toast.t * 5)), a = clamp((toast.len - toast.t) * 5); c.save(); c.globalAlpha = a; c.translate(540, 330); c.scale(s, s); A.wrap(c, toast.s, 0, 0, 104, 960, { color: toast.color, line: INK, lw: 22, w: 900 }); c.restore(); }
  const n = news[0]; if (n) { const y = 812, s = outBack(clamp(n.t * 4)); c.font = '800 44px "Avenir Next Condensed"'; const w = Math.min(960, c.measureText(n.s).width + 120); c.save(); c.translate(540, y); c.scale(s, s); A.box(c, -w / 2, -38, w, 72, 36, '#ffd24a', { d: 6, lw: 5 }); if (n.u) A.face(c, n.u, -w / 2 + 38, -2, 26); A.text(c, n.s, n.u ? 26 : 0, 0, 44, { color: INK, max: w - 100 }); c.restore(); }
  if (over) podium(); else baris();
}
function board() { // tiga besar sesi ini, di garis batas area chat
  const top = [...scores.values()].filter((e) => e.n > 0).sort((a, b) => b.n - a.n).slice(0, 3); if (!top.length) return; const y = 868; c.fillStyle = '#1b2330dd'; A.rr(c, 24, y, 1032, 58, 29); c.fill();
  top.forEach((e, i) => { const x = 48 + i * 342; A.text(c, i + 1, x + 6, y + 30, 36, { color: ['#ffd24a', '#d5dee4', '#e0a070'][i] }); A.face(c, e.u, x + 48, y + 29, 23, { lw: 3 }); A.text(c, e.u.name, x + 80, y + 30, 34, { align: 'left', max: 146, w: 600 }); A.text(c, fmt(e.n), x + 318, y + 30, 34, { align: 'right', color: '#ffe27a' }); });
}
function podium() {
  const t = over.t, a = clamp(t * 4); c.fillStyle = `rgba(27,35,48,${a * 0.72})`; c.fillRect(V.x0, V.y0, V.w, V.h); c.save(); c.translate(540, 150); const s = outBack(clamp(t * 3)); c.scale(s, s); A.wrap(c, over.title, 0, 0, 96, 980, { line: INK, lw: 20, color: '#ffe27a', w: 900 }); c.restore();
  [1, 0, 2].forEach((r, i) => { const u = over.w[r]; if (!u) return; const q = outBack(clamp(t * 2.4 - 0.5 - r * 0.25)), h = [330, 240, 180][r] * q, x = 540 + (i - 1) * 290; if (q <= 0) return; A.rays(c, V, 540, 420, '#ffd98008', T * 0.1 + i); A.box(c, x - 125, 850 - h, 250, h + 30, 18, ['#f2a81d', '#a9b7c0', '#c47d4c'][r], { d: 0 }); A.text(c, r + 1, x, 850 - h / 2, 110, { color: INK, w: 900 }); A.body(c, u, x, 850 - h, 230, { t: T, arms: r === 0 ? 1 : 0, color: u.color }); if (r === 0) A.spr(c, 'mahkota', x, 850 - h - 246 + Math.sin(T * 3) * 6, 96); A.name(c, u, x, 850 - h - (r ? 255 : 300), 36, { max: 270 }); });
  A.text(c, `Ronde baru dalam ${Math.max(0, Math.ceil(6.5 - t))}`, 540, 900, 34, { color: '#fff', w: 600 });
}

// ---------- sambungan ----------
const fxText = (m) => { if (news.length < 6) news.push({ s: m.text, u: m.user && g.user(m.user), t: 0 }); };
function apply(n) { const old = cfg.game; cfg = { ...cfg, ...n }; S.setVol({ sfx: cfg.sfx, music: cfg.music, mute: preview || Q.has('mute') }); layout(); if (!Q.get('game') && cfg.game !== old) start(cfg.game); }
let gagal = 0, dibuka = 0;
function connect() {
  const sk = ws = new WebSocket(`ws://${location.host}/ws?role=${preview || Q.get('game') ? 'view' : 'game'}`);
  sk.onopen = () => { gagal = 0; dibuka++; };
  sk.onmessage = (e) => { if (sk !== ws) return; let m; try { m = JSON.parse(e.data); } catch { return; }
    if (m.t === 'hello') { live = m.live; apply(m.cfg); } else if (m.t === 'cfg') apply(m.cfg); else if (m.t === 'status') live = m.live; else if (m.t === 'ev' && !demo) event(m);
    else if (m.t === 'cmd') { if (m.cmd === 'skip' && !over) { if (!guard(() => game.lewati?.())) g.end('Ronde dilewati', best()); } else if (m.cmd === 'pause') paused = true; else if (m.cmd === 'resume') { paused = false; if (!over) { const q = antre; antre = []; q.forEach((x) => event(x, true)); } } else if (m.cmd === 'restart') start(def.id); else if (m.cmd === 'reset') { scores.clear(); pend.clear(); people.clear(); GAMES.forEach((x) => x.bersih?.()); start(def.id); } }
    else if (m.t === 'fx' && !demo) { if (m.kind === 'alert') fxText(m); else if (m.kind === 'confetti') { g.confetti(); S.sfx('chime'); } else if (m.kind === 'speak') S.playUrl(m.url, true); else if (m.kind === 'sound') (S.SOUNDS.includes(m.name) ? S.sfx(m.name) : S.playUrl('/sound/' + encodeURIComponent(m.name))); } };
  sk.onclose = () => { if (sk === ws) setTimeout(connect, Math.min(8000, 700 * 1.6 ** gagal++)); }; sk.onerror = () => {};
}
let fps = 60, prev = 0, acc = 0;
function frame(now) { requestAnimationFrame(frame); const dt = Math.min(0.05, Math.max(0, (now - prev) / 1000 || 0)); if (now - prev > 0) fps = lerp(fps, 1000 / (now - prev), 0.05); if (now - prev < 250 && now > 6000) lambat = clamp(lambat + (fps < 38 ? dt : -dt * 0.02), 0, 8); prev = now; update(dt); draw(); if (paused) A.text(c, 'DIJEDA', 540, 400, 130, { line: INK }); }
// Poin baru dihapus dari antrean setelah terkirim; kalau sambungan putus, poin menunggu.
setInterval(() => { if (pend.size) { const rows = [...pend].slice(0, 500).map(([id, n]) => ({ id, n: Math.round(n) })); if (send({ t: 'score', rows })) for (const x of rows) pend.delete(x.id); } send({ t: 'stat', fps: Math.round(fps), sound: S.on(), err: lastErr, errGame, game: def?.id }); }, 1000);

S.init(); layout(); addEventListener('resize', layout);
if (Q.has('ff')) { // uji cepat: jalankan N detik permainan tanpa menggambar tiap langkah
  const id = Q.get('game'), sec = Number(Q.get('ff')); cfg.board = true; start(id); let rounds = 0; const e0 = g.end; g.end = function (...a) { if (!over) rounds++; return e0.apply(g, a); }; const junk = ['', '🔥🔥', '99999', 'a', 'halo kak '.repeat(9), '-1', 'null', '0', '1', 'A1', 'constructor', '__proto__'];
  const chunk = Q.has('fuzz'); for (let i = 0; i < sec * 30; i++) { update(1 / 30); if (chunk && i % 4 === 0) { const u = { id: 'f' + int(0, 60), name: pick(['Rani', '', '🔥', 'W'.repeat(24)]), avatar: '' }; const k = int(0, 9); event(k < 6 ? { type: 'chat', user: u, text: Math.random() < 0.5 ? pick(junk) : String(pick(guard(() => game.hints?.(u)) ?? ['a'])) } : k < 8 ? { type: 'like', user: u, count: int(1, 50) } : Math.random() < 0.3 ? { type: 'sticker', user: u, imgs: pick([undefined, [], ['x'], ['', 'y', 'z']]) } : k < 9 ? { type: 'gift', user: u, coins: pick([1, 30, 99, 500, 5000]), gift: 'Rose', count: 1, img: pick([undefined, '', 'rusak']) } : { type: 'follow', user: u }); } if (i % 30 === 0) draw(); }
  if (Q.has('shot')) { let n = 0; while (over && n++ < 300) update(1 / 30); for (let i = 0; i < 240 && !over; i++) update(1 / 30); while (toast && n++ < 400) update(1 / 30); } draw();
  const pre = document.createElement('pre'); pre.id = 'hasil'; pre.style.display = 'none'; pre.textContent = JSON.stringify({ id, errs, lastErr, rounds, skor: scores.size, parts: parts.length }); document.body.append(pre); const again = () => { draw(); requestAnimationFrame(again); }; again();
} else { start(Q.get('game') || cfg.game); connect(); requestAnimationFrame(frame); }
window.__ok = true; // halaman sudah jalan: kesalahan berikutnya cukup dicatat, jangan memuat ulang (lihat index.html)
export { g, event };
