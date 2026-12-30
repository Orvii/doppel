<p align="center">
  <img src="assets/brand/logo-animated.svg" width="64" height="64" alt="Doppel">
</p>

<h1 align="center">Doppel</h1>

<p align="center">
  <b>Tauri 2 · Rust · MCP</b><br>
  Control one Linux or Windows window through text. Replay a verified workflow with a different value.
</p>
<p align="center">
  <a href="README.tr.md">Türkçe</a> ·
  <a href="#run-doppel">Run Doppel</a> ·
  <a href="#connect-an-mcp-client">MCP</a> ·
  <a href="#development">Development</a>
</p>

<img src="assets/animations/text-only.svg" width="100%" alt="A preferences form mapped to numbered accessibility targets">

## Run Doppel

Doppel’s **Rust backend** lives in [src-tauri](src-tauri/). The Tauri webview displays [local HTML, CSS and JavaScript](ui/). The same executable provides the desktop app, the MCP server and the offline demo.

Use Rust stable with Cargo. On Linux, install the development packages for GTK 3 and WebKitGTK 4.1 (real window control requires AT-SPI and a session bus). On Windows, install Rust (`msvc`), Visual Studio C++ Build Tools, and WebView2 Runtime (real window control uses Windows UI Automation and a native Win32 approval dialog).

```sh
git clone https://github.com/Orvii/doppel.git
cd doppel/src-tauri
cargo build --locked
./target/debug/doppel --demo
./target/debug/doppel
```

On Windows PowerShell, you can also run from the repository root with `./Doppel.ps1 --demo` or `./Doppel.ps1`.

The CLI demo uses a temporary cache and a Rust form. It records typing **Orvii**, selecting **Green** and clicking **Save**. The next run uses **Berkay**. Both runs use scripted actions. The desktop's **Run demo** saves the record locally so you can try other names.

<details>
<summary>Watch the build and offline demo</summary>

<img src="assets/animations/installation.svg" width="100%" alt="Build with Cargo, run the tests and replay the demo">

</details>

## Connect an MCP client

```sh
./target/debug/doppel --mcp-config
./target/debug/doppel --windows
./target/debug/doppel --mcp-config --atspi "$PID" "$WINDOW_ID"   # Linux
./target/debug/doppel --mcp-config --uia "$PID" "$WINDOW_ID"     # Windows
```

The first command prints a demo configuration. For a real target, select one process and window from the second command, then use those IDs in the third. The **MCP** tab also generates configuration for the selected window. The client starts the same binary with `--mcp`, communicating over stdio.

| Tool | Purpose |
| --- | --- |
| `doppel_observe` | Get numbered window text and a single-use snapshot. |
| `doppel_act` | Execute up to four actions on distinct controls. |
| `doppel_preview` | Inspect a matching record without consuming the snapshot. |
| `doppel_record` | Apply the supplied steps and save them after checking the expected status. |
| `doppel_replay` | Replay a matching workflow. A miss leaves the window untouched. |
| `doppel_reset_demo` | Reset the built-in form. Available only in demo mode. |

Try asking your client to observe the demo, then call `doppel_record` with the latest snapshot.

```json
{
  "snapshot": "<UUID>",
  "template": "Save {value} in Green",
  "expected": "Saved {value} Green",
  "value": "Orvii",
  "actions": [
    {"op":"type","target":0,"text":"Orvii"},
    {"op":"select","target":2},
    {"op":"click","target":3}
  ]
}
```

Reset, observe and call `doppel_replay` with the new snapshot, the same template and expected status, and a new value. Omit `actions`.

## Action cache

<img src="assets/animations/action-cache.svg" width="100%" alt="Illustrative model planning and cached replay">

A match requires the same window, process, initial state, template and expected result. Each replay checks intermediate state. A mismatch stops further actions. Earlier actions stay applied. The illustration shows example timing. An MCP client may make its own model calls.

Records in the system cache under `orvii-doppel/rust-v1` contain step types, target indices and digests. Use the **Action cache** tab or `--cache-list` and `--cache-forget FULL_ID`.

## Optional model

For **Run workflow** on a real window, set `DOPPEL_BASE_URL`, `DOPPEL_MODEL` and `DOPPEL_API_KEY` in the launching environment. On a cache miss the Rust client can request one batch from an OpenAI-compatible Chat Completions endpoint (including the optional local Go AI router in [ai-gateway](ai-gateway/) on `http://127.0.0.1:8787/v1`). Use HTTPS or local loopback HTTP. **Replay** never contacts the provider.

Choose a non-sensitive test window. Review the local approval before sharing window text and before each action. Verify that the result matches the expected status. A visible label alone cannot prove an external operation succeeded.

## Development

The current drivers work with one accessible Linux (AT-SPI) or Windows (UI Automation) window. Each recorded batch supports one value and up to four distinct targets. Independent desktops, OCR and remote control remain outside this version.

Run the following checks in `src-tauri/`. You can also run the offline demo from the repository root with `./Doppel.sh --demo` (Linux) or `./Doppel.ps1 --demo` (Windows), or verify inside Docker via `docker compose --profile build up --build rust-linux-check`.

```sh
cargo fmt --check
cargo test --locked
cargo clippy --locked --all-targets -- -D warnings
```

<details>
<summary><b>How Doppel checks and replays actions</b></summary>

<img src="assets/animations/agent-harness.svg" width="100%" alt="Rust workflow engine">

<img src="assets/animations/workflow-replay.svg" width="100%" alt="Local cache record">

<img src="assets/animations/safety.svg" width="100%" alt="A changed button stops the workflow">

</details>

### Design gallery

The following animations explore possible interfaces. They illustrate concepts beyond the current release. Open [the gallery](assets/preview.html) locally to replay all the scenes.

<details>
<summary><b>Concepts and example prompts</b></summary>

<img src="assets/animations/hero.svg" width="100%" alt="Organizing documents">

<img src="assets/animations/prompt-demo.svg" width="100%" alt="Prompt examples">

<img src="assets/animations/perception.svg" width="100%" alt="Visual input concepts">

<img src="assets/animations/parallel-desktops.svg" width="100%" alt="Independent workspaces">

</details>

<details>
<summary>Agent expression studies</summary>

<img src="varliklar/onizleme/ajan.gif" width="100%" alt="Doppel">

</details>

<img src="assets/animations/footer.svg" width="100%" alt="Doppel · Orvii">

[MIT license](LICENSE)
