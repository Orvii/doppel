# Doppel

## Platform

Desktop application built with Tauri 2. A single Rust executable also serves MCP tools over standard input and output. The desktop renders bundled HTML, CSS and JavaScript.

## Workflow

A user chooses an accessible Linux or Windows window, reads numbered controls and approves actions. An MCP client can supply a batch directly. The desktop can request a batch from a configured model. Both paths validate the same target state and require approval for every action.

The offline form lets users try the workflow without granting desktop access. A second run can reuse the verified steps with a different value. The interface shows the evidence, cache result, model call count and action count.

## Limits

One window, one value and up to four distinct targets per batch. A mismatch stops execution. Previously applied actions remain in effect. The current drivers support Linux AT-SPI and Windows UI Automation. Visual perception, parallel desktops and remote control remain outside this implementation.
