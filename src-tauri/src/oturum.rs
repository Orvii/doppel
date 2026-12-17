//! Tek bir pencereye bağlı anlık görüntüyü, onayı ve yürütmeyi tek kilit altında tutar.
use crate::{
    onbellek as bellek,
    surucu::{Surucu, onay},
    tur::{Action, Gorev, Row, Window, metin},
};
use anyhow::{Context, Result, bail, ensure};
use serde_json::{Value, json};
use std::{collections::HashSet, path::PathBuf, time::Instant};
use uuid::Uuid;

pub struct Oturum {
    pub surucu: Surucu,
    etkin: Option<(String, Vec<Row>)>,
    pub klasor: PathBuf,
}

#[derive(PartialEq)]
pub enum Kip {
    Uygula(Vec<Action>),
    Kaydet(Vec<Action>),
    Tekrar,
    Onizle,
    Planla,
}

impl Oturum {
    pub fn yeni(klasor: PathBuf) -> Self {
        Self {
            surucu: Surucu::yeni(None),
            etkin: None,
            klasor,
        }
    }
    pub fn sec(&mut self, pencere: Option<Window>) {
        self.etkin = None;
        self.surucu = Surucu::yeni(pencere);
    }
    pub fn sifirla(&mut self) -> Result<Value> {
        ensure!(self.surucu.pencere.is_none(), "Only the demo can be reset");
        self.sec(None);
        Ok(json!({"reset":true}))
    }
    pub async fn gozlem(&mut self) -> Result<Value> {
        self.etkin = None;
        onay(&self.surucu.pencere,"Share accessibility text from this window? Your client or model provider may receive it.").await?;
        let satirlar = self.surucu.oku().await?;
        let id = Uuid::new_v4().to_string();
        let hedefler: Vec<_> = satirlar
            .iter()
            .enumerate()
            .filter_map(|(i, r)| (!r.actions.is_empty()).then_some(i))
            .collect();
        let sonuc =
            json!({"snapshot":id,"text":metin(&satirlar),"targets":hedefler,"rows":satirlar});
        self.etkin = Some((id, satirlar));
        Ok(sonuc)
    }

    pub async fn calistir(&mut self, g: Gorev, kip: Kip) -> Result<Value> {
        let baslangic = Instant::now();
        let (id, ilk) = self.etkin.as_ref().context("Observe the window first")?;
        ensure!(id == &g.snapshot, "Invalid snapshot");
        let mut gorunum = self.surucu.oku().await?;
        if ilk != &gorunum {
            self.etkin = None;
            bail!("Stale snapshot. Observe again.")
        }
        if kip != Kip::Onizle {
            self.etkin = None
        }
        let kayitli = !matches!(kip, Kip::Uygula(_));
        let beklenen = g.doldur(&g.expected);
        let anahtar = bellek::anahtar(&self.surucu.pencere, &g, &gorunum)?;
        let mut cagri = 0;
        let mut tekrar = None;
        if kayitli {
            g.dogrula()?;
            ensure!(
                !bellek::kanit(&gorunum, &beklenen),
                "Expected result already present"
            );
            tekrar = bellek::oku(&self.klasor, &anahtar)?;
            if kip == Kip::Onizle {
                let adimlar: Vec<_> = tekrar
                    .iter()
                    .flatten()
                    .map(|s| json!({"op":s.op,"target":s.target}))
                    .collect();
                return Ok(
                    json!({"cache":if tekrar.is_some(){"hit"}else{"miss"},"cacheId":anahtar,"steps":adimlar}),
                );
            }
        }
        let eylemler = match kip {
            Kip::Uygula(a) => a,
            Kip::Kaydet(a) => {
                ensure!(tekrar.is_none(), "Already recorded. Use replay.");
                a
            }
            Kip::Tekrar | Kip::Planla => {
                if let Some(kayit) = &tekrar {
                    kayit
                        .iter()
                        .map(|s| s.eylem(&g))
                        .collect::<Result<Vec<_>>>()?
                } else if kip == Kip::Planla {
                    cagri = 1;
                    crate::model::planla(&g, &gorunum, &self.surucu.pencere).await?
                } else {
                    bail!("Cache miss. No actions performed.")
                }
            }
            Kip::Onizle => unreachable!(),
        };
        ensure!((1..=4).contains(&eylemler.len()), "Use one to four actions");
        let mut hedefler = HashSet::new();
        let mut yazildi = false;
        for eylem in &eylemler {
            eylem.dogrula(&gorunum)?;
            ensure!(hedefler.insert(eylem.hedef().0), "Repeated target");
            if kayitli && let Action::Type { text, .. } = eylem {
                ensure!(
                    Some(text) == g.value.as_ref(),
                    "Typed text must match the workflow value"
                );
                yazildi = true
            }
        }
        ensure!(
            !kayitli || yazildi == g.value.is_some(),
            "Invalid workflow variable"
        );
        let ilk = gorunum.clone();
        let mut adimlar = Vec::new();
        for (sira, eylem) in eylemler.iter().enumerate() {
            let (target, op) = eylem.hedef();
            ensure!(
                gorunum.get(target) == ilk.get(target),
                "Target changed. Stopping batch."
            );
            let mesaj = format!(
                "Apply this action?\n{}\n\nTarget\n{}",
                serde_json::to_string(eylem)?,
                serde_json::to_string(&gorunum[target])?
            );
            onay(&self.surucu.pencere, &mesaj).await?;
            gorunum = self.surucu.uygula(eylem, &gorunum).await?;
            let after = bellek::durum(&gorunum, &g)?;
            if let Some(kayit) = &tekrar {
                ensure!(
                    kayit[sira].after == after,
                    "Replay diverged after action {}. Stopped without retry.",
                    sira + 1
                );
            }
            adimlar.push(bellek::Adim {
                op: op.into(),
                target,
                after,
            });
        }
        let durum = if kayitli {
            ensure!(
                bellek::kanit(&gorunum, &beklenen),
                "Expected status missing. Actions already applied."
            );
            if tekrar.is_some() {
                "hit"
            } else {
                bellek::yaz(&self.klasor, &anahtar, adimlar)?;
                "stored"
            }
        } else {
            "off"
        };
        Ok(
            json!({"cache":durum,"cacheId":kayitli.then_some(anahtar),"actions":eylemler.len(),"turns":cagri,"images":0,
            "evidence":kayitli.then_some(beklenen),"elapsedMs":baslangic.elapsed().as_millis()}),
        )
    }
}

pub fn tek_sefer(snapshot: String) -> Gorev {
    Gorev {
        snapshot,
        template: String::new(),
        expected: String::new(),
        value: None,
    }
}
