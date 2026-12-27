# GLASSCORE implementation plan

1. Stabilize the desktop shell, settings persistence and native telemetry; verify `cargo test`, `cargo clippy` and frontend typecheck/build.
2. Add system tray and optional startup only after explicit user controls and clean shutdown behavior are tested.
3. Implement theme profiles and wallpaper management with CPU/GPU-aware pause and frame-rate limits.
4. Add widgets and launcher using event-driven updates and bounded polling.
5. Add reversible Windows customization adapters; preserve Smooth and never change shell/taskbar defaults.
6. Package signed/reproducible Windows builds and document restore/export procedures.

## 1.10.2 — Publication baseline
- [x] Publish source package, Windows compatibility notice, installation guide and license.
- [ ] Run Windows CI and inspect the actual result.
- [ ] Perform runtime validation on Windows 10 and Windows 11.
- [ ] Validate low-power behavior on Intel UHD-class hardware.
- [ ] Investigate a separately isolated Windows 8/8.1 Legacy host only if it can be safely maintained.
