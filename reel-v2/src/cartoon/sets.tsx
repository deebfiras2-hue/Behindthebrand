// CARTOON mode: backgrounds. Drawn larger than the frame (-300..1380 x -300..2220) so the camera can move. Floor line at y = FLOOR.
import React from 'react';
import {rand} from '../lib/anim';
import {INK} from './rig';

export const FLOOR = 1090;
const S = {stroke: INK, strokeWidth: 7, strokeLinejoin: 'round' as const};
const Full: React.FC<{fill: string}> = ({fill}) => <rect x={-400} y={-400} width={1880} height={2720} fill={fill} />;
const Floor: React.FC<{fill: string; line?: string; y?: number}> = ({fill, line = 'rgba(23,19,15,0.16)', y = FLOOR}) => (
  <g><rect x={-400} y={y} width={1880} height={1300} fill={fill} />{[90, 210, 370, 580].map((d) => <path key={d} d={`M-400 ${y + d} H1480`} stroke={line} strokeWidth={6} />)}<path d={`M-400 ${y} H1480`} stroke={INK} strokeWidth={8} /></g>
);

export const SETS: Record<string, React.FC<{t: number}>> = {
  livingroom: () => (
    <g><Full fill="#F7CF9A" />{Array.from({length: 12}, (_, i) => <rect key={i} x={-380 + i * 160} y={-400} width={70} height={1500} fill="#F3C388" opacity={0.6} />)}
      <g {...S}><rect x={610} y={560} width={250} height={290} rx={8} fill="#34508A" /><path d="M735 560 V850 M610 705 H860" fill="none" strokeWidth={9} /><rect x={592} y={846} width={286} height={26} rx={6} fill="#fff" /></g><circle cx={800} cy={625} r={26} fill="#FFF1B8" />
      <g {...S}><path d="M596 545 H874" strokeWidth={14} /><path d="M604 552 C650 640 640 760 596 850 L560 850 V552 Z M866 552 C820 640 830 760 874 850 L910 850 V552 Z" fill="#D9604A" /></g>
      <g {...S}><rect x={-60} y={770} width={210} height={330} fill="#A9714A" />{[0, 1, 2].map((r) => <g key={r}>{[0, 1, 2, 3, 4].map((i) => { const h = 58 + rand(i + r * 7) * 26; return <rect key={i} x={-46 + i * 36} y={862 + r * 102 - h} width={30} height={h} rx={3} fill={['#0E9F6E', '#C9302C', '#F5B82E', '#4C8FBF', '#9B6BC9'][(i * 2 + r) % 5]} strokeWidth={4} />; })}<path d={`M-60 ${864 + r * 102} H150`} /></g>)}</g>
      <path d="M-400 430 Q-100 520 160 440 T640 440 T1100 440 T1500 440" fill="none" stroke={INK} strokeWidth={5} />{Array.from({length: 15}, (_, i) => <g key={i}><circle cx={-330 + i * 122} cy={476 + Math.sin(i * 2.1) * 16} r={34} fill="#FFE59A" opacity={0.28} /><circle cx={-330 + i * 122} cy={476 + Math.sin(i * 2.1) * 16} r={13} fill={['#FFD75A', '#F5866B', '#8FD3B6'][i % 3]} stroke={INK} strokeWidth={4} /></g>)}
      <g {...S}><rect x={170} y={590} width={170} height={130} fill="#fff" /><path d="M184 706 L230 640 L262 680 L286 652 L326 706 Z" fill="#7FB58A" strokeWidth={5} /></g>
      <rect x={-400} y={FLOOR - 36} width={1880} height={36} fill="#fff" stroke={INK} strokeWidth={6} /><Floor fill="#C98B5A" />
      <ellipse cx={540} cy={1330} rx={520} ry={92} fill="#4C8FBF" {...S} /><ellipse cx={540} cy={1330} rx={440} ry={66} fill="none" stroke="#F3EEE4" strokeWidth={9} strokeDasharray="30 18" /></g>
  ),
  office: () => (
    <g><Full fill="#CFE0E3" /><g {...S}><rect x={60} y={300} width={960} height={560} fill="#9CCBE0" />{Array.from({length: 9}, (_, i) => { const h = 150 + rand(i + 2) * 260; return <rect key={i} x={70 + i * 105} y={856 - h} width={96} height={h} fill={i % 2 ? '#6FA3BC' : '#5C8FA9'} strokeWidth={5} />; })}
      <path d="M380 300 V860 M700 300 V860" fill="none" strokeWidth={12} /><rect x={36} y={854} width={1008} height={28} rx={6} fill="#fff" /></g><g {...S}><circle cx={960} cy={190} r={62} fill="#fff" /><path d="M960 190 V150 M960 190 L990 204" /></g><Floor fill="#7D8FA0" /><g {...S}><path d="M-40 1130 h110 l-14 -190 h-82 Z" fill="#fff" /><path d="M-22 940 C-30 850 60 850 52 940 Z" fill="#8FD3F4" /></g></g>
  ),
  street: ({t}) => (
    <g><Full fill="#9ED3EC" />{[0, 1, 2].map((i) => <g key={i} transform={`translate(${((i * 620 + t * 22) % 1800) - 380} ${330 + i * 95})`} fill="#fff" opacity={0.92}><ellipse rx={110} ry={38} /><circle cx={-40} cy={-26} r={42} /><circle cx={28} cy={-34} r={54} /></g>)}
      <g {...S}>{[[-300, 520, 300, '#E2A36B'], [10, 660, 250, '#D9786A'], [790, 620, 270, '#7FB0A0'], [1070, 480, 320, '#E2A36B']].map(([x, y, w, c], i) => <g key={i}><rect x={x as number} y={y as number} width={w as number} height={FLOOR - (y as number)} fill={c as string} />{Array.from({length: 6}, (_, k) => <rect key={k} x={(x as number) + 34 + (k % 2) * ((w as number) - 130)} y={(y as number) + 44 + Math.floor(k / 2) * 128} width={62} height={78} fill="#FFF0BF" strokeWidth={5} />)}</g>)}</g>
      <g {...S}>{[-60, 1130].map((x) => <g key={x}><rect x={x - 13} y={840} width={26} height={260} fill="#8B5A3A" /><circle cx={x - 60} cy={800} r={86} fill="#3E9B63" /><circle cx={x + 58} cy={790} r={80} fill="#3E9B63" /><circle cx={x} cy={720} r={98} fill="#4DB075" /></g>)}</g><Floor fill="#D8D0C0" />{Array.from({length: 7}, (_, i) => <rect key={i} x={-120 + i * 210} y={1640} width={120} height={300} fill="#F3EEE4" opacity={0.85} transform="skewX(-8) translate(230 0)" />)}<rect x={-400} y={1560} width={1880} height={900} fill="#6B675F" /><path d="M-400 1560 H1480" stroke={INK} strokeWidth={8} /></g>
  ),
  night: ({t}) => (
    <g><Full fill="#22305A" />{Array.from({length: 46}, (_, i) => <circle key={i} cx={-300 + rand(i) * 1680} cy={-200 + rand(i + 50) * 1100} r={3 + rand(i + 9) * 4} fill="#FFF1B8" opacity={0.5 + 0.5 * Math.sin(t * 2 + i)} />)}<circle cx={900} cy={250} r={70} fill="#FFF1B8" /></g>
  ),
  rays: ({t}) => <g><Full fill="#0E9F6E" /><g transform={`translate(540 900) rotate(${t * 7})`}>{Array.from({length: 14}, (_, i) => <path key={i} d="M0 0 L-150 -1900 L150 -1900 Z" fill="#17B57F" transform={`rotate(${(i * 360) / 14})`} />)}</g><ellipse cx={540} cy={1340} rx={480} ry={80} fill="#0B7F58" /></g>,
  red: ({t}) => <g><Full fill="#C9302C" /><g transform={`translate(540 900) rotate(${-t * 9})`}>{Array.from({length: 14}, (_, i) => <path key={i} d="M0 0 L-150 -1900 L150 -1900 Z" fill="#DB4A3F" transform={`rotate(${(i * 360) / 14})`} />)}</g></g>,
  studio: () => <g><Full fill="#F3EEE4" /><rect x={-400} y={FLOOR + 60} width={1880} height={1300} fill="#E4DAC6" /><ellipse cx={540} cy={1345} rx={470} ry={62} fill="#D3C7AE" /></g>,
  shop: () => (
    <g><Full fill="#F6E3C0" /><g {...S}>{[0, 1, 2].map((r) => <g key={r}>{Array.from({length: 11}, (_, i) => <rect key={i} x={-60 + i * 112} y={462 + r * 200 - rand(i + r * 11) * 36} width={76} height={108 + rand(i + r * 11) * 36} rx={8} fill={['#C9302C', '#0E9F6E', '#F5B82E', '#4C8FBF', '#9B6BC9'][Math.floor(rand(i * 3 + r) * 5)]} strokeWidth={5} />)}<rect x={-100} y={568 + r * 200} width={1280} height={24} fill="#A9714A" /></g>)}</g><Floor fill="#D9B48A" /></g>
  ),
  // night roof of a comic-book city
  rooftop: ({t}) => (
    <g><Full fill="#2C3566" />{Array.from({length: 40}, (_, i) => <circle key={i} cx={-300 + rand(i) * 1680} cy={-200 + rand(i + 50) * 900} r={3 + rand(i + 9) * 4} fill="#FFF1B8" opacity={0.5 + 0.5 * Math.sin(t * 2 + i)} />)}<circle cx={800} cy={640} r={150} fill="#FFF1B8" /><circle cx={755} cy={600} r={24} fill="#EEDC9A" /><circle cx={850} cy={690} r={34} fill="#EEDC9A" />
      <g {...S}>{Array.from({length: 10}, (_, i) => { const h = 200 + rand(i + 21) * 330; return <g key={i}><rect x={-330 + i * 175} y={FLOOR - h} width={160} height={h} fill={i % 2 ? '#1B2148' : '#232B5A'} strokeWidth={5} />{Array.from({length: 6}, (_, k) => rand(i * 9 + k) > 0.45 && <rect key={k} x={-304 + i * 175 + (k % 2) * 64} y={FLOOR - h + 34 + Math.floor(k / 2) * 66} width={34} height={38} fill="#F5B82E" strokeWidth={4} />)}</g>; })}
        <rect x={-400} y={FLOOR - 20} width={1880} height={70} fill="#8D7B8F" /><rect x={-400} y={FLOOR + 50} width={1880} height={1300} fill="#5B5272" />{Array.from({length: 12}, (_, i) => <path key={i} d={`M${-360 + rand(i) * 1700} ${FLOOR + 110 + rand(i + 30) * 700} h70`} stroke="#463E5C" strokeWidth={9} strokeLinecap="round" />)}</g></g>
  ),
  // cinema hall: curtain, bright screen, stage
  cinema: ({t}) => (
    <g><Full fill="#4A1E2C" /><g {...S}><rect x={110} y={330} width={860} height={640} rx={10} fill="#FFF6DC" /></g><path d="M540 330 L110 970 H970 Z" fill="#fff" opacity={0.35 + 0.08 * Math.sin(t * 12)} />
      <g {...S}>{[-1, 1].map((k) => <g key={k} transform={`translate(${540 + k * 540} 0) scale(${k} 1)`}><path d="M420 -400 V1090 H-70 C-110 800 -60 500 -130 -400 Z" fill="#A32432" /><path d="M20 -400 C10 300 30 800 10 1090 M150 -400 C140 300 160 800 140 1090 M280 -400 V1090" fill="none" stroke="#7C1824" strokeWidth={14} /></g>)}<path d="M-400 -400 H1480 V170 Q1320 280 1160 180 Q1005 280 850 180 Q695 280 540 180 Q385 280 230 180 Q75 280 -80 180 Q-240 280 -400 170 Z" fill="#C9302C" /></g><Floor fill="#6E3346" /></g>
  ),
  factory: ({t}) => (
    <g><Full fill="#B9C4C9" /><g {...S} fill="#93A2A9">{[0, 1, 2].map((i) => <rect key={i} x={60 + i * 340} y={420} width={260} height={210} fill="#DCEBF0" />)}<path d="M-200 760 H700 V1090" fill="none" strokeWidth={44} /><path d="M-200 760 H700 V1090" fill="none" stroke="#6E8088" strokeWidth={30} /></g><g transform={`translate(880 830) rotate(${t * 60})`} {...S} fill="#F5B82E">{[0, 45, 90, 135].map((a) => <rect key={a} x={-22} y={-120} width={44} height={240} transform={`rotate(${a})`} />)}<circle r={86} /><circle r={30} fill="#B9C4C9" /></g><Floor fill="#8A8F92" /></g>
  ),
};

/** foreground pieces close to the lens (blurred, move more than the scene): they give depth and fill the bottom of the frame */
export const FRONT: Record<string, React.FC<{t: number}>> = {
  livingroom: ({t}) => (
    <g><g {...S}><path d="M60 1960 L130 1730 H950 L1020 1960 Z" fill="#8B5A3A" /><path d="M96 1730 H984" stroke="#A9714A" strokeWidth={34} /><path d="M80 1712 H1000 M80 1748 H1000" strokeWidth={6} />
      <path d="M190 1706 l14 -84 h120 l14 84 Z" fill="#C9302C" /><g fill="#FFF3CF" strokeWidth={5}>{[214, 246, 282, 314].map((x, i) => <circle key={x} cx={x} cy={1616 - (i % 2) * 12} r={24} />)}</g>
      <rect x={640} y={1676} width={170} height={34} rx={14} fill="#2B2A2E" /><circle cx={668} cy={1692} r={7} fill="#C9302C" strokeWidth={3} /></g>
      <path d={`M1120 2000 C${1000 + Math.sin(t) * 6} 1820 980 1660 ${1030 + Math.sin(t) * 8} 1560 C1090 1640 1120 1760 1130 1800 Z`} fill="#2F8F5B" {...S} /></g>
  ),
  cinema: () => <g {...S} fill="#8E2230">{[0, 1, 2, 3].map((i) => <g key={i} transform={`translate(${60 + i * 320} 0)`}><path d="M-140 2100 V1790 Q-140 1700 -50 1700 H50 Q140 1700 140 1790 V2100 Z" /><path d="M-96 2100 V1810 Q-96 1750 -40 1750 H40 Q96 1750 96 1810 V2100" fill="#A93443" strokeWidth={5} /></g>)}</g>,
  office: () => <g {...S}><path d="M-60 1960 V1760 H330 V1960 Z" fill="#F3EEE4" />{[0, 1, 2, 3].map((i) => <path key={i} d={`M-30 ${1800 + i * 44} H${280 - i * 30}`} stroke="#C9C2B4" strokeWidth={13} />)}<path d="M820 1960 l-16 -190 h170 l-16 190 Z" fill="#0E9F6E" /><path d="M836 1768 q20 -60 -4 -110 M900 1768 q24 -60 0 -120" fill="none" stroke="#fff" strokeWidth={12} opacity={0.6} /></g>,
};
