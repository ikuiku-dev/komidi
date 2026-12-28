// Buat CHANGELOG.md dari web/app/rilis.js dan pastikan rilis teratas sama dengan versi di Cargo.toml. Pakai: node tools/catatan-rilis.mjs
import fs from 'node:fs'; import { RILIS, JENIS, KATA_RILIS, markdown, banding } from '../web/app/rilis.js';
const akar = new URL('../', import.meta.url), baca = (f) => fs.readFileSync(new URL(f, akar), 'utf8'), salah = [], versi = baca('Cargo.toml').match(/^version = "(.+)"/m)[1];
if (RILIS[0].v !== versi) salah.push(`Cargo.toml memakai ${versi}, tetapi catatan rilis teratas ${RILIS[0].v}`);
if (JSON.parse(baca('tauri.conf.json')).version !== versi) salah.push('versi di tauri.conf.json berbeda');
RILIS.forEach((r, i) => { if (i && banding(RILIS[i - 1].v, r.v) <= 0) salah.push(`urutan ${r.v}`); if (!/^\d{4}-\d\d-\d\d$/.test(r.tgl)) salah.push(`tanggal ${r.v}`); for (const p of r.poin) if (!JENIS[p[0]]) salah.push(`jenis ${p[0]} di ${r.v}`); for (const g of [...r.gambar, ...r.unggul.map((u) => u.gambar)].filter(Boolean)) if (!fs.existsSync(new URL(`web/app/${g}.jpg`, akar))) salah.push(`gambar ${g} tidak ada`); });
for (const [a, b] of Object.entries(KATA_RILIS)) if (!a || !b) salah.push(`terjemahan kosong: ${a}`);
if (salah.length) { console.error(salah.join('\n')); process.exit(1); }
fs.writeFileSync(new URL('CHANGELOG.md', akar), `# Catatan rilis Komidi\n\nDibuat dari \`web/app/rilis.js\` oleh \`tools/catatan-rilis.mjs\`. Ubah di sana, bukan di sini.\n\n${RILIS.map((r) => markdown(r)).join('\n\n')}\n`);
console.log(`CHANGELOG.md: ${RILIS.length} versi, terbaru ${versi}`);
