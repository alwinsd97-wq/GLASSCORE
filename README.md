# GLASSCORE

A local-first Windows desktop customization environment built with **Rust, Tauri 2, React and TypeScript**. GLASSCORE combines a cyberpunk / Liquid Glass interface with desktop widgets, wallpaper controls, window layouts, a power launcher, focus tools, quick actions and carefully scoped Windows integrations.

## Current release: 1.10.2

This repository's first publication includes the complete project source package as a versioned ZIP archive. Download the archive below, extract it, and open the `GLASSCORE` directory.

- [GLASSCORE 1.10.2 Windows project source (ZIP)](GLASSCORE-1.10.2-Windows-Project.zip)
- [Windows installation guide](GLASSCORE-WINDOWS-INSTALL.txt)
- [Windows compatibility notes](WINDOWS-COMPATIBILITY.txt)

## Platform support

- **Windows 11:** target platform; validate on the target machine before release.
- **Windows 10 version 1709 (build 16299) or later:** target platform with a supported Microsoft Edge WebView2 Runtime.
- **Windows 8 / 8.1:** not supported by the current Tauri 2 + modern WebView2 build. A separate legacy host/runtime would require independent maintenance and real testing.

A successful CI build is not the same as runtime validation. Do not treat Windows 8/8.1 as supported.

## Build from source

Requirements: Windows 10 1709+ or Windows 11, WebView2 Runtime, Node.js 20.19+ or 22.12+, Rust stable with MSVC, and Visual Studio Build Tools with Desktop development with C++.

```powershell
npm install
npm run dev
```

For the native desktop app:

```powershell
npm run tauri:dev
npm run tauri:build
```

## Safety principles

GLASSCORE does not replace Windows Explorer or the taskbar. System tweaks must be opt-in, previewed, backed up and reversible. No process injection or shell replacement is part of this project.

## License

MIT. See the included `LICENSE` file in the source archive.
