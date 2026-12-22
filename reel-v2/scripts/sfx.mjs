#!/usr/bin/env node
// Make a sound effect with ElevenLabs. usage: node scripts/sfx.mjs name "description" seconds [name "description" seconds ...]
// Trims silence at the start, levels it and saves ../assets/sfx/<name>.mp3 (skips names that exist).
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'assets', 'sfx');
const a = process.argv.slice(2), jobs = [];
for (let i = 0; i + 2 < a.length; i += 3) jobs.push([a[i], a[i + 1], +a[i + 2]]);
const make = async ([name, text, sec]) => {
  const out = path.join(dir, name + '.mp3');
  if (fs.existsSync(out)) return console.log('exists', name);
  const r = await fetch('https://api.elevenlabs.io/v1/sound-generation', {method: 'POST', signal: AbortSignal.timeout(90000), headers: {'xi-api-key': process.env.ELEVENLABS_API_KEY ?? '', 'content-type': 'application/json'}, body: JSON.stringify({text, duration_seconds: sec, prompt_influence: 0.6})});
  if (!r.ok) return console.log('FAILED', name, r.status, (await r.text()).slice(0, 160));
  const raw = out + '.raw.mp3';
  fs.writeFileSync(raw, Buffer.from(await r.arrayBuffer()));
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', raw, '-af', 'silenceremove=start_periods=1:start_threshold=-40dB,loudnorm=I=-16:TP=-2,aresample=44100', '-b:a', '128k', out]);
  fs.rmSync(raw);
  console.log('ok', name, execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', out], {encoding: 'utf8'}).trim());
};
for (let i = 0; i < jobs.length; i += 3) await Promise.all(jobs.slice(i, i + 3).map(make));
