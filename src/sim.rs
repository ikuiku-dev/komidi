//! Penonton tiruan untuk mencoba game tanpa live. Mati otomatis saat live tersambung.
use crate::hub::Hub;
use crate::intake::{handle, Ev, User};
use rand::RngExt;
use std::{sync::Arc, time::Duration};

const NAMES: [&str; 40] = [
    "Rani", "Bagas", "Salsa", "Dimas", "Mba Tuti", "Kevin", "Nadia", "Ucup", "Citra", "Fajar", "Lala", "Rizky", "Bunga", "Yoga", "Intan", "Pak RT", "Aldi", "Mega", "Tono", "Vina",
    "Galih", "Sinta", "Joko", "Wulan", "Reza", "Putri", "Hendra", "Maya", "Agus", "Dewi", "Irfan", "Novi", "Bayu", "Tika", "Eko", "Rara", "Andi", "Lia", "Budi", "Sari",
];
const GIFTS: [(&str, u64); 6] = [("Rose", 1), ("Finger Heart", 5), ("Perfume", 20), ("Doughnut", 30), ("Paper Crane", 99), ("Corgi", 299)];
const TALK: [&str; 6] = ["halo kak", "gas terus", "seru banget", "ikutan dong", "wkwkwk", "semangat"];

pub fn person(i: usize) -> User {
    User { id: format!("sim{i}"), name: NAMES[i % NAMES.len()].into(), avatar: String::new() }
}

pub fn gift(i: usize) -> Ev {
    let (n, c) = GIFTS[i % GIFTS.len()];
    Ev::Gift { id: 0, name: n.into(), count: 1, coins: c }
}

pub async fn run(hub: Arc<Hub>) {
    loop {
        let (rate, hints) = {
            let s = hub.lock();
            (s.bots.unwrap_or(0), s.hints.clone())
        };
        if rate == 0 {
            tokio::time::sleep(Duration::from_millis(300)).await;
            continue;
        }
        let (who, ev, pause) = {
            let mut r = rand::rng();
            let ev = match r.random_range(0..100) {
                0..68 => Ev::Chat(if hints.is_empty() || r.random_bool(0.08) { TALK[r.random_range(0..TALK.len())].into() } else { hints[r.random_range(0..hints.len())].clone() }),
                68..92 => Ev::Like(r.random_range(1..16)),
                92..96 => gift([0, 0, 0, 1, 1, 2, 3, 4, 5][r.random_range(0..9)]),
                96..98 => Ev::Follow,
                _ => Ev::Join,
            };
            (person(r.random_range(0..NAMES.len())), ev, r.random_range(0.4..1.6))
        };
        handle(&hub, who, ev, true);
        tokio::time::sleep(Duration::from_secs_f64(pause / rate as f64)).await;
    }
}
