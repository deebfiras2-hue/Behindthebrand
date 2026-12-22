// MAGAZINE mode — Behind The Brand brand kit: palette, fonts, safe areas, rich text, marker, logo, wordmark.
import React from 'react';
import {continueRender, delayRender, staticFile} from 'remotion';
import {clamp} from '../lib/anim';

export const M = {
  cream: '#F3EEE4',
  ink: '#111111',
  green: '#0E9F6E',
  gray: '#6B675F',
  rule: '#D9D2C4',
  paper: '#FFFFFF',
  inkSoft: '#1C1B19',
  grayOnInk: '#A39D92',
};
export const SERIF = 'MG-Gelasio';
export const SERIF_IT = 'MG-GelasioItalic';
export const SANS = 'MG-Barlow';
/** readable area (Instagram UI covers the rest): not top 220, not bottom 380, 60 px sides */
export const MSAFE = {top: 220, bottom: 1920 - 380, side: 60, w: 1080 - 120};
export const CAPTION_Y = 1250; // ~65 % height

export type Bg = 'cream' | 'ink';
export const fg = (bg: Bg) => (bg === 'ink' ? M.cream : M.ink);
export const sub = (bg: Bg) => (bg === 'ink' ? M.grayOnInk : M.gray);
export const bgColor = (bg: Bg) => (bg === 'ink' ? M.ink : M.cream);

const FONTS: [string, string, FontFaceDescriptors][] = [
  [SERIF, 'themes/behindthebrand/Gelasio-VF.ttf', {weight: '400 700'}],
  [SERIF_IT, 'themes/behindthebrand/Gelasio-Italic-VF.ttf', {weight: '400 700'}],
  [SANS, 'themes/behindthebrand/Barlow-Bold.ttf', {weight: '700 800'}],
  [SANS, 'themes/behindthebrand/Barlow-SemiBold.ttf', {weight: '600'}],
];
let fontPromise: Promise<void> | null = null;
/** loads the brand fonts once; resolves when they are usable for canvas measuring */
export const loadMagFonts = (): Promise<void> => {
  if (typeof document === 'undefined') return Promise.resolve();
  if (fontPromise) return fontPromise;
  const h = delayRender('magazine fonts');
  fontPromise = Promise.all(
    FONTS.map(([fam, url, d]) => new FontFace(fam, `url(${staticFile(url)})`, d).load().then((f) => (document.fonts as unknown as Set<FontFace>).add(f))),
  )
    .then(() => document.fonts.ready)
    .then(() => continueRender(h))
    .catch((e) => {
      console.error(e);
      continueRender(h);
    }) as Promise<void>;
  return fontPromise;
};

let ctx: CanvasRenderingContext2D | null = null;
export const measure = (text: string, size: number, family = SERIF, weight = 700) => {
  if (typeof document === 'undefined') return text.length * size * 0.55;
  if (!ctx) ctx = document.createElement('canvas').getContext('2d');
  ctx!.font = `${weight} ${size}px ${family}`;
  return ctx!.measureText(text).width;
};

// ---------- rich text: {green text}  [marker under text] ----------
export type Tok = {t: string; green?: boolean; mark?: boolean; i: number};
export const parseRich = (line: string, start = 0): Tok[] => {
  const out: Tok[] = [];
  let mode: 'n' | 'g' | 'm' = 'n';
  let i = start;
  for (const part of line.split(/([{}[\]])/)) {
    if (part === '{') { mode = 'g'; continue; }
    if (part === '[') { mode = 'm'; continue; }
    if (part === '}' || part === ']') { mode = 'n'; continue; }
    for (const w of part.split(/(\s+)/)) {
      if (!w) continue;
      if (/^\s+$/.test(w)) { out.push({t: ' ', i: -1}); continue; }
      out.push({t: w, green: mode === 'g', mark: mode === 'm', i: i++});
    }
  }
  return out;
};
export const plain = (s: string) => s.replace(/[{}[\]]/g, '');
export const richLines = (text: string) => {
  let n = 0;
  return text.split('\n').map((l) => {
    const toks = parseRich(l, n);
    n += toks.filter((t) => t.i >= 0).length;
    return toks;
  });
};
/** largest size <= max so that every line fits maxW */
export const fitSize = (text: string, max: number, maxW: number, family = SERIF, weight = 700, min = 64) => {
  const widest = Math.max(...text.split('\n').map((l) => measure(plain(l), 100, family, weight)));
  return Math.max(min, Math.min(max, Math.floor((maxW / widest) * 100)));
};

/** green highlighter sweeping in under a word (p 0..1) */
export const Marker: React.FC<{p: number; children: React.ReactNode; color?: string; h?: number}> = ({p, children, color = M.green, h = 0.42}) => (
  <span style={{position: 'relative', display: 'inline-block', zIndex: 0}}>
    <span
      style={{
        position: 'absolute', left: '-0.06em', bottom: '0.06em', height: `${h}em`, width: `calc(${clamp(p) * 100}% + ${clamp(p) * 0.12}em)`,
        background: color, zIndex: -1, borderRadius: '0.04em',
      }}
    />
    {children}
  </span>
);

export const RichText: React.FC<{
  text: string;
  size: number;
  color: string;
  family?: string;
  weight?: number;
  lineHeight?: number;
  align?: 'center' | 'left';
  /** reveal progress per token index (0..1); default: all visible */
  reveal?: (i: number) => number;
  markerP?: number;
  greenColor?: string;
  markText?: string; // text colour on the marker
  upper?: boolean;
  spacing?: number;
  /** opacity of not-yet-spoken words (0 = hidden); keeps the frame full while words light up with the voice */
  ghost?: number;
}> = ({text, size, color, family = SERIF, weight = 700, lineHeight = 1.05, align = 'center', reveal, markerP = 1, greenColor = M.green, markText, upper, spacing = 0, ghost = 0}) => (
  <div style={{fontFamily: family, fontWeight: weight, fontSize: size, lineHeight, color, textAlign: align, letterSpacing: spacing, textTransform: upper ? 'uppercase' : undefined}}>
    {richLines(text).map((toks, li) => (
      <div key={li} style={{whiteSpace: 'nowrap'}}>
        {toks.map((t, k) => {
          if (t.i < 0) return <span key={k}> </span>;
          const r = reveal ? clamp(reveal(t.i)) : 1;
          const style: React.CSSProperties = {
            display: 'inline-block',
            opacity: ghost ? ghost + (1 - ghost) * clamp(r * 1.4) : r < 0.02 ? 0 : clamp(r * 1.6),
            transform: r < 1 && r > 0 ? `translateY(${(1 - r) * (ghost ? 0.05 : 0.18) * size}px) scale(${1 + (1 - r) * (ghost ? 0.06 : 0.12)})` : r <= 0 && !ghost ? `translateY(${0.18 * size}px)` : undefined,
            color: t.green ? greenColor : t.mark && markText ? markText : undefined,
          };
          const inner = <span style={style}>{t.t}</span>;
          return t.mark ? <Marker key={k} p={markerP * (r >= 0.5 ? 1 : 0)}>{inner}</Marker> : <React.Fragment key={k}>{inner}</React.Fragment>;
        })}
      </div>
    ))}
  </div>
);

/** green price-tag logo (points left, punch hole, cream serif B) */
export const TagLogo: React.FC<{w: number; color?: string; letter?: string; letterColor?: string}> = ({w, color = M.green, letter = 'B', letterColor = M.cream}) => {
  const h = w / 1.7, pt = h * 0.42;
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{display: 'block', overflow: 'visible'}}>
      <defs>
        <mask id={`tagm${Math.round(w)}`}>
          <rect width={w} height={h} fill="#fff" />
          <circle cx={pt * 0.92} cy={h / 2} r={h * 0.075} fill="#000" />
        </mask>
      </defs>
      <path d={`M0 ${h / 2} L${pt} 0 L${w} 0 L${w} ${h} L${pt} ${h} Z`} fill={color} mask={`url(#tagm${Math.round(w)})`} />
      <text x={pt + (w - pt) / 2} y={h * 0.53} fill={letterColor} fontFamily={SERIF} fontWeight={700} fontSize={h * 0.66} textAnchor="middle" dominantBaseline="central">
        {letter}
      </text>
    </svg>
  );
};

/** BEHIND the BRAND (green italic "the") */
export const Wordmark: React.FC<{size: number; color: string}> = ({size, color}) => (
  <div style={{fontFamily: SERIF, fontWeight: 700, fontSize: size, color, whiteSpace: 'nowrap', lineHeight: 1}}>
    BEHIND <span style={{fontFamily: SERIF_IT, color: M.green}}>the</span> BRAND
  </div>
);
