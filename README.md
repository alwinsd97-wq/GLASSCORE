# GLASSCORE

**A local desktop control app for Windows.** Manage appearance, app shortcuts, window layouts, widgets and focus tasks in one place.

![GLASSCORE Workspace Studio browser preview](docs/workspace-studio.jpg)

*Screenshot of the 1.12.0 review build in browser mode. Live readings and Windows controls need the installed desktop app.*

Built with **Rust, Tauri 2, React and TypeScript**. Preferences and task data stay on the device; no account is required.

## Source status

The application source is in this repository:

- React interface: `src/App.tsx`
- Visual system: `src/globals.css`, `src/styles.css` and `src/professional.css`
- Overview and particle field in `src/WorkspaceStudio.tsx` and `src/components/ui/`
- Rust / Tauri backend: `src-tauri/src/lib.rs`
- Tauri entry point: `src-tauri/src/main.rs`

## Review build: 1.12.0

The overview combines an interactive particle field, illustrated tool shortcuts, a focus timer and live device information. Press **Ctrl+K** to search, use **Edit pins** to choose up to five tools, or expand the particle view and press **Esc** to return. The speaker button enables optional local sound effects. The pause button, reduced motion and Low power all retain a still view of the field.

Run `npm ci` followed by `npm run standalone` for an offline, single-file browser preview at `standalone/index.html`. The ordinary `npm run build` creates the desktop frontend in `dist/` and loads the 3D renderer on demand.

**Quick start for contributors:** download a Windows installer from a successful [GitHub Actions build](https://github.com/alwinsd97-wq/GLASSCORE/actions) (sign into GitHub; artifacts are retained for 14 days) or build from source below. This review branch is not a published stable release. The previous stable source remains 1.10.2 on main until reviewed.

**Browser-only preview**: from source, run `npm ci` and `npm run dev`. Press Ctrl+K to search tools, switch appearance profiles, tune glass, import an app backdrop, pin tools, and use Focus & tasks locally. Changing actual Windows wallpaper, local app launching, real system telemetry, and snapping application windows need the Windows installer.

See [Workspace Studio verification and native smoke checklist](docs/WORKSPACE_STUDIO.md) before merging.



### Implemented foundations

- Desktop dashboard and system telemetry.
- Eight visual styles, one selected accent and local blur/opacity/backdrop brightness controls.
- Local wallpaper gallery for up to four selected images; small previews are resized and retained only as needed. Choose an image as the GLASSCORE app backdrop or apply the original selected file to Windows separately. No third-party images are bundled.
- Optional animated wallpaper selection and playback controls through the official Lively command-line interface; Lively must be installed separately.
- In-app widget panels plus a separate always-on-top floating desktop widget window, local calendar and clock.
- App launcher with local shortcut discovery, favourites, recents and global hotkey.
- Native window enumeration and layout presets, including remembered layouts.
- Reversible Windows appearance presets with registry backup and restore.
- Focus timer, local tasks, quick actions and manual clipboard history.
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
