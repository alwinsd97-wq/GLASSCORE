import { ArrowUpRight, Command, Focus, Layers3, Moon, Cpu, Activity, Check, Star, Search, X,
  Pause, Play, Expand, Shrink, SlidersHorizontal, Pencil, Timer, Clock3, Monitor, type LucideIcon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { animate as countUp } from 'framer-motion';
import { ParticleHero } from './components/ui/ParticleHero';
import { GlassCard } from './components/ui/GlassCard';
import { MagneticButton } from './components/ui/MagneticButton';
import { StaggeredList } from './components/ui/StaggeredList';
import { ToolArtwork } from './components/ui/ToolArtwork';

export type WorkspaceScene = { id: string; name: string; subtitle: string; skin: 'liquid' | 'cyberpunk' | 'matte'; glass: boolean; lowPower: boolean; icon: LucideIcon };
export const scenes: WorkspaceScene[] = [
  { id: 'studio', name: 'Frosted', subtitle: 'Translucent surfaces', skin: 'liquid', glass: true, lowPower: false, icon: Layers3 },
  { id: 'night', name: 'Dark', subtitle: 'Solid, dark surfaces', skin: 'cyberpunk', glass: false, lowPower: false, icon: Moon },
  { id: 'focus', name: 'Low power', subtitle: 'Matte, reduced motion', skin: 'matte', glass: false, lowPower: true, icon: Focus },
];

type Tool = { id: string; title: string; detail: string; icon: LucideIcon };
type OverviewProps = {
  tools: Tool[]; onNavigate: (id: string) => void; pins: string[]; togglePin: (id: string) => void;
  currentScene: string | undefined; onScene: (scene: WorkspaceScene) => void; sceneBusy: boolean;
  native: boolean; cpu: number | null; memory: number | null; memoryDetail: string;
  accent: string; motion: boolean; searching: boolean; focusTime: string; focusRunning: boolean;
  toggleTimer: () => void; progress: number; completed: number; tasks: number; now: Date;
  widgetCount: number; hasBackdrop: boolean; accentName: string;
};

function PinEditor({ tools, pins, togglePin, onClose }: Pick<OverviewProps, 'tools'|'pins'|'togglePin'> & { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current;
    el?.showModal();
    return () => el?.close();
  }, []);
  return <dialog ref={dialog} className="studio-palette pin-editor" aria-label="Edit pins"
    onCancel={onClose} onClick={event => { if (event.target === dialog.current) onClose(); }}>
    <div className="studio-palette-header"><strong>Pinned tools</strong><span>{pins.length} of 5</span>
      <button onClick={onClose} aria-label="Close pin editor"><X size={17}/></button>
    </div>
    <div className="studio-palette-list">{tools.map(tool => {
      const pinned = pins.includes(tool.id);
      return <button key={tool.id} aria-label={(pinned ? 'Unpin ' : 'Pin ') + tool.title} aria-pressed={pinned}
        disabled={!pinned && pins.length >= 5} onClick={() => togglePin(tool.id)}>
        <tool.icon size={18}/><div><strong>{tool.title}</strong></div><Star size={17} fill={pinned ? 'currentColor' : 'none'}/>
      </button>;
    })}</div>
    <footer><span>Choose up to five tools.</span><button className="desktop-primary" onClick={onClose}>Done</button></footer>
  </dialog>;
}

function Dial({ now }: { now: Date }) {
  return <svg className="dial" aria-hidden="true" viewBox="-50 -50 100 100">
    {Array.from({length:60}, (_, n) => <path key={n} transform={'rotate('+n*6+')'} d={n%5 ? 'M0 -45v3' : 'M0 -45v6'}
      stroke={n%5 ? '#56595e' : '#d0d0d0'} strokeWidth={n%5 ? 1 : 1.8}/>)}
    <g strokeLinecap="round" strokeWidth="2.8" stroke="#eff4f6">
      <path d="M0 0v-20" transform={'rotate('+(now.getHours()*30+now.getMinutes()/2)+')'}/>
      <path d="M0 0v-31" transform={'rotate('+now.getMinutes()*6+')'}/>
      <path d="M0 7v-42" stroke="var(--cyan)" strokeWidth="1.6" transform={'rotate('+now.getSeconds()*6+')'}/>
    </g>
    <circle r="3" fill="var(--cyan)"/>
  </svg>;
}

function LocalSystem({ native, cpu, memory, memoryDetail, onNavigate }: Pick<OverviewProps, 'native'|'cpu'|'memory'|'memoryDetail'|'onNavigate'>) {
  const [resolution, setResolution] = useState(() => [screen.width, screen.height]);
  useEffect(() => {
    const update = () => setResolution([screen.width, screen.height]);
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);
  return <GlassCard className="studio-system">
    <button className="tile-heading" onClick={() => onNavigate('performance')}><Activity/> System <ArrowUpRight/></button>
    {native ? <>
      {([['CPU',cpu], ['RAM',memory]] as const).map(([name, value]) => <div className="system-reading" key={name}>
        {name}<span className="reading-line"><i style={{ width: Math.min(100,Math.max(value ?? 0,0))+'%' }}/></span>
        <strong>{value === null ? '—' : Math.round(value)+'%'}</strong>
      </div>)}
      <small>{cpu === null ? 'Waiting for Windows readings' : memoryDetail}</small>
    </> : <>
      <div className="system-reading"><Monitor size={16}/> Display <strong>{resolution.join(' × ')}</strong></div>
      <div className="system-reading"><Cpu size={16}/> Logical cores <strong>{navigator.hardwareConcurrency || '—'}</strong></div>
      <small>Live CPU and RAM in the Windows app</small>
    </>}
  </GlassCard>;
}

const shortcutNotes: Record<string, string> = {
  launcher: 'Apps and shortcuts', windows: 'Arrange open windows', tweaks: 'Appearance presets',
  performance: 'Power and motion', calendar: 'Clock and date', clipboard: 'Saved text', quick: 'Common actions',
};

export function WorkspaceStudio(props: OverviewProps) {
  const { tools, onNavigate, pins, togglePin, currentScene, onScene, sceneBusy, accent, motion, searching,
    focusTime, focusRunning, completed, tasks, now, toggleTimer, progress, widgetCount, hasBackdrop, accentName } = props;
  const [editing, setEditing] = useState(false);
  const [paused, setPaused] = useState(() => {
    try { return localStorage.getItem('glasscore.paused') === 'yes'; } catch { return false; }
  });
  const [expanded, setExpanded] = useState(false);
  const expandButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!expanded) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !searching) { setExpanded(false); expandButton.current?.focus(); }
    };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [expanded, searching]);
  const pinned = pins.map(id => tools.find(tool => tool.id === id)).filter((tool): tool is Tool => Boolean(tool));
  const profile = scenes.find(scene => scene.id === currentScene)?.name ?? 'Custom';
  const notes: Record<string, string> = { ...shortcutNotes,
    glass: profile+' · '+accentName, wallpaper: hasBackdrop ? 'Custom background' : 'Desktop background',
    widgets: widgetCount+' enabled', focus: focusTime+' · '+tasks+' tasks',
  };
  return <div className={'workspace-studio'+(expanded ? ' immersive' : '')}>
    <section className="studio-hero" aria-labelledby="studio-title">
      <ParticleHero accent={accent} animate={motion && !paused} gathering={searching}/>
      <div className="hero-copy">
        <div className="hero-date">{now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</div>
        <h1 id="studio-title">Your workspace</h1>
        <p>Customize your desktop, launch apps, and stay focused.</p>
        <div className="hero-actions">
          <MagneticButton className="desktop-primary" onClick={() => onNavigate('glass')}><SlidersHorizontal/>Customize</MagneticButton>
          <MagneticButton className="desktop-secondary" onClick={() => onNavigate('launcher')}><Command/>Open launcher</MagneticButton>
        </div>
      </div>
      <div className="art-controls">
        {motion && <button className="icon-button" aria-label={paused ? 'Play particles' : 'Pause particles'}
          title={paused ? 'Play particles' : 'Pause particles'} onClick={() => {
            try { localStorage.setItem('glasscore.paused', paused ? 'no' : 'yes'); } catch { /* session only */ }
            setPaused(!paused);
          }}>{paused ? <Play/> : <Pause/>}</button>}
        <button ref={expandButton} className="icon-button" aria-label={expanded ? 'Exit full view' : 'Expand workspace'}
          title={expanded ? 'Exit full view (Esc)' : 'Expand workspace'}
          onClick={() => setExpanded(!expanded)}>{expanded ? <Shrink/> : <Expand/>}</button>
      </div>
    </section>

    <section className="overview-section" aria-labelledby="pins-heading">
      <div className="section-heading"><h2 id="pins-heading">Pinned tools</h2>
        <button className="text-button" onClick={() => setEditing(true)}><Pencil size={14}/>Edit pins</button>
      </div>
      {editing && <PinEditor tools={tools} pins={pins} togglePin={togglePin} onClose={() => setEditing(false)}/>}
      {pinned.length ? <StaggeredList animate={motion} className="studio-pinned">
        {pinned.map(tool => <GlassCard key={tool.id} className="art-card">
          <button onClick={() => onNavigate(tool.id)} aria-label={tool.title}>
            <ToolArtwork name={tool.id} icon={tool.icon}/>
            <span className="tool-top"><tool.icon/><ArrowUpRight/></span>
            <span className="tool-title">{tool.title}</span><small>{notes[tool.id]}</small>
          </button>
        </GlassCard>)}
      </StaggeredList> : <button className="empty-pins" onClick={() => setEditing(true)}><Star size={18}/>Pin your first tool</button>}
    </section>

    <section className="overview-section" aria-labelledby="activity-heading">
      <div className="section-heading"><h2 id="activity-heading">At a glance</h2></div>
      <StaggeredList animate={motion} className="activity-cards">
        <GlassCard className="studio-focus">
          <button className="tile-heading" onClick={() => onNavigate('focus')}><Timer/> Focus timer <ArrowUpRight/></button>
          <div className="tile-content">
            <div><strong>{focusTime}</strong><small>{tasks ? completed+' of '+tasks+' tasks complete' : focusRunning ? 'Session running' : 'Focus session'}</small></div>
            <button className="timer-play" aria-label={focusRunning ? 'Pause focus' : 'Start focus'} onClick={toggleTimer}>
              <svg viewBox="0 0 64 64" aria-hidden="true"><circle r="29" cx="32" cy="32" pathLength="1" strokeDasharray={progress+' 1'}/></svg>
              {focusRunning ? <Pause/> : <Play/>}
            </button>
          </div>
        </GlassCard>
        <GlassCard className="studio-clock">
          <button className="tile-heading" onClick={() => onNavigate('calendar')}><Clock3/> Local time <ArrowUpRight/></button>
          <div className="tile-content">
            <div><strong>{now.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})}</strong>
              <small>{now.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})}</small>
            </div>
            <Dial now={now}/>
          </div>
        </GlassCard>
        <LocalSystem {...props}/>
      </StaggeredList>
    </section>

    <section className="overview-section" aria-labelledby="scene-title">
      <div className="section-heading"><h2 id="scene-title">Appearance profiles</h2></div>
      <StaggeredList animate={motion} className="studio-scenes">
        {scenes.map(scene => <GlassCard key={scene.id}>
          <button disabled={sceneBusy} type="button" className={'scene-tile scene-' + scene.id}
            aria-pressed={currentScene === scene.id} onClick={() => onScene(scene)}>
            <scene.icon/><span>{scene.name}<small>{scene.subtitle}</small></span>
            {currentScene === scene.id && <Check size={17}/>}
          </button>
        </GlassCard>)}
      </StaggeredList>
    </section>
  </div>;
}

export function LocalCount({ value, motion }: { value: number; motion: boolean }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    element.textContent = String(value);
    if (!motion) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      animation = countUp(0, value, { duration: .55, onUpdate: n => { element.textContent = String(Math.round(n)); } });
    });
    let animation: { stop: () => void } | undefined;
    observer.observe(element);
    return () => { observer.disconnect(); animation?.stop(); };
  }, [value, motion]);
  return <b ref={ref}>{value}</b>;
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

