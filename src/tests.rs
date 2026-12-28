use crate::hub::{merge, Hub};
use crate::intake::{handle, has_bad_word, Ev, User};
use crate::live::clean_name;
use serde_json::{json, Value};
use std::sync::Arc;
use tokio::sync::{broadcast::Receiver, mpsc};

pub fn hub() -> (Arc<Hub>, Receiver<Arc<str>>) {
    std::env::set_var("KOMIDI_DIR", std::env::temp_dir().join(format!("komidi-uji-{}", std::process::id())));
    let (a, _) = mpsc::unbounded_channel();
    let (b, rx) = mpsc::channel(8);
    std::mem::forget(rx);
    let h = Hub::new(a, b);
    h.lock().cfg = crate::store::defaults();
    let r = h.tx.subscribe();
    (h, r)
}
pub fn u(i: &str) -> User {
    User { id: i.into(), name: format!("Nama {i}"), avatar: String::new() }
}
fn drain(r: &mut Receiver<Arc<str>>) -> Vec<Value> {
    std::iter::from_fn(|| r.try_recv().ok()).map(|m| serde_json::from_str(&m).unwrap()).collect()
}

#[test]
fn nama_akun_dibersihkan() {
    for s in ["akuncontoh", "@akuncontoh", " https://www.tiktok.com/@akuncontoh/live?x=1 "] {
        assert_eq!(clean_name(s), "akuncontoh");
    }
    assert_eq!(clean_name("a b&c"), "abc");
}

#[test]
fn setelan_digabung() {
    let mut a = json!({"x": {"y": 1, "z": 2}, "l": [1, 2]});
    merge(&mut a, &json!({"x": {"y": 9, "z": null}, "l": [3]}));
    assert_eq!(a, json!({"x": {"y": 9}, "l": [3]}));
}

#[test]
fn follow_dihitung_sekali_dan_gift_dijumlah() {
    let (h, mut r) = hub();
    handle(&h, u("1"), Ev::Follow, false);
    handle(&h, u("1"), Ev::Follow, false);
    for _ in 0..3 {
        handle(&h, u("1"), Ev::Gift { id: 0, name: "Rose".into(), count: 1, coins: 1 }, false);
    }
    let s = h.lock();
    assert_eq!((s.totals.follows, s.totals.gifts, s.totals.coins), (1, 3, 3));
    drop(s);
    assert_eq!(drain(&mut r).iter().filter(|m| m["type"] == "follow").count(), 1);
}

#[test]
fn aksi_gift_besar_dan_like_menabung() {
    let (h, mut r) = hub();
    h.lock().cfg["rules"] = json!([
        {"id": "a", "on": true, "when": {"type": "gift", "min": 99}, "do": [{"type": "confetti"}]},
        {"id": "b", "on": true, "when": {"type": "like", "min": 50}, "do": [{"type": "alert", "text": "{nama} 50 like"}]},
        {"id": "c", "on": false, "when": {"type": "chat", "text": "halo"}, "do": [{"type": "confetti"}]},
    ]);
    let fx = |r: &mut Receiver<Arc<str>>| drain(r).into_iter().filter(|m| m["t"] == "fx").count();
    handle(&h, u("1"), Ev::Gift { id: 0, name: "Doughnut".into(), count: 1, coins: 30 }, false);
    handle(&h, u("1"), Ev::Chat("halo".into()), false);
    assert_eq!(fx(&mut r), 0);
    handle(&h, u("1"), Ev::Gift { id: 0, name: "Paper Crane".into(), count: 1, coins: 99 }, false);
    assert_eq!(fx(&mut r), 1);
    handle(&h, u("1"), Ev::Like(30), false);
    handle(&h, u("2"), Ev::Like(30), false);
    assert_eq!(fx(&mut r), 0, "like dihitung per penonton");
    handle(&h, u("1"), Ev::Like(25), false);
    assert_eq!(fx(&mut r), 1);
}

#[test]
fn blokir_kata_kasar_dan_voting() {
    let (h, mut r) = hub();
    h.lock().cfg["blocked"] = json!([{"id": "9", "name": "x"}]);
    handle(&h, u("9"), Ev::Chat("halo".into()), false);
    assert!(drain(&mut r).is_empty());
    handle(&h, u("1"), Ev::Chat("GOBLOK".into()), false);
    assert_eq!(drain(&mut r)[0]["clean"], false);
    h.lock().tools.vote = Some(("Pilih".into(), vec!["Kopi".into(), "Teh".into()], Default::default(), true));
    for (who, t) in [("1", "1"), ("2", "teh"), ("1", "2"), ("3", "7"), ("4", "0")] {
        handle(&h, u(who), Ev::Chat(t.into()), false);
    }
    assert_eq!(h.snapshot()["vote"]["n"], json!([0, 2]), "ganti pilihan tidak menambah suara");
}

#[test]
fn gift_asli_tercatat_dan_gambarnya_sampai_ke_game() {
    use piratetok_live_rs::structs::proto::{gift_types::GiftDetails, types::{EmoteData, EmoteDetails, Image}};
    let (h, mut r) = hub();
    assert!(h.katalog().gifts.len() >= 80, "daftar bawaan terbaca");
    let img = |u: &str| Some(Image { url_list: vec!["https://jahat.example/a.png".into(), u.into()], ..Default::default() });
    let url = "https://p16-webcast.tiktokcdn.com/img/uji.png~tplv-obj.image";
    let d = GiftDetails { id: 999_001, gift_name: "Uji".into(), diamond_count: 5, gift_image: img(url), ..Default::default() };
    h.katalog().catat(&d);
    assert!(h.katalog().perubahan().is_some());
    h.katalog().catat(&d);
    assert!(h.katalog().perubahan().is_none(), "data yang sama tidak ditulis ulang");
    drain(&mut r);
    handle(&h, u("1"), Ev::Gift { id: 999_001, name: "Uji".into(), count: 2, coins: 10 }, false);
    handle(&h, u("1"), Ev::Gift { id: 0, name: "uji".into(), count: 1, coins: 5 }, true);
    let imgs = h.katalog().stiker_dari(&[EmoteData { emote: Some(EmoteDetails { emote_id: "s1".into(), image: img(url) }), ..Default::default() }]);
    handle(&h, u("1"), Ev::Sticker(imgs), false);
    handle(&h, u("1"), Ev::Sticker(vec![]), false);
    let ev: Vec<Value> = drain(&mut r).into_iter().filter(|m| m["t"] == "ev").collect();
    assert_eq!(ev.len(), 3);
    assert!(ev[0]["img"] == url && ev[1]["img"] == url && ev[2]["imgs"][0] == url);
}

#[test]
fn pesan_ulang_tidak_dihitung_dua_kali() {
    let mut s = crate::live::Seen::default();
    assert!(s.fresh(7) && !s.fresh(7) && s.fresh(8));
    assert!(s.fresh(0) && s.fresh(0));
    for i in 100..20_200 {
        assert!(s.fresh(i));
    }
    assert!(s.fresh(7), "nomor lama dilupakan supaya memori tidak membengkak");
}

#[test]
fn sesi_baru_bersih_dan_putus_sebentar_dilanjutkan() {
    let (h, _r) = hub();
    handle(&h, u("latihan"), Ev::Like(9), true);
    h.note(true, "Terhubung");
    assert_eq!(h.lock().totals.likes, 0, "angka latihan tidak ikut live");
    handle(&h, u("1"), Ev::Like(5), false);
    let mulai = h.lock().started;
    h.note(false, "Putus");
    h.note(true, "Terhubung");
    let kini = { let s = h.lock(); (s.totals.likes, s.started) };
    assert_eq!(kini, (5, mulai));
    h.note(false, "Putus");
    h.lock().ended = 1;
    h.note(true, "Terhubung");
    assert_eq!(h.lock().totals.likes, 0);
}

#[test]
fn setelan_serentak_tersimpan_yang_terakhir() {
    let (h, _r) = hub();
    std::thread::scope(|s| {
        for t in 0..8 {
            let h = &h;
            s.spawn(move || (0..20).for_each(|i| h.set_cfg(&json!({"opts": {format!("k{t}"): i}}))));
        }
    });
    let berkas: Value = serde_json::from_str(&std::fs::read_to_string(crate::store::dir().join("setelan.json")).unwrap()).unwrap();
    for t in 0..8 {
        assert_eq!(berkas["opts"][format!("k{t}")], 19);
    }
}

#[test]
fn setelan_lama_disalin() {
    let d = std::env::temp_dir().join(format!("komidi-salin-{}", std::process::id()));
    std::fs::create_dir_all(d.join("a/sesi")).unwrap();
    std::fs::write(d.join("a/sesi/1.json"), "{}").unwrap();
    crate::store::salin(&d.join("a"), &d.join("b"));
    assert!(d.join("b/sesi/1.json").exists() && d.join("a/sesi/1.json").exists());
    let _ = std::fs::remove_dir_all(d);
}

#[test]
fn penonton_tiruan_mati_saat_live() {
    let (h, _r) = hub();
    h.lock().bots = Some(5);
    h.note(true, "Terhubung");
    assert!(h.lock().bots.is_none());
}

#[test]
fn kata_terlarang_yang_disamarkan_tersaring() {
    let cfg = json!({"words": ["goblok", "anjing", "tai"]});
    for s in ["goblok", "dasar GOBLOK!", "g0bl0k", "g.o.b.l.o.k", "g o b l o k kamu", "goblooook", "4nj1ng", "kamu a n j i n g"] {
        assert!(has_bad_word(&cfg, s), "{s}");
    }
    for s in ["halo semua", "gas", "a", "1", "c4", "anggota baru", "7 8 9", "blok a", "t 4 1", "ganjil", "selamat pagi"] {
        assert!(!has_bad_word(&cfg, s), "{s}");
    }
}
