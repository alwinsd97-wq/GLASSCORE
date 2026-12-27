# GLASSCORE implementation plan

## Implemented in the current working tree

- [x] React + TypeScript desktop command centre with eight visual skins and accent controls.
- [x] Rust settings persistence, bounded CPU/memory telemetry and a system-tray menu.
- [x] Static local wallpaper selection and application.
- [x] Optional animated wallpaper control bridge for an existing Lively Wallpaper installation (Lively remains a separate dependency).
- [x] Workspace clock, date and CPU/memory panels.
- [x] Separate always-on-top floating widget window with independent close, 1-second clock updates and 5/10-second telemetry polling.
- [x] Optional reversible per-user Windows startup registration using only GLASSCORE's own Run-key value.
- [x] Local Start Menu/Desktop shortcut index, favourites, recent history and configurable global launcher shortcut.
- [x] Native window enumeration, monitor-aware layouts and locally remembered arrangements.
- [x] Whitelisted Windows light/dark/transparency presets with registry export and restore.
- [x] Local focus timer, task list, calendar view, manual clipboard vault and quick-action navigation.
- [x] Windows compatibility and installation documentation.

## Reliability fixes now committed

- [x] Work around the repository's SHA-256 Git object format in Windows CI by downloading the GitHub source archive instead of using a SHA-1-initialized checkout.
- [x] Fix ES2020-incompatible string formatting in the launcher.
- [x] Remove the false roadmap warning from implemented modules.
- [x] Add a Windows application icon.
- [x] Add custom minimize, maximize and close controls to the borderless desktop window.
- [x] Add the required Tauri window permissions and a draggable title region.
- [x] Set a laptop-friendly initial window size and minimum dimensions.
- [x] Cancel stale CI runs when newer commits arrive.

## Validation status

- [x] Frontend TypeScript check and Vite production build passed in Windows CI for the ES2020 compatibility fix.
- [x] Native Rust `cargo check` passed in Windows CI.
- [x] Run the Rust unit tests to completion (6 passed, 0 failed) in Windows CI run #44.
- [x] Build the Windows application and MSI/NSIS installer packages in Windows CI run #44.
- [x] Verify CI run #44 includes floating widgets, startup registration and the Lively adapter.
- [ ] Perform runtime validation on Windows 10 and Windows 11, including the floating widget window and startup entry (requires testing on physical Windows systems).
- [ ] Validate low-power behavior on Intel UHD-class hardware.

## Next engineering priorities

1. Evaluate a native animated-wallpaper engine only if it can avoid Explorer/WorkerW modification; the current safe bridge delegates playback and pause rules to Lively.
2. Validate the floating widget overlay across multiple monitors, DPI scaling, sleep/resume and low-power mode.
3. Continue Windows appearance adapters only when each change has a narrow scope, a backup and a tested restore path.
4. Investigate a separately isolated Windows 8/8.1 legacy host only if it can be maintained and tested safely.

## Guardrails

- Do not modify the taskbar, Explorer shell, services or the user's existing Smooth configuration.
- Do not claim Windows 8/8.1 compatibility for the current Tauri 2 + WebView2 build.
- Browser preview must not pretend to perform native Windows actions.
- Keep local data local by default; clipboard capture remains manual.
