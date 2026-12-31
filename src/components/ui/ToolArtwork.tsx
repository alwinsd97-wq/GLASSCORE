import { memo, useId } from 'react';
import type { LucideIcon } from 'lucide-react';

// Jagged silhouettes generated once, with finer features closer to the viewer.
function ridge(peaks: number[], seed: number) {
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647 - .5;
  const spread = (x: number, a: number, b: number, step: number): string => {
    if (step <= .65) return 'L' + x + ' ' + a.toFixed(1);
    const mid = (a+b)/2 + random() * step ** .8;
    return spread(x, a, mid, step/2) + spread(x+step/2, mid, b, step/2);
  };
  return 'M0 160' + peaks.slice(1).map((v,i) => spread(i*32,peaks[i],v,32)).join('') + 'V160Z';
}

const peaks = [
  ridge([112,93,86,72,79,54,66,48,59,32,55,63], 79),
  ridge([121,105,98,87,95,74,93,67,86,72,51,64], 25),
  ridge([144,124,105,109,112,96,101,92,106,89,73,84], 19),
  ridge([156,134,123,118,126,124,116,136,118,112,90,96], 88),
];

function Landscape({ id }: { id: string }) {
  return <svg className="art-landscape" viewBox="0 0 350 155" preserveAspectRatio="xMaxYMid slice">
    <defs>
      <radialGradient id={id+'sky'} cx=".68" cy=".44" r=".61">
        <stop stopColor="#b3ecff"/><stop offset=".25" stopColor="#5686bc"/>
        <stop offset=".6" stopColor="#1a344d"/><stop offset="1" stopColor="#101215"/>
      </radialGradient>
      <linearGradient id={id+'rock'} x2=".15" y2="1">
        <stop stopColor="#344c69"/><stop offset=".5" stopColor="#101f32"/><stop offset="1" stopColor="#5489ab"/>
      </linearGradient>
    </defs>
    <rect width="350" height="155" fill={'url(#'+id+'sky)'}/>
    {Array.from({length: 55}, (_,i) => <circle key={i} cx={(i * 139.87)%350} cy={(i*i*4.725)%70} r={.27+i%3*.16} fill="white" opacity=".65"/>)}
    <circle cx="239" cy="49" r="19" fill="#def4ff"/>
    {peaks.map((d,i) => <path key={i} d={d} fill={['#3c6088','url(#'+id+'rock)', '#142637','#070e16'][i]}/>)}
  </svg>;
}

function Layers({ id, grid }: { id: string; grid: boolean }) {
  return <svg className={grid ? 'art-widgets' : 'art-layers'} viewBox="0 0 200 160">
    <defs>
      <linearGradient id={id+'face'} x1=".15" y1="0" x2=".85" y2="1">
        <stop stopColor="white" stopOpacity=".8"/><stop offset=".3" stopColor="currentColor" stopOpacity=".7"/>
        <stop offset=".68" stopColor="currentColor" stopOpacity=".25"/><stop offset="1" stopColor="currentColor" stopOpacity=".6"/>
      </linearGradient>
      <linearGradient id={id+'rim'} x1="0" y1=".1" x2="1" y2=".45">
        <stop stopColor="currentColor"/><stop offset=".42" stopColor="white" stopOpacity=".96"/>
        <stop offset=".73" stopColor="currentColor"/><stop offset="1" stopColor="white"/>
      </linearGradient>
      <linearGradient id={id+'side'}>
        <stop stopColor="currentColor" stopOpacity=".8"/><stop offset=".08" stopColor="#092437"/>
        <stop offset=".49" stopColor="currentColor" stopOpacity=".8"/><stop offset=".54" stopColor="#cefaff"/>
        <stop offset=".66" stopColor="currentColor" stopOpacity=".5"/><stop offset=".98" stopColor="#091624"/>
      </linearGradient>
    </defs>
    {grid ? <g transform="translate(98 6) rotate(22) skewX(-19) scale(1 .89)">
      {[0,1,2,3].map(i => <g key={i} transform={'translate('+(i%2*64)+' '+(Math.floor(i/2)*64-(i===1?12:0))+')'} opacity={[.76,1,.46,.89][i]}>
        <rect x="3" y="8" width="56" height="56" rx="12" fill={'url(#'+id+'side)'}/>
        <rect width="56" height="56" rx="12" fill="#121426"/>
        <rect width="56" height="56" rx="12" fill={'url(#'+id+'face)'} stroke={'url(#'+id+'rim)'} strokeWidth="1.6"/>
        <rect x="5" y="5" width="46" height="46" rx="8" fill="none" stroke="white" opacity=".18"/>
      </g>)}
    </g> : [2,1,0].map(i => <g key={i} transform={'translate(0 '+(i*24)+')'} opacity={1-i*.19}>
      <path d="M23 48V54Q23 58 30 62L98 94Q106 98 115 94L182 61Q189 58 189 52V47" fill={'url(#'+id+'side)'} stroke="currentColor" strokeWidth=".85"/>
      <path d="M30 43L97 11Q106 7 115 11L182 42Q196 48 182 54L115 87Q106 91 98 87L30 55Q17 49 30 43Z" fill={'url(#'+id+'face)'} stroke={'url(#'+id+'rim)'} strokeWidth="1.25"/>
      <path d="M29 48L101 14Q106 12 112 14L183 48" fill="none" stroke="white" opacity=".28"/>
    </g>)}
  </svg>;
}

export const ToolArtwork = memo(function ToolArtwork({ name, icon: Icon }: { name: string; icon: LucideIcon }) {
  const id = useId().replace(/:/g, '');
  return <span aria-hidden="true" className={'tool-art art-'+name}>
    {name === 'wallpaper' ? <Landscape id={id}/> :
      name === 'glass' || name === 'widgets' ? <Layers id={id} grid={name === 'widgets'}/> :
        <Icon className="art-symbol" strokeWidth={1.2}/>}
  </span>;
});
