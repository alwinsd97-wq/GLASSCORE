import { Component, lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createField, geometry } from './field';

const ParticleScene = lazy(() => import('./ParticleScene'));

class GraphicsBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? null : this.props.children; }
}

// Keep a static version visible through GPU startup, context loss and reduced motion.
export function ParticleHero({ accent, animate, gathering }: {
  accent: string; animate: boolean; gathering: boolean;
}) {
  const still = useRef<HTMLCanvasElement>(null);
  const [host, setHost] = useState<HTMLElement | null>(null);
  const [visible, setVisible] = useState(true);
  const [failed, setFailed] = useState(false);
  const fallback = useCallback(() => setFailed(true), []);
  const points = useMemo(createField, []);
  useEffect(() => {
    if (!host) return;
    const canvas = still.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;
    const resize = new ResizeObserver(() => {
      const width = canvas.clientWidth, height = canvas.clientHeight;
      const ratio = Math.min(1.5, devicePixelRatio);
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      context.scale(ratio, ratio);
      const { x, y, radius } = geometry(width, height);
      context.fillStyle = accent;
      context.globalCompositeOperation = 'lighter';
      for (let i = 0; i < points.length; i += 5) {
        context.globalAlpha = Math.min(1, points[i+4] * .63);
        const d = points[i+3] * Math.max(.6, Math.min(1.35, radius / 166));
        context.fillRect(x + points[i] * radius, y - points[i+1] * radius, d, d);
      }
    });
    resize.observe(canvas);
    let intersecting = true;
    const update = () => setVisible(intersecting && !document.hidden);
    const observer = new IntersectionObserver(([entry]) => { intersecting = entry.isIntersecting; update(); });
    observer.observe(host);
    document.addEventListener('visibilitychange', update);
    return () => {
      resize.disconnect();
      observer.disconnect();
      document.removeEventListener('visibilitychange', update);
    };
  }, [host, accent, points]);

  return <div className="particle-field" aria-hidden="true" ref={setHost}>
    <canvas ref={still} className="particle-still"/>
    {animate && host && !failed && <GraphicsBoundary><Suspense fallback={null}>
      <ParticleScene host={host} points={points} accent={accent} gathering={gathering} active={visible} onFailure={fallback}/>
    </Suspense></GraphicsBoundary>}
  </div>;
}
