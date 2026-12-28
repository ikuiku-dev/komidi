//! Pembaca teks memakai suara bawaan macOS. Hasilnya diputar di halaman game supaya ikut tersiar.
use crate::hub::{now_ms, Hub};
use serde_json::json;
use std::{process::Stdio, sync::Arc, time::Duration};
use tokio::{io::AsyncWriteExt, process::Command, sync::mpsc::Receiver, time::timeout};

pub async fn voices() -> Vec<(String, String)> {
    let Ok(o) = Command::new("/usr/bin/say").args(["-v", "?"]).output().await else { return vec![] };
    String::from_utf8_lossy(&o.stdout).lines().filter_map(|l| {
        let left = l.split('#').next()?.trim();
        let (name, lang) = left.rsplit_once(char::is_whitespace)?;
        Some((name.trim().to_string(), lang.to_string()))
    }).collect()
}

async fn render(text: &str, voice: &str, rate: u64) -> Option<Vec<u8>> {
    let file = std::env::temp_dir().join(format!("komidi-{}-{}.wav", std::process::id(), now_ms()));
    let mut child = Command::new("/usr/bin/say")
        .args(["-v", voice, "-r", &rate.clamp(90, 360).to_string(), "--data-format=LEI16@22050", "-f", "-", "-o"]).arg(&file)
        .stdin(Stdio::piped()).stdout(Stdio::null()).stderr(Stdio::null()).kill_on_drop(true).spawn().ok()?;
    // Teks lewat stdin, bukan argumen; "[[" adalah perintah khusus "say".
    let clean = text.replace("[[", " ").replace("]]", " ");
    let mut pipe = child.stdin.take()?;
    let _ = pipe.write_all(clean.as_bytes()).await;
    drop(pipe);
    let done = timeout(Duration::from_secs(12), child.wait()).await;
    let out = std::fs::read(&file).ok();
    let _ = std::fs::remove_file(&file);
    done.ok()?.ok()?.success().then_some(())?;
    out.filter(|b| b.len() > 100)
}

pub async fn run(hub: Arc<Hub>, mut rx: Receiver<String>) {
    let mut id = 0u64;
    while let Some(text) = rx.recv().await {
        let (voice, rate) = {
            let s = hub.lock();
            (s.cfg["tts"]["voice"].as_str().unwrap_or("Damayanti").to_string(), s.cfg["tts"]["rate"].as_u64().unwrap_or(185))
        };
        let Some(wav) = render(&text, &voice, rate).await else {
            crate::catatan::awas("suara", &format!("Suara {voice} gagal membacakan teks"));
            continue;
        };
        id += 1;
        let secs = wav.len() as f64 / 44_100.0;
        {
            let mut c = hub.clips.lock().unwrap_or_else(|e| e.into_inner());
            c.push_back((id, wav));
            if c.len() > 16 {
                c.pop_front();
            }
        }
        hub.send(json!({"t": "fx", "kind": "speak", "url": format!("/tts/{id}.wav"), "text": text}));
        tokio::time::sleep(Duration::from_secs_f64(secs.min(15.0))).await; // jangan bertumpuk
    }
}
