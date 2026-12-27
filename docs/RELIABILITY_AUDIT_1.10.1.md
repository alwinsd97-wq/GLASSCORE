# GLASSCORE 1.10.1 reliability audit

## Changes made

- Window placement selects the monitor nearest to the target window and reads that monitor's usable work area, including secondary displays and negative desktop coordinates.
- Minimized and maximized target windows are restored before their new rectangle is applied.
- Remembered-layout restore requires exactly one open title match. Ambiguous matches are reported and left untouched.
- Browser-persisted layout rules are checked for a non-empty bounded title, supported layout identifier and finite timestamp.
- Browser preview reloads the previously selected launcher hotkey and validates saved favorites/recent values.
- Browser preview exits the native launch path with an explanatory status instead of calling a missing Tauri command.
- Hotkey changes remain available when the previous shortcut failed to register during startup.
- Added a Rust geometry test covering supported layouts with odd display dimensions and negative monitor origins.

## Checks completed in the packaging environment

- TypeScript/TSX syntax transpilation: passed.
- JSON parsing for package, TypeScript, Tauri and capability configuration: passed.
- Cargo manifest TOML parsing: passed.
- Source-level version/API checks and ZIP integrity: passed.

## Checks not completed

- Full dependency-backed frontend build and type-check.
- Cargo check, cargo test and Rust formatting.
- Windows installer build and native runtime smoke tests.

## Known limitations

Remembered layouts identify applications by visible window title, not executable identity. Ambiguous duplicate-title restore is blocked. Workspace profiles, automatic background tiling, widget SDK, per-app audio controls and native floating desktop widgets remain roadmap items.

## Recommended Windows verification

Run `npm install`, `npm run build`, `cargo check --manifest-path src-tauri/Cargo.toml`, `cargo test --manifest-path src-tauri/Cargo.toml`, and `npm run tauri:build` on Windows 10/11. Manually verify multi-monitor placement, duplicate titles, hotkey conflicts, tray behavior, wallpaper application and appearance backup/restore.
