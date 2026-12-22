// MAGAZINE mode scenes (mg-*). Every scene is full-bleed cream or ink, content inside the middle 70 %.
// Times inside a scene: number = seconds from scene start, "w12" / "w12-0.1" = start of word 12 (absolute).
import React from 'react';
import {AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Sfx, Word} from '../spec';
import {clamp, ease, lerp, pop, prog} from '../lib/anim';
import {Bg, bgColor, fg, fitSize, M, Marker, measure, MSAFE, plain, RichText, SANS, SERIF, SERIF_IT, sub, TagLogo} from './brand';

export type MgCommon = {dur: number; words: Word[]; sceneStart: number; bg?: Bg; source?: string};
type T = number | string | undefined;

export const tLocal = (x: T, sceneStart: number, words: Word[], def = 0): number => {
  if (x === undefined) return def;
  if (typeof x === 'number') return x;
  const m = /^w(\d+)([+-][\d.]+)?$/.exec(x);
  if (!m) throw new Error('bad time ' + x);
  const w = words[Math.min(+m[1], words.length - 1)];
  return w[1] + (m[2] ? +m[2] : 0) - sceneStart;
};
const useT = (p: MgCommon) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  return {f, fps, t: f / fps, lt: (x: T, d = 0) => tLocal(x, p.sceneStart, p.words, d)};
};
/** reveal of statement tokens synced to the voice: token i appears with word fromWord+i */
const syncReveal = (p: MgCommon, t: number, fps: number, fromWord?: number, stagger = 0.06, at = 0) => (i: number) => {
  if (fromWord !== undefined) {
    const w = p.words[Math.min(fromWord + i, p.words.length - 1)];
    const ws = w[1] - p.sceneStart - 0.05;
    return clamp((t - ws) * fps / 5);
  }
  return clamp((t - at - i * stagger) * fps / 5);
};

/** full-bleed background with soft light falloff + slow drift */
export const Stage: React.FC<{bg: Bg; children: React.ReactNode; drift?: number; dur: number}> = ({bg, children, drift = 0.025, dur}) => {
  const {f, fps} = {f: useCurrentFrame(), fps: useVideoConfig().fps};
  const s = 1 + drift * clamp(f / (dur * fps));
  const light =
    bg === 'ink'
      ? 'radial-gradient(ellipse 90% 60% at 50% 42%, rgba(243,238,228,0.07) 0%, rgba(0,0,0,0) 60%), radial-gradient(ellipse 120% 90% at 50% 50%, rgba(0,0,0,0) 60%, rgba(0,0,0,0.45) 100%)'
      : 'radial-gradient(ellipse 90% 60% at 50% 40%, rgba(255,255,255,0.55) 0%, rgba(255,255,255,0) 65%), radial-gradient(ellipse 120% 90% at 50% 50%, rgba(0,0,0,0) 62%, rgba(107,103,95,0.18) 100%)';
  return (
    <AbsoluteFill style={{background: bgColor(bg)}}>
      <AbsoluteFill style={{background: light}} />
      <AbsoluteFill style={{transform: `scale(${s})`}}>{children}</AbsoluteFill>
    </AbsoluteFill>
  );
};

const Center: React.FC<{y: number; children: React.ReactNode; style?: React.CSSProperties}> = ({y, children, style}) => (
  <div style={{position: 'absolute', left: MSAFE.side, right: MSAFE.side, top: y, display: 'flex', flexDirection: 'column', alignItems: 'center', ...style}}>{children}</div>
);
const Source: React.FC<{text?: string; bg: Bg; y?: number}> = ({text, bg, y = 1150}) =>
  text ? (
    <div style={{position: 'absolute', left: MSAFE.side, right: MSAFE.side, top: y, textAlign: 'center', fontFamily: SANS, fontWeight: 600, fontSize: 32, letterSpacing: 2, color: sub(bg), textTransform: 'uppercase'}}>
      {text}
    </div>
  ) : null;

/** Barlow caps label inside a green highlighter box that wipes in */
export const LabelBox: React.FC<{text: string; p: number; size?: number; bg: Bg}> = ({text, p, size = 68}) => (
  <div style={{position: 'relative', display: 'inline-block', padding: `${size * 0.12}px ${size * 0.32}px`}}>
    <div style={{position: 'absolute', left: 0, top: 0, bottom: 0, width: `${clamp(p) * 100}%`, background: M.green, borderRadius: 6}} />
    <div style={{position: 'relative', fontFamily: SANS, fontWeight: 700, fontSize: size, letterSpacing: 3, color: M.cream, opacity: clamp(p * 3), whiteSpace: 'nowrap', textTransform: 'uppercase'}}>{text}</div>
  </div>
);

// ---------------------------------------------------------------- hook (frame 0 = cover)
type HookP = MgCommon & {kicker?: string; big: string; headline: string; bigSize?: number; headSize?: number; markAt?: number};
export const MgHook: React.FC<HookP> = (p) => {
  const {f, fps} = useT(p);
  const bg = p.bg ?? 'cream';
  const push = lerp(1, 1.06, clamp(f / (p.dur * fps)));
  const markP = prog(f, (p.markAt ?? 0.05) * fps, ((p.markAt ?? 0.05) + 0.35) * fps, ease.out);
  const bigSize = p.bigSize ?? fitSize(p.big, 330, MSAFE.w);
  const headSize = p.headSize ?? fitSize(p.headline, 112, MSAFE.w);
  return (
    <AbsoluteFill style={{background: bgColor(bg)}}>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 90% 60% at 50% 40%, rgba(255,255,255,0.6) 0%, rgba(255,255,255,0) 65%)'}} />
      <AbsoluteFill style={{transform: `scale(${push})`, transformOrigin: '50% 45%', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', paddingBottom: 120}}>
        {p.kicker && (
          <div style={{marginBottom: 10}}>
            <LabelBox text={p.kicker} p={1} size={64} bg={bg} />
          </div>
        )}
        <div style={{marginTop: -10}}>
          <RichText text={p.big} size={bigSize} color={fg(bg)} lineHeight={1.0} />
        </div>
        <div style={{width: 260, height: 8, background: M.ink, margin: '18px 0 40px'}} />
        <RichText text={p.headline} size={headSize} color={fg(bg)} lineHeight={1.08} markerP={markP} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- kinetic statement
type StatementP = MgCommon & {text: string; size?: number; kicker?: string; fromWord?: number; at?: T; y?: number; italic?: boolean};
export const MgStatement: React.FC<StatementP> = (p) => {
  const {t, f, fps, lt} = useT(p);
  const bg = p.bg ?? 'ink';
  const family = p.italic ? SERIF_IT : SERIF;
  const size = p.size ?? fitSize(p.text, 160, MSAFE.w, family);
  const nTok = plain(p.text).split(/\s+/).filter(Boolean).length;
  const reveal = syncReveal(p, t, fps, p.fromWord, 0.07, lt(p.at));
  // marker sweeps once its word is revealed
  const markTok = (() => {
    let n = 0;
    for (const l of p.text.split('\n')) for (const w of l.split(/\s+/).filter(Boolean)) { if (w.includes('[')) return n; if (w) n++; }
    return nTok - 1;
  })();
  const tm = p.fromWord !== undefined ? p.words[Math.min(p.fromWord + markTok, p.words.length - 1)][1] - p.sceneStart : lt(p.at) + markTok * 0.07;
  const markP = ease.out(clamp((t - Math.max(0, tm) - 0.08) / 0.3));
  void f;
  return (
    <Stage bg={bg} dur={p.dur}>
      <AbsoluteFill style={{display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', paddingBottom: p.y ? 0 : 140}}>
        {p.kicker && <div style={{fontFamily: SANS, fontWeight: 700, fontSize: 64, letterSpacing: 6, color: M.green, marginBottom: 34, textTransform: 'uppercase'}}>{p.kicker}</div>}
        <RichText text={p.text} size={size} family={family} color={fg(bg)} reveal={reveal} lineHeight={1.06} markerP={markP} ghost={bg === 'ink' ? 0.2 : 0.16} />
      </AbsoluteFill>
    </Stage>
  );
};

// ---------------------------------------------------------------- big number counter
type CounterP = MgCommon & {value: number; from?: number; decimals?: number; prefix?: string; suffix?: string; label?: string; sub?: string; at?: T; countDur?: number; labelAt?: T};
const fmt = (v: number, d: number) => v.toLocaleString('en-US', {minimumFractionDigits: d, maximumFractionDigits: d});
export const MgCounter: React.FC<CounterP> = (p) => {
  const {f, fps, t, lt} = useT(p);
  const bg = p.bg ?? 'cream';
  const at = lt(p.at, 0.1), cd = p.countDur ?? 0.9;
  const k = ease.out(clamp((t - at) / cd));
  const d = p.decimals ?? 0;
  const v = lerp(p.from ?? 0, p.value, k);
  const finalStr = `${p.prefix ?? ''}${fmt(p.value, d)}${p.suffix ?? ''}`;
  const size = fitSize(finalStr, 300, MSAFE.w);
  const hit = pop(f, fps, Math.round((at + cd) * fps), 320, 14);
  const sc = 1 + 0.06 * (1 - hit) * (t > at + cd ? 1 : 0);
  const appear = pop(f, fps, 0, 300, 20);
  const labelP = prog(f, (lt(p.labelAt, at + cd * 0.6)) * fps, (lt(p.labelAt, at + cd * 0.6) + 0.3) * fps);
  return (
    <Stage bg={bg} dur={p.dur}>
      <Center y={440}>
        <div style={{fontFamily: SERIF, fontWeight: 700, fontSize: size, lineHeight: 1, color: fg(bg), transform: `scale(${sc * lerp(0.85, 1, appear)})`, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums'}}>
          {p.prefix && <span style={{color: M.green}}>{p.prefix}</span>}
          {fmt(v, d)}
          {p.suffix && <span style={{color: M.green}}>{p.suffix}</span>}
        </div>
        {p.label && (
          <div style={{marginTop: 40}}>
            <LabelBox text={p.label} p={labelP} size={70} bg={bg} />
          </div>
        )}
        {p.sub && <div style={{marginTop: 34, fontFamily: SANS, fontWeight: 700, fontSize: 64, letterSpacing: 3, color: sub(bg), opacity: labelP, textTransform: 'uppercase'}}>{p.sub}</div>}
      </Center>
      <Source text={p.source} bg={bg} y={1135} />
    </Stage>
  );
};
export const counterCues = (p: CounterP): Sfx[] => {
  const at = tLocal(p.at, p.sceneStart, p.words, 0.1);
  return [
    {src: 'sfx/counter-roll.mp3', at, volume: 0.35},
    {src: 'sfx/pop.mp3', at: at + (p.countDur ?? 0.9), volume: 0.26},
  ];
};

// ---------------------------------------------------------------- receipt
type ReceiptP = MgCommon & {title: string; lines: {l: string; r?: string; at?: T}[]; total: {l: string; r: string; at?: T}; step?: number};
export const MgReceipt: React.FC<ReceiptP> = (p) => {
  const {t, f, fps, lt} = useT(p);
  const bg = p.bg ?? 'ink';
  const step = p.step ?? 0.28;
  const times = p.lines.map((l, i) => lt(l.at, 0.15 + i * step));
  const totalAt = lt(p.total.at, (times[times.length - 1] ?? 0) + step);
  const rows = [...p.lines.map((l, i) => ({...l, t0: times[i], total: false})), {...p.total, t0: totalAt, total: true}];
  const ROW = 104, HEAD = 150, PAD = 46;
  // paper "prints": its visible height follows the last printed row
  const shown = rows.filter((r) => t >= r.t0).length;
  const target = HEAD + PAD + rows.slice(0, shown).reduce((a, r) => a + (r.total ? ROW + 60 : ROW), 0) + PAD;
  const prevTarget = HEAD + PAD + rows.slice(0, Math.max(0, shown - 1)).reduce((a, r) => a + (r.total ? ROW + 60 : ROW), 0) + PAD;
  const lastT = shown ? rows[shown - 1].t0 : 0;
  const hgt = lerp(prevTarget, target, ease.out(clamp((t - lastT) / 0.18)));
  const W = 860;
  const totalHit = pop(f, fps, Math.round(totalAt * fps), 300, 14);
  const appear = ease.out(clamp(t / 0.25));
  return (
    <Stage bg={bg} dur={p.dur} drift={0.015}>
      {/* printer slot */}
      <div style={{position: 'absolute', left: (1080 - W - 60) / 2, top: 262, width: W + 60, height: 26, background: bg === 'ink' ? '#2A2926' : M.ink, borderRadius: 13}} />
      <div style={{position: 'absolute', left: (1080 - W) / 2, top: 275, width: W, height: hgt, overflow: 'hidden', transform: `translateY(${(1 - appear) * -40}px)`,
        background: M.paper, boxShadow: '0 30px 60px rgba(0,0,0,0.35)', clipPath: 'polygon(0 0,100% 0,100% 100%,0 100%)'}}>
        <div style={{height: HEAD, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 26, borderBottom: `4px dashed ${M.rule}`, margin: `0 ${PAD}px`}}>
          <TagLogo w={110} />
          <div style={{fontFamily: SANS, fontWeight: 700, fontSize: 70, letterSpacing: 5, color: M.ink}}>{p.title}</div>
        </div>
        <div style={{padding: `${PAD / 2}px ${PAD}px`}}>
          {rows.map((r, i) => {
            const on = clamp((t - r.t0) * fps / 4);
            return (
              <div key={i} style={{height: r.total ? ROW + 60 : ROW, display: 'flex', alignItems: 'center', justifyContent: 'space-between', opacity: on,
                borderTop: r.total ? `6px solid ${M.ink}` : undefined, marginTop: r.total ? 10 : 0,
                fontFamily: SANS, fontWeight: r.total ? 700 : 600, fontSize: r.total ? 76 : 64, color: r.total ? M.green : M.ink, letterSpacing: 2,
                transform: r.total ? `scale(${1 + 0.06 * (1 - totalHit) * (t > r.t0 ? 1 : 0)})` : undefined}}>
                <span>{r.l}</span>
                <span style={{fontFamily: SERIF, fontWeight: 700, fontSize: r.total ? 96 : 70}}>{r.r}</span>
              </div>
            );
          })}
        </div>
      </div>
      <Source text={p.source} bg={bg} y={1150} />
    </Stage>
  );
};
export const receiptCues = (p: ReceiptP): Sfx[] => {
  const step = p.step ?? 0.28;
  const times = p.lines.map((l, i) => tLocal(l.at, p.sceneStart, p.words, 0.15 + i * step));
  const totalAt = tLocal(p.total.at, p.sceneStart, p.words, (times[times.length - 1] ?? 0) + step);
  return [...times.map((at) => ({src: 'sfx/tick.mp3', at, volume: 1})), {src: 'sfx/pop.mp3', at: totalAt, volume: 0.28}];
};

// ---------------------------------------------------------------- price-tag flip
type TagP = MgCommon & {value: string; label?: string; sub?: string; at?: T};
export const MgTag: React.FC<TagP> = (p) => {
  const {f, fps, t, lt} = useT(p);
  const bg = p.bg ?? 'cream';
  const at = lt(p.at, 0);
  const sw = clamp((t - at) / 1.1);
  // damped swing on the string: -38deg -> 0 with overshoot
  const ang = t < at ? -30 : -30 * Math.exp(-6.5 * sw) * Math.cos(sw * 12);
  const drop = ease.out(clamp((t - at) / 0.22));
  const TW = 860, TH = 400, pt = TH * 0.42;
  const vSize = fitSize(p.value, 250, TW - pt - 90, SERIF);
  const labelP = prog(f, (at + 0.35) * fps, (at + 0.65) * fps);
  // tag hangs from its hole: hole at (pt*0.92, TH/2) -> string goes up from there
  const hx = (1080 - TW) / 2 + pt * 0.92, hy = 640;
  return (
    <Stage bg={bg} dur={p.dur}>
      <svg width={1080} height={1920} style={{position: 'absolute', left: 0, top: 0}}>
        <line x1={hx} y1={160} x2={hx} y2={lerp(160, hy, drop)} stroke={fg(bg)} strokeWidth={5} />
      </svg>
      <div style={{position: 'absolute', left: hx - pt * 0.92, top: lerp(160, hy, drop) - TH / 2, width: TW, height: TH, transformOrigin: `${pt * 0.92}px ${TH / 2}px`, transform: `rotate(${ang + 90 * (1 - 1)}deg)`}}>
        <div style={{transform: 'rotate(0deg)', filter: 'drop-shadow(0 26px 34px rgba(0,0,0,0.22))'}}>
          <TagLogo w={TW} letter="" />
        </div>
        <div style={{position: 'absolute', left: pt, right: 30, top: 0, height: TH, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: SERIF, fontWeight: 700, fontSize: vSize, color: M.cream, whiteSpace: 'nowrap'}}>
          {p.value}
        </div>
      </div>
      <Center y={hy + TH / 2 + 90}>
        {p.label && <LabelBox text={p.label} p={labelP} size={68} bg={bg} />}
        {p.sub && <div style={{marginTop: 30, fontFamily: SANS, fontWeight: 700, fontSize: 64, letterSpacing: 3, color: sub(bg), opacity: labelP, textTransform: 'uppercase'}}>{p.sub}</div>}
      </Center>
      <Source text={p.source} bg={bg} y={1150} />
    </Stage>
  );
};
export const tagCues = (p: TagP): Sfx[] => {
  const at = tLocal(p.at, p.sceneStart, p.words, 0);
  return [{src: 'sfx/whoosh-fast.mp3', at: at - 0.05, volume: 0.2}, {src: 'sfx/snap.mp3', at: at + 0.2, volume: 0.3}];
};

// ---------------------------------------------------------------- horizontal bars
type BarsP = MgCommon & {title?: string; bars: {label: string; value: number; prefix?: string; suffix?: string; decimals?: number; highlight?: boolean; at?: T}[]; max?: number};
export const MgBars: React.FC<BarsP> = (p) => {
  const {t, lt} = useT(p);
  const bg = p.bg ?? 'cream';
  const max = p.max ?? Math.max(...p.bars.map((b) => b.value)) * 1.0;
  const BW = 960, BH = 150;
  const titleSize = p.title ? fitSize(p.title, 100, MSAFE.w) : 0;
  return (
    <Stage bg={bg} dur={p.dur} drift={0.015}>
      {p.title && (
        <Center y={300}>
          <RichText text={p.title} size={titleSize} color={fg(bg)} />
        </Center>
      )}
      <div style={{position: 'absolute', left: MSAFE.side, top: p.title ? 300 + titleSize * 1.1 * p.title.split('\n').length + 70 : 380, width: BW}}>
        {p.bars.map((b, i) => {
          const at = lt(b.at, 0.15 + i * 0.35);
          const k = ease.out(clamp((t - at) / 0.7));
          const w = Math.max(8, (BW * b.value) / max) * k;
          const col = b.highlight ? M.green : bg === 'ink' ? M.cream : M.ink;
          const txt = b.highlight || bg === 'cream' ? M.cream : M.ink;
          const val = `${b.prefix ?? ''}${fmt(b.value * k, b.decimals ?? 0)}${b.suffix ?? ''}`;
          const inside = measure(val, 104) + 60 < w;
          return (
            <div key={i} style={{marginBottom: 54, opacity: clamp((t - at + 0.1) * 8)}}>
              <div style={{fontFamily: SANS, fontWeight: 700, fontSize: 66, letterSpacing: 3, color: b.highlight ? M.green : sub(bg), marginBottom: 12, textTransform: 'uppercase'}}>{b.label}</div>
              <div style={{position: 'relative', height: BH}}>
                <div style={{position: 'absolute', left: 0, top: 0, height: BH, width: BW, background: bg === 'ink' ? 'rgba(243,238,228,0.08)' : 'rgba(17,17,17,0.06)'}} />
                <div style={{position: 'absolute', left: 0, top: 0, height: BH, width: w, background: col}} />
                <div style={{position: 'absolute', top: 0, height: BH, display: 'flex', alignItems: 'center', fontFamily: SERIF, fontWeight: 700, fontSize: 104, whiteSpace: 'nowrap',
                  ...(inside ? {left: w - measure(val, 104) - 34, color: txt} : {left: w + 24, color: fg(bg)})}}>
                  {val}
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <Source text={p.source} bg={bg} y={1130} />
    </Stage>
  );
};
export const barsCues = (p: BarsP): Sfx[] => p.bars.map((b, i) => ({src: 'sfx/tick.mp3', at: tLocal(b.at, p.sceneStart, p.words, 0.15 + i * 0.35), volume: 1}));

// ---------------------------------------------------------------- timeline rows
type TimelineP = MgCommon & {rows: {date: string; text: string; at?: T}[]; title?: string};
export const MgTimeline: React.FC<TimelineP> = (p) => {
  const {t, lt} = useT(p);
  const bg = p.bg ?? 'ink';
  const times = p.rows.map((r, i) => lt(r.at, 0.1 + i * 0.4));
  const active = times.filter((x) => t >= x).length - 1;
  const ROW = p.rows.length > 3 ? 230 : 330, top = p.rows.length > 3 ? 320 : 400;
  const lineH = ease.out(clamp(t / 0.5)) * (ROW * (p.rows.length - 1));
  return (
    <Stage bg={bg} dur={p.dur} drift={0.015}>
      <div style={{position: 'absolute', left: 118, top: top + 50, width: 8, height: lineH, background: bg === 'ink' ? '#3A3833' : M.rule}} />
      {p.rows.map((r, i) => {
        const on = clamp((t - times[i]) / 0.18);
        const isActive = i === active;
        const size = fitSize(r.text, p.rows.length > 3 ? 84 : 104, 1080 - 200 - MSAFE.side, SERIF, 700, 64);
        return (
          <div key={i} style={{position: 'absolute', left: 0, top: top + i * ROW, width: 1080, height: ROW, opacity: on > 0 ? lerp(0.0, 1, on) * (isActive ? 1 : 0.5) : 0, transform: `translateX(${(1 - ease.out(on)) * 60}px)`}}>
            <div style={{position: 'absolute', left: 122 - 30, top: 50 - 30 + 4, width: 60, height: 60, borderRadius: 30, background: isActive ? M.green : bg === 'ink' ? '#3A3833' : M.rule, border: `8px solid ${bgColor(bg)}`, boxSizing: 'border-box'}} />
            <div style={{position: 'absolute', left: 200, top: 18, fontFamily: SANS, fontWeight: 700, fontSize: p.rows.length > 3 ? 64 : 76, letterSpacing: 4, color: M.green, textTransform: 'uppercase'}}>{r.date}</div>
            <div style={{position: 'absolute', left: 200, top: p.rows.length > 3 ? 98 : 112, fontFamily: SERIF, fontWeight: 700, fontSize: size, color: fg(bg), whiteSpace: 'nowrap', lineHeight: 1.05}}>
              <RichText text={r.text} size={size} color={fg(bg)} align="left" />
            </div>
          </div>
        );
      })}
      <Source text={p.source} bg={bg} y={1150} />
    </Stage>
  );
};
export const timelineCues = (p: TimelineP): Sfx[] => p.rows.map((r, i) => ({src: 'sfx/tick.mp3', at: tLocal(r.at, p.sceneStart, p.words, 0.1 + i * 0.4), volume: 1}));

// ---------------------------------------------------------------- quote card
type QuoteP = MgCommon & {text: string; attribution?: string; fromWord?: number; size?: number};
export const MgQuote: React.FC<QuoteP> = (p) => {
  const {t, f, fps} = useT(p);
  const bg = p.bg ?? 'cream';
  const size = p.size ?? fitSize(p.text, 132, MSAFE.w, SERIF_IT, 700);
  const qm = pop(f, fps, 0, 260, 16);
  const reveal = syncReveal(p, t, fps, p.fromWord, 0.08, 0.1);
  return (
    <Stage bg={bg} dur={p.dur}>
      <AbsoluteFill style={{display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', paddingBottom: 150}}>
        <div style={{fontFamily: SERIF, fontWeight: 700, fontSize: 380, lineHeight: 0.62, height: 210, color: M.green, transform: `scale(${qm}) rotate(${(1 - qm) * -12}deg)`}}>“</div>
        <RichText text={p.text} size={size} family={SERIF_IT} color={fg(bg)} reveal={reveal} lineHeight={1.1} ghost={0.2} />
        {p.attribution && (
          <div style={{marginTop: 50, display: 'flex', alignItems: 'center', gap: 24, opacity: clamp(t / 0.3)}}>
            <div style={{width: 70, height: 6, background: M.green}} />
            <div style={{fontFamily: SANS, fontWeight: 700, fontSize: 64, letterSpacing: 5, color: sub(bg), textTransform: 'uppercase'}}>{p.attribution}</div>
            <div style={{width: 70, height: 6, background: M.green}} />
          </div>
        )}
      </AbsoluteFill>
    </Stage>
  );
};

// ---------------------------------------------------------------- full-bleed photo (Wikimedia CC/PD only)
type PhotoP = MgCommon & {src: string; title?: string; kicker?: string; credit: string; focus?: [number, number]; push?: number};
export const MgPhoto: React.FC<PhotoP> = (p) => {
  const {f, fps, t} = useT(p);
  const k = clamp(f / (p.dur * fps));
  const s = lerp(1.04, 1.04 + (p.push ?? 0.1), k);
  const [fx, fy] = p.focus ?? [0.5, 0.45];
  const titleSize = p.title ? fitSize(p.title, 120, MSAFE.w) : 0;
  return (
    <AbsoluteFill style={{background: M.ink}}>
      <Img src={staticFile(p.src)} style={{position: 'absolute', width: '100%', height: '100%', objectFit: 'cover', objectPosition: `${fx * 100}% ${fy * 100}%`,
        transform: `scale(${s}) translate(${(0.5 - fx) * 40 * k}px, ${(0.5 - fy) * 40 * k}px)`}} />
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(17,17,17,0.25) 0%, rgba(17,17,17,0) 25%, rgba(17,17,17,0.55) 50%, rgba(17,17,17,0.92) 75%, #111 100%)'}} />
      <Center y={760} style={{alignItems: 'center'}}>
        {p.kicker && <LabelBox text={p.kicker} p={prog(f, 3, 12)} size={64} bg="ink" />}
        {p.title && (
          <div style={{marginTop: 30}}>
            <RichText text={p.title} size={titleSize} color={M.cream} reveal={(i) => clamp((t - 0.1 - i * 0.06) * fps / 5)} />
          </div>
        )}
      </Center>
      <div style={{position: 'absolute', right: MSAFE.side, top: 1150, fontFamily: SANS, fontWeight: 600, fontSize: 28, letterSpacing: 1, color: 'rgba(243,238,228,0.75)'}}>Photo: {p.credit}</div>
    </AbsoluteFill>
  );
};

export {Marker};
