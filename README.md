# GLASSCORE

GLASSCORE is a local-first Windows desktop customization environment designed around **Rust, Tauri 2, React and TypeScript**, with a cyberpunk / Liquid Glass interface.

## Project status

**Publication is in progress.** This repository currently contains the project metadata, Windows compatibility and installation documentation, license, engineering notes, and the build workflow. The complete application source package (GLASSCORE 1.10.2) is not yet present in this Git repository; the app entry point, styles and Rust library source still need to be committed before this repository can build.

Do not clone this repository and expect a working build yet.

## Platform target

- Windows 11.
- Windows 10 version 1709 (build 16299) or later, with a supported Microsoft Edge WebView2 Runtime.
- Windows 8 / 8.1 are **not supported** by the current Tauri 2 + modern WebView2 build.

A successful CI build is not the same as runtime validation. Windows compatibility claims must be based on real build and runtime tests.

## Project documentation

- [Windows installation guide](GLASSCORE-WINDOWS-INSTALL.txt)
- [Windows compatibility notice](WINDOWS-COMPATIBILITY.txt)
- [Changelog](CHANGELOG.md)
- [Implementation plan](PLAN.md)
- [Drapeo feature reference audit](docs/DRAPEO_REFERENCE.md)
- [Seelen UI reference audit](docs/SEELEN_UI_REFERENCE_AUDIT.md)
- [1.10.1 reliability audit](docs/RELIABILITY_AUDIT_1.10.1.md)

## Build requirements

Windows 10 1709+ or Windows 11, WebView2 Runtime, Node.js 20.19+ or 22.12+, Rust stable with MSVC, and Visual Studio Build Tools with Desktop development with C++.

Once the complete source tree is committed:

```powershell
npm install
npm run build
npm run tauri:dev
npm run tauri:build
```

## Safety principles

GLASSCORE does not replace Windows Explorer or the taskbar. System tweaks must be opt-in, previewed, backed up and reversible. No process injection or shell replacement is part of this project.

## License

MIT. See [LICENSE](LICENSE).
