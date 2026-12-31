import { useEffect, useRef, useState } from 'react';
import { Howl } from 'howler';
import Lenis from 'lenis';
import click from '../../assets/sound-click.mp3?inline';
import sweep from '../../assets/sound-hover.mp3?inline';
import hum from '../../assets/sound-loading.mp3?inline';

export function useFeedback(active: string, busy: boolean) {
  const [sound, setSound] = useState(() => {
    try { return localStorage.getItem('glasscore.sound') === 'on'; } catch { return false; }
  });
  const effects = useRef<Howl[]>([]);
  const previous = useRef(active);
  useEffect(() => {
    if (!sound) return;
    const clips = [click, sweep, hum].map((src, index) => new Howl({
      src: [src], format: ['mp3'], volume: [.26, .23, .12][index], loop: index === 2,
    }));
    effects.current = clips;
    const press = (event: MouseEvent) => {
      if (event.target instanceof Element && event.target.closest('button:enabled')) clips[0].play();
    };
    document.addEventListener('click', press, true);
    return () => {
      document.removeEventListener('click', press, true);
      clips.forEach(clip => clip.unload());
      effects.current = [];
    };
  }, [sound]);
  useEffect(() => {
    if (previous.current !== active) effects.current[1]?.play();
    previous.current = active;
  }, [active]);
  useEffect(() => {
    const loading = effects.current[2];
    if (!busy || !loading) return;
    const timer = window.setTimeout(() => loading.play(), 400);
    return () => { clearTimeout(timer); loading.stop(); };
  }, [busy, sound]);

  return { sound, toggleSound: () => {
    try { localStorage.setItem('glasscore.sound', sound ? 'off' : 'on'); } catch { /* session only */ }
    setSound(!sound);
  } };
}

export function useSmoothScroll(enabled: boolean, route: string) {
  useEffect(() => {
    const wrapper = document.querySelector<HTMLElement>('.content-wrap');
    const content = document.querySelector<HTMLElement>('.page-body');
    if (!enabled || !wrapper || !content) return;
    const scroll = new Lenis({ wrapper, content, lerp: .19, allowNestedScroll: true, autoRaf: true });
    return () => scroll.destroy();
  }, [enabled, route]);
}

export function LoadingNodes() {
  return <svg className="loading-nodes" viewBox="0 0 100 32" role="status" aria-label="Loading">
    <path d="M4 19L24 8L49 24L73 7L96 15" fill="none" stroke="currentColor"/>
    {[[4,19],[24,8],[49,24],[73,7],[96,15]].map(([x,y],i) =>
      <circle key={x} cx={x} cy={y} r="3" fill="currentColor" style={{animationDelay:i*.13+'s'}}/>)}
  </svg>;
}
