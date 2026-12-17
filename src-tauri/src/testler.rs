//! Önbellek hataları ve geçersiz anlık görüntüler yeni bir işleme dönüşmemeli.
use super::*;

fn yeni() -> (tempfile::TempDir, Oturum) {
    let dizin = tempfile::tempdir().unwrap();
    let o = Oturum::yeni(dizin.path().into());
    (dizin, o)
}
async fn gor(o: &mut Oturum) -> String {
    o.gozlem().await.unwrap()["snapshot"]
        .as_str()
        .unwrap()
        .into()
}

#[tokio::test]
async fn farkli_degerle_diskten_tekrar() {
    let (dizin, mut o) = yeni();
    let ilk = demo(&mut o, "Orvii".into()).await.unwrap();
    assert_eq!(ilk["cache"], "stored");
    let dosya = dizin
        .path()
        .join(format!("{}.json", ilk["cacheId"].as_str().unwrap()));
    let metin = std::fs::read_to_string(dosya).unwrap();
    for gizli in ["Orvii", "Save", "Green", "Name"] {
        assert!(!metin.contains(gizli));
    }
    let mut yeni = Oturum::yeni(dizin.path().into());
    for ad in ["Berkay", "İzmir", "a", "O\"rvi", "{value}"] {
        let r = demo(&mut yeni, ad.into()).await.unwrap();
        assert_eq!(r["cache"], "hit");
        assert_eq!(r["cacheId"], ilk["cacheId"]);
        assert_eq!(r["evidence"], format!("Saved {ad} Green"));
        assert_eq!(r["turns"], 0);
        assert_eq!(r["images"], 0);
    }
}

#[tokio::test]
async fn onizleme_ve_basarisiz_tekrar_yazmaz() {
    let (_d, mut o) = yeni();
    let (g, _) = deneme("Ad".into(), gor(&mut o).await);
    let ilk = o.surucu.oku().await.unwrap();
    assert_eq!(
        o.calistir(g.clone(), Kip::Onizle).await.unwrap()["cache"],
        "miss"
    );
    assert!(o.calistir(g, Kip::Tekrar).await.is_err());
    assert_eq!(ilk, o.surucu.oku().await.unwrap());
    assert!(onbellek::liste(&o.klasor).unwrap().is_empty());
}

#[tokio::test]
async fn eski_kimlik_ve_yinelenen_hedefler() {
    let (_d, mut o) = yeni();
    let (g, mut a) = deneme("Ad".into(), gor(&mut o).await);
    let simdi = gor(&mut o).await;
    let ilk = o.surucu.oku().await.unwrap();
    assert!(o.calistir(g, Kip::Kaydet(a.clone())).await.is_err());
    a.push(Action::Click { target: 3 });
    assert!(
        o.calistir(oturum::tek_sefer(simdi), Kip::Uygula(a))
            .await
            .is_err()
    );
    assert_eq!(ilk, o.surucu.oku().await.unwrap());
}

#[tokio::test]
async fn girdi_basari_kaniti_sayilmaz() {
    let (_d, mut o) = yeni();
    let (mut g, a) = deneme("Saved".into(), gor(&mut o).await);
    g.expected = "Saved".into();
    assert!(
        o.calistir(g, Kip::Kaydet(vec![a[0].clone()]))
            .await
            .is_err()
    );
    assert!(onbellek::liste(&o.klasor).unwrap().is_empty());
}

#[tokio::test]
async fn bozuk_kayit_ilk_eylemden_once_durdurur() {
    let (_d, mut o) = yeni();
    let ilk = demo(&mut o, "Orvii".into()).await.unwrap();
    let id = ilk["cacheId"].as_str().unwrap();
    let yol = o.klasor.join(format!("{id}.json"));
    std::fs::write(yol, "{}").unwrap();
    assert!(demo(&mut o, "Berkay".into()).await.is_err());
    assert!(o.surucu.oku().await.unwrap()[0].text.is_empty());
    assert!(onbellek::sil(&o.klasor, "../foo").is_err());
    onbellek::sil(&o.klasor, id).unwrap();
    assert!(onbellek::liste(&o.klasor).unwrap().is_empty());
}

#[tokio::test]
async fn kip_ve_satirlar_kontrol_edilir() {
    let (_d, mut o) = yeni();
    let (g, a) = deneme("Ada".into(), gor(&mut o).await);
    o.surucu
        .uygula(&a[0], &o.surucu.oku().await.unwrap())
        .await
        .unwrap();
    assert!(
        o.calistir(g, Kip::Kaydet(a))
            .await
            .unwrap_err()
            .to_string()
            .contains("Stale")
    );
    assert!(serde_json::from_str::<Istek>(r#"{"op":"demo","value":"Ada","pid":2}"#).is_err());
    assert!(serde_json::from_str::<Action>(r#"{"op":"shell","target":1}"#).is_err());
}
