# Drapeo reference audit — GLASSCORE 1.8.0

The public Drapeo repository contains a compiled Windows installer, README documentation and preview images, but does not expose its Rust/application source tree or a repository licence. GLASSCORE therefore does not copy Drapeo source code, assets, branding or implementation. The work here is an independent implementation of general desktop-shell ideas using GLASSCORE's existing Tauri + Rust + React architecture.

## Feature comparison

| Drapeo capability | GLASSCORE status | Integration / limitation |
|---|---|---|
| Desktop dashboard | Existing | GLASSCORE Overview provides CPU/RAM and session status. |
| Dynamic Island | Added in 1.8.0 | In-app status pill with local clock and quick panel; not a separate Windows overlay. |
| App dock | Added in 1.8.0 | Floating in-app navigation dock; does not modify the Windows taskbar. |
| Start menu / app search | Existing | Local Start Menu/Desktop shortcuts, favourites, recent launches and global shortcut. |
| Quick actions | Added | Routes to implemented GLASSCORE modules. |
| Tasks and focus timer | Added | Local task list and configurable focus timer. |
| Clock and calendar | Added | Device-local clock and month grid. |
| Clipboard history | Added | Explicit user-triggered text capture, local-only, bounded history; no background watcher. |
| Notifications | Added | Local app-event notification centre; does not ingest all Windows notifications. |
| Wallpaper picker | Existing | Static local image selection and Windows wallpaper application. |
| Window layouts | Existing partial | Lists visible top-level windows and supports safe arrangements. |
| Visual styles | Expanded | Eight profiles: Cyberpunk, Liquid Glass, Material, Arcade, Windows 11, Neo, Nothing and Matte. |
| Per-app volume mixer | Roadmap | Requires Windows audio-session and endpoint APIs plus device testing. |
| Native overlays | Roadmap | Requires lifecycle, multi-monitor, DPI, taskbar coexistence and safe-exit work. |

## GLASSCORE guardrails

- Keep Windows taskbar and Smooth untouched.
- Clipboard capture remains manual.
- System-changing controls require explicit confirmation, backup and rollback.
- Avoid high-frequency polling and expensive visual effects on low-end hardware.
- Do not copy third-party source, artwork or branding without a compatible license.

## Validation still required

Full dependency-backed frontend build, Cargo tests/checks, Windows installer build and runtime testing on Windows 11 remain outstanding.
