// Efek suara dan musik dibuat langsung oleh Web Audio, tanpa berkas dari luar.
import { hash } from './util.js';
let ac, master, sfxBus, musBus, noise, seq, started = false; const vol = { sfx: 0.8, music: 0.35, mute: false }; const last = {};
export function init() {
  if (ac) return; const C = window.AudioContext || window.webkitAudioContext; if (!C) return; ac = new C(); master = ac.createDynamicsCompressor(); master.connect(ac.destination);
  sfxBus = ac.createGain(); musBus = ac.createGain(); sfxBus.connect(master); musBus.connect(master); noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  setVol({}); ac.resume?.().catch(() => {}); for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => ac.resume());
}
export const on = () => ac?.state === 'running' && !vol.mute;
export function setVol(o) { Object.assign(vol, o); if (!ac) return; sfxBus.gain.value = vol.mute ? 0 : vol.sfx * 0.8; musBus.gain.value = vol.mute ? 0 : vol.music * 0.45; }
function tone(f0, f1, len, type = 'square', g = 0.2, at = 0, bus = sfxBus) { const o = ac.createOscillator(), a = ac.createGain(), t = ac.currentTime + at; o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + len); a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(g, t + 0.008); a.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(a).connect(bus); o.start(t); o.stop(t + len + 0.02); }
function hiss(len, g, freq, type = 'lowpass', at = 0, bus = sfxBus, to = freq) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), a = ac.createGain(), t = ac.currentTime + at; s.buffer = noise; s.loop = true; f.type = type; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(to, t + len); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(f).connect(a).connect(bus); s.start(t, Math.random() * 0.8); s.stop(t + len); }
const BANK = {
  pop: () => tone(420, 880, 0.08, 'sine', 0.3), tick: () => tone(1300, 1200, 0.03, 'square', 0.07), step: () => hiss(0.05, 0.14, 900),
  hit: () => { hiss(0.14, 0.5, 1800, 'lowpass', 0, sfxBus, 200); tone(190, 60, 0.14, 'square', 0.22); }, boom: () => { hiss(0.7, 0.8, 1200, 'lowpass', 0, sfxBus, 60); tone(110, 28, 0.6, 'sine', 0.6); },
  jump: () => tone(260, 620, 0.16, 'square', 0.13), fall: () => tone(620, 90, 0.5, 'triangle', 0.26), splash: () => hiss(0.4, 0.4, 700, 'bandpass', 0, sfxBus, 2600),
  good: () => [523, 659, 784].forEach((f, i) => tone(f, f, 0.13, 'triangle', 0.26, i * 0.07)), bad: () => [240, 180].forEach((f, i) => tone(f, f * 0.9, 0.17, 'sawtooth', 0.14, i * 0.13)),
  coin: () => { tone(988, 988, 0.07, 'square', 0.13); tone(1319, 1319, 0.22, 'square', 0.13, 0.07); }, whoosh: () => hiss(0.28, 0.3, 500, 'bandpass', 0, sfxBus, 3500), laser: () => tone(1500, 190, 0.17, 'sawtooth', 0.15), power: () => tone(180, 1100, 0.5, 'sawtooth', 0.15),
  ding: () => { tone(1175, 1175, 0.5, 'sine', 0.3); tone(2350, 2350, 0.3, 'sine', 0.09); }, chime: () => [784, 988, 1175, 1568].forEach((f, i) => tone(f, f, 0.42, 'sine', 0.2, i * 0.09)), win: () => [523, 523, 523, 659, 784, 1047].forEach((f, i) => tone(f, f, i === 5 ? 0.6 : 0.13, 'square', 0.13, i * 0.12)),
  bell: () => { tone(660, 655, 1.1, 'triangle', 0.32); tone(1320, 1310, 0.7, 'sine', 0.14); }, drum: () => { for (let i = 0; i < 14; i++) hiss(0.06, 0.15 + i * 0.02, 2400, 'bandpass', i * 0.055); hiss(0.8, 0.4, 6000, 'highpass', 0.8); }, clap: () => [0, 0.02, 0.045].forEach((a) => hiss(0.12, 0.3, 1600, 'bandpass', a)), warn: () => [0, 0.2].forEach((a) => tone(880, 880, 0.12, 'square', 0.13, a)),
};
export const SOUNDS = Object.keys(BANK);
/** Bunyi pisau: nadanya naik seiring kemajuan (0 sampai 1), jadi makin seru menuju akhir. */
export function potong(maju, rapat) { if (!ac || vol.mute || ac.state !== 'running') return; const t = ac.currentTime; if (t - (last.potong ?? -1) < 0.05) return; last.potong = t; const f = 392 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24][Math.min(10, Math.floor(maju * 11))] / 12); hiss(0.05, rapat ? 0.12 : 0.3, 3200, 'bandpass'); if (!rapat) tone(170, 70, 0.09, 'triangle', 0.4); tone(f, f * 0.98, 0.07, 'triangle', rapat ? 0.09 : 0.16); }
export function sfx(n) { if (!ac || vol.mute || ac.state !== 'running' || !BANK[n]) return; const t = ac.currentTime; if (t - (last[n] ?? -1) < 0.045) return; last[n] = t; BANK[n](); }
let queue = Promise.resolve();
export function playUrl(url, wait = false) { if (vol.mute || !ac) return; const go = async () => { try { const b = await ac.decodeAudioData(await (await fetch(url)).arrayBuffer()), s = ac.createBufferSource(); s.buffer = b; s.connect(sfxBus); if (wait) musBus.gain.setTargetAtTime(vol.music * 0.12, ac.currentTime, 0.1); s.start(); if (wait) await new Promise((r) => setTimeout(r, Math.min(b.duration, 15) * 1000)); } catch {} if (wait && !vol.mute) musBus.gain.setTargetAtTime(vol.music * 0.45, ac.currentTime, 0.3); }; if (wait) queue = queue.then(go); else go(); }
/** Musik latar: tiap game mendapat tangga nada, tempo, dan pola sendiri dari namanya. */
const nada = (n) => { const m = /^([A-G])(#?)(\d)$/.exec(n); return 440 * 2 ** (({ C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + (m[2] ? 1 : 0) + (m[3] - 4) * 12 - 9) / 12); };
/** Memainkan lagu yang ditulis sebagai teks (lihat LAGU di g/dadu.js). */
function lagu(L) {
  const bar = L.form.flatMap((s) => L.sections[s].chords.map((k, i) => ({ k: L.chords[k].map(nada), m: L.sections[s].lead[i].split(' ') }))), s8 = 60 / L.bpm / 2; let i = 0, next = ac.currentTime + 0.1;
  seq = setInterval(() => { if (ac.state !== 'running') { next = ac.currentTime + 0.1; return; } if (next < ac.currentTime - 0.5) next = ac.currentTime + 0.05; while (next < ac.currentTime + 0.35) { const at = Math.max(0, next - ac.currentTime), b = bar[(i >> 3) % bar.length], s = i % 8, r = b.k[0] / 2, q = L.bass[s], n = b.m[s];
    if (q !== '.') tone(r * (q === 'o' ? 1.5 : q === '^' ? 2 : 1), r * (q === 'o' ? 1.5 : q === '^' ? 2 : 1), s8 * 1.1, 'triangle', 0.32, at, musBus); if (n !== '.' && n !== '-') { let k = 1; while (b.m[s + k] === '-') k++; tone(nada(n), nada(n), s8 * k * 0.9, 'square', 0.075, at, musBus); }
    if (s === 0 || s === 3 || s === 5) b.k.forEach((f) => tone(f, f, s8 * 0.7, 'triangle', 0.06, at, musBus)); if (s === 0 || s === 3) tone(120, 42, 0.16, 'sine', 0.5, at, musBus); if (s === 2 || s === 6) hiss(0.1, 0.16, 1800, 'bandpass', at, musBus); hiss(0.03, s % 2 ? 0.04 : 0.07, 7500, 'highpass', at, musBus); i++; next += s8; } }, 90);
}
export function music(id, bpm = 112, teks) {
  clearInterval(seq); if (!ac) return; if (teks) return lagu(teks); const h = hash(id), root = 48 + (h % 7), scale = [[0, 2, 4, 7, 9], [0, 3, 5, 7, 10], [0, 1, 5, 7, 8], [0, 2, 5, 7, 9]][(h >>> 3) % 4], chords = [[0, 3, 4, 3], [0, 2, 3, 1], [0, 4, 3, 1]][(h >>> 6) % 3], f = (n) => 440 * 2 ** ((n - 69) / 12), deg = (d) => scale[((d % 5) + 5) % 5] + 12 * Math.floor(d / 5);
  const mel = Array.from({ length: 32 }, (_, i) => { const r = hash(id + i); return r % 5 < (i % 4 ? 2 : 4) ? r % 8 : null; }), step = 60 / bpm / 2; let i = 0, next = ac.currentTime + 0.1; const lead = ['triangle', 'square', 'sine'][(h >>> 9) % 3];
  seq = setInterval(() => { if (ac.state !== 'running') { next = ac.currentTime + 0.1; return; } while (next < ac.currentTime + 0.35) { const at = Math.max(0, next - ac.currentTime), ch = chords[(i >> 3) % 4]; if (i % 4 === 0) { tone(90, 40, 0.13, 'sine', 0.5, at, musBus); } if (i % 4 === 2) hiss(0.08, 0.13, 2600, 'highpass', at, musBus); if (i % 2) hiss(0.025, 0.06, 7000, 'highpass', at, musBus); if ([0, 3, 6].includes(i % 8)) { const b = f(root - 12 + deg(ch)); tone(b, b, step * 1.5, 'triangle', 0.34, at, musBus); } const m = mel[i % 32]; if (m !== null) { const q = f(root + 12 + deg(m + ch)); tone(q, q, step * 1.3, lead, lead === 'square' ? 0.055 : 0.13, at, musBus); } next += step; i++; } }, 90);
}
