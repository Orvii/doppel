//! Gerçek ikiliyi stdio üzerinden çağırarak protokol taşımasını ve araç sınırını ölçer.
use serde_json::{Value, json};
use std::{
    io::{BufRead, BufReader, Write},
    process::{Command, Stdio},
};

fn dene(hedef: &[&str]) {
    let dizin = tempfile::tempdir().unwrap();
    let mut surec = Command::new(env!("CARGO_BIN_EXE_doppel"))
        .arg("--mcp")
        .args(hedef)
        .env("XDG_CACHE_HOME", dizin.path())
        .env("HOME", dizin.path())
        .env("DOPPEL_CACHE_DIR", dizin.path())
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .spawn()
        .unwrap();
    let mut giris = surec.stdin.take().unwrap();
    let mut cikis = BufReader::new(surec.stdout.take().unwrap());
    let mut id = 0;
    let mut cagir = |yol: &str, param: Value| -> Value {
        id += 1;
        let bildirim = yol.starts_with("notifications/");
        let mut mesaj = json!({"jsonrpc":"2.0","method":yol,"params":param});
        if !bildirim {
            mesaj["id"] = json!(id);
        }
        writeln!(giris, "{mesaj}").unwrap();
        if bildirim {
            return Value::Null;
        }
        let mut satir = String::new();
        assert!(cikis.read_line(&mut satir).unwrap() > 0);
        let y: Value = serde_json::from_str(&satir).unwrap();
        assert_eq!(y["id"], id);
        assert!(y.get("error").is_none(), "{y}");
        y["result"].clone()
    };
    cagir(
        "initialize",
        json!({"protocolVersion":"2025-11-25","capabilities":{},"clientInfo":{"name":"test","version":"1"}}),
    );
    cagir("notifications/initialized", json!({}));
    let araclar = cagir("tools/list", json!({}));
    assert_eq!(
        araclar["tools"].as_array().unwrap().len(),
        if hedef.is_empty() { 6 } else { 5 }
    );
    if hedef.is_empty() {
        let mut arac = |ad: &str, p: Value| {
            let yanit = cagir("tools/call", json!({"name":ad,"arguments":p}));
            assert_ne!(yanit["isError"], true, "{yanit}");
            yanit["structuredContent"].clone()
        };
        let gor = arac("doppel_observe", json!({}));
        let mut g = json!({"snapshot":gor["snapshot"],"template":"Save {value}","value":"Ada","expected":"Saved {value} Green"});
        assert_eq!(arac("doppel_preview", g.clone())["cache"], "miss");
        let mut k = g.clone();
        k["actions"] = json!([{"op":"type","target":0,"text":"Ada"},{"op":"select","target":2},{"op":"click","target":3}]);
        assert_eq!(arac("doppel_record", k)["cache"], "stored");
        arac("doppel_reset_demo", json!({}));
        g["snapshot"] = arac("doppel_observe", json!({}))["snapshot"].clone();
        g["value"] = json!("İzmir");
        let y = arac("doppel_replay", g);
        assert_eq!(y["evidence"], "Saved İzmir Green");
        assert_eq!(y["turns"], 0);
        assert_eq!(y["cache"], "hit");
    }
    drop(giris);
    assert!(surec.wait().unwrap().success());
}
#[test]
fn mcp_demo() {
    dene(&[])
}
#[test]
fn mcp_pencere_icin_demo_araci_yok() {
    dene(&["--atspi", "1001", ":1.1/test"]);
    dene(&["--uia", "1001", "hwnd:0x1234"]);
}
