import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { AppearanceTuning, readMaterial, normalizeMaterial, type MaterialPreferences } from './AppearanceTuning';
import { WallpaperGallery } from './WallpaperGallery';
import { useReducedMotion } from 'framer-motion';
import { useFeedback, useSmoothScroll, LoadingNodes } from './components/ui/Feedback';
import { NoiseOverlay } from './components/ui/NoiseOverlay';
import { WorkspaceStudio, LocalCount, CommandPalette, scenes, type WorkspaceScene } from './WorkspaceStudio';
import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { WebviewWindow } from '@tauri-apps/api/webviewWindow';
import { open } from '@tauri-apps/plugin-dialog';
import {
  Volume2, VolumeX, PanelLeft, ChevronDown, Activity, AppWindow, ArrowUpRight, AudioWaveform, Bell, Blocks, ChevronRight,
  Command, Gauge, Grid2X2, Layers3, Search, Settings2, Play, RefreshCw,
  ShieldCheck, Wallpaper, WandSparkles, MonitorUp, LayoutGrid, Star, X, Maximize2,
  CalendarDays, Check, Circle, Clipboard, Copy, Focus, Minus, Pause, Plus, RotateCcw, Square, Timer, Trash2, Zap,
} from 'lucide-react';

type Module = { id: string; title: string; detail: string; icon: typeof Grid2X2; status: string; color: string };
type Settings = { low_power_mode: boolean; glass_effects: boolean; launch_on_startup: boolean; minimize_to_tray: boolean; accent_color: string; widget_clock: boolean; widget_date: boolean; widget_system: boolean };
type Snapshot = { cpu_usage: number; memory_used_mb: number; memory_total_mb: number };
type LauncherItem = { name: string; path: string; kind: string };
type WindowEntry = { handle: string; title: string };
type WindowRule = { title: string; layout: string; updatedAt: number };
const windowLayouts = new Set(['left', 'right', 'top', 'bottom', 'left-wide', 'right-wide', 'left-third', 'right-third', 'top-left', 'top-right', 'bottom-left', 'bottom-right', 'center', 'maximize']);
const readWindowRules = (): WindowRule[] => {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem('glasscore.window-rules') || '[]');
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is WindowRule => Boolean(item) && typeof item === 'object' && typeof (item as WindowRule).title === 'string' && (item as WindowRule).title.trim().length > 0 && (item as WindowRule).title.length <= 512 && windowLayouts.has((item as WindowRule).layout) && Number.isFinite((item as WindowRule).updatedAt)).slice(0, 60);
  } catch { return []; }
};
type FocusTask = { id: string; title: string; done: boolean; createdAt: number };
type Notice = { id: string; title: string; detail: string; time: number };
type ClipboardEntry = { id: string; text: string; time: number };
type Skin = 'liquid' | 'cyberpunk' | 'material' | 'arcade' | 'windows' | 'neo' | 'nothing' | 'matte';
const skins: { id: Skin; name: string; note: string }[] = [
  { id: 'liquid', name: 'Frosted glass', note: 'Translucent, lightly tinted panels' },
  { id: 'cyberpunk', name: 'Dark', note: 'Solid dark surfaces' },
  { id: 'material', name: 'Soft', note: 'Rounded surfaces and subtle depth' },
  { id: 'arcade', name: 'High contrast', note: 'Clear edges and stronger contrast' },
  { id: 'windows', name: 'Windows', note: 'Familiar rounded desktop panels' },
  { id: 'neo', name: 'Outline', note: 'Defined borders and square corners' },
  { id: 'nothing', name: 'Minimal', note: 'Simple monochrome surfaces' },
  { id: 'matte', name: 'Matte', note: 'Flat, low-glare surfaces' },
];
const defaults: Settings = { low_power_mode: false, glass_effects: true, launch_on_startup: false, minimize_to_tray: false, accent_color: 'cyan', widget_clock: true, widget_date: true, widget_system: true };
const accents = [{ id: 'cyan', name: 'Cyan', hex: '#00f0ff' }, { id: 'violet', name: 'Lilac', hex: '#b5a6d9' }, { id: 'rose', name: 'Rose', hex: '#d3a0b1' }, { id: 'amber', name: 'Amber', hex: '#d8b382' }];
const modules: Module[] = [
  { id: 'overview', title: 'Overview', detail: 'Appearance, local tools and activity', icon: Grid2X2, status: 'LIVE', color: 'cyan' },
  { id: 'glass', title: 'Appearance', detail: 'Choose a color, surface style and transparency for GLASSCORE', icon: Layers3, status: 'LIVE', color: 'violet' },
  { id: 'wallpaper', title: 'Wallpaper', detail: 'Set a desktop image or use an installed animated wallpaper provider', icon: Wallpaper, status: 'LIVE', color: 'pink' },
  { id: 'widgets', title: 'Widgets', detail: 'Choose clock, date and resource panels for the desktop', icon: Blocks, status: 'LIVE', color: 'cyan' },
  { id: 'launcher', title: 'App launcher', detail: 'Search shortcuts installed on this PC', icon: Command, status: 'LIVE', color: 'violet' },
  { id: 'windows', title: 'Window layouts', detail: 'Arrange open application windows and save layouts', icon: AppWindow, status: 'LIVE', color: 'pink' },
  { id: 'tweaks', title: 'Windows settings', detail: 'Apply reversible Windows appearance changes and restore backups', icon: WandSparkles, status: 'LIVE', color: 'amber' },
  { id: 'performance', title: 'Performance', detail: 'Control motion, rendering and background behavior', icon: Gauge, status: 'LIVE', color: 'cyan' },
  { id: 'focus', title: 'Focus & tasks', detail: 'Start a focus timer and keep a local task list', icon: Focus, status: 'LIVE', color: 'violet' },
  { id: 'calendar', title: 'Calendar', detail: 'Check the date and time from your device', icon: CalendarDays, status: 'LIVE', color: 'cyan' },
  { id: 'clipboard', title: 'Clipboard', detail: 'Keep a local history of text that you capture manually', icon: Clipboard, status: 'LIVE', color: 'amber' },
  { id: 'quick', title: 'Shortcuts', detail: 'Access commonly used tools', icon: Zap, status: 'LIVE', color: 'pink' },
];
const navigationGroups = [
  { label: 'Workspace', ids: ['overview', 'glass', 'wallpaper', 'widgets'] },
  { label: 'Tools', ids: ['launcher', 'windows', 'focus', 'calendar', 'clipboard', 'quick'] },
  { label: 'Settings', ids: ['tweaks', 'performance'] },
];
const isRecord = (value: unknown): value is Record<string, unknown> => Boolean(value && typeof value === 'object' && !Array.isArray(value));
const isBoundedText = (value: unknown, max: number): value is string => typeof value === 'string' && value.length > 0 && value.length <= max;
const isTimeStamp = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && Math.abs(value) <= 8.64e15;
function readLocalList<T extends { id: string }>(key: string, check: (value: unknown) => value is T, max: number): T[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) || '[]');
    if (!Array.isArray(value)) return [];
    const seen = new Set<string>();
    return value.filter(check).filter(item => { if (seen.has(item.id)) return false; seen.add(item.id); return true; }).slice(0, max);
  }
  catch { return []; }
}
const isTask = (value: unknown): value is FocusTask => isRecord(value) && isBoundedText(value.id, 128) && isBoundedText(value.title, 120) && typeof value.done === 'boolean' && isTimeStamp(value.createdAt);
const isNotice = (value: unknown): value is Notice => isRecord(value) && isBoundedText(value.id, 128) && isBoundedText(value.title, 200) && isBoundedText(value.detail, 12000) && isTimeStamp(value.time);
const isClipboardEntry = (value: unknown): value is ClipboardEntry => isRecord(value) && isBoundedText(value.id, 128) && isBoundedText(value.text, 12000) && isTimeStamp(value.time);
function normalizeSettings(value: unknown): Settings {
  const safe = { ...defaults };
  if (!isRecord(value)) return safe;
  const bools: (Exclude<keyof Settings,'accent_color'>)[] = ['low_power_mode', 'glass_effects', 'launch_on_startup', 'minimize_to_tray', 'widget_clock', 'widget_date', 'widget_system'];
  for (const key of bools) if (typeof value[key] === 'boolean') safe[key] = value[key] as boolean;
  if (typeof value.accent_color === 'string' && accents.some(accent => accent.id === value.accent_color)) safe.accent_color = value.accent_color;
  return safe;
}
const MAX_APP_BACKDROP_LENGTH = 600_000;
function safeAppBackdrop(value: unknown): string {
  return typeof value === 'string' && value.length <= MAX_APP_BACKDROP_LENGTH && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(value) ? value : '';
}
function readAppBackdrop(): string {
  try { return safeAppBackdrop(localStorage.getItem('glasscore.app-backdrop')); } catch { return ''; }
}
const isDesktop = () => '__TAURI_INTERNALS__' in window;

function MainApp() {
  const [active, setActive] = useState('overview');
  const [settings, setSettings] = useState<Settings>(defaults);
  const [material, setMaterial] = useState<MaterialPreferences>(readMaterial);
  const [appBackdrop, setAppBackdrop] = useState(readAppBackdrop);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [sceneBusy, setSceneBusy] = useState(false);
  const [pins, setPins] = useState<string[]>(() => {
    try { const saved: unknown = JSON.parse(localStorage.getItem('glasscore.pins') || 'null');
      return Array.isArray(saved) ? [...new Set(saved.filter((id): id is string => typeof id === 'string' && id !== 'overview' && modules.some(m => m.id === id)))].slice(0, 5) : ['glass', 'wallpaper', 'widgets'];
    } catch { return ['glass', 'wallpaper', 'widgets']; }
  });
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [backendReady, setBackendReady] = useState(false);
  const [telemetryError, setTelemetryError] = useState('');
  const [settingsError, setSettingsError] = useState('');
  const [settingsSaved, setSettingsSaved] = useState(false);
  const [wallpaperPath, setWallpaperPath] = useState('');
  const [wallpaperStatus, setWallpaperStatus] = useState('');
  const [galleryBusy, setGalleryBusy] = useState(false);
  const [wallpaperBusy, setWallpaperBusy] = useState(false);
  const [widgetWindowStatus, setWidgetWindowStatus] = useState('');
  const [animatedWallpaperPath, setAnimatedWallpaperPath] = useState('');
  const [livelyEngineStatus, setLivelyEngineStatus] = useState('Lively engine not checked yet.');
  const [animatedWallpaperBusy, setAnimatedWallpaperBusy] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const [launcherItems, setLauncherItems] = useState<LauncherItem[]>([]);
  const [launcherQuery, setLauncherQuery] = useState('');
  const [launcherLoading, setLauncherLoading] = useState(false);
  const [launcherStatus, setLauncherStatus] = useState('');
  const [launcherBusyPath, setLauncherBusyPath] = useState('');
  const [launcherFavorites, setLauncherFavorites] = useState<string[]>([]);
  const [launcherFilter, setLauncherFilter] = useState<'all' | 'favorites' | 'recent'>('all');
  const [launcherRecent, setLauncherRecent] = useState<string[]>([]);
  const [launcherSelectedIndex, setLauncherSelectedIndex] = useState(0);
  const [launcherHotkey, setLauncherHotkey] = useState('CTRL+ALT+SPACE');
  const [launcherFocusMode, setLauncherFocusMode] = useState(false);
  const launcherInputRef = useRef<HTMLInputElement>(null);
  const [hotkeyStatus, setHotkeyStatus] = useState('');
  const [openWindows, setOpenWindows] = useState<WindowEntry[]>([]);
  const [selectedWindow, setSelectedWindow] = useState<string | null>(null);
  const [windowsLoading, setWindowsLoading] = useState(false);
  const [windowStatus, setWindowStatus] = useState('');
  const [windowBusy, setWindowBusy] = useState(false);
  const [windowRules, setWindowRules] = useState<WindowRule[]>(readWindowRules);
  const [tweakBusy, setTweakBusy] = useState(false);
  const [tweakStatus, setTweakStatus] = useState('');
  const [skin, setSkin] = useState<Skin>(() => { try { const saved = localStorage.getItem('glasscore.skin') as Skin | null; return saved && skins.some((item) => item.id === saved) ? saved : 'liquid'; } catch { return 'liquid'; } });
  const [focusTasks, setFocusTasks] = useState<FocusTask[]>(() => readLocalList('glasscore.tasks', isTask, 100));
  const [newTask, setNewTask] = useState('');
  const [focusSeconds, setFocusSeconds] = useState(25 * 60);
  const [focusRunning, setFocusRunning] = useState(false);
  const focusDeadline = useRef<number | null>(null);
  const [focusDuration, setFocusDuration] = useState(25);
  const [notices, setNotices] = useState<Notice[]>(() => readLocalList('glasscore.notices', isNotice, 30));
  const [noticeOpen, setNoticeOpen] = useState(false);
  const [clipboardEntries, setClipboardEntries] = useState<ClipboardEntry[]>(() => readLocalList('glasscore.clipboard', isClipboardEntry, 30));
  const [clipboardStatus, setClipboardStatus] = useState('Clipboard capture is manual. GLASSCORE never monitors clipboard activity in the background.');
  const [quickPanelOpen, setQuickPanelOpen] = useState(false);
  const current = modules.find((m) => m.id === active) ?? modules[0];
  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const reduceMotion = useReducedMotion();
  const motion = !settings.low_power_mode && !reduceMotion;
  const busy = galleryBusy || launcherLoading || windowsLoading || wallpaperBusy || animatedWallpaperBusy || tweakBusy;
  const { sound, toggleSound } = useFeedback(active, busy);
  useSmoothScroll(motion, active);
  const navigate = useCallback((id: string) => { setMobileMenu(false); setActive(id); setLauncherFocusMode(false); setQuickPanelOpen(false); setNoticeOpen(false); document.querySelector('.main-area .content-wrap')?.scrollTo({ top: 0 }); }, []);
  const togglePin = (id: string) => setPins(previous => previous.includes(id) ? previous.filter(pin => pin !== id) : previous.length < 5 ? [...previous, id] : previous);
  useEffect(() => { try { localStorage.setItem('glasscore.pins', JSON.stringify(pins)); } catch { /* session remains usable */ } }, [pins]);
  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileMenu(false); setNoticeOpen(false); setQuickPanelOpen(false);
      }
      if (document.querySelector('.pin-editor[open]')) return;
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); setQuickPanelOpen(false); setNoticeOpen(false); setMobileMenu(false); setPaletteOpen(value => !value); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  const Icon = current.icon;
  const updateMaterial = (next: MaterialPreferences) => {
    const safe = normalizeMaterial(next);
    try { localStorage.setItem('glasscore.material', JSON.stringify(safe)); setMaterial(safe); setSettingsError(''); }
    catch { setSettingsError('Could not save appearance tuning on this device.'); }
  };
  const updateAppBackdrop = (value: string) => {
    const safe = safeAppBackdrop(value);
    if (value && !safe) { setSettingsError('The selected preview is too large for the local app background.'); return false; }
    try {
      if (safe) localStorage.setItem('glasscore.app-backdrop', safe);
      else localStorage.removeItem('glasscore.app-backdrop');
      setAppBackdrop(safe); setSettingsError(''); return true;
    } catch { setSettingsError('Could not save the app background on this device.'); return false; }
  };
  const activeAccent = accents.find(a => a.id === settings.accent_color)?.hex ?? '#00f0ff';
  useEffect(() => {
    const content = document.querySelector<HTMLElement>('.main-area .content-wrap');
    const toolbar = document.querySelector<HTMLElement>('.main-area .topbar');
    if (!content || !toolbar) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const range = content.scrollHeight - content.clientHeight;
      const progress = range > 0 ? Math.min(1, content.scrollTop / range) : 0;
      toolbar.style.setProperty('--workspace-progress', String(progress));
      toolbar.dataset.scrolled = content.scrollTop > 5 ? 'true' : 'false';
    };
    const queue = () => { if (!frame) frame = requestAnimationFrame(update); };
    content.addEventListener('scroll', queue, { passive: true });
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(queue);
    ro?.observe(content); if (content.firstElementChild) ro?.observe(content.firstElementChild);
    queue();
    return () => { content.removeEventListener('scroll', queue); ro?.disconnect(); cancelAnimationFrame(frame); };
  }, [active]);

  useEffect(() => {
    if (!isDesktop()) return;
    let disposed = false;
    let unlisten: (() => void) | undefined;
    void listen('glasscore://open-launcher', () => { navigate('launcher'); setPaletteOpen(false); setLauncherQuery(''); setLauncherFocusMode(true); }).then((stop) => { if (disposed) stop(); else unlisten = stop; }).catch(() => {});
    return () => { disposed = true; unlisten?.(); };
  }, []);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      if (isDesktop()) {
        try { const saved = await invoke<Settings>('get_settings'); if (alive) { setSettings(normalizeSettings(saved)); setBackendReady(true); } return; }
        catch { /* Browser-safe fallback below. */ }
      }
      try { const raw = localStorage.getItem('glasscore.settings'); if (raw && alive) setSettings(normalizeSettings(JSON.parse(raw))); }
      catch { /* Ignore malformed local preview settings. */ }
      if (alive) setBackendReady(false);
    };
    void load();
    return () => { alive = false; };
  }, []);

  const persistSettings = useCallback(async (next: Settings) => {
    const previous = settings;
    setSettings(next);
    setSettingsSaved(false);
    setSettingsError('');
    if (isDesktop()) {
      try { await invoke('save_settings', { settings: next }); setBackendReady(true); setSettingsSaved(true); return true; }
      catch (error) {
        setSettings(previous);
        setSettingsError('Could not save settings: ' + String(error));
        return false;
      }
    }
    try { localStorage.setItem('glasscore.settings', JSON.stringify(next)); setSettingsSaved(true); return true; }
    catch { setSettings(previous); setSettingsError('Could not save settings in this browser.'); return false; }
  }, [settings]);

  const currentScene = scenes.find(scene => skin === scene.skin && settings.glass_effects === scene.glass && settings.low_power_mode === scene.lowPower)?.id;
  const applyScene = async (scene: WorkspaceScene) => {
    if (sceneBusy) return;
    setSceneBusy(true);
    try { if (await persistSettings({ ...settings, glass_effects: scene.glass, low_power_mode: scene.lowPower })) setSkin(scene.skin); }
    finally { setSceneBusy(false); }
  };
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => { try { localStorage.setItem('glasscore.skin', skin); } catch { /* Keep the current session usable. */ } }, [skin]);
  useEffect(() => { try { localStorage.setItem('glasscore.window-rules', JSON.stringify(windowRules.slice(0, 60))); } catch { /* Window rules remain usable for this session. */ } }, [windowRules]);
  useEffect(() => { try { localStorage.setItem('glasscore.tasks', JSON.stringify(focusTasks.slice(-100))); } catch { /* Local persistence is best-effort. */ } }, [focusTasks]);
  useEffect(() => { try { localStorage.setItem('glasscore.notices', JSON.stringify(notices.slice(0, 30))); } catch { /* Local persistence is best-effort. */ } }, [notices]);
  useEffect(() => { try { localStorage.setItem('glasscore.clipboard', JSON.stringify(clipboardEntries.slice(0, 30))); } catch { /* Local persistence is best-effort. */ } }, [clipboardEntries]);
  useEffect(() => {
    if (!focusRunning || focusSeconds <= 0) { focusDeadline.current = null; return; }
    if (focusDeadline.current === null) focusDeadline.current = Date.now() + focusSeconds * 1000;
    const update = () => { if (focusDeadline.current !== null) setFocusSeconds(Math.max(0, Math.ceil((focusDeadline.current - Date.now()) / 1000))); };
    const timer = window.setInterval(update, 250);
    document.addEventListener('visibilitychange', update);
    return () => { window.clearInterval(timer); document.removeEventListener('visibilitychange', update); };
  }, [focusRunning, focusSeconds > 0]);
  useEffect(() => {
    if (focusSeconds !== 0 || !focusRunning) return;
    setFocusRunning(false);
    setNotices((items) => [{ id: crypto.randomUUID(), title: 'Focus session complete', detail: 'Your focus timer reached zero. Take a short break.', time: Date.now() }, ...items].slice(0, 30));
  }, [focusSeconds, focusRunning]);

  useEffect(() => {
    if ((active !== 'overview' && (active !== 'widgets' || !settings.widget_system)) || !isDesktop()) { setSnapshot(null); return; }
    let alive = true;
    const refresh = async () => {
      try { const data = await invoke<Snapshot>('get_system_snapshot'); if (alive) { setSnapshot(data); setTelemetryError(''); } }
      catch { if (alive) { setSnapshot(null); setTelemetryError('System telemetry is temporarily unavailable.'); } }
    };
    void refresh();
    const timer = window.setInterval(() => { void refresh(); }, settings.low_power_mode ? 10000 : active === 'widgets' ? 5000 : 3000);
    return () => { alive = false; window.clearInterval(timer); };
  }, [active, settings.widget_system, settings.low_power_mode]);


  const refreshLauncher = useCallback(async () => {
    if (!isDesktop()) { setLauncherItems([]); setLauncherStatus('Native Windows mode is required to enumerate and launch local Start Menu shortcuts.'); return; }
    setLauncherLoading(true); setLauncherStatus('Scanning Start Menu and Desktop shortcuts…');
    try { const items = await invoke<LauncherItem[]>('get_launcher_items'); setLauncherItems(items); setLauncherStatus(`${items.length} local shortcuts indexed. Nothing is sent outside this PC.`); }
    catch (error) { setLauncherStatus(`Launcher scan failed: ${String(error)}`); }
    finally { setLauncherLoading(false); }
  }, []);
  useEffect(() => {
    if (active !== 'launcher') return;
    if (isDesktop()) {
      void invoke<string>('get_launcher_hotkey').then(setLauncherHotkey).catch(() => setHotkeyStatus('Could not read the saved global shortcut.'));
      void invoke<string[]>('get_launcher_favorites').then(setLauncherFavorites).catch(() => setLauncherStatus('Could not load saved favourites.'));
      void invoke<string[]>('get_launcher_recent').then(setLauncherRecent).catch(() => setLauncherStatus('Could not load recent launches.'));
    } else {
      try {
        const favorites: unknown = JSON.parse(localStorage.getItem('glasscore.launcher.favorites') || '[]');
        const recent: unknown = JSON.parse(localStorage.getItem('glasscore.launcher.recent') || '[]');
        const savedHotkey = localStorage.getItem('glasscore.launcher.hotkey');
        setLauncherFavorites(Array.isArray(favorites) ? favorites.filter((value): value is string => typeof value === 'string').slice(0, 100) : []);
        setLauncherRecent(Array.isArray(recent) ? recent.filter((value): value is string => typeof value === 'string').slice(0, 30) : []);
        if (savedHotkey && ['CTRL+ALT+SPACE', 'CTRL+SHIFT+SPACE', 'CTRL+ALT+L', 'CTRL+SHIFT+L'].includes(savedHotkey)) setLauncherHotkey(savedHotkey);
      } catch { setLauncherFavorites([]); setLauncherRecent([]); }
    }
  }, [active]);
  useEffect(() => { if (active === 'launcher') void refreshLauncher(); }, [active, refreshLauncher]);
  const toggleLauncherFavorite = async (path: string) => {
    const next = launcherFavorites.includes(path) ? launcherFavorites.filter((saved) => saved !== path) : [...launcherFavorites, path].slice(-100);
    setLauncherFavorites(next);
    try {
      if (isDesktop()) await invoke('save_launcher_favorites', { favorites: next });
      else localStorage.setItem('glasscore.launcher.favorites', JSON.stringify(next));
      setLauncherStatus(`${next.length} favourite shortcut${next.length === 1 ? '' : 's'} saved locally.`);
    } catch (error) {
      setLauncherFavorites(launcherFavorites);
      setLauncherStatus(`Could not save favourites: ${String(error)}`);
    }
  };
  const launchItem = async (item: LauncherItem) => {
    if (!isDesktop()) { setLauncherStatus('Launching local Windows applications requires the native GLASSCORE desktop app.'); return; }
    setLauncherBusyPath(item.path); setLauncherStatus(`Opening ${item.name}…`);
    try { await invoke('launch_item', { path: item.path });
      if (isDesktop()) setLauncherRecent(await invoke<string[]>('record_launcher_launch', { path: item.path }));
      else { const next = [item.path, ...launcherRecent.filter((saved) => saved !== item.path)].slice(0, 30); setLauncherRecent(next); localStorage.setItem('glasscore.launcher.recent', JSON.stringify(next)); }
      setLauncherStatus(`Launch request sent: ${item.name}`); }
    catch (error) { setLauncherStatus(String(error)); }
    finally { setLauncherBusyPath(''); }
  };
  const changeLauncherHotkey = async (shortcut: string) => {
    const previous = launcherHotkey;
    setHotkeyStatus('Updating global shortcut…');
    try {
      if (isDesktop()) {
        const saved = await invoke<string>('set_launcher_hotkey', { shortcut });
        setLauncherHotkey(saved);
      } else {
        setLauncherHotkey(shortcut);
        localStorage.setItem('glasscore.launcher.hotkey', shortcut);
      }
      setHotkeyStatus(`Global shortcut saved: ${shortcut.split('+').join(' + ')}.`);
    } catch (error) {
      setLauncherHotkey(previous);
      setHotkeyStatus(String(error));
    }
  };

  const clearLauncherRecent = async () => {
    try {
      if (isDesktop()) await invoke('clear_launcher_recent');
      else localStorage.setItem('glasscore.launcher.recent', '[]');
      setLauncherRecent([]);
      setLauncherStatus('Recent launch history cleared. Favourites were kept.');
    } catch (error) { setLauncherStatus(`Could not clear recent history: ${String(error)}`); }
  };
  const filteredLauncherItems = launcherItems.filter((item) => item.name.toLowerCase().includes(launcherQuery.trim().toLowerCase()) && (launcherFilter === 'all' || (launcherFilter === 'favorites' ? launcherFavorites.includes(item.path) : launcherRecent.includes(item.path)))).sort((a, b) => (launcherFilter === 'recent' ? launcherRecent.indexOf(a.path) - launcherRecent.indexOf(b.path) : Number(launcherFavorites.includes(b.path)) - Number(launcherFavorites.includes(a.path))) || a.name.localeCompare(b.name)).slice(0, 100);
  const handleLauncherKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') { event.preventDefault(); setLauncherSelectedIndex((index) => Math.min(index + 1, Math.max(0, filteredLauncherItems.length - 1))); }
    else if (event.key === 'ArrowUp') { event.preventDefault(); setLauncherSelectedIndex((index) => Math.max(0, index - 1)); }
    else if (event.key === 'Enter') { event.preventDefault(); const item = filteredLauncherItems[launcherSelectedIndex]; if (item) void launchItem(item); }
    else if (event.key === 'Escape') { event.preventDefault(); if (launcherQuery) setLauncherQuery(''); else if (launcherFocusMode) { setLauncherFocusMode(false); setActive('overview'); } else setActive('overview'); setLauncherSelectedIndex(0); }
  };
  useEffect(() => { setLauncherSelectedIndex(0); }, [launcherQuery, launcherFilter]);
  useEffect(() => { if (launcherFocusMode && active === 'launcher') { const timer = window.setTimeout(() => launcherInputRef.current?.focus(), 80); return () => window.clearTimeout(timer); } }, [launcherFocusMode, active]);

  const refreshOpenWindows = useCallback(async () => {
    if (!isDesktop()) { setOpenWindows([]); setWindowStatus('Native Windows mode is required to inspect and arrange open application windows.'); return; }
    setWindowsLoading(true); setWindowStatus('Finding visible application windows…');
    try {
      const items = await invoke<WindowEntry[]>('list_open_windows');
      setOpenWindows(items);
      setSelectedWindow((current) => current && items.some((item) => item.handle === current) ? current : (items[0]?.handle ?? null));
      setWindowStatus(`${items.length} visible windows found. Select one, then choose a layout.`);
    } catch (error) { setWindowStatus(`Window scan failed: ${String(error)}`); }
    finally { setWindowsLoading(false); }
  }, []);
  useEffect(() => { if (active === 'windows') void refreshOpenWindows(); }, [active, refreshOpenWindows]);
  const arrangeSelectedWindow = async (layout: string) => {
    if (selectedWindow === null) { setWindowStatus('Select an open window first.'); return; }
    const target = openWindows.find((item) => item.handle === selectedWindow);
    setWindowBusy(true); setWindowStatus('Applying window layout…');
    try {
      await invoke('arrange_window', { handle: selectedWindow, layout });
      if (target?.title.trim()) {
        setWindowRules((rules) => [{ title: target.title.trim(), layout, updatedAt: Date.now() }, ...rules.filter((rule) => rule.title.toLowerCase() !== target.title.trim().toLowerCase())].slice(0, 60));
        setWindowStatus(`Layout applied and remembered for ${target.title}.`);
      } else setWindowStatus(`Layout applied: ${layout.replace('-', ' ').toUpperCase()}`);
    }
    catch (error) { setWindowStatus(String(error)); }
    finally { setWindowBusy(false); }
  };
  const applyRememberedLayout = async (rule: WindowRule) => {
    if (!windowLayouts.has(rule.layout)) { setWindowStatus(`The saved layout for ${rule.title} is no longer supported. Forget this rule and save it again.`); return; }
    const matches = openWindows.filter((item) => item.title.trim().toLocaleLowerCase() === rule.title.trim().toLocaleLowerCase());
    if (!matches.length) { setWindowStatus(`No open window currently matches “${rule.title}”. Refresh the window list after opening it.`); return; }
    if (matches.length > 1) { setWindowStatus(`More than one open window is named “${rule.title}”. Rename one window or arrange the intended window manually; GLASSCORE will not move multiple windows by mistake.`); return; }
    setWindowBusy(true);
    try {
      await invoke('arrange_window', { handle: matches[0].handle, layout: rule.layout });
      setWindowStatus(`Restored ${rule.layout.replace('-', ' ')} for ${rule.title}.`);
    } catch (error) { setWindowStatus(`Could not restore ${rule.title}: ${String(error)}`); }
    finally { setWindowBusy(false); }
  };
  const forgetWindowRule = (title: string) => setWindowRules((rules) => rules.filter((rule) => rule.title.toLocaleLowerCase() !== title.toLocaleLowerCase()));

  const toggle = (key: keyof Settings, value: boolean) => void persistSettings({ ...settings, [key]: value });
  const openDesktopWidgets = async () => {
    if (!isDesktop()) { setWidgetWindowStatus('Floating widgets require the native Windows app.'); return; }
    try {
      const existing = await WebviewWindow.getByLabel('desktop-widgets');
      if (existing) { await existing.show(); await existing.setFocus(); setWidgetWindowStatus('Floating widget panel is open.'); return; }
      const widgetWindow = new WebviewWindow('desktop-widgets', {
        url: '/#desktop-widgets', title: 'GLASSCORE Desktop Widgets', width: 340, height: 270,
        minWidth: 300, minHeight: 180, x: 24, y: 80, decorations: false, transparent: true,
        alwaysOnTop: true, skipTaskbar: true, resizable: true, shadow: true,
      });
      widgetWindow.once('tauri://created', () => setWidgetWindowStatus('Floating widgets opened. Drag the panel by its top bar.'));
      widgetWindow.once('tauri://error', () => setWidgetWindowStatus('Windows could not create the floating widget panel. Check app permissions and try again.'));
    } catch (error) { setWidgetWindowStatus('Could not open floating widgets: ' + String(error)); }
  };
  const checkLivelyEngine = async () => {
    if (!isDesktop()) { setLivelyEngineStatus('Open the installed GLASSCORE Windows app to check for Lively.'); return; }
    try { const path = await invoke<string>('get_lively_status'); setLivelyEngineStatus('Lively engine found: ' + path); }
    catch (error) { setLivelyEngineStatus(String(error)); }
  };
  const chooseAnimatedWallpaper = async () => {
    if (!isDesktop()) { setLivelyEngineStatus('Animated wallpapers require the native Windows app.'); return; }
    try {
      const selected = await open({ multiple: false, filters: [{ name: 'Animated wallpaper media', extensions: ['mp4', 'webm', 'gif', 'avi', 'mov', 'mkv'] }] });
      if (typeof selected === 'string') setAnimatedWallpaperPath(selected);
    } catch (error) { setLivelyEngineStatus('Could not open the media picker: ' + String(error)); }
  };
  const applyAnimatedWallpaper = async () => {
    if (!isDesktop()) { setLivelyEngineStatus('Animated wallpapers require the native Windows app.'); return; }
    if (!animatedWallpaperPath.trim()) return;
    setAnimatedWallpaperBusy(true);
    try { setLivelyEngineStatus(await invoke<string>('set_animated_wallpaper', { path: animatedWallpaperPath })); }
    catch (error) { setLivelyEngineStatus(String(error)); }
    finally { setAnimatedWallpaperBusy(false); }
  };
  const controlLivelyPlayback = async (playing: boolean) => {
    if (!isDesktop()) { setLivelyEngineStatus('Lively playback controls require the native Windows app.'); return; }
    try { setLivelyEngineStatus(await invoke<string>('set_lively_playback', { playing })); }
    catch (error) { setLivelyEngineStatus(String(error)); }
  };
  const applyWallpaper = async () => {
    if (!isDesktop()) { setWallpaperStatus('Open GLASSCORE as a native Windows app to apply a wallpaper.'); return; }
    if (!wallpaperPath.trim()) { setWallpaperStatus('Choose an image first.'); return; }
    setWallpaperBusy(true); setWallpaperStatus('Applying wallpaper…');
    try { await invoke('set_desktop_wallpaper', { path: wallpaperPath }); setWallpaperStatus('Wallpaper applied to your Windows desktop.'); }
    catch (error) { setWallpaperStatus(String(error)); }
    finally { setWallpaperBusy(false); }
  };
  const applyWindowsPreset = async (preset: string) => {
    if (!isDesktop()) { setTweakStatus('Open GLASSCORE as a native Windows app to change Windows appearance. Preview mode never edits the registry.'); return; }
    const descriptions: Record<string, string> = { 'dark-glass': 'Apply Dark mode + transparency?', 'light-glass': 'Apply Light mode + transparency?', 'dark-opaque': 'Apply Dark mode + reduced transparency?' };
    if (!window.confirm(`${descriptions[preset]}\n\nGLASSCORE will first export the current Windows appearance registry keys so you can restore them.`)) return;
    setTweakBusy(true); setTweakStatus('Creating a local backup, then applying the selected appearance…');
    try { setTweakStatus(await invoke<string>('apply_windows_preset', { preset })); }
    catch (error) { setTweakStatus(`Could not apply preset: ${String(error)}`); }
    finally { setTweakBusy(false); }
  };
  const restoreWindowsBackup = async () => {
    if (!isDesktop()) { setTweakStatus('Restore is available in the native Windows app only.'); return; }
    if (!window.confirm('Restore the most recent GLASSCORE Windows appearance backup?')) return;
    setTweakBusy(true); setTweakStatus('Restoring your previous Windows appearance…');
    try { setTweakStatus(await invoke<string>('restore_windows_backup')); }
    catch (error) { setTweakStatus(`Restore failed: ${String(error)}`); }
    finally { setTweakBusy(false); }
  };

  const addNotice = (title: string, detail: string) => setNotices((items) => [{ id: crypto.randomUUID(), title, detail, time: Date.now() }, ...items].slice(0, 30));
  const addTask = () => { const title = newTask.trim(); if (!title) return; setFocusTasks((items) => [...items, { id: crypto.randomUUID(), title, done: false, createdAt: Date.now() }].slice(-100)); setNewTask(''); };
  const setTaskDone = (id: string, done: boolean) => { setFocusTasks((items) => items.map((item) => item.id === id ? { ...item, done } : item)); if (done) addNotice('Task completed', focusTasks.find((item) => item.id === id)?.title ?? 'A task was completed.'); };
  const setTimerPreset = (minutes: number) => { setFocusRunning(false); setFocusDuration(minutes); setFocusSeconds(minutes * 60); };
  const captureClipboard = async () => { try { const captured = await navigator.clipboard.readText(); const text = captured.slice(0, 12000); if (!text.trim()) { setClipboardStatus('The clipboard currently contains no readable text.'); return; } setClipboardEntries((items) => [{ id: crypto.randomUUID(), text, time: Date.now() }, ...items.filter((item) => item.text !== text)].slice(0, 30)); setClipboardStatus('Text captured locally. Nothing was uploaded.'); } catch { setClipboardStatus('Clipboard access was blocked. Allow clipboard access for GLASSCORE, then try again.'); } };
  const copyClipboardEntry = async (text: string) => { try { await navigator.clipboard.writeText(text); setClipboardStatus('Copied back to your clipboard.'); } catch { setClipboardStatus('Could not write to the clipboard in this environment.'); } };
  const clearClipboard = () => { setClipboardEntries([]); setClipboardStatus('Local clipboard history cleared.'); };
  const toggleTimer = () => {
    if (focusSeconds === 0) setFocusSeconds(focusDuration * 60);
    setFocusRunning(value => !value);
  };
  const focusTimeLabel = `${String(Math.floor(focusSeconds / 60)).padStart(2, '0')}:${String(focusSeconds % 60).padStart(2, '0')}`;
  const memoryPercent = snapshot && snapshot.memory_total_mb > 0 ? (snapshot.memory_used_mb / snapshot.memory_total_mb) * 100 : 0;

  return (
    <div data-skin={skin} className={`app-shell ${collapsed ? 'collapsed' : ''} ${mobileMenu ? 'menu-open' : ''} ${appBackdrop ? 'has-app-backdrop' : ''} ${settings.low_power_mode ? 'low-power' : ''} ${!settings.glass_effects ? 'no-glass' : ''} ${launcherFocusMode && active === 'launcher' ? 'launcher-focus-mode' : ''}`} style={{ '--cyan': activeAccent, '--glass-blur': material.blur + 'px', '--glass-alpha': material.opacity / 100, '--preview-brightness': material.brightness / 100, '--app-wallpaper': appBackdrop ? `url(${appBackdrop})` : 'none' } as CSSProperties}>
      {!settings.low_power_mode && <NoiseOverlay/>}
      {mobileMenu && <button className="drawer-shade" aria-label="Close navigation" onClick={() => setMobileMenu(false)}/>}
      <aside className="sidebar glass-panel" aria-label="Workspace">
        <div className="brand-lockup">
          <svg className="brand-symbol" viewBox="0 0 36 38" aria-hidden="true" fill="currentColor">
            <path d="M18 1 35 10 18 19 1 10Z"/><path opacity=".7" d="M1 15 18 24 35 15V20L18 29 1 20Z"/>
            <path opacity=".38" d="M1 24 18 33 35 24V29L18 38 1 29Z"/>
          </svg>
          <span className="brand-name">GLASSCORE</span>
        </div>
        <nav className="nav-list" aria-label="Main navigation">{navigationGroups.map(group => <div className="nav-group" key={group.label}><span className="nav-group-label">{group.label}</span>{group.ids.map(id => { const item = modules.find(module => module.id === id)!; const ItemIcon = item.icon; return <button key={item.id} className={`nav-item ${active === item.id ? 'active' : ''}`} onClick={() => navigate(item.id)} aria-label={item.title} title={item.title} aria-current={active === item.id ? 'page' : undefined}><ItemIcon size={18}/><span>{item.title}</span>{active === item.id && <span className="nav-indicator"/>}</button>; })}</div>)}</nav>
        <div className="sidebar-bottom">
          <div className="connection-status"><i/><span>{backendReady ? 'Windows connected' : isDesktop() ? 'Service unavailable' : 'Browser preview'}</span></div>
          <span className="build-label">GLASSCORE v1.12.0</span>
        </div>
      </aside>
      <main className="main-area">
        <header className="topbar" data-tauri-drag-region>
          <div className="breadcrumb" data-tauri-drag-region>
            <button className="icon-button" aria-label="Toggle navigation" onClick={() => {
              if (matchMedia('(max-width: 900px)').matches) setMobileMenu(v => !v);
              else setCollapsed(v => !v);
            }}><PanelLeft size={18}/></button>
            <strong data-tauri-drag-region>{current.title}</strong>
          </div>
          <button className="search-box" onClick={() => { setQuickPanelOpen(false); setNoticeOpen(false); setPaletteOpen(true); }} aria-label="Search tools, Control K">
            <Search size={17}/><span>Search tools</span><kbd>Ctrl K</kbd>
          </button>
          <div className="top-actions">
            <button className="icon-button" aria-label="Interface sounds" aria-pressed={sound} title={sound ? 'Mute sounds' : 'Enable sounds'} onClick={toggleSound}>
              {sound ? <Volume2 size={19}/> : <VolumeX size={19}/>}
            </button>
            <button className={`icon-button ${noticeOpen ? 'is-active' : ''}`} aria-label="Notifications" aria-expanded={noticeOpen}
              onClick={() => { setQuickPanelOpen(false); setNoticeOpen(value => !value); }}>
              <Bell size={18}/>{notices.length > 0 && <i className="notice-count">{notices.length > 9 ? '9+' : notices.length}</i>}
            </button>
            <button className="quick-clock" onClick={() => { setNoticeOpen(false); setQuickPanelOpen(value => !value); }} aria-expanded={quickPanelOpen} aria-label="Open quick actions" title="Quick actions">
              <span>{now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</span><ChevronDown size={15}/>
            </button>
            {isDesktop() && <div className="window-chrome" aria-label="Window controls"><button onClick={() => void getCurrentWindow().minimize()} aria-label="Minimize window" title="Minimize"><Minus size={14}/></button><button onClick={() => void getCurrentWindow().toggleMaximize()} aria-label="Toggle maximize" title="Maximize"><Square size={12}/></button><button className="window-close" onClick={() => void getCurrentWindow().close()} aria-label="Close GLASSCORE" title="Close"><X size={14}/></button></div>}</div></header>
        {busy && <LoadingNodes/>}
        {(quickPanelOpen || noticeOpen) && <button className="dismiss-panel" aria-label="Close popover" onClick={() => { setQuickPanelOpen(false); setNoticeOpen(false); }}/>}
        {quickPanelOpen && <div className="quick-popover glass-panel"><div className="quick-popover-head"><div><span>Today</span><strong>{now.toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' })}</strong></div><button className="icon-button" onClick={() => setQuickPanelOpen(false)} aria-label="Close quick panel"><X size={15}/></button></div><div className="quick-popover-grid"><button onClick={() => { navigate('focus'); }}><Focus size={16}/>Focus timer</button><button onClick={() => { navigate('calendar'); }}><CalendarDays size={16}/>Calendar</button><button onClick={() => { navigate('widgets'); }}><Activity size={16}/>Widgets</button><button onClick={() => { navigate('wallpaper'); }}><Wallpaper size={16}/>Wallpaper</button></div><div className="quick-popover-foot">{snapshot ? `CPU ${snapshot.cpu_usage.toFixed(0)}% · RAM ${memoryPercent.toFixed(0)}%` : 'Live system readings require the Windows app.'}</div></div>}
        {noticeOpen && <div className="notice-popover glass-panel"><div className="quick-popover-head"><div><span>Notifications</span><strong>{notices.length ? `${notices.length} local alerts` : 'All clear'}</strong></div><button className="text-action" onClick={() => setNotices([])}>Clear all</button></div>{notices.length ? notices.slice(0, 8).map((item) => <div className="notice-item" key={item.id}><span className="notice-pip"/><div><strong>{item.title}</strong><small>{item.detail}</small></div><time>{new Date(item.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</time></div>) : <div className="notice-empty"><Bell size={19}/><span>No notifications right now.</span></div>}</div>}
        {paletteOpen && <CommandPalette tools={modules} onNavigate={navigate} onClose={() => setPaletteOpen(false)}/>}
        <section className="content-wrap">
          <div key={active} className="page-body" data-page={active}>
          {settingsError && <div role="alert" className="notice settings-error"><ShieldCheck size={17}/><span>{settingsError}</span></div>}
          {active === 'overview' ? <>
            <WorkspaceStudio tools={modules.slice(1)} onNavigate={navigate} pins={pins} togglePin={togglePin}
              currentScene={currentScene} onScene={scene => void applyScene(scene)} sceneBusy={sceneBusy}
              native={isDesktop()} cpu={snapshot?.cpu_usage ?? null}
              memory={snapshot ? memoryPercent : null} memoryDetail={snapshot ? `${snapshot.memory_used_mb.toLocaleString()} / ${snapshot.memory_total_mb.toLocaleString()} MB` : ''}
              motion={motion} accent={activeAccent} searching={paletteOpen}
              toggleTimer={toggleTimer} progress={focusSeconds / (focusDuration * 60)}
              widgetCount={[settings.widget_clock, settings.widget_date, settings.widget_system].filter(Boolean).length}
              hasBackdrop={!!appBackdrop} accentName={accents.find(a => a.id === settings.accent_color)?.name ?? 'Cyan'} focusTime={focusTimeLabel} focusRunning={focusRunning}
              completed={focusTasks.filter(task => task.done).length} tasks={focusTasks.length} now={now}/>
            {telemetryError && <div role="status" className="notice telemetry-notice"><ShieldCheck size={17}/><span>{telemetryError}</span></div>}
          </> : <>
            <div className="module-detail studio-module-header"><div className={`detail-icon ${current.color}`}><Icon size={25}/></div><div><h1>{current.title}</h1><p>{current.detail}.</p></div></div>
            {active === 'focus' && <div className="settings-card glass-panel focus-hub"><div className="focus-hub-grid"><section className="focus-timer-card"><div className="focus-card-kicker"><Focus size={14}/> Focus timer</div><div className="focus-clock">{focusTimeLabel}</div><div className="focus-progress"><span style={{ width: `${Math.max(0, Math.min(100, focusSeconds / (focusDuration * 60) * 100))}%` }}/></div><div className="timer-presets">{[5, 15, 25, 45, 60].map((minutes) => <button key={minutes} className={focusDuration === minutes ? 'selected' : ''} onClick={() => setTimerPreset(minutes)}>{minutes} min</button>)}</div><div className="timer-controls"><button className="primary-action" onClick={toggleTimer}><span>{focusRunning ? <Pause size={14}/> : <Play size={14}/>}</span>{focusRunning ? 'Pause' : 'Start focus'}</button><button className="secondary-action" onClick={() => setTimerPreset(focusDuration)} aria-label="Reset focus timer"><RotateCcw size={14}/> RESET</button></div><p className="focus-note">A local timer only. It does not block apps, change power plans or run in the background after GLASSCORE exits.</p></section><section className="task-card"><div className="task-card-head"><div><span className="section-kicker">Tasks</span><h3>Task list</h3></div><span className="task-count">{focusTasks.filter((item) => !item.done).length} OPEN</span></div><form className="task-add" onSubmit={(event) => { event.preventDefault(); addTask(); }}><input value={newTask} onChange={(event) => setNewTask(event.target.value)} placeholder="Add a task for this session…" aria-label="New task" maxLength={120}/><button type="submit" disabled={!newTask.trim()} aria-label="Add task"><Plus size={16}/></button></form><div className="task-list">{focusTasks.length ? focusTasks.map((item) => <div className={`task-row ${item.done ? 'done' : ''}`} key={item.id}><button className="task-check" onClick={() => setTaskDone(item.id, !item.done)} aria-label={item.done ? 'Mark task incomplete' : 'Complete task'}>{item.done ? <Check size={13}/> : <Circle size={13}/>}</button><span>{item.title}</span><button className="task-delete" onClick={() => setFocusTasks((items) => items.filter((task) => task.id !== item.id))} aria-label="Delete task"><Trash2 size={13}/></button></div>) : <div className="task-empty">Your list is clear. Add one small task to get started.</div>}</div><div className="task-foot"><span>{focusTasks.filter((item) => item.done).length} COMPLETED</span><button onClick={() => setFocusTasks((items) => items.filter((item) => !item.done))} disabled={!focusTasks.some((item) => item.done)}>Clear completed</button></div></section></div><div className="notice"><ShieldCheck size={16}/><span>Tasks and timer preferences are stored locally in this app profile. No account, cloud sync or third-party service is used.</span></div></div>}
            {active === 'calendar' && <div className="settings-card glass-panel calendar-hub"><div className="calendar-overview"><div className="calendar-time"><span className="section-kicker">Local time</span><strong>{now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })}</strong><small>{now.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</small></div><div className="calendar-date-badge"><span>{now.toLocaleDateString([], { month: 'short' }).toUpperCase()}</span><strong>{now.getDate().toString().padStart(2, '0')}</strong><small>{now.toLocaleDateString([], { weekday: 'long' }).toUpperCase()}</small></div></div><div className="calendar-month-head"><div><span className="section-kicker">Month</span><h3>{now.toLocaleDateString([], { month: 'long', year: 'numeric' })}</h3></div><span className="muted-tag">Device clock</span></div><div className="calendar-grid">{['SUN','MON','TUE','WED','THU','FRI','SAT'].map((day) => <span className="calendar-weekday" key={day}>{day}</span>)}{Array.from({ length: new Date(now.getFullYear(), now.getMonth(), 1).getDay() }, (_, index) => <span className="calendar-blank" key={`blank-${index}`}/>)}{Array.from({ length: new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() }, (_, index) => <span className={`calendar-day ${index + 1 === now.getDate() ? 'today' : ''}`} key={index + 1}>{index + 1}</span>)}</div><div className="notice"><CalendarDays size={16}/><span>Uses your device clock. Calendar synchronization is not available.</span></div></div>}
            {active === 'clipboard' && <div className="settings-card glass-panel clipboard-hub"><div className="clipboard-toolbar"><div><h3>Clipboard history</h3><p>Capture text from your clipboard only when you press the button.</p></div><button className="primary-action" onClick={() => void captureClipboard()}><Clipboard size={14}/> Capture clipboard</button></div><div className="notice"><ShieldCheck size={16}/><span>{clipboardStatus} </span></div><div className="clipboard-list">{clipboardEntries.length ? clipboardEntries.map((item) => <div className="clipboard-entry" key={item.id}><div><p>{item.text}</p><small>{new Date(item.time).toLocaleString()}</small></div><button className="secondary-action" onClick={() => void copyClipboardEntry(item.text)}><Copy size={13}/> COPY</button></div>) : <div className="task-empty clipboard-empty"><Clipboard size={22}/><strong>No captured items</strong><span>Capture a text item to keep a local copy here.</span></div>}</div><div className="task-foot"><span>{clipboardEntries.length} / 30 ITEMS STORED</span><button onClick={clearClipboard} disabled={!clipboardEntries.length}>Clear history</button></div></div>}
            {active === 'quick' && <div className="settings-card glass-panel quick-actions-hub"><div className="quick-action-grid">{[{ id: 'launcher', title: 'App launcher', detail: 'Find and open local apps', icon: Command }, { id: 'focus', title: 'Focus session', detail: 'Start a timer and plan tasks', icon: Timer }, { id: 'calendar', title: 'Clock & calendar', detail: 'Check local date and time', icon: CalendarDays }, { id: 'clipboard', title: 'Clipboard', detail: 'Capture and reuse copied text', icon: Clipboard }, { id: 'wallpaper', title: 'Wallpaper', detail: 'Choose a desktop background', icon: Wallpaper }, { id: 'windows', title: 'Window layouts', detail: 'Arrange open application windows', icon: LayoutGrid }, { id: 'widgets', title: 'System widgets', detail: 'Clock, date and system meters', icon: Activity }, { id: 'glass', title: 'Visual styles', detail: 'Change appearance', icon: Layers3 }].map((item) => { const ActionIcon = item.icon; return <button className="quick-action-tile" key={item.id} onClick={() => navigate(item.id)}><span><ActionIcon size={18}/></span><strong>{item.title}</strong><small>{item.detail}</small><ArrowUpRight size={14}/></button>; })}</div><div className="notice"><Zap size={16}/><span>These shortcuts open the available tools. Windows-only actions require the desktop app.</span></div></div>}
            {active === 'glass' && <div className="settings-card glass-panel"><h3>Interface preferences</h3><div className="accent-heading"><strong>Accent colour</strong><span>Used across GLASSCORE</span></div><div className="accent-grid">{accents.map((accent) => <button key={accent.id} className={`accent-option ${settings.accent_color === accent.id ? 'selected' : ''}`} onClick={() => void persistSettings({ ...settings, accent_color: accent.id })} aria-pressed={settings.accent_color === accent.id}><span className="accent-swatch" style={{ background: accent.hex }}/><span>{accent.name}</span></button>)}</div><AppearanceTuning value={material} onChange={updateMaterial} effectsOff={settings.low_power_mode || !settings.glass_effects}/><div className="accent-heading theme-heading"><strong>Visual style</strong><span>Saved on this device</span></div><div className="skin-grid">{skins.map((item) => <button key={item.id} className={`skin-option skin-${item.id} ${skin === item.id ? 'selected' : ''}`} onClick={() => setSkin(item.id)} aria-pressed={skin === item.id}><span className="skin-preview"><i/><i/><i/></span><span><strong>{item.name}</strong><small>{item.note}</small></span>{skin === item.id && <Check size={15}/>}</button>)}</div><SettingToggle title="Glass effects" description="Enable translucent panel styling in the interface." enabled={settings.glass_effects} onChange={(v) => toggle('glass_effects', v)}/><SettingToggle title="Low-power profile" description="Reduce decorative motion and visual effects." enabled={settings.low_power_mode} onChange={(v) => toggle('low_power_mode', v)}/><SettingToggle title="Launch GLASSCORE at sign-in" description="Add or remove a per-user Windows startup entry. Available in the installed release build." enabled={settings.launch_on_startup} onChange={(v) => { if (!isDesktop()) { setTelemetryError('Startup integration requires the installed Windows app.'); return; } toggle('launch_on_startup', v); }}/><SaveStatus saved={settingsSaved}/></div>}
            {active === 'wallpaper' && <div className="settings-card glass-panel wallpaper-card"><WallpaperGallery onBusy={setGalleryBusy} native={isDesktop()} onSelect={setWallpaperPath} onApply={() => void applyWallpaper()} applying={wallpaperBusy} onUseBackground={updateAppBackdrop} onClearBackground={() => updateAppBackdrop('')} backgroundActive={Boolean(appBackdrop)}/>{wallpaperStatus && <div className="notice wallpaper-status"><ShieldCheck size={17}/><span>{wallpaperStatus}</span></div>}<div className="animated-wallpaper-panel"><div className="animated-wallpaper-heading"><div><h3>Animated wallpaper</h3><p>Optional Lively engine integration. GLASSCORE controls the installed open-source Lively runtime; it does not bundle or modify it.</p></div><button className="secondary-action" onClick={() => void checkLivelyEngine()}>CHECK ENGINE</button></div><div className="wallpaper-path"><input aria-label="Selected animated wallpaper file" value={animatedWallpaperPath} onChange={(event) => setAnimatedWallpaperPath(event.target.value)} placeholder="Choose MP4, WebM or GIF…" readOnly/><button className="secondary-action" onClick={() => void chooseAnimatedWallpaper()}>BROWSE MEDIA</button></div><button className="primary-action" onClick={() => void applyAnimatedWallpaper()} disabled={animatedWallpaperBusy || !animatedWallpaperPath.trim()}>{animatedWallpaperBusy ? 'SENDING TO LIVELY…' : 'APPLY ANIMATED WALLPAPER'}</button><div className="animated-wallpaper-controls"><button className="secondary-action" onClick={() => void controlLivelyPlayback(false)}>PAUSE</button><button className="secondary-action" onClick={() => void controlLivelyPlayback(true)}>RESUME</button></div><p className="animated-wallpaper-status" role="status">{livelyEngineStatus}</p><div className="notice"><ShieldCheck size={17}/><span>Lively must be installed separately. For Intel UHD-class laptops, start with 720p media and use Lively's own pause-on-fullscreen and battery rules. GLASSCORE will not force playback when those safeguards are disabled.</span></div></div></div>}
            {active === 'widgets' && <div className="settings-card glass-panel widget-studio"><div className="widget-toolbar"><div><h3>Desktop widget collection</h3><p>Choose which lightweight panels appear in your GLASSCORE widget workspace.</p></div><span className="muted-tag">LOCAL ONLY</span></div><div className="widget-preview-grid">{settings.widget_clock && <div className="desktop-widget clock-widget"><span className="widget-label">GLASS / CLOCK</span><strong>{now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })}</strong><small>LOCAL SYSTEM TIME</small></div>}{settings.widget_date && <div className="desktop-widget date-widget"><span className="widget-label">TODAY / DATE</span><strong>{now.toLocaleDateString([], { weekday: 'short' })}</strong><small>{now.toLocaleDateString([], { day: '2-digit', month: 'long', year: 'numeric' })}</small></div>}{settings.widget_system && <div className="desktop-widget system-widget"><span className="widget-label">SYSTEM / TELEMETRY</span><strong>{snapshot ? `${snapshot.cpu_usage.toFixed(0)}%` : '--'}</strong><small>CPU LOAD</small><div className="widget-meter"><span style={{ width: `${Math.min(100, Math.max(0, snapshot?.cpu_usage ?? 0))}%` }}/></div><div className="widget-memory"><span>MEMORY</span><b>{snapshot ? `${Math.round(snapshot.memory_used_mb / 1024)} / ${Math.round(snapshot.memory_total_mb / 1024)} GB` : 'NATIVE MODE REQUIRED'}</b></div></div>}{!settings.widget_clock && !settings.widget_date && !settings.widget_system && <div className="widget-empty">All widgets are hidden. Enable at least one panel below.</div>}</div><div className="widget-floating-action"><div><strong>Floating desktop panel</strong><span>Keep your clock, date and system monitor above other windows.</span></div><button className="primary-action" onClick={() => void openDesktopWidgets()}><AppWindow size={15}/> OPEN FLOATING WIDGETS</button>{widgetWindowStatus && <p className="widget-window-status" role="status">{widgetWindowStatus}</p>}</div><h3 className="widget-config-title">Widget visibility</h3><SettingToggle title="Digital clock" description="24-hour local time, updated every second." enabled={settings.widget_clock} onChange={(v) => toggle('widget_clock', v)}/><SettingToggle title="Date panel" description="Weekday and full calendar date." enabled={settings.widget_date} onChange={(v) => toggle('widget_date', v)}/><SettingToggle title="System monitor" description="CPU and memory usage; sampled every 5 seconds while this module is open." enabled={settings.widget_system} onChange={(v) => toggle('widget_system', v)}/><div className="notice"><ShieldCheck size={17}/><span>Use OPEN FLOATING WIDGETS to launch a separate always-on-top desktop panel. It closes independently and does not modify Explorer or the taskbar.</span></div><SaveStatus saved={settingsSaved}/></div>}
            {active === 'launcher' && <div className="settings-card glass-panel launcher-card"><div className="launcher-head"><div><h3>{launcherFocusMode ? 'Quick Launch' : 'Local application index'}</h3><p>{launcherFocusMode ? 'Type to find an app. Use arrow keys to navigate and Enter to open.' : 'Search Start Menu and Desktop shortcuts on this PC. Indexing starts only when you open this module.'}</p></div><div className="launcher-head-actions">{launcherFocusMode && <button className="secondary-action focus-exit" onClick={() => { setLauncherFocusMode(false); setActive('overview'); }}><X size={13}/> EXIT FOCUS</button>}<button className="secondary-action focus-toggle" onClick={() => setLauncherFocusMode((value) => !value)}><Maximize2 size={13}/>{launcherFocusMode ? 'FULL DASHBOARD' : 'FOCUS MODE'}</button><button className="secondary-action refresh-launcher" onClick={() => void refreshLauncher()} disabled={launcherLoading}><RefreshCw size={13}/> {launcherLoading ? 'SCANNING' : 'REFRESH'}</button></div></div><div className="launcher-search"><Search size={17}/><input ref={launcherInputRef} autoFocus value={launcherQuery} onChange={(e) => setLauncherQuery(e.target.value)} placeholder="Search apps and shortcuts…" aria-label="Search local applications" onKeyDown={handleLauncherKeyDown}/><kbd>↑ ↓ SELECT · ENTER OPEN · ESC CLOSE</kbd></div><div className="launcher-hotkey"><Command size={13}/><span>QUICK LAUNCH</span><label className="hotkey-select-label" htmlFor="launcher-hotkey-select">GLOBAL SHORTCUT</label><select id="launcher-hotkey-select" value={launcherHotkey} onChange={(event) => void changeLauncherHotkey(event.target.value)} aria-label="Global launcher shortcut"><option value="CTRL+ALT+SPACE">Ctrl + Alt + Space</option><option value="CTRL+SHIFT+SPACE">Ctrl + Shift + Space</option><option value="CTRL+ALT+L">Ctrl + Alt + L</option><option value="CTRL+SHIFT+L">Ctrl + Shift + L</option></select></div>{hotkeyStatus && <div className="hotkey-status" role="status" aria-live="polite">{hotkeyStatus}</div>}<div className="launcher-filter-row"><button className={`launcher-filter ${launcherFilter === 'all' ? 'selected' : ''}`} onClick={() => setLauncherFilter('all')}>ALL APPS <span>{launcherItems.length}</span></button><button className={`launcher-filter ${launcherFilter === 'favorites' ? 'selected' : ''}`} onClick={() => setLauncherFilter('favorites')}><Star size={12}/> FAVOURITES <span>{launcherFavorites.length}</span></button><button className={`launcher-filter ${launcherFilter === 'recent' ? 'selected' : ''}`} onClick={() => setLauncherFilter('recent')}>RECENT <span>{launcherRecent.length}</span></button>{launcherRecent.length > 0 && <button className="launcher-clear-recent" onClick={() => void clearLauncherRecent()}>CLEAR HISTORY</button>}</div><div className="launcher-results">{!backendReady ? <div className="launcher-empty"><Command size={25}/><strong>Native Windows mode required</strong><span>Run GLASSCORE as a Tauri desktop app to discover and launch your installed shortcuts. Browser preview never pretends to launch applications.</span></div> : launcherLoading && launcherItems.length === 0 ? <div className="launcher-empty">Scanning local shortcuts…</div> : filteredLauncherItems.length ? filteredLauncherItems.map((item, index) => <div className={`launcher-result ${index === launcherSelectedIndex ? 'keyboard-selected' : ''}`} key={item.path}><div className="launcher-app-icon"><AppWindow size={16}/></div><div className="launcher-app-copy"><strong>{item.name}</strong><small>{item.kind} · {item.path}</small></div><button className={`favorite-button ${launcherFavorites.includes(item.path) ? 'is-favorite' : ''}`} onClick={() => void toggleLauncherFavorite(item.path)} aria-label={launcherFavorites.includes(item.path) ? `Remove ${item.name} from favourites` : `Add ${item.name} to favourites`} aria-pressed={launcherFavorites.includes(item.path)}><Star size={14} fill={launcherFavorites.includes(item.path) ? 'currentColor' : 'none'}/></button><button className="launch-button" onClick={() => void launchItem(item)} disabled={!!launcherBusyPath}><Play size={13}/>{launcherBusyPath === item.path ? 'OPENING' : 'OPEN'}</button></div>) : <div className="launcher-empty"><Search size={22}/><strong>{launcherFilter === 'favorites' ? 'No favourites yet' : launcherFilter === 'recent' ? 'No recent launches yet' : launcherQuery ? 'No matching shortcuts' : 'No shortcuts found'}</strong><span>{launcherFilter === 'favorites' ? 'Star apps in the All Apps view to pin them here.' : launcherFilter === 'recent' ? 'Apps appear here after you launch them from GLASSCORE.' : launcherQuery ? 'Try a different app name.' : 'Use Refresh to scan again, or add shortcuts to your Windows Start Menu.'}</span></div>}</div><div className="notice"><ShieldCheck size={17}/><span>{launcherStatus || `Local-only launcher. ${launcherHotkey.split('+').join(' + ')} opens this panel from anywhere while GLASSCORE is running. Recent history can be cleared without removing favourites. No PowerShell commands, cloud indexing or background scanning.`}</span></div><div className="launcher-foot"><span>{filteredLauncherItems.length} MATCHES · {launcherFavorites.length} FAVOURITES</span><span>↑ ↓ NAVIGATE · ENTER OPEN · ESC CLOSE</span></div></div>}
            {active === 'windows' && <div className="settings-card glass-panel window-control-card"><div className="launcher-head"><div><h3>Open application windows</h3><p>Choose a visible window and position it using native Windows window management. GLASSCORE excludes its own window.</p></div><button className="secondary-action refresh-launcher" onClick={() => void refreshOpenWindows()} disabled={windowsLoading}><RefreshCw size={13}/>{windowsLoading ? 'SCANNING' : 'REFRESH'}</button></div><div className="window-list">{!backendReady ? <div className="launcher-empty"><MonitorUp size={24}/><strong>Native Windows mode required</strong><span>Run the Tauri desktop app to enumerate and arrange real application windows. Browser preview does not simulate window movement.</span></div> : windowsLoading && openWindows.length === 0 ? <div className="launcher-empty">Scanning visible windows…</div> : openWindows.length ? openWindows.map((item) => <button key={item.handle} className={`window-choice ${selectedWindow === item.handle ? 'selected' : ''}`} onClick={() => setSelectedWindow(item.handle)}><span className="window-choice-icon"><AppWindow size={15}/></span><span>{item.title}</span><small>{selectedWindow === item.handle ? 'SELECTED' : 'SELECT'}</small></button>) : <div className="launcher-empty"><AppWindow size={22}/><strong>No eligible windows found</strong><span>Open an application, then refresh this list.</span></div>}</div><h3 className="layout-title">Position selected window</h3><div className="layout-grid"><button onClick={() => void arrangeSelectedWindow('left')} disabled={windowBusy || selectedWindow === null}><LayoutGrid size={16}/>LEFT HALF</button><button onClick={() => void arrangeSelectedWindow('right')} disabled={windowBusy || selectedWindow === null}><LayoutGrid size={16}/>RIGHT HALF</button><button onClick={() => void arrangeSelectedWindow('top')} disabled={windowBusy || selectedWindow === null}>TOP HALF</button><button onClick={() => void arrangeSelectedWindow('bottom')} disabled={windowBusy || selectedWindow === null}>BOTTOM HALF</button><button onClick={() => void arrangeSelectedWindow('left-wide')} disabled={windowBusy || selectedWindow === null}>WIDE LEFT · ⅔</button><button onClick={() => void arrangeSelectedWindow('right-wide')} disabled={windowBusy || selectedWindow === null}>WIDE RIGHT · ⅔</button><button onClick={() => void arrangeSelectedWindow('left-third')} disabled={windowBusy || selectedWindow === null}>LEFT THIRD</button><button onClick={() => void arrangeSelectedWindow('right-third')} disabled={windowBusy || selectedWindow === null}>RIGHT THIRD</button><button onClick={() => void arrangeSelectedWindow('top-left')} disabled={windowBusy || selectedWindow === null}>TOP LEFT</button><button onClick={() => void arrangeSelectedWindow('top-right')} disabled={windowBusy || selectedWindow === null}>TOP RIGHT</button><button onClick={() => void arrangeSelectedWindow('bottom-left')} disabled={windowBusy || selectedWindow === null}>BOTTOM LEFT</button><button onClick={() => void arrangeSelectedWindow('bottom-right')} disabled={windowBusy || selectedWindow === null}>BOTTOM RIGHT</button><button onClick={() => void arrangeSelectedWindow('center')} disabled={windowBusy || selectedWindow === null}>CENTRE</button><button onClick={() => void arrangeSelectedWindow('maximize')} disabled={windowBusy || selectedWindow === null}>MAXIMIZE</button></div><div className="remembered-layouts"><div className="remembered-layout-head"><div><h3>Remembered layouts</h3><p>Arrangements are saved locally by window title when you apply a layout.</p></div><small>{windowRules.length} SAVED</small></div>{windowRules.length ? <div className="remembered-layout-list">{windowRules.map((rule) => <div className="remembered-layout-row" key={rule.title}><div><strong>{rule.title}</strong><small>{rule.layout.replace('-', ' ').toUpperCase()}</small></div><button className="secondary-action" onClick={() => void applyRememberedLayout(rule)} disabled={!backendReady || windowBusy}>RESTORE</button><button className="rule-remove" aria-label={`Forget ${rule.title}`} onClick={() => forgetWindowRule(rule.title)}><X size={13}/></button></div>)}</div> : <div className="remembered-empty">Apply any layout above and GLASSCORE will remember it here.</div>}</div><div className="notice"><ShieldCheck size={17}/><span>{windowStatus || 'Only visible top-level windows are listed. Rules are local to this user profile; no process termination, registry changes or taskbar modification.'}</span></div></div>}
            {active === 'tweaks' && <div className="settings-card glass-panel tweaks-card"><div className="tweaks-intro"><div><h3>Windows appearance presets</h3><p>Small, reversible changes to Windows light/dark mode and transparency. A registry backup is exported before each apply.</p></div><span className="muted-tag">BACKUP FIRST</span></div><div className="tweak-presets"><div className="tweak-preset"><span className="preset-preview preset-dark"><i/><i/><i/></span><div><strong>Dark / Glass</strong><small>Dark app + system mode, transparency on.</small></div><button className="secondary-action" disabled={tweakBusy || !backendReady} onClick={() => void applyWindowsPreset('dark-glass')}>APPLY</button></div><div className="tweak-preset"><span className="preset-preview preset-light"><i/><i/><i/></span><div><strong>Light / Glass</strong><small>Light app + system mode, transparency on.</small></div><button className="secondary-action" disabled={tweakBusy || !backendReady} onClick={() => void applyWindowsPreset('light-glass')}>APPLY</button></div><div className="tweak-preset"><span className="preset-preview preset-opaque"><i/><i/><i/></span><div><strong>Dark / Opaque</strong><small>Dark mode, transparency off for a lighter desktop.</small></div><button className="secondary-action" disabled={tweakBusy || !backendReady} onClick={() => void applyWindowsPreset('dark-opaque')}>APPLY</button></div></div><div className="tweak-restore"><div><strong>Restore previous appearance</strong><p>Imports the latest GLASSCORE backup. It restores the backed-up Personalize and DWM registry keys.</p></div><button className="primary-action" disabled={tweakBusy || !backendReady} onClick={() => void restoreWindowsBackup()}>RESTORE LAST BACKUP</button></div><div className="notice"><ShieldCheck size={17}/><span>{!backendReady ? 'Native Windows mode required. Browser preview cannot change Windows settings.' : 'Guardrails: only these three whitelisted presets are accepted. No services, startup entries, taskbar settings, shell components or Smooth configuration are touched.'}</span></div>{tweakStatus && <div className="notice tweak-status" aria-live="polite"><ShieldCheck size={17}/><span>{tweakStatus}</span></div>}</div>}
            {active === 'performance' && <div className="settings-card glass-panel"><h3>Performance profile</h3><SettingToggle title="Interface sounds" description="Play soft clicks, navigation sweeps and loading sounds on this device." enabled={sound} onChange={toggleSound}/><SettingToggle title="Low-power profile" description="Reduce motion and decorative rendering. Does not change Windows power plans." enabled={settings.low_power_mode} onChange={(v) => toggle('low_power_mode', v)}/><SettingToggle title="Minimize to system tray" description="Keep GLASSCORE running when you close its window. Disable this to make Close exit normally." enabled={settings.minimize_to_tray} onChange={(v) => toggle('minimize_to_tray', v)}/><div className="notice"><ShieldCheck size={17}/><span>{backendReady ? 'Rust settings storage is connected. CPU and memory sampling runs only while Overview is open. The tray menu can show or quit GLASSCORE.' : 'Browser preview stores preferences locally. Tray behavior is available only in the native Windows app.'}</span></div><SaveStatus saved={settingsSaved}/></div>}
            {!['glass', 'performance', 'wallpaper', 'widgets', 'launcher', 'windows', 'tweaks', 'focus', 'calendar', 'clipboard', 'quick'].includes(active) && <div className="notice standalone-notice"><ShieldCheck size={17}/><span>Safe foundation mode: this module is a roadmap placeholder. It will not modify Windows until implemented with a clear undo action.</span></div>}
          </>}
          <footer className="footer">
            <span><ShieldCheck size={15}/> Stored on this device</span>
            <span><LocalCount motion={motion} value={pins.length}/> pinned</span>
            <span><LocalCount motion={motion} value={focusTasks.filter(t => t.done).length}/> tasks complete</span>
            <span><LocalCount motion={motion} value={windowRules.length}/> saved layouts</span>
          </footer>
          </div>
        </section>
      </main>
    </div>
  );
}

function DesktopWidgetOverlay() {
  const [settings, setSettings] = useState<Settings>(defaults);
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [now, setNow] = useState(() => new Date());
  const [loadError, setLoadError] = useState('');
  useEffect(() => {
    document.documentElement.classList.add('glasscore-widget-window');
    document.body.classList.add('glasscore-widget-window');
    let alive = true;
    const refresh = async () => {
      try {
        const saved = await invoke<Settings>('get_settings');
        const metrics = saved.widget_system ? await invoke<Snapshot>('get_system_snapshot') : null;
        if (alive) { setSettings(saved); setSnapshot(metrics); setLoadError(''); }
      } catch { if (alive) { setSnapshot(null); setLoadError('Waiting for GLASSCORE native services…'); } }
    };
    void refresh();
    const clockTimer = window.setInterval(() => setNow(new Date()), 1000);
    const telemetryTimer = window.setInterval(() => void refresh(), settings.low_power_mode ? 10000 : 5000);
    return () => {
      alive = false;
      window.clearInterval(clockTimer);
      window.clearInterval(telemetryTimer);
      document.body.classList.remove('glasscore-widget-window');
      document.documentElement.classList.remove('glasscore-widget-window');
    };
  }, [settings.low_power_mode]);
  return <div className="desktop-widget-overlay">
    <div className="floating-widget-titlebar" data-tauri-drag-region><span><AudioWaveform size={14}/> GLASSCORE / WIDGETS</span><button onClick={() => void getCurrentWindow().close()} aria-label="Close floating widgets" title="Close"><X size={14}/></button></div>
    <div className="floating-widget-grid">
    {!settings.widget_clock && !settings.widget_date && !settings.widget_system && <div className="floating-widget-error">No widgets are enabled. Turn them on in Widget Studio.</div>}
      {settings.widget_clock && <div className="floating-widget clock-widget"><span className="widget-label">Local time</span><strong>{now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })}</strong><small>{now.toLocaleDateString([], { weekday: 'short', day: '2-digit', month: 'short' })}</small></div>}
      {settings.widget_date && <div className="floating-widget date-widget"><span className="widget-label">TODAY</span><strong>{now.toLocaleDateString([], { weekday: 'long' })}</strong><small>{now.toLocaleDateString([], { day: 'numeric', month: 'long', year: 'numeric' })}</small></div>}
      {settings.widget_system && <div className="floating-widget system-widget"><span className="widget-label">SYSTEM LOAD</span><strong>{snapshot ? snapshot.cpu_usage.toFixed(0) + '%' : '--'}</strong><small>CPU UTILIZATION</small><div className="widget-meter"><span style={{ width: Math.min(100, Math.max(0, snapshot?.cpu_usage ?? 0)) + '%' }}/></div><div className="widget-memory"><span>MEMORY</span><b>{snapshot ? Math.round(snapshot.memory_used_mb / 1024) + ' / ' + Math.round(snapshot.memory_total_mb / 1024) + ' GB' : 'CONNECTING'}</b></div></div>}
    </div>
    {loadError && <p className="floating-widget-error" role="status">{loadError}</p>}
  </div>;
}

function SettingToggle({ title, description, enabled, onChange }: { title: string; description: string; enabled: boolean; onChange: (value: boolean) => void }) {
  return <div className="setting-row"><div><strong>{title}</strong><p>{description}</p></div><button className={`switch ${enabled ? 'on' : ''}`} role="switch" aria-label={title} aria-checked={enabled} onClick={() => onChange(!enabled)}><span/></button></div>;
}
function SaveStatus({ saved }: { saved: boolean }) { return <p className="save-status" aria-live="polite">{saved ? '✓ Preferences saved locally' : 'Changes save automatically'}</p>; }

function App() {
  return window.location.hash === '#desktop-widgets' ? <DesktopWidgetOverlay /> : <MainApp />;
}

export default App;
