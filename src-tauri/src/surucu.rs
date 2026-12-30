//! Deneme formu da gerçek pencereyle aynı gözlem ve eylem yolunu kullanır.
use crate::tur::{Action, Row, Window, metin};
use anyhow::{Result, bail, ensure};
use std::time::Duration;
use tokio::time::timeout;

pub const SURE: Duration = Duration::from_secs(8);

pub async fn pencereler() -> Result<Vec<Window>> {
    #[cfg(target_os = "linux")]
    return timeout(SURE, crate::atspi::liste()).await?;
    #[cfg(target_os = "windows")]
    return timeout(SURE, crate::uia::liste()).await?;
    #[cfg(not(any(target_os = "linux", target_os = "windows")))]
    Ok(vec![])
}

pub struct Surucu {
    pub pencere: Option<Window>,
    form: Vec<Row>,
}
impl Surucu {
    pub fn yeni(pencere: Option<Window>) -> Self {
        let form = [
            ("entry", "Name", "type"),
            ("list item", "Blue", "select"),
            ("list item", "Green", "select"),
            ("button", "Save", "click"),
            ("status", "Ready", ""),
        ]
        .into_iter()
        .enumerate()
        .map(|(i, (rol, ad, islem))| Row {
            path: format!("/demo/{i}"),
            role: rol.into(),
            name: ad.into(),
            text: String::new(),
            selected: false,
            actions: if islem.is_empty() {
                vec![]
            } else {
                vec![islem.into()]
            },
            depth: 0,
        })
        .collect();
        Self { pencere, form }
    }

    pub async fn oku(&self) -> Result<Vec<Row>> {
        let Some(hedef) = &self.pencere else {
            return Ok(self.form.clone());
        };
        #[cfg(target_os = "linux")]
        {
            let sonuc = timeout(SURE, crate::atspi::pencere(hedef, None)).await??;
            ensure!(metin(&sonuc).chars().count() <= 24000, "Window too large");
            Ok(sonuc)
        }
        #[cfg(target_os = "windows")]
        {
            let sonuc = timeout(SURE, crate::uia::pencere(hedef, None)).await??;
            ensure!(metin(&sonuc).chars().count() <= 24000, "Window too large");
            Ok(sonuc)
        }
        #[cfg(not(any(target_os = "linux", target_os = "windows")))]
        bail!("Window accessibility driver requires Linux or Windows")
    }

    pub async fn uygula(&mut self, eylem: &Action, once: &[Row]) -> Result<Vec<Row>> {
        eylem.dogrula(once)?;
        if let Some(hedef) = &self.pencere {
            #[cfg(target_os = "linux")]
            {
                timeout(
                    SURE,
                    crate::atspi::pencere(hedef, Some((eylem.clone(), once))),
                )
                .await??;
                let son = tokio::time::Instant::now() + Duration::from_millis(650);
                loop {
                    let yeni = self.oku().await?;
                    if yeni != once || tokio::time::Instant::now() >= son {
                        return Ok(yeni);
                    }
                    tokio::time::sleep(Duration::from_millis(45)).await;
                }
            }
            #[cfg(target_os = "windows")]
            {
                timeout(
                    SURE,
                    crate::uia::pencere(hedef, Some((eylem.clone(), once))),
                )
                .await??;
                let son = tokio::time::Instant::now() + Duration::from_millis(650);
                loop {
                    let yeni = self.oku().await?;
                    if yeni != once || tokio::time::Instant::now() >= son {
                        return Ok(yeni);
                    }
                    tokio::time::sleep(Duration::from_millis(45)).await;
                }
            }
            #[cfg(not(any(target_os = "linux", target_os = "windows")))]
            bail!("Window accessibility driver requires Linux or Windows")
        }
        ensure!(self.form == once, "Demo changed");
        match eylem {
            Action::Type { text, target } => self.form[*target].text.clone_from(text),
            Action::Select { target } => {
                for i in [1, 2] {
                    self.form[i].selected = i == *target
                }
            }
            Action::Click { .. } => {
                let renk = self
                    .form
                    .iter()
                    .find(|r| r.selected)
                    .map_or("", |r| r.name.as_str());
                self.form[4].name = format!("Saved {} {renk}", self.form[0].text)
                    .trim_end()
                    .into();
            }
        }
        Ok(self.form.clone())
    }
}

// GTK kendi ana iş parçacığını ister. İstemcinin terminali MCP için ayrıldığı
// için yalnızca onay penceresini aynı Rust programının alt sürecinde açarız.
pub async fn onay(pencere: &Option<Window>, mesaj: &str) -> Result<()> {
    let Some(hedef) = pencere else { return Ok(()) };
    use std::process::Stdio;
    use tokio::io::AsyncWriteExt;
    let mut surec = tokio::process::Command::new(std::env::current_exe()?)
        .arg("--confirm")
        .stdin(Stdio::piped())
        .stdout(Stdio::null())
        .kill_on_drop(true)
        .spawn()?;
    let yazi = format!("PID {} · {}\n\n{}", hedef.pid, hedef.window, mesaj).replace(
        [
            '\u{202a}', '\u{202b}', '\u{202c}', '\u{202d}', '\u{202e}', '\u{2066}', '\u{2067}',
            '\u{2068}', '\u{2069}',
        ],
        "�",
    );
    surec
        .stdin
        .take()
        .unwrap()
        .write_all(yazi.as_bytes())
        .await?;
    ensure!(
        timeout(Duration::from_secs(60), surec.wait())
            .await??
            .success(),
        "Approval declined"
    );
    Ok(())
}

#[cfg(target_os = "linux")]
pub fn onay_penceresi() -> Result<()> {
    use gtk::{ButtonsType, DialogFlags, MessageDialog, MessageType, ResponseType, prelude::*};
    use std::io::Read;
    let mut metin = String::new();
    std::io::stdin().take(32000).read_to_string(&mut metin)?;
    ensure!(!metin.is_empty() && metin.len() < 32000, "Invalid prompt");
    gtk::init()?;
    let soru = MessageDialog::new(
        None::<&gtk::Window>,
        DialogFlags::MODAL,
        MessageType::Question,
        ButtonsType::None,
        "Doppel · Allow this request?",
    );
    soru.set_title("Doppel · Local approval");
    soru.set_secondary_text(Some(&metin));
    soru.add_button("Cancel", ResponseType::Cancel);
    soru.add_button("Allow once", ResponseType::Accept);
    soru.set_default_response(ResponseType::Cancel);
    if soru.run() != ResponseType::Accept {
        bail!("Cancelled")
    }
    Ok(())
}

#[cfg(target_os = "windows")]
pub fn onay_penceresi() -> Result<()> {
    use std::io::Read;
    use windows::{
        Win32::{
            Foundation::HWND,
            UI::WindowsAndMessaging::{
                IDYES, MB_DEFBUTTON2, MB_ICONQUESTION, MB_SYSTEMMODAL, MB_TOPMOST, MB_YESNO,
                MessageBoxW,
            },
        },
        core::PCWSTR,
    };
    let mut metin = String::new();
    std::io::stdin().take(32000).read_to_string(&mut metin)?;
    ensure!(!metin.is_empty() && metin.len() < 32000, "Invalid prompt");
    let icerik: Vec<u16> = format!("Doppel · Allow this request?\n\n{metin}\0")
        .encode_utf16()
        .collect();
    let baslik: Vec<u16> = "Doppel · Local approval\0".encode_utf16().collect();
    let yanit = unsafe {
        MessageBoxW(
            HWND::default(),
            PCWSTR(icerik.as_ptr()),
            PCWSTR(baslik.as_ptr()),
            MB_YESNO | MB_DEFBUTTON2 | MB_ICONQUESTION | MB_TOPMOST | MB_SYSTEMMODAL,
        )
    };
    if yanit != IDYES {
        bail!("Cancelled");
    }
    Ok(())
}
