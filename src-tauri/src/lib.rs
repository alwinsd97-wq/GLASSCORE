use serde::{Deserialize, Serialize};
use std::{fs, path::PathBuf, sync::Mutex};
use sysinfo::System;
use tauri::{menu::{Menu, MenuItem}, tray::TrayIconBuilder, Emitter, Manager, State, WindowEvent};
use tauri_plugin_global_shortcut::{GlobalShortcutExt, ShortcutState};
use std::path::Path;
#[cfg(windows)]
use std::process::Command;
#[cfg(windows)]
use windows_sys::Win32::{
    Foundation::{BOOL, HWND, LPARAM},
    Graphics::Gdi::{GetMonitorInfoW, MonitorFromWindow, MONITORINFO, MONITOR_DEFAULTTONEAREST},
    UI::WindowsAndMessaging::{
        EnumWindows, GetWindow, GetWindowTextLengthW, GetWindowTextW,
        IsWindow, IsWindowVisible, SetForegroundWindow, SetWindowPos, ShowWindow,
        GW_OWNER, SWP_SHOWWINDOW, SWP_NOZORDER, SW_RESTORE,
    },
};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(default)]
struct AppSettings {
    low_power_mode: bool,
    glass_effects: bool,
    launch_on_startup: bool,
    minimize_to_tray: bool,
    accent_color: String,
    widget_clock: bool,
    widget_date: bool,
    widget_system: bool,
}
impl Default for AppSettings {
    fn default() -> Self {
        Self { low_power_mode: false, glass_effects: true, launch_on_startup: false, minimize_to_tray: false, accent_color: "violet".into(), widget_clock: true, widget_date: true, widget_system: true }
    }
}
struct SettingsState(Mutex<AppSettings>);
struct SystemState(Mutex<System>);
struct LauncherShortcutState(Mutex<String>);

fn settings_path(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    let dir = app.path().app_config_dir().map_err(|e| e.to_string())?;
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    Ok(dir.join("settings.json"))
}

#[cfg(windows)]
fn set_startup_registration(enabled: bool) -> Result<(), String> {
    // Use only the current user's Run key. No service, scheduled task or machine-wide
    // registry changes are created, and the setting can be reversed from GLASSCORE.
    const RUN_KEY: &str = r"HKCU\Software\Microsoft\Windows\CurrentVersion\Run";
    if enabled {
        if cfg!(debug_assertions) {
            return Err("Startup integration can only be enabled from an installed release build.".into());
        }
        let executable = std::env::current_exe().map_err(|e| format!("Could not locate GLASSCORE.exe: {e}"))?;
        let value = format!("\"{}\"", executable.display());
        let output = Command::new("reg.exe")
            .arg("add").arg(RUN_KEY).arg("/v").arg("GLASSCORE")
            .arg("/t").arg("REG_SZ").arg("/d").arg(value).arg("/f")
            .output().map_err(|e| format!("Could not update the current-user startup entry: {e}"))?;
        if !output.status.success() {
            return Err(format!("Windows rejected the GLASSCORE startup entry: {}", String::from_utf8_lossy(&output.stderr).trim()));
        }
        Ok(())
    } else {
        let query = Command::new("reg.exe")
            .arg("query").arg(RUN_KEY).arg("/v").arg("GLASSCORE")
            .output().map_err(|e| format!("Could not inspect the GLASSCORE startup entry: {e}"))?;
        if !query.status.success() { return Ok(()); }
        let output = Command::new("reg.exe")
            .arg("delete").arg(RUN_KEY).arg("/v").arg("GLASSCORE").arg("/f")
            .output().map_err(|e| format!("Could not remove the GLASSCORE startup entry: {e}"))?;
        if !output.status.success() {
            return Err(format!("Windows could not remove the GLASSCORE startup entry: {}", String::from_utf8_lossy(&output.stderr).trim()));
        }
        Ok(())
    }
}

#[cfg(not(windows))]
fn set_startup_registration(_enabled: bool) -> Result<(), String> {
    Err("Automatic startup is supported only in the installed Windows application.".into())
}

#[cfg(windows)]
fn find_lively_executable() -> Option<PathBuf> {
    let mut candidates: Vec<PathBuf> = Vec::new();
    if let Some(local) = std::env::var_os("LOCALAPPDATA") {
        let root = PathBuf::from(local);
        candidates.push(root.join("Programs").join("Lively Wallpaper").join("Lively.exe"));
        candidates.push(root.join("Programs").join("Lively Wallpaper").join("lively.exe"));
        candidates.push(root.join("Lively Wallpaper").join("Lively.exe"));
        candidates.push(root.join("Microsoft").join("WindowsApps").join("lively.exe"));
    }
    for variable in ["ProgramFiles", "ProgramFiles(x86)"] {
        if let Some(root) = std::env::var_os(variable) {
            candidates.push(PathBuf::from(root).join("Lively Wallpaper").join("Lively.exe"));
        }
    }
    for executable in ["lively.exe", "livelycu.exe"] {
        if let Ok(output) = Command::new("where.exe").arg(executable).output() {
            if output.status.success() {
                candidates.extend(String::from_utf8_lossy(&output.stdout).lines().map(|line| PathBuf::from(line.trim())));
            }
        }
    }
    candidates.into_iter().find(|path| path.is_file())
}

#[cfg(windows)]
#[tauri::command]
fn get_lively_status() -> Result<String, String> {
    find_lively_executable()
        .map(|path| path.to_string_lossy().into_owned())
        .ok_or_else(|| "Lively Wallpaper was not found. Install the free Lively app, then check again.".into())
}

#[cfg(not(windows))]
#[tauri::command]
fn get_lively_status() -> Result<String, String> {
    Err("Animated wallpaper integration is available only on Windows.".into())
}

#[cfg(windows)]
#[tauri::command]
fn set_animated_wallpaper(path: String) -> Result<String, String> {
    let file = Path::new(&path);
    if !file.is_file() { return Err("Choose an existing local video or GIF file.".into()); }
    let extension = file.extension().and_then(|value| value.to_str()).unwrap_or("").to_ascii_lowercase();
    if !["mp4", "webm", "gif", "avi", "mov", "mkv"].contains(&extension.as_str()) {
        return Err("Supported animated formats: MP4, WebM, GIF, AVI, MOV and MKV.".into());
    }
    let executable = find_lively_executable()
        .ok_or_else(|| "Lively Wallpaper was not found. Install the free Lively app, then check again.".to_string())?;
    let output = Command::new(executable)
        .arg("setwp").arg("--file").arg(file)
        .output().map_err(|error| format!("Could not send the wallpaper to Lively: {error}"))?;
    if !output.status.success() {
        return Err(format!("Lively could not apply this wallpaper: {}", String::from_utf8_lossy(&output.stderr).trim()));
    }
    Ok("Wallpaper request sent to Lively. Its own playback and fullscreen pause rules remain in control.".into())
}

#[cfg(not(windows))]
#[tauri::command]
fn set_animated_wallpaper(_path: String) -> Result<String, String> {
    Err("Animated wallpaper integration is available only on Windows.".into())
}

#[cfg(windows)]
#[tauri::command]
fn set_lively_playback(playing: bool) -> Result<String, String> {
    let executable = find_lively_executable()
        .ok_or_else(|| "Lively Wallpaper was not found. Install the free Lively app, then check again.".to_string())?;
    let output = Command::new(executable)
        .arg("app").arg("--play").arg(if playing { "true" } else { "false" })
        .output().map_err(|error| format!("Could not control Lively playback: {error}"))?;
    if !output.status.success() {
        return Err(format!("Lively playback command failed: {}", String::from_utf8_lossy(&output.stderr).trim()));
    }
    Ok(if playing { "Lively wallpaper playback resumed.".into() } else { "Lively wallpaper playback paused.".into() })
}

#[cfg(not(windows))]
#[tauri::command]
fn set_lively_playback(_playing: bool) -> Result<String, String> {
    Err("Animated wallpaper integration is available only on Windows.".into())
}


const ALLOWED_LAUNCHER_SHORTCUTS: &[&str] = &["CTRL+ALT+SPACE", "CTRL+SHIFT+SPACE", "CTRL+ALT+L", "CTRL+SHIFT+L"];

fn launcher_shortcut_path(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    let dir = app.path().app_config_dir().map_err(|e| e.to_string())?;
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    Ok(dir.join("launcher-hotkey.txt"))
}

#[tauri::command]
fn get_launcher_hotkey(state: State<'_, LauncherShortcutState>) -> Result<String, String> {
    state.0.lock().map(|value| value.clone()).map_err(|e| e.to_string())
}

#[tauri::command]
fn set_launcher_hotkey(app: tauri::AppHandle, state: State<'_, LauncherShortcutState>, shortcut: String) -> Result<String, String> {
    if !ALLOWED_LAUNCHER_SHORTCUTS.contains(&shortcut.as_str()) {
        return Err("Choose one of the supported GLASSCORE shortcuts.".into());
    }
    let path = launcher_shortcut_path(&app)?;
    let mut current = state.0.lock().map_err(|e| e.to_string())?;
    if *current == shortcut { return Ok(current.clone()); }
    // The configured shortcut may not have registered at startup because another app
    // owns it. Do not let that stale registration prevent the user choosing a new one.
    let _ = app.global_shortcut().unregister(current.as_str());
    if let Err(error) = app.global_shortcut().register(shortcut.as_str()) {
        let _ = app.global_shortcut().register(current.as_str());
        return Err(format!("That shortcut is unavailable or already in use. Your previous shortcut remains active. {error}"));
    }
    if let Err(error) = fs::write(path, &shortcut) {
        let _ = app.global_shortcut().unregister(shortcut.as_str());
        let _ = app.global_shortcut().register(current.as_str());
        return Err(format!("Could not save the shortcut. Previous shortcut restored: {error}"));
    }
    *current = shortcut.clone();
    Ok(shortcut)
}

#[tauri::command]
fn get_settings(state: State<'_, SettingsState>) -> Result<AppSettings, String> {
    state.0.lock().map(|s| s.clone()).map_err(|e| e.to_string())
}

#[tauri::command]
fn save_settings(app: tauri::AppHandle, state: State<'_, SettingsState>, settings: AppSettings) -> Result<(), String> {
    if !["cyan", "violet", "rose", "amber"].contains(&settings.accent_color.as_str()) {
        return Err("Unsupported accent colour.".into());
    }
    let path = settings_path(&app)?;
    let json = serde_json::to_string_pretty(&settings).map_err(|e| e.to_string())?;
    let mut current = state.0.lock().map_err(|e| e.to_string())?;
    let previous = current.clone();
    let startup_changed = previous.launch_on_startup != settings.launch_on_startup;
    if startup_changed {
        set_startup_registration(settings.launch_on_startup)?;
    }
    if let Err(error) = fs::write(path, json) {
        if startup_changed { let _ = set_startup_registration(previous.launch_on_startup); }
        return Err(format!("Could not save GLASSCORE settings: {error}"));
    }
    *current = settings;
    Ok(())
}


const MAX_WALLPAPER_PREVIEW_BYTES: u64 = 8 * 1024 * 1024;

fn wallpaper_header_matches(extension: &str, bytes: &[u8]) -> bool {
    match extension {
        "jpg" | "jpeg" => bytes.starts_with(&[0xff, 0xd8, 0xff]),
        "png" => bytes.starts_with(&[137, 80, 78, 71, 13, 10, 26, 10]),
        "bmp" => bytes.starts_with(b"BM"),
        _ => false,
    }
}

// The trusted renderer calls this after the local image dialog. The helper checks
// format/size and never enables a broad asset-protocol scope or uploads the bytes.
fn read_wallpaper_preview_bytes(path: &str) -> Result<Vec<u8>, String> {
    use std::io::Read;
    let file = Path::new(path);
    let extension = file.extension().and_then(|value| value.to_str()).unwrap_or("").to_ascii_lowercase();
    if !["jpg", "jpeg", "png", "bmp"].contains(&extension.as_str()) || !file.is_file() {
        return Err("Choose a local JPG, PNG or BMP image.".into());
    }
    let handle = fs::File::open(file).map_err(|e| format!("Could not read image: {e}"))?;
    let metadata = handle.metadata().map_err(|e| e.to_string())?;
    if !metadata.is_file() || metadata.len() > MAX_WALLPAPER_PREVIEW_BYTES {
        return Err("Images over 8 MB can be applied but are not previewed.".into());
    }
    let mut bytes = Vec::new();
    handle.take(MAX_WALLPAPER_PREVIEW_BYTES + 1).read_to_end(&mut bytes).map_err(|e| e.to_string())?;
    if bytes.len() as u64 > MAX_WALLPAPER_PREVIEW_BYTES || !wallpaper_header_matches(&extension, &bytes) {
        return Err("The image format is invalid or its size is too large.".into());
    }
    Ok(bytes)
}

#[tauri::command]
async fn read_wallpaper_preview(path: String) -> Result<tauri::ipc::Response, String> {
    let bytes = tauri::async_runtime::spawn_blocking(move || read_wallpaper_preview_bytes(&path))
        .await.map_err(|e| format!("Could not complete image preview: {e}"))??;
    Ok(tauri::ipc::Response::new(bytes))
}

#[tauri::command]
fn set_desktop_wallpaper(path: String) -> Result<(), String> {
    let file = Path::new(&path);
    if !file.is_file() {
        return Err("The selected image file does not exist.".into());
    }
    let extension = file.extension().and_then(|v| v.to_str()).unwrap_or("").to_ascii_lowercase();
    if !["jpg", "jpeg", "png", "bmp"].contains(&extension.as_str()) {
        return Err("Choose a JPG, JPEG, PNG, or BMP image.".into());
    }
    // A supported extension alone is not enough; reject disguised non-image files.
    use std::io::Read;
    let mut header = Vec::new();
    fs::File::open(file).map_err(|e| e.to_string())?.take(8).read_to_end(&mut header).map_err(|e| e.to_string())?;
    if !wallpaper_header_matches(&extension, &header) {
        return Err("The selected file is not a valid image of that format.".into());
    }
    #[cfg(windows)]
    {
        use std::os::windows::ffi::OsStrExt;
        use windows_sys::Win32::UI::WindowsAndMessaging::{SystemParametersInfoW, SPI_SETDESKWALLPAPER, SPIF_SENDCHANGE, SPIF_UPDATEINIFILE};
        let mut wide: Vec<u16> = file.as_os_str().encode_wide().collect();
        wide.push(0);
        let ok = unsafe {
            SystemParametersInfoW(
                SPI_SETDESKWALLPAPER,
                0,
                wide.as_mut_ptr().cast(),
                SPIF_UPDATEINIFILE | SPIF_SENDCHANGE,
            )
        };
        if ok == 0 { return Err("Windows could not apply this wallpaper. Try a different image.".into()); }
        Ok(())
    }
    #[cfg(not(windows))]
    {
        let _ = file;
        Err("Changing the desktop wallpaper is currently supported only on Windows.".into())
    }
}


#[derive(Debug, Clone, Serialize)]
struct LauncherItem {
    name: String,
    path: String,
    kind: String,
}

fn collect_shortcuts(root: &Path, items: &mut Vec<LauncherItem>, depth: usize) {
    if depth > 4 || items.len() >= 300 { return; }
    let entries = match fs::read_dir(root) { Ok(entries) => entries, Err(_) => return };
    for entry in entries.flatten() {
        if items.len() >= 300 { break; }
        let path = entry.path();
        let file_type = match entry.file_type() { Ok(value) => value, Err(_) => continue };
        if file_type.is_dir() {
            collect_shortcuts(&path, items, depth + 1);
        } else if file_type.is_file() {
            let extension = path.extension().and_then(|v| v.to_str()).unwrap_or("").to_ascii_lowercase();
            if ["lnk", "url"].contains(&extension.as_str()) {
                let name = path.file_stem().and_then(|v| v.to_str()).unwrap_or("Shortcut").to_string();
                items.push(LauncherItem { name, path: path.to_string_lossy().into_owned(), kind: "SHORTCUT".into() });
            }
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
struct LauncherData {
    #[serde(default)]
    favorites: Vec<String>,
    #[serde(default)]
    recent: Vec<String>,
}

fn launcher_data_path(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    let dir = app.path().app_config_dir().map_err(|e| e.to_string())?;
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    Ok(dir.join("launcher.json"))
}

#[tauri::command]
fn get_launcher_favorites(app: tauri::AppHandle) -> Result<Vec<String>, String> {
    let path = launcher_data_path(&app)?;
    let raw = match fs::read_to_string(path) {
        Ok(value) => value,
        Err(error) if error.kind() == std::io::ErrorKind::NotFound => return Ok(Vec::new()),
        Err(error) => return Err(format!("Could not read launcher data: {error}")),
    };
    let data: LauncherData = serde_json::from_str(&raw).map_err(|e| format!("Launcher data is invalid: {e}"))?;
    Ok(data.favorites)
}

#[tauri::command]
fn get_launcher_recent(app: tauri::AppHandle) -> Result<Vec<String>, String> {
    let path = launcher_data_path(&app)?;
    let raw = match fs::read_to_string(path) {
        Ok(value) => value,
        Err(error) if error.kind() == std::io::ErrorKind::NotFound => return Ok(Vec::new()),
        Err(error) => return Err(format!("Could not read launcher data: {error}")),
    };
    let data: LauncherData = serde_json::from_str(&raw).map_err(|e| format!("Launcher data is invalid: {e}"))?;
    Ok(data.recent)
}

#[tauri::command]
fn clear_launcher_recent(app: tauri::AppHandle) -> Result<(), String> {
    let data_path = launcher_data_path(&app)?;
    let mut data = match fs::read_to_string(&data_path) {
        Ok(raw) => serde_json::from_str::<LauncherData>(&raw).map_err(|e| format!("Launcher data is invalid: {e}"))?,
        Err(error) if error.kind() == std::io::ErrorKind::NotFound => LauncherData::default(),
        Err(error) => return Err(format!("Could not read launcher data: {error}")),
    };
    data.recent.clear();
    fs::write(&data_path, serde_json::to_string_pretty(&data).map_err(|e| e.to_string())?)
        .map_err(|e| format!("Could not clear recent launches: {e}"))
}

#[tauri::command]
fn record_launcher_launch(app: tauri::AppHandle, path: String) -> Result<Vec<String>, String> {
    if path.is_empty() || path.len() > 2048 { return Err("A launcher path is invalid.".into()); }
    let file = Path::new(&path);
    if !file.is_file() { return Err("That shortcut no longer exists.".into()); }
    let data_path = launcher_data_path(&app)?;
    let mut data = match fs::read_to_string(&data_path) {
        Ok(raw) => serde_json::from_str::<LauncherData>(&raw).map_err(|e| format!("Launcher data is invalid: {e}"))?,
        Err(error) if error.kind() == std::io::ErrorKind::NotFound => LauncherData::default(),
        Err(error) => return Err(format!("Could not read launcher data: {error}")),
    };
    data.recent.retain(|saved| !saved.eq_ignore_ascii_case(&path));
    data.recent.insert(0, path);
    data.recent.truncate(30);
    fs::write(&data_path, serde_json::to_string_pretty(&data).map_err(|e| e.to_string())?)
        .map_err(|e| format!("Could not save recent launches: {e}"))?;
    Ok(data.recent)
}

#[tauri::command]
fn save_launcher_favorites(app: tauri::AppHandle, favorites: Vec<String>) -> Result<(), String> {
    if favorites.len() > 100 {
        return Err("You can save up to 100 launcher favourites.".into());
    }
    if favorites.iter().any(|path| path.is_empty() || path.len() > 2048) {
        return Err("A favourite shortcut path is invalid.".into());
    }
    let mut unique = Vec::new();
    for path in favorites {
        if !unique.iter().any(|saved: &String| saved.eq_ignore_ascii_case(&path)) {
            unique.push(path);
        }
    }
    let path = launcher_data_path(&app)?;
    let mut data = match fs::read_to_string(&path) {
        Ok(raw) => serde_json::from_str::<LauncherData>(&raw).map_err(|e| format!("Launcher data is invalid: {e}"))?,
        Err(error) if error.kind() == std::io::ErrorKind::NotFound => LauncherData::default(),
        Err(error) => return Err(format!("Could not read launcher data: {error}")),
    };
    data.favorites = unique;
    let json = serde_json::to_string_pretty(&data).map_err(|e| e.to_string())?;
    fs::write(path, json).map_err(|e| format!("Could not save launcher favourites: {e}"))
}

#[tauri::command]
fn get_launcher_items() -> Result<Vec<LauncherItem>, String> {
    let mut roots = Vec::<PathBuf>::new();
    if let Ok(value) = std::env::var("APPDATA") { roots.push(PathBuf::from(value).join("Microsoft/Windows/Start Menu/Programs")); }
    if let Ok(value) = std::env::var("PROGRAMDATA") { roots.push(PathBuf::from(value).join("Microsoft/Windows/Start Menu/Programs")); }
    if let Ok(value) = std::env::var("USERPROFILE") { roots.push(PathBuf::from(value).join("Desktop")); }
    let mut items = Vec::new();
    for root in roots { collect_shortcuts(&root, &mut items, 0); }
    items.sort_by(|a, b| a.name.to_lowercase().cmp(&b.name.to_lowercase()));
    items.dedup_by(|a, b| a.path.eq_ignore_ascii_case(&b.path));
    Ok(items)
}

#[tauri::command]
fn launch_item(path: String) -> Result<(), String> {
    let file = Path::new(&path);
    if !file.is_file() { return Err("This shortcut no longer exists. Refresh the launcher list.".into()); }
    let extension = file.extension().and_then(|v| v.to_str()).unwrap_or("").to_ascii_lowercase();
    if !["lnk", "url", "exe"].contains(&extension.as_str()) {
        return Err("GLASSCORE can launch Start Menu shortcuts and executable files only.".into());
    }
    #[cfg(windows)]
    {
        Command::new("explorer.exe").arg(file).spawn().map(|_| ()).map_err(|e| format!("Windows could not open this item: {e}"))
    }
    #[cfg(not(windows))]
    {
        let _ = file;
        Err("Launching local Windows applications is available in the Windows desktop app.".into())
    }
}

#[derive(Debug, Clone, Serialize)]
struct WindowEntry {
    handle: String,
    title: String,
}

#[cfg(windows)]
unsafe extern "system" fn collect_windows(hwnd: HWND, data: LPARAM) -> BOOL {
    let windows = &mut *(data as *mut Vec<WindowEntry>);
    if IsWindowVisible(hwnd) == 0 || !GetWindow(hwnd, GW_OWNER).is_null() || windows.len() >= 120 {
        return 1;
    }
    let length = GetWindowTextLengthW(hwnd);
    if length <= 0 { return 1; }
    let mut buffer = vec![0_u16; (length as usize).saturating_add(1)];
    let copied = GetWindowTextW(hwnd, buffer.as_mut_ptr(), buffer.len() as i32);
    if copied <= 0 { return 1; }
    let title = String::from_utf16_lossy(&buffer[..copied as usize]).trim().to_string();
    if title.is_empty() || title.to_ascii_uppercase().contains("GLASSCORE") { return 1; }
    windows.push(WindowEntry { handle: (hwnd as usize).to_string(), title });
    1
}

#[tauri::command]
fn list_open_windows() -> Result<Vec<WindowEntry>, String> {
    #[cfg(windows)]
    {
        let mut windows = Vec::<WindowEntry>::new();
        let result = unsafe { EnumWindows(Some(collect_windows), &mut windows as *mut _ as LPARAM) };
        if result == 0 { return Err("Windows could not enumerate open windows.".into()); }
        windows.sort_by(|a, b| a.title.to_lowercase().cmp(&b.title.to_lowercase()));
        Ok(windows)
    }
    #[cfg(not(windows))]
    { Err("Window management is available in the Windows desktop app.".into()) }
}

fn layout_rect(layout: &str, origin_x: i32, origin_y: i32, screen_width: i32, screen_height: i32) -> Result<(i32, i32, i32, i32), String> {
    if screen_width <= 0 || screen_height <= 0 { return Err("Invalid display dimensions.".into()); }
    let half_width = screen_width / 2;
    let half_height = screen_height / 2;
    Ok(match layout {
        "left" => (origin_x, origin_y, half_width, screen_height),
        "right" => (origin_x + half_width, origin_y, screen_width - half_width, screen_height),
        "top" => (origin_x, origin_y, screen_width, half_height),
        "bottom" => (origin_x, origin_y + half_height, screen_width, screen_height - half_height),
        "left-wide" => (origin_x, origin_y, (screen_width * 2) / 3, screen_height),
        "right-wide" => (origin_x + screen_width / 3, origin_y, screen_width - screen_width / 3, screen_height),
        "left-third" => (origin_x, origin_y, screen_width / 3, screen_height),
        "right-third" => (origin_x + (screen_width * 2) / 3, origin_y, screen_width - (screen_width * 2) / 3, screen_height),
        "top-left" => (origin_x, origin_y, half_width, half_height),
        "top-right" => (origin_x + half_width, origin_y, screen_width - half_width, half_height),
        "bottom-left" => (origin_x, origin_y + half_height, half_width, screen_height - half_height),
        "bottom-right" => (origin_x + half_width, origin_y + half_height, screen_width - half_width, screen_height - half_height),
        "center" => (origin_x + screen_width / 4, origin_y + screen_height / 8, half_width, screen_height * 3 / 4),
        "maximize" => (origin_x, origin_y, screen_width, screen_height),
        _ => return Err("Unsupported window layout.".into()),
    })
}

#[tauri::command]
fn arrange_window(handle: String, layout: String) -> Result<(), String> {
    #[cfg(windows)]
    {
        use std::ffi::c_void;
        let raw_handle = handle.parse::<usize>().map_err(|_| "Invalid window handle.".to_string())?;
        let hwnd = raw_handle as HWND;
        if hwnd.is_null() || unsafe { IsWindow(hwnd) } == 0 || unsafe { IsWindowVisible(hwnd) } == 0 {
            return Err("That window is no longer available. Refresh the window list.".into());
        }
        // Resolve the monitor containing the target window, not just the primary display.
        let monitor = unsafe { MonitorFromWindow(hwnd, MONITOR_DEFAULTTONEAREST) };
        if monitor.is_null() { return Err("Could not identify the display containing that window.".into()); }
        let mut monitor_info: MONITORINFO = unsafe { std::mem::zeroed() };
        monitor_info.cbSize = std::mem::size_of::<MONITORINFO>() as u32;
        if unsafe { GetMonitorInfoW(monitor, &mut monitor_info) } == 0 {
            return Err("Could not read the selected display's work area.".into());
        }
        let work_area = monitor_info.rcWork;
        let (origin_x, origin_y, width, height) = (
            work_area.left,
            work_area.top,
            work_area.right - work_area.left,
            work_area.bottom - work_area.top,
        );
        let (x, y, width, height) = layout_rect(&layout, origin_x, origin_y, width, height)?;
        // Restore minimized/maximized windows before applying the requested rectangle.
        unsafe { ShowWindow(hwnd, SW_RESTORE); }
        let positioned = unsafe {
            SetWindowPos(hwnd, std::ptr::null_mut::<c_void>(), x, y, width, height, SWP_NOZORDER | SWP_SHOWWINDOW)
        };
        if positioned == 0 { return Err("Windows could not arrange that window. It may have closed or become unavailable.".into()); }
        unsafe { SetForegroundWindow(hwnd); }
        Ok(())
    }
    #[cfg(not(windows))]
    { let _ = (handle, layout); Err("Window management is available in the Windows desktop app.".into()) }
}

#[derive(Debug, Serialize)]
struct SystemSnapshot {
    cpu_usage: f32,
    memory_used_mb: u64,
    memory_total_mb: u64,
}

#[tauri::command]
fn get_system_snapshot(state: State<'_, SystemState>) -> Result<SystemSnapshot, String> {
    let mut system = state.0.lock().map_err(|e| e.to_string())?;
    system.refresh_cpu_usage();
    system.refresh_memory();
    Ok(SystemSnapshot {
        cpu_usage: system.global_cpu_usage(),
        memory_used_mb: system.used_memory() / 1024 / 1024,
        memory_total_mb: system.total_memory() / 1024 / 1024,
    })
}


// Windows appearance presets are deliberately narrow, opt-in and reversible.
#[tauri::command]
fn apply_windows_preset(app: tauri::AppHandle, preset: String) -> Result<String, String> {
    #[cfg(windows)]
    {
        let (apps_light, system_light, transparency, label) = match preset.as_str() {
            "dark-glass" => (0, 0, 1, "Dark mode + transparency"),
            "light-glass" => (1, 1, 1, "Light mode + transparency"),
            "dark-opaque" => (0, 0, 0, "Dark mode + reduced transparency"),
            _ => return Err("Unsupported Windows appearance preset.".into()),
        };
        let dir = app.path().app_config_dir().map_err(|e| e.to_string())?.join("registry-backups");
        fs::create_dir_all(&dir).map_err(|e| format!("Could not create backup folder: {e}"))?;
        let stamp = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map_err(|e| e.to_string())?.as_secs();
        let backup_dir = dir.join(format!("before-{stamp}"));
        fs::create_dir_all(&backup_dir).map_err(|e| format!("Could not create backup: {e}"))?;
        let personalize = backup_dir.join("personalize.reg");
        let dwm = backup_dir.join("dwm.reg");
        let export_one = Command::new("reg.exe").args(["export", r"HKCU\Software\Microsoft\Windows\CurrentVersion\Themes\Personalize"]).arg(&personalize).arg("/y").output().map_err(|e| format!("Could not start registry backup: {e}"))?;
        if !export_one.status.success() { return Err(format!("Backup failed; no Windows settings were changed. {}", String::from_utf8_lossy(&export_one.stderr).trim())); }
        let export_two = Command::new("reg.exe").args(["export", r"HKCU\Software\Microsoft\Windows\DWM"]).arg(&dwm).arg("/y").output().map_err(|e| format!("Could not start registry backup: {e}"))?;
        if !export_two.status.success() { return Err(format!("Backup failed; no Windows settings were changed. {}", String::from_utf8_lossy(&export_two.stderr).trim())); }
        fs::write(dir.join("latest-backup.txt"), backup_dir.to_string_lossy().as_bytes()).map_err(|e| format!("Could not record backup location: {e}"))?;
        let key = r"HKCU\Software\Microsoft\Windows\CurrentVersion\Themes\Personalize";
        for (name, value) in [("AppsUseLightTheme", apps_light), ("SystemUsesLightTheme", system_light), ("EnableTransparency", transparency)] {
            let result = Command::new("reg.exe").args(["add", key, "/v", name, "/t", "REG_DWORD", "/d", &value.to_string(), "/f"]).output().map_err(|e| format!("Could not apply {name}: {e}"))?;
            if !result.status.success() {
                return Err(format!("Windows rejected {name}. Your pre-change backup is saved at {}. {}", backup_dir.display(), String::from_utf8_lossy(&result.stderr).trim()));
            }
        }
        Ok(format!("{label} applied. A pre-change registry backup was saved locally. Windows may take a few seconds to refresh its colours."))
    }
    #[cfg(not(windows))]
    { let _ = (app, preset); Err("Windows appearance controls are available only in the native Windows app.".into()) }
}

#[tauri::command]
fn restore_windows_backup(app: tauri::AppHandle) -> Result<String, String> {
    #[cfg(windows)]
    {
        let dir = app.path().app_config_dir().map_err(|e| e.to_string())?.join("registry-backups");
        let backup_dir = fs::read_to_string(dir.join("latest-backup.txt")).map_err(|_| "No GLASSCORE registry backup was found yet.".to_string())?;
        let backup_dir = PathBuf::from(backup_dir.trim());
        if backup_dir.parent() != Some(dir.as_path()) || !backup_dir.is_dir() {
            return Err("The recorded backup location is invalid. No registry import was attempted.".into());
        }
        let personalize = backup_dir.join("personalize.reg");
        let dwm = backup_dir.join("dwm.reg");
        for file in [&personalize, &dwm] {
            if !file.is_file() { return Err(format!("Backup file is missing: {}", file.display())); }
            let result = Command::new("reg.exe").arg("import").arg(file).output().map_err(|e| format!("Could not start registry restore: {e}"))?;
            if !result.status.success() { return Err(format!("Could not restore {}. {}", file.display(), String::from_utf8_lossy(&result.stderr).trim())); }
        }
        Ok("The last saved Windows appearance backup was restored. Windows may take a few seconds to refresh.".into())
    }
    #[cfg(not(windows))]
    { let _ = app; Err("Windows appearance restore is available only in the native Windows app.".into()) }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_global_shortcut::Builder::new().with_handler(|app, _shortcut, event| {
            if event.state == ShortcutState::Pressed {
                if let Some(window) = app.get_webview_window("main") {
                    let _ = window.show();
                    let _ = window.unminimize();
                    let _ = window.set_focus();
                    let _ = window.emit("glasscore://open-launcher", ());
                }
            }
        }).build())
        .setup(|app| {
            let path = settings_path(app.handle()).map_err(std::io::Error::other)?;
            let settings = fs::read_to_string(path).ok()
                .and_then(|raw| serde_json::from_str::<AppSettings>(&raw).ok())
                .unwrap_or_default();
            if settings.launch_on_startup {
                if let Err(error) = set_startup_registration(true) {
                    eprintln!("GLASSCORE startup registration could not be restored: {error}");
                }
            }
            // Only CPU and memory are exposed by the UI. Avoid enumerating every process
            // or collecting unrelated system information on startup.
            let mut system = System::new();
            system.refresh_cpu_usage();
            system.refresh_memory();
            app.manage(SettingsState(Mutex::new(settings)));
            app.manage(SystemState(Mutex::new(system)));
            let shortcut_path = launcher_shortcut_path(app.handle()).map_err(std::io::Error::other)?;
            let shortcut = fs::read_to_string(shortcut_path).ok()
                .map(|value| value.trim().to_string())
                .filter(|value| ALLOWED_LAUNCHER_SHORTCUTS.contains(&value.as_str()))
                .unwrap_or_else(|| "CTRL+ALT+SPACE".into());
            app.manage(LauncherShortcutState(Mutex::new(shortcut.clone())));

            // A shortcut conflict must never prevent GLASSCORE from starting.
            if let Err(error) = app.global_shortcut().register(shortcut.as_str()) {
                eprintln!("GLASSCORE global shortcut unavailable ({shortcut}): {error}");
            }

            // The tray is always available, but closing to the tray is opt-in.
            let show = MenuItem::with_id(app, "show", "Show GLASSCORE", true, None::<&str>)?;
            let quit = MenuItem::with_id(app, "quit", "Quit GLASSCORE", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&show, &quit])?;
            let icon = tauri::image::Image::new_owned(tray_icon_pixels(), 32, 32);
            TrayIconBuilder::new()
                .menu(&menu)
                .tooltip("GLASSCORE")
                .icon(icon)
                .show_menu_on_left_click(true)
                .on_menu_event(|app, event| match event.id().as_ref() {
                    "show" => {
                        if let Some(window) = app.get_webview_window("main") {
                            let _ = window.show();
                            let _ = window.unminimize();
                            let _ = window.set_focus();
                        }
                    }
                    "quit" => app.exit(0),
                    _ => {}
                })
                .build(app)?;
            Ok(())
        })
        .on_window_event(|window, event| {
            if let WindowEvent::CloseRequested { api, .. } = event {
                // Floating widgets should close normally, independently of the main window.
                if window.label() != "main" { return; }
                let minimize_to_tray = window
                    .app_handle()
                    .state::<SettingsState>()
                    .0
                    .lock()
                    .map(|settings| settings.minimize_to_tray)
                    .unwrap_or(false);
                if minimize_to_tray {
                    api.prevent_close();
                    let _ = window.hide();
                } else {
                    // Closing the main window must quit even if a widget is open, so the tray
                    // cannot leave a background process with no main window to restore.
                    api.prevent_close();
                    window.app_handle().exit(0);
                }
            }
        })
        .invoke_handler(tauri::generate_handler![get_settings, save_settings, get_system_snapshot, read_wallpaper_preview, set_desktop_wallpaper, get_launcher_items, get_launcher_favorites, save_launcher_favorites, get_launcher_recent, clear_launcher_recent, record_launcher_launch, launch_item, list_open_windows, arrange_window, apply_windows_preset, restore_windows_backup, get_launcher_hotkey, set_launcher_hotkey, get_lively_status, set_animated_wallpaper, set_lively_playback])
        .run(tauri::generate_context!())
        .expect("error while running GLASSCORE");
}


// A tiny generated RGBA icon avoids shipping a heavyweight image dependency.
fn tray_icon_pixels() -> Vec<u8> {
    let mut pixels = vec![0_u8; 32 * 32 * 4];
    for y in 0..32 {
        for x in 0..32 {
            let dx = x as i32 - 15;
            let dy = y as i32 - 15;
            let ring = (dx * dx + dy * dy <= 190) && (dx * dx + dy * dy >= 115);
            let slash = (x as i32 - y as i32).abs() <= 2 && (7..25).contains(&x) && (7..25).contains(&y);
            if ring || slash {
                let i = (y * 32 + x) * 4;
                pixels[i] = 45;
                pixels[i + 1] = 220;
                pixels[i + 2] = 255;
                pixels[i + 3] = 255;
            }
        }
    }
    pixels
}


#[cfg(test)]
mod tests {
    use super::AppSettings;

    #[test]
    fn wallpaper_preview_checks_format_headers() {
        assert!(super::wallpaper_header_matches("png", &[137, 80, 78, 71, 13, 10, 26, 10, 0]));
        assert!(super::wallpaper_header_matches("jpeg", &[0xff, 0xd8, 0xff, 0]));
        assert!(super::wallpaper_header_matches("bmp", b"BMtest"));
        assert!(!super::wallpaper_header_matches("jpg", b"<html>"));
        assert!(!super::wallpaper_header_matches("png", b"BMtest"));
        assert!(!super::wallpaper_header_matches("svg", b"<svg>"));
    }

    #[test]
    fn wallpaper_preview_rejects_disguised_and_oversized_files() {
        let unique = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).unwrap().as_nanos();
        let dir = std::env::temp_dir().join(format!("glasscore-preview-{}-{unique}", std::process::id()));
        std::fs::create_dir_all(&dir).unwrap();
        let valid = dir.join("valid.png");
        let fake = dir.join("disguised.png");
        let large = dir.join("large.bmp");
        std::fs::write(&valid, [137, 80, 78, 71, 13, 10, 26, 10, 0]).unwrap();
        std::fs::write(&fake, b"<html>not an image</html>").unwrap();
        std::fs::File::create(&large).unwrap().set_len(super::MAX_WALLPAPER_PREVIEW_BYTES + 1).unwrap();
        let accepted = super::read_wallpaper_preview_bytes(valid.to_str().unwrap()).is_ok();
        let fake_rejected = super::read_wallpaper_preview_bytes(fake.to_str().unwrap()).is_err();
        let large_rejected = super::read_wallpaper_preview_bytes(large.to_str().unwrap()).is_err();
        std::fs::remove_dir_all(dir).unwrap();
        assert!(accepted && fake_rejected && large_rejected);
    }

    #[test]
    fn defaults_are_safe_and_lightweight() {
        let settings = AppSettings::default();
        assert!(!settings.minimize_to_tray);
        assert!(!settings.launch_on_startup);
        assert!(settings.glass_effects);
        assert_eq!(settings.accent_color, "violet");
        assert!(settings.widget_clock && settings.widget_date && settings.widget_system);
    }

    #[test]
    fn older_settings_json_gets_new_accent_default() {
        let old = r#"{"low_power_mode":false,"glass_effects":true,"launch_on_startup":false,"minimize_to_tray":false}"#;
        let settings: AppSettings = serde_json::from_str(old).expect("old settings should remain readable");
        assert_eq!(settings.accent_color, "violet");
        assert!(settings.widget_clock && settings.widget_date && settings.widget_system);
    }

    #[test]
    fn left_and_right_layouts_split_the_display() {
        assert_eq!(super::layout_rect("left", 0, 0, 1920, 1080).unwrap(), (0, 0, 960, 1080));
        assert_eq!(super::layout_rect("right", 0, 0, 1920, 1080).unwrap(), (960, 0, 960, 1080));
        assert_eq!(super::layout_rect("left", 0, 40, 1920, 1000).unwrap(), (0, 40, 960, 1000));
    }

    #[test]
    fn unsupported_layout_is_rejected() {
        assert!(super::layout_rect("random", 0, 0, 1920, 1080).is_err());
        assert!(super::layout_rect("left", 0, 0, 0, 1080).is_err());
    }

    #[test]
    fn odd_display_dimensions_keep_every_layout_inside_the_work_area() {
        let (x, y, width, height) = ( -1920, 24, 1365, 741 );
        for layout in ["left", "right", "top", "bottom", "left-wide", "right-wide", "left-third", "right-third", "top-left", "top-right", "bottom-left", "bottom-right", "center", "maximize"] {
            let (left, top, w, h) = super::layout_rect(layout, x, y, width, height).unwrap();
            assert!(w > 0 && h > 0, "{layout} must have positive dimensions");
            assert!(left >= x && top >= y, "{layout} must not start outside the work area");
            assert!(left + w <= x + width, "{layout} must not exceed the work area width");
            assert!(top + h <= y + height, "{layout} must not exceed the work area height");
        }
    }

    #[test]
    fn advanced_tiling_presets_use_the_work_area() {
        assert_eq!(super::layout_rect("top", 0, 40, 1920, 1000).unwrap(), (0, 40, 1920, 500));
        assert_eq!(super::layout_rect("bottom", 0, 40, 1920, 1000).unwrap(), (0, 540, 1920, 500));
        assert_eq!(super::layout_rect("left-wide", 0, 0, 1500, 900).unwrap(), (0, 0, 1000, 900));
        assert_eq!(super::layout_rect("right-wide", 0, 0, 1500, 900).unwrap(), (500, 0, 1000, 900));
        assert_eq!(super::layout_rect("left-third", 0, 0, 1500, 900).unwrap(), (0, 0, 500, 900));
        assert_eq!(super::layout_rect("right-third", 0, 0, 1500, 900).unwrap(), (1000, 0, 500, 900));
    }
}