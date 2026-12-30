//! Windows UI Automation (UIA) bağlantısı ve eylem doğrulaması işlem boyunca Rust içinde kalır.
use crate::tur::{Action, Row, Window};
use anyhow::{Context, Result, ensure};
use std::ffi::c_void;
use windows::{
    Win32::{
        Foundation::{BOOL, HWND, LPARAM},
        System::Com::{
            CLSCTX_INPROC_SERVER, COINIT_MULTITHREADED, CoCreateInstance, CoInitializeEx,
            CoUninitialize,
        },
        UI::{
            Accessibility::{
                CUIAutomation, IUIAutomation, IUIAutomationElement, IUIAutomationInvokePattern,
                IUIAutomationSelectionItemPattern, IUIAutomationTogglePattern,
                IUIAutomationValuePattern, UIA_ButtonControlTypeId, UIA_CONTROLTYPE_ID,
                UIA_CheckBoxControlTypeId, UIA_ComboBoxControlTypeId, UIA_DocumentControlTypeId,
                UIA_EditControlTypeId, UIA_HyperlinkControlTypeId, UIA_InvokePatternId,
                UIA_ListControlTypeId, UIA_ListItemControlTypeId, UIA_MenuItemControlTypeId,
                UIA_PaneControlTypeId, UIA_RadioButtonControlTypeId, UIA_SelectionItemPatternId,
                UIA_StatusBarControlTypeId, UIA_TabItemControlTypeId, UIA_TextControlTypeId,
                UIA_TogglePatternId, UIA_TreeItemControlTypeId, UIA_ValuePatternId,
                UIA_WindowControlTypeId,
            },
            WindowsAndMessaging::{
                EnumWindows, GetWindowTextLengthW, GetWindowTextW, GetWindowThreadProcessId,
                IsWindow, IsWindowVisible,
            },
        },
    },
    core::BSTR,
};

const MAX_DERINLIK: usize = 40;
const MAX_DUGUM: usize = 250;

// Her spawn_blocking iş parçacığında COM oturumunu açıp kapatır.
struct ComGuard(bool);

impl ComGuard {
    fn baslat() -> Result<Self> {
        let hr = unsafe { CoInitializeEx(None, COINIT_MULTITHREADED) };
        if hr.is_ok() {
            Ok(Self(true))
        } else {
            // İş parçacığı zaten başka bir COM apartmanındaysa kapatma yapmadan devam et.
            Ok(Self(false))
        }
    }
}

impl Drop for ComGuard {
    fn drop(&mut self) {
        if self.0 {
            unsafe { CoUninitialize() };
        }
    }
}

#[derive(Clone, Copy)]
enum ClickKind {
    Invoke,
    Toggle,
}

struct Node {
    element: IUIAutomationElement,
    click: Option<ClickKind>,
}

fn hwnd_kimlik(hwnd: HWND) -> String {
    format!("hwnd:0x{:x}", hwnd.0 as usize)
}

fn parse_hwnd(kimlik: &str) -> Result<HWND> {
    let hex = kimlik
        .strip_prefix("hwnd:0x")
        .context("Invalid Windows handle identifier")?;
    let deger = usize::from_str_radix(hex, 16).context("Invalid Windows handle value")?;
    ensure!(deger != 0, "Null window handle");
    Ok(HWND(deger as *mut c_void))
}

#[allow(non_upper_case_globals)]
fn rol_adi(tur: UIA_CONTROLTYPE_ID) -> &'static str {
    match tur {
        UIA_ButtonControlTypeId => "button",
        UIA_CheckBoxControlTypeId => "check box",
        UIA_ComboBoxControlTypeId => "combo box",
        UIA_DocumentControlTypeId => "document",
        UIA_EditControlTypeId => "entry",
        UIA_HyperlinkControlTypeId => "link",
        UIA_ListControlTypeId => "list",
        UIA_ListItemControlTypeId => "list item",
        UIA_MenuItemControlTypeId => "menu item",
        UIA_PaneControlTypeId => "panel",
        UIA_RadioButtonControlTypeId => "radio button",
        UIA_StatusBarControlTypeId => "status",
        UIA_TabItemControlTypeId => "tab",
        UIA_TextControlTypeId => "label",
        UIA_TreeItemControlTypeId => "tree item",
        UIA_WindowControlTypeId => "window",
        _ => "control",
    }
}

fn pencere_baslik(hwnd: HWND) -> String {
    let len = unsafe { GetWindowTextLengthW(hwnd) };
    if len <= 0 {
        return String::new();
    }
    let mut buf = vec![0u16; (len as usize) + 1];
    let okunan = unsafe { GetWindowTextW(hwnd, &mut buf) };
    if okunan <= 0 {
        return String::new();
    }
    String::from_utf16_lossy(&buf[..okunan as usize])
}

unsafe extern "system" fn enum_callback(hwnd: HWND, lparam: LPARAM) -> BOOL {
    let liste = unsafe { &mut *(lparam.0 as *mut Vec<Window>) };
    if !unsafe { IsWindowVisible(hwnd) }.as_bool() {
        return BOOL(1);
    }
    let title = pencere_baslik(hwnd);
    if title.trim().is_empty() {
        return BOOL(1);
    }
    let mut pid = 0u32;
    unsafe { GetWindowThreadProcessId(hwnd, Some(&mut pid)) };
    if pid == 0 || pid == std::process::id() {
        return BOOL(1);
    }
    liste.push(Window {
        pid,
        window: hwnd_kimlik(hwnd),
        title,
    });
    BOOL(1)
}

fn liste_senkron() -> Result<Vec<Window>> {
    let mut sonuc: Vec<Window> = Vec::new();
    unsafe {
        EnumWindows(
            Some(enum_callback),
            LPARAM(&mut sonuc as *mut Vec<Window> as isize),
        )
    }
    .context("Windows enumeration failed")?;
    Ok(sonuc)
}

fn snapshot_senkron(
    uia: &IUIAutomation,
    root: IUIAutomationElement,
) -> Result<(Vec<Row>, Vec<Node>)> {
    let walker = unsafe { uia.ControlViewWalker() }.context("UI Automation walker unavailable")?;
    let mut stack = vec![(root, 0usize, String::from("/uia"))];
    let mut rows = Vec::new();
    let mut nodes = Vec::new();

    while let Some((element, depth, path)) = stack.pop() {
        ensure!(
            depth <= MAX_DERINLIK && rows.len() < MAX_DUGUM,
            "Window too complex"
        );

        // Parola alanları hiçbir koşulda okunmaz veya paylaşılmaz.
        if unsafe { element.CurrentIsPassword() }
            .map(|b| b.as_bool())
            .unwrap_or(false)
        {
            continue;
        }

        let enabled = unsafe { element.CurrentIsEnabled() }
            .map(|b| b.as_bool())
            .unwrap_or(false);
        let offscreen = unsafe { element.CurrentIsOffscreen() }
            .map(|b| b.as_bool())
            .unwrap_or(false);
        let active = enabled && !offscreen;

        let role = unsafe { element.CurrentControlType() }
            .map(rol_adi)
            .unwrap_or("control");
        let name = unsafe { element.CurrentName() }
            .map(|b| b.to_string())
            .unwrap_or_default();

        let mut actions = Vec::new();
        let mut click = None;
        let mut text = String::new();
        let mut selected = false;

        if active {
            if unsafe {
                element.GetCurrentPatternAs::<IUIAutomationInvokePattern>(UIA_InvokePatternId)
            }
            .is_ok()
            {
                click = Some(ClickKind::Invoke);
                actions.push("click".into());
            } else if unsafe {
                element.GetCurrentPatternAs::<IUIAutomationTogglePattern>(UIA_TogglePatternId)
            }
            .is_ok()
            {
                click = Some(ClickKind::Toggle);
                actions.push("click".into());
            }
        }

        if let Ok(val_pat) =
            unsafe { element.GetCurrentPatternAs::<IUIAutomationValuePattern>(UIA_ValuePatternId) }
        {
            if let Ok(v) = unsafe { val_pat.CurrentValue() } {
                text = v.to_string().chars().take(2000).collect();
            }
            let readonly = unsafe { val_pat.CurrentIsReadOnly() }
                .map(|b| b.as_bool())
                .unwrap_or(true);
            if active && !readonly {
                actions.push("type".into());
            }
        }

        if let Ok(sel_pat) = unsafe {
            element.GetCurrentPatternAs::<IUIAutomationSelectionItemPattern>(
                UIA_SelectionItemPatternId,
            )
        } {
            selected = unsafe { sel_pat.CurrentIsSelected() }
                .map(|b| b.as_bool())
                .unwrap_or(false);
            if active {
                actions.push("select".into());
            }
        }

        let text = if text == name { String::new() } else { text };

        // Çocukları ters sırada yığına ekleyerek ağaç sırasını koru.
        let mut children = Vec::new();
        if let Ok(mut child) = unsafe { walker.GetFirstChildElement(&element) } {
            loop {
                children.push(child.clone());
                ensure!(children.len() <= MAX_DUGUM, "Window too complex");
                match unsafe { walker.GetNextSiblingElement(&child) } {
                    Ok(next) => child = next,
                    Err(_) => break,
                }
            }
        }
        for (i, child) in children.into_iter().enumerate().rev() {
            stack.push((child, depth + 1, format!("{path}/{i}")));
        }

        rows.push(Row {
            path,
            role: role.into(),
            name,
            text,
            selected,
            actions,
            depth,
        });
        nodes.push(Node { element, click });
    }

    etiket_tamamla(&mut rows);
    Ok((rows, nodes))
}

// Bazı Windows UIA liste öğelerinin adı yalnızca alt Text düğümünde bulunur.
fn etiket_tamamla(rows: &mut [Row]) {
    for i in 1..rows.len() {
        let (once, sonra) = rows.split_at_mut(i);
        let satir = &mut once[i - 1];
        let alt = &sonra[0];
        if satir.name.is_empty()
            && satir.actions.iter().any(|a| a == "select")
            && alt.depth == satir.depth + 1
            && alt.role == "label"
        {
            satir.name = if alt.name.is_empty() {
                alt.text.clone()
            } else {
                alt.name.clone()
            };
        }
    }
}

fn uygula_senkron(rows: &[Row], nodes: &[Node], action: Action) -> Result<()> {
    let (id, op) = action.hedef();
    let row = rows.get(id).context("Unknown target")?;
    ensure!(row.actions.iter().any(|a| a == op), "Unsupported action");
    let node = &nodes[id];

    match action {
        Action::Click { .. } => match node.click.context("No click pattern")? {
            ClickKind::Invoke => {
                let pat: IUIAutomationInvokePattern =
                    unsafe { node.element.GetCurrentPatternAs(UIA_InvokePatternId) }
                        .context("InvokePattern unavailable")?;
                unsafe { pat.Invoke() }.context("UI Automation Invoke failed")?;
            }
            ClickKind::Toggle => {
                let pat: IUIAutomationTogglePattern =
                    unsafe { node.element.GetCurrentPatternAs(UIA_TogglePatternId) }
                        .context("TogglePattern unavailable")?;
                unsafe { pat.Toggle() }.context("UI Automation Toggle failed")?;
            }
        },
        Action::Type { text, .. } => {
            ensure!(
                !text.is_empty() && text.chars().count() <= 1000 && !text.contains('\0'),
                "Invalid text length"
            );
            let pat: IUIAutomationValuePattern =
                unsafe { node.element.GetCurrentPatternAs(UIA_ValuePatternId) }
                    .context("ValuePattern unavailable")?;
            let readonly = unsafe { pat.CurrentIsReadOnly() }
                .map(|b| b.as_bool())
                .unwrap_or(true);
            ensure!(!readonly, "Target control is read-only");
            unsafe { pat.SetValue(&BSTR::from(text.as_str())) }
                .context("UI Automation SetValue failed")?;
        }
        Action::Select { .. } => {
            let pat: IUIAutomationSelectionItemPattern =
                unsafe { node.element.GetCurrentPatternAs(UIA_SelectionItemPatternId) }
                    .context("SelectionItemPattern unavailable")?;
            unsafe { pat.Select() }.context("UI Automation Select failed")?;
        }
    }
    Ok(())
}

fn pencere_senkron(hedef: &Window, islem: Option<(Action, Vec<Row>)>) -> Result<Vec<Row>> {
    let _com = ComGuard::baslat()?;
    let hwnd = parse_hwnd(&hedef.window)?;
    ensure!(unsafe { IsWindow(hwnd) }.as_bool(), "Window unavailable");

    let mut pid = 0u32;
    unsafe { GetWindowThreadProcessId(hwnd, Some(&mut pid)) };
    ensure!(
        pid == hedef.pid && pid != std::process::id(),
        "Window unavailable for this PID"
    );

    let uia: IUIAutomation =
        unsafe { CoCreateInstance(&CUIAutomation, None, CLSCTX_INPROC_SERVER) }
            .context("UI Automation unavailable")?;
    let root =
        unsafe { uia.ElementFromHandle(hwnd) }.context("Window element unavailable in UIA")?;

    let (rows, nodes) = snapshot_senkron(&uia, root)?;
    if let Some((eylem, once)) = islem {
        ensure!(rows == once, "Window changed during approval");
        uygula_senkron(&rows, &nodes, eylem)?;
    }
    Ok(rows)
}

pub async fn liste() -> Result<Vec<Window>> {
    tokio::task::spawn_blocking(liste_senkron)
        .await
        .map_err(|e| anyhow::anyhow!("Window list task failed: {e}"))?
}

pub async fn pencere(hedef: &Window, islem: Option<(Action, &[Row])>) -> Result<Vec<Row>> {
    let hedef = hedef.clone();
    let islem = islem.map(|(a, r)| (a, r.to_vec()));
    tokio::task::spawn_blocking(move || pencere_senkron(&hedef, islem))
        .await
        .map_err(|e| anyhow::anyhow!("UI Automation task failed: {e}"))?
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn hwnd_kimlik_ayristirma() {
        assert!(parse_hwnd("hwnd:0x1234").is_ok());
        assert!(parse_hwnd("hwnd:0x0").is_err());
        assert!(parse_hwnd(":1.42/org/a11y").is_err());
    }

    #[test]
    fn rol_esleme() {
        assert_eq!(rol_adi(UIA_ButtonControlTypeId), "button");
        assert_eq!(rol_adi(UIA_EditControlTypeId), "entry");
        assert_eq!(rol_adi(UIA_ListItemControlTypeId), "list item");
    }

    #[test]
    fn liste_ogesi_alt_etiket_tamamlar() {
        let mut rows = vec![
            Row {
                path: "/uia/0".into(),
                role: "list item".into(),
                name: String::new(),
                text: String::new(),
                selected: false,
                actions: vec!["select".into()],
                depth: 1,
            },
            Row {
                path: "/uia/0/0".into(),
                role: "label".into(),
                name: "Green".into(),
                text: String::new(),
                selected: false,
                actions: vec![],
                depth: 2,
            },
        ];
        etiket_tamamla(&mut rows);
        assert_eq!(rows[0].name, "Green");
    }
}
