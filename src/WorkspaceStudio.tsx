import { ArrowUpRight, Command, Focus, Layers3, MonitorUp, Moon, Cpu, Activity, Check, Wallpaper, Grid2X2, AppWindow, Star, Search, X, type LucideIcon } from 'lucide-react';
import { HeroLight } from './HeroLight';
import { useEffect, useRef, useState } from 'react';

export type WorkspaceScene = { id: string; name: string; subtitle: string; skin: 'liquid' | 'cyberpunk' | 'matte'; accent: 'violet'; glass: boolean; lowPower: boolean; icon: LucideIcon };
export const scenes: WorkspaceScene[] = [
  { id: 'studio', name: 'Frosted', subtitle: 'Translucent surfaces', skin: 'liquid', accent: 'violet', glass: true, lowPower: false, icon: Layers3 },
  { id: 'night', name: 'Dark', subtitle: 'Solid, dark surfaces', skin: 'cyberpunk', accent: 'violet', glass: false, lowPower: false, icon: Moon },
  { id: 'focus', name: 'Low power', subtitle: 'Matte, reduced motion', skin: 'matte', accent: 'violet', glass: false, lowPower: true, icon: Focus },
];

type Tool = { id: string; title: string; detail: string; icon: LucideIcon };
type OverviewProps = {
  tools: Tool[]; onNavigate: (id: string) => void; pins: string[]; togglePin: (id: string) => void;
  currentScene: string | undefined; onScene: (scene: WorkspaceScene) => void; sceneBusy: boolean;
  connected: boolean; native: boolean; cpu: number | null; memory: number | null; memoryDetail: string; lowPower: boolean;
  accent: string; glassEffects: boolean; focusTime: string; focusRunning: boolean; completed: number; tasks: number; now: Date;
};
const studioTools = [
  { id: 'wallpaper', name: 'Wallpaper', note: 'Set a desktop background', icon: Wallpaper },
  { id: 'windows', name: 'Window layouts', note: 'Arrange open windows', icon: AppWindow },
  { id: 'widgets', name: 'Widgets', note: 'Clock, date and resources', icon: Grid2X2 },
];

export function WorkspaceStudio({ tools, onNavigate, pins, togglePin, currentScene, onScene, sceneBusy, connected, native, cpu, memory, memoryDetail, lowPower, accent, glassEffects, focusTime, focusRunning, completed, tasks, now }: OverviewProps) {
  const studioRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = studioRef.current;
    if (!node || lowPower || window.matchMedia('(prefers-reduced-motion: reduce)').matches || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) {
        (entry.target as HTMLElement).dataset.revealed = 'true';
        observer.unobserve(entry.target);
      }
    }, { root: node.closest('.content-wrap'), threshold: .08 });
    node.querySelectorAll('.studio-reveal').forEach(el => observer.observe(el));
    return () => observer.disconnect();
  }, [lowPower]);
  const clock = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
  const pinned = pins.map(id => tools.find(tool => tool.id === id)).filter((tool): tool is Tool => Boolean(tool));
  const profileName = scenes.find(scene => scene.id === currentScene)?.name ?? 'Custom';
  return <div ref={studioRef} className="workspace-studio">
    <section className="studio-hero studio-reveal" aria-labelledby="studio-title">
      <div className="studio-hero-copy">
        <h1 id="studio-title">Your workspace</h1>
        <p>Change appearance, open apps and organise your desktop from one place.</p>
        <div className="studio-actions">
          <button className="studio-cta" onClick={() => onNavigate('glass')}>Appearance <ArrowUpRight size={16}/></button>
          <button className="studio-link" onClick={() => onNavigate('launcher')}><Command size={15}/> Open launcher</button>
        </div>
        <div className="studio-profile-status"><span className="studio-accent-swatch"/><strong>{profileName}</strong><span>·</span><span>{lowPower ? 'Low power' : 'Balanced performance'}</span></div>
      </div>
      <div className="studio-art" aria-hidden="true">
        <HeroLight enabled={!lowPower && glassEffects} accent={accent}/>
        <div className="studio-window-preview">
          <div className="preview-titlebar"><Layers3 size={13}/><span>GLASSCORE</span><div className="preview-window-buttons"><i/><i/><i/></div></div>
          <div className="preview-window-body">
            <div className="preview-sidebar"><i/><i/><i/><i/></div>
            <div className="preview-workspace">
              <span className="preview-clock-label">Local time</span>
              <strong>{clock}</strong>
              <small>{now.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })}</small>
              <div className="preview-panel-row"><i/><i/></div>
            </div>
          </div>
          <div className="preview-status"><i/> {glassEffects ? 'Frosted surfaces' : 'Solid surfaces'}</div>
        </div>
        <span className="studio-art-note">App appearance preview</span>
      </div>
    </section>

    <section className="studio-area studio-workbench studio-reveal" aria-labelledby="workbench-title">
      <div className="studio-section-heading"><h2 id="workbench-title">At a glance</h2></div>
      <div className="studio-work-grid">
        <button className="studio-focus" onClick={() => onNavigate('focus')}><div><span><Focus size={16}/> Focus timer</span><strong>{focusTime}</strong><small>{focusRunning ? 'Session running' : 'Ready'} · {completed}/{tasks} tasks complete</small></div><ArrowUpRight size={17}/></button>
        <div className="studio-system"><div className="studio-system-top"><span><MonitorUp size={16}/> System resources</span><small>{connected ? 'Local readings' : 'Windows app only'}</small></div>
          <div className="studio-meter-row"><span><Cpu size={15}/> CPU</span><strong>{cpu === null ? '—' : Math.round(cpu) + '%'}</strong><div className="studio-meter"><i style={{ width: (cpu === null ? 0 : Math.min(100, Math.max(0, cpu))) + '%' }}/></div></div>
          <div className="studio-meter-row"><span><Activity size={15}/> RAM</span><strong>{memory === null ? '—' : Math.round(memory) + '%'}</strong><div className="studio-meter"><i style={{ width: (memory === null ? 0 : Math.min(100, Math.max(0, memory))) + '%' }}/></div></div>
          <small>{cpu === null ? (native ? 'Windows system readings are unavailable.' : 'Open the Windows app to see live readings.') : memoryDetail} {cpu !== null && (lowPower ? ' · 10-second refresh' : '')}</small>
        </div>
      </div>
      <div className="studio-quick-grid">{studioTools.map(tool => { const Icon = tool.icon; return <button key={tool.id} onClick={() => onNavigate(tool.id)}><Icon size={21}/><div><strong>{tool.name}</strong><small>{tool.note}</small></div><ArrowUpRight size={15}/></button>; })}</div>
    </section>

    <section className="studio-area studio-reveal" aria-labelledby="scene-title">
      <div className="studio-section-heading"><h2 id="scene-title">Appearance profiles</h2><small>Changes GLASSCORE only</small></div>
      <div className="studio-scenes">
        {scenes.map(scene => { const Icon = scene.icon; const active = currentScene === scene.id; return <button disabled={sceneBusy} type="button" key={scene.id} className={'scene-tile scene-' + scene.id + (active ? ' selected' : '')} aria-pressed={active} onClick={() => onScene(scene)}>
          <div className="scene-art"><span/><span/><Icon size={19}/></div><div><strong>{scene.name}</strong><small>{scene.subtitle}</small></div>{active ? <Check size={16}/> : <ArrowUpRight size={14}/>}
        </button>; })}
      </div>
    </section>
    <section className="studio-area studio-reveal" aria-labelledby="pin-title">
      <div className="studio-section-heading"><h2 id="pin-title">Pinned tools</h2><small><Star size={12}/> {pins.length} of 5</small></div>
      {pinned.length ? <div className="studio-pinned">{pinned.map(tool => <button key={tool.id} onClick={() => onNavigate(tool.id)}><tool.icon size={17}/><span>{tool.title}</span><ArrowUpRight size={14}/></button>)}</div> : <p className="studio-empty">Pin up to five tools from the list below.</p>}
      <h3 className="studio-library-heading">All tools</h3>
      <div className="studio-tool-library">{tools.map(tool => <div key={tool.id} className="studio-tool-row"><button className="studio-tool-open" onClick={() => onNavigate(tool.id)}><tool.icon size={17}/><div><strong>{tool.title}</strong><small>{tool.detail}</small></div></button><button className="studio-pin" type="button" aria-label={(pins.includes(tool.id) ? 'Unpin ' : 'Pin ') + tool.title} aria-pressed={pins.includes(tool.id)} disabled={!pins.includes(tool.id) && pins.length >= 5} onClick={() => togglePin(tool.id)}><Star size={17} fill={pins.includes(tool.id) ? 'currentColor' : 'none'}/></button></div>)}</div>
    </section>
  </div>;
}

export function CommandPalette({ tools, onNavigate, onClose }: { tools: Tool[]; onNavigate: (id: string) => void; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(0);
  const results = tools.filter(tool => (tool.title + ' ' + tool.detail).toLowerCase().includes(query.trim().toLowerCase()));
  useEffect(() => { const el = dialog.current; el?.showModal(); search.current?.focus(); return () => el?.close(); }, []);
  useEffect(() => { dialog.current?.querySelector('.studio-palette-list .selected')?.scrollIntoView({ block: 'nearest' }); }, [selected]);
  const choose = (id: string) => { onNavigate(id); onClose(); };
  return <dialog ref={dialog} className="studio-palette" aria-label="Search GLASSCORE tools" onCancel={event => { event.preventDefault(); onClose(); }} onClick={event => { if (event.target === dialog.current) onClose(); }}>
    <div className="studio-palette-header"><Search size={22}/><input ref={search} value={query} aria-label="Search tools" placeholder="Search tools…" onChange={event => { setQuery(event.target.value); setSelected(0); }} onKeyDown={event => {
      if (event.key === 'ArrowDown' && results.length) { event.preventDefault(); setSelected((selected + 1) % results.length); }
      if (event.key === 'ArrowUp' && results.length) { event.preventDefault(); setSelected((selected + results.length - 1) % results.length); }
      if (event.key === 'Enter' && results[selected]) { event.preventDefault(); choose(results[selected].id); }
    }}/><button onClick={onClose} aria-label="Close search"><X size={18}/></button></div>
    <div className="studio-palette-list" aria-live="polite">{results.length ? results.map((tool, i) => <button key={tool.id} className={selected === i ? 'selected' : ''} onClick={() => choose(tool.id)}><tool.icon size={19}/><div><strong>{tool.title}</strong><small>{tool.detail}</small></div><ArrowUpRight size={15}/></button>) : <p>No tools match your search.</p>}</div>
    <footer><span>↑ ↓ Move</span><span>Enter Open</span><span>Esc Close</span></footer>
  </dialog>;
}

