//! Katalog gift dan stiker TikTok: data awal dari daftar terbuka, lalu dilengkapi data asli
//! (nama, harga koin, gambar) dari setiap gift dan stiker yang lewat di live.
use crate::store;
use piratetok_live_rs::structs::proto::gift_types::GiftDetails;
use piratetok_live_rs::structs::proto::types::{EmoteData, Image};
use serde_json::{json, Value};
use std::collections::{BTreeMap, VecDeque};

const MAX_STIKER: usize = 300;

#[derive(Clone, Default, PartialEq, Debug)]
pub struct Gift {
    pub name: String,
    pub coins: u64,
    pub img: String,
    /// Sudah terlihat di live, jadi nama dan harganya langsung dari TikTok.
    pub live: bool,
}

#[derive(Default)]
pub struct Katalog {
    pub gifts: BTreeMap<i64, Gift>,
    pub stiker: VecDeque<(String, String)>,
    kotor: bool,
}

/// Alamat gambar dari CDN TikTok; yang berformat umum didahulukan.
fn alamat(i: &Image) -> String {
    let ok = |u: &&String| u.len() < 600 && crate::server::allowed_avatar(u);
    i.url_list.iter().filter(ok).find(|u| u.contains(".png") || u.contains(".webp")).or_else(|| i.url_list.iter().find(ok)).cloned().unwrap_or_default()
}

impl Katalog {
    pub fn load(bawaan: &str) -> Self {
        let mut k = Self::default();
        k.gabung(&serde_json::from_str(bawaan).unwrap_or_default());
        k.gabung(&store::load_gift());
        k
    }

    fn gabung(&mut self, v: &Value) {
        let t = |x: &Value| x.as_str().unwrap_or("").to_string();
        for g in v["gifts"].as_array().into_iter().flatten() {
            let (Some(id), Some(coins)) = (g["id"].as_i64(), g["coins"].as_u64()) else { continue };
            let baru = Gift { name: t(&g["name"]), coins, img: t(&g["img"]), live: g["live"] == true };
            let ada = self.gifts.entry(id).or_default();
            let img = if baru.img.is_empty() { std::mem::take(&mut ada.img) } else { baru.img.clone() };
            *ada = Gift { img, ..baru };
        }
        for s in v["stiker"].as_array().into_iter().flatten() {
            self.tambah_stiker(t(&s["id"]), t(&s["img"]));
        }
    }

    pub fn catat(&mut self, d: &GiftDetails) {
        let name = crate::hub::clip(&d.gift_name, 60);
        if d.id <= 0 || name.is_empty() || d.diamond_count <= 0 {
            return;
        }
        let ada = self.gifts.entry(d.id).or_default();
        let mut img = [&d.gift_image, &d.icon].into_iter().flatten().map(alamat).find(|u| !u.is_empty()).unwrap_or_default();
        if img.is_empty() {
            img = ada.img.clone();
        }
        let baru = Gift { name, coins: d.diamond_count as u64, img, live: true };
        if *ada != baru {
            *ada = baru;
            self.kotor = true;
        }
    }

    /// Catat stiker di satu pesan dan kembalikan alamat gambarnya, paling banyak lima.
    pub fn stiker_dari(&mut self, l: &[EmoteData]) -> Vec<String> {
        let mut out = vec![];
        for e in l.iter().filter_map(|e| e.emote.as_ref()).take(5) {
            let img = e.image.as_ref().map(alamat).unwrap_or_default();
            if !img.is_empty() {
                self.tambah_stiker(e.emote_id.clone(), img.clone());
                out.push(img);
            }
        }
        out
    }

    fn tambah_stiker(&mut self, id: String, img: String) {
        if id.is_empty() || img.is_empty() || self.stiker.iter().any(|s| s.0 == id) {
            return;
        }
        self.stiker.push_back((id, img));
        if self.stiker.len() > MAX_STIKER {
            self.stiker.pop_front();
        }
        self.kotor = true;
    }

    /// Gambar gift: menurut nomor, atau nama kalau nomornya tidak diketahui (simulator).
    pub fn gambar(&self, id: i64, name: &str, coins: u64) -> String {
        if let Some(g) = self.gifts.get(&id) {
            return g.img.clone();
        }
        let sama = || self.gifts.values().filter(|g| !g.img.is_empty() && g.name.eq_ignore_ascii_case(name));
        sama().find(|g| g.coins == coins).or_else(|| sama().next()).map(|g| g.img.clone()).unwrap_or_default()
    }

    pub fn json(&self) -> Value {
        json!({
            "gifts": self.gifts.iter().map(|(id, g)| json!({"id": id, "name": g.name, "coins": g.coins, "img": g.img, "live": g.live})).collect::<Vec<_>>(),
            "stiker": self.stiker.iter().map(|(id, img)| json!({"id": id, "img": img})).collect::<Vec<_>>(),
        })
    }

    /// Isi yang perlu disimpan, hanya kalau ada yang berubah.
    pub fn perubahan(&mut self) -> Option<Value> {
        std::mem::take(&mut self.kotor).then(|| self.json())
    }
}
