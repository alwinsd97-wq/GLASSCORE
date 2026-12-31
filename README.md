# GLASSCORE

**Make Windows feel like yours.** A personal desktop studio that brings appearance, tools and focus together without a cloud account.

![GLASSCORE Workspace Studio browser preview](docs/workspace-studio.jpg)

*Screenshot of the 1.11.0 review build. The browser preview does not fabricate native system readings or modify Windows settings.*

A local-first Windows desktop customization environment built with **Rust, Tauri 2, React and TypeScript**. GLASSCORE combines a cyberpunk / Liquid Glass interface with desktop widgets, wallpaper controls, window layouts, a power launcher, focus tools, quick actions and carefully scoped Windows integrations.

## Source status

The application source is in this repository:

- React interface: `src/App.tsx`
- Visual system: `src/styles.css`
- Rust / Tauri backend: `src-tauri/src/lib.rs`
- Tauri entry point: `src-tauri/src/main.rs`

## Review build: 1.11.0

The next release candidate adds an editorial Workspace Studio, a responsive 12-column editorial grid, a restrained single active accent, an on-demand WebGL light field (static CSS fallback), three one-click app appearance scenes, five persistent favorite tool shortcuts, a keyboard-first command palette, and compact module pages. It also reduces CPU/RAM polling in low-power mode and fixes floating-widget versus main-window close behavior.

**Quick start for contributors:** download a Windows installer from a successful [GitHub Actions build](https://github.com/alwinsd97-wq/GLASSCORE/actions) (sign into GitHub; artifacts are retained for 14 days) or build from source below. This review branch is not a published stable release. The previous stable source remains 1.10.2 on main until reviewed.

**Browser-only preview**: from source, run `npm ci` and `npm run dev`. Press Ctrl+K to search tools, switch scenes, pin favorites, and use Focus & Tasks locally. Wallpaper changes, local launcher, real system telemetry, and snapping application windows need the Windows installer.

See [Workspace Studio verification and native smoke checklist](docs/WORKSPACE_STUDIO.md) before merging.



### Implemented foundations

- Desktop dashboard and system telemetry.
- Eight appearance profiles and configurable accents.
- Static wallpaper selection and apply.
- Optional animated wallpaper selection and playback controls through the official Lively command-line interface; Lively must be installed separately.
- In-app widget panels plus a separate always-on-top floating desktop widget window, local calendar and clock.
- Power Launcher with local shortcut discovery, favourites, recents and global hotkey.
- Native window enumeration and layout presets, including remembered layouts.
- Reversible Windows appearance presets with registry backup and restore.
- Focus timer, local tasks, quick actions and manual clipboard vault.
- System tray with show/quit and optional minimize-to-tray.
- Optional per-user Windows sign-in startup registration, reversible from settings and limited to the installed release build.
- Browser preview with native-only features clearly gated.

GLASSCORE does not replace Explorer or the Windows taskbar, and does not modify Smooth configuration. The Lively adapter does not bundle, fork or copy Lively; it sends local media paths to an existing Lively installation using its documented command-line controls.

## Platform support

- **Windows 11:** target platform.
- **Windows 10 version 1709 (build 16299) or later:** target platform with a supported Microsoft Edge WebView2 Runtime.
- **Windows 8 / 8.1:** not supported by the current Tauri 2 + modern WebView2 build. A separate legacy host/runtime would require independent maintenance and real testing.

A successful CI build is not the same as runtime validation. Windows compatibility claims must be based on actual build and runtime tests.

## Build from source

Requirements: Windows 10 1709+ or Windows 11, WebView2 Runtime, Node.js 20.19+ or 22.12+, Rust stable with MSVC, and Visual Studio Build Tools with Desktop development with C++.

```powershell
npm ci
npm run build
npm run tauri:dev
```

Create the Windows installer:

```powershell
npm run tauri:build
```

## Project documentation

- [Windows installation guide](GLASSCORE-WINDOWS-INSTALL.txt)
- [Windows compatibility notice](WINDOWS-COMPATIBILITY.txt)
- [Changelog](CHANGELOG.md)
- [Implementation plan](PLAN.md)
- [Lively command-line controls](https://github.com/lively-community/lively/wiki/Command-Line-Controls)
- [Drapeo feature reference audit](docs/DRAPEO_REFERENCE.md)
- [Seelen UI reference audit](docs/SEELEN_UI_REFERENCE_AUDIT.md)
- [1.10.1 reliability audit](docs/RELIABILITY_AUDIT_1.10.1.md)

## Safety principles

System-changing controls are scoped to explicit, reversible actions. No process injection, Explorer replacement or shell replacement is part of this project. Clipboard capture is manual, and the launcher indexes local shortcuts.

## License

MIT. See [LICENSE](LICENSE).
