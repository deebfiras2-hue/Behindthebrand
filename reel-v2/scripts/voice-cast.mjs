#!/usr/bin/env node
// CARTOON mode voices: one narrator + character lines, each line spoken by its own voice.
// usage: node scripts/voice-cast.mjs <id> <script.txt> [--gap 0.16] [--tempo 1.08] [--engine auto|edge]
// script.txt: one line per speaker, "WHO: text" (N = narrator, others = keys of "cast" in ../config/voice.json).
//             A line that is only "(beat)" adds 0.4 s of silence.
// ElevenLabs per line; if any line fails, that line falls back to edge-tts (never silent).
// Lines are cached in public/<id>/lines/ by voice + text, so changing one line only pays for that line.
// Writes public/<id>/voice.mp3, words.json [[word,s,e]], lines.json [{who,s,e,w0,w1,text}], env.json (30 fps loudness = lip-sync).
import {execFileSync} from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const proj = path.resolve(here, '..');
const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const [id, scriptFile] = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--')));
if (!id || !scriptFile) { console.error('usage: node scripts/voice-cast.mjs <id> <script.txt> [--gap 0.16] [--tempo 1.08] [--engine auto|edge]'); process.exit(1); }
const GAP = +opt('--gap', '0.16'), TEMPO = +opt('--tempo', '1.08'), MAXGAP = 0.26, SR = 44100;
const engine = opt('--engine', 'auto');
const cfg = JSON.parse(fs.readFileSync(path.join(proj, '..', 'config', 'voice.json'), 'utf8'));
const dir = path.join(proj, 'public', id), cache = path.join(dir, 'lines');
fs.mkdirSync(cache, {recursive: true});
const ff = (a) => execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...a], {maxBuffer: 1 << 28});
const pcm = (f) => { const b = ff(['-i', f, '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-']); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + (b.length >> 2) * 4)); };

const toWords = (a) => {
  const words = []; let cur = '', s = 0, e = 0, depth = 0;
  const flush = () => { if (/[A-Za-z0-9]/.test(cur)) words.push([cur, s, e]); cur = ''; };
  a.characters.forEach((c, i) => {
    if (c === '[') { flush(); depth++; return; }
    if (c === ']') { depth = Math.max(0, depth - 1); return; }
    if (depth) return;
    if (/\s/.test(c)) return flush();
    if (!cur) s = a.character_start_times_seconds[i];
    cur += c; e = a.character_end_times_seconds[i];
  });
  flush();
  return words;
};
async function eleven(v, text, mp3) {
  if (!process.env.ELEVENLABS_API_KEY) throw new Error('ELEVENLABS_API_KEY not set');
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${v.voice_id}/with-timestamps?output_format=mp3_44100_128`, {
    method: 'POST', signal: AbortSignal.timeout(120000),
    headers: {'xi-api-key': process.env.ELEVENLABS_API_KEY, 'content-type': 'application/json'},
    body: JSON.stringify({text, model_id: v.model_id, voice_settings: v.settings}),
  });
  if (!r.ok) throw new Error(`HTTP ${r.status}: ${(await r.text()).slice(0, 200)}`);
  const j = await r.json();
  if (!j.audio_base64 || !j.alignment) throw new Error('no audio/alignment');
  fs.writeFileSync(mp3, Buffer.from(j.audio_base64, 'base64'));
  return toWords(j.alignment);
}
function edge(v, text, mp3) {
  const py = process.env.PYTHON || 'python3', tf = mp3 + '.txt', wj = mp3 + '.w.json';
  try { execFileSync(py, ['-c', 'import edge_tts'], {stdio: 'ignore'}); } catch { execFileSync(py, ['-m', 'pip', 'install', '-q', 'edge-tts']); }
  fs.writeFileSync(tf, text.replace(/\[[^\]]*\]/g, '').trim());
  execFileSync(py, [path.join(here, 'edge_voice.py'), tf, mp3, wj, '--voice', v.edge || 'en-US-AndrewMultilingualNeural', '--rate', '+8%'], {stdio: 'ignore'});
  const w = JSON.parse(fs.readFileSync(wj, 'utf8'));
  fs.rmSync(tf); fs.rmSync(wj);
  return w;
}

const chunks = [], words = [], lines = [], used = {};
let t = 0;
const silence = (sec) => { const n = Math.round(sec * SR); chunks.push(new Float32Array(n)); t += n / SR; };
for (const raw of fs.readFileSync(scriptFile, 'utf8').split('\n').map((l) => l.trim()).filter(Boolean)) {
  if (/^\(beat\)$/i.test(raw)) { silence(0.4); continue; }
  const m = /^([A-Za-z]+):\s*(.+)$/.exec(raw);
  if (!m) throw new Error('bad script line (need "WHO: text"): ' + raw);
  const who = m[1].toLowerCase(), text = m[2];
  const v = who === 'n' ? {...cfg.main, edge: 'en-US-AndrewMultilingualNeural'} : cfg.cast?.[who];
  if (!v) throw new Error(`no voice for "${who}" in config/voice.json cast`);
  const key = crypto.createHash('md5').update(v.voice_id + v.model_id + JSON.stringify(v.settings) + text).digest('hex').slice(0, 10);
  const mp3 = path.join(cache, `${who}-${key}.mp3`), meta = mp3.replace('.mp3', '.json');
  let rec;
  if (fs.existsSync(mp3) && fs.existsSync(meta)) rec = JSON.parse(fs.readFileSync(meta, 'utf8'));
  else {
    try { if (engine === 'edge') throw new Error('edge forced'); rec = {engine: 'elevenlabs', words: await eleven(v, text, mp3)}; }
    catch (e) { console.warn(`${who}: ElevenLabs failed (${e.message}) -> edge-tts`); rec = {engine: 'edge-tts', words: edge(v, text, mp3)}; }
    if (rec.engine === 'elevenlabs') fs.writeFileSync(meta, JSON.stringify(rec));
  }
  if (!rec.words.length) throw new Error('no word timings for: ' + text);
  used[rec.engine] = (used[rec.engine] ?? 0) + 1;
  // tempo first, then trim pauses > MAXGAP, then level every voice to the same loudness
  const tw = mp3.replace('.mp3', '.tmp.wav');
  ff(['-i', mp3, '-af', `atempo=${TEMPO}`, tw]);
  const x = pcm(tw); fs.rmSync(tw);
  const ws = rec.words.map(([w, s, e]) => [w, s / TEMPO, e / TEMPO]);
  const parts = []; let a = Math.max(0, ws[0][1] - 0.05), out = 0; const shift = [];
  ws.forEach((w, i) => {
    if (i && w[1] - ws[i - 1][2] > MAXGAP) { const b = ws[i - 1][2] + MAXGAP / 2; parts.push([a, b]); out += b - a; a = w[1] - MAXGAP / 2; }
    shift.push(a - out);
  });
  const end = Math.min(x.length / SR, ws[ws.length - 1][2] + 0.12);
  parts.push([a, end]);
  const seg = Float32Array.from(parts.flatMap(([p, q]) => Array.from(x.subarray(Math.round(p * SR), Math.round(q * SR)))));
  if (seg.length < SR * 0.15) throw new Error('empty audio for: ' + text);
  const act = seg.filter((s) => Math.abs(s) > 0.01), rms = Math.sqrt(act.reduce((s, y) => s + y * y, 0) / Math.max(1, act.length));
  if (rms < 0.005) throw new Error('silent audio for: ' + text);
  const g = 0.14 / rms, fade = Math.round(0.02 * SR);
  for (let i = 0; i < seg.length; i++) seg[i] = Math.tanh(seg[i] * g) * Math.min(1, i / 200, (seg.length - i) / fade);
  if (lines.length) silence(GAP);
  const w0 = words.length;
  ws.forEach(([w, s, e], i) => words.push([w, +(t + s - shift[i]).toFixed(3), +(t + e - shift[i]).toFixed(3)]));
  lines.push({who, s: +t.toFixed(3), e: +(t + seg.length / SR).toFixed(3), w0, w1: words.length - 1, text: text.replace(/\[[^\]]*\]\s*/g, '')});
  chunks.push(seg); t += seg.length / SR;
}
const all = Float32Array.from(chunks.flatMap((c) => Array.from(c)));
const rawf = path.join(dir, 'voice.f32');
fs.writeFileSync(rawf, Buffer.from(all.buffer));
ff(['-f', 'f32le', '-ar', String(SR), '-ac', '1', '-i', rawf, '-c:a', 'libmp3lame', '-b:a', '160k', path.join(dir, 'voice.mp3')]);
fs.rmSync(rawf);
const env = [];
for (let i = 0; i < all.length; i += SR / 30) { const s = all.subarray(Math.round(i), Math.round(i + SR / 30)); env.push(+Math.min(1, Math.sqrt(s.reduce((q, y) => q + y * y, 0) / Math.max(1, s.length)) / 0.22).toFixed(2)); }
fs.writeFileSync(path.join(dir, 'words.json'), '[\n' + words.map((w) => JSON.stringify(w)).join(',\n') + '\n]\n');
fs.writeFileSync(path.join(dir, 'lines.json'), '[\n' + lines.map((w) => JSON.stringify(w)).join(',\n') + '\n]\n');
fs.writeFileSync(path.join(dir, 'env.json'), JSON.stringify(env));
const eng = Object.entries(used).map(([k, n]) => `${k} x${n}`).join(', ');
console.log(`VOICE ENGINE: ${eng} -> ${t.toFixed(2)} s, ${words.length} words`);
lines.forEach((l) => console.log(`${l.s.toFixed(2)}-${l.e.toFixed(2)} ${l.who.padEnd(5)} ` + words.slice(l.w0, l.w1 + 1).map((w, i) => `w${l.w0 + i}:${w[0]}`).join(' ')));
