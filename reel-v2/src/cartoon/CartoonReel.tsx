// CARTOON mode: characters act out the story. One generic scene type ("ct") = set + camera + actors + props, all keyframed from the spec.
// Text zones never overlap: one title OR card in the top zone (y 220-520), action in the middle, spoken captions in the pill at y 1450.
import React, {useEffect, useMemo, useState} from 'react';
import {AbsoluteFill, Audio, continueRender, delayRender, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import type {ResolvedProps, Timed} from '../Reel';
import {musicVolume, startSec, timeline} from '../Reel';
import {clamp, ease, lerp, smooth} from '../lib/anim';
import {fitSize, loadMagFonts, M, RichText, SANS, SERIF, TagLogo, Wordmark} from '../magazine/brand';
import {Sfx, Word} from '../spec';
import {CharState, Character, faceOf, INK, poseOf} from './rig';
import {PROPS} from './props';
import {FRONT, SETS} from './sets';

type Time = number | string;
export type Key = {at: Time; dur?: number; x?: number; y?: number; s?: number; rot?: number; pose?: string; face?: string; look?: [number, number]; turn?: number; hold?: Held | null; hop?: number; sit?: number; state?: string; text?: string; o?: number};
type Held = {kind: string; hand?: 'l' | 'r' | 'both'; text?: string; sub?: string; s?: number; x?: number; y?: number; w?: number; h?: number; color?: string; state?: string};
export type Actor = {who: string; x: number; y?: number; s?: number; flip?: boolean; z?: number; pose?: string; face?: string; look?: [number, number]; turn?: number; sit?: number; hold?: Held; badge?: string; cape?: string; mask?: string; hat?: string; keys?: Key[]; at?: Time; dance?: boolean; seed?: number};
export type PropSpec = {kind: string; x: number; y: number; s?: number; rot?: number; z?: number; at?: Time; out?: Time; flip?: boolean; text?: string; sub?: string; color?: string; w?: number; h?: number; n?: number; state?: string; enter?: 'pop' | 'drop' | 'rise' | 'none'; keys?: Key[]; actor?: Actor; frame?: 'window' | 'tv'};
type CamKey = {at: Time; x?: number; y?: number; z?: number; dur?: number};
type Title = {text: string; at?: Time; out?: Time; size?: number; y?: number; box?: string; color?: string};
type Counter = {value: number; from?: number; decimals?: number; prefix?: string; suffix?: string; at?: Time; dur?: number; label?: string; y?: number};
export type CtScene = Timed & {set: string; cam?: CamKey[]; actors?: Actor[]; props?: PropSpec[]; title?: Title; counter?: Counter; source?: string; shake?: Time; flash?: Time; sfx?: {src: string; at: Time; volume?: number}[]; front?: boolean};

/** scene-local seconds: number = seconds after the scene start, "w12-0.1" = word time */
const loc = (v: Time | undefined, s: {t0: number}, words: Word[], d = 0) => (v === undefined ? d : typeof v === 'number' ? v : startSec(v, words) - s.t0);
/** under-damped spring 0..1 with a little overshoot: gives anticipation-free but lively moves */
const spr = (dt: number, w = 13, z = 0.55) => { if (dt <= 0) return 0; const wd = w * Math.sqrt(1 - z * z); return 1 - Math.exp(-z * w * dt) * (Math.cos(wd * dt) + ((z * w) / wd) * Math.sin(wd * dt)); };
const mix = <T extends object>(a: T, b: T, k: number): T => { const o: Record<string, number> = {}; for (const i in a) o[i] = lerp((a as Record<string, number>)[i], (b as Record<string, number>)[i], k); return o as T; };

type K = Key & {t: number};
const track = (keys: K[], t: number, base: number, f: 'x' | 'y' | 's' | 'rot' | 'turn' | 'sit' | 'o') => keys.reduce((v, k) => (k[f] === undefined || t <= k.t ? v : lerp(v, k[f] as number, k.dur ? (f === 'x' || f === 'y' ? clamp((t - k.t) / k.dur) : smooth((t - k.t) / k.dur)) : spr(t - k.t))), base);

const heldNode = (h: Held | null | undefined, t: number, flip?: boolean) => (hand: 'l' | 'r' | 'both') => {
  if (!h || (h.hand ?? 'both') !== hand) return null;
  const P = PROPS[h.kind]; if (!P) throw new Error('Unknown prop ' + h.kind);
  return <g transform={`translate(${h.x ?? 0} ${h.y ?? 0}) scale(${(flip ? -1 : 1) * (h.s ?? 1)} ${h.s ?? 1})`}><P t={t} a={t} {...h} /></g>;
};

const ActorView: React.FC<{a: Actor; sc: CtScene; t: number; words: Word[]; talkOf: (who: string) => number}> = ({a, sc, t, words, talkOf}) => {
  const from = loc(a.at, sc, words, -1);
  if (t < from) return null;
  const keys: K[] = (a.keys ?? []).map((k) => ({...k, t: loc(k.at, sc, words)}));
  let pose = {...poseOf(a.pose), sit: a.sit ?? 0}, face = faceOf(a.face), look: [number, number] = a.look ?? [0, 0], hold: Held | null | undefined = a.hold, turn = a.turn;
  let hop = 0, walk = 0, phase = 0;
  for (const k of keys) {
    if (k.hop && t < k.t && t > k.t - 0.13) pose = {...pose, squash: pose.squash + 0.1 * Math.sin(((t - k.t + 0.13) / 0.13) * Math.PI)}; // crouch before a jump
    if (t < k.t) continue;
    const s = spr(t - k.t);
    if (k.pose) pose = mix(pose, {...poseOf(k.pose), sit: pose.sit}, s);
    if (k.face) face = mix(face, faceOf(k.face), spr(t - k.t, 17, 0.7));
    if (k.look) look = [lerp(look[0], k.look[0], smooth((t - k.t) / 0.14)), lerp(look[1], k.look[1], smooth((t - k.t) / 0.14))];
    if (k.hold !== undefined) hold = k.hold;
    if (k.hop) { const d = 0.42, q = (t - k.t) / d; if (q < 1) hop = -k.hop * 4 * q * (1 - q); else pose = {...pose, squash: pose.squash + 0.12 * Math.exp(-(q - 1) * 9) * Math.cos((q - 1) * 9)}; }
    if (k.x !== undefined && k.dur) { const q = (t - k.t) / k.dur; if (q < 1.12) { walk = clamp(q * 6) * clamp((1.12 - q) * 7); } phase += clamp(q) * Math.max(2, Math.round((k.dur * 2.6))) * Math.PI; }
  }
  if (turn !== undefined || keys.some((k) => k.turn !== undefined)) pose.turn = track(keys, t, turn ?? pose.turn, 'turn');
  pose.sit = clamp(track(keys, t, a.sit ?? 0, 'sit'));
  if (a.dance) { const b = t * Math.PI * 3.3; pose = {...pose, lean: pose.lean + Math.sin(b / 2) * 7, dy: pose.dy - Math.abs(Math.sin(b / 2)) * 26, tilt: pose.tilt - Math.sin(b / 2) * 8, squash: pose.squash + Math.cos(b) * 0.025, lx: pose.lx + Math.sin(b / 2) * 22, rx: pose.rx + Math.sin(b / 2) * 22}; }
  const x = track(keys, t, a.x, 'x'), y = track(keys, t, a.y ?? 1330, 'y') + hop, s = track(keys, t, a.s ?? 1.2, 's'), rot = track(keys, t, 0, 'rot');
  const st: CharState = {pose, face, look, walk, phase, talk: talkOf(a.who)};
  const seed = a.seed ?? (a.who.length * 7 + a.x * 0.013);
  return (
    <g>
      <ellipse cx={x} cy={(y - hop) + 4} rx={(104 + hop * 0.2) * s} ry={15 * s} fill="rgba(23,19,15,0.22)" />
      <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${(a.flip ? -1 : 1) * s} ${s})`}>
        <Character who={a.who} s={st} t={t + seed} seed={seed} badge={a.badge} cape={a.cape} mask={a.mask} flip={a.flip} held={hold ? heldNode(hold, t, a.flip) : undefined} />
      </g>
    </g>
  );
};

const PropView: React.FC<{p: PropSpec; i: number; sc: CtScene; t: number; words: Word[]; talkOf: (who: string) => number}> = ({p, i, sc, t, words, talkOf}) => {
  const at = loc(p.at, sc, words, -5), out = loc(p.out, sc, words, 1e9);
  if (t < at || t >= out + 0.2) return null;
  const keys: K[] = (p.keys ?? []).map((k) => ({...k, t: loc(k.at, sc, words)}));
  const a = t - at, e = p.at === undefined ? 'none' : p.enter ?? 'pop', k = spr(a, 15, 0.5), gone = 1 - ease.in(clamp((t - out) / 0.2));
  let state = p.state, text = p.text; for (const q of keys) if (t >= q.t) { state = q.state ?? state; text = q.text ?? text; }
  const x = track(keys, t, p.x, 'x'), y = track(keys, t, p.y, 'y') + (e === 'drop' ? -Math.max(0, 1 - k) * 900 : e === 'rise' ? (1 - k) * 900 : 0);
  const s = track(keys, t, p.s ?? 1, 's') * (e === 'pop' ? Math.max(0.001, k) : 1) * gone, rot = track(keys, t, p.rot ?? 0, 'rot');
  const tf = `translate(${x} ${y}) rotate(${rot}) scale(${(p.flip ? -1 : 1) * s} ${s})`;
  if (p.kind === 'window') {
    const w = p.w ?? 380, h = p.h ?? 400, id = `win${sc.idx}_${i}`, on = p.at === undefined ? 1 : clamp(a / 0.08);
    return (
      <g transform={`translate(${p.x} ${p.y}) scale(${1 + 0.05 * (1 - clamp(k)) * on})`}>
        <clipPath id={id}><rect x={-w / 2} y={-h} width={w} height={h} /></clipPath>
        <g clipPath={`url(#${id})`}><rect x={-w / 2} y={-h} width={w} height={h} fill={p.color ?? '#F7CF9A'} /><g opacity={0.35 + 0.12 * Math.sin(t * 11 + i)}><rect x={-w / 2} y={-h} width={w} height={h} fill="#FF8F6B" /></g>
          {p.actor && <ActorView a={{...p.actor, at: undefined}} sc={sc} t={Math.max(0, a)} words={words} talkOf={talkOf} />}</g>
        {p.frame === 'tv' ? <g fill="none"><rect x={-w / 2 - 12} y={-h - 12} width={w + 24} height={h + 24} rx={22} stroke={INK} strokeWidth={38} /><rect x={-w / 2 - 12} y={-h - 12} width={w + 24} height={h + 24} rx={22} stroke="#3A3842" strokeWidth={24} /><path d={`M-60 ${28} l-40 60 h200 l-40 -60 Z`} fill="#3A3842" stroke={INK} strokeWidth={7} /></g> : <><rect x={-w / 2} y={-h} width={w} height={h} fill="none" stroke={INK} strokeWidth={9} /><rect x={-w / 2 - 18} y={-6} width={w + 36} height={26} rx={6} fill="#F3EEE4" stroke={INK} strokeWidth={7} /></>}
        {text && <g transform={`translate(0 ${-h + 6})`}><rect x={-105} y={-36} width={210} height={62} rx={31} fill={M.green} stroke={INK} strokeWidth={6} /><text y={11} textAnchor="middle" fontFamily={SANS} fontWeight={700} fontSize={44} fill="#fff">{text}</text></g>}
      </g>
    );
  }
  const P = PROPS[p.kind]; if (!P) throw new Error(`Unknown prop "${p.kind}". Use one of: window, ${Object.keys(PROPS).join(', ')}`);
  return <g transform={tf}><P {...p} state={state} text={text} t={t} a={p.at === undefined ? t : a} /></g>;
};

const Scene: React.FC<{sc: CtScene; words: Word[]; talkOf: (who: string, abs: number) => number}> = ({sc, words, talkOf}) => {
  const f = useCurrentFrame(), {fps} = useVideoConfig(), t = f / fps, dur = sc.t1 - sc.t0;
  const SetView = SETS[sc.set]; if (!SetView) throw new Error(`Unknown set "${sc.set}". Use one of: ${Object.keys(SETS).join(', ')}`);
  // camera: keyframes + a slow push so nothing is ever frozen
  let cx = 540, cy = 960, z = 1;
  (sc.cam ?? []).forEach((c, i) => { const ct = loc(c.at, sc, words), k = i === 0 && ct <= 0 ? 1 : c.dur ? smooth((t - ct) / c.dur) : clamp(spr(t - ct, 17, 0.62), 0, 1.2); cx = lerp(cx, c.x ?? cx, k); cy = lerp(cy, c.y ?? cy, k); z = lerp(z, c.z ?? z, k); });
  z *= 1 + 0.035 * clamp(t / Math.max(1, dur));
  const sh = sc.shake === undefined ? -1 : t - loc(sc.shake, sc, words), amp = sh >= 0 ? 26 * Math.exp(-sh * 7) : 0;
  const fl = sc.flash === undefined ? -1 : t - loc(sc.flash, sc, words);
  const items = [
    ...(sc.props ?? []).map((p, i) => ({z: p.z ?? 5, n: <PropView key={'p' + i} p={p} i={i} sc={sc} t={t} words={words} talkOf={(w) => talkOf(w, sc.t0 + t)} />})),
    ...(sc.actors ?? []).map((a, i) => ({z: a.z ?? 10, n: <ActorView key={'a' + i} a={a} sc={sc} t={t} words={words} talkOf={(w) => talkOf(w, sc.t0 + t)} />})),
  ].sort((a, b) => a.z - b.z);
  const Front = FRONT[sc.set], fz = 1 + (z - 1) * 0.8;
  return (
    <AbsoluteFill style={{background: INK}}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{position: 'absolute'}}>
        <g transform={`translate(${540 + Math.sin(sh * 70) * amp} ${960 + Math.cos(sh * 83) * amp}) scale(${z}) translate(${-cx} ${-cy})`}>
          <SetView t={t} />
          {items.map((i) => i.n)}
        </g>
      </svg>
      {Front && sc.front !== false && <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{position: 'absolute', filter: 'blur(3px)'}}><g transform={`translate(${540 + Math.sin(sh * 70) * amp * 1.4} 960) scale(${fz}) translate(${-540 - (cx - 540) * 1.5} ${-960 - (cy - 960) * 0.6 + (fz - 1) * -420})`}><Front t={t} /></g></svg>}
      <AbsoluteFill style={{background: 'radial-gradient(120% 78% at 50% 44%, rgba(255,240,200,0.13) 0%, rgba(255,240,200,0) 45%, rgba(25,10,40,0.42) 100%)'}} />
      {sc.title && <TitleView o={sc.title} at={loc(sc.title.at, sc, words, -5)} out={loc(sc.title.out, sc, words, 1e9)} t={t} />}
      {sc.counter && <CounterView c={sc.counter} at={loc(sc.counter.at, sc, words, 0)} t={t} />}
      {sc.source && <div style={{position: 'absolute', left: 0, right: 0, top: 1552, textAlign: 'center', fontFamily: SANS, fontWeight: 600, fontSize: 32, color: '#fff'}}><span style={{background: 'rgba(23,19,15,0.72)', borderRadius: 10, padding: '4px 16px'}}>{sc.source}</span></div>}
      {fl >= 0 && fl < 0.2 && <AbsoluteFill style={{background: '#fff', opacity: (1 - fl / 0.2) * 0.85}} />}
    </AbsoluteFill>
  );
};

/** top-zone headline on a solid card (always readable on any set) */
const TitleView: React.FC<{o: Title; at: number; out: number; t: number}> = ({o, at, out, t}) => {
  if (t < at || t > out) return null;
  const k = at < 0 ? 1 : spr(t - at, 15, 0.55), size = fitSize(o.text, o.size ?? 104, 900), ink = o.box === 'ink';
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: o.y ?? 236, display: 'flex', justifyContent: 'center', transform: `scale(${k}) rotate(${(1 - k) * -8 - 1.2}deg)`}}>
      <div style={{background: ink ? INK : '#fff', border: `8px solid ${INK}`, borderRadius: 26, padding: '20px 40px 26px', boxShadow: `10px 12px 0 ${ink ? M.green : INK}`}}>
        <RichText text={o.text} size={size} color={ink ? M.cream : INK} lineHeight={1.02} />
      </div>
    </div>
  );
};
const CounterView: React.FC<{c: Counter; at: number; t: number}> = ({c, at, t}) => {
  if (t < at) return null;
  const k = spr(t - at, 15, 0.5), q = ease.out(clamp((t - at) / (c.dur ?? 1.2))), v = lerp(c.from ?? 0, c.value, q).toFixed(c.decimals ?? 0), full = `${c.prefix ?? ''}${c.value.toFixed(c.decimals ?? 0)}${c.suffix ?? ''}`;
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: c.y ?? 226, display: 'flex', flexDirection: 'column', alignItems: 'center', transform: `scale(${k * (1 + 0.05 * Math.max(0, Math.sin(clamp((t - at - (c.dur ?? 1.2)) / 0.3) * Math.PI)))})`}}>
      <div style={{background: '#fff', border: `8px solid ${INK}`, borderRadius: 30, padding: '0 46px 14px', boxShadow: `10px 12px 0 ${INK}`, fontFamily: SERIF, fontWeight: 700, fontSize: Math.min(230, fitSize(full, 230, 820)), lineHeight: 1.1, color: INK, fontVariantNumeric: 'lining-nums tabular-nums', whiteSpace: 'nowrap'}}>
        <span style={{color: M.green}}>{c.prefix}</span>{v}<span style={{color: M.green}}>{c.suffix}</span>
      </div>
      {c.label && <div style={{marginTop: -10, background: M.green, border: `7px solid ${INK}`, borderRadius: 14, padding: '6px 26px', fontFamily: SANS, fontWeight: 700, fontSize: 52, color: '#fff', textTransform: 'uppercase', whiteSpace: 'nowrap'}}>{c.label}</div>}
    </div>
  );
};

// ---------------------------------------------------------------- captions: what is being said, in a pill; each character has a colour
const WHO_COLOR: Record<string, string> = {n: INK, max: '#0B7F58', mia: '#B26A00', boss: '#B3261E'};
type Line = {who: string; s: number; e: number; w0: number; w1: number};
type G = {who: string; s: number; e: number; toks: {text: string; s: number}[]};
const groupsOf = (words: Word[], lines: Line[], cfg: ResolvedProps['captions']): G[] => {
  const rep = new Map((cfg?.replace ?? []).map((r) => [r.from, r])), out: G[] = [];
  for (const l of lines) {
    let cur: G | null = null;
    for (let i = l.w0; i <= l.w1; i++) {
      const r = rep.get(i), s = words[i][1], end = r ? r.to : i, raw = words[end][0], text = r ? r.text : words[i][0].replace(/["“”]/g, '').replace(/[,;:]+$/, '').replace(/^([^.]+)\.+$/, '$1');
      const len = cur ? cur.toks.reduce((a, x) => a + x.text.length + 1, 0) + text.length : 0;
      if (cur && (cur.toks.length >= (cfg?.maxWords ?? 3) || len > 18)) cur = null;
      if (!cur) { cur = {who: l.who, s, e: 0, toks: []}; out.push(cur); }
      cur.toks.push({text, s}); cur.e = words[end][2]; i = end;
      if (/[.?!:,;]["”]?$/.test(raw)) cur = null;
    }
  }
  return out;
};
const Captions: React.FC<{groups: G[]; t: number}> = ({groups, t}) => {
  const i = groups.findIndex((g, k) => t >= g.s - 0.05 && t < Math.min((groups[k + 1]?.s ?? 1e9) - 0.05, g.e + 0.35));
  if (i < 0) return null;
  const g = groups[i], k = t < 0.2 ? 1 : spr(t - g.s + 0.09, 22, 0.6), txt = g.toks.map((x) => x.text).join(' ').toUpperCase();
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: 1428, display: 'flex', justifyContent: 'center'}}>
      <div style={{background: WHO_COLOR[g.who] ?? INK, border: g.who === 'n' ? undefined : '7px solid #fff', borderRadius: 28, padding: '10px 36px 14px', fontFamily: SANS, fontWeight: 700, fontSize: txt.length > 17 ? 74 : 86, lineHeight: 1.1, color: '#fff', whiteSpace: 'nowrap', textTransform: 'uppercase', transform: `scale(${lerp(0.86, 1, k)})`}}>
        {g.toks.map((x, j) => { const on = t >= x.s - 0.04 && (j === g.toks.length - 1 || t < g.toks[j + 1].s - 0.04); return <span key={j} style={{color: on ? '#FFD75A' : '#fff'}}>{x.text}{j < g.toks.length - 1 ? ' ' : ''}</span>; })}
      </div>
    </div>
  );
};

const EndMark: React.FC<{handle: string}> = ({handle}) => {
  const f = useCurrentFrame(), k = spr(f / 30, 14, 0.6);
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: 236, display: 'flex', justifyContent: 'center', transform: `translateY(${(1 - k) * -500}px)`}}>
      <div style={{background: M.cream, border: `8px solid ${INK}`, borderRadius: 28, padding: '26px 40px 22px', boxShadow: `10px 12px 0 ${M.green}`, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
        <div style={{display: 'flex', alignItems: 'center', gap: 24}}><TagLogo w={116} /><Wordmark size={72} color={INK} /></div>
        <div style={{marginTop: 12, fontFamily: SANS, fontWeight: 700, fontSize: 54, color: M.green}}>{handle}</div>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------- reel
const PROP_SFX: Record<string, Sfx> = {bill: {src: 'sfx/paper-unroll.mp3', at: 0, volume: 0.6}, crown: {src: 'sfx/coin-ding.mp3', at: 0.15, volume: 0.5}, coinRain: {src: 'sfx/cash-register.mp3', at: 0, volume: 0.45}, window: {src: 'sfx/pop.mp3', at: 0, volume: 0.6}};
export const CartoonReel: React.FC<ResolvedProps> = (p) => {
  const frame = useCurrentFrame(), {fps, durationInFrames} = useVideoConfig(), t = frame / fps;
  const [ready, setReady] = useState(typeof document === 'undefined');
  const [hold] = useState(() => (typeof document === 'undefined' ? null : delayRender('cartoon fonts')));
  useEffect(() => { loadMagFonts().then(() => setReady(true)); }, []);
  useEffect(() => { if (ready && hold !== null) continueRender(hold); }, [ready, hold]);
  const tl = useMemo(() => timeline(p, fps) as CtScene[], [p, fps]);
  const lines = (p as {lines?: Line[]}).lines ?? [], env = (p as {env?: number[]}).env ?? [];
  const groups = useMemo(() => groupsOf(p.words, lines.length ? lines : [{who: 'n', s: 0, e: 1e9, w0: 0, w1: p.words.length - 1}], p.captions), [p]);
  const talkOf = (who: string, abs: number) => { const l = lines.find((x) => x.who === who && abs >= x.s && abs <= x.e); if (!l) return 0; const f = abs * 30, i = Math.floor(f); return clamp(lerp(env[i] ?? 0, env[i + 1] ?? 0, f - i) * 1.25); };
  const cues = useMemo(() => {
    const c: Sfx[] = [];
    tl.forEach((s, i) => {
      if (i) c.push({src: 'sfx/whoosh.mp3', at: s.t0 - 0.08, volume: 0.22});
      (s.props ?? []).forEach((q) => { if (q.at !== undefined) { const d = PROP_SFX[q.kind] ?? {src: 'sfx/pop.mp3', at: 0, volume: 0.35}; c.push({...d, at: s.t0 + loc(q.at, s, p.words)}); } });
      if (s.title?.at !== undefined) c.push({src: 'sfx/snap.mp3', at: s.t0 + loc(s.title.at, s, p.words), volume: 0.4});
      if (s.counter) c.push({src: 'sfx/counter-roll.mp3', at: s.t0 + loc(s.counter.at, s, p.words, 0), volume: 0.4});
      if (s.shake !== undefined) c.push({src: 'sfx/hit.mp3', at: s.t0 + loc(s.shake, s, p.words), volume: 0.5});
      (s.sfx ?? []).forEach((q) => c.push({src: q.src, at: s.t0 + loc(q.at, s, p.words), volume: q.volume}));
    });
    return c.filter((a, i) => !c.slice(0, i).some((b) => b.src === a.src && Math.abs(a.at - b.at) < 0.1));
  }, [tl, p]);
  // comic timing: the music stops dead in these windows
  const mutes = useMemo(() => (p.music?.mute ?? []).map(([a, b]) => [startSec(a, p.words), startSec(b, p.words)] as const), [p]);
  const endCfg = p.end, endF = durationInFrames - Math.round((endCfg === false ? 0 : endCfg?.dur ?? 1.6) * fps);
  if (!ready) return <AbsoluteFill style={{background: M.cream}} />;
  const cur = tl.findIndex((s) => frame >= s.f0 && frame < s.f1);
  return (
    <AbsoluteFill style={{background: INK}}>
      {tl.map((s, i) => {
        if (i !== cur && i !== cur - 1) return <Sequence key={i} from={s.f0} durationInFrames={Math.max(1, s.f1 - s.f0)}><span /></Sequence>;
        const local = frame - s.f0, kind = (s.transition as string) ?? (i ? 'slide' : 'cut'), q = ease.out(clamp(local / 9));
        if (i === cur - 1 && frame - tl[cur].f0 >= 13) return null;
        const tf = i === cur && kind === 'slide' ? `translateX(${(1 - q) * 1080}px)` : i === cur && kind === 'punch' ? `scale(${lerp(1.18, 1, ease.out(clamp(local / 7)))})` : undefined;
        const iris = i === cur && kind === 'iris' && local < 13 ? `circle(${smooth(local / 12) * 1150}px at 540px 900px)` : undefined;
        return <Sequence key={i} from={s.f0} durationInFrames={s.f1 - s.f0 + 13}><AbsoluteFill style={{transform: tf, clipPath: iris, overflow: 'hidden', boxShadow: tf ? '-30px 0 60px rgba(0,0,0,0.35)' : undefined}}><Scene sc={s} words={p.words} talkOf={talkOf} /></AbsoluteFill></Sequence>;
      })}
      <Captions groups={groups} t={t} />
      {endCfg !== false && <Sequence from={endF} layout="none"><EndMark handle={endCfg?.handle ?? '@behindthebrand.explained'} /></Sequence>}
      <div style={{position: 'absolute', left: 0, top: 0, height: 10, width: `${((frame + 1) / durationInFrames) * 100}%`, background: M.green}} />
      <Audio src={staticFile(p.voice.src)} volume={p.voice.volume ?? 1} />
      {p.music && <Audio src={staticFile(p.music.src)} startFrom={Math.round((p.music.offset ?? 0) * fps)} volume={(f) => musicVolume(f / fps, p.words, p.music!, p.durationSec) * (mutes.some(([a, b]) => f / fps >= a && f / fps < b) ? 0 : 1)} />}
      {cues.map((c, i) => <Sequence key={'s' + i} from={Math.max(0, Math.round(c.at * fps))} durationInFrames={Math.round(2 * fps)} layout="none"><Audio src={staticFile(c.src)} volume={(c.volume ?? 0.3) * (p.sfxVolume ?? 1)} /></Sequence>)}
    </AbsoluteFill>
  );
};
