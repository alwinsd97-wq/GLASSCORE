# Seelen UI reference audit — GLASSCORE 1.9.0

Reviewed repository: https://github.com/eythaann/Seelen-UI

## License and reuse boundary

Seelen UI is published under AGPL-3.0. GLASSCORE 1.9.0 does not copy Seelen source files, artwork, branding or proprietary assets. It independently implements selected general desktop-management ideas in its existing Tauri + Rust + React codebase. Any future incorporation of AGPL-covered code requires a license review and compliance with source-availability, notice and licensing obligations.

Drapeo remains a separate visual/feature reference only: its public repository exposes an installer, README and previews, not its application source or a public source license.

## Strong ideas worth adopting

| Seelen UI capability | GLASSCORE treatment |
|---|---|
| Declarative tiling layouts | Expanded native presets in 1.9.0: top/bottom halves, two-thirds columns, one-third side columns, corners, centre and maximize. |
| Keyboard-first launcher | Retain Power Launcher, global shortcut, favourites, recent list and focus mode. |
| CSS/JSON theme system | Retain eight visual profiles; theme-pack import/export remains future work. |
| Dynamic wallpaper accent | Future design goal, pending local processing, caching, contrast and low-power tests. |
| Plugin/widget SDK | Future architecture direction; current widgets are first-party in-app panels. |
| Multi-monitor-aware shell | Native milestone requiring DPI and topology validation. |

## Engineering guardrails

- Keep Explorer/taskbar fallback and make shell integration opt-in only after recovery testing.
- Window management must handle DPI scaling, mixed-refresh monitors, work areas, fullscreen apps and display hot-plugging.
- Third-party widgets/plugins require capability boundaries, permission prompts, schema validation and crash isolation.
- Theme packs must validate CSS/JSON and preserve readable contrast.
- Do not silently replace Windows flyouts, Alt+Tab, Start, taskbar or virtual desktops.
- Any AGPL code reuse must retain notices, provide corresponding source and undergo license review.

## Validation boundary

This is a feature/documentation review, not a full source-code security audit or exhaustive runtime test. GLASSCORE's window presets need Windows build and runtime validation before being called production-verified.
