## 1.12.0 — Interactive workspace preview

- Added a search-responsive particle field, an expanded view and a persistent pause control. Reduced motion, Low power and unsupported WebGL use the same still artwork.
- Added illustrated pinned tools, a pin editor and a shared focus timer on the overview. Browser metrics are limited to information the browser can provide.
- Updated the default accent, local typography, responsive layout, transition effects and optional interface sounds.
- Added `npm run standalone` for an offline HTML preview and `npm run test:browser` for the Chromium checks.

## 1.11.1 — Desktop interface and reliability pass (review)

- Simplified the Overview and retained WebGL in a compact appearance preview; real tools and status occupy the main screen.
- Grouped navigation and replaced ambiguous theme labels with direct, familiar language. Kept all existing appearance options and saved identifiers.
- Used one subdued accent, neutral surfaces, clearer controls and the existing responsive grid and reduced-motion behavior.
- Validated saved settings, tasks, notices and clipboard records before render; preserved valid entries, ignored corrupt or duplicate records, and reported failed setting writes.
- Routed quick actions through common navigation and fixed duplicate captures of long clipboard text.
- Added a local multi-image wallpaper gallery with bounded native image previews and an optional persistent app backdrop, kept separate from Windows wallpaper.
- Added adjustable blur, panel opacity, backdrop brightness and a five-minute focus/break preset.

## 1.11.0 — Workspace Studio (review)

- Replaced the metrics-first Overview with a task-first studio, original code-drawn glass artwork, functional entry points and real local status.
- Added an optional low-cost WebGL hero, one active accent, 12-column layout, staggered scroll reveals, reading-progress indicator and keyboard/motion safeguards.
- Added three reversible app appearance scenes, persistent favorites and Ctrl/Cmd+K command search.
- Gave existing modules compact headers, readable controls, keyboard affordances and a reserved dock area.
- Corrected elapsed-time focus timer handling, stale telemetry, low-power polling and native floating-widget versus main-window close behavior.
- Added a cross-platform dependency lockfile and reproducible frontend install in Windows CI.


## Unreleased — Animated wallpaper integration

- Added optional animated wallpaper selection and playback controls through Lively's documented command-line interface.
- Added local media extension validation and safe process invocation without shell command interpolation.
- Kept Lively as a separate dependency; GLASSCORE does not bundle or copy its source or assets.
- Left fullscreen and battery-aware playback rules under Lively's control rather than forcing continuous playback on low-power hardware.

## Unreleased — Floating widgets and startup integration

- Added a separate always-on-top floating widget window for clock, date and system telemetry, with an independent close control and a lightweight five-second refresh cadence.
- Added explicit Tauri capability grants for creating and focusing the widget window.
- Added an optional per-user Windows sign-in startup entry using the current-user Run key only; disabling the setting removes only GLASSCORE's own entry.
- Prevented failed native preference writes from leaving the UI showing an unsaved setting as enabled.
- Updated documentation to distinguish implemented floating widgets and startup support from future animated wallpaper work.

## Unreleased — Windows shell and build reliability

- Fixed the Windows CI checkout incompatibility with this repository's SHA-256 Git object format by downloading the source archive through GitHub's API.
- Fixed ES2020 TypeScript compatibility in launcher shortcut formatting.
- Removed the misleading roadmap notice from implemented modules.
- Added a Windows application icon and explicit Tauri permissions for native window controls.
- Added minimize, maximize, close and drag controls for the borderless desktop window.
- Adjusted the initial window dimensions for common laptop displays.
- Added CI concurrency so newer commits supersede stale validation runs.

## 1.10.2

- Added downloadable plain-text Windows installation instructions.
- Added an explicit Windows compatibility matrix and documented the Windows 8/8.1 limitation.
- Clarified Windows 10/11 support targets and the separate legacy-edition requirements.

# Changelog

## 1.10.1 — Reliability and window-management fixes

- Fixed window arrangement to use the work area of the monitor containing the selected window, including secondary displays.
- Restore minimized or maximized windows before applying a saved position.
- Prevent remembered-layout restore from moving multiple windows that share the same title.
- Validate remembered-layout records loaded from browser storage and ignore malformed or unsupported entries.
- Restore browser-preview launcher hotkey preferences after reload.
- Guard local-app launching so browser preview reports the native-runtime requirement instead of invoking a missing Tauri command.
- Allow users to change the launcher hotkey even when the previously configured shortcut failed to register at startup.
- Added edge-case coverage for tiling layouts on odd-sized displays and non-primary monitor coordinates.

## 1.10.0 — Remembered window layouts
- Added local remembered window-layout rules keyed by visible window title.
- Applying a window layout now saves or updates that application's preferred layout.
- Added one-click restore for currently open windows matching a saved title.
- Added controls to forget individual rules; saved rules are capped at 60 and remain local to the user profile.
- Preserved all 1.9.0 and earlier features.
