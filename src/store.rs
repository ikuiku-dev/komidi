//! Setelan dan riwayat sesi di ~/Library/Application Support/Komidi.
use crate::{catatan, hub::merge};
use serde_json::{json, Value};
use std::{fs, path::{Path, PathBuf}};

pub fn dir() -> PathBuf {
    let d = std::env::var_os("KOMIDI_DIR").map(PathBuf::from).unwrap_or_else(|| {
        PathBuf::from(std::env::var_os("HOME").unwrap_or_default()).join("Library/Application Support/Komidi")
    });
    static PINDAH: std::sync::Once = std::sync::Once::new();
    PINDAH.call_once(|| {
        // Setelan dari nama lama (Riuh) disalin sekali; folder lama tidak disentuh.
        let lama = d.with_file_name("Riuh");
        if std::env::var_os("KOMIDI_DIR").is_none() && !d.exists() && lama.is_dir() {
            salin(&lama, &d);
        }
    });
    let _ = fs::create_dir_all(d.join("suara"));
    let _ = fs::create_dir_all(d.join("sesi"));
    d
}

pub fn salin(dari: &Path, ke: &Path) {
    let _ = fs::create_dir_all(ke);
    for e in fs::read_dir(dari).into_iter().flatten().flatten() {
        let (p, t) = (e.path(), ke.join(e.file_name()));
        match e.file_type() {
            Ok(k) if k.is_dir() => salin(&p, &t),
            Ok(k) if k.is_file() => drop(fs::copy(&p, &t)),
            _ => {}
        }
    }
}

/// Tulis ke berkas sementara lalu ganti nama, supaya berkas tidak pernah setengah jadi.
fn tulis(path: &Path, isi: &str) {
    let tmp = path.with_extension("tmp");
    if let Err(e) = fs::write(&tmp, isi).and_then(|()| fs::rename(&tmp, path)) {
        let nama = path.file_name().unwrap_or_default().to_string_lossy();
        catatan::galat("berkas", &format!("Gagal menyimpan {nama}: {e}"));
    }
}

pub fn load_gift() -> Value {
    fs::read_to_string(dir().join("gift.json")).ok().and_then(|s| serde_json::from_str(&s).ok()).unwrap_or_default()
}

pub fn save_gift(v: &Value) {
    tulis(&dir().join("gift.json"), &v.to_string());
}

pub fn defaults() -> Value {
    json!({
        "username": "", "game": "kereta", "chat": 41, "top": 5, "music": 0.35, "sfx": 0.8, "board": true, "npc": true, "info": true, "infogift": "jarang", "glow": true, "stiker": true,
        "app": {"tema": "system", "aksen": "merah", "huruf": "normal", "bahasa": "id", "kabar": true, "dilihat": ""},
        "tts": {"chat": false, "voice": "Damayanti", "rate": 185, "max": 90},
        "playlist": {"on": false, "minutes": 10, "games": []},
        "fav": [], "opts": {}, "blocked": [],
        "words": ["anjing", "bangsat", "kontol", "memek", "ngentot", "goblok", "tolol"],
        "goal": {"title": "Target like", "kind": "likes", "target": 5000},
        "rules": [
            {"id": "contoh-follow", "name": "Sambut follower baru", "on": true, "when": {"type": "follow"}, "cool": 0,
             "do": [{"type": "alert", "text": "{nama} bergabung!"}, {"type": "sound", "name": "ding"}]},
            {"id": "contoh-gift", "name": "Terima kasih untuk gift", "on": true, "when": {"type": "gift", "min": 10}, "cool": 0,
             "do": [{"type": "alert", "text": "Terima kasih {nama}, {gift} x{jumlah}"}, {"type": "sound", "name": "chime"}]},
            {"id": "contoh-besar", "name": "Gift 99 koin ke atas", "on": true, "when": {"type": "gift", "min": 99}, "cool": 0,
             "do": [{"type": "confetti"}, {"type": "speak", "text": "Terima kasih {nama}!"}]}
        ]
    })
}

pub fn load() -> Value {
    let mut cfg = defaults();
    let path = dir().join("setelan.json");
    if let Ok(raw) = fs::read_to_string(&path) {
        match serde_json::from_str::<Value>(&raw) {
            Ok(v) if v.is_object() => merge(&mut cfg, &v), // setelan lama tanpa "dilihat" berarti baru saja diperbarui
            _ => {
                catatan::awas("berkas", "Setelan rusak, memakai setelan awal. Berkas lama disimpan sebagai setelan.rusak.json");
                let _ = fs::rename(&path, path.with_extension("rusak.json")); // jangan timpa berkas yang rusak
            }
        }
    } else {
        cfg["app"]["dilihat"] = env!("CARGO_PKG_VERSION").into(); // pemasangan pertama: tidak perlu tur pembaruan
    }
    cfg
}

pub fn save(cfg: &Value) {
    if let Ok(raw) = serde_json::to_string_pretty(cfg) {
        tulis(&dir().join("setelan.json"), &raw);
    }
}

pub fn save_session(v: &Value) {
    let at = v["mulai"].as_u64().unwrap_or(0);
    tulis(&dir().join("sesi").join(format!("{at}.json")), &v.to_string());
}

pub fn sessions() -> Vec<Value> {
    let mut files: Vec<_> = fs::read_dir(dir().join("sesi")).into_iter().flatten().flatten().map(|e| e.path()).filter(|p| p.extension().is_some_and(|x| x == "json")).collect();
    files.sort();
    files.iter().rev().take(60).filter_map(|p| serde_json::from_str(&fs::read_to_string(p).ok()?).ok()).collect()
}

pub fn safe_sound(name: &str) -> Option<PathBuf> {
    let ok = !name.starts_with('.')
        && name.len() < 80
        && name.chars().all(|c| c.is_alphanumeric() || " ._-".contains(c))
        && [".mp3", ".wav", ".m4a", ".ogg"].iter().any(|e| name.to_lowercase().ends_with(e));
    ok.then(|| dir().join("suara").join(name))
}

pub fn sounds() -> Vec<String> {
    let mut v: Vec<String> = fs::read_dir(dir().join("suara")).into_iter().flatten().flatten()
        .filter_map(|e| e.file_name().into_string().ok()).filter(|n| safe_sound(n).is_some()).collect();
    v.sort();
    v
}
