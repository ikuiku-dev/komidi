mod catatan;
mod gift;
mod hub;
mod intake;
mod live;
mod server;
mod sim;
mod speech;
mod store;
#[cfg(test)]
mod tests;
mod window;

use std::sync::Arc;
use tauri::{Manager, RunEvent, WebviewUrl, WebviewWindowBuilder, WindowEvent};
use tokio::sync::mpsc;

fn open(app: &tauri::AppHandle, url: WebviewUrl) {
    if let Some(w) = app.get_webview_window("panel") {
        let _ = w.show();
        let _ = w.set_focus();
        return;
    }
    let made = WebviewWindowBuilder::new(app, "panel", url).title("Komidi").inner_size(1280.0, 820.0).min_inner_size(980.0, 640.0).build();
    if let Err(e) = made {
        catatan::galat("jendela", &format!("Jendela gagal dibuka: {e}"));
    }
}

fn main() {
    let bawaan = std::panic::take_hook();
    std::panic::set_hook(Box::new(move |p| {
        // Di utas lain: kalau panik terjadi selagi log terkunci, menunggu di sini akan macet.
        let teks = format!("Mesin berhenti mendadak: {p}");
        let _ = std::thread::spawn(move || catatan::galat("mesin", &teks));
        bawaan(p);
        std::thread::sleep(std::time::Duration::from_millis(150)); // beri waktu berkas log ditulis
    }));
    catatan::info("mesin", &format!("Komidi {} dibuka", env!("CARGO_PKG_VERSION")));
    let rt = tokio::runtime::Runtime::new().expect("runtime");
    let port = std::env::var("KOMIDI_PORT").ok().and_then(|p| p.parse().ok()).unwrap_or(server::PORT);
    let (live_tx, live_rx) = mpsc::unbounded_channel();
    let (frame_tx, frame_rx) = mpsc::unbounded_channel();
    let (say_tx, say_rx) = mpsc::channel(8);
    let hub = hub::Hub::new(live_tx, say_tx);
    let listener = rt.block_on(tokio::net::TcpListener::bind(("127.0.0.1", port)));
    let panel = match listener {
        Ok(l) => {
            rt.spawn(live::run(hub.clone(), live_rx, frame_rx));
            rt.spawn(speech::run(hub.clone(), say_rx));
            rt.spawn(server::serve(hub.clone(), l));
            catatan::info("mesin", &format!("Mesin siap di localhost:{port}"));
            Some(format!("http://127.0.0.1:{port}/app?k={}", hub.token))
        }
        Err(e) => {
            catatan::galat("mesin", &format!("Alamat localhost:{port} tidak bisa dipakai: {e}"));
            None
        }
    };
    if std::env::args().any(|a| a == "--server") {
        // Tanpa jendela, untuk pengujian.
        match panel {
            Some(u) => println!("{u}"),
            None => return eprintln!("Port {port} sedang dipakai"),
        }
        rt.block_on(async { drop(tokio::signal::ctrl_c().await) });
        return;
    }
    if let (Some(u), true) = (&panel, std::env::var_os("KOMIDI_DEBUG").is_some()) {
        println!("{u}");
    }
    let target = move || match &panel {
        Some(u) => WebviewUrl::External(u.parse().expect("url")),
        None => WebviewUrl::App("index.html".into()),
    };
    let page_hub = hub.clone();
    let quit_hub: Arc<hub::Hub> = hub;
    let first = target.clone();
    let app = tauri::Builder::default()
        .manage(window::Frames(frame_tx))
        .invoke_handler(tauri::generate_handler![window::live_data])
        .setup(move |app| {
            window::attach(app.handle(), &page_hub);
            app.handle().set_theme(window::tema(page_hub.lock().cfg["app"]["tema"].as_str().unwrap_or("")));
            open(app.handle(), first());
            Ok(())
        })
        .on_window_event(|w, e| {
            // Tombol merah hanya menyembunyikan jendela, supaya game tidak mati di tengah live.
            if let WindowEvent::CloseRequested { api, .. } = e {
                api.prevent_close();
                window::ditutup(w.label());
                let _ = w.hide();
            }
        })
        .build(tauri::generate_context!("tauri.conf.json"))
        .expect("aplikasi gagal dibuka");
    app.run(move |app, e| match e {
        RunEvent::Reopen { .. } => open(app, target()),
        RunEvent::Exit => {
            if quit_hub.lock().live {
                quit_hub.simpan_gift();
                if let Some(v) = quit_hub.summary() {
                    store::save_session(&v);
                }
            }
            catatan::info("mesin", "Komidi ditutup");
        }
        _ => {}
    });
}
