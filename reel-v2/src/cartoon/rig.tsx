// CARTOON mode: the jointed character. Every pose and face is a set of numbers, so any pose tweens into any other.
// Local units: feet at (0,0), y up is negative, a person is ~640 tall. Limbs are 2-bone IK towards hand/foot targets.
import React from 'react';
import {clamp, lerp, rand} from '../lib/anim';

export const INK = '#17130F';
const SW = 7;

// ------------------------------------------------------------------ poses (hand targets in body space)
export type Pose = {lx: number; ly: number; rx: number; ry: number; lean: number; tilt: number; turn: number; sit: number; squash: number; dy: number; spread: number; palm: number};
const P0: Pose = {lx: -92, ly: -180, rx: 92, ry: -180, lean: 0, tilt: 0, turn: 0, sit: 0, squash: 0, dy: 0, spread: 0, palm: 0};
export const POSES: Record<string, Partial<Pose>> = {
  idle: {},
  wave: {rx: 178, ry: -500, tilt: 5},
  toast: {rx: 165, ry: -455, tilt: -5, lean: 3},
  shrug: {lx: -168, ly: -318, rx: 168, ry: -318, tilt: 9, palm: 1, dy: -4},
  armsUp: {lx: -150, ly: -560, rx: 150, ry: -560, dy: -14, spread: 14, squash: -0.05},
  open: {lx: -196, ly: -390, rx: 196, ry: -390, lean: 0, palm: 1, spread: 8},
  hips: {lx: -74, ly: -212, rx: 74, ry: -212, spread: 10},
  point: {rx: 200, ry: -378, lean: 4, turn: 0.55},
  pointUp: {rx: 128, ry: -540, tilt: -3},
  think: {rx: 44, ry: -372, lx: 40, ly: -262, tilt: 8, lean: -2},
  facepalm: {rx: 30, ry: -478, lx: -88, ly: -205, tilt: 12, lean: 4, squash: 0.05},
  shock: {lx: -132, ly: -440, rx: 132, ry: -440, lean: -5, dy: -10, squash: -0.07, spread: 12},
  bite: {lx: -26, ly: -386, rx: 26, ry: -386, squash: 0.07, tilt: 0},
  hold: {lx: -46, ly: -262, rx: 46, ry: -262},
  eat: {lx: -46, ly: -262, rx: 34, ry: -388, tilt: 3},
  sign: {rx: 158, ry: -440, lx: -74, ly: -212, tilt: -4},
  unroll: {lx: -142, ly: -300, rx: 142, ry: -300, spread: 8},
  tug: {rx: 168, ry: -290, lx: -96, ly: -250, lean: -11, spread: 22, turn: 0.4},
  whisper: {rx: 78, ry: -400, lean: -4, tilt: -8, lx: -80, ly: -210},
  aww: {lx: -72, ly: -400, rx: 72, ry: -400, tilt: 11},
  give: {rx: 172, ry: -300, lean: 5, turn: 0.45},
  behind: {lx: -30, ly: -232, rx: 30, ry: -232, lean: -2},
  crossed: {lx: 56, ly: -282, rx: -56, ry: -270, tilt: -6},
  sad: {lx: -78, ly: -172, rx: 78, ry: -172, tilt: 10, lean: 3, squash: 0.07},
};

// ------------------------------------------------------------------ faces
export type Face = {brow: number; browA: number; lid: number; eye: number; pupil: number; smile: number; open: number; mw: number; blush: number; sweat: number; squint: number; browR: number};
const F0: Face = {brow: 0, browA: 0, lid: 0.08, eye: 1, pupil: 1, smile: 0.35, open: 0, mw: 1, blush: 0, sweat: 0, squint: 0, browR: 0};
export const FACES: Record<string, Partial<Face>> = {
  neutral: {},
  happy: {brow: 8, smile: 1, open: 0.45, mw: 1.15, blush: 0.6, squint: 0.25},
  joy: {brow: 14, smile: 1, open: 0.85, mw: 1.3, blush: 0.8, squint: 0.9},
  smirk: {brow: 4, browR: 14, browA: -4, lid: 0.32, smile: 0.7, mw: 0.85},
  sly: {brow: -6, browA: 16, lid: 0.36, smile: 1, open: 0.25, mw: 1.2},
  shock: {brow: 26, browA: -8, eye: 1.32, pupil: 0.5, smile: -0.25, open: 1, mw: 0.8, sweat: 0.6, lid: 0},
  worried: {brow: 10, browA: -20, eye: 1.08, pupil: 0.8, smile: -0.7, open: 0.12, sweat: 1, lid: 0},
  sad: {brow: 6, browA: -22, lid: 0.28, smile: -0.9, sweat: 0},
  annoyed: {brow: -8, browA: 14, lid: 0.45, smile: -0.55, mw: 0.85},
  angry: {brow: -10, browA: 24, lid: 0.2, smile: -0.8, open: 0.35, mw: 1.1},
  bored: {brow: -2, lid: 0.55, smile: -0.1, mw: 0.7},
  curious: {brow: 6, browR: 18, eye: 1.08, smile: 0.4, mw: 0.8},
};

// ------------------------------------------------------------------ looks (the cast)
export type Look = {skin: string; hair: string; hairStyle: 'messy' | 'long' | 'bun' | 'bald' | 'bob' | 'curly' | 'short' | 'cap' | 'slick' | 'afro'; top: string; legs: string; shoes?: string; outfit?: 'hoodie' | 'sweater' | 'suit' | 'tee' | 'blazer'; tie?: string; glasses?: boolean; stache?: boolean; beard?: boolean; lashes?: boolean; earrings?: boolean; wide?: number; tall?: number; iris?: string; accent?: string};
export const LOOKS: Record<string, Look> = {
  // recurring cast: keep these stable, viewers should recognise them
  max: {skin: '#F2B98C', hair: '#6B3A1E', hairStyle: 'messy', top: '#0E9F6E', legs: '#34558B', shoes: '#F3EEE4', outfit: 'hoodie', accent: '#0B7F58', iris: '#3C7A4E'},
  mia: {skin: '#B9764A', hair: '#2A1A17', hairStyle: 'curly', top: '#F5B82E', legs: '#7A3E5C', shoes: '#F3EEE4', outfit: 'sweater', lashes: true, earrings: true, accent: '#D99A12'},
  boss: {skin: '#F0C3A0', hair: '#8D8A86', hairStyle: 'slick', top: '#C9302C', legs: '#2B2B33', shoes: '#17130F', outfit: 'suit', tie: '#17130F', iris: '#3F6E8C', stache: true, wide: 1.22, accent: '#A32420'},
  penny: {skin: '#F6CFB0', hair: '#E0A33A', hairStyle: 'bob', top: '#4C5C9A', legs: '#2B2B33', shoes: '#17130F', outfit: 'blazer', glasses: true, lashes: true, accent: '#3A4879'},
  omar: {skin: '#8A5535', hair: '#1D1512', hairStyle: 'short', top: '#5F6C7B', legs: '#2B2B33', shoes: '#17130F', outfit: 'suit', tie: '#0E9F6E', beard: true, accent: '#4A5562'},
  bro: {skin: '#F2B98C', hair: '#6B3A1E', hairStyle: 'cap', top: '#E8663C', legs: '#34558B', shoes: '#F3EEE4', outfit: 'tee', accent: '#2F6FB0'},
  roomie: {skin: '#6F4229', hair: '#1D1512', hairStyle: 'afro', top: '#9B6BC9', legs: '#3E4A3A', shoes: '#F3EEE4', outfit: 'tee', glasses: true, accent: '#7E50AB'},
  nana: {skin: '#F3CBB0', hair: '#E9E6E1', hairStyle: 'bun', top: '#D9709A', legs: '#6B5B7B', shoes: '#17130F', outfit: 'sweater', glasses: true, lashes: true, tall: 0.9, accent: '#B9527C'},
};
const SKINS = ['#F2B98C', '#B9764A', '#F6CFB0', '#8A5535', '#6F4229', '#E3A273'], HAIRS = ['#2A1A17', '#6B3A1E', '#E0A33A', '#B4472A', '#1D1512', '#8D8A86'];
const TOPS = ['#E8663C', '#4C8FBF', '#F5B82E', '#9B6BC9', '#0E9F6E', '#D9709A', '#F3EEE4', '#C9302C'];
/** any other name, e.g. "extra7", is a stable random passer-by */
export const lookFor = (name: string): Look => {
  if (LOOKS[name]) return LOOKS[name];
  let h = 7; for (const c of name) h = (h * 31 + c.charCodeAt(0)) % 9973;
  const pick = <T,>(a: T[], k: number) => a[Math.floor(rand(h + k) * a.length)];
  return {skin: pick(SKINS, 1), hair: pick(HAIRS, 2), hairStyle: pick(['messy', 'bob', 'curly', 'short', 'cap', 'bun', 'afro', 'long'] as Look['hairStyle'][], 3), top: pick(TOPS, 4),
    legs: pick(['#34558B', '#2B2B33', '#7A3E5C', '#3E4A3A'], 5), shoes: '#F3EEE4', outfit: pick(['tee', 'hoodie', 'sweater'] as Look['outfit'][], 6), glasses: rand(h + 7) > 0.7, lashes: rand(h + 8) > 0.5, tall: 0.92 + rand(h + 9) * 0.16, accent: '#2F6FB0'};
};

// ------------------------------------------------------------------ helpers
type V = [number, number];
const ik = (a: V, b: V, l1: number, l2: number, bend: number): {j: V; e: V} => {
  let dx = b[0] - a[0], dy = b[1] - a[1];
  let d = Math.hypot(dx, dy) || 1;
  const max = l1 + l2 - 1, dd = Math.min(d, max);
  dx *= dd / d; dy *= dd / d; d = dd;
  const k = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - k * k)) * bend;
  return {j: [a[0] + (dx * k) / d - (dy * h) / d, a[1] + (dy * k) / d + (dx * h) / d], e: [a[0] + dx, a[1] + dy]};
};
const Limb: React.FC<{a: V; j: V; e: V; w: number; color: string}> = ({a, j, e, w, color}) => {
  // round the joint a little so elbows look like cloth, not like a folding ruler
  const q = 0.72, p1: V = [lerp(a[0], j[0], q), lerp(a[1], j[1], q)], p2: V = [lerp(e[0], j[0], q), lerp(e[1], j[1], q)];
  const d = `M${a[0]} ${a[1]} L${p1[0]} ${p1[1]} Q${j[0]} ${j[1]} ${p2[0]} ${p2[1]} L${e[0]} ${e[1]}`;
  return <g fill="none" strokeLinecap="round" strokeLinejoin="round"><path d={d} stroke={INK} strokeWidth={w + SW * 2} /><path d={d} stroke={color} strokeWidth={w} /><path d={d} stroke="rgba(20,10,30,0.13)" strokeWidth={w * 0.3} transform={`translate(${w * 0.27} ${w * 0.16})`} /><path d={d} stroke="rgba(255,255,255,0.2)" strokeWidth={w * 0.15} transform={`translate(${-w * 0.24} ${-w * 0.12})`} /></g>;
};

const Hand: React.FC<{p: V; from: V; skin: string; point?: boolean; side: number}> = ({p, from, skin, point, side}) => {
  const ang = (Math.atan2(p[1] - from[1], p[0] - from[0]) * 180) / Math.PI;
  return (
    <g transform={`translate(${p[0]} ${p[1]}) rotate(${ang})`} stroke={INK} strokeWidth={SW} strokeLinejoin="round" fill={skin}>
      <ellipse cx={6} cy={-17 * side} rx={9} ry={14} transform={`rotate(${-35 * side} 6 ${-17 * side})`} />
      {point && <rect x={14} y={-8} width={42} height={17} rx={8.5} />}
      <circle cx={11} cy={0} r={23} />
      {point && <rect x={14} y={-4.6} width={16} height={10} stroke="none" />}
      {!point && <path d="M22 -6 q8 1 10 0 M22 6 q7 1 9 0" fill="none" strokeWidth={4} strokeLinecap="round" />}
    </g>
  );
};

// ------------------------------------------------------------------ hair
const HairBack: React.FC<{l: Look; sway: number}> = ({l, sway}) => {
  const p = {fill: l.hair, stroke: INK, strokeWidth: SW, strokeLinejoin: 'round' as const};
  switch (l.hairStyle) {
    case 'long': return <path d={`M-112 -20 C-140 60 ${-132 + sway} 130 ${-104 + sway} 158 L${104 + sway} 158 C${132 + sway} 130 140 60 112 -20 Z`} {...p} />;
    case 'curly': return <g {...p}>{[[-104, -48, 44], [-122, 12, 46], [-116, 74, 44], [104, -48, 44], [122, 12, 46], [116, 74, 44], [-84, 118, 36], [84, 118, 36]].map(([x, y, r], i) => <circle key={i} cx={x + (y > 0 ? sway * 0.6 : 0)} cy={y} r={r} />)}
      <rect x={-104} y={-60} width={208} height={150} stroke="none" /></g>;
    case 'bob': return <path d={`M-114 -30 C-142 30 -138 74 ${-120 + sway * 0.5} 98 L${120 + sway * 0.5} 98 C138 74 142 30 114 -30 Z`} {...p} />;
    case 'afro': return <circle cx={0} cy={-46} r={142} {...p} />;
    case 'bun': return <circle cx={0} cy={-132} r={44} {...p} />;
    default: return null;
  }
};
const HairFront: React.FC<{l: Look; t: number}> = ({l, t}) => {
  const p = {fill: l.hair, stroke: INK, strokeWidth: SW, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const};
  switch (l.hairStyle) {
    case 'messy': return <path d={`M-108 -8 C-124 -70 -96 -122 -52 -128 L-46 -152 L-18 -132 C-8 -148 14 -160 34 ${-158 + Math.sin(t * 2) * 3} C30 -146 34 -138 40 -134 C92 -128 122 -74 107 -6 C98 -26 96 -40 84 -58 C62 -48 44 -56 34 -70 C20 -52 -8 -50 -26 -68 C-40 -48 -62 -46 -80 -56 C-94 -42 -98 -26 -108 -8 Z`} {...p} />;
    case 'short': return <path d="M-106 -14 C-118 -96 -70 -128 0 -128 C70 -128 118 -96 106 -14 C98 -34 96 -52 88 -66 C40 -82 -40 -82 -88 -66 C-96 -52 -98 -34 -106 -14 Z" {...p} />;
    case 'slick': return <g><path d="M-107 14 C-128 -14 -122 -58 -102 -68 C-90 -50 -92 -14 -92 10 Z M107 14 C128 -14 122 -58 102 -68 C90 -50 92 -14 92 10 Z" {...p} />
      <path d="M-98 -58 C-86 -128 60 -152 98 -58 C60 -96 -20 -92 -98 -58 Z" {...p} /><path d="M-60 -84 C-20 -112 40 -112 70 -90" fill="none" stroke={INK} strokeWidth={4} opacity={0.35} /></g>;
    case 'curly': return <g {...p}>{[[-78, -72, 36], [-34, -104, 40], [22, -108, 42], [74, -80, 38]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} />)}<path d="M-90 -58 C-40 -84 40 -84 92 -58 L70 -104 L-60 -104 Z" stroke="none" /></g>;
    case 'afro': return <path d="M-104 -22 C-104 -112 104 -112 104 -22 C80 -76 -80 -76 -104 -22 Z" fill={l.hair} stroke="none" />;
    case 'bob': case 'long': return <path d="M-114 34 C-132 -70 -84 -132 0 -132 C84 -132 132 -70 114 34 C100 0 98 -30 84 -54 C30 -56 -20 -70 -44 -92 C-54 -66 -78 -50 -90 -34 C-98 -10 -102 10 -114 34 Z" {...p} />;
    case 'bun': return <path d="M-107 0 C-122 -84 -70 -128 0 -128 C70 -128 122 -84 107 0 C96 -50 50 -78 0 -84 C-50 -78 -96 -50 -107 0 Z" {...p} />;
    case 'cap': return <g><path d="M-104 -2 L-106 -34 L-88 -34 L-92 6 Z M104 -2 L106 -34 L88 -34 L92 6 Z" {...p} /><path d="M-112 -38 C-112 -142 112 -142 112 -38 Z" {...p} fill={l.accent ?? '#2F6FB0'} /><path d="M-60 -44 C0 -66 120 -62 158 -36 C120 -22 0 -26 -60 -28 Z" {...p} fill={l.accent ?? '#2F6FB0'} /><circle cx={0} cy={-118} r={8} {...p} fill={l.accent ?? '#2F6FB0'} /></g>;
    default: return null;
  }
};

// ------------------------------------------------------------------ face
const FaceArt: React.FC<{l: Look; f: Face; turn: number; look: V; blink: number; talk: number; t: number; mask?: string}> = ({l, f, turn, look, blink, talk, t, mask}) => {
  const id = React.useId().replace(/[^a-zA-Z0-9]/g, '');
  const ox = turn * 30, skinD = 'rgba(120,50,20,0.22)';
  const eye = (side: number) => {
    const near = 1 - Math.max(0, -side * turn * -1) * 0.18, cx = ox + side * 40 * (1 - Math.abs(turn) * 0.12), rx = 25 * f.eye * near, ry = 31 * f.eye;
    const lid = clamp(Math.max(f.lid, blink)), closedHappy = f.squint > 0.6 && blink < 0.5;
    if (closedHappy) return <path key={side} d={`M${cx - 24} 6 Q${cx} -30 ${cx + 24} 6`} fill="none" stroke={INK} strokeWidth={9} strokeLinecap="round" />;
    if (lid > 0.92) return <path key={side} d={`M${cx - 24} 4 Q${cx} 18 ${cx + 24} 4`} fill="none" stroke={INK} strokeWidth={8} strokeLinecap="round" />;
    const c = `e${id}${side + 1}`, ly = -ry - 4 + lid * (2 * ry + 4);
    return (
      <g key={side}>
        <clipPath id={c}><ellipse cx={cx} cy={0} rx={rx} ry={ry} /></clipPath>
        <ellipse cx={cx} cy={0} rx={rx} ry={ry} fill="#fff" />
        <g clipPath={`url(#${c})`}>
          <circle cx={cx + look[0] * 10 + turn * 6} cy={2 + look[1] * 12} r={18.5 * f.pupil} fill={l.iris ?? '#6B3F22'} />
          <circle cx={cx + look[0] * 10 + turn * 6} cy={2 + look[1] * 12} r={13 * f.pupil} fill={INK} />
          <circle cx={cx + look[0] * 10 + turn * 6 - 6 * f.pupil} cy={9 * f.pupil + look[1] * 12} r={3 * f.pupil} fill="rgba(255,255,255,0.75)" />
          <circle cx={cx + look[0] * 10 + turn * 6 + 5 * f.pupil} cy={-4 + look[1] * 12} r={5 * f.pupil} fill="#fff" />
          <rect x={cx - 50} y={-90} width={100} height={90 + ly} fill={l.skin} />
          <rect x={cx - 50} y={-90} width={100} height={90 + ly} fill={skinD} />
          <path d={`M${cx - 50} ${ly} H${cx + 50}`} stroke={INK} strokeWidth={6} />
          {f.squint > 0 && <rect x={cx - 50} y={ry - f.squint * 22} width={100} height={60} fill={l.skin} />}
        </g>
        <ellipse cx={cx} cy={0} rx={rx} ry={ry} fill="none" stroke={INK} strokeWidth={6} />
        {l.lashes && <path d={`M${cx + side * rx * 0.75} ${-ry * 0.7} l${side * 13} -9 M${cx + side * rx * 0.97} ${-ry * 0.32} l${side * 14} -3`} stroke={INK} strokeWidth={6} strokeLinecap="round" />}
      </g>
    );
  };
  const brow = (side: number) => {
    const cx = ox + side * 42, y = -50 - f.brow - (side > 0 ? f.browR : 0) - (f.eye - 1) * 26, a = side * f.browA;
    return <path key={side} d={`M${cx - 23} ${y + (side < 0 ? 4 : 2)} Q${cx} ${y - 8} ${cx + 23} ${y + (side < 0 ? 2 : 4)}`} transform={`rotate(${a} ${cx} ${y})`} fill="none" stroke={l.hairStyle === 'bun' ? '#A7A29B' : l.hair} strokeWidth={12} strokeLinecap="round" />;
  };
  // mouth: talking opens it; the lips keep the emotion
  const op = clamp(Math.max(f.open, talk * 0.85)), mw = 32 * f.mw * (1 - talk * 0.14), my = 56, sm = f.smile * 17;
  const mx = ox * 1.15, top = my - (f.smile < 0 ? sm * -0.9 : 0), cy = f.smile < 0 ? top - Math.abs(sm) * 0.9 - op * 14 : top + sm * 0.45 - op * 5, by = top + sm * 1.25 + op * 54;
  const shape = `M${mx - mw} ${top} Q${mx} ${cy} ${mx + mw} ${top} Q${mx + mw * 0.75} ${by} ${mx} ${by} Q${mx - mw * 0.75} ${by} ${mx - mw} ${top} Z`;
  return (
    <g>
      {f.blush > 0 && [-1, 1].map((s) => <ellipse key={s} cx={ox + s * 70} cy={36} rx={18} ry={11} fill="#E8553C" opacity={0.32 * f.blush} />)}
      {mask && <path d={`M${ox - 98} -30 C${ox - 60} -58 ${ox - 22} -48 ${ox} -30 C${ox + 22} -48 ${ox + 60} -58 ${ox + 98} -30 C${ox + 92} 26 ${ox + 62} 50 ${ox + 34} 44 C${ox + 16} 38 ${ox + 10} 22 ${ox} 18 C${ox - 10} 22 ${ox - 16} 38 ${ox - 34} 44 C${ox - 62} 50 ${ox - 92} 26 ${ox - 98} -30 Z`} fill={mask} stroke={INK} strokeWidth={6} strokeLinejoin="round" />}
      {[-1, 1].map(eye)}
      {[-1, 1].map(brow)}
      {l.glasses && <g fill="rgba(255,255,255,0.14)" stroke={INK} strokeWidth={7}><circle cx={ox - 41} cy={1} r={36} /><circle cx={ox + 41} cy={1} r={36} /><path d={`M${ox - 6} -2 q6 -6 12 0`} fill="none" /></g>}
      {l.beard && <path d={`M-100 8 C-100 118 -40 126 0 126 C40 126 100 118 100 8 C88 44 60 34 ${mx} 34 C-60 34 -88 44 -100 8 Z`} fill={l.hair} />}
      <path d={`M${ox * 1.3 - 9} 24 q${9 + turn * 6} 12 ${18 + turn * 4} 0`} fill="none" stroke={INK} strokeWidth={6} strokeLinecap="round" opacity={0.8} />
      {op > 0.07 ? (
        <g>
          <clipPath id={`m${id}`}><path d={shape} /></clipPath>
          <path d={shape} fill="#6E1420" />
          <g clipPath={`url(#m${id})`}>
            <ellipse cx={mx} cy={by - 2} rx={mw * 0.62} ry={6 + op * 15} fill="#EE6A6A" />
            {f.smile > -0.4 && <rect x={mx - mw} y={Math.min(cy, top) - 6} width={mw * 2} height={(top + cy) / 2 - Math.min(cy, top) + 8 + op * 8} fill="#fff" />}
          </g>
          <path d={shape} fill="none" stroke={INK} strokeWidth={7} strokeLinejoin="round" />
        </g>
      ) : (
        <path d={`M${mx - mw} ${top} Q${mx} ${top + sm * 1.5} ${mx + mw} ${top - (f.browR > 8 ? 9 : 0)}`} fill="none" stroke={INK} strokeWidth={8} strokeLinecap="round" />
      )}
      {l.stache && <path d={`M${mx} 34 C${mx - 14} 22 ${mx - 46} 26 ${mx - 62} 50 C${mx - 38} 60 ${mx - 12} 56 ${mx} 46 C${mx + 12} 56 ${mx + 38} 60 ${mx + 62} 50 C${mx + 46} 26 ${mx + 14} 22 ${mx} 34 Z`} fill={l.hair} stroke={INK} strokeWidth={6} strokeLinejoin="round" />}
      {f.sweat > 0.05 && [0, 1].map((k) => { const p = (t * 1.1 + k * 0.5) % 1; return <path key={k} d="M0 -16 C10 -2 12 4 12 9 A12 12 0 0 1 -12 9 C-12 4 -10 -2 0 -16 Z" transform={`translate(${k ? 92 : -88} ${-62 + p * 74}) scale(${f.sweat * (0.6 + p * 0.5)})`} fill="#8FD3F4" stroke={INK} strokeWidth={5} opacity={p > 0.85 ? (1 - p) / 0.15 : 1} />; })}
    </g>
  );
};

// ------------------------------------------------------------------ the character
export type CharState = {pose: Pose; face: Face; look: V; walk: number; phase: number; talk: number};
export const poseOf = (n?: string): Pose => ({...P0, ...(POSES[n ?? 'idle'] ?? bad('pose', n!, POSES))});
export const faceOf = (n?: string): Face => ({...F0, ...(FACES[n ?? 'neutral'] ?? bad('face', n!, FACES))});
const bad = (k: string, n: string, all: object): never => { throw new Error(`Unknown ${k} "${n}". Use one of: ${Object.keys(all).join(', ')}`); };

export const Character: React.FC<{who: string; s: CharState; t: number; seed?: number; badge?: string; flip?: boolean; cape?: string; mask?: string; held?: (hand: 'l' | 'r' | 'both') => React.ReactNode}> = ({who, s, t, seed = 1, badge, flip, cape, mask, held}) => {
  const l = lookFor(who), p = s.pose, W = l.wide ?? 1, H = l.tall ?? 1;
  const breathe = Math.sin(t * 2.6 + seed) * 2.6, sway = Math.sin(t * 1.7 + seed * 2) * 5;
  const cyc = 2.4 + rand(seed) * 1.6, bt = (t + rand(seed + 3) * cyc) % cyc, blink = bt < 0.14 ? Math.sin((bt / 0.14) * Math.PI) * 1.3 : 0;
  const bob = Math.abs(Math.sin(s.phase)) * -16 * s.walk, sit = p.sit;
  const hipY = lerp(-172, -122, sit) + p.dy + bob, shY = hipY - 166 + breathe * 0.6, headY = shY - 118 + breathe * 0.5 - s.talk * 5;
  const lean = p.lean + Math.sin(s.phase) * 2.5 * s.walk;
  const lr = (lean * Math.PI) / 180, rot = (x: number, y: number): V => [x * Math.cos(lr) - (y - hipY) * Math.sin(lr), hipY + x * Math.sin(lr) + (y - hipY) * Math.cos(lr)];
  const dySh = p.dy + bob + lerp(0, 50, sit) + breathe * 0.6;
  // legs
  const leg = (side: number) => {
    const ph = s.phase + (side > 0 ? Math.PI : 0), hx = side * 31 * W;
    const fx = side * (34 + p.spread) * W + Math.sin(ph) * 46 * s.walk + side * sit * 26, fy = -16 - Math.max(0, Math.cos(ph)) * 34 * s.walk + Math.min(0, p.dy * 0.35);
    const k = ik([hx, hipY], [fx, fy], 82, 82, -side);
    return (
      <g key={side}>
        <Limb a={[hx, hipY]} j={k.j} e={[k.e[0], k.e[1] - 15]} w={46} color={l.legs} />
        <path d={`M${k.e[0] - 27 + side * 6} ${k.e[1] + 16} C${k.e[0] - 30 + side * 6} ${k.e[1] - 16} ${k.e[0] + 30 + side * 6} ${k.e[1] - 16} ${k.e[0] + 34 + side * 8} ${k.e[1] + 16} Z`} fill={l.shoes ?? '#F3EEE4'} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
      </g>
    );
  };
  const swing = Math.sin(s.phase) * 38 * s.walk;
  const arm = (side: number) => {
    const sh = rot(side * 64 * W, shY + 22), hand: V = [side < 0 ? p.lx * (W > 1 ? 1.06 : 1) + swing : p.rx * (W > 1 ? 1.06 : 1) + swing, (side < 0 ? p.ly : p.ry) + dySh + Math.sin(t * 2.1 + side + seed) * 3 - Math.max(0, Math.sin(t * 10 + side)) * 20 * s.talk];
    // elbows point outwards (and a little down)
    const k1 = ik(sh, hand, 84, 86, 1), k2 = ik(sh, hand, 84, 86, -1), sc = (k: typeof k1) => side * k.j[0] + 0.3 * k.j[1], k = sc(k1) > sc(k2) ? k1 : k2;
    const pointing = side > 0 && who_points(p);
    return (
      <g key={side}>
        <Limb a={sh} j={k.j} e={k.e} w={40} color={l.top} />
        <Hand p={k.e} from={k.j} skin={l.skin} side={side} point={pointing} />
        {held && <g transform={`translate(${k.e[0]} ${k.e[1]})`}>{held(side < 0 ? 'l' : 'r')}</g>}
      </g>
    );
  };
  const tw = 72 * W, bw = 60 * W + (W > 1 ? 10 : 0);
  const both: V = [(p.lx + p.rx) / 2, (p.ly + p.ry) / 2 + dySh];
  const behind = p.lx > -34 && p.rx < 34 && p.ly > -240 && p.ly === p.ry; // hands behind the back
  const hx = rot(0, headY);
  return (
    <g transform={`scale(${H * (1 + p.squash)} ${H * (1 - p.squash)})`}>
      {cape && <g transform={`rotate(${lean * 1.4} 0 ${hipY})`} stroke={INK} strokeWidth={SW} strokeLinejoin="round"><path d={`M-62 ${shY} C${-120} ${shY + 90} ${-150 + sway * 2} ${hipY + 20} ${-168 + sway * 3} ${hipY + 96} Q${-120 + sway * 3} ${hipY + 70} ${-84 + sway * 3} ${hipY + 104} Q${-40 + sway * 3} ${hipY + 74} ${sway * 3} ${hipY + 108} Q${42 + sway * 3} ${hipY + 74} ${84 + sway * 3} ${hipY + 104} Q${120 + sway * 3} ${hipY + 70} ${168 + sway * 3} ${hipY + 96} C${150 + sway * 2} ${hipY + 20} 120 ${shY + 90} 62 ${shY} Z`} fill={cape} /><path d={`M-70 ${shY + 60} Q-96 ${hipY} ${-88 + sway * 3} ${hipY + 84} M70 ${shY + 60} Q96 ${hipY} ${88 + sway * 3} ${hipY + 84}`} fill="none" opacity={0.3} /></g>}
      {behind && arm(-1)}{behind && arm(1)}
      <g transform={`translate(${hx[0]} ${hx[1]}) rotate(${lean + p.tilt})`}><HairBack l={l} sway={sway} /></g>
      {[-1, 1].map(leg)}
      <g transform={`rotate(${lean} 0 ${hipY})`}>
        <path d={`M${-tw} ${shY + 26} C${-tw} ${shY - 6} ${-tw * 0.6} ${shY - 12} -30 ${shY - 12} L30 ${shY - 12} C${tw * 0.6} ${shY - 12} ${tw} ${shY - 6} ${tw} ${shY + 26} C${tw + (W > 1 ? 22 : 0)} ${hipY - 60} ${bw + 8} ${hipY} ${bw} ${hipY + 16} Q0 ${hipY + 30} ${-bw} ${hipY + 16} C${-bw - 8} ${hipY} ${-tw - (W > 1 ? 22 : 0)} ${hipY - 60} ${-tw} ${shY + 26} Z`} fill={l.top} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
        <path d={`M${tw - 5} ${shY + 28} C${tw + (W > 1 ? 16 : -4)} ${hipY - 60} ${bw + 4} ${hipY} ${bw - 4} ${hipY + 12} L${bw * 0.45} ${hipY + 19} C${bw * 0.8} ${hipY - 40} ${tw * 0.72} ${shY + 80} ${tw * 0.6} ${shY - 6} Z`} fill="rgba(20,10,30,0.15)" />
        {(l.outfit === 'suit' || l.outfit === 'blazer') && <g stroke={INK} strokeWidth={5} strokeLinejoin="round">
          <path d={`M-34 ${shY - 10} L0 ${shY + 84} L34 ${shY - 10} Z`} fill="#fff" />
          {l.tie && <path d={`M-9 ${shY + 8} L9 ${shY + 8} L13 ${shY + 62} L0 ${shY + 80} L-13 ${shY + 62} Z`} fill={l.tie} />}
          <path d={`M-34 ${shY - 12} L-54 ${shY + 34} L0 ${shY + 88} Z M34 ${shY - 12} L54 ${shY + 34} L0 ${shY + 88} Z`} fill={l.accent} />
          <path d={`M0 ${shY + 88} V${hipY + 20}`} fill="none" /><circle cx={12} cy={shY + 112} r={5} fill={INK} />
        </g>}
        {l.outfit === 'hoodie' && <g fill="none" stroke={INK} strokeWidth={5} strokeLinecap="round"><path d={`M-46 ${shY - 6} Q0 ${shY + 44} 46 ${shY - 6} Q0 ${shY + 18} -46 ${shY - 6} Z`} fill={l.accent} /><path d={`M-14 ${shY + 26} v36 M14 ${shY + 26} v30`} stroke="#F3EEE4" /><path d={`M-38 ${hipY - 6} L-30 ${hipY - 48} H30 L38 ${hipY - 6}`} opacity={0.55} /></g>}
        {l.outfit === 'sweater' && <g fill="none" stroke={l.accent} strokeWidth={11} strokeLinecap="round"><path d={`M${-tw + 14} ${shY + 74} H${tw - 14}`} /><path d={`M${-tw + 16} ${shY + 98} H${tw - 16}`} /></g>}
        {l.outfit === 'tee' && <path d={`M-28 ${shY + 74} L0 ${shY + 50} L28 ${shY + 74} L0 ${shY + 98} Z`} fill={l.accent} />}
        {badge && <g transform={`translate(${42 * W} ${shY + 62}) scale(${flip ? -1 : 1} 1)`}><rect x={-34} y={-15} width={68} height={30} rx={5} fill="#fff" stroke={INK} strokeWidth={4} /><text y={6} textAnchor="middle" fontFamily="MG-Barlow" fontWeight={700} fontSize={badge.length > 6 ? 15 : 18} fill={INK}>{badge}</text></g>}
        <rect x={-20} y={shY - 30} width={40} height={32} fill={l.skin} />
        {cape && <path d={`M-66 ${shY + 4} Q0 ${shY + 40} 66 ${shY + 4} L60 ${shY - 14} Q0 ${shY + 14} -60 ${shY - 14} Z`} fill={cape} stroke={INK} strokeWidth={5} strokeLinejoin="round" />}
      </g>
      <g transform={`translate(${hx[0]} ${hx[1]}) rotate(${lean + p.tilt + Math.sin(t * 1.3 + seed) * 1.2 + s.talk * 2 * Math.sin(t * 9)})`}>
        <g fill={l.skin} stroke={INK} strokeWidth={SW}><circle cx={-103 - p.turn * 4} cy={8} r={20} /><circle cx={103 - p.turn * 4} cy={8} r={20} /></g>
        <path d="M0 -118 C68 -118 106 -72 106 -8 C106 66 64 108 0 108 C-64 108 -106 66 -106 -8 C-106 -72 -68 -118 0 -118 Z" fill={l.skin} stroke={INK} strokeWidth={SW} />
        <path d="M-62 88 C-30 112 40 112 78 66 C60 118 -20 124 -62 88 Z" fill="rgba(120,50,20,0.13)" />
        <FaceArt l={l} f={s.face} turn={p.turn} look={s.look} blink={s.face.eye > 1.15 ? 0 : blink} talk={s.talk} t={t} mask={mask} />
        <HairFront l={l} t={t + seed} />
        <path d="M-72 -84 Q-46 -112 -8 -117" fill="none" stroke="rgba(255,255,255,0.26)" strokeWidth={11} strokeLinecap="round" />
        {l.earrings && [-1, 1].map((k) => <circle key={k} cx={k * 106} cy={38} r={10} fill="#F3EEE4" stroke={INK} strokeWidth={5} />)}
      </g>
      {!behind && arm(-1)}{!behind && arm(1)}
      {held && <g transform={`translate(${both[0]} ${both[1]})`}>{held('both')}</g>}
    </g>
  );
};
const near = (a: number, b: number) => Math.abs(a - b) < 26;
const who_points = (p: Pose) => (['point', 'pointUp'] as const).some((n) => near(p.rx, POSES[n].rx!) && near(p.ry, POSES[n].ry!));
