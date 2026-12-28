//! Pusat data: setelan, keadaan live, dan siaran pesan ke semua halaman.
use crate::{catatan, store};
use rand::RngExt;
use serde_json::{json, Map, Value};
use std::collections::{HashMap, HashSet, VecDeque};
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::sync::{Arc, Mutex, MutexGuard};
use std::time::{Instant, SystemTime, UNIX_EPOCH};
use tokio::sync::{broadcast, mpsc};

pub fn now_ms() -> u64 {
    SystemTime::now().duration_since(UNIX_EPOCH).map_or(0, |d| d.as_millis() as u64)
}

#[derive(Clone, Default)]
pub struct Person {
    pub name: String,
    pub avatar: String,
    pub coins: u64,
    pub likes: u64,
    pub points: i64,
}

#[derive(Default)]
pub struct Totals {
    pub chats: u64,
    pub likes: u64,
    pub gifts: u64,
    pub coins: u64,
    pub follows: u64,
    pub shares: u64,
    pub viewers: u64,
    pub peak: u64,
}

#[derive(Default)]
pub struct Tools {
    pub vote: Option<(String, Vec<String>, HashMap<String, usize>, bool)>,
    pub giveaway: Option<(String, Vec<(String, String, String)>, Option<usize>, bool)>,
    pub wheel: Option<(Vec<String>, usize, u64)>,
    pub win: i64,
    pub lose: i64,
    /// Waktu habis subathon (ms), atau sisa waktu saat dijeda.
    pub timer: (u64, bool),
}

pub struct State {
    pub cfg: Value,
    pub live: bool,
    pub note: String,
    pub started: u64,
    /// Kapan sambungan terakhir putus dan akun siapa, supaya sambung ulang meneruskan sesi yang sama.
    pub ended: u64,
    pub akun: String,
    pub totals: Totals,
    pub people: HashMap<String, Person>,
    pub followed: HashSet<String>,
    pub tools: Tools,
    pub log: VecDeque<Value>,
    pub hints: Vec<String>,
    pub bots: Option<u64>,
    pub game_since: Instant,
    pub cooldown: HashMap<String, Instant>,
    pub like_bank: HashMap<String, u64>,
}

/// Perintah untuk jendela TikTok.
pub enum Page {
    Open(String),
    /// true: tampilkan jendelanya selagi memuat, supaya cepat tersambung lagi.
    Reload(bool),
    Show,
    Close,
    Theme(String),
    /// Data sudah masuk (atau terlalu lama): sembunyikan jendela yang tadi ditampilkan otomatis.
    Tuck,
}

pub type PageFn = Box<dyn Fn(Page) + Send + Sync>;

pub struct Hub {
    pub pager: std::sync::OnceLock<PageFn>,
    pub st: Mutex<State>,
    pub tx: broadcast::Sender<Arc<str>>,
    pub token: String,
    pub dirty: AtomicBool,
    pub games: AtomicU64,
    pub primary: AtomicU64,
    pub live_cmd: mpsc::UnboundedSender<Option<String>>,
    pub speak: mpsc::Sender<String>,
    pub clips: Mutex<VecDeque<(u64, Vec<u8>)>>,
    saving: Mutex<()>,
    pub gift: Mutex<crate::gift::Katalog>,
}

/// Putus lebih singkat dari ini dianggap live yang sama.
const LANJUT_MS: u64 = 30 * 60 * 1000;

pub fn merge(into: &mut Value, patch: &Value) {
    match (into, patch) {
        (Value::Object(a), Value::Object(b)) => {
            for (k, v) in b {
                if v.is_null() {
                    a.remove(k);
                } else {
                    merge(a.entry(k.clone()).or_insert(Value::Null), v);
                }
            }
        }
        (a, b) => *a = b.clone(),
    }
}

/// Nama setelan yang diubah, tanpa isinya. Pergantian game punya catatan sendiri.
fn nama_setelan(patch: &Value) -> Vec<String> {
    patch.as_object().into_iter().flatten().filter(|(k, _)| *k != "game").flat_map(|(k, v)| match v.as_object() {
        Some(o) => o.keys().map(|d| format!("{k}.{d}")).collect(),
        None => vec![k.clone()],
    }).map(|s| clip(&s, 40)).take(8).collect()
}

pub fn clip(s: &str, n: usize) -> String {
    s.chars().filter(|c| !c.is_control()).take(n).collect::<String>().trim().to_string()
}

impl State {
    fn wipe(&mut self) {
        self.totals = Totals::default();
        self.people.clear();
        self.followed.clear();
        self.like_bank.clear();
        self.cooldown.clear();
    }
}

impl Hub {
    pub fn new(live_cmd: mpsc::UnboundedSender<Option<String>>, speak: mpsc::Sender<String>) -> Arc<Self> {
        let mut rng = rand::rng();
        let token: String = (0..32).map(|_| char::from_digit(rng.random_range(0..16), 16).unwrap()).collect();
        Arc::new(Self {
            pager: std::sync::OnceLock::new(),
            st: Mutex::new(State {
                cfg: store::load(),
                live: false,
                note: "Belum terhubung".into(),
                started: 0,
                ended: 0,
                akun: String::new(),
                totals: Totals::default(),
                people: HashMap::new(),
                followed: HashSet::new(),
                tools: Tools::default(),
                log: VecDeque::new(),
                hints: vec![],
                bots: None,
                game_since: Instant::now(),
                cooldown: HashMap::new(),
                like_bank: HashMap::new(),
            }),
            tx: broadcast::channel(2048).0,
            token,
            dirty: AtomicBool::new(true),
            games: AtomicU64::new(0),
            primary: AtomicU64::new(0),
            live_cmd,
            speak,
            clips: Mutex::new(VecDeque::new()),
            saving: Mutex::new(()),
            gift: Mutex::new(crate::gift::Katalog::load(&crate::server::teks("data/gift.json"))),
        })
    }

    pub fn lock(&self) -> MutexGuard<'_, State> {
        self.st.lock().unwrap_or_else(|e| e.into_inner())
    }

    /// false bila berjalan tanpa jendela (mode --server).
    pub fn page(&self, p: Page) -> bool {
        self.pager.get().map(|f| f(p)).is_some()
    }

    pub fn send(&self, v: Value) {
        let _ = self.tx.send(v.to_string().into());
    }

    /// Masukkan teks ke antrean pembaca suara.
    pub fn ucap(&self, teks: String) {
        if let Err(mpsc::error::TrySendError::Full(_)) = self.speak.try_send(teks) {
            catatan::awas("suara", "Antrean pembaca suara penuh, sebagian teks dilewati");
        }
    }

    pub fn touch(&self) {
        self.dirty.store(true, Ordering::Relaxed);
    }

    pub fn log(&self, s: &mut State, kind: &str, text: String) {
        s.log.push_back(json!({"at": now_ms(), "kind": kind, "text": text}));
        if s.log.len() > 300 {
            s.log.pop_front();
        }
        self.touch();
    }

    pub fn note(&self, live: bool, note: &str) {
        let mut s = self.lock();
        let changed = s.live != live || s.note != note;
        if live && !s.live {
            s.bots = None; // penonton tiruan tidak boleh bercampur dengan live sungguhan
            let akun = s.cfg["username"].as_str().unwrap_or("").to_string();
            let lanjut = s.started > 0 && s.akun == akun && now_ms().saturating_sub(s.ended) < LANJUT_MS;
            if !lanjut {
                // Live baru: angka latihan atau live kemarin tidak ikut terhitung.
                s.wipe();
                s.started = now_ms();
                s.akun = akun;
                self.send(json!({"t": "cmd", "cmd": "reset"}));
            }
        } else if !live && s.live {
            s.ended = now_ms();
        }
        s.live = live;
        s.note = note.into();
        if changed {
            self.log(&mut s, "sistem", note.into());
            let awas = ["TikTok sedang", "Data live berhenti", "Belum ada data", "Sambungan live hanya"].iter().any(|a| note.starts_with(a));
            if awas { catatan::awas("siaran", note) } else { catatan::info("siaran", note) }
        }
        // Dikirim selagi terkunci, supaya urutan pesan sama dengan urutan perubahan.
        self.send(json!({"t": "status", "live": live, "note": note}));
    }

    pub fn set_cfg(&self, patch: &Value) {
        let mut s = self.lock();
        let before = s.cfg["game"].clone();
        merge(&mut s.cfg, patch);
        if s.cfg["game"] != before {
            s.game_since = Instant::now();
            s.hints.clear();
            catatan::info("game", &format!("Game diganti: {}", s.cfg["game"].as_str().unwrap_or("")));
        }
        let ubah = nama_setelan(patch);
        if !ubah.is_empty() {
            catatan::info("setelan", &format!("Setelan diubah: {}", ubah.join(", ")));
        }
        self.send(json!({"t": "cfg", "cfg": s.cfg}));
        drop(s);
        if let Some(t) = patch["app"]["tema"].as_str() {
            self.page(Page::Theme(t.into()));
        }
        // Satu penulis berkas pada satu waktu, dan yang ditulis selalu setelan terbaru.
        let _satu = self.saving.lock().unwrap_or_else(|e| e.into_inner());
        let cfg = self.lock().cfg.clone();
        store::save(&cfg);
        self.touch();
    }

    pub fn katalog(&self) -> std::sync::MutexGuard<'_, crate::gift::Katalog> {
        self.gift.lock().unwrap_or_else(|e| e.into_inner())
    }

    pub fn simpan_gift(&self) {
        if let Some(v) = self.katalog().perubahan() {
            store::save_gift(&v);
        }
    }

    pub fn play(&self, game: &str) {
        let ok = !game.is_empty() && game.len() < 40 && game.chars().all(|c| c.is_ascii_alphanumeric() || c == '-');
        if ok {
            self.set_cfg(&json!({ "game": game }));
        }
    }

    pub fn snapshot(&self) -> Value {
        let s = self.lock();
        let top = |key: fn(&Person) -> i64| -> Vec<Value> {
            let mut v: Vec<_> = s.people.iter().filter(|(_, p)| key(p) > 0).collect();
            v.sort_by(|a, b| key(b.1).cmp(&key(a.1)).then_with(|| a.0.cmp(b.0)));
            v.iter().take(10).map(|(id, p)| json!({"id": id, "name": p.name, "avatar": p.avatar, "n": key(p)})).collect()
        };
        let t = &s.totals;
        let vote = s.tools.vote.as_ref().map(|(q, o, v, open)| {
            let mut n = vec![0u64; o.len()];
            v.values().for_each(|i| n[*i] += 1);
            json!({"q": q, "opts": o, "n": n, "open": open})
        });
        let give = s.tools.giveaway.as_ref().map(|(k, e, w, open)| {
            json!({"key": k, "count": e.len(), "open": open,
                "names": e.iter().rev().take(24).map(|x| json!({"name": x.1, "avatar": x.2})).collect::<Vec<_>>(),
                "winner": w.and_then(|i| e.get(i)).map(|x| json!({"name": x.1, "avatar": x.2}))})
        });
        json!({
            "t": "state", "live": s.live, "note": s.note, "started": s.started, "now": now_ms(), "people": s.people.len(),
            "totals": {"chats": t.chats, "likes": t.likes, "gifts": t.gifts, "coins": t.coins, "follows": t.follows, "shares": t.shares, "viewers": t.viewers, "peak": t.peak},
            "gifters": top(|p| p.coins as i64), "likers": top(|p| p.likes as i64), "players": top(|p| p.points),
            "vote": vote, "giveaway": give, "win": s.tools.win, "lose": s.tools.lose,
            "wheel": s.tools.wheel.as_ref().map(|(o, i, at)| json!({"opts": o, "i": i, "at": at})),
            "timer": {"at": s.tools.timer.0, "run": s.tools.timer.1},
            "bots": s.bots, "screens": self.games.load(Ordering::Relaxed),
            "log": s.log.iter().rev().take(80).collect::<Vec<_>>(),
        })
    }

    pub fn timer_add(&self, secs: i64) {
        let mut s = self.lock();
        let now = now_ms();
        let (at, run) = s.tools.timer;
        s.tools.timer.0 = if run { at.max(now) } else { at }.saturating_add_signed(secs * 1000);
        drop(s);
        self.touch();
    }

    /// Hapus catatan sesi, setelan tetap.
    pub fn reset(&self) {
        let mut s = self.lock();
        s.wipe();
        s.log.clear();
        s.started = if s.live { now_ms() } else { 0 };
        catatan::info("siaran", "Sesi baru dimulai, hitungan kembali ke nol");
        self.send(json!({"t": "cmd", "cmd": "reset"}));
        self.touch();
    }

    pub fn summary(&self) -> Option<Value> {
        let s = self.lock();
        if s.started == 0 || s.totals.chats + s.totals.likes + s.totals.gifts == 0 {
            return None;
        }
        let mut m = Map::new();
        m.insert("mulai".into(), s.started.into());
        m.insert("selesai".into(), now_ms().into());
        m.insert("akun".into(), if s.akun.is_empty() { s.cfg["username"].clone() } else { s.akun.clone().into() });
        drop(s);
        let snap = self.snapshot();
        for k in ["totals", "gifters", "likers", "players", "people"] {
            m.insert(k.into(), snap[k].clone());
        }
        Some(Value::Object(m))
    }
}
