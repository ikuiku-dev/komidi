//! Jendela TikTok: browser bawaan macOS yang membuka halaman live, seperti penonton biasa.
use crate::hub::{Hub, Page};
use base64::Engine;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;
use tauri::utils::config::BackgroundThrottlingPolicy;
use tauri::{AppHandle, Manager, State, WebviewUrl, WebviewWindowBuilder};
use tokio::sync::mpsc::UnboundedSender;

pub const LABEL: &str = "tiktok";
/// Tanda bahwa halaman sedang ditahan pemeriksaan TikTok, bukan data live.
pub const TUNGGU: &[u8] = b"#tunggu";
pub struct Frames(pub UnboundedSender<Vec<u8>>);

/// Menyalin data yang diterima halaman. Tidak mengubah, menahan, atau mengirim apa pun.
const LISTEN: &str = r#"(() => {
  if (window.top !== window) return;
  const copy = (b) => { const u = new Uint8Array(b); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); try { window.__TAURI_INTERNALS__.invoke('live_data', { data: btoa(s) }).catch(() => {}); } catch {} };
  // Halaman pemeriksaan TikTok ("Please wait...") hanya dilaporkan, tidak diakali.
  setInterval(() => { const t = (document.body?.innerText || '').trim(); if (!document.title && t.length < 60 && /^please wait/i.test(t)) window.__TAURI_INTERNALS__.invoke('live_data', { data: '#tunggu' }).catch(() => {}); }, 6000);
  window.WebSocket = new Proxy(window.WebSocket, { construct(T, a) { const w = new T(...a); if (/webcast/.test(String(a[0]))) w.addEventListener('message', (e) => { const d = e.data; if (d instanceof ArrayBuffer) copy(d); else if (d instanceof Blob) d.arrayBuffer().then(copy); }); return w; } });
  setInterval(() => document.querySelectorAll('video,audio').forEach((v) => { v.muted = true; }), 1000);
})();"#;

#[tauri::command]
pub fn live_data(window: tauri::WebviewWindow, frames: State<'_, Frames>, data: String) {
    if window.label() != LABEL || data.len() > 8_000_000 {
        return;
    }
    if data == "#tunggu" {
        let _ = frames.0.send(TUNGGU.to_vec());
        return;
    }
    if let Ok(raw) = base64::engine::general_purpose::STANDARD.decode(data) {
        let _ = frames.0.send(raw);
    }
}

fn allowed(u: &tauri::Url) -> bool {
    u.scheme() == "about" || (u.scheme() == "https" && u.host_str().is_some_and(|h| h == "tiktok.com" || h.ends_with(".tiktok.com")))
}

/// Jendela sedang ditampilkan oleh Komidi sendiri, bukan karena pengguna membukanya.
static OTOMATIS: AtomicBool = AtomicBool::new(false);
const KECIL: (f64, f64) = (400.0, 300.0);

/// Tampilkan kecil di pojok kanan atas tanpa mengambil fokus. Halaman di jendela tersembunyi dihentikan
/// sementara oleh macOS, sehingga pemeriksaan TikTok yang biasanya 2 detik bisa tertahan puluhan detik.
fn tampil_kecil(app: &AppHandle, w: &tauri::WebviewWindow) -> tauri::Result<()> {
    OTOMATIS.store(true, Ordering::Relaxed);
    w.set_size(tauri::LogicalSize::new(KECIL.0, KECIL.1))?;
    if let Some(m) = app.primary_monitor()? {
        let (lebar, asal) = (m.size().to_logical::<f64>(m.scale_factor()).width, m.position().to_logical::<f64>(m.scale_factor()));
        w.set_position(tauri::LogicalPosition::new(asal.x + lebar - KECIL.0 - 16.0, asal.y + 44.0))?;
    }
    w.set_always_on_top(true)?;
    w.set_visible_on_all_workspaces(true)?;
    w.show()
}

/// Pengguna menutup jendela kecilnya: anggap sudah tidak otomatis.
pub fn ditutup(label: &str) {
    if label == LABEL {
        OTOMATIS.store(false, Ordering::Relaxed);
    }
}

/// Kembali menjadi jendela biasa.
fn lepas(w: &tauri::WebviewWindow) -> tauri::Result<()> {
    OTOMATIS.store(false, Ordering::Relaxed);
    w.set_always_on_top(false)?;
    w.set_visible_on_all_workspaces(false)
}

fn run(app: &AppHandle, p: Page) -> tauri::Result<()> {
    let w = app.get_webview_window(LABEL);
    match (p, w) {
        (Page::Open(u), Some(w)) => {
            w.navigate(u.parse().map_err(|_| tauri::Error::WindowNotFound)?)?;
            if !w.is_visible()? {
                tampil_kecil(app, &w)?;
            }
        }
        (Page::Open(u), None) => {
            let url = u.parse().map_err(|_| tauri::Error::WindowNotFound)?;
            let w = WebviewWindowBuilder::new(app, LABEL, WebviewUrl::External(url))
                .title("TikTok sedang disambungkan").inner_size(KECIL.0, KECIL.1).visible(false).focused(false)
                .background_throttling(BackgroundThrottlingPolicy::Disabled)
                .initialization_script(LISTEN).on_navigation(allowed).build()?;
            tampil_kecil(app, &w)?;
        }
        // Jendela yang dibuka pengguna (misalnya untuk verifikasi) tidak dimuat ulang.
        (Page::Reload(tampil), Some(w)) if OTOMATIS.load(Ordering::Relaxed) || !w.is_visible()? => {
            if tampil {
                tampil_kecil(app, &w)?;
            }
            w.eval("location.reload()")?;
        }
        (Page::Tuck, Some(w)) if OTOMATIS.load(Ordering::Relaxed) => {
            lepas(&w)?;
            w.hide()?;
        }
        (Page::Show, Some(w)) => {
            lepas(&w)?;
            w.set_size(tauri::LogicalSize::new(1000.0, 680.0))?;
            w.center()?;
            w.show()?;
            w.set_focus()?;
        }
        (Page::Close, Some(w)) => w.destroy()?,
        (Page::Theme(t), _) => app.set_theme(tema(&t)),
        _ => {}
    }
    Ok(())
}

/// Bilah judul jendela ikut tema aplikasi; `None` berarti ikut sistem.
pub fn tema(t: &str) -> Option<tauri::Theme> {
    match t {
        "light" => Some(tauri::Theme::Light),
        "dark" | "hitam" => Some(tauri::Theme::Dark),
        _ => None,
    }
}

pub fn attach(app: &AppHandle, hub: &Arc<Hub>) {
    let app = app.clone();
    let _ = hub.pager.set(Box::new(move |p| {
        let a = app.clone();
        let _ = app.run_on_main_thread(move || {
            if let Err(e) = run(&a, p) {
                crate::catatan::galat("jendela", &format!("Jendela TikTok bermasalah: {e}"));
            }
        });
    }));
}

#[cfg(test)]
mod tests {
    #[test]
    fn hanya_tiktok() {
        let ok = |u: &str| super::allowed(&u.parse().unwrap());
        assert!(ok("https://www.tiktok.com/@a/live") && ok("about:blank"));
        assert!(!ok("http://www.tiktok.com/") && !ok("https://eviltiktok.com/") && !ok("https://tiktok.com.evil.io/") && !ok("file:///etc/passwd"));
    }
}
