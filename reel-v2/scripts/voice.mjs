#!/usr/bin/env node
// Never-silent voice for Behind The Brand reels.
// usage: node scripts/voice.mjs <id> <script.txt> [--tempo 1.1] [--max-gap 0.32] [--engine auto|elevenlabs|edge]
//
// 1. ElevenLabs (config ../config/voice.json "main": Jon, eleven_v3, /with-timestamps) -> per-character alignment.
// 2. If ElevenLabs fails for ANY reason (no key, payment, quota, network, empty/silent audio) -> edge-tts
//    (en-US-AndrewMultilingualNeural, rate +8%) with WordBoundary events (scripts/edge_voice.py; pip install edge-tts).
// 3. Post: long pauses shortened to --max-gap, optional atempo, loudnorm -16 LUFS, 44.1 kHz mp3.
// Writes public/<id>/voice.mp3, public/<id>/words.json ([[word, start, end], ...]) and public/<id>/voice.meta.json,
// and prints "VOICE ENGINE: <engine>". Exits 1 only if BOTH engines fail (never render a silent reel).
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const proj = path.resolve(here, '..');
const root = path.resolve(proj, '..');
const args = process.argv.slice(2);
const opt = (k, d) => (args.indexOf(k) >= 0 ? args[args.indexOf(k) + 1] : d);
const pos = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--')));
const [id, scriptFile] = pos;
if (!id || !scriptFile) {
  console.error('usage: node scripts/voice.mjs <id> <script.txt> [--tempo 1.1] [--max-gap 0.32] [--engine auto|elevenlabs|edge]');
  process.exit(1);
}
const tempo = parseFloat(opt('--tempo', '1.0'));
const maxGap = parseFloat(opt('--max-gap', '0.32'));
const engine = opt('--engine', 'auto');
const text = fs.readFileSync(scriptFile, 'utf8').trim();
const outDir = path.join(proj, 'public', id);
fs.mkdirSync(outDir, {recursive: true});
const tmp = fs.mkdtempSync(path.join(outDir, '.voice-'));
const sh = (cmd, a) => execFileSync(cmd, a, {encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']});

const probeDur = (f) => parseFloat(sh('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]));
const meanDb = (f) => {
  const e = execFileSync('bash', ['-c', `ffmpeg -hide_banner -nostats -i "${f}" -af volumedetect -f null - 2>&1 | grep mean_volume || true`], {encoding: 'utf8'});
  const m = /mean_volume:\s*(-?[\d.]+)/.exec(e);
  return m ? parseFloat(m[1]) : -99;
};
const checkAudio = (f, words) => {
  if (!fs.existsSync(f) || fs.statSync(f).size < 5000) throw new Error('audio file empty');
  const d = probeDur(f), db = meanDb(f);
  if (!(d > 2)) throw new Error(`audio too short (${d}s)`);
  if (db < -45) throw new Error(`audio is silent (mean ${db} dB)`);
  if (!words.length) throw new Error('no word timings');
};

// ---------- ElevenLabs ----------
async function eleven() {
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) throw new Error('ELEVENLABS_API_KEY not set');
  const cfg = JSON.parse(fs.readFileSync(path.join(root, 'config', 'voice.json'), 'utf8'));
  const v = cfg.main;
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 120000);
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${v.voice_id}/with-timestamps?output_format=mp3_44100_128`, {
    method: 'POST',
    headers: {'xi-api-key': key, 'content-type': 'application/json'},
    body: JSON.stringify({text, model_id: v.model_id, voice_settings: v.settings}),
    signal: ctl.signal,
  }).finally(() => clearTimeout(timer));
  if (!r.ok) throw new Error(`HTTP ${r.status}: ${(await r.text()).slice(0, 300)}`);
  const j = await r.json();
  if (!j.audio_base64 || !j.alignment) throw new Error('response without audio/alignment');
  const raw = path.join(tmp, 'raw.mp3');
  fs.writeFileSync(raw, Buffer.from(j.audio_base64, 'base64'));
  fs.writeFileSync(path.join(outDir, 'alignment_raw.json'), JSON.stringify(j.alignment));
  const a = j.alignment;
  // characters -> words; skip [audio tags]
  const words = [];
  let cur = '', s = 0, e = 0, depth = 0;
  const flush = () => {
    if (cur) words.push([cur, +s.toFixed(3), +e.toFixed(3)]);
    cur = '';
  };
  a.characters.forEach((c, i) => {
    if (c === '[') { flush(); depth++; return; }
    if (c === ']') { depth = Math.max(0, depth - 1); return; }
    if (depth) return;
    if (/\s/.test(c)) return flush();
    if (!cur) s = a.character_start_times_seconds[i];
    cur += c;
    e = a.character_end_times_seconds[i];
  });
  flush();
  return {raw, words: words.filter((w) => /[A-Za-z0-9]/.test(w[0])), detail: `${v.name} / ${v.model_id}`};
}

// ---------- edge-tts ----------
function edge() {
  const raw = path.join(tmp, 'raw.mp3'), wj = path.join(tmp, 'words.json'), tf = path.join(tmp, 'text.txt');
  fs.writeFileSync(tf, text);
  const py = process.env.PYTHON || 'python3';
  try {
    sh(py, ['-c', 'import edge_tts']);
  } catch {
    console.log('installing edge-tts ...');
    sh(py, ['-m', 'pip', 'install', '-q', 'edge-tts']);
  }
  console.log(sh(py, [path.join(here, 'edge_voice.py'), tf, raw, wj, '--voice', 'en-US-AndrewMultilingualNeural', '--rate', '+8%']).trim());
  return {raw, words: JSON.parse(fs.readFileSync(wj, 'utf8')), detail: 'en-US-AndrewMultilingualNeural +8%'};
}

// ---------- post: shorten pauses, tempo, loudness ----------
function post(raw, words) {
  const dur = probeDur(raw);
  const cuts = []; // [a, b] removed
  const lead = Math.max(0, words[0][1] - 0.08);
  if (lead > 0.02) cuts.push([0, lead]);
  for (let i = 1; i < words.length; i++) {
    const gap = words[i][1] - words[i - 1][2];
    if (gap > maxGap) cuts.push([words[i - 1][2] + maxGap / 2, words[i][1] - maxGap / 2]);
  }
  const tailEnd = Math.min(dur, words[words.length - 1][2] + 0.35);
  const removedBefore = (t) => cuts.reduce((acc, [a, b]) => acc + (t >= b ? b - a : t > a ? t - a : 0), 0);
  const map = (t) => (t - removedBefore(t)) / tempo;
  const outWords = words.map(([w, s, e]) => [w, +map(s).toFixed(3), +map(e).toFixed(3)]);
  const sel = cuts.map(([a, b]) => `between(t\\,${a.toFixed(3)}\\,${b.toFixed(3)})`).join('+') || '0';
  const af = [`atrim=0:${tailEnd.toFixed(3)}`, `aselect='not(${sel})'`, 'asetpts=N/SR/TB'];
  if (Math.abs(tempo - 1) > 0.001) af.push(`atempo=${tempo}`);
  af.push('afade=t=out:st=' + Math.max(0, (tailEnd - removedBefore(tailEnd)) / tempo - 0.15).toFixed(3) + ':d=0.15');
  af.push('loudnorm=I=-16:TP=-1.5:LRA=11', 'aresample=44100');
  const out = path.join(outDir, 'voice.mp3');
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', raw, '-af', af.join(','), '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '160k', out]);
  fs.writeFileSync(path.join(outDir, 'words.json'), '[\n' + outWords.map((w) => JSON.stringify(w)).join(',\n') + '\n]\n');
  return {out, outWords};
}

let res = null, used = null;
const errors = [];
if (engine !== 'edge') {
  try {
    res = await eleven();
    checkAudio(res.raw, res.words);
    used = 'elevenlabs';
  } catch (e) {
    errors.push('elevenlabs: ' + e.message);
    console.warn('ElevenLabs failed -> falling back to edge-tts:', e.message);
    res = null;
  }
}
if (!res && engine !== 'elevenlabs') {
  try {
    res = edge();
    checkAudio(res.raw, res.words);
    used = 'edge-tts';
  } catch (e) {
    errors.push('edge-tts: ' + e.message);
    res = null;
  }
}
if (!res) {
  fs.rmSync(tmp, {recursive: true, force: true});
  console.error('VOICE FAILED (no engine worked) - do NOT render a silent reel:\n  ' + errors.join('\n  '));
  process.exit(1);
}
const {out, outWords} = post(res.raw, res.words);
checkAudio(out, outWords);
fs.copyFileSync(res.raw, path.join(outDir, 'raw.mp3'));
fs.rmSync(tmp, {recursive: true, force: true});
const meta = {engine: used, detail: res.detail, tempo, maxGap, words: outWords.length, duration: +probeDur(out).toFixed(2), errors, text};
fs.writeFileSync(path.join(outDir, 'voice.meta.json'), JSON.stringify(meta, null, 1));
console.log(`VOICE ENGINE: ${used} (${res.detail}) -> ${path.relative(root, out)} ${meta.duration}s, ${outWords.length} words`);
