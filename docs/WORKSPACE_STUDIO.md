# Workspace 1.11.1 — Review notes

## Design and product audit

The previous Overview used identical metric cards and a repeated module-card grid. Most of the screen described the software rather than making it usable. Native-only readings appeared unavailable in browser mode, but storage still occupied an empty metric card. Module pages duplicated their headings and took too long to expose the actual controls. The revised Overview puts controls and current activity first. It uses a compact preview that reflects the selected surface style and current accent, rather than a large branded illustration. System values are only shown when available.

The interface uses an underlying responsive 12-column grid (4+4+4 profiles, 5+7 activity), a clear text hierarchy, one subdued accent (lilac by default), grouped navigation and neutral surfaces. The appearance preview includes a procedural WebGL light field, rendered only on initial reveal, resize and pointer movement. It is capped at 640 × 400 pixels, throttled to about 24 fps during the short active period, stops while idle or out of view, requests a low-power context and retains the static fallback if WebGL is unavailable or motion is reduced. There is no runtime 3D engine or added dependency. Staggered entry reveals and scroll progress use IntersectionObserver and requestAnimationFrame; content remains visible by default and the low-power/reduced-motion modes suppress animations. The Low power profile disables WebGL and panel blur, keeps the static appearance preview and enables the longer polling interval. Profiles affect GLASSCORE preferences only; Windows appearance presets remain explicitly opt-in in their own module.

### New functionality

- WebGL appearance preview with capped render resolution, pointer-responsive light and automatic idle/hidden suspension.
- Responsive 12-column grid, single active accent, readable type ramp, staggered section/row entry and passive scroll progress.


- Switch Frosted, Dark, and Low power; settings persist across reloads.
- Pin up to five modules locally and open them from the Overview.
- Press Ctrl/Cmd+K, type a module name, select with arrows and Enter or Escape to close.
- Module pages prioritize real controls without a repetitive marketing header.
- Focus countdown uses elapsed wall time rather than counting timer ticks.
- Low-power mode polls native readings every 10 seconds; disabled system widgets no longer request metrics.
- Failed readings are cleared rather than displayed as current.
- Native startup no longer enumerates every process before rendering; floating widgets close independently of minimize-to-tray, and normal main-window close exits rather than leaving an orphaned tray process.
- Existing wallpaper, launcher, layout, system tweaks, widget and focus code remains in place. No new runtime dependency or framework migration.

### Browser verification performed

The frontend was installed from its locked dependencies and built with TypeScript and Vite. Actual Chromium smoke testing checked 1440×900, 960×600 and 393×852 viewport sizes, no horizontal overflow, native telemetry gating, scene persistence, pin persistence, keyboard command palette, both Overview buttons, actual WebGL drawing and idle behavior, pointer response, low-power and reduced-motion fallbacks, staggered entry and scrolling progress. All 11 module routes were also verified at the standard 1280×720 window. Browser mode cannot validate Windows system changes. Tests also injected invalid and duplicate saved records to confirm valid records survive, and simulated a failed preference write to verify visible error and rollback.

To repeat the browser tests, build the app and install the optional test driver (not a runtime dependency):

```powershell
npm ci
npm run build
npm install --no-save --package-lock=false playwright-core
node scripts/smoke-browser.cjs
```

The script uses installed Edge on Windows or Chrome elsewhere. Set `GLASSCORE_CHROMIUM_PATH` to another installed Chromium executable if needed. It writes screenshots to a temporary directory and prints their location.

### Follow-up reliability changes

Local settings and task, notification and clipboard arrays are checked for valid types before rendering. Invalid and duplicate records are ignored while valid entries remain. Failed preferences are restored and an error is shown in the current screen. Quick actions use the same navigation handler as the sidebar. Long clipboard entries are truncated before deduplication.

### Wallpaper and material controls

The local wallpaper gallery accepts up to four JPG, JPEG, PNG or BMP images. Preview reads are limited to 8 MB per image and must match the expected file header. Thumbnails are resized to at most 1120×650 pixels and object URLs are revoked when no longer used. The native image reader works through bounded binary IPC, not a broad asset-protocol grant. Large supported images may still be applied as Windows wallpaper, with an explicit preview-unavailable state.

Use in GLASSCORE saves a small JPEG thumbnail as the local app backdrop; Apply to Windows is a separate native action using the original selected file. Browser mode can preview local images and set an app-only backdrop, but cannot change Windows. No reference imagery is bundled. The local glass sliders clamp blur to 0–20 px, opacity to 65–100%, backdrop brightness to 70–120%; blur and opacity are disabled in low-power or no-glass mode.

### Windows validation required before stable release

GitHub CI should run a dependency-backed frontend build, Rust compile check, Rust unit tests and Tauri installer packaging. On a real Windows 10/11 installation, manually verify:

1. Launch the installer and app with WebView2 installed; check clean startup and real CPU/RAM values.
2. Apply Low power, restart, check saved preferences and longer polling. Return to Frosted.
3. Close the floating widget while minimize-to-tray is enabled; it must close and the main app remain usable.
4. With minimize-to-tray enabled, close the main window; Show from the tray must restore it.
5. With minimize-to-tray disabled, close main with a floating widget open; the app must exit.
6. Verify launcher, keyboard global hotkey, window snapping on multiple monitors, wallpaper gallery selections and separate Apply to Windows versus app backdrop, and explicit backup/restore of Windows appearance tweaks.

Do not claim Windows runtime verification based on a successful CI compile or installer build. Keep the supported baseline at Windows 10/11; do not add Electron or replace Rust solely to address a UI issue.
