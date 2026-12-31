# Workspace 1.12.0 review

## Overview

- Use **Customize** to adjust the app. New users start with electric cyan on black. Saved accents and pins take precedence, and changing a surface profile keeps the selected accent.
- **Edit pins** lets you add or remove up to five shortcuts. The search dialog also lists every tool. Use Ctrl/Cmd+K, arrows, Enter and Escape.
- The overview timer shares its countdown with Focus & tasks. Its deadline follows elapsed time. Closing the app ends the timer.
- Browser mode shows display dimensions in CSS pixels and the logical processor count reported by the browser. The Windows app supplies CPU and RAM readings. The footer counts local pins, completed tasks and remembered layouts.
- The speaker button toggles locally generated audio cues. The setting starts muted. No media, font or account service is needed.
- Low power disables the animated field, entrance effects, custom pointer and smooth scrolling. It slows native telemetry to ten-second intervals. Pausing the artwork separately leaves other interactions enabled.

## Rendering and accessibility

The normal Vite build loads Three.js and React Three Fiber separately from the main interface. A single WebGL point cloud uses one vertex per particle. Its shader responds to pointer movement and search. The render loop suspends when the field is out of view or the document is hidden. A 2D canvas draws the same field during startup and for reduced motion, manual pause, low power and WebGL failure. The fullscreen workspace control expands the scene within the app window.

The dashboard uses a twelve-column grid and collapses to a drawer on narrow screens. The app bundles Inter Variable locally. Native window controls and a draggable title region remain available in the Windows build.

## Browser checks

Use an installed Edge on Windows or Chrome elsewhere. Set `GLASSCORE_CHROMIUM_PATH` to select another Chromium executable. The smoke test uses a temporary loopback server. It checks the rendered pixels and shader response, tool routes, local settings, gallery and timer behavior, responsive layouts and error handling.

```powershell
npm ci
npm run build
npm run test:browser
npm run standalone
```

The standalone HTML embeds the renderer, font and sounds. Browser storage is scoped to the origin. The downloaded file and the installed app can have different saved preferences.

## Saved data

Local settings and task, notification and clipboard arrays are checked for valid types before rendering. Invalid and duplicate records are ignored while valid entries remain. Failed preferences are restored and an error is shown in the current screen. Quick actions use the same navigation handler as the sidebar. Long clipboard entries are truncated before deduplication.

## Wallpaper and material controls

The local wallpaper gallery accepts up to four JPG, JPEG, PNG or BMP images. Preview reads are limited to 8 MB per image and must match the expected file header. Thumbnails are resized to at most 1120×650 pixels and object URLs are revoked when no longer used. The native image reader works through bounded binary IPC, not a broad asset-protocol grant. Large supported images may still be applied as Windows wallpaper, with an explicit preview-unavailable state.

Use in GLASSCORE saves a small JPEG thumbnail as the local app backdrop; Apply to Windows is a separate native action using the original selected file. Browser mode can preview local images and set an app-only backdrop, but cannot change Windows. No reference imagery is bundled. The local glass sliders clamp blur to 0–20 px, opacity to 65–100%, backdrop brightness to 70–120%; blur and opacity are disabled in low-power or no-glass mode.

## Windows validation required before stable release

GitHub CI should run a dependency-backed frontend build, Rust compile check, Rust unit tests and Tauri installer packaging. On a real Windows 10/11 installation, manually verify:

1. Launch the installer and app with WebView2 installed; check clean startup and real CPU/RAM values.
2. Apply Low power, restart, check saved preferences and longer polling. Return to Frosted.
3. Close the floating widget while minimize-to-tray is enabled; it must close and the main app remain usable.
4. With minimize-to-tray enabled, close the main window; Show from the tray must restore it.
5. With minimize-to-tray disabled, close main with a floating widget open; the app must exit.
6. Verify launcher, keyboard global hotkey, window snapping on multiple monitors, wallpaper gallery selections and separate Apply to Windows versus app backdrop, and explicit backup/restore of Windows appearance tweaks.

Do not claim Windows runtime verification based on a successful CI compile or installer build. Keep the supported baseline at Windows 10/11; do not add Electron or replace Rust solely to address a UI issue.
