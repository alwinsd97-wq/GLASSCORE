import { ArrowUpRight, AudioWaveform, Command, Focus, Layers3, MonitorUp, Moon, Zap, Cpu, Activity, Check, Wallpaper, Grid2X2, AppWindow, Star, Search, X, type LucideIcon } from 'lucide-react';
import { HeroLight } from './HeroLight';
import { useEffect, useRef, useState } from 'react';

export type WorkspaceScene = { id: string; name: string; subtitle: string; skin: 'liquid' | 'cyberpunk' | 'matte'; accent: 'violet' | 'cyan' | 'amber'; glass: boolean; lowPower: boolean; icon: LucideIcon };
export const scenes: WorkspaceScene[] = [
  { id: 'studio', name: 'Studio', subtitle: 'Soft violet glass', skin: 'liquid', accent: 'violet', glass: true, lowPower: false, icon: Layers3 },
  { id: 'night', name: 'After hours', subtitle: 'Cool, electric cyan', skin: 'cyberpunk', accent: 'cyan', glass: true, lowPower: false, icon: Moon },
  { id: 'focus', name: 'Quiet focus', subtitle: 'Low-power matte', skin: 'matte', accent: 'amber', glass: false, lowPower: true, icon: Focus },
];

type Tool = { id: string; title: string; detail: string; icon: LucideIcon };
type OverviewProps = {
  tools: Tool[]; onNavigate: (id: string) => void; pins: string[]; togglePin: (id: string) => void;
  currentScene: string | undefined; onScene: (scene: WorkspaceScene) => void; sceneBusy: boolean;
  connected: boolean; native: boolean; cpu: number | null; memory: number | null; memoryDetail: string; lowPower: boolean;
  accent: string; glassEffects: boolean; focusTime: string; focusRunning: boolean; completed: number; tasks: number; now: Date;
};
const studioTools = [
  { id: 'wallpaper', name: 'Wallpaper', note: 'Make the desktop your own', icon: Wallpaper },
  { id: 'windows', name: 'Window layouts', note: 'A place for every window', icon: AppWindow },
  { id: 'widgets', name: 'Widget studio', note: 'Build a lighter desktop', icon: Grid2X2 },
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
  return <div ref={studioRef} className="workspace-studio">
    <div className="studio-intro"><span>WORKSPACE / 01</span><span><i/> {connected ? 'Windows core connected' : native ? 'Native core unavailable' : 'Browser preview'} · Local only</span></div>
    <section className="studio-hero studio-reveal" aria-labelledby="studio-title">
      <div className="studio-hero-copy">
        <span className="studio-index"><i/> PERSONAL DESKTOP STUDIO</span>
        <h1 id="studio-title">Make it<br/><em>yours.</em></h1>
        <p>A calmer, more capable Windows workspace. Shape the details, find your tools, and get back to what matters.</p>
        <div className="studio-actions">
          <button className="studio-cta" onClick={() => onNavigate('glass')}>Customize your desktop <ArrowUpRight size={18}/></button>
          <button className="studio-link" onClick={() => onNavigate('launcher')}><Command size={15}/> Open launcher</button>
        </div>
      </div>
      <div className="studio-art" aria-hidden="true">
        <HeroLight enabled={!lowPower && glassEffects} accent={accent}/>
        <div className="studio-orbit orbit-a"/><div className="studio-orbit orbit-b"/><div className="studio-glassplate plate-back"/><div className="studio-glassplate plate-front">
          <AudioWaveform size={46} strokeWidth={1.3}/><span>GLASS<br/>CORE.</span><i/>
        </div>
        <div className="studio-art-clock"><span>LOCAL TIME</span><strong>{clock}</strong><small>{now.toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' })}</small></div>
        <span className="studio-art-note">FORM / FUNCTION &nbsp; 01</span>
      </div>
    </section>
    <section className="studio-area studio-reveal" aria-labelledby="scene-title">
      <div className="studio-section-heading"><div><span>01 / ATMOSPHERE</span><h2 id="scene-title">Choose your scene.</h2></div><small>App appearance only</small></div>
      <div className="studio-scenes">
        {scenes.map(scene => { const Icon = scene.icon; const active = currentScene === scene.id; return <button disabled={sceneBusy} type="button" key={scene.id} className={'scene-tile scene-' + scene.id + (active ? ' selected' : '')} aria-pressed={active} onClick={() => onScene(scene)}>
          <div className="scene-art"><span/><span/><Icon size={20}/></div><div><strong>{scene.name}</strong><small>{scene.subtitle}</small></div>{active ? <Check size={16}/> : <ArrowUpRight size={15}/>}
        </button>; })}
      </div>
    </section>
    <section className="studio-area studio-workbench studio-reveal" aria-labelledby="workbench-title">
      <div className="studio-section-heading"><div><span>02 / WORKBENCH</span><h2 id="workbench-title">Pick up where you left off.</h2></div><small>Real tools, no cloud</small></div>
      <div className="studio-work-grid">
        <button className="studio-focus" onClick={() => onNavigate('focus')}><div><span><Focus size={16}/> FOCUS</span><strong>{focusTime}</strong><small>{focusRunning ? 'Session in progress' : 'Ready for your next session'} · {completed}/{tasks} tasks finished</small></div><ArrowUpRight size={19}/></button>
        <div className="studio-system"><div className="studio-system-top"><span><MonitorUp size={17}/> SYSTEM STATUS</span><small>{connected ? 'Live when sampled' : 'Preview'}</small></div>
          <div className="studio-meter-row"><span><Cpu size={15}/> CPU</span><strong>{cpu === null ? '—' : Math.round(cpu) + '%'}</strong><div className="studio-meter"><i style={{ width: (cpu === null ? 0 : Math.min(100, Math.max(0, cpu))) + '%' }}/></div></div>
          <div className="studio-meter-row"><span><Activity size={15}/> RAM</span><strong>{memory === null ? '—' : Math.round(memory) + '%'}</strong><div className="studio-meter"><i style={{ width: (memory === null ? 0 : Math.min(100, Math.max(0, memory))) + '%' }}/></div></div>
          <small>{cpu === null ? 'Live readings require the Windows core.' : memoryDetail} · {lowPower ? 'Low power' : 'Balanced'}</small>
        </div>
      </div>
      <div className="studio-quick-grid">{studioTools.map(tool => { const Icon = tool.icon; return <button key={tool.id} onClick={() => onNavigate(tool.id)}><Icon size={21}/><div><strong>{tool.name}</strong><small>{tool.note}</small></div><ArrowUpRight size={15}/></button>; })}</div>
    </section>
    <section className="studio-area studio-reveal" aria-labelledby="pin-title">
      <div className="studio-section-heading"><div><span>03 / SHORTCUTS</span><h2 id="pin-title">Your favorites.</h2></div><small><Star size={12}/> {pins.length}/5 pinned</small></div>
      {pinned.length ? <div className="studio-pinned">{pinned.map(tool => <button key={tool.id} onClick={() => onNavigate(tool.id)}><tool.icon size={18}/><span>{tool.title}</span><ArrowUpRight size={15}/></button>)}</div> : <p className="studio-empty">Pin up to five tools from the library below.</p>}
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
    <div className="studio-palette-header"><Search size={22}/><input ref={search} value={query} aria-label="Search tools" placeholder="Find anything in GLASSCORE…" onChange={event => { setQuery(event.target.value); setSelected(0); }} onKeyDown={event => {
      if (event.key === 'ArrowDown' && results.length) { event.preventDefault(); setSelected((selected + 1) % results.length); }
      if (event.key === 'ArrowUp' && results.length) { event.preventDefault(); setSelected((selected + results.length - 1) % results.length); }
      if (event.key === 'Enter' && results[selected]) { event.preventDefault(); choose(results[selected].id); }
    }}/><button onClick={onClose} aria-label="Close search"><X size={18}/></button></div>
    <div className="studio-palette-list" aria-live="polite">{results.length ? results.map((tool, i) => <button key={tool.id} className={selected === i ? 'selected' : ''} onClick={() => choose(tool.id)}><tool.icon size={19}/><div><strong>{tool.title}</strong><small>{tool.detail}</small></div><ArrowUpRight size={15}/></button>) : <p>No tools match your search.</p>}</div>
    <footer><span>↑ ↓ Navigate</span><span>Enter Open</span><span>Esc Close</span></footer>
  </dialog>;
}
