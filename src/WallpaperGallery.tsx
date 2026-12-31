import { useEffect, useRef, useState } from 'react';
import { open } from '@tauri-apps/plugin-dialog';
import { invoke } from '@tauri-apps/api/core';
import { Image as ImageIcon, FolderOpen, Plus, Check, X } from 'lucide-react';

const MAX_FILES = 4;
const MAX_BYTES = 8 * 1024 * 1024;
type Choice = { id: string; name: string; path?: string; url?: string; preview?: Blob; reason?: string };
function fileName(path: string) { return path.split(/[\\/]/).pop() || 'Image'; }
function mimeFromName(name: string): string | null {
  const ext = name.split('.').pop()?.toLowerCase();
  return ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg' : ext === 'png' ? 'image/png' : ext === 'bmp' ? 'image/bmp' : null;
}
function validHeader(bytes: Uint8Array, mime: string) {
  if (mime === 'image/jpeg') return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (mime === 'image/png') return [137,80,78,71,13,10,26,10].every((v,i) => bytes[i] === v);
  return mime === 'image/bmp' && bytes[0] === 0x42 && bytes[1] === 0x4d;
}
async function makeThumbnail(blob: Blob): Promise<{ url: string; preview: Blob }> {
  const image = await createImageBitmap(blob);
  try {
    if (!image.width || !image.height || image.width * image.height > 32_000_000) throw new Error('Image is too large to preview safely.');
    const scale = Math.min(1, 1120 / image.width, 650 / image.height);
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.width * scale)); canvas.height = Math.max(1, Math.round(image.height * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Image preview is unavailable.');
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    const resized = await new Promise<Blob>((resolve, reject) => canvas.toBlob(value => value ? resolve(value) : reject(new Error('Could not create preview.')), 'image/jpeg', .88));
    return { url: URL.createObjectURL(resized), preview: resized };
  } finally { image.close(); }
}

export function WallpaperGallery({ onBusy, native, onSelect, onApply, applying, onUseBackground, onClearBackground, backgroundActive }: { onBusy: (busy: boolean) => void; native: boolean; onSelect: (path: string) => void; onApply: () => void; applying: boolean; onUseBackground: (dataUrl: string) => boolean; onClearBackground: () => boolean; backgroundActive: boolean }) {
  const [choices, setChoices] = useState<Choice[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { onBusy(busy); return () => onBusy(false); }, [busy, onBusy]);
  const [status, setStatus] = useState('');
  const fileInput = useRef<HTMLInputElement>(null);
  const alive = useRef(false);
  const urls = useRef(new Set<string>());
  useEffect(() => { alive.current = true; return () => { alive.current = false; urls.current.forEach(url => URL.revokeObjectURL(url)); urls.current.clear(); }; }, []);
  const current = choices.find(item => item.id === selected);
  function choose(item: Choice) { setSelected(item.id); onSelect(item.path || ''); }
  function replaceGallery(items: Choice[]) {
    if (!alive.current) { items.forEach(item => item.url && URL.revokeObjectURL(item.url)); return; }
    urls.current.forEach(url => URL.revokeObjectURL(url)); urls.current.clear();
    items.forEach(item => { if (item.url) urls.current.add(item.url); });
    setChoices(items); if (items[0]) choose(items[0]); else { setSelected(null); onSelect(''); }
  }
  async function loadBrowserFiles(files: File[]) {
    if (busy || !files.length) return;
    setBusy(true); setStatus('');
    const items: Choice[] = [];
    try {
      for (const file of files.slice(0, MAX_FILES)) {
        const mime = mimeFromName(file.name);
        if (!mime || file.size > MAX_BYTES || !(validHeader(new Uint8Array(await file.slice(0,8).arrayBuffer()),mime))) continue;
        try { items.push({ id: crypto.randomUUID(), name: file.name, ...await makeThumbnail(file) }); }
        catch { /* unsupported / damaged image; leave existing gallery unchanged if no images work */ }
      }
      if (items.length) replaceGallery(items);
      if (alive.current) setStatus(items.length ? `${items.length} preview${items.length === 1 ? '' : 's'} ready.` + (files.length > MAX_FILES ? ' First four files shown.' : '') : 'Choose valid JPG, PNG or BMP images of 8 MB or less.');
    } finally { if (alive.current) setBusy(false); }
  }
  async function browse() {
    if (busy) return;
    if (!native) { fileInput.current?.click(); return; }
    setBusy(true); setStatus('');
    try {
      const selectedPaths = await open({ multiple: true, filters: [{ name: 'Images', extensions: ['jpg','jpeg','png','bmp'] }] });
      if (!selectedPaths) return;
      const paths = Array.isArray(selectedPaths) ? selectedPaths : [selectedPaths];
      const items: Choice[] = [];
      for (const path of paths.slice(0, MAX_FILES)) {
        const name = fileName(path), mime = mimeFromName(name); if (!mime) continue;
        const item: Choice = { id: path, name, path };
        try {
          const bytes = await invoke<ArrayBuffer>('read_wallpaper_preview', { path });
          Object.assign(item, await makeThumbnail(new Blob([bytes], { type: mime })));
        } catch (error) { item.reason = 'Preview unavailable: ' + String(error); }
        items.push(item);
      }
      if (items.length) replaceGallery(items);
      if (alive.current) setStatus(items.length ? `${items.length} image${items.length === 1 ? '' : 's'} selected.` + (paths.length > MAX_FILES ? ' First four files shown.' : '') : 'No supported images selected.');
    } catch (error) { if (alive.current) setStatus('Could not open images: ' + String(error)); }
    finally { if (alive.current) setBusy(false); }
  }
  async function useBackground() {
    if (!current?.preview) return;
    try {
      const dataUrl = await new Promise<string>((resolve,reject) => { const reader = new FileReader(); reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Invalid preview.')); reader.onerror = () => reject(new Error('Could not read preview.')); reader.readAsDataURL(current.preview!); });
      if (onUseBackground(dataUrl)) setStatus('GLASSCORE background updated. Windows wallpaper was not changed.');
      else setStatus('Could not save the app background.');
    } catch { setStatus('Could not prepare the app background.'); }
  }
  const removeAll = () => { replaceGallery([]); setStatus('Image previews cleared. Your files were not changed.'); };
  return <section className="wallpaper-gallery" aria-label="Wallpaper image choices">
    <input ref={fileInput} type="file" multiple accept=".jpg,.jpeg,.png,.bmp,image/jpeg,image/png,image/bmp" hidden onChange={event => { const files=Array.from(event.target.files || []); event.target.value=''; void loadBrowserFiles(files); }}/>
    <div className="wallpaper-gallery-head"><div><h3>Desktop images</h3><p>Choose up to four local images. Preview before applying to Windows.</p></div><button className="secondary-action" onClick={() => void browse()} disabled={busy || applying}><FolderOpen size={15}/> {busy ? 'Loading…' : 'Browse images'}</button></div>
    <div className="wallpaper-gallery-grid">
      <div className="gallery-image-stage" onDragOver={event => { if(!native) event.preventDefault(); }} onDrop={event => { if(!native){event.preventDefault(); void loadBrowserFiles(Array.from(event.dataTransfer.files));} }}>
        {current?.url ? <img src={current.url} alt={current.name}/> : <button className="gallery-empty" onClick={() => void browse()} disabled={busy || applying}><ImageIcon size={32}/><strong>{current ? 'Image selected' : 'Add images to preview'}</strong><small>{current?.reason || (native ? 'Browse JPG, PNG or BMP files.' : 'Browse or drop JPG, PNG or BMP files up to 8 MB.')}</small></button>}
        {current && <div className="gallery-selection"><span>{current.name}</span><small>{native ? 'Selected local file' : 'Browser preview only'}</small></div>}
      </div>
      <div className="gallery-thumbs">
        {choices.map(item => <button key={item.id} className={`gallery-thumb ${selected===item.id?'selected':''}`} onClick={() => choose(item)} aria-label={'Select '+item.name} aria-pressed={selected===item.id}>{item.url ? <img src={item.url} alt=""/> : <ImageIcon size={22}/>}<span>{item.name}</span>{selected===item.id && <Check size={15}/>}</button>)}
        {!choices.length && <button className="gallery-add" onClick={() => void browse()} disabled={busy || applying}><Plus size={20}/> Add local images</button>}
        {choices.length>0 && <button className="gallery-clear" onClick={removeAll} disabled={busy || applying}><X size={14}/> Clear previews</button>}
      </div>
    </div>
    <div className="gallery-controls"><button className="secondary-action" onClick={() => void useBackground()} disabled={!current?.preview || busy || applying}>Use in GLASSCORE</button><button className="primary-action" onClick={onApply} disabled={!native || !current?.path || applying || busy}>{applying ? 'Applying…' : 'Apply to Windows'}</button><span>{native ? 'App background and Windows wallpaper are separate.' : 'GLASSCORE background is local. Windows wallpaper requires the desktop app.'}</span>{backgroundActive && <button className="secondary-action gallery-remove-background" onClick={() => { if(onClearBackground()) setStatus('App background removed.'); }}>Remove app background</button>}</div>
    {status && <p className="gallery-status" role="status">{status}</p>}
  </section>;
}
