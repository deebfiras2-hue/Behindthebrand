// MAGAZINE mode compositor: hard cuts with punch-in / slide-wipe, big word captions, green progress bar,
// end wordmark over the final scene, voice + ducked music + SFX.
import React, {useEffect, useMemo, useState} from 'react';
import {AbsoluteFill, Audio, continueRender, delayRender, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Sfx, Word} from '../spec';
import {clamp, ease, lerp, pop} from '../lib/anim';
import type {ResolvedProps, Timed} from '../Reel';
import {musicVolume, timeline} from '../Reel';
import {SCENES} from '../scenes';
import {Bg, CAPTION_Y, loadMagFonts, M, SANS, TagLogo, Wordmark} from './brand';

const TAIL = 8; // frames a scene stays under the next one (for slide-wipes)
const CAPTION_DEFAULT: Record<string, boolean> = {'mg-hook': false, 'mg-statement': false, 'mg-quote': false};
const BG_DEFAULT: Record<string, Bg> = {'mg-hook': 'cream', 'mg-statement': 'ink', 'mg-quote': 'cream', 'mg-receipt': 'ink', 'mg-timeline': 'ink'};
export const sceneBg = (s: {type: string; bg?: unknown}, i: number): Bg => (s.bg as Bg) ?? BG_DEFAULT[s.type] ?? (i % 2 ? 'ink' : 'cream');

const TRANS_SFX: Record<string, Sfx | null> = {
  punch: {src: 'sfx/whoosh.mp3', at: -0.06, volume: 0.26},
  slide: {src: 'sfx/whoosh-fast.mp3', at: -0.1, volume: 0.2},
  cut: null,
};

// ---------------------------------------------------------------- captions
type CTok = {text: string; s: number; e: number; green: boolean; brk: boolean};
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9$.%\-']/g, '').replace(/\.$/, '');
const buildToks = (words: Word[], cfg: ResolvedProps['captions']): CTok[] => {
  const rep = new Map((cfg?.replace ?? []).map((r) => [r.from, r]));
  const green = new Set(((cfg as {green?: string[]})?.green ?? cfg?.red ?? []).map(norm));
  const out: CTok[] = [];
  for (let i = 0; i < words.length; i++) {
    const r = rep.get(i);
    let text = words[i][0], e = words[i][2], last = text;
    const s = words[i][1];
    if (r) {
      text = r.text; e = words[r.to][2]; last = words[r.to][0]; i = r.to;
    }
    out.push({text: text.replace(/[,;:]$/, ''), s, e, green: green.has(norm(text)), brk: /[.?!:,;]$/.test(last)});
  }
  return out;
};
type Group = {toks: CTok[]; s: number; e: number};
const buildGroups = (toks: CTok[], maxWords = 3, maxChars = 16): Group[] => {
  const gs: Group[] = [];
  let cur: CTok[] = [];
  const flush = () => { if (cur.length) gs.push({toks: cur, s: cur[0].s, e: cur[cur.length - 1].e}); cur = []; };
  for (const t of toks) {
    const len = cur.reduce((a, x) => a + x.text.length + 1, 0) + t.text.length;
    if (cur.length && (cur.length >= maxWords || len > maxChars || t.s - cur[cur.length - 1].e > 0.35)) flush();
    cur.push(t);
    if (t.brk) flush();
  }
  flush();
  return gs;
};

const MagCaptions: React.FC<{words: Word[]; cfg: ResolvedProps['captions']; bgAt: (t: number) => Bg; hidden: (t: number) => boolean}> = ({words, cfg, bgAt, hidden}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const groups = useMemo(() => buildGroups(buildToks(words, cfg), cfg?.maxWords ?? 3), [words, cfg]);
  const gi = groups.findIndex((g, i) => t >= g.s - 0.04 && t < Math.min(groups[i + 1]?.s ?? 1e9, g.e + 0.4));
  if (gi < 0 || hidden(t)) return null;
  const g = groups[gi];
  const bg = bgAt(t);
  const color = bg === 'ink' ? M.cream : M.ink;
  const shadow = bg === 'ink' ? '0 4px 22px rgba(0,0,0,0.75), 0 2px 4px rgba(0,0,0,0.6)' : '0 3px 18px rgba(243,238,228,0.95), 0 1px 2px rgba(243,238,228,0.9)';
  const sp = pop(frame, fps, Math.round((g.s - 0.04) * fps), 420, 22);
  const size = (cfg as {size?: number})?.size ?? 80;
  return (
    <div style={{position: 'absolute', left: 60, right: 60, top: (cfg?.y ?? CAPTION_Y) - size / 2, textAlign: 'center', fontFamily: SANS, fontWeight: 700, fontSize: size, lineHeight: 1.1,
      letterSpacing: 1, textTransform: 'uppercase', color, textShadow: shadow, transform: `scale(${lerp(0.9, 1, sp)})`}}>
      {g.toks.map((k, i) => {
        const active = t >= k.s - 0.03 && (t < k.e + 0.05 || i === g.toks.length - 1 || t < g.toks[i + 1].s);
        return (
          <span key={i} style={{color: active || k.green ? M.green : undefined, opacity: t >= k.s - 0.06 ? 1 : 0.35}}>
            {k.text}
            {i < g.toks.length - 1 ? ' ' : ''}
          </span>
        );
      })}
    </div>
  );
};

// ---------------------------------------------------------------- end sign-off over the final scene
const EndMark: React.FC<{bg: Bg; handle: string}> = ({bg, handle}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const k = pop(frame, fps, 0, 260, 20);
  const color = bg === 'ink' ? M.cream : M.ink;
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', left: 0, right: 0, top: 1250, display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: clamp(k * 1.5), transform: `translateY(${(1 - k) * 60}px)`}}>
        <div style={{display: 'flex', alignItems: 'center', gap: 26}}>
          <TagLogo w={124} />
          <Wordmark size={78} color={color} />
        </div>
        <div style={{marginTop: 26, fontFamily: SANS, fontWeight: 700, fontSize: 64, letterSpacing: 2, color: M.green}}>{handle}</div>
      </div>
    </AbsoluteFill>
  );
};

const ProgressBar: React.FC<{total: number}> = ({total}) => {
  const frame = useCurrentFrame();
  return <div style={{position: 'absolute', left: 0, top: 0, height: 6, width: `${clamp((frame + 1) / total) * 100}%`, background: M.green}} />;
};

// ---------------------------------------------------------------- reel
export const collectMagSfx = (p: ResolvedProps, tl: Timed[]): Sfx[] => {
  const cues: Sfx[] = [];
  tl.forEach((s, i) => {
    const k = (s.transition as string) ?? (i === 0 ? 'cut' : 'punch');
    const d = TRANS_SFX[k] ?? null;
    if (d && i > 0) cues.push({...d, at: s.t0 + d.at});
    const def = SCENES[s.type];
    if (def?.cues) def.cues({...s, sceneStart: s.t0, words: p.words, theme: p.theme}, s.t1 - s.t0, p.words).forEach((c) => cues.push({...c, at: s.t0 + c.at}));
  });
  (p.sfx ?? []).forEach((c) => cues.push(c));
  cues.sort((a, b) => a.at - b.at);
  return cues.filter((c, i) => !cues.slice(0, i).some((o) => o.src === c.src && Math.abs(o.at - c.at) < 0.1));
};

export const MagReel: React.FC<ResolvedProps> = (p) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();
  const [ready, setReady] = useState(typeof document === 'undefined');
  const [hold] = useState(() => (typeof document === 'undefined' ? null : delayRender('magazine layout')));
  useEffect(() => { loadMagFonts().then(() => setReady(true)); }, []);
  useEffect(() => { if (ready && hold !== null) continueRender(hold); }, [ready, hold]);
  const tl = useMemo(() => timeline(p, fps), [p, fps]);
  const cues = useMemo(() => collectMagSfx(p, tl), [p, tl]);
  const bgs = useMemo(() => tl.map((s, i) => sceneBg(s, i)), [tl]);
  const sceneAt = (t: number) => {
    let k = 0;
    tl.forEach((s, i) => { if (t >= s.t0) k = i; });
    return k;
  };
  const capHidden = useMemo(() => {
    const ranges = tl.filter((s) => (s.captions ?? CAPTION_DEFAULT[s.type] ?? true) === false).map((s) => [s.t0, s.t1]);
    return (t: number) => ranges.some(([a, b]) => t >= a - 0.02 && t < b - 0.02);
  }, [tl]);
  const endCfg = (p as {end?: {dur?: number; handle?: string} | false}).end;
  const endDur = endCfg === false ? 0 : endCfg?.dur ?? 1.0;
  const endF = durationInFrames - Math.round(endDur * fps);
  if (!ready) return <AbsoluteFill style={{background: M.cream}} />;
  return (
    <AbsoluteFill style={{background: M.ink}}>
      {tl.map((s, i) => {
        const def = SCENES[s.type];
        if (!def) throw new Error('Unknown scene type ' + s.type);
        const inKind = (s.transition as string) ?? (i === 0 ? 'cut' : 'punch');
        const local = frame - s.f0;
        let tf = '';
        if (inKind === 'punch') tf = `scale(${lerp(1.08, 1, ease.out(clamp(local / 6)))})`;
        if (inKind === 'slide') tf = `translateX(${(1 - ease.out(clamp(local / 7))) * 1080}px)`;
        if (inKind === 'slideUp') tf = `translateY(${(1 - ease.out(clamp(local / 7))) * 1920}px)`;
        const Comp = def.component;
        return (
          <Sequence key={i} from={s.f0} durationInFrames={s.f1 - s.f0 + (i < tl.length - 1 ? TAIL : 0)} name={`${i}:${s.type}`}>
            <AbsoluteFill style={{transform: tf || undefined, overflow: 'hidden'}}>
              <Comp {...s} bg={bgs[i]} theme={p.theme} dur={s.t1 - s.t0} words={p.words} sceneStart={s.t0} />
            </AbsoluteFill>
          </Sequence>
        );
      })}
      <MagCaptions words={p.words} cfg={p.captions} bgAt={(t) => bgs[sceneAt(t)]} hidden={(t) => capHidden(t) || frame >= endF} />
      {endDur > 0 && (
        <Sequence from={endF} layout="none">
          <EndMark bg={bgs[bgs.length - 1]} handle={(endCfg && endCfg.handle) || '@behindthebrand.explained'} />
        </Sequence>
      )}
      <ProgressBar total={durationInFrames} />
      <Audio src={staticFile(p.voice.src)} volume={p.voice.volume ?? 1} />
      {p.music && (
        <Audio src={staticFile(p.music.src)} startFrom={Math.round((p.music.offset ?? 0) * fps)} volume={(f) => musicVolume(f / fps, p.words, p.music!, p.durationSec)} />
      )}
      {cues.map((c, i) => (
        <Sequence key={'s' + i} from={Math.max(0, Math.round(c.at * fps))} durationInFrames={Math.round(2 * fps)} layout="none">
          <Audio src={staticFile(c.src)} volume={(c.volume ?? 0.3) * (p.sfxVolume ?? 1)} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
