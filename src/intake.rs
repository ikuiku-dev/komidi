//! Pintu masuk semua kejadian live: saring, hitung, jalankan aksi, lalu teruskan ke game.
use crate::hub::{clip, Hub, State};
use serde_json::{json, Value};
use std::time::{Duration, Instant};

#[derive(Clone, Default)]
pub struct User {
    pub id: String,
    pub name: String,
    pub avatar: String,
}

pub enum Ev {
    Chat(String),
    Like(u64),
    /// `id` nol berarti dicari menurut nama.
    Gift { id: i64, name: String, count: u64, coins: u64 },
    /// Alamat gambar stiker.
    Sticker(Vec<String>),
    Follow,
    Share,
    Join,
}

/// Bentuk dasar sebuah kata: angka dan simbol pengganti huruf dikembalikan, tanda baca dibuang, huruf berulang dirapatkan.
fn dasar(kata: &str) -> String {
    let mut out = String::new();
    for c in kata.to_lowercase().chars() {
        let c = match c { '0' => 'o', '1' | '!' => 'i', '3' => 'e', '4' | '@' => 'a', '5' | '$' => 's', '7' => 't', c => c };
        if c.is_alphanumeric() && !out.ends_with(c) {
            out.push(c);
        }
    }
    out
}

/// Kata terlarang, termasuk yang disamarkan: "g0bl0k", "g.o.b.l.o.k", "g o b l o k", "gobloook".
pub fn has_bad_word(cfg: &Value, text: &str) -> bool {
    let words: Vec<String> = cfg["words"].as_array().into_iter().flatten().filter_map(Value::as_str).map(|w| w.trim().to_lowercase()).filter(|w| !w.is_empty()).collect();
    let t = text.to_lowercase();
    if words.iter().any(|w| t.contains(w)) {
        return true;
    }
    // Setiap kata diperiksa sendiri; huruf yang dieja satu per satu disatukan dulu.
    let (mut bagian, mut eja) = (vec![], String::new());
    for k in t.split_whitespace() {
        if k.chars().filter(|c| c.is_alphanumeric()).count() == 1 {
            eja.push_str(k);
        } else {
            bagian.push(dasar(&std::mem::take(&mut eja)));
            bagian.push(dasar(k));
        }
    }
    bagian.push(dasar(&eja));
    // Kata pendek tidak ikut, supaya tulisan biasa tidak salah tersaring.
    words.iter().map(|w| dasar(w)).filter(|w| w.chars().count() >= 4).any(|w| bagian.iter().any(|b| b.contains(&w)))
}

pub fn handle(hub: &Hub, u: User, ev: Ev, sim: bool) {
    if u.id.is_empty() {
        return;
    }
    let mut guard = hub.lock();
    let s: &mut State = &mut guard;
    if s.cfg["blocked"].as_array().is_some_and(|b| b.iter().any(|x| x["id"] == u.id.as_str())) {
        return;
    }
    let mut name = clip(&u.name, 24);
    if name.is_empty() || has_bad_word(&s.cfg, &name) {
        name = "Penonton".into();
    }
    let user = json!({"id": u.id, "name": name, "avatar": u.avatar});
    if s.people.len() > 50_000 {
        s.people.retain(|_, p| p.coins > 0 || p.points > 0 || p.likes > 50);
        if s.people.len() > 45_000 {
            s.people.retain(|_, p| p.coins > 0 || p.points > 200);
        }
    }
    if s.like_bank.len() > 100_000 {
        s.like_bank.clear();
    }
    let p = s.people.entry(u.id.clone()).or_default();
    p.name = name.clone();
    if !u.avatar.is_empty() {
        p.avatar = u.avatar.clone();
    }
    let mut trig = (0u64, String::new(), 1u64); // (nilai, teks/gift huruf kecil, jumlah)
    let mut pic = String::new(); // gambar gift
    let mut raw = String::new(); // tulisan asli untuk ditampilkan
    let (kind, msg) = match ev {
        Ev::Chat(text) => {
            let text = clip(&text, 120);
            if text.is_empty() {
                return;
            }
            s.totals.chats += 1;
            tool_chat(s, &u.id, &name, &u.avatar, &text);
            let clean = !has_bad_word(&s.cfg, &text);
            if clean {
                if s.cfg["tts"]["chat"].as_bool() == Some(true) && text.chars().count() > 3 {
                    let max = s.cfg["tts"]["max"].as_u64().unwrap_or(90) as usize;
                    hub.ucap(format!("{name}: {}", clip(&text, max)));
                }
                hub.log(s, "chat", format!("{name}: {text}"));
            }
            trig.1 = text.to_lowercase();
            raw = if clean { text.clone() } else { String::new() };
            ("chat", json!({"t": "ev", "type": "chat", "user": user, "text": text, "clean": clean}))
        }
        Ev::Like(n) => {
            let n = n.clamp(1, 1000);
            s.totals.likes += n;
            p.likes += n;
            trig.0 = n;
            ("like", json!({"t": "ev", "type": "like", "user": user, "count": n}))
        }
        Ev::Sticker(imgs) => {
            if imgs.is_empty() {
                return;
            }
            hub.log(s, "chat", format!("{name} mengirim stiker"));
            ("sticker", json!({"t": "ev", "type": "sticker", "user": user, "imgs": imgs}))
        }
        Ev::Gift { id, name: gift, count, coins } => {
            pic = hub.katalog().gambar(id, &gift, coins / count.max(1));
            s.totals.gifts += count;
            s.totals.coins += coins;
            p.coins += coins;
            hub.log(s, "gift", format!("{name} mengirim {gift} x{count} ({coins} koin)"));
            trig = (coins, gift.to_lowercase(), count);
            raw = gift.clone();
            ("gift", json!({"t": "ev", "type": "gift", "user": user, "gift": gift, "count": count, "coins": coins, "img": pic}))
        }
        Ev::Follow => {
            if !s.followed.insert(u.id.clone()) {
                return; // follow-unfollow berulang hanya dihitung sekali
            }
            s.totals.follows += 1;
            hub.log(s, "follow", format!("{name} mulai mengikuti"));
            ("follow", json!({"t": "ev", "type": "follow", "user": user}))
        }
        Ev::Share => {
            s.totals.shares += 1;
            ("share", json!({"t": "ev", "type": "share", "user": user}))
        }
        Ev::Join => ("join", json!({"t": "ev", "type": "join", "user": user})),
    };
    let fired = rules(s, kind, &u.id, &trig);
    drop(guard);
    let mut msg = msg;
    msg["sim"] = sim.into();
    hub.send(msg);
    let fill = |t: &str| {
        t.replace("{nama}", &name).replace("{gift}", &raw).replace("{jumlah}", &trig.2.to_string())
            .replace("{koin}", &trig.0.to_string()).replace("{komentar}", &raw)
    };
    let mut user = user;
    if !pic.is_empty() {
        user["img"] = pic.into();
    }
    for a in fired {
        run_action(hub, &a, &user, &fill);
    }
    hub.touch();
}

/// Aksi yang syaratnya terpenuhi oleh kejadian ini.
pub fn rules(s: &mut State, kind: &str, uid: &str, (value, text, _): &(u64, String, u64)) -> Vec<Value> {
    let mut out = vec![];
    let rules = s.cfg["rules"].as_array().cloned().unwrap_or_default();
    for r in rules {
        let w = &r["when"];
        if r["on"].as_bool() != Some(true) || w["type"] != kind {
            continue;
        }
        let id = r["id"].as_str().unwrap_or("").to_string();
        let min = w["min"].as_u64().unwrap_or(1).max(1);
        let want = w["text"].as_str().unwrap_or("").trim().to_lowercase();
        let hit = match kind {
            "gift" => *value >= min && (want.is_empty() || *text == want),
            "chat" => !want.is_empty() && text.split_whitespace().any(|t| t == want) || (!want.is_empty() && *text == want),
            "like" => {
                let bank = s.like_bank.entry(format!("{id}|{uid}")).or_default();
                *bank += value;
                let ok = *bank >= min;
                if ok {
                    *bank %= min;
                }
                ok
            }
            _ => true,
        };
        if !hit {
            continue;
        }
        let cool = r["cool"].as_u64().unwrap_or(0);
        if cool > 0 {
            if s.cooldown.get(&id).is_some_and(|t| t.elapsed() < Duration::from_secs(cool)) {
                continue;
            }
            s.cooldown.insert(id, Instant::now());
        }
        let nama = clip(r["name"].as_str().unwrap_or(""), 60);
        crate::catatan::info("aksi", &format!("Aksi dijalankan: {}", if nama.is_empty() { kind } else { &nama }));
        out.extend(r["do"].as_array().cloned().unwrap_or_default());
    }
    out
}

pub fn run_action(hub: &Hub, a: &Value, user: &Value, fill: &dyn Fn(&str) -> String) {
    let text = clip(&fill(a["text"].as_str().unwrap_or("")), 160);
    match a["type"].as_str().unwrap_or("") {
        "speak" if !text.is_empty() => hub.ucap(text),
        "alert" if !text.is_empty() => hub.send(json!({"t": "fx", "kind": "alert", "text": text, "user": user})),
        "sound" => hub.send(json!({"t": "fx", "kind": "sound", "name": a["name"]})),
        "confetti" => hub.send(json!({"t": "fx", "kind": "confetti"})),
        "play" => hub.play(a["game"].as_str().unwrap_or("")),
        "timer" => hub.timer_add(a["sec"].as_i64().unwrap_or(0).clamp(-86_400, 86_400)),
        _ => {}
    }
}

/// Voting dan undian membaca chat yang sama dengan game.
fn tool_chat(s: &mut State, id: &str, name: &str, avatar: &str, text: &str) {
    let t = text.trim().to_lowercase();
    if let Some((_, opts, votes, true)) = s.tools.vote.as_mut() {
        let pick = t.parse::<usize>().ok().and_then(|n| n.checked_sub(1)).or_else(|| opts.iter().position(|o| o.to_lowercase() == t));
        if let Some(i) = pick.filter(|i| *i < opts.len()) {
            votes.insert(id.into(), i);
        }
    }
    if let Some((key, entries, None, true)) = s.tools.giveaway.as_mut() {
        if t == key.to_lowercase() && entries.len() < 20_000 && !entries.iter().any(|e| e.0 == id) {
            entries.push((id.into(), name.into(), avatar.into()));
        }
    }
}
