# Komidi

Aplikasi macOS untuk game interaktif TikTok LIVE. Mesinnya ditulis dengan Rust (Tauri 2, axum, tokio). Isinya 37 game yang dimainkan penonton lewat chat, like, dan gift.

![Halaman Siaran di Komidi](web/app/rilis/siaran.jpg)

*Komidi is a macOS app that runs 37 interactive games for TikTok LIVE. Viewers play through chat, likes, and gifts. The dashboard is available in Indonesian and English; game screens are in Indonesian.*

## Bangun dari kode sumber

Perlu macOS 12 atau lebih baru, [Rust](https://rustup.rs), Node.js, dan Xcode Command Line Tools. Sejauh ini baru dicoba di Mac dengan chip Apple.

```bash
./kemas.sh
```

Hasilnya `dist/Komidi.app` dan `dist/Komidi.dmg`.

## Mulai

1. Buka `dist/Komidi.app` (boleh dipindah ke folder Applications).
2. Di TikTok LIVE Studio: kanvas vertikal, Add source, pilih Link, tempel `http://localhost:8790/index.html`, ukuran 1080 x 1920.
3. Mulai LIVE, lalu di Komidi isi username dan tekan Sambungkan.
4. Ganti game kapan saja dari Pustaka game. Link di LIVE Studio tidak perlu diganti.

Tombol merah hanya menyembunyikan jendela, supaya game tidak mati di tengah live. Untuk keluar: Cmd+Q.

## 37 game

| Kategori | Game |
| --- | --- |
| 3D | Potong Dadu (Tebak), Kereta Hantu (Bertahan), Juara Rubik dan Si Apes (Santai) |
| Piksel | Pahlawan Piksel, Dua Kerajaan, Menara Awan |
| Arena | Tarik Tambang, Balap Keong, Rebut Takhta, Sumo Es, Perang Cat, Suit Raksasa |
| Tebak | Tebak Kata, Tebak Siluet, Cerdas Cepat, Hitung Kilat, Susun Huruf, Brankas Rahasia, Buru Kapal |
| Bertahan | Lantai Runtuh, Lampu Merah, Oper Bom, Banjir Naik, Hujan Meteor, Jembatan Kaca, Petak Umpet |
| Bareng | Ular Penonton, Bos Raksasa, Benteng Kata, Roket ke Bulan, Jungkat-jungkit, Warung Kilat |
| Santai | Tambang Emas, Bola Pantul, Mancing Santai, Kebun Bersama |

Beberapa game bisa diisi soal sendiri: Pustaka game, tombol Atur.

## Cara Komidi membaca live

Komidi membuka halaman live-mu di jendela browser bawaan macOS (tanpa login; tampil kecil di pojok saat menyambung, lalu sembunyi sendiri) dan membaca chat, like, follow, serta gift yang diterima halaman itu. Tidak ada server pihak ketiga dan tidak ada yang dikirim ke TikTok. Ini bukan API resmi TikTok, jadi bisa berhenti bekerja kalau TikTok mengubah situsnya. Jendelanya harus benar-benar terlihat sebentar karena macOS menghentikan halaman di jendela tersembunyi, sehingga pemeriksaan halaman TikTok yang biasanya 2 detik bisa tertahan puluhan detik. Kalau live belum mulai, jendela itu sembunyi sendiri setelah 45 detik. Kalau TikTok meminta verifikasi, tekan Lihat jendela TikTok dan selesaikan sendiri di sana.

## Akibat gift di tiap game

Setiap game punya empat akibat gift menurut total koin (harga dikali jumlah): 1, 10, 99, dan 499 koin ke atas. Teksnya ada di `web/games/gift.js`, dan logikanya di fungsi `gift` masing-masing game. Menu ini tampil bergantian di layar permainan, dan di dasbor lewat Game, lalu Atur, lengkap dengan tombol Coba. Efek yang memperpanjang ronde dibatasi supaya ronde tetap selesai.

## Catatan rilis

`web/app/rilis.js` adalah satu-satunya sumber catatan rilis. Isinya dipakai halaman Yang baru, tur setelah pembaruan, dan `CHANGELOG.md`.

Peta fitur dan papan kekurangan ada di `web/app/fitur.js`; perbarui statusnya di setiap rilis.

Untuk merilis versi baru:

1. Naikkan versi di `Cargo.toml` dan `tauri.conf.json`, serta `CFBundleVersion` di `kemas.sh`.
2. Tambahkan rilis di urutan teratas `RILIS`, dalam bahasa Indonesia dan Inggris. Gambarnya di `web/app/rilis/`, diambil dari aplikasi asli.
3. Jalankan `./kemas.sh dist/<versi>`. Pengemasan berhenti kalau versi, tanggal, gambar, atau terjemahan tidak cocok.

## Akibat like

Setiap like memunculkan hati berisi foto pengirimnya, dan setiap game punya efek like langsung di fungsi `like` (biasanya tiap 15 like per orang, atau 20 sampai 40 like bersama lewat `g.suka`). Meter bersama mulai dari 60 like dan menyesuaikan diri supaya penuh kira-kira tiap 45 detik, baik live sepi maupun ramai.

## Potong Dadu

Foto penonton dipotong di talenan sampai jelas, dan yang lain menebak pemiliknya dengan A, B, C, atau D. Pesanan masuk lewat gift, follow, atau ketik MASAK (jeda 2 menit per orang); gift yang lebih besar mendapat gambar lebih rinci dan antre di depan. Antrean disimpan selama halaman game terbuka, jadi tidak hilang saat ronde berganti. Tombol Lewati hanya membuang foto yang sedang tampil. Aturannya di `web/games/g/dadu.js`, dapur 3D di `web/games/dadu3d.js`, gambarnya di `web/art/dadu`; diolah dari proyek Potong Dadu (Dice Your Face). Berkas three.js dibangun dari `tools/three/masuk.js`.

## Pengaturan aplikasi

Halaman Pengaturan berisi tema (ikut sistem, terang, gelap, hitam pekat), warna utama, ukuran teks, bahasa (Indonesia atau Inggris), dan informasi versi. Terjemahan ada di `web/app/bahasa.js`. Layar game tetap berbahasa Indonesia. `node tools/uji-dasbor.mjs` memeriksa semua halaman, kontras, dan kelengkapan terjemahan.

## Log aplikasi

Menu Log aplikasi menampilkan kejadian dan kesalahan sejak Komidi dibuka (1.000 baris terakhir), dengan saringan tingkat, bagian, dan pencarian. Kejadian yang sama dalam satu menit digabung menjadi satu baris berhitungan. Riwayat lengkap ada di `log/komidi.log` di folder data; setelah 1 MB berkasnya diganti dan yang lama menjadi `komidi-lama.log`. Isi chat, nama penonton, dan kunci akses dasbor tidak dicatat. Kodenya di `src/catatan.rs`.

## Data gift dan stiker

Halaman Gift TikTok berisi nama, harga koin, dan gambar gift. Daftar awal ada di `web/data/gift.json`, lalu setiap gift dan stiker yang lewat di live memperbarui `gift.json` di folder setelan.

- Nama dan harga awal: TikTools (https://tik.tools), CC BY 4.0.
- Gambar milik TikTok, dimuat dari server TikTok saat dipakai dan tidak disertakan di aplikasi.

## Yang dipelajari dari IndoFinity 1.3.12

IndoFinity adalah aplikasi Electron yang memuat fitur dari web. Pola yang diambil: satu link per overlay, halaman pratinjau di samping pengaturan, aturan "kejadian lalu aksi", dan simulator. Tidak ada kode atau gambar yang disalin.

| IndoFinity | Komidi |
| --- | --- |
| Pusat Interaksi | Aksi otomatis: tulisan, suara, bacakan, konfeti, ganti game, timer |
| Game Eliminasi | 37 game |
| Baca Komentar, Soundboard | Suara |
| Voting, Giveaway Bot, Spin Roulette, Subathon, Win/Lose | Alat siaran |
| Leaderboard, Chat, Goals | Overlay |
| Simulator | Latihan |
| Keystroke, OBS, Minecraft, donasi, YouTube Music, lelang | Tidak dibuat |

## Untuk pengembang

- `./kemas.sh` membangun `dist/Komidi.app` dan `dist/Komidi.dmg`.
- `cargo test` menguji mesin. `node tools/uji.mjs 300` menjalankan 37 game dengan masukan acak di Chrome. `node tools/uji-suara.mjs` menjalankan tiap game dengan suara menyala. `node tools/uji-gift.mjs` memeriksa akibat gift tiap tingkat di 33 game 2D.
- `src/` mesin Rust, `web/games/g/` isi game, `web/app/` dasbor, `web/overlay/` overlay.
- Setelan dan catatan sesi: `~/Library/Application Support/Komidi`.

## Lisensi

Kode dan gambar buatan proyek ini berlisensi [MIT](LICENSE). Pengecualiannya:

- `web/vendor/three.js`: MIT, milik penulis three.js (`web/vendor/three.LICENSE`).
- Nama dan harga gift di `web/data/gift.json`: TikTools (https://tik.tools), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Alamat gambar ditambahkan oleh proyek ini.
- Gambar gift dan stiker tetap milik TikTok dan tidak disertakan.

Komidi tidak dibuat, didukung, atau berafiliasi dengan TikTok. Pastikan siaranmu mengikuti aturan TikTok.
