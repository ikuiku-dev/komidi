/** Catatan rilis Komidi: satu-satunya sumber untuk halaman Yang baru, tur setelah pembaruan, dan CHANGELOG.md.
 *  Versi terbaru paling atas dan harus sama dengan versi di Cargo.toml (diperiksa kemas.sh dan uji-dasbor).
 *  Teks ditulis berpasangan: _('Indonesia', 'English'). Tulis manfaatnya bagi host, bukan nama berkas atau fungsi.
 *  - unggul: 1 sampai 3 fitur utama. gambar opsional; coba = { main: idGame } | { buka: halaman } | { like: jumlah, main } | { tur: true }
 *  - poin: [jenis, bagian, kalimat]; jenis: baru, baik, perbaikan, catatan */
export const KATA_RILIS = {}; const _ = (id, en) => ((KATA_RILIS[id] = en), id);
export const JENIS = { baru: _('Baru', 'New'), baik: _('Lebih baik', 'Improved'), perbaikan: _('Diperbaiki', 'Fixed'), catatan: _('Perlu diketahui', 'Good to know') };
const S = _('Siaran', 'Stream'), G = _('Game', 'Games'), L = _('Like', 'Likes'), F = _('Gift', 'Gifts'), T = _('Tampilan', 'Appearance'), P = _('Pasang', 'Install'), D = _('Data', 'Data'), K = _('Log', 'Log'), R = _('Catatan rilis', 'Release notes'), X = _('Stiker', 'Stickers'), O = _('Overlay', 'Overlays'), B = _('Bahasa', 'Language');
export const RILIS = [
  { v: '2.7.0', tgl: '2026-12-26', warna: '#1f4f7a', judul: _('Buku terbuka', 'An open book'), gambar: ['rilis/kurang', 'rilis/fitur', 'rilis/setia'],
    ringkas: _('Semua fitur Komidi kini terpetakan, dan kekurangannya kami tulis apa adanya. Tiga di antaranya mulai dibenahi di versi ini.', 'Every Komidi feature is now mapped, and its shortcomings are written down as they are. Work on three of them starts in this version.'),
    unggul: [
      { judul: _('Petunjuk gift lebih jarang', 'Fewer gift hints'), isi: _('Menu gift di layar game tampil sekitar 13 detik setiap 3 menit, supaya siaranmu lebih aman dari pembatasan TikTok.', 'The gift menu on the game screen appears for about 13 seconds every 3 minutes, which lowers the risk of TikTok restricting your stream.'), gambar: 'thumb/tarik', coba: { buka: 'setel' } },
      { judul: _('Semua fitur dan kekurangan', 'All features and shortcomings'), isi: _('Dua bagian baru di halaman ini: peta lengkap fitur, dan kekurangan dari yang terbesar sampai terkecil beserta jalan keluarnya.', 'Two new sections on this page: a full feature map, and shortcomings from biggest to smallest with what to do about them.'), gambar: 'rilis/kurang' },
      { judul: _('Penonton setia', 'Loyal viewers'), isi: _('Lihat siapa yang paling sering kembali ke siaranmu, lalu sapa mereka.', 'See who returns to your streams most often, then greet them.'), gambar: 'rilis/setia', coba: { buka: 'orang' } },
    ],
    poin: [
      ['baru', T, _('Pilih seberapa sering petunjuk gift tampil: jarang, sering, atau tidak sama sekali.', 'Choose how often gift hints appear: rarely, often, or never.')],
      ['baik', S, _('Kata terlarang yang disamarkan dengan angka, spasi, titik, atau huruf berulang ikut tersaring.', 'Banned words disguised with digits, spaces, dots, or repeated letters are now filtered.')],
      ['catatan', S, _('Versi ini belum dicoba di dalam LIVE Studio, dan tidak ada setelan yang menjamin siaran bebas dari pembatasan.', 'This version has not been tried inside LIVE Studio, and no setting can guarantee a stream will not be restricted.')],
    ] },
  { v: '2.6.0', tgl: '2026-12-26', warna: '#8f1f3a', judul: _('Kabar dari panggung', 'News from the stage'), gambar: ['rilis/kabar', 'thumb/dadu', 'rilis/like'],
    ringkas: _('Setiap versi sekarang punya posternya sendiri, dan fitur barunya bisa langsung dicoba dari sini.', 'Every version now has its own poster, and you can try its new features right from here.'),
    unggul: [
      { judul: _('Halaman Yang baru', 'The What\'s new page'), isi: _('Semua versi Komidi dalam satu tempat: pilih tiketnya, saring menurut jenis, atau cari satu kata di seluruh riwayat.', 'Every Komidi version in one place: pick a ticket, filter by type, or search the whole history for a word.'), gambar: 'rilis/kabar' },
      { judul: _('Tur singkat setelah pembaruan', 'A short tour after each update'), isi: _('Muncul sekali setelah kamu memasang versi baru, dan merangkum juga versi yang terlewat. Tidak pernah muncul saat kamu sedang live.', 'Appears once after you install a new version and also covers the versions you skipped. It never appears while you are live.'), gambar: 'rilis/tur', coba: { tur: true } },
    ],
    poin: [
      ['baru', R, _('Tombol coba di catatan rilis menjalankan fiturnya langsung di pratinjau sebelah kanan.', 'Try buttons in the release notes run the feature right in the preview on the right.')],
      ['baru', R, _('Salin catatan satu versi sebagai teks rapi untuk dibagikan.', 'Copy one version\'s notes as tidy text to share.')],
      ['baik', T, _('Menu Yang baru diberi tanda sampai kamu membaca versi terbaru.', 'The What\'s new menu is marked until you have read the latest version.')],
      ['baik', T, _('Kartu versi di Pengaturan lebih ringkas, dan tur bisa dimatikan di sana.', 'The version card in Settings is shorter, and you can turn the tour off there.')],
      ['catatan', S, _('Versi ini belum dicoba di dalam LIVE Studio. Coba siaran pendek dulu.', 'This version has not been tried inside LIVE Studio yet. Do a short test stream first.')],
    ] },
  { v: '2.5.0', tgl: '2026-12-25', warna: '#9a3412', judul: _('Dapur dibuka', 'The kitchen is open'), gambar: ['thumb/dadu', 'rilis/like', 'thumb/plinko'],
    ringkas: _('Potong Dadu menjadi game ke-37, siaran tersambung dalam hitungan detik, dan setiap like terasa akibatnya.', 'Dice Your Face becomes game number 37, streams connect in seconds, and every like now does something.'),
    unggul: [
      { judul: _('Potong Dadu', 'Dice Your Face'), isi: _('Foto penonton dipotong jadi ribuan piksel di dapur 3D, lalu yang lain menebaknya dengan A, B, C, atau D.', 'Viewer photos are diced into thousands of pixels in a 3D kitchen while everyone else guesses with A, B, C, or D.'), gambar: 'thumb/dadu', coba: { main: 'dadu' } },
      { judul: _('Like berpengaruh di semua game', 'Likes matter in every game'), isi: _('Hati berisi foto pengirimnya terbang di layar, dan like yang terkumpul memicu efek, misalnya bola gratis di Bola Pantul.', 'Hearts with the sender\'s photo fly across the screen, and collected likes trigger effects, such as a free ball in Bouncing Ball.'), gambar: 'rilis/like', coba: { main: 'plinko', like: 30 } },
      { judul: _('Tersambung lebih cepat', 'Faster connection'), isi: _('Di pengujian kami, siaran tersambung kurang dari 3 detik. Kamu tidak perlu lagi mengeklik jendela TikTok.', 'In our tests, streams connected in under 3 seconds. You no longer need to click the TikTok window.'), gambar: 'rilis/siaran', coba: { buka: 'live' } },
    ],
    poin: [
      ['baru', G, _('Penonton masuk antrean Potong Dadu lewat gift, follow, 20 like, atau mengetik MASAK.', 'Viewers join the Dice Your Face queue with a gift, a follow, 20 likes, or by typing MASAK.')],
      ['baik', L, _('Di 19 game, like dulu hanya mengisi meter bersama. Sekarang masing-masing punya efek langsung.', 'In 19 games, likes used to fill only a shared meter. Now each of them has a direct effect.')],
      ['baik', L, _('Meter like mulai dari 60, sebelumnya 150, dan menyesuaikan dengan ramainya siaran.', 'The like meter starts at 60 instead of 150 and adapts to how busy the stream is.')],
      ['baik', S, _('Jendela kecil TikTok sembunyi sendiri begitu tersambung, atau setelah 45 detik kalau siaran belum mulai.', 'The small TikTok window hides itself once connected, or after 45 seconds if the stream has not started.')],
      ['perbaikan', S, _('Status tidak lagi bertuliskan Terhubung setelah siaran berakhir.', 'The status no longer says Connected after a stream has ended.')],
      ['catatan', S, _('Jangan tutupi jendela kecil TikTok selama menyambung, karena macOS akan menghentikan halamannya.', 'Do not cover the small TikTok window while connecting, because macOS will pause its page.')],
    ] },
  { v: '2.4.1', tgl: '2026-12-25', warna: '#1f5a4a', judul: _('Musik kembali berbunyi', 'The music is back'), gambar: ['thumb/apes', 'thumb/menara', 'thumb/pancing'],
    ringkas: _('Pembaruan kecil untuk dua masalah yang mengganggu siaran.', 'A small update for two problems that disrupted streams.'), unggul: [],
    poin: [
      ['perbaikan', G, _('Musik di 13 game berbunyi lagi, termasuk Si Apes, Menara Awan, dan Mancing Santai.', 'Music plays again in 13 games, including Unlucky Dummy, Cloud Tower, and Easy Fishing.')],
      ['perbaikan', S, _('Layar siaran tidak lagi memuat ulang sendiri setiap beberapa detik. Terima kasih untuk log yang dikirimkan.', 'The stream screen no longer reloads itself every few seconds. Thank you for the log that helped us find it.')],
      ['baik', G, _('Satu kesalahan kecil di game tidak lagi memuat ulang seluruh layar.', 'One small error in a game no longer reloads the whole screen.')],
    ] },
  { v: '2.4.0', tgl: '2026-12-25', warna: '#2b3f8c', judul: _('Di balik layar', 'Behind the scenes'), gambar: ['rilis/log', 'thumb/kereta', 'thumb/roket'],
    ringkas: _('Kalau ada yang tidak beres, sekarang kamu bisa melihat penyebabnya.', 'When something goes wrong, you can now see why.'),
    unggul: [{ judul: _('Log aplikasi', 'Application log'), isi: _('Sambungan siaran, layar game, aksi otomatis, dan kesalahan tercatat di satu halaman.', 'Stream connections, game screens, auto actions, and errors are recorded on one page.'), gambar: 'rilis/log', coba: { buka: 'log' } }],
    poin: [
      ['baru', K, _('Saring menurut tingkat atau bagian aplikasi, cari kata, jeda, lalu salin untuk dibagikan.', 'Filter by level or part of the app, search, pause, then copy to share.')],
      ['baik', K, _('Kejadian yang sama dalam satu menit digabung supaya mudah dibaca.', 'Identical events within one minute are grouped so the log stays readable.')],
      ['catatan', D, _('Isi chat dan nama penonton tidak dicatat. Nama akunmu sendiri bisa muncul di log.', 'Chat text and viewer names are not recorded. Your own account name may appear in the log.')],
    ] },
  { v: '2.3.0', tgl: '2026-12-25', warna: '#5b2a86', judul: _('Tampil sesukamu', 'Make it yours'), gambar: ['rilis/tema', 'thumb/rubik', 'thumb/lampu'],
    ringkas: _('Tema, warna, ukuran teks, dan bahasa sekarang bisa kamu atur.', 'Theme, color, text size, and language are now yours to set.'),
    unggul: [{ judul: _('Halaman Pengaturan', 'The Settings page'), isi: _('Pilih tema terang, gelap, atau hitam pekat, lima warna utama, dan empat ukuran teks.', 'Pick a light, dark, or pure black theme, five main colors, and four text sizes.'), gambar: 'rilis/tema', coba: { buka: 'atur' } }],
    poin: [
      ['baru', B, _('Seluruh aplikasi tersedia dalam bahasa Inggris, termasuk penjelasan setiap game.', 'The whole app is available in English, including the instructions for every game.')],
      ['baru', T, _('Informasi versi bisa disalin dengan satu tombol.', 'Copy the version information with one button.')],
      ['catatan', B, _('Layar game tetap berbahasa Indonesia karena penonton mengetik perintah dalam bahasa Indonesia.', 'Game screens stay in Indonesian because viewers type commands in Indonesian.')],
    ] },
  { v: '2.2.0', tgl: '2026-12-25', warna: '#7a4a00', judul: _('Setiap gift ada akibatnya', 'Every gift does something'), gambar: ['thumb/tarik', 'thumb/menara', 'thumb/cerdas'],
    ringkas: _('Empat tingkat gift dengan akibat berbeda di setiap game.', 'Four gift levels with different effects in every game.'),
    unggul: [{ judul: _('Empat tingkat gift', 'Four gift levels'), isi: _('Akibatnya mengikuti harga koin dikali jumlah gift, jadi gift apa pun berlaku. Buka Atur di salah satu game untuk mencobanya.', 'The effect follows the coin price times the number of gifts, so any gift works. Open Set up on a game to try them.'), gambar: 'thumb/tarik', coba: { buka: 'game' } }],
    poin: [
      ['baru', F, _('Layar game menampilkan nama pengirim, akibat giftnya, dan hitungan mundur untuk efek yang masih berjalan.', 'The game screen shows the sender, what the gift did, and a countdown for effects still running.')],
      ['baik', F, _('Sebelas game yang dulu mengabaikan harga gift sekarang memperhitungkannya.', 'Eleven games that used to ignore gift prices now take them into account.')],
      ['baik', G, _('Efek yang memperpanjang ronde dibatasi supaya permainan tetap selesai.', 'Effects that extend a round are limited so games still finish.')],
    ] },
  { v: '2.1.0', tgl: '2026-12-25', warna: '#a02464', judul: _('Gift asli masuk panggung', 'Real gifts take the stage'), gambar: ['thumb/raja', 'thumb/kebun', 'thumb/sumo'],
    ringkas: _('Komidi mengenali gift TikTok asli: nama, harga koin, dan gambarnya.', 'Komidi recognizes real TikTok gifts: names, coin prices, and pictures.'),
    unggul: [{ judul: _('Halaman Gift TikTok', 'The TikTok gifts page'), isi: _('Cari dan urutkan gift, lalu coba di game atau jadikan pemicu aksi otomatis.', 'Search and sort gifts, then try them in a game or use them to trigger an auto action.'), coba: { buka: 'gift' } }],
    poin: [
      ['baru', X, _('Stiker penonton melayang di game dan dihitung seperti 5 like.', 'Viewer stickers float across the game and count as 5 likes.')],
      ['baru', O, _('Overlay Menu gift menampilkan gambar gift dan akibatnya.', 'The Gift menu overlay shows gift pictures and what they do.')],
      ['catatan', D, _('Daftar gift belum lengkap. Gift baru yang lewat di siaranmu otomatis ditambahkan.', 'The gift list is not complete. New gifts sent in your stream are added automatically.')],
    ] },
  { v: '2.0.0', tgl: '2026-12-25', warna: '#17606e', judul: _('Komidi buka tenda', 'Komidi opens its tent'), gambar: ['thumb/kereta', 'thumb/rubik', 'thumb/pahlawan'],
    ringkas: _('Riuh berganti nama menjadi Komidi, dengan enam game baru dan gambar yang ditingkatkan.', 'Riuh is renamed Komidi, with six new games and upgraded artwork.'),
    unggul: [
      { judul: _('Tiga game 3D', 'Three 3D games'), isi: _('Kereta Hantu, Juara Rubik, dan Si Apes.', 'Ghost Train, Rubik Champion, and Unlucky Dummy.'), gambar: 'thumb/kereta', coba: { main: 'kereta' } },
      { judul: _('Tiga game pixel art', 'Three pixel art games'), isi: _('Pahlawan Piksel, Dua Kerajaan, dan Menara Awan, semua gambarnya dibuat sendiri.', 'Pixel Heroes, Two Kingdoms, and Cloud Tower, all with original artwork.'), gambar: 'thumb/pahlawan', coba: { main: 'pahlawan' } },
    ],
    poin: [
      ['baik', G, _('Latar, karakter, dan benda di 30 game lama diganti gambar 3D.', 'Backgrounds, characters, and objects in the 30 older games were replaced with 3D artwork.')],
      ['perbaikan', S, _('Gift dan chat tidak lagi terhitung dua kali setelah sambungan terputus.', 'Gifts and chats are no longer counted twice after a dropped connection.')],
      ['perbaikan', G, _('Poin tidak lagi hilang saat lebih dari 100 orang mendapat poin bersamaan.', 'Points are no longer lost when more than 100 people score at once.')],
      ['perbaikan', D, _('Setelan yang diubah cepat beruntun tidak lagi kembali ke nilai lama.', 'Settings changed in quick succession no longer revert to old values.')],
      ['perbaikan', D, _('Catatan sesi disimpan setiap menit, jadi tidak hilang kalau Mac mati mendadak.', 'Session records are saved every minute, so they survive a sudden shutdown.')],
    ] },
  { v: '1.0.0', tgl: '2026-12-25', warna: '#3d3a5c', judul: _('Pertunjukan pertama', 'Opening night'), gambar: ['thumb/bos', 'thumb/warung', 'thumb/ular'],
    ringkas: _('Terbit dengan nama Riuh: 30 game siaran yang dimainkan penonton lewat chat, like, dan gift.', 'Released under the name Riuh: 30 live stream games that viewers play with chat, likes, and gifts.'), unggul: [],
    poin: [
      ['baru', G, _('30 game dalam lima kategori, dengan foto profil penonton sebagai karakternya.', '30 games in five categories, with viewers\' profile photos as the characters.')],
      ['baru', S, _('Rotasi game, aksi otomatis, voting, undian, roda putar, timer, target, dan 11 overlay.', 'Game rotation, auto actions, voting, giveaways, a prize wheel, timers, goals, and 11 overlays.')],
      ['perbaikan', P, _('Link siaran diterima TikTok LIVE Studio.', 'TikTok LIVE Studio accepts the stream link.')],
    ] },
];
/** Versi pendek untuk judul: 2.6.0 menjadi 2.6. */
export const pendek = (v) => v.replace(/\.0$/, '');
export const banding = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) - (y[i] ?? 0); return 0; };
/** Catatan satu versi sebagai Markdown, dengan t sebagai penerjemah. */
export const markdown = (r, t = (s) => s) => [`## Komidi ${pendek(r.v)}: ${t(r.judul)}`, r.tgl, '', t(r.ringkas), '', ...r.unggul.map((u) => `- **${t(u.judul)}.** ${t(u.isi)}`), ...(r.unggul.length ? [''] : []), ...Object.entries(JENIS).flatMap(([k, n]) => { const p = r.poin.filter((x) => x[0] === k); return p.length ? [`### ${t(n)}`, '', ...p.map(([, b, s]) => `- **${t(b)}:** ${t(s)}`), ''] : []; })].join('\n').trim();
