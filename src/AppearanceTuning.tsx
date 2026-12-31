import { RotateCcw } from 'lucide-react';

export type MaterialPreferences = { blur: number; opacity: number; brightness: number };
export const defaultMaterial: MaterialPreferences = { blur: 8, opacity: 88, brightness: 100 };
const ranges = { blur: [0, 20], opacity: [65, 100], brightness: [70, 120] } as const;
export function normalizeMaterial(value: unknown): MaterialPreferences {
  const result = { ...defaultMaterial };
  if (!value || typeof value !== 'object' || Array.isArray(value)) return result;
  for (const key of Object.keys(ranges) as (keyof MaterialPreferences)[]) {
    const v = (value as Record<string, unknown>)[key];
    const [min, max] = ranges[key];
    if (typeof v === 'number' && Number.isFinite(v)) result[key] = Math.min(max, Math.max(min, Math.round(v)));
  }
  return result;
}
export function readMaterial(): MaterialPreferences {
  try { return normalizeMaterial(JSON.parse(localStorage.getItem('glasscore.material') || 'null')); }
  catch { return { ...defaultMaterial }; }
}
export function AppearanceTuning({ value, onChange, effectsOff }: { value: MaterialPreferences; onChange: (value: MaterialPreferences) => void; effectsOff: boolean }) {
  const fields = [
    { id: 'blur' as const, label: 'Glass blur', suffix: 'px', disabled: effectsOff },
    { id: 'opacity' as const, label: 'Panel opacity', suffix: '%', disabled: effectsOff },
    { id: 'brightness' as const, label: 'Backdrop brightness', suffix: '%', disabled: false },
  ];
  return <section className="material-tuning" aria-labelledby="material-title">
    <div className="accent-heading material-heading"><strong id="material-title">Glass tuning</strong><button className="secondary-action material-reset" onClick={() => onChange({ ...defaultMaterial })}><RotateCcw size={13}/> Reset</button></div>
    <div className="material-grid">
      <div className="material-example" aria-hidden="true"><div className="material-example-art"><i/><i/><i/></div><div className="material-example-panel"><span className="material-example-dot"/><strong>Surface preview</strong><small>{effectsOff ? 'Solid surfaces' : 'Adjust the sliders'}</small><div><i/><i/></div></div></div>
      <div className="material-controls">
        {fields.map(field => <label key={field.id} className="material-range"><span><strong>{field.label}</strong><output>{value[field.id]}{field.suffix}</output></span><input type="range" min={ranges[field.id][0]} max={ranges[field.id][1]} value={value[field.id]} disabled={field.disabled} onChange={e => onChange({ ...value, [field.id]: Number(e.target.value) })}/></label>)}
        <p>{effectsOff ? 'Blur and opacity are off in this mode. Enable glass effects and turn off low power to adjust them.' : 'Blur and opacity affect GLASSCORE panels. Brightness changes the app backdrop and preview, not the Windows display.'}</p>
      </div>
    </div>
  </section>;
}
