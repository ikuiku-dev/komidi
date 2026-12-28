//! Log aplikasi: kejadian dan kesalahan Komidi. Disimpan di memori untuk dasbor dan di berkas log/komidi.log.
//! Isi chat, nama penonton, dan kunci akses dasbor tidak pernah dicatat.
use crate::{hub::now_ms, store};
use serde::Serialize;
use std::collections::VecDeque;
use std::io::Write;
use std::sync::{LazyLock, Mutex, MutexGuard};

const MUAT: usize = 1000;
/// Kejadian yang sama dalam rentang ini digabung menjadi satu baris dengan hitungan.
const GABUNG_MS: u64 = 60_000;
const BERKAS_MAKS: u64 = 1_000_000;

#[derive(Clone, Copy, PartialEq, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum Tingkat {
    Info,
    Awas,
    Galat,
}

#[derive(Clone, Serialize)]
pub struct Baris {
    pub id: u64,
    /// Naik setiap baris berubah, supaya dasbor cukup meminta yang baru.
    pub seq: u64,
    pub at: u64,
    pub akhir: u64,
    pub n: u64,
    pub tingkat: Tingkat,
    pub sumber: &'static str,
    pub teks: String,
}

#[derive(Default)]
pub struct Buku {
    baris: VecDeque<Baris>,
    seq: u64,
}

impl Buku {
    /// true bila menjadi baris baru, false bila digabung ke baris yang sudah ada.
    pub fn tambah(&mut self, at: u64, tingkat: Tingkat, sumber: &'static str, teks: &str) -> bool {
        self.seq += 1;
        if let Some(b) = self.baris.iter_mut().rev().take(40).find(|b| b.tingkat == tingkat && b.sumber == sumber && b.teks == teks && at.saturating_sub(b.at) < GABUNG_MS) {
            (b.n, b.akhir, b.seq) = (b.n + 1, at, self.seq);
            return false;
        }
        self.baris.push_back(Baris { id: self.seq, seq: self.seq, at, akhir: at, n: 1, tingkat, sumber, teks: teks.into() });
        if self.baris.len() > MUAT {
            self.baris.pop_front();
        }
        true
    }

    /// Baris yang berubah setelah `sejak`; `awal` adalah id tertua yang masih ada.
    pub fn sejak(&self, sejak: u64) -> serde_json::Value {
        let b: Vec<_> = self.baris.iter().filter(|b| b.seq > sejak).collect();
        serde_json::json!({"seq": self.seq, "awal": self.baris.front().map_or(self.seq + 1, |b| b.id), "baris": b})
    }

    pub fn kosongkan(&mut self) {
        self.baris.clear();
    }
}

static BUKU: LazyLock<Mutex<Buku>> = LazyLock::new(Default::default);

pub fn buku() -> MutexGuard<'static, Buku> {
    BUKU.lock().unwrap_or_else(|e| e.into_inner())
}

fn catat(tingkat: Tingkat, sumber: &'static str, teks: &str) {
    let teks: String = teks.split_whitespace().collect::<Vec<_>>().join(" ").chars().filter(|c| !c.is_control()).take(400).collect();
    let at = now_ms();
    let mut b = buku();
    if b.tambah(at, tingkat, sumber, &teks) && !cfg!(test) {
        tulis(&store::dir().join("log"), &format!("{} {} [{sumber}] {teks}\n", waktu(at), ["INFO ", "AWAS ", "GALAT"][tingkat as usize]));
    }
}

/// Kegagalan menulis log sengaja diabaikan: mencatatnya akan berputar tanpa akhir.
pub fn tulis(dir: &std::path::Path, baris: &str) {
    let _ = std::fs::create_dir_all(dir);
    let p = dir.join("komidi.log");
    if std::fs::metadata(&p).is_ok_and(|m| m.len() > BERKAS_MAKS) {
        let _ = std::fs::rename(&p, dir.join("komidi-lama.log"));
    }
    if let Ok(mut f) = std::fs::OpenOptions::new().create(true).append(true).open(&p) {
        let _ = f.write_all(baris.as_bytes());
    }
}

/// Jam setempat, misalnya "2026-12-25 10:42:06".
fn waktu(ms: u64) -> String {
    let t = (ms / 1000) as libc::time_t;
    // Aman: localtime_r hanya menulis ke `tm` milik fungsi ini.
    let tm = unsafe {
        let mut tm: libc::tm = std::mem::zeroed();
        libc::localtime_r(&t, &mut tm);
        tm
    };
    format!("{:04}-{:02}-{:02} {:02}:{:02}:{:02}", tm.tm_year + 1900, tm.tm_mon + 1, tm.tm_mday, tm.tm_hour, tm.tm_min, tm.tm_sec)
}

pub fn info(sumber: &'static str, teks: &str) {
    catat(Tingkat::Info, sumber, teks);
}
pub fn awas(sumber: &'static str, teks: &str) {
    catat(Tingkat::Awas, sumber, teks);
}
pub fn galat(sumber: &'static str, teks: &str) {
    eprintln!("{teks}");
    catat(Tingkat::Galat, sumber, teks);
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn kejadian_sama_digabung() {
        let mut b = Buku::default();
        assert!(b.tambah(1000, Tingkat::Info, "mesin", "a"));
        assert!(b.tambah(1500, Tingkat::Galat, "mesin", "a"));
        assert!(!b.tambah(2000, Tingkat::Info, "mesin", "a"));
        assert!(b.tambah(1000 + GABUNG_MS, Tingkat::Info, "mesin", "a"));
        let v = b.sejak(2);
        assert_eq!(v["baris"].as_array().unwrap().len(), 2);
        assert_eq!((v["baris"][0]["n"].as_u64(), v["baris"][0]["akhir"].as_u64()), (Some(2), Some(2000)));
        assert!(b.sejak(4)["baris"].as_array().unwrap().is_empty());
        b.kosongkan();
        assert_eq!(b.sejak(0)["awal"], 5);
    }
    #[test]
    fn baris_lama_dibuang() {
        let mut b = Buku::default();
        (0..MUAT + 5).for_each(|i| assert!(b.tambah(0, Tingkat::Info, "mesin", &i.to_string())));
        assert_eq!((b.baris.len(), b.sejak(0)["awal"].as_u64()), (MUAT, Some(6)));
    }
    #[test]
    fn berkas_diputar_saat_penuh() {
        let d = std::env::temp_dir().join(format!("komidi-log-{}", std::process::id()));
        tulis(&d, &"x".repeat(BERKAS_MAKS as usize + 1));
        tulis(&d, "baru\n");
        assert_eq!(std::fs::read_to_string(d.join("komidi.log")).unwrap(), "baru\n");
        assert!(d.join("komidi-lama.log").exists());
        let _ = std::fs::remove_dir_all(d);
    }
}
