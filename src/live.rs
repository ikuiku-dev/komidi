//! Sambungan ke TikTok LIVE: halaman live dibuka di jendela browser milik aplikasi (src/window.rs),
//! lalu data yang memang diterima halaman itu diurai di sini. Hanya membaca, tidak pernah mengirim apa pun.
use crate::hub::{Hub, Page};
use crate::intake::{handle, Ev, User};
use crate::{catatan, store};
use piratetok_live_rs::decode::mapper::decode_message;
use piratetok_live_rs::helpers::gift_streak::GiftStreakTracker;
use piratetok_live_rs::structs::proto::frames::WebcastPushFrame;
use piratetok_live_rs::structs::proto::messages::WebcastResponse;
use piratetok_live_rs::structs::proto::user::UserIdentity;
use piratetok_live_rs::structs::TikTokLiveEvent as T;
use piratetok_live_rs::websocket::frames::decompress_if_gzipped;
use prost::Message;
use std::collections::{HashSet, VecDeque};
use std::sync::Arc;
use std::time::{Duration, Instant};
use tokio::sync::mpsc::UnboundedReceiver;

pub fn clean_name(s: &str) -> String {
    let s = s.trim();
    let s = s.split("tiktok.com/").last().unwrap_or(s).trim_start_matches('@');
    s.split(['/', '?']).next().unwrap_or("").chars().filter(|c| c.is_ascii_alphanumeric() || "._".contains(*c)).take(32).collect()
}

fn user(u: Option<UserIdentity>) -> User {
    let Some(u) = u else { return User::default() };
    let pic = [&u.avatar_medium, &u.avatar_large, &u.avatar_thumb].into_iter().flatten().find_map(|i| {
        i.url_list.iter().find(|x| x.contains(".jpeg") || x.contains(".webp") || x.contains(".png")).or(i.url_list.first()).cloned()
    });
    User { id: if u.user_id == 0 { String::new() } else { u.user_id.to_string() }, name: u.nickname, avatar: pic.unwrap_or_default() }
}

/// Satu bingkai WebSocket dari halaman TikTok menjadi daftar kejadian.
pub fn decode(raw: &[u8], seen: &mut Seen) -> Vec<T> {
    let Ok(frame) = WebcastPushFrame::decode(raw) else { return vec![] };
    if frame.payload_type != "msg" {
        return vec![];
    }
    let Some(r) = decompress_if_gzipped(&frame.payload).ok().and_then(|p| WebcastResponse::decode(p.as_slice()).ok()) else { return vec![] };
    r.messages.iter().filter(|m| seen.fresh(m.msg_id)).flat_map(|m| decode_message(&m.r#type, &m.payload)).collect()
}

/// Nomor pesan yang sudah dihitung. TikTok mengirim ulang pesan terakhir setiap halaman tersambung lagi,
/// jadi tanpa catatan ini satu gift bisa terhitung dua kali.
#[derive(Default)]
pub struct Seen(HashSet<i64>, VecDeque<i64>);

impl Seen {
    pub fn fresh(&mut self, id: i64) -> bool {
        if id == 0 {
            return true; // tanpa nomor, tidak bisa dibandingkan
        }
        if !self.0.insert(id) {
            return false;
        }
        self.1.push_back(id);
        if self.1.len() > 20_000 {
            if let Some(x) = self.1.pop_front() {
                self.0.remove(&x);
            }
        }
        true
    }
}

/// Hasil true berarti live sudah berakhir.
fn apply(hub: &Hub, ev: T, gifts: &mut GiftStreakTracker) -> bool {
    match ev {
        T::LiveEnded(_) => return true,
        T::Chat(m) => {
            let u = user(m.user);
            let imgs = hub.katalog().stiker_dari(&m.emotes);
            handle(hub, u.clone(), Ev::Chat(m.comment), false);
            handle(hub, u, Ev::Sticker(imgs), false);
        }
        T::EmoteChat(m) => {
            let imgs = hub.katalog().stiker_dari(&m.emote_list);
            handle(hub, user(m.user), Ev::Sticker(imgs), false);
        }
        T::Like(m) => handle(hub, user(m.user), Ev::Like(m.like_count.max(1) as u64), false),
        T::Follow(m) => handle(hub, user(m.user), Ev::Follow, false),
        T::Share(m) => handle(hub, user(m.user), Ev::Share, false),
        T::Join(m) => handle(hub, user(m.user), Ev::Join, false),
        T::Gift(m) => {
            if let Some(d) = &m.gift_details {
                hub.katalog().catat(d);
            }
            let g = gifts.process(&m);
            if g.event_gift_count > 0 {
                let gift = m.gift_details.as_ref().map(|d| d.gift_name.clone()).unwrap_or_default();
                handle(hub, user(m.user), Ev::Gift { id: m.gift_id as i64, name: gift, count: g.event_gift_count as u64, coins: g.event_diamond_count.max(1) as u64 }, false);
            }
        }
        T::RoomUserSeq(m) => {
            let mut s = hub.lock();
            s.totals.viewers = m.viewer_count.max(0) as u64;
            s.totals.peak = s.totals.peak.max(s.totals.viewers);
            drop(s);
            hub.touch();
        }
        _ => {}
    }
    false
}

fn save(hub: &Hub) {
    if let Some(v) = hub.summary() {
        store::save_session(&v);
    }
}

/// Menunggu perintah sambung/putus, membuka halaman live, dan memuat ulang bila datanya berhenti.
pub async fn run(hub: Arc<Hub>, mut rx: UnboundedReceiver<Option<String>>, mut frames: UnboundedReceiver<Vec<u8>>) {
    let mut target: Option<String> = None;
    let mut seen = Seen::default();
    loop {
        let Some(name) = target.take() else {
            match rx.recv().await {
                Some(t) => target = t,
                None => return,
            }
            continue;
        };
        if !hub.page(Page::Open(format!("https://www.tiktok.com/@{name}/live"))) {
            hub.note(false, "Sambungan live hanya tersedia di aplikasi Komidi");
            continue;
        }
        hub.note(false, &format!("Membuka live @{name}..."));
        while frames.try_recv().is_ok() {} // sisa data dari halaman sebelumnya
        let mut gifts = GiftStreakTracker::new();
        let mut awake = None;
        let mut ditahan = None;
        let (mut last, mut opened, mut live, mut wait) = (Instant::now(), Instant::now(), false, 30u64);
        let mut segar = Instant::now(); // kapan halaman terakhir dimuat
        let mut berakhir = false;
        let mut pernah = false;
        let mut kecil = true;
        let mut saved = Instant::now();
        let mut tick = tokio::time::interval(Duration::from_secs(5));
        loop {
            tokio::select! {
                cmd = rx.recv() => {
                    if live { save(&hub) }
                    target = cmd.flatten();
                    if target.is_none() {
                        hub.page(Page::Close);
                        hub.note(false, "Sambungan diputus");
                    }
                    break;
                }
                Some(raw) = frames.recv() => {
                    if berakhir || segar.elapsed() < Duration::from_millis(1200) { continue } // masih dari halaman sebelumnya
                    if raw == crate::window::TUNGGU {
                        ditahan = Some(Instant::now());
                        if !live { hub.note(false, "TikTok sedang memeriksa halaman. Tunggu sebentar, atau tekan Lihat jendela TikTok") }
                        continue;
                    }
                    let events = decode(&raw, &mut seen);
                    if events.is_empty() { continue }
                    wait = 60;
                    last = Instant::now();
                    if !live {
                        live = true;
                        pernah = true;
                        kecil = false;
                        hub.page(Page::Tuck);
                        hub.note(true, &format!("Terhubung ke @{name}"));
                        // Mac tidak boleh tidur selama live
                        awake = tokio::process::Command::new("/usr/bin/caffeinate").args(["-di", "-w", &std::process::id().to_string()]).kill_on_drop(true).spawn().ok();
                    }
                    if events.into_iter().fold(false, |end, e| apply(&hub, e, &mut gifts) || end) {
                        save(&hub);
                        live = false;
                        awake = None;
                        opened = Instant::now();
                        // Sisa data setelah live berakhir diabaikan sampai halaman dimuat ulang.
                        berakhir = true;
                        pernah = false;
                        wait = 20;
                        hub.note(false, "Live sudah berakhir. Menunggu live berikutnya");
                    }
                }
                _ = tick.tick() => {
                    let quiet = last.elapsed().as_secs();
                    if live && saved.elapsed().as_secs() >= 60 {
                        saved = Instant::now();
                        save(&hub); // kalau Mac mati mendadak, catatan sesi tetap ada
                    }
                    if live && quiet > 180 {
                        save(&hub);
                        live = false;
                        awake = None;
                        hub.note(false, "Data live berhenti. Mencoba lagi");
                    }
                    if kecil && segar.elapsed().as_secs() > 45 {
                        kecil = false; // belum live: jangan menghalangi layar
                        hub.page(Page::Tuck);
                    }
                    if !live && opened.elapsed().as_secs() > 25 && ditahan.is_none_or(|t: Instant| t.elapsed().as_secs() > 15) {
                        hub.note(false, &format!("Belum ada data dari @{name}. Pastikan LIVE sudah mulai, atau buka jendela TikTok kalau ada verifikasi"));
                    }
                    // Halaman yang sedang dilihat pengguna (misalnya verifikasi) tidak dimuat ulang.
                    if quiet > wait && opened.elapsed().as_secs() > wait {
                        opened = Instant::now();
                        wait = (wait * 2).min(180);
                        catatan::info("siaran", "Memuat ulang halaman live");
                        berakhir = false;
                        segar = Instant::now();
                        // Hanya sambungan yang putus di tengah live yang boleh memunculkan jendela lagi.
                        kecil = pernah;
                        hub.page(Page::Reload(pernah));
                    }
                }
            }
        }
        drop(awake);
    }
}
