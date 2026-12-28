//! Server lokal (127.0.0.1): halaman game, overlay, panel kontrol, dan WebSocket.
use crate::catatan;
use crate::hub::{clip, now_ms, Hub};
use crate::intake::{handle, run_action, Ev};
use crate::{live, sim, speech, store};
use axum::body::Bytes;
use axum::extract::ws::{Message, WebSocket, WebSocketUpgrade};
use axum::extract::{DefaultBodyLimit, Path, Query, Request, State};
use axum::http::{header, HeaderMap, StatusCode, Uri};
use axum::middleware::{self, Next};
use axum::response::{IntoResponse, Redirect, Response};
use axum::routing::{get, post};
use axum::{Json, Router};
use futures_util::{SinkExt, StreamExt};
use rand::RngExt;
use rust_embed::RustEmbed;
use serde_json::{json, Value};
use std::collections::HashMap;
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::{Arc, LazyLock, Mutex};
use axum::http::Method;
use std::time::Duration;

#[derive(RustEmbed)]
#[folder = "web/"]
struct Web;

pub const PORT: u16 = 8790;

/// Isi berkas teks bawaan.
pub fn teks(p: &str) -> String {
    Web::get(p).map(|f| String::from_utf8_lossy(&f.data).into_owned()).unwrap_or_default()
}

type Hs = State<Arc<Hub>>;
type Cache = Mutex<HashMap<String, (String, Bytes)>>;
static AVATARS: LazyLock<Cache> = LazyLock::new(Default::default);
static HTTP: LazyLock<reqwest::Client> = LazyLock::new(|| {
    reqwest::Client::builder().timeout(Duration::from_secs(8)).redirect(reqwest::redirect::Policy::none()).build().unwrap_or_default()
});
static NEXT: AtomicU64 = AtomicU64::new(1);

fn is_local(host: &str) -> bool {
    let h = host.trim_start_matches("http://").trim_start_matches("https://");
    matches!(h.split(':').next(), Some("127.0.0.1" | "localhost"))
}

/// Halaman tampilan yang boleh diperiksa dari mana saja: isinya sama untuk semua orang, tanpa data atau perintah.
fn is_view(m: &Method, path: &str) -> bool {
    [Method::GET, Method::HEAD, Method::OPTIONS].contains(m)
        && (path == "/" || path == "/main" || path == "/index.html" || path.strip_prefix("/overlay/").is_some_and(|p| p.ends_with(".html")))
}

/// Tolak halaman web lain yang mencoba memakai server ini lewat browser.
async fn guard(q: Request, next: Next) -> Response {
    let view = is_view(q.method(), q.uri().path());
    let options = q.method() == Method::OPTIONS;
    let ok = {
        let h = q.headers();
        let get = |k: header::HeaderName| h.get(k).and_then(|v| v.to_str().ok());
        get(header::HOST).is_none_or(is_local) && (view || get(header::ORIGIN).is_none_or(is_local))
    };
    if !ok {
        return StatusCode::FORBIDDEN.into_response();
    }
    let mut r = if view && options { StatusCode::NO_CONTENT.into_response() } else { next.run(q).await };
    if view {
        // LIVE Studio membuka link lewat XHR sebelum menerimanya
        r.headers_mut().insert(header::ACCESS_CONTROL_ALLOW_ORIGIN, header::HeaderValue::from_static("*"));
        r.headers_mut().insert("access-control-allow-private-network", header::HeaderValue::from_static("true"));
    }
    r.headers_mut().insert(header::X_CONTENT_TYPE_OPTIONS, header::HeaderValue::from_static("nosniff"));
    r
}

async fn asset(uri: Uri) -> Response {
    let mut p = uri.path().trim_start_matches('/').to_string();
    if p.is_empty() {
        return Redirect::temporary("/index.html").into_response();
    }
    if p == "main" || p == "index.html" {
        p = "games/index.html".into();
    } else if p == "app" {
        p = "app/index.html".into();
    } else if p.starts_with("overlay/") && (p.ends_with(".html") || !p.contains('.')) {
        p = "overlay/index.html".into();
    }
    match Web::get(&p) {
        Some(f) => {
            let mime = mime_guess::from_path(&p).first_or_octet_stream();
            ([(header::CONTENT_TYPE, mime.as_ref().to_string()), (header::CACHE_CONTROL, "no-cache".into())], f.data.into_owned()).into_response()
        }
        None => (StatusCode::NOT_FOUND, "Halaman tidak ada").into_response(),
    }
}

pub fn allowed_avatar(u: &str) -> bool {
    let Ok(u) = reqwest::Url::parse(u) else { return false };
    let host = u.host_str().unwrap_or("").to_lowercase();
    let parts: Vec<&str> = host.rsplitn(3, '.').collect();
    let base = parts.get(1).copied().unwrap_or("");
    u.scheme() == "https" && u.port().is_none() && parts.first() == Some(&"com")
        && (["ttwstatic", "byteoversea", "ibyteimg", "muscdn", "tiktokcdn"].contains(&base) || base.starts_with("tiktokcdn-"))
}

async fn avatar(Query(q): Query<HashMap<String, String>>) -> Response {
    let Some(u) = q.get("u").filter(|u| allowed_avatar(u)) else { return StatusCode::BAD_REQUEST.into_response() };
    let hit = AVATARS.lock().unwrap_or_else(|e| e.into_inner()).get(u).cloned();
    let (mime, body) = match hit {
        Some(h) => h,
        None => {
            let gagal = || {
                catatan::awas("gambar", "Gambar dari TikTok gagal dimuat");
                StatusCode::BAD_GATEWAY.into_response()
            };
            let Ok(r) = HTTP.get(u).send().await else { return gagal() };
            let mime = r.headers().get(header::CONTENT_TYPE).and_then(|v| v.to_str().ok()).unwrap_or("").to_string();
            if !r.status().is_success() || !mime.starts_with("image/") || mime.contains("svg") || r.content_length().is_some_and(|n| n > 4_000_000) {
                return gagal();
            }
            let (mut r, mut raw) = (r, Vec::new());
            loop {
                match r.chunk().await {
                    Ok(Some(c)) if raw.len() + c.len() <= 4_000_000 => raw.extend_from_slice(&c),
                    Ok(None) => break,
                    _ => return gagal(),
                }
            }
            let b = Bytes::from(raw);
            let mut c = AVATARS.lock().unwrap_or_else(|e| e.into_inner());
            if c.len() > 1200 {
                c.clear();
            }
            c.insert(u.clone(), (mime.clone(), b.clone()));
            (mime, b)
        }
    };
    ([(header::CONTENT_TYPE, mime), (header::CACHE_CONTROL, "max-age=3600".into())], body).into_response()
}

async fn tts(State(hub): Hs, Path(file): Path<String>) -> Response {
    let id = file.trim_end_matches(".wav").parse::<u64>().unwrap_or(0);
    let c = hub.clips.lock().unwrap_or_else(|e| e.into_inner());
    match c.iter().find(|x| x.0 == id) {
        Some(x) => ([(header::CONTENT_TYPE, "audio/wav")], x.1.clone()).into_response(),
        None => StatusCode::NOT_FOUND.into_response(),
    }
}

async fn sound(Path(name): Path<String>) -> Response {
    match store::safe_sound(&name).and_then(|p| std::fs::read(p).ok()) {
        Some(b) => ([(header::CONTENT_TYPE, mime_guess::from_path(&name).first_or_octet_stream().as_ref().to_string())], b).into_response(),
        None => StatusCode::NOT_FOUND.into_response(),
    }
}

fn authed(hub: &Hub, h: &HeaderMap) -> bool {
    h.get("x-komidi").and_then(|v| v.to_str().ok()) == Some(hub.token.as_str())
}

async fn add_sound(State(hub): Hs, h: HeaderMap, Path(name): Path<String>, body: Bytes) -> Response {
    if !authed(&hub, &h) {
        return StatusCode::FORBIDDEN.into_response();
    }
    match store::safe_sound(&name) {
        Some(p) if !body.is_empty() && std::fs::write(&p, &body).is_ok() => {
            catatan::info("suara", &format!("Suara ditambahkan: {name}"));
            Json(store::sounds()).into_response()
        }
        _ => (StatusCode::BAD_REQUEST, "Berkas suara harus mp3, wav, m4a, atau ogg").into_response(),
    }
}

async fn del_sound(State(hub): Hs, h: HeaderMap, Path(name): Path<String>) -> Response {
    if !authed(&hub, &h) {
        return StatusCode::FORBIDDEN.into_response();
    }
    if let Some(p) = store::safe_sound(&name) {
        if std::fs::remove_file(p).is_ok() {
            catatan::info("suara", &format!("Suara dihapus: {name}"));
        }
    }
    Json(store::sounds()).into_response()
}

/// Misalnya "macOS 26.3, aarch64".
async fn sistem() -> String {
    let v = tokio::process::Command::new("/usr/bin/sw_vers").arg("-productVersion").output().await.ok();
    let v = v.map(|o| String::from_utf8_lossy(&o.stdout).trim().to_string()).unwrap_or_default();
    format!("macOS {v}, {}", if cfg!(target_arch = "aarch64") { "Apple silicon" } else { "Intel" })
}

async fn info(State(hub): Hs, h: HeaderMap) -> Response {
    if !authed(&hub, &h) {
        return StatusCode::FORBIDDEN.into_response();
    }
    Json(json!({"voices": speech::voices().await, "sounds": store::sounds(), "sessions": store::sessions(), "dir": store::dir(), "versi": {"app": env!("CARGO_PKG_VERSION"), "sistem": sistem().await}})).into_response()
}

async fn log(State(hub): Hs, h: HeaderMap, Query(q): Query<HashMap<String, String>>) -> Response {
    if !authed(&hub, &h) {
        return StatusCode::FORBIDDEN.into_response();
    }
    let sejak = q.get("sejak").and_then(|s| s.parse().ok()).unwrap_or(0);
    Json(catatan::buku().sejak(sejak)).into_response()
}

async fn gifts(State(hub): Hs, h: HeaderMap) -> Response {
    if !authed(&hub, &h) {
        return StatusCode::FORBIDDEN.into_response();
    }
    let v = hub.katalog().json();
    Json(v).into_response()
}

async fn ws(State(hub): Hs, Query(q): Query<HashMap<String, String>>, up: WebSocketUpgrade) -> Response {
    let role = q.get("role").cloned().unwrap_or_default();
    if role == "panel" && q.get("k") != Some(&hub.token) {
        return StatusCode::FORBIDDEN.into_response();
    }
    up.max_message_size(256 * 1024).on_upgrade(move |s| client(hub, s, role))
}

type Out = futures_util::stream::SplitSink<WebSocket, Message>;
/// Kirim dengan batas waktu, supaya halaman yang macet tidak menahan tugasnya selamanya.
async fn put(out: &mut Out, m: Message) -> bool {
    matches!(tokio::time::timeout(Duration::from_secs(10), out.send(m)).await, Ok(Ok(())))
}

async fn client(hub: Arc<Hub>, sock: WebSocket, role: String) {
    let id = NEXT.fetch_add(1, Ordering::Relaxed);
    let (mut out, mut inp) = sock.split();
    let mut rx = hub.tx.subscribe();
    let game = role == "game";
    let layar = match role.as_str() {
        "game" => "Layar game",
        "overlay" => "Overlay",
        _ => "",
    };
    if !layar.is_empty() {
        catatan::info("layar", &format!("{layar} tersambung"));
    }
    let mut periksa = Periksa::default();
    if game {
        hub.games.fetch_add(1, Ordering::Relaxed);
        let _ = hub.primary.compare_exchange(0, id, Ordering::Relaxed, Ordering::Relaxed);
        hub.touch();
    }
    let hello = || {
        let s = hub.lock();
        json!({"t": "hello", "id": id, "cfg": s.cfg, "live": s.live, "note": s.note}).to_string()
    };
    let mut queue = vec![hello(), hub.snapshot().to_string()];
    let mut ok = true;
    for m in queue.drain(..) {
        ok = ok && put(&mut out, Message::Text(m.into())).await;
    }
    let mut ping = tokio::time::interval(Duration::from_secs(20));
    while ok {
        tokio::select! {
            m = rx.recv() => match m {
                Ok(m) => {
                    ok = put(&mut out, Message::Text((*m).into())).await;
                }
                // Halaman lambat: pesan lama dilewati, lalu setelan terbaru dikirim lagi supaya tidak tertinggal.
                Err(tokio::sync::broadcast::error::RecvError::Lagged(_)) => {
                    catatan::awas("layar", "Halaman lambat menerima data, sebagian pesan dilewati");
                    ok = put(&mut out, Message::Text(hello().into())).await;
                }
                Err(_) => break,
            },
            _ = ping.tick() => ok = put(&mut out, Message::Ping(Bytes::new())).await,
            m = inp.next() => match m {
                Some(Ok(Message::Text(t))) => {
                    if let Ok(v) = serde_json::from_str::<Value>(&t) {
                        if role == "panel" {
                            panel(&hub, &v);
                        } else {
                            if v["t"] == "stat" {
                                periksa.stat(game, &v);
                            }
                            screen(&hub, id, game, &v);
                        }
                    }
                }
                Some(Ok(Message::Close(_))) | Some(Err(_)) | None => break,
                _ => {}
            },
        }
    }
    if !layar.is_empty() {
        catatan::info("layar", &format!("{layar} terputus"));
    }
    if game {
        hub.games.fetch_sub(1, Ordering::Relaxed);
        let _ = hub.primary.compare_exchange(id, 0, Ordering::Relaxed, Ordering::Relaxed);
        hub.touch();
    }
}

/// Laporan keadaan datang setiap detik; yang dicatat hanya perubahannya.
#[derive(Default)]
struct Periksa {
    galat: String,
    berat: u32,
}

impl Periksa {
    fn stat(&mut self, game: bool, v: &Value) {
        let e = v["err"].as_str().unwrap_or("");
        if e != self.galat {
            self.galat = e.into();
            if !e.is_empty() {
                catatan::galat("game", &format!("Kesalahan di game {}: {e}", clip(v["errGame"].as_str().or(v["game"].as_str()).unwrap_or("?"), 40)));
            }
        }
        let fps = v["fps"].as_u64().unwrap_or(60);
        self.berat = if fps >= 30 { 0 } else { self.berat.saturating_add(1) };
        if game && self.berat == 10 {
            catatan::awas("layar", &format!("Layar game berat, hanya {fps} gambar per detik"));
        }
    }
}

/// Pesan dari halaman game: poin, contoh jawaban untuk simulator, dan keadaan.
fn screen(hub: &Hub, id: u64, game: bool, v: &Value) {
    match v["t"].as_str() {
        Some("hint") if game && [0, id].contains(&hub.primary.load(Ordering::Relaxed)) => {
            let words = v["words"].as_array().into_iter().flatten().filter_map(Value::as_str).map(|w| clip(w, 40)).filter(|w| !w.is_empty()).take(200).collect();
            hub.lock().hints = words;
        }
        // Hanya satu layar yang mencatat poin, supaya pratinjau dan LIVE Studio tidak menghitung dua kali.
        Some("score") if game => {
            let _ = hub.primary.compare_exchange(0, id, Ordering::Relaxed, Ordering::Relaxed);
            if hub.primary.load(Ordering::Relaxed) != id {
                return;
            }
            let mut s = hub.lock();
            for r in v["rows"].as_array().into_iter().flatten().take(500) {
                if let Some(p) = r["id"].as_str().and_then(|i| s.people.get_mut(i)) {
                    p.points += r["n"].as_i64().unwrap_or(0).clamp(-100_000, 100_000);
                }
            }
            drop(s);
            hub.touch();
        }
        Some("stat") if game && hub.primary.load(Ordering::Relaxed) == id => hub.send(json!({"t": "stat", "fps": v["fps"], "sound": v["sound"], "err": v["err"], "game": v["game"]})),
        _ => {}
    }
}

/// Perintah dari panel kontrol.
fn panel(hub: &Arc<Hub>, v: &Value) {
    let txt = |k: &str| v[k].as_str().unwrap_or("").to_string();
    match v["t"].as_str().unwrap_or("") {
        "set" if v["patch"].is_object() => hub.set_cfg(&v["patch"]),
        "play" => hub.play(&txt("game")),
        "connect" => {
            let name = live::clean_name(&txt("username"));
            if !name.is_empty() {
                hub.set_cfg(&json!({ "username": name }));
                let _ = hub.live_cmd.send(Some(name));
            }
        }
        "disconnect" => {
            let _ = hub.live_cmd.send(None);
        }
        "folder" => drop(std::process::Command::new("/usr/bin/open").arg(store::dir()).spawn()),
        "folder-log" => {
            let d = store::dir().join("log");
            let _ = std::fs::create_dir_all(&d);
            drop(std::process::Command::new("/usr/bin/open").arg(d).spawn());
        }
        "log-hapus" => catatan::buku().kosongkan(),
        "galat" => catatan::galat("dasbor", &format!("Kesalahan di dasbor: {}", txt("text").replace(&hub.token, "***"))),
        "tiktok" => {
            hub.page(crate::hub::Page::Show);
        }
        "cmd" if ["skip", "pause", "resume", "restart"].contains(&txt("cmd").as_str()) => hub.send(json!({"t": "cmd", "cmd": txt("cmd")})),
        "reset" => hub.reset(),
        "bots" => {
            let mut s = hub.lock();
            let n = v["rate"].as_u64().unwrap_or(0).min(40);
            s.bots = (n > 0 && !s.live).then_some(n);
            catatan::info("latihan", &s.bots.map_or("Penonton tiruan berhenti".into(), |n| format!("Penonton tiruan jalan: {n} per detik")));
            drop(s);
            hub.touch();
        }
        "sim" => {
            if hub.lock().live {
                return;
            }
            let i = rand::rng().random_range(0..40);
            let n = v["n"].as_u64().unwrap_or(1).clamp(1, 50_000);
            let ev = match txt("ev").as_str() {
                "chat" => Ev::Chat(txt("text")),
                "like" => Ev::Like(n),
                "follow" => {
                    hub.lock().followed.remove(&format!("sim{i}"));
                    Ev::Follow
                }
                "share" => Ev::Share,
                "sticker" => Ev::Sticker(vec![txt("img")].into_iter().filter(|u| allowed_avatar(u)).collect()),
                "gift" => Ev::Gift { id: v["id"].as_i64().unwrap_or(0), name: clip(&txt("gift"), 40), count: 1, coins: n },
                _ => Ev::Join,
            };
            handle(hub, sim::person(i), ev, true);
        }
        "test" => {
            let user = json!({"id": "uji", "name": "Rani", "avatar": ""});
            for a in v["do"].as_array().into_iter().flatten() {
                run_action(hub, a, &user, &|t| t.replace("{nama}", "Rani").replace("{gift}", "Rose").replace("{jumlah}", "1").replace("{koin}", "1").replace("{komentar}", "halo"));
            }
        }
        "say" => {
            hub.ucap(clip(&txt("text"), 200));
        }
        "tool" => tool(hub, v),
        _ => {}
    }
    hub.touch();
}

fn tool(hub: &Hub, v: &Value) {
    let act = v["act"].as_str().unwrap_or("");
    let list = || -> Vec<String> { v["opts"].as_array().into_iter().flatten().filter_map(Value::as_str).map(|o| clip(o, 28)).filter(|o| !o.is_empty()).take(24).collect() };
    let text = clip(v["text"].as_str().unwrap_or(""), 60);
    let mut s = hub.lock();
    match (v["tool"].as_str().unwrap_or(""), act) {
        ("vote", "start") => {
            let o: Vec<String> = list().into_iter().take(6).collect();
            if o.len() > 1 {
                s.tools.vote = Some((text, o, HashMap::new(), true));
            }
        }
        ("vote", "stop") => {
            if let Some(x) = s.tools.vote.as_mut() {
                x.3 = false;
            }
        }
        ("vote", "clear") => s.tools.vote = None,
        ("giveaway", "start") if !text.is_empty() => s.tools.giveaway = Some((text, vec![], None, true)),
        ("giveaway", "draw") => {
            if let Some((_, e, w, open)) = s.tools.giveaway.as_mut() {
                if !e.is_empty() {
                    if let Some(i) = *w {
                        e.remove(i); // undi ulang: pemenang tadi dikeluarkan
                    }
                    *w = (!e.is_empty()).then(|| rand::rng().random_range(0..e.len()));
                    *open = false;
                }
            }
        }
        ("giveaway", "clear") => s.tools.giveaway = None,
        ("wheel", "spin") => {
            let o = list();
            if o.len() > 1 {
                let i = rand::rng().random_range(0..o.len());
                s.tools.wheel = Some((o, i, now_ms()));
            }
        }
        ("wheel", "clear") => s.tools.wheel = None,
        ("score", "win") => s.tools.win = (s.tools.win + v["n"].as_i64().unwrap_or(1)).max(0),
        ("score", "lose") => s.tools.lose = (s.tools.lose + v["n"].as_i64().unwrap_or(1)).max(0),
        ("score", "clear") => (s.tools.win, s.tools.lose) = (0, 0),
        ("timer", "start") if !s.tools.timer.1 => s.tools.timer = (now_ms() + s.tools.timer.0, true),
        ("timer", "pause") if s.tools.timer.1 => s.tools.timer = (s.tools.timer.0.saturating_sub(now_ms()), false),
        ("timer", "clear") => s.tools.timer = (0, false),
        ("timer", "add") => {
            drop(s);
            hub.timer_add(v["n"].as_i64().unwrap_or(60).clamp(-86_400, 86_400));
        }
        _ => {}
    }
}

/// Siarkan ringkasan paling banyak dua kali per detik, dan jalankan daftar putar.
async fn ticker(hub: Arc<Hub>) {
    let mut t = tokio::time::interval(Duration::from_millis(500));
    let mut n = 0u32;
    loop {
        t.tick().await;
        n = n.wrapping_add(1);
        if n % 20 == 0 {
            hub.simpan_gift();
        }
        if hub.dirty.swap(false, Ordering::Relaxed) {
            hub.send(hub.snapshot());
        }
        let next = {
            let s = hub.lock();
            let p = &s.cfg["playlist"];
            let mins = p["minutes"].as_u64().unwrap_or(10).max(1);
            let games: Vec<&str> = p["games"].as_array().into_iter().flatten().filter_map(Value::as_str).collect();
            (p["on"].as_bool() == Some(true) && games.len() > 1 && s.game_since.elapsed() >= Duration::from_secs(mins * 60)).then(|| {
                let i = games.iter().position(|g| s.cfg["game"] == *g).map_or(0, |i| (i + 1) % games.len());
                games[i].to_string()
            })
        };
        if let Some(g) = next {
            hub.play(&g);
        }
    }
}

pub async fn serve(hub: Arc<Hub>, listener: tokio::net::TcpListener) {
    tokio::spawn(ticker(hub.clone()));
    tokio::spawn(sim::run(hub.clone()));
    let app = Router::new()
        .route("/ws", get(ws)).route("/avatar", get(avatar)).route("/tts/{file}", get(tts))
        .route("/sound/{name}", get(sound))
        .route("/api/info", get(info)).route("/api/gifts", get(gifts)).route("/api/log", get(log))
        .route("/api/sound/{name}", post(add_sound).delete(del_sound))
        .fallback(get(asset))
        .layer(DefaultBodyLimit::max(8 * 1024 * 1024))
        .layer(middleware::from_fn(guard))
        .with_state(hub);
    if let Err(e) = axum::serve(listener, app).await {
        catatan::galat("mesin", &format!("Mesin berhenti: {e}"));
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn avatar_hanya_dari_tiktok() {
        assert!(allowed_avatar("https://p16-sign.tiktokcdn.com/a.jpeg"));
        assert!(allowed_avatar("https://p77.tiktokcdn-us.com/a.webp"));
        for bad in ["http://p16.tiktokcdn.com/a", "https://tiktokcdn.com.evil.io/a", "https://127.0.0.1/a", "https://eviltiktokcdn.com/a", "file:///etc/passwd"] {
            assert!(!allowed_avatar(bad), "{bad}");
        }
    }
    #[test]
    fn hanya_tampilan_terbuka() {
        assert!(is_view(&Method::GET, "/index.html") && is_view(&Method::GET, "/overlay/alert.html"));
        for p in ["/app", "/app/index.html", "/ws", "/avatar", "/overlay/overlay.js"] {
            assert!(!is_view(&Method::GET, p), "{p}");
        }
        assert!(!is_view(&Method::POST, "/index.html"));
    }

    #[test]
    fn poin_semua_pemain_tercatat_dari_satu_layar() {
        let hub = crate::tests::hub().0;
        for i in 0..300 {
            crate::intake::handle(&hub, crate::tests::u(&i.to_string()), crate::intake::Ev::Like(1), false);
        }
        let rows: Vec<Value> = (0..300).map(|i| json!({"id": i.to_string(), "n": 7})).collect();
        let pesan = json!({"t": "score", "rows": rows});
        screen(&hub, 9, false, &pesan); // pratinjau: tidak boleh menulis poin
        screen(&hub, 1, true, &pesan); // layar utama
        screen(&hub, 2, true, &pesan); // layar kedua: tidak boleh menghitung dua kali
        assert!(hub.lock().people.values().all(|p| p.points == 7));
        assert_eq!(hub.lock().people.len(), 300);
        screen(&hub, 2, true, &json!({"t": "hint", "words": ["salah"]}));
        screen(&hub, 1, true, &json!({"t": "hint", "words": ["benar"]}));
        assert_eq!(hub.lock().hints, vec!["benar".to_string()]);
    }

    #[test]
    fn hanya_host_lokal() {
        assert!(is_local("127.0.0.1:8790") && is_local("http://localhost:8790"));
        assert!(!is_local("evil.com") && !is_local("127.0.0.1.evil.com") && !is_local("https://localhost.evil.com"));
    }
}
