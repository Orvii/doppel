//! D-Bus bağlantısı ve AT-SPI nesneleri işlem boyunca Rust içinde kalır.
use crate::tur::{Action, Row, Window};
use anyhow::{Context, Result, ensure};
use atspi::{
    AccessibilityConnection, Interface, ObjectRefOwned, Role, State,
    proxy::{accessible::ObjectRefExt, proxy_ext::ProxyExt},
    zbus::fdo::DBusProxy,
};
use std::collections::HashSet;
struct Node {
    object: ObjectRefOwned,
    parent: Option<(ObjectRefOwned, i32)>,
    click: Option<i32>,
}

async fn windows(
    bus: &AccessibilityConnection,
    filter: Option<u32>,
) -> Result<Vec<(Window, ObjectRefOwned)>> {
    let conn = bus.connection();
    let dbus = DBusProxy::new(conn).await?;
    let root = bus.root_accessible_on_registry().await?;
    let mut windows = vec![];
    for app in root.get_children().await? {
        let Some(name) = app.name() else { continue };
        let Ok(pid) = dbus
            .get_connection_unix_process_id(name.clone().into())
            .await
        else {
            continue;
        };
        if filter.is_some_and(|p| p != pid) {
            continue;
        }
        let proxy = app.as_accessible_proxy(conn).await?;
        let Ok(children) = proxy.get_children().await else {
            continue;
        };
        for child in children {
            if child.name() != app.name() {
                continue;
            }
            let proxy = child.as_accessible_proxy(conn).await?;
            let Ok(title) = proxy.name().await else {
                continue;
            };
            let window = format!("{}{}", name, child.path_as_str());
            windows.push((Window { pid, window, title }, child));
        }
    }
    Ok(windows)
}

async fn snapshot(
    bus: &AccessibilityConnection,
    root: ObjectRefOwned,
) -> Result<(Vec<Row>, Vec<Node>)> {
    let conn = bus.connection();
    let mut seen = HashSet::new();
    let mut stack = vec![(root.clone(), 0, None)];
    let mut rows = vec![];
    let mut nodes = vec![];
    while let Some((object, depth, parent)) = stack.pop() {
        if object.name() != root.name() || !seen.insert(object.path_as_str().to_string()) {
            continue;
        }
        ensure!(depth <= 40 && seen.len() <= 250, "Window too complex");
        let proxy = object.as_accessible_proxy(conn).await?;
        let (role, state, interfaces, name) = tokio::try_join!(
            proxy.get_role(),
            proxy.get_state(),
            proxy.get_interfaces(),
            proxy.name()
        )?;
        if role == Role::PasswordText || state.contains(State::Defunct) {
            continue;
        }
        let enabled = state.contains(State::Sensitive) && state.contains(State::Visible);
        let proxies = proxy.proxies().await?;
        let text = if interfaces.contains(Interface::Text) {
            let text = proxies.text().await?;
            text.get_text(0, text.character_count().await?.min(2000))
                .await?
        } else {
            String::new()
        };
        let mut actions = vec![];
        let mut click = None;
        if enabled && interfaces.contains(Interface::Action) {
            let list = proxies.action().await?.get_actions().await?;
            click = list
                .iter()
                .position(|a| {
                    matches!(
                        a.name.to_ascii_lowercase().as_str(),
                        "click" | "press" | "activate" | "toggle"
                    )
                })
                .map(|i| i as i32);
            if click.is_some() {
                actions.push("click".into())
            }
        }
        if enabled
            && interfaces.contains(Interface::EditableText)
            && state.contains(State::Editable)
            && !state.contains(State::ReadOnly)
        {
            actions.push("type".into());
        }
        if enabled && parent.is_some() && state.contains(State::Selectable) {
            actions.push("select".into())
        }
        let selected = state.contains(State::Selected);
        let text = if text == name { String::new() } else { text };
        rows.push(Row {
            path: object.path_as_str().into(),
            role: role.name().into(),
            name,
            text,
            selected,
            actions,
            depth,
        });
        let selection = interfaces.contains(Interface::Selection);
        let children = proxy.get_children().await?;
        ensure!(children.len() <= 250, "Window too complex");
        for (i, child) in children.into_iter().enumerate().rev() {
            stack.push((
                child,
                depth + 1,
                selection.then(|| (object.clone(), i as i32)),
            ));
        }
        nodes.push(Node {
            object,
            parent,
            click,
        });
    }
    // GTK liste öğesinin adı bazen yalnızca alt etikette bulunur.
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
    Ok((rows, nodes))
}

async fn perform(
    bus: &AccessibilityConnection,
    rows: &[Row],
    nodes: &[Node],
    action: Action,
) -> Result<()> {
    let (id, op) = action.hedef();
    let row = rows.get(id).context("Unknown target")?;
    ensure!(row.actions.iter().any(|a| a == op), "Unsupported action");
    let node = &nodes[id];
    let conn = bus.connection();
    let proxy = node.object.as_accessible_proxy(conn).await?;
    let proxies = proxy.proxies().await?;
    let ok = match action {
        Action::Click { .. } => {
            proxies
                .action()
                .await?
                .do_action(node.click.context("No click")?)
                .await?
        }
        Action::Type { text, .. } => {
            ensure!(
                !text.is_empty() && text.chars().count() <= 1000,
                "Invalid text length"
            );
            proxies
                .editable_text()
                .await?
                .set_text_contents(&text)
                .await?
        }
        Action::Select { .. } => {
            let (parent, index) = node.parent.as_ref().context("No selection container")?;
            let parent = parent.as_accessible_proxy(conn).await?;
            ensure!(
                parent.get_child_at_index(*index).await? == node.object,
                "Selection changed"
            );
            parent
                .proxies()
                .await?
                .selection()
                .await?
                .select_child(*index)
                .await?
        }
    };
    ensure!(ok, "AT-SPI action refused");
    Ok(())
}

pub async fn liste() -> Result<Vec<Window>> {
    let bus = AccessibilityConnection::new()
        .await
        .context("AT-SPI unavailable")?;
    Ok(windows(&bus, None)
        .await?
        .into_iter()
        .map(|(w, _)| w)
        .filter(|w| w.pid != std::process::id())
        .collect())
}

pub async fn pencere(hedef: &Window, islem: Option<(Action, &[Row])>) -> Result<Vec<Row>> {
    let bus = AccessibilityConnection::new()
        .await
        .context("AT-SPI unavailable")?;
    let (_, root) = windows(&bus, Some(hedef.pid))
        .await?
        .into_iter()
        .find(|(w, _)| w.window == hedef.window)
        .context("Window unavailable for this PID")?;
    let (rows, nodes) = snapshot(&bus, root).await?;
    if let Some((eylem, once)) = islem {
        ensure!(rows == once, "Window changed during approval");
        perform(&bus, &rows, &nodes, eylem).await?;
    }
    Ok(rows)
}
