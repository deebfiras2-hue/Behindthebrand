// CARTOON mode: props (things people hold, sit on, look at). Origin = centre bottom unless noted. t = scene time, a = seconds since the prop appeared.
import React from 'react';
import {clamp, ease, lerp, rand} from '../lib/anim';
import {M, SANS, SERIF, SERIF_IT, measure} from '../magazine/brand';
import {INK} from './rig';

export type PropArgs = {t: number; a: number; text?: string; sub?: string; color?: string; w?: number; h?: number; p?: number; n?: number; state?: string};
const S = {stroke: INK, strokeWidth: 7, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const};
const Txt: React.FC<{x?: number; y: number; size: number; fill?: string; font?: string; children: React.ReactNode; max?: number; plain?: boolean}> = ({x = 0, y, size, fill = INK, font = SANS, children, max, plain}) => {
  const str = React.Children.toArray(children).join('');
  const sz = max ? Math.min(size, (max / Math.max(1, measure(str, 100, font))) * 100) : size;
  return <text x={x} y={y} textAnchor="middle" fontFamily={font} fontWeight={700} fontSize={sz} fill={fill} stroke={plain ? 'none' : undefined}>{str}</text>;
};
const Dollar: React.FC<{r: number}> = ({r}) => <g><circle r={r} fill="#F7C53B" {...S} strokeWidth={r * 0.16} /><circle r={r * 0.72} fill="none" stroke="#C98A12" strokeWidth={r * 0.09} /><text y={r * 0.42} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={r * 1.2} fill="#8A5A08">$</text></g>;
const heart = 'M0 30 C-70 -14 -46 -62 -16 -50 C-6 -46 0 -36 0 -30 C0 -36 6 -46 16 -50 C46 -62 70 -14 0 30 Z';

export const PROPS: Record<string, React.FC<PropArgs>> = {
  sofa: ({color = '#C4573A', w = 760}) => (
    <g {...S} fill={color}>
      <rect x={-w / 2 + 40} y={-330} width={w - 80} height={250} rx={46} /><path d={`M0 -318 V-140`} fill="none" strokeWidth={5} opacity={0.4} />
      <rect x={-w / 2 + 60} y={-150} width={w - 120} height={100} rx={26} fill="#D96F4E" /><path d="M0 -146 V-56" fill="none" strokeWidth={5} />
      <g transform={`translate(${w * 0.29} -196) rotate(12)`}><rect x={-62} y={-62} width={124} height={124} rx={26} fill="#F5B82E" /><path d="M-34 -10 H34 M-34 14 H34" stroke="#fff" strokeWidth={9} /></g>
      <rect x={-w / 2} y={-226} width={104} height={196} rx={44} /><rect x={w / 2 - 104} y={-226} width={104} height={196} rx={44} />
      <path d={`M${-w / 2 + 40} -30 v26 M${w / 2 - 40} -30 v26`} strokeWidth={18} />
    </g>
  ),
  tv: ({t, text, sub, state = 'play', w = 380}) => {
    const h = w * 0.6, bg = state === 'lock' ? '#1B1A1E' : state === 'ad' ? '#F5B82E' : '#C9302C', fl = 0.92 + 0.08 * Math.sin(t * 13) * Math.sin(t * 7);
    return (
      <g {...S}>
        <rect x={-w * 0.42} y={-84} width={w * 0.84} height={84} rx={10} fill="#8B5A3A" /><path d="M-30 -84 v-26 h60 v26 Z" fill="#3A3833" />
        <g transform={`translate(0 ${-110 - h})`}>
          <rect x={-w / 2} y={0} width={w} height={h} rx={18} fill="#2B2A2E" /><rect x={-w / 2 + 16} y={16} width={w - 32} height={h - 32} rx={8} fill={bg} opacity={fl} strokeWidth={4} />
          {state === 'lock' && <g transform={`translate(0 ${h * 0.4})`}><path d="M-22 -8 v-18 a22 22 0 0 1 44 0 v18" fill="none" stroke="#F3EEE4" strokeWidth={10} /><rect x={-34} y={-8} width={68} height={52} rx={9} fill="#F5B82E" strokeWidth={5} /><circle cy={15} r={7} fill={INK} stroke="none" /></g>}
          {state === 'play' && <path d={`M-22 ${h * 0.24} L34 ${h * 0.24 + 32} L-22 ${h * 0.24 + 64} Z`} fill="#fff" strokeWidth={5} />}
          {state === 'ad' && <g transform={`translate(${Math.sin(t * 6) * 8} ${h * 0.55}) rotate(${Math.sin(t * 5) * 5})`}><Txt y={14} size={w * 0.3}>AD</Txt></g>}
          {text && <Txt y={h - 38} size={w * 0.1} max={w - 60} fill={state === 'ad' ? INK : '#fff'}>{text}</Txt>}
          {sub && <Txt y={h - 14} size={24} fill="#fff">{sub}</Txt>}
        </g>
      </g>
    );
  },
  popcorn: ({t}) => (
    <g transform="translate(0 34)">
      <g fill="#FFF3CF" {...S} strokeWidth={5}>{[[-34, -86, 20], [0, -98, 22], [34, -86, 20], [-16, -78, 20], [18, -76, 20]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y + Math.sin(t * 8 + i * 2) * 1.5} r={r} />)}</g>
      <path d="M-54 -78 L-38 20 H38 L54 -78 Z" fill="#fff" {...S} /><path d="M-36 -76 L-27 18 H-9 L-13 -76 Z M12 -76 L9 18 H27 L35 -76 Z" fill="#C9302C" />
      <path d="M-54 -78 L-38 20 H38 L54 -78 Z" fill="none" {...S} />
    </g>
  ),
  // popcorn flying out: put it where the bucket was
  popcornBurst: ({a, n = 22}) => <g fill="#FFF3CF" {...S} strokeWidth={5}>{Array.from({length: n}, (_, i) => { const vx = (rand(i + 1) - 0.5) * 1100, vy = -700 - rand(i + 9) * 700; const y = vy * a + 1500 * a * a; return y > 900 ? null : <circle key={i} cx={vx * a} cy={y} r={15 + rand(i) * 9} />; })}</g>,
  phone: ({state, text}) => <g transform="rotate(-6)"><rect x={-34} y={-64} width={68} height={122} rx={13} fill="#2B2A2E" {...S} strokeWidth={6} /><rect x={-26} y={-54} width={52} height={96} rx={5} fill={state === 'red' ? '#C9302C' : '#BFE6F7'} /><Txt y={6} size={36} fill="#fff">{text ?? '♥'}</Txt></g>,
  // the bill: unrolls downwards from the top edge. origin = top centre. p 0..1 or by time
  bill: ({a, text = 'BILL', sub = '$7.99', w = 300, h = 560, color}) => {
    const k = ease.out(clamp(a / 0.55)), H = lerp(90, h, k), wob = Math.sin(a * 9) * 10 * Math.exp(-a * 2.2), z = Array.from({length: 12}, (_, i) => `L${w / 2 - (i + 0.5) * (w / 12)} ${H + (i % 2 ? 0 : 16)}`).join(' ');
    return (
      <g transform={`rotate(${wob * 0.4})`}>
        <path d={`M${-w / 2} 0 H${w / 2} L${w / 2} ${H} ${z} L${-w / 2} ${H} Z`} fill="#fff" {...S} />
        <clipPath id={`bl${Math.round(w + h)}`}><rect x={-w / 2} y={0} width={w} height={H} /></clipPath>
        <g clipPath={`url(#bl${Math.round(w + h)})`}>
          <rect x={-w / 2 + 4} y={4} width={w - 8} height={78} fill={color ?? '#C9302C'} /><Txt y={62} size={54} fill="#fff" max={w - 40}>{text}</Txt>
          {Array.from({length: Math.max(0, Math.floor((h - 280) / 44))}, (_, i) => <path key={i} d={`M${-w / 2 + 30} ${124 + i * 44} H${lerp(-20, w * 0.18, rand(i + 3))} M${w / 2 - 74} ${124 + i * 44} H${w / 2 - 30}`} stroke="#C9C2B4" strokeWidth={11} strokeLinecap="round" />)}
          <path d={`M${-w / 2 + 24} ${h - 150} H${w / 2 - 24}`} stroke={INK} strokeWidth={5} strokeDasharray="12 10" />
          <Txt y={h - 52} size={104} font={SERIF} max={w - 50} fill="#C9302C">{sub}</Txt>
        </g>
        <rect x={-w / 2 - 16} y={-20} width={w + 32} height={36} rx={18} fill="#3A3833" {...S} />
      </g>
    );
  },
  // hand-held placard, origin = hands
  placard: ({text = '', sub, color = '#fff', w = 330, h = 200}) => (
    <g><rect x={-9} y={-20} width={18} height={150} rx={6} fill="#B98552" {...S} strokeWidth={6} /><g transform={`translate(0 ${-h})`}><rect x={-w / 2} y={0} width={w} height={h} rx={16} fill={color} {...S} /><Txt y={sub ? h * 0.56 : h * 0.64} size={h * 0.5} font={SERIF} max={w - 44} fill={color === '#fff' ? '#C9302C' : '#fff'}>{text}</Txt>{sub && <Txt y={h * 0.83} size={h * 0.21} max={w - 40} fill={color === '#fff' ? INK : '#fff'}>{sub}</Txt>}</g></g>
  ),
  coin: ({t, w = 90, state}) => <g transform={`translate(0 ${-w / 2}) scale(${state === 'still' ? 1 : Math.cos(t * 5) * 0.35 + 0.65} 1)`}><Dollar r={w / 2} /></g>,
  coinRain: ({a, n = 34, w = 1000}) => <g>{Array.from({length: n}, (_, i) => { const d = rand(i + 5) * 2.6, k = a - d; if (k < 0) return null; const y = k * (760 + rand(i) * 320); return y > 1750 ? null : <g key={i} transform={`translate(${(rand(i + 40) - 0.5) * w} ${y}) rotate(${k * 200 * (rand(i) - 0.5)}) scale(${0.35 + 0.65 * Math.abs(Math.cos(k * 6 + i))} 1)`}><Dollar r={26 + rand(i + 8) * 16} /></g>; })}</g>,
  hearts: ({a, n = 12, w = 760, h = 640, state}) => <g>{Array.from({length: n}, (_, i) => {
    const T = 2.2, k = ((a + rand(i + 2) * T) % T) / T, x = (rand(i + 11) - 0.5) * w + Math.sin(k * 6 + i) * 24, broken = state === 'break';
    const y = broken ? -h * rand(i + 6) + a * a * 1500 : -h * k; if (broken && y > 700) return null;
    return <g key={i} transform={`translate(${x} ${y}) scale(${(0.7 + rand(i) * 0.7) * (broken ? 1 : Math.sin(k * Math.PI))}) rotate(${broken ? a * 260 * (rand(i) - 0.5) : (rand(i) - 0.5) * 30})`}><path d={heart} fill={broken ? '#8D8A86' : '#E8484A'} {...S} strokeWidth={6} />{broken && <path d="M0 -34 L-10 -14 L8 -4 L-4 22" fill="none" {...S} strokeWidth={6} />}</g>;
  })}</g>,
  confetti: ({a, n = 60, w = 1080}) => <g>{Array.from({length: n}, (_, i) => { const vx = (rand(i + 1) - 0.5) * w * 1.3, y = -(500 + rand(i + 7) * 900) * a + 900 * a * a; return y > 900 ? null : <rect key={i} x={-11} y={-7} width={22} height={14} rx={3} fill={['#0E9F6E', '#F5B82E', '#C9302C', '#4C8FBF', '#F3EEE4'][i % 5]} transform={`translate(${vx * Math.min(1, a * 1.3)} ${y}) rotate(${a * 500 * (rand(i) - 0.5)}) scale(1 ${Math.cos(a * 9 + i)})`} />; })}</g>,
  // apartment block behind up to 4 "window" props (x 290 / 790, y 760 / 1270)
  building: ({color = '#7A4E48'}) => <g {...S}><rect x={-530} y={-1130} width={1060} height={2200} fill={color} />{Array.from({length: 34}, (_, i) => <path key={i} d={`M${-500 + rand(i) * 960} ${-1080 + rand(i + 60) * 2000} h46`} stroke="#5E3A36" strokeWidth={9} />)}{[[-250, -640], [250, -640], [-250, -150], [250, -150], [-250, 340], [250, 340]].map(([x, y], i) => <g key={i}><rect x={x - 190} y={y - 390} width={380} height={390} fill="#2E3350" strokeWidth={9} /><path d={`M${x} ${y - 390} v390 M${x - 190} ${y - 195} h380`} strokeWidth={7} /><path d={`M${x - 150} ${y - 230} l70 -110 M${x - 110} ${y - 220} l50 -80`} stroke="#4B527A" strokeWidth={12} /><rect x={x - 208} y={y - 6} width={416} height={26} rx={6} fill="#CFC5B4" /></g>)}<rect x={-560} y={-1160} width={1120} height={46} rx={8} fill="#5E3A36" /></g>,
  table: ({w = 420}) => <g {...S} fill="#8B5A3A"><path d={`M${-w / 2 + 40} -150 V0 M${w / 2 - 40} -150 V0`} strokeWidth={20} /><rect x={-w / 2} y={-172} width={w} height={34} rx={10} fill="#A9714A" /></g>,
  desk: ({w = 760}) => <g {...S}><rect x={-w / 2 + 20} y={-200} width={w - 40} height={200} fill="#8B5A3A" /><rect x={-w / 2} y={-228} width={w} height={40} rx={10} fill="#A9714A" /></g>,
  laptop: ({color = '#C9C2B4'}) => <g {...S}><path d="M-88 -126 H88 L98 0 H-98 Z" fill={color} /><circle cy={-62} r={13} fill={INK} stroke="none" /></g>,
  chart: ({a, state: st = 'down', w = 440, h = 300, text}) => {
    const crash = st === 'crash', state = crash ? 'down' : st, k = clamp(a / (crash ? 0.6 : 0.9)), up = state === 'up', pts = (up ? [0.85, 0.72, 0.76, 0.5, 0.42, 0.1] : [0.15, 0.24, 0.18, 0.5, 0.62, 0.9]).map((y, i) => [-w / 2 + 40 + (i * (w - 80)) / 5, 30 + y * (h - 60)] as const);
    const L = 1500, c = up ? M.green : '#C9302C', e = pts[5];
    return <g transform={`translate(0 ${-h})`}><rect x={-w / 2} y={0} width={w} height={h} rx={16} fill="#fff" {...S} />{[0.25, 0.5, 0.75].map((g) => <path key={g} d={`M${-w / 2 + 24} ${h * g} H${w / 2 - 24}`} stroke="#E4DED1" strokeWidth={5} />)}
      <path d={'M' + pts.map((p) => p.join(' ')).join(' L')} fill="none" stroke={c} strokeWidth={17} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={L} strokeDashoffset={L * (1 - k * 0.45 - (k >= 1 ? 0.55 : 0))} />
      {crash && k >= 1 && <path d={`M${e[0]} ${e[1] - 4} V${e[1] + ease.in(clamp((a - 0.6) / 0.35)) * 1500}`} stroke={c} strokeWidth={17} />}
      {crash && a > 0.7 && <path d={`M${e[0] - 46} ${h + 2} l16 -26 l14 14 l16 -30 l16 28 l18 -12 l12 26 Z`} fill={INK} />}
      {!crash && k > 0.95 && <path d={up ? 'M-34 6 L4 -14 L8 30' : 'M-36 4 L4 14 L8 -30'} transform={`translate(${e[0]} ${e[1]})`} fill="none" stroke={c} strokeWidth={17} strokeLinecap="round" strokeLinejoin="round" />}
      {text && <Txt y={h - 24} size={40} max={w - 60}>{text}</Txt>}</g>;
  },
  // tweet / quote card; origin = centre
  tweet: ({text = '', sub, w = 860}) => { const ls = text.split('\n'), size = Math.min(96, ...ls.map((l) => ((w - 100) / measure(l, 100, SERIF_IT)) * 100)), h = 96 + ls.length * size * 1.1 + 34; return (
    <g transform={`translate(0 ${-h / 2})`}><path d={`M${-w / 2 + 34} 0 H${w / 2 - 34} Q${w / 2} 0 ${w / 2} 34 V${h - 34} Q${w / 2} ${h} ${w / 2 - 34} ${h} H60 L10 ${h + 50} L0 ${h} H${-w / 2 + 34} Q${-w / 2} ${h} ${-w / 2} ${h - 34} V34 Q${-w / 2} 0 ${-w / 2 + 34} 0 Z`} fill="#fff" {...S} />
      <circle cx={-w / 2 + 64} cy={56} r={25} fill="#C9302C" {...S} strokeWidth={5} /><text x={-w / 2 + 106} y={70} fontFamily={SANS} fontWeight={700} fontSize={42} fill={M.gray}>{sub}</text>
      {ls.map((l, i) => <text key={i} x={0} y={96 + size * 0.95 + i * size * 1.1} textAnchor="middle" fontFamily={SERIF_IT} fontWeight={700} fontSize={size} fill={INK}>{l}</text>)}</g>); },
  bubble: ({text = '', w = 300, color = '#fff'}) => <g><path d={`M${-w / 2} -110 Q${-w / 2} -150 ${-w / 2 + 40} -150 H${w / 2 - 40} Q${w / 2} -150 ${w / 2} -110 V-40 Q${w / 2} 0 ${w / 2 - 40} 0 H20 L-26 44 L-22 0 H${-w / 2 + 40} Q${-w / 2} 0 ${-w / 2} -40 Z`} fill={color} {...S} /><Txt y={-46} size={86} max={w - 50}>{text}</Txt></g>,
  // the cat: recurring silent commentator. states: sit judge left right shock sleep cool happy
  cat: ({t, a, state = 'sit', color}) => {
    const F = '#4A4858', D = '#35333F', shock = state === 'shock', sleep = state === 'sleep', br = Math.sin(t * 2.4) * 2, bl = (t + 1.3) % 3.1 < 0.12 && !shock, lx = state === 'left' ? -9 : state === 'right' ? 9 : 0, lid = state === 'judge' ? 0.5 : 0.08, tail = Math.sin(t * (shock ? 30 : 2.6)) * (shock ? 4 : 16);
    if (sleep) return <g {...S} fill={F}><path d={`M-118 0 C-140 ${-84 - br} -40 ${-128 - br} 30 ${-112 - br} C118 ${-96 - br} 132 0 104 0 Z`} /><path d="M100 -12 C60 22 -50 20 -92 -8" fill="none" stroke={INK} strokeWidth={34} /><path d="M100 -12 C60 22 -50 20 -92 -8" fill="none" stroke={D} strokeWidth={21} /><path d="M-124 -44 L-118 -96 L-86 -76 H-52 L-22 -98 L-16 -44 C-16 -4 -124 -4 -124 -44 Z" /><path d="M-102 -44 q10 9 20 0 M-60 -44 q10 9 20 0" fill="none" strokeWidth={6} /><path d="M-75 -30 h9" strokeWidth={8} stroke="#E88D8D" />{[0, 1, 2].map((i) => { const k = (t * 0.5 + i / 3) % 1; return <text key={i} x={-10 + k * 60} y={-110 - k * 90} fontFamily={SANS} fontWeight={700} fontSize={26 + k * 26} fill={INK} stroke="none" opacity={1 - k}>z</text>; })}</g>;
    const up = shock ? -26 * Math.exp(-((a % 9) * 4)) : 0;
    return (
      <g {...S} fill={F} transform={`translate(0 ${up}) scale(${shock ? 0.94 : 1} ${shock ? 1.1 : 1})`}>
        {color && <path d={`M-40 -112 C-84 -80 ${-104 + tail * 0.4} -40 ${-112 + tail * 0.6} 4 Q-60 -14 0 6 Q60 -14 ${112 + tail * 0.6} 4 C${104 + tail * 0.4} -40 84 -80 40 -112 Z`} fill={color} />}
        <path d={shock ? `M52 -22 C120 -30 ${104 + tail} -120 ${112 + tail} -190` : `M50 -20 C124 -16 ${112 + tail} -78 ${96 + tail} -118`} fill="none" strokeWidth={shock ? 50 : 34} /><path d={shock ? `M52 -22 C120 -30 ${104 + tail} -120 ${112 + tail} -190` : `M50 -20 C124 -16 ${112 + tail} -78 ${96 + tail} -118`} fill="none" stroke={D} strokeWidth={shock ? 37 : 21} strokeDasharray={shock ? '10 5' : undefined} />
        <path d={`M-58 0 C-72 -70 -46 ${-124 - br} 0 ${-124 - br} C46 ${-124 - br} 72 -70 58 0 Z`} /><path d="M-26 -6 C-34 -54 -18 -88 0 -88 C18 -88 34 -54 26 -6 Z" fill="#F3EEE4" stroke="none" /><path d="M-30 0 v-30 M30 0 v-30 M-8 0 v-22 M8 0 v-22" fill="none" strokeWidth={5} />
        <g transform={`translate(0 ${-162 - br}) rotate(${state === 'judge' ? 0 : Math.sin(t * 1.4) * 3})`}>
          <path d="M-74 -8 L-78 -86 L-34 -58 H34 L78 -86 L74 -8 C74 62 -74 62 -74 -8 Z" /><path d="M-64 -44 L-66 -66 L-48 -54 Z M64 -44 L66 -66 L48 -54 Z" fill="#E88D8D" strokeWidth={4} /><path d="M-12 -56 v18 M0 -58 v24 M12 -56 v18" fill="none" stroke={D} strokeWidth={7} />
          {state === 'cool' ? <path d="M-70 -20 H70 L62 14 Q36 26 10 8 L0 -6 L-10 8 Q-36 26 -62 14 Z" fill={INK} /> : state === 'happy' ? <path d="M-46 0 q14 -18 28 0 M18 0 q14 -18 28 0" fill="none" /> : bl ? <path d="M-48 -4 h30 M18 -4 h30" fill="none" /> : [-32, 32].map((x) => <g key={x}><circle cx={x} cy={-4} r={shock ? 27 : 21} fill="#D9F06B" strokeWidth={5} /><ellipse cx={x + lx} cy={-4} rx={shock ? 4 : state === 'sit' ? 10 : 7} ry={shock ? 8 : 14} fill={INK} stroke="none" />{lid > 0.1 && <path d={`M${x - 22} -4 A21 21 0 0 1 ${x + 22} -4 Z`} fill={F} strokeWidth={5} />}</g>)}
          <path d="M-7 20 h14 l-7 8 Z" fill="#E88D8D" strokeWidth={4} />{shock ? <ellipse cx={0} cy={40} rx={11} ry={13} fill="#6E1420" strokeWidth={5} /> : <path d={state === 'judge' ? 'M-13 38 h26' : 'M-14 32 q7 9 14 0 q7 9 14 0'} fill="none" strokeWidth={5} />}
          <path d="M-58 22 l-38 -5 M-58 31 l-36 6 M58 22 l38 -5 M58 31 l36 6" fill="none" strokeWidth={4} />
        </g>
        <path d={`M-42 ${-116 - br} Q0 ${-94 - br} 42 ${-116 - br}`} fill="none" stroke={M.green} strokeWidth={13} /><path d={`M-10 ${-104 - br} h20 v20 l-10 9 l-10 -9 Z`} fill={M.green} strokeWidth={5} />
      </g>
    );
  },
  emote: ({t, state = 'anger'}) => state === 'question' ? <text textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={150} fill="#fff" stroke={INK} strokeWidth={14} paintOrder="stroke" transform={`rotate(${Math.sin(t * 5) * 8})`}>?</text>
    : state === 'dots' ? <g {...S} strokeWidth={6} fill="#fff"><rect x={-86} y={-104} width={172} height={84} rx={42} />{[0, 1, 2].map((i) => <circle key={i} cx={-42 + i * 42} cy={-62} r={11} fill={INK} stroke="none" opacity={(t * 2.2) % 4 > i ? 1 : 0.12} />)}</g>
    : <g fill="none" stroke="#C9302C" strokeWidth={15} strokeLinecap="round" transform={`scale(${1 + Math.sin(t * 14) * 0.08})`}><path d="M-12 -44 Q-12 -12 -44 -12 M12 -44 Q12 -12 44 -12 M-12 44 Q-12 12 -44 12 M12 44 Q12 12 44 12" /></g>,
  crown: () => <g><path d="M-62 0 L-74 -70 L-34 -38 L0 -86 L34 -38 L74 -70 L62 0 Z" fill="#F7C53B" {...S} /><circle cx={0} cy={-20} r={9} fill="#C9302C" {...S} strokeWidth={4} /></g>,
  doors: ({a, text = '', w = 520, color = '#C9302C'}) => { const k = ease.out(clamp((a - 0.1) / 0.5)) * 0.8; return (
    <g {...S}><rect x={-w / 2} y={-780} width={w} height={780} fill="#EFE3CF" /><rect x={-w / 2 + 50} y={-560} width={w - 100} height={560} fill="#FFE9A8" />
      <g transform={`translate(${-w / 2 + 50} 0) scale(${1 - k} 1)`}><rect width={(w - 100) / 2} height={560} y={-560} fill="#8FC3D9" /></g><g transform={`translate(${w / 2 - 50} 0) scale(${-(1 - k)} 1)`}><rect width={(w - 100) / 2} height={560} y={-560} fill="#8FC3D9" /></g>
      <rect x={-w / 2 - 26} y={-790} width={w + 52} height={170} rx={16} fill={color} /><Txt y={-672} size={110} fill="#fff" max={w - 40}>{text}</Txt></g>); },
  plant: ({t}) => <g {...S}><path d={`M0 -90 C-20 -170 -90 -190 -110 -260 C-40 -260 -10 -210 0 -150 C-10 -230 ${Math.sin(t) * 4} -300 10 -330 C50 -270 30 -200 6 -150 C30 -210 70 -230 116 -226 C100 -160 40 -140 0 -90 Z`} fill="#2F8F5B" /><path d="M-54 -96 H54 L42 0 H-42 Z" fill="#E8B27A" /></g>,
  lamp: ({color = '#F5B82E'}) => <g {...S}><circle cx={0} cy={-470} r={210} fill="#FFE59A" opacity={0.22} stroke="none" /><path d="M0 -420 V-10" strokeWidth={14} /><path d="M-60 0 H60" strokeWidth={20} /><path d="M-52 -520 H52 L92 -400 H-92 Z" fill={color} /></g>,
  box: ({text, color = '#D9A066', w = 220}) => <g {...S}><rect x={-w / 2} y={-w * 0.8} width={w} height={w * 0.8} rx={6} fill={color} /><path d={`M0 ${-w * 0.8} v${w * 0.28}`} />{text && <Txt y={-w * 0.2} size={54} max={w - 30}>{text}</Txt>}</g>,
  product: ({text, color = M.green, w = 200}) => <g {...S}><path d={`M${-w / 2} ${-w * 0.95} H${w / 2} L${w / 2 - 12} 0 H${-w / 2 + 12} Z`} fill={color} /><path d={`M${-w * 0.22} ${-w * 0.95} c0 -70 ${w * 0.44} -70 ${w * 0.44} 0`} fill="none" />{text && <Txt y={-w * 0.36} size={64} max={w - 40} fill="#fff">{text}</Txt>}</g>,
  coffee: ({t}) => <g {...S}><path d={`M-14 -150 q${10 + Math.sin(t * 3) * 6} -22 0 -44 M16 -150 q${10 + Math.sin(t * 3 + 1) * 6} -22 0 -44`} fill="none" stroke="#fff" strokeWidth={9} opacity={0.8} /><path d="M-50 -124 H50 L38 0 H-38 Z" fill="#fff" /><rect x={-56} y={-142} width={112} height={26} rx={9} fill="#6B3A1E" /><path d="M-46 -86 H46 L42 -36 H-42 Z" fill={M.green} /></g>,
  moneybag: () => <g {...S}><path d="M-40 -150 C-130 -100 -120 0 -60 0 H60 C120 0 130 -100 40 -150 Z" fill="#C9A15A" /><path d="M-46 -190 L-34 -150 H34 L46 -190 C20 -176 -20 -176 -46 -190 Z" fill="#C9A15A" /><Txt y={-44} size={92} font={SERIF}>$</Txt></g>,
  exclaim: ({text = '!'}) => <Txt y={0} size={210} font={SERIF} fill="#C9302C">{text}</Txt>,
  // ---- comic / cinema props (Marvel reel, 2026-12-23)
  // giant cheque, origin = centre. text = amount, sub = payee
  check: ({text = '$4,000,000,000', sub = 'Marvel', w = 420}) => { const h = w * 0.46; return <g transform={`translate(0 ${-h / 2})`}><rect x={-w / 2} width={w} height={h} rx={10} fill="#E3F3E4" {...S} /><rect x={-w / 2 + 12} y={12} width={w - 24} height={h - 24} rx={5} fill="none" stroke={M.green} strokeWidth={4} /><text x={-w / 2 + 28} y={h * 0.27} fontFamily={SANS} fontWeight={700} fontSize={h * 0.17} fill={INK}>{'PAY TO: ' + sub.toUpperCase()}</text><Txt plain y={h * 0.64} size={h * 0.34} font={SERIF} max={w - 60} fill="#0B7F58">{text}</Txt><path d={`M${w * 0.08} ${h * 0.84} q14 -22 24 0 t24 -4 t24 2 t30 -6 M${-w / 2 + 28} ${h * 0.86} H${-w * 0.1}`} fill="none" stroke={INK} strokeWidth={5} strokeLinecap="round" /></g>; },
  // open cardboard crate, origin = bottom centre. Actors behind it (lower z) look as if they climb out
  crate: ({text, w = 380, h = 230, color = '#D9A066'}) => <g {...S}><path d={`M${-w / 2} ${-h} L${-w / 2 - 74} ${-h - 50} L${-w / 2 - 30} ${-h + 62} Z M${w / 2} ${-h} L${w / 2 + 74} ${-h - 50} L${w / 2 + 30} ${-h + 62} Z`} fill="#C08850" /><rect x={-w / 2} y={-h} width={w} height={h} rx={6} fill={color} /><path d={`M${-w / 2} ${-h + 30} H${w / 2}`} stroke="#B98552" strokeWidth={8} />{text && <Txt plain y={-h * 0.34} size={h * 0.42} max={w - 50}>{text}</Txt>}</g>,
  // a pile of n flat coins that grows in g seconds, origin = bottom centre
  coinStack: ({a, n = 37, w = 130, h = 11, p = 1.2}) => { const c = Math.max(1, Math.round(n * ease.out(clamp(a / p)))); return <g>{Array.from({length: c}, (_, i) => <g key={i} transform={`translate(${n > 3 ? Math.sin(i * 1.7) * 4 + Math.sin(a * 3) * i * 0.16 : 0} ${-i * h})`}><rect x={-w / 2} y={-h - 9} width={w} height={h + 9} rx={8} fill={i % 2 ? '#F7C53B' : '#E8AE22'} {...S} strokeWidth={4.5} /></g>)}<ellipse cx={n > 3 ? Math.sin((c - 1) * 1.7) * 4 + Math.sin(a * 3) * (c - 1) * 0.16 : 0} cy={-c * h - 5} rx={w / 2 - 3} ry={11} fill="#FFDF7A" {...S} strokeWidth={4.5} /></g>; },
  // open, empty wallet held in the hand
  wallet: () => <g transform="translate(0 -14)" {...S}><path d="M-74 -46 H74 V44 Q74 54 64 54 H-64 Q-74 54 -74 44 Z" fill="#6B3A1E" /><path d="M-74 -46 L-60 -66 H60 L74 -46 Z" fill="#3A1F12" /><path d="M-60 40 H60" stroke="#C49A6C" strokeWidth={4} strokeDasharray="10 8" /><rect x={36} y={-14} width={46} height={30} rx={9} fill="#8B5A3A" /></g>,
  // a moth fluttering up and away from (x, y)
  moth: ({a}) => { const f = Math.cos(a * 34) * 0.55 + 0.6; return <g transform={`translate(${Math.sin(a * 4) * 70 + a * 26} ${-a * 125}) rotate(${Math.sin(a * 5) * 18})`} {...S} strokeWidth={5}><g transform={`scale(${f} 1)`} fill="#D8CDB8"><path d="M0 0 C-20 -52 -76 -46 -66 -8 C-62 10 -20 12 0 4 Z M0 0 C20 -52 76 -46 66 -8 C62 10 20 12 0 4 Z" /><path d="M0 4 C-34 10 -46 40 -26 44 C-12 44 0 22 0 8 C0 22 12 44 26 44 C46 40 34 10 0 4 Z" fill="#B7A98F" /></g><ellipse rx={8} ry={25} cy={6} fill="#6B5B45" /><path d="M-3 -18 q-8 -16 -18 -18 M3 -18 q8 -16 18 -18" fill="none" /></g>; },
  // museum case with a film reel inside. state open|lock. text = whose films, sub = who has the rights. origin = bottom centre
  showcase: ({t, a, text = '', sub, w = 360, state = 'open'}) => { const lk = state === 'lock'; return <g {...S}><rect x={-w / 2 - 12} y={-190} width={w + 24} height={190} rx={8} fill="#7A3E5C" /><rect x={-w / 2} y={-560} width={w} height={372} fill="#FFF6DC" />
    <g transform={`translate(0 -372) rotate(${t * 40})`}><circle r={112} fill="#5F6C7B" />{[0, 1, 2, 3, 4].map((i) => <circle key={i} cx={Math.cos((i * Math.PI * 2) / 5) * 64} cy={Math.sin((i * Math.PI * 2) / 5) * 64} r={27} fill="#FFF6DC" strokeWidth={5} />)}<circle r={16} fill={INK} stroke="none" /></g>
    <rect x={-w / 2} y={-560} width={w} height={372} fill="#8FD3F4" opacity={0.26} /><path d={`M${-w / 2 + 34} -330 L${-w / 2 + 150} -530 M${-w / 2 + 34} -260 L${-w / 2 + 84} -346`} stroke="#fff" strokeWidth={13} opacity={0.75} /><rect x={-w / 2 - 16} y={-592} width={w + 32} height={40} rx={8} fill="#F5B82E" />
    <Txt plain y={-116} size={62} max={w - 30} fill="#fff">{text}</Txt>{lk && sub && <g transform={`rotate(-3)`}><rect x={-w / 2 + 16} y={-92} width={w - 32} height={76} rx={8} fill="#fff" strokeWidth={6} /><Txt plain y={-34} size={58} max={w - 60} fill="#C9302C">{sub}</Txt></g>}
    {lk && <g transform={`translate(0 -340) scale(${1.5 + Math.sin(a * 5) * 0.03})`}><path d="M-30 -8 v-26 a30 30 0 0 1 60 0 v26" fill="none" strokeWidth={26} /><path d="M-30 -8 v-26 a30 30 0 0 1 60 0 v26" fill="none" stroke="#C9C2B4" strokeWidth={13} /><rect x={-50} y={-10} width={100} height={80} rx={13} fill="#F5B82E" /><circle cy={22} r={11} fill={INK} stroke="none" /><path d="M0 26 v20" strokeWidth={9} /></g>}</g>; },
  // sea of popcorn: origin = top centre of the surface, move y with keys to flood the frame
  popcornSea: ({t, w = 1500}) => <g fill="#FFF3CF" {...S} strokeWidth={5}><rect x={-w / 2} y={36} width={w} height={1400} fill="#FBE7B2" stroke="none" />{Array.from({length: 130}, (_, i) => { const r = Math.floor(i / 26), x = -w / 2 + ((i % 26) + (r % 2) * 0.5) * (w / 25) + rand(i) * 18; return <g key={i} transform={`translate(${x} ${r * 74 + Math.sin(t * 5 + i * 1.3) * 7 + rand(i + 4) * 22})`}><circle cx={-18} r={25} /><circle cx={16} cy={-8} r={27} /><circle cx={2} cy={16} r={22} fill="#F7DC94" /></g>; })}</g>,
  // open comic book held in both hands
  comic: ({text = 'POW!'}) => <g transform="translate(0 -40)" {...S}><path d="M-110 -70 L0 -52 L110 -70 V60 L0 78 L-110 60 Z" fill="#F5B82E" /><path d="M0 -52 V78" /><path d="M56 -48 l10 20 l24 -6 l-10 22 l20 14 l-24 6 l0 24 l-20 -14 l-18 16 l-4 -24 l-22 -4 l18 -16 l-10 -20 l24 4 Z" fill="#C9302C" strokeWidth={5} /><text x={-55} y={14} textAnchor="middle" fontFamily={SANS} fontWeight={700} fontSize={36} fill={INK} stroke="none">{text}</text></g>,
  // card terminal: text on a red (state no) or green display
  terminal: ({t, text = 'DECLINED', state = 'no', w = 230}) => <g transform="translate(0 -60)" {...S}><rect x={-w * 0.3} y={-196} width={w * 0.6} height={64} rx={8} fill="#4C8FBF" /><rect x={-w / 2} y={-150} width={w} height={260} rx={20} fill="#3A3842" /><rect x={-w / 2 + 16} y={-132} width={w - 32} height={92} rx={8} fill={state === 'no' ? '#C9302C' : '#0E9F6E'} opacity={state === 'no' ? 0.8 + 0.2 * Math.sign(Math.sin(t * 13)) : 1} strokeWidth={5} /><Txt plain y={-72} size={52} max={w - 48} fill="#fff">{text}</Txt>{Array.from({length: 9}, (_, i) => <rect key={i} x={-w / 2 + 28 + (i % 3) * ((w - 56) / 3) + 4} y={-20 + Math.floor(i / 3) * 40} width={(w - 56) / 3 - 8} height={28} rx={6} fill="#F3EEE4" strokeWidth={4} />)}</g>,
  // striped popcorn stand counter, origin = bottom centre
  snackbar: ({t, w = 640, text = 'POPCORN'}) => <g {...S}><rect x={-w / 2} y={-300} width={w} height={300} fill="#fff" />{Array.from({length: 5}, (_, i) => <rect key={i} x={-w / 2 + (i * 2 + 0.5) * (w / 10)} y={-300} width={w / 10} height={300} fill="#C9302C" stroke="none" />)}<rect x={-w / 2} y={-300} width={w} height={300} fill="none" /><rect x={-w * 0.34} y={-206} width={w * 0.68} height={104} rx={14} fill="#F5B82E" /><Txt plain y={-130} size={76} max={w * 0.6}>{text}</Txt><rect x={-w / 2 - 22} y={-330} width={w + 44} height={42} rx={10} fill="#A9714A" />{[0, 1, 2].map((i) => <circle key={i} cx={-w / 2 + 40 + i * 9} cy={-340 - Math.abs(Math.sin(t * 6 + i)) * 10} r={11} fill="#FFF3CF" strokeWidth={4} />)}</g>,
};
