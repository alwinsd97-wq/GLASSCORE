# Workspace Studio 1.11.0 — Review notes

## Design and product audit

The previous Overview used identical metric cards and a repeated module-card grid. Most of the screen described the software rather than making it usable. Native-only readings appeared unavailable in browser mode, but storage still occupied an empty metric card. Module pages duplicated their headings and took too long to expose the actual controls. The redesign puts customization, focus, quick navigation and pinning first; live CPU/RAM values remain secondary and are never invented.

The visual system uses an underlying responsive 12-column grid (4+4+4 scenes, 5+7 workbench), a clear type ramp, one active accent (violet by default), and layered CSS-drawn translucent geometry. The hero includes an original procedural WebGL light field, rendered only on initial reveal, resize and pointer movement. It is capped at 640 × 400 pixels, throttled to about 24 fps during the short active period, stops while idle or out of view, requests a low-power context and retains the CSS fallback if WebGL is unavailable or motion is reduced. There is no runtime 3D engine or added dependency. Staggered entry reveals and scroll progress use IntersectionObserver and requestAnimationFrame; content remains visible by default and the low-power/reduced-motion modes suppress animations. The Quiet focus scene removes decorative artwork, switches to matte styling and enables the low-power polling interval. Scenes affect GLASSCORE preferences only; Windows appearance presets remain explicitly opt-in in their own module.

### New functionality

- Original WebGL hero with capped render resolution, pointer-responsive light and automatic idle/hidden suspension.
- Responsive 12-column grid, single active accent, readable type ramp, staggered section/row entry and passive scroll progress.


- Switch Studio, After hours, and Quiet focus; settings persist across reloads.
- Pin up to five modules locally and open them from the Overview.
- Press Ctrl/Cmd+K, type a module name, select with arrows and Enter or Escape to close.
- Module pages prioritize real controls without a repetitive marketing header.
- Focus countdown uses elapsed wall time rather than counting timer ticks.
- Low-power mode polls native readings every 10 seconds; disabled system widgets no longer request metrics.
- Failed readings are cleared rather than displayed as current.
- Native startup no longer enumerates every process before rendering; floating widgets close independently of minimize-to-tray, and normal main-window close exits rather than leaving an orphaned tray process.
- Existing wallpaper, launcher, layout, system tweaks, widget and focus code remains in place. No new runtime dependency or framework migration.

### Browser verification performed

The frontend was installed from its locked dependencies and built with TypeScript and Vite. Actual Chromium smoke testing checked 1440×900, 960×600 and 393×852 viewport sizes, no horizontal overflow, native telemetry gating, scene persistence, pin persistence, keyboard command palette, both hero buttons, actual WebGL drawing and idle behavior, pointer response, low-power and reduced-motion fallbacks, staggered entry and scrolling progress. All 11 module routes were also verified at the standard 1280×720 window. Browser mode cannot validate Windows system changes.

### Windows validation required before stable release

GitHub CI should run a dependency-backed frontend build, Rust compile check, Rust unit tests and Tauri installer packaging. On a real Windows 10/11 installation, manually verify:

1. Launch the installer and app with WebView2 installed; check clean startup and real CPU/RAM values.
2. Apply Quiet focus, restart, check saved preferences and longer polling. Return to Studio.
3. Close the floating widget while minimize-to-tray is enabled; it must close and the main app remain usable.
4. With minimize-to-tray enabled, close the main window; Show from the tray must restore it.
5. With minimize-to-tray disabled, close main with a floating widget open; the app must exit.
6. Verify launcher, keyboard global hotkey, window snapping on multiple monitors, wallpaper selection, and explicit backup/restore of Windows appearance tweaks.

Do not claim Windows runtime verification based on a successful CI compile or installer build. Keep the supported baseline at Windows 10/11; do not add Electron or replace Rust solely to address a UI issue.
