//! Kullanıcının yazdığı metinleri saklamadan, her adımın sonucunu ayrı doğrular.
use crate::tur::{Action, Gorev, Row, Window};
use anyhow::{Context, Result, bail, ensure};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::{fs, io::ErrorKind, path::Path};

fn ozet(veri: impl Serialize) -> Result<String> {
    Ok(format!("{:x}", Sha256::digest(serde_json::to_vec(&veri)?)))
}

pub fn anahtar(pencere: &Option<Window>, g: &Gorev, ilk: &[Row]) -> Result<String> {
    let kapsam = pencere.as_ref().map(|p| (p.pid, &p.window));
    ozet(("doppel-rust-v1", kapsam, &g.template, &g.expected, ilk))
}

pub fn kanit(var: &[Row], aranan: &str) -> bool {
    var.iter()
        .any(|r| !r.actions.iter().any(|a| a == "type") && (r.name == aranan || r.text == aranan))
}

// Bütün metinde değiştirme yapmak "a" gibi kısa bir değeri sabit etiketlerden
// de silerdi. Yalnızca giriş alanının tam değeri ve beklenen çıktı değişken.
pub fn durum(satirlar: &[Row], g: &Gorev) -> Result<String> {
    let beklenen = g.doldur(&g.expected);
    let mut sonuc = Vec::new();
    for r in satirlar {
        let parca = |s: &str| -> (u8, String) {
            if r.actions.iter().any(|a| a == "type") && Some(s) == g.value.as_deref() {
                (1, String::new())
            } else if s == beklenen && g.expected.contains("{value}") {
                (2, String::new())
            } else {
                (0, s.to_owned())
            }
        };
        sonuc.push((
            &r.path,
            &r.role,
            parca(&r.name),
            parca(&r.text),
            r.selected,
            &r.actions,
            r.depth,
        ));
    }
    ozet(sonuc)
}

#[derive(Serialize, Deserialize, Clone)]
#[serde(deny_unknown_fields)]
pub struct Adim {
    pub op: String,
    pub target: usize,
    pub after: String,
}
impl Adim {
    pub fn eylem(&self, g: &Gorev) -> Result<Action> {
        let target = self.target;
        Ok(match self.op.as_str() {
            "type" => Action::Type {
                target,
                text: g.value.clone().context("Missing value")?,
            },
            "click" => Action::Click { target },
            "select" => Action::Select { target },
            _ => bail!("Invalid cache operation"),
        })
    }
}
#[derive(Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
struct Kayit {
    steps: Vec<Adim>,
    checksum: String,
}

fn kimlik(id: &str) -> Result<()> {
    ensure!(
        id.len() == 64 && id.bytes().all(|c| c.is_ascii_hexdigit()),
        "Invalid cache ID"
    );
    Ok(())
}

pub fn oku(klasor: &Path, id: &str) -> Result<Option<Vec<Adim>>> {
    kimlik(id)?;
    let yol = klasor.join(format!("{id}.json"));
    match fs::symlink_metadata(&yol) {
        Err(e) if e.kind() == ErrorKind::NotFound => return Ok(None),
        Err(e) => return Err(e.into()),
        Ok(bilgi) => ensure!(
            bilgi.is_file() && bilgi.len() <= 16000,
            "Invalid cache file"
        ),
    }
    let kayit: Kayit = serde_json::from_slice(&fs::read(yol)?).context("Damaged cache record")?;
    ensure!(
        (1..=4).contains(&kayit.steps.len()) && kayit.checksum == ozet((id, &kayit.steps))?,
        "Cache checksum mismatch"
    );
    Ok(Some(kayit.steps))
}

pub fn yaz(klasor: &Path, id: &str, steps: Vec<Adim>) -> Result<()> {
    kimlik(id)?;
    let checksum = ozet((id, &steps))?;
    let mut kur = fs::DirBuilder::new();
    #[cfg(unix)]
    {
        use std::os::unix::fs::DirBuilderExt;
        kur.mode(0o700);
    }
    kur.recursive(true).create(klasor)?;
    let mut gecici = tempfile::NamedTempFile::new_in(klasor)?;
    serde_json::to_writer(&mut gecici, &Kayit { steps, checksum })?;
    gecici.as_file().sync_all()?;
    gecici.persist_noclobber(klasor.join(format!("{id}.json")))?;
    Ok(())
}

pub fn liste(klasor: &Path) -> Result<Vec<String>> {
    let mut sonuc = Vec::new();
    if klasor.exists() {
        for dosya in fs::read_dir(klasor)? {
            let dosya = dosya?;
            if let Some(id) = dosya.file_name().to_string_lossy().strip_suffix(".json")
                && kimlik(id).is_ok()
                && dosya.file_type()?.is_file()
            {
                sonuc.push(id.into())
            }
        }
    }
    sonuc.sort();
    Ok(sonuc)
}
pub fn sil(klasor: &Path, id: &str) -> Result<()> {
    kimlik(id)?;
    Ok(fs::remove_file(klasor.join(format!("{id}.json")))?)
}
