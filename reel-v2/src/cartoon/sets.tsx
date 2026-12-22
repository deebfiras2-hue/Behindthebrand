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
      <g {...S}><rect x={170} y={590} width={170} height={130} fill="#fff" /><path d="M184 706 L230 640 L262 680 L286 652 L326 706 Z" fill="#7FB58A" strokeWidth={5} /></g>
      <rect x={-400} y={FLOOR - 36} width={1880} height={36} fill="#fff" stroke={INK} strokeWidth={6} /><Floor fill="#C98B5A" />
      <ellipse cx={540} cy={1330} rx={520} ry={92} fill="#4C8FBF" {...S} /><ellipse cx={540} cy={1330} rx={440} ry={66} fill="none" stroke="#F3EEE4" strokeWidth={9} strokeDasharray="30 18" /></g>
  ),
  office: () => (
    <g><Full fill="#CFE0E3" /><g {...S}><rect x={60} y={300} width={960} height={560} fill="#9CCBE0" />{Array.from({length: 9}, (_, i) => { const h = 150 + rand(i + 2) * 260; return <rect key={i} x={70 + i * 105} y={856 - h} width={96} height={h} fill={i % 2 ? '#6FA3BC' : '#5C8FA9'} strokeWidth={5} />; })}
      <path d="M380 300 V860 M700 300 V860" fill="none" strokeWidth={12} /><rect x={36} y={854} width={1008} height={28} rx={6} fill="#fff" /></g><Floor fill="#7D8FA0" /></g>
  ),
  street: ({t}) => (
    <g><Full fill="#9ED3EC" />{[0, 1, 2].map((i) => <g key={i} transform={`translate(${((i * 620 + t * 22) % 1800) - 380} ${330 + i * 95})`} fill="#fff" opacity={0.92}><ellipse rx={110} ry={38} /><circle cx={-40} cy={-26} r={42} /><circle cx={28} cy={-34} r={54} /></g>)}
      <g {...S}>{[[-300, 520, 300, '#E2A36B'], [10, 660, 250, '#D9786A'], [790, 620, 270, '#7FB0A0'], [1070, 480, 320, '#E2A36B']].map(([x, y, w, c], i) => <g key={i}><rect x={x as number} y={y as number} width={w as number} height={FLOOR - (y as number)} fill={c as string} />{Array.from({length: 6}, (_, k) => <rect key={k} x={(x as number) + 34 + (k % 2) * ((w as number) - 130)} y={(y as number) + 44 + Math.floor(k / 2) * 128} width={62} height={78} fill="#FFF0BF" strokeWidth={5} />)}</g>)}</g>
      <Floor fill="#D8D0C0" /><rect x={-400} y={1560} width={1880} height={900} fill="#6B675F" /><path d="M-400 1560 H1480" stroke={INK} strokeWidth={8} /></g>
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
  factory: ({t}) => (
    <g><Full fill="#B9C4C9" /><g {...S} fill="#93A2A9">{[0, 1, 2].map((i) => <rect key={i} x={60 + i * 340} y={420} width={260} height={210} fill="#DCEBF0" />)}<path d="M-200 760 H700 V1090" fill="none" strokeWidth={44} /><path d="M-200 760 H700 V1090" fill="none" stroke="#6E8088" strokeWidth={30} /></g><g transform={`translate(880 830) rotate(${t * 60})`} {...S} fill="#F5B82E">{[0, 45, 90, 135].map((a) => <rect key={a} x={-22} y={-120} width={44} height={240} transform={`rotate(${a})`} />)}<circle r={86} /><circle r={30} fill="#B9C4C9" /></g><Floor fill="#8A8F92" /></g>
  ),
};
