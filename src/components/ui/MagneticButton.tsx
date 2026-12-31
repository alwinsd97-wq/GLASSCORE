import type { ButtonHTMLAttributes } from 'react';

export function MagneticButton(props: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button {...props} onPointerMove={event => {
    if (event.pointerType !== 'mouse') return;
    const el = event.currentTarget;
    const box = el.getBoundingClientRect();
    el.style.setProperty('--mx', ((event.clientX - box.left) / box.width - .5) * 6 + 'px');
    el.style.setProperty('--my', ((event.clientY - box.top) / box.height - .5) * 5 + 'px');
  }}/>;
}
