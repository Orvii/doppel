//! Tauri ve stdio taşıyıcıları aynı motoru paylaşır. Ayrı bir uygulama sunucusu gerekmez.
#[cfg(target_os = "linux")]
mod atspi;
mod mcp;
mod model;
mod onbellek;
mod oturum;
mod surucu;
mod tur;
#[cfg(target_os = "windows")]
mod uia;

use anyhow::{Context, Result, bail, ensure};
use oturum::{Kip, Oturum};
use serde::Deserialize;
use serde_json::{Value, json};
use std::path::PathBuf;
use tokio::sync::Mutex;
use tur::{Action, Gorev, Window};

fn dizin() -> Result<PathBuf> {
    if let Ok(ozel) = std::env::var("DOPPEL_CACHE_DIR")
        && !ozel.trim().is_empty()
    {
        return Ok(PathBuf::from(ozel));
    }
    Ok(dirs::cache_dir()
        .context("Cache directory unavailable")?
        .join("orvii-doppel")
        .join("rust-v1"))
}

fn deneme(deger: String, snapshot: String) -> (Gorev, Vec<Action>) {
    let g = Gorev {
        snapshot,
        template: "Enter {value}, select Green and save".into(),
        expected: "Saved {value} Green".into(),
        value: Some(deger.clone()),
    };
    (
        g,
        vec![
            Action::Type {
                target: 0,
                text: deger,
            },
            Action::Select { target: 2 },
            Action::Click { target: 3 },
        ],
    )
}

async fn demo(o: &mut Oturum, deger: String) -> Result<Value> {
    o.sifirla()?;
    let veri = o.gozlem().await?;
    let (g, a) = deneme(deger, veri["snapshot"].as_str().unwrap().into());
    let onizleme = o.calistir(g.clone(), Kip::Onizle).await?;
    let kip = if onizleme["cache"] == "hit" {
        Kip::Tekrar
    } else {
        Kip::Kaydet(a)
    };
    o.calistir(g, kip).await
}

#[derive(Deserialize)]
#[serde(tag = "op", rename_all = "snake_case", deny_unknown_fields)]
enum Istek {
    Windows,
    Open {
        window: Option<Window>,
    },
    Observe,
    Demo {
        value: String,
    },
    Preview {
        task: Gorev,
    },
    Run {
        task: Gorev,
    },
    Replay {
        task: Gorev,
    },
    Act {
        snapshot: String,
        actions: Vec<Action>,
    },
    Record {
        task: Gorev,
        actions: Vec<Action>,
    },
    Cache,
    Forget {
        id: String,
    },
    Config,
}

fn ayar(hedef: &Option<Window>) -> Result<Value> {
    let mut args = vec!["--mcp".to_string()];
    if let Some(w) = hedef {
        #[cfg(target_os = "windows")]
        let bayrak = "--uia";
        #[cfg(not(target_os = "windows"))]
        let bayrak = "--atspi";
        args.extend([bayrak.into(), w.pid.to_string(), w.window.clone()]);
    }
    Ok(json!({"mcpServers":{"doppel":{"command":std::env::current_exe()?,"args":args}}}))
}

async fn isle(o: &mut Oturum, istek: Istek) -> Result<Value> {
    match istek {
        Istek::Windows => Ok(json!(surucu::pencereler().await?)),
        Istek::Open { window } => {
            o.sec(None);
            if let Some(w) = &window {
                ensure!(
                    surucu::pencereler().await?.contains(w),
                    "Window unavailable. Refresh the list."
                );
            }
            o.sec(window);
            o.gozlem().await
        }
        Istek::Observe => o.gozlem().await,
        Istek::Demo { value } => {
            let sonuc = demo(o, value).await?;
            Ok(json!({"report":sonuc,"view":o.gozlem().await?}))
        }
        Istek::Preview { task } => o.calistir(task, Kip::Onizle).await,
        Istek::Replay { task } => o.calistir(task, Kip::Tekrar).await,
        Istek::Run { task } => {
            ensure!(
                o.surucu.pencere.is_some(),
                "Choose a window to use a provider"
            );
            o.calistir(task, Kip::Planla).await
        }
        Istek::Act { snapshot, actions } => {
            o.calistir(oturum::tek_sefer(snapshot), Kip::Uygula(actions))
                .await
        }
        Istek::Record { task, actions } => o.calistir(task, Kip::Kaydet(actions)).await,
        Istek::Cache => Ok(json!(onbellek::liste(&o.klasor)?)),
        Istek::Forget { id } => {
            onbellek::sil(&o.klasor, &id)?;
            Ok(json!(true))
        }
        Istek::Config => ayar(&o.surucu.pencere),
    }
}

#[tauri::command]
async fn istek(durum: tauri::State<'_, Mutex<Oturum>>, komut: Istek) -> Result<Value, String> {
    let mut o = durum.try_lock().map_err(|_| "Window busy".to_owned())?;
    isle(&mut o, komut).await.map_err(|e| e.to_string())
}

async fn komut_satiri(args: &[String]) -> Result<()> {
    let mut o = Oturum::yeni(dizin()?);
    match args[0].as_str() {
        "--mcp" | "--mcp-config" => {
            if args.len() != 1 {
                ensure!(
                    args.len() == 4 && matches!(args[1].as_str(), "--atspi" | "--uia" | "--window"),
                    "Expected --atspi|--uia|--window PID WINDOW_ID"
                );
                let pid = args[2].parse::<u32>()?;
                ensure!(pid > 0 && !args[3].is_empty(), "Invalid window");
                o.sec(Some(Window {
                    pid,
                    window: args[3].clone(),
                    title: String::new(),
                }));
            }
            if args[0] == "--mcp" {
                mcp::baslat(o).await?
            } else {
                println!(
                    "{}",
                    serde_json::to_string_pretty(&ayar(&o.surucu.pencere)?)?
                )
            }
        }
        "--windows" => println!(
            "{}",
            serde_json::to_string_pretty(&surucu::pencereler().await?)?
        ),
        "--demo" => {
            let gecici = tempfile::tempdir()?;
            o.klasor = gecici.path().into();
            for deger in ["Orvii", "Berkay"] {
                println!("{}", demo(&mut o, deger.into()).await?)
            }
        }
        "--cache-list" => println!("{}", json!(onbellek::liste(&o.klasor)?)),
        "--cache-forget" if args.len() == 2 => onbellek::sil(&o.klasor, &args[1])?,
        _ => bail!(
            "Usage: doppel [--demo | --windows | --mcp [--atspi|--uia|--window PID WINDOW_ID] | --mcp-config | --cache-list | --cache-forget ID]"
        ),
    }
    Ok(())
}

fn main() -> Result<()> {
    let args: Vec<_> = std::env::args().skip(1).collect();
    #[cfg(any(target_os = "linux", target_os = "windows"))]
    if args.first().is_some_and(|a| a == "--confirm") {
        return surucu::onay_penceresi();
    }
    if !args.is_empty() {
        return tokio::runtime::Runtime::new()?.block_on(komut_satiri(&args));
    }
    tauri::Builder::default()
        .manage(Mutex::new(Oturum::yeni(dizin()?)))
        .invoke_handler(tauri::generate_handler![istek])
        .run(tauri::generate_context!())?;
    Ok(())
}

#[cfg(test)]
mod testler;
