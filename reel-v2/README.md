> **Copy of the reel engine from Newsdaily/reel-v2** (themes + LINEART line-art mode) **plus the Behind The Brand MAGAZINE mode (default, below)**. In this repo the default theme is
> **`behindthebrand`** (`DEFAULT_THEME` in `src/themes.ts`), the studio preview opens `specs/netflix-mag.json`, and
> `scripts/sync.mjs` pulls SFX + music from this repo's `../assets/sfx` and `../assets/music`. The ZOOMED OUT news demo
> (`specs/bepicolombo.json` + `public/demo`) is not copied — the docs below still mention it. Changes to the engine should
> go to Newsdaily/reel-v2 first and be copied over.
> Setup: `cd reel-v2 && npm ci && npx remotion browser ensure`; render: `node scripts/render.mjs specs/<id>.json OUT.mp4 --cover C.jpg --sheet S.jpg`.

# CARTOON mode: characters act out the story - DEFAULT for daily reels since 2026-12-23 (owner decision)

`"mode": "cartoon"`. Real characters with faces, poses, props, sets and their own voices; words are only captions plus one
short card at a time. Code: `src/cartoon/` (`rig.tsx` characters, poses, faces; `props.tsx`; `sets.tsx`; `CartoonReel.tsx`
director). Reference: `specs/netflix-cartoon.json` -> `preview/cartoon-netflix/reel.mp4`.

```bash
node scripts/voice-cast.mjs <id> script.txt --tempo 1.15   # prints the index of every word (w0, w1, ...) for the spec
node scripts/stills.mjs specs/<id>.json /tmp/s.jpg 10,130,250,400,550,700,850,1000 --scale 0.4
node scripts/render.mjs specs/<id>.json OUT.mp4 --cover C.jpg --sheet S.jpg
```
**Script**: one line per speaker, `N: ...` = narrator (Jon), `MAX:` / `MIA:` / `BOSS:` = characters (`cast` in
`config/voice.json`; tags like `[shocked]` allowed), `(beat)` = 0.4 s pause. Give characters 2-4 short, funny reactions. A
character must never speak for the real company or a real person: company facts belong to the narrator.
The spec also needs `"lines": "<id>/lines.json"` and `"env": "<id>/env.json"` (lip-sync is automatic from these).

**Cast** (keep them the same in every reel): `max` = everyday customer, green hoodie; `mia` = his sharp friend, yellow
sweater; `boss` = the company, red suit, `"badge": "BRAND NAME"`; `penny` + `omar` = investors / analysts; `bro`, `roomie`,
`nana`; `extra1`, `extra2`, ... = random passers-by. Never draw a real person or a company logo.

**Scene**: `{"type": "ct", "start": "w13-0.08", "set": ..., "cam": [...], "actors": [...], "props": [...], "title": {...}}`
- `set`: livingroom, office, street, shop, factory, night, studio, rays (green, win), red (shock). Transition `slide` (default), `punch`, `cut`.
- `cam`: `[{at, x, y, z, dur}]`; centre is 540,960; no `dur` = fast zoom-punch.
- actor: `who, x, y` (feet, default 1330), `s` (1.0-1.3 full body, 1.7 close-up), `flip, turn` (-1..1), `look [x,y]`, `sit: 1`, `pose, face, hold {kind, hand l|r|both}`, `dance`, and
  `keys: [{at, pose, face, look, turn, x+dur (walks), hop, hold}]`. Everything tweens by itself.
- poses: idle wave toast shrug armsUp open hips point pointUp think facepalm shock bite hold eat sign unroll give behind crossed sad
- faces: neutral happy joy smirk sly shock worried sad annoyed angry bored curious
- props: sofa tv (state play|lock|ad) popcorn popcornBurst phone bill placard coin coinRain hearts (state break) confetti table desk laptop chart (state up|down) tweet bubble crown doors plant lamp box product coffee moneybag exclaim building window (holds an `actor`); `at, out, enter pop|drop|rise|none, z` (actors are z 10)
- `title {text, at, out}` OR `counter {value, prefix, suffix, decimals, label, at}`: one at a time, 1-5 words. `source` = small line. `shake`, `flash`, `sfx`.
- times: number = seconds after the scene start, `"w12-0.1"` = word time.

**Comedy tools (v2, the standard to match: `specs/netflix-cartoon-v2.json` -> `preview/cartoon-netflix-v2/reel.mp4`)**
- `cat` prop = the silent commentator, in most scenes, never in front of a price or a face. `keys: [{at, state}]` with sit, judge, left, right, shock, sleep, cool, happy.
- Deadpan: cut (`"transition": "cut"`) to one still person on `studio`, slow `cam` push, `sfx/crickets.mp3`. Sarcastic one-liners work best from `mia`.
- `music.mute: [["w9", "w14"]]` stops the music dead before a punchline; keep loud effects off the punchline word itself.
- Gags in props: placard that flips to a worse price (`keys` + `hold`), `chart` state `crash`, tug-of-war (pose `tug` + a `coin` moved by `keys`), someone inside the TV (`window` + `"frame": "tv"`), emote (question, dots, anger). More poses: tug, whisper, aww.
- Transition `iris` for a time jump. End on a joke AFTER the question (Max: "Asking for a friend.").
- Effects in `assets/sfx`: record-scratch cash-register cat-meow cat-hiss crowd-cheer munch crickets boing lock-clunk paper-unroll stretch coin-ding zip-away hearts-chime crash gameshow. New one: `node scripts/sfx.mjs name "description" seconds`.

**Heroes + cinema kit (2026-12-23, `specs/marvel-cartoon.json`)**
- Actor fields `cape` and `mask` (colours) turn anyone into a generic hero; `color` on `cat` gives the cat a cape. Never copy a real hero's costume.
- Props: `check` (giant cheque, also in `hold`), `crate` (open box, put actors at lower z with `s` 0.05 -> 1 to pop out), `coinStack` (n, h, p = seconds to grow), `wallet`, `moth`, `showcase` (state open|lock, text, sub), `popcornSea` (move y to flood), `comic`, `terminal` (state ok|no), `snackbar`.
- Sets: `rooftop` (night city), `cinema` (curtain, screen, seats in front).

**Rules**: frame 0 already shows characters doing something odd + the hook card. Each sentence is ACTED (someone does,
gets, loses or reacts to something), never just written. 9-12 scenes in 32-42 s, someone changes pose or face at least once a
second. At least 2 jokes and one shocked close-up. Keep faces free: no prop, card or title over a face; heads below y 540 when a
title or counter is up; feet at or above y 1350 (captions sit at y 1430). Always look at the stills before rendering.

---

# MAGAZINE mode - fallback only, if a CARTOON render fails

Bold, full-screen, fast "business-magazine" motion reels. **Used only as fallback since 2026-12-23** (still the engine default: `DEFAULT_MODE = 'magazine'` in
`src/themes.ts`; a spec without `"mode"` whose first scene is `mg-*` or unknown renders as MAGAZINE). LINEART and
GRAPHICS still work (`"mode": "lineart"` / `"graphics"`, or an `la-*` / legacy first scene) but are no longer used for
daily reels. Code: `src/magazine/` (`brand.tsx` palette/fonts/logo/wordmark/rich text, `scenes.tsx` scene types,
`MagReel.tsx` compositor). Reference reel: `specs/netflix-mag.json` -> `posts/2026-12-22/REEL/reel.mp4`.

**Brand**: cream `#F3EEE4`, ink `#111111`, money green `#0E9F6E`, warm gray `#6B675F`, rule `#D9D2C4`; Gelasio
(Bold / Bold Italic) + Barlow (Bold / SemiBold) from `public/themes/behindthebrand`; wordmark `BEHIND the BRAND`
(green italic *the*); green price-tag logo with cream B (`TagLogo`).

## Daily routine (per reel)

```bash
cd reel-v2 && npm ci && npx remotion browser ensure          # once per container
# 1. voice - NEVER silent: ElevenLabs (config/voice.json "main" = Jon, eleven_v3, /with-timestamps);
#    on ANY ElevenLabs error (payment, quota, network, silent audio) -> edge-tts en-US-AndrewMultilingualNeural +8%
#    (WordBoundary events -> words.json). Prints "VOICE ENGINE: elevenlabs|edge-tts"; exits 1 only if both fail.
node scripts/voice.mjs <id> ../posts/<date>/reel-script.txt --tempo 1.1 --max-gap 0.28
#    -> public/<id>/voice.mp3 (-16 LUFS), public/<id>/words.json [[word,start,end],...], public/<id>/voice.meta.json
# 2. write specs/<id>.json (below), check stills, render:
node scripts/stills.mjs specs/<id>.json /tmp/sheet.jpg 0,60,150,300,450,600,750,900 --scale 0.4
node scripts/render.mjs specs/<id>.json ../posts/<date>/REEL/reel.mp4 \
     --cover ../posts/<date>/REEL/reel-cover.jpg --sheet ../posts/<date>/REEL/contact-sheet.jpg --concurrency 4
```
~31 s reel: ~75 s render + ~15 s audio passes on 4 vCPU. The sheet is 12 frames (frame 0 first, end sign-off last).
`edge-tts` needs `pip install edge-tts` (voice.mjs installs it on demand) and uses `SSL_CERT_FILE` / `HTTPS_PROXY`.

## Rules

1. **Frame 0 is the hook** (`mg-hook`): no fade, no logo intro. Cream card, HUGE number / 2-4 word shock line
   (Gelasio Bold 260-340 px, `{+}`/`{M}`/`$` in green) + 4-8 word headline (96-120 px) with a green marker under one
   word (sweeps in by 0.4 s), slow push-in 1.00 -> 1.06. `cover.frame` 12 (= marker done) is the cover JPEG.
2. Every scene is **full-bleed cream or ink** (alternates automatically; force with `"bg"`). Nothing under 64 px
   except source lines. Content in the middle: not top 220 px, not bottom 380 px, 60 px sides. Captions at y 1250.
3. **Pacing**: a new visual every 1.0-1.5 s (statement scenes light up word by word with the voice, so longer
   scenes still change). Transitions: `punch` (default: hard cut + scale 1.08 -> 1.0 in 6 frames), `slide`
   (slide-wipe from the right), `slideUp`, `cut`. SFX ~12 dB under the voice on cuts and number hits (automatic).
   6 px green progress bar on the top edge.
4. **Captions** (sound off!): Barlow Bold 80 px caps, 1-3 words, centred at y 1250; ink on cream / cream on ink
   with soft shadow, active word green. Hidden on `mg-hook`, `mg-statement`, `mg-quote` (they already show the
   words; override with `"captions": true/false`). Map spoken numbers to digits with `captions.replace`.
5. **Script** 55-80 words / 20-32 s: sentence 1 = the hook card; no "In this video"; end with one punchy lesson
   line + short question that loops back into frame 0. Last 1.0 s: wordmark + `@behindthebrand.explained` over the
   final scene (`"end": {"dur": 1.0}`; `false` = off). `duration` = last word end + ~1.0 s.
6. **Music** from `music/*.mp3`, ducked from the word timings: `speechDb -20, gapDb -16, tailDb -14`
   (~20 dB under the voice). Final mix -14 LUFS (render.mjs).
7. **Photos** only with a legal licence (Wikimedia Commons CC / PD); credit goes in `credit` and the caption.

## Spec

```jsonc
{
  "id": "netflix-mag", "theme": "behindthebrand", "mode": "magazine",
  "voice": {"src": "netflix-mag/voice.mp3", "words": "netflix-mag/words.json"},
  "music": {"src": "music/curious-2.mp3", "speechDb": -20, "gapDb": -16, "tailDb": -14},
  "duration": 30.7, "cover": {"frame": 12},
  "captions": {"replace": [{"from": 11, "to": 12, "text": "15 million"}], "green": ["15 million"]},
  "scenes": [
    {"type": "mg-hook", "start": 0, "kicker": "Netflix · 2023", "big": "{+}14.7{M}", "headline": "subscribers after\nNetflix [charged]\nfor sharing", "headSize": 118},
    {"type": "mg-statement", "start": "w5-0.05", "text": "Stop\nsharing\n[passwords.]", "fromWord": 4},
    {"type": "mg-counter", "start": "w7-0.05", "value": 14.7, "decimals": 1, "prefix": "+", "suffix": "M", "at": "w10", "label": "new subscribers", "sub": "Q2 + Q3 2023", "source": "Source: Netflix shareholder letters, 2023"}
  ]
}
```
Text markup in every text prop: `{word}` = green, `[word]` = green marker sweeping under it, `\n` = line break
(text auto-fits the width; break into 2-4 short lines to get 140-160 px type). Times: number = seconds (scene `start`
absolute, props inside a scene relative to the scene start), `"w12"` / `"w12-0.1"` = start of word 12 in words.json.

| type | what | props |
|---|---|---|
| `mg-hook` | frame-0 hook / cover card (cream) | `big`, `headline`, `kicker` (green box), `bigSize`, `headSize`, `markAt` |
| `mg-statement` | bold kinetic statement, words light up with the voice (unspoken words ghosted), one `[marker]` word | `text`, `fromWord` (word index of the first token), `at` (if not synced), `size` (default fit <= 160), `kicker`, `italic` |
| `mg-counter` | big number counting up (240-300 px), green prefix/suffix, Barlow caps label in a green highlighter box | `value`, `from`, `decimals`, `prefix`, `suffix`, `at`, `countDur`, `label`, `labelAt`, `sub`, `source` |
| `mg-receipt` | white paper receipt printing line by line (tick per line), green TOTAL with pop | `title`, `lines [{l, r, at}]`, `total {l, r, at}`, `step` |
| `mg-tag` | green price tag drops in on a string and swings to rest, shows a number | `value`, `label`, `sub`, `at` |
| `mg-bars` | full-width horizontal bars with counting values; names as text (no logos); `highlight` = green | `title`, `bars [{label, value, prefix, suffix, decimals, highlight, at}]`, `max`, `source` |
| `mg-timeline` | timeline rows (date in green caps + Gelasio line), rows light up in turn | `rows [{date, text, at}]` |
| `mg-quote` | quote / lesson card: big green quote mark, Gelasio Bold Italic, words light up | `text`, `fromWord`, `attribution`, `size` |
| `mg-photo` | full-bleed photo with Ken Burns + ink gradient + headline (legal photos only) | `src`, `credit` (required), `title`, `kicker`, `focus [x,y]`, `push` |

All scenes take `bg` (`cream`/`ink`), `transition`, `captions`, `source` (small source line).

---

# ZOOMED OUT — Reel engine v2 (Remotion)

Premium, data-driven 9:16 reels for **@zoomed.out.365**. One JSON spec (scenes + voice + word
alignment + assets) → a finished 1080×1920 / 30 fps / H.264 yuv420p / AAC 48 kHz / −14 LUFS MP4
with `+faststart`, ready to upload.

Demo: `posts/2026-11-22/REELS/v2-demo-bepicolombo.mp4` (spec: `specs/bepicolombo.json`).

```
reel-v2/
  specs/<id>.json        one spec per reel (the only thing the daily routine writes)
  public/global/         shared textures: Blue Marble (NASA, PD), Mercury MDIS MD3 mosaic (NASA/JHUAPL, PD),
                         SDO Sun (NASA, PD), Venus, world-atlas countries-110m (Natural Earth, PD), grain.png
  public/<id>/           per-reel assets: voice.mp3, words.json, photos, cut-outs
  public/fonts|sfx|music synced copies of ../fonts, ../assets/sfx, ../assets/music (gitignored)
  src/scenes/*           the scene components (see below)
  src/components/*       Planet (sphere renderer), Captions, Transition, Brackets/Logo, Pin, Starfield, Finish
  scripts/render.mjs     sync → bundle → render → loudness → cover → contact sheet
  tools/cutout.py        rembg foreground cut-out for 2.5D photo parallax
```

## Setup (once per container)

```bash
cd reel-v2
npm ci                       # or: npm install
npx remotion browser ensure  # downloads headless Chrome
pip install rembg onnxruntime   # only for tools/cutout.py (run it with python3.13 in this container)
```

## Render a reel

```bash
node scripts/render.mjs specs/<id>.json ../posts/<date>/REELS/<name>.mp4 \
     --cover ../posts/<date>/REELS/<name>-cover.jpg \
     --sheet ../posts/<date>/REELS/<name>-contact-sheet.jpg --concurrency 4
```

- ~35 s reel: **~3.5–4 min render on 4 vCPU** (≈ 6–7 s of render per second of video) + ~30 s audio passes.
- Loudness: the script measures, applies static gain and a 2-stage (4× oversampled) limiter, then re-measures the
  encoded AAC until −14 ±0.3 LUFS and true peak ≤ −1 dBTP.
- Preview / tweak interactively: `npx remotion studio` (opens the demo spec as default props).
- Single frame check: `npx remotion still src/index.ts Reel out/f.jpg --frame=120 --props=specs/<id>.json --scale=0.5`.

## Daily workflow (for the creator routine)

1. **Voice**: ElevenLabs `POST /v1/text-to-speech/<voice_id>/with-timestamps` using the voice/model/settings in
   `../config/voice.json` (the demo used Liam `TX3LPaxmHKxFdv7VOQHJ`, eleven_multilingual_v2, stability 0.35,
   similarity 0.8, style 0.45, speaker boost). Speed it up with
   `ffmpeg -af atempo=1.1` and divide every alignment time by 1.1. Save `public/<id>/voice.mp3` and
   `public/<id>/words.json` = `[[word, start, end], ...]` (split characters on whitespace; see the snippet below).
2. **Visuals**: legal images only (NASA = public domain; ESA = usually CC BY-SA 3.0 IGO → credit; Wikimedia
   Commons with the license shown; Pixabay video only as background texture). Put them in `public/<id>/`.
   For depth on a photo card: `python3.13 tools/cutout.py public/<id>/photo.jpg public/<id>/photo_fg.png`.
3. **Spec**: copy `specs/bepicolombo.json`, change the scenes, start each scene on a word (`"w12"` = start of word
   12 in words.json, `"w12-0.1"` = 0.1 s before it). Aim for a new scene / visual change every 1–2.5 s.
4. Render (above), look at the contact sheet + cover, fix, re-render.

```python
# alignment -> words.json (S = atempo factor)
words, cur, s = [], '', None
for c, t0, t1 in zip(a['characters'], a['character_start_times_seconds'], a['character_end_times_seconds']):
    if c.isspace():
        if cur: words.append([cur, round(s/S, 3), round(e/S, 3)]); cur = ''
        continue
    if not cur: s = t0
    cur += c; e = t1
if cur: words.append([cur, round(s/S, 3), round(e/S, 3)])
```

## Spec format

```jsonc
{
  "id": "bepicolombo",
  "tag": "SPACE", "date": "22 NOV 2026",            // top bar
  "voice": {"src": "demo/voice.mp3", "words": "demo/words.json"},
  "music": {"src": "music/epic-1.mp3", "speechDb": -21, "gapDb": -14, "tailDb": -13, "offset": 0},
  "captions": {
    "red": ["mercury", "2018"],                       // words drawn red (case/punctuation-insensitive)
    "replace": [{"from": 21, "to": 22, "text": "2018."}], // merge word indices into one token
    "maxWords": 3, "y": 1330
  },
  "duration": 34.7,                                  // optional; default last word end + 2.6 s
  "cover": {"frame": 84},                            // frame rendered as the cover JPG
  "sfx": [{"src": "sfx/hit.mp3", "at": 12.3, "volume": 0.4}],  // optional extra cues (absolute seconds)
  "scenes": [ { "type": "...", "start": 0 | "w9-0.1", "transition": "whip", "captions": true, ...props } ]
}
```

Music is ducked automatically from the word timings (−21 dB under speech, −14 dB in gaps, −13 dB after the
voice ends; library tracks are normalised to −16 LUFS). Pick the bed by mood from `../assets/music/music.json`.

### Scene-level keys

| key | meaning |
|---|---|
| `start` | seconds, or `"w<i>[±s]"` (word start). A scene lasts until the next scene starts. |
| `transition` | into this scene: `whip` (default, directional motion blur), `whipUp`, `zoom` (zoom-through), `bracket` (viewfinder mask wipe with red brackets), `flash` (white flash + impact), `cut`. Each auto-plays its SFX. |
| `captions` | `false` hides word captions (hook, quote, end card — anything that already shows the words). |
| `overlay` | a kinetic title (same props as `kinetic`) drawn on top of the scene. |

### Components (`type`)

| type | what | main props |
|---|---|---|
| `zoomOut` | **Signature opener.** Tight on a photo detail → pulls back to the full planet → out to the solar system with a red pin (`mode: "space"`), or photo → collapses into a pin on a rotating Blue Marble globe (`mode: "earth"`, `lon`, `lat`). | `image`, `imageSize`, `disc [cx,cy,r]` (planet disc in the photo, px; photo should be an RGBA PNG with the disc cut out), `focus`, `detailEnd`, `revealStart`, `revealEnd`, `lift`, `target`, `bodies`, `pin {label, sub, at, side}` |
| `kinetic` | Huge Anton words slamming in line by line (camera shake, hit SFX), key words red, red brackets snap around one word + label. | `lines [{text, at, red[], bracket, bracketAt, bracketLabel}]`, `exitAt`, `y`, `size` |
| `photo` | Full-bleed photo card, 2.5D parallax (subject cut-out moves faster than the blurred plate), slow push, light sweep masked to the subject, credit tag, kicker + title. | `src`, `fg`, `focus`, `kicker`, `title`, `red[]`, `credit`, `push`, `dir` |
| `counter` | Giant number counting up + unit, punch, red underline wipe, sub line, optional indicator dots. | `value`, `from`, `decimals`, `unit`, `label`, `sub`, `dots`, `source`, `at`, `countDur`, `bg` |
| `route` | `mode: "space"`: orbits + an animated trajectory spiralling through waypoints, flyby markers + live `n/9` counter. `mode: "earth"`: dark Natural-Earth map, highlighted countries, great-circle route line + pins. | space: `orbits`, `waypoints [{a, r, flyby}]`, `tilt`, `drawStart`, `drawDur`; earth: `route [[lon,lat]]`, `highlight [country names]`, `labels` |
| `globe` | Realistic lit 3D globe (Earth with atmosphere, or Mercury / any equirectangular map) spinning to a location, pin + label, optional orbit ring with a spacecraft cut-out going behind/in front of the planet. | `texture` (`earth`/`mercury`/path), `lon`, `lat`, `fromLon`, `radius`, `pin`, `orbit {rx, ry, tilt, period, sat}`, `kicker`, `title` |
| `timeline` | Horizontal timeline that slides item to item; dots light up red with a pulse (tick SFX). | `items [{date, label, at}]`, `kicker`, `title`, `spacing` |
| `bars` | Comparison bars growing with counting values; highlight bar red; bracketed badge stamp. | `bars [{label, sub, value, unit, decimals, highlight}]`, `max`, `badge {text, at}`, `source` |
| `quote` | Quote / fact / question card: words rise in one by one, red key words, bracket frame, optional planet or photo background. | `text` (`\n` = line break), `red[]`, `kicker`, `attribution`, `size`, `y`, `bg {planet|image}`, `impact` |
| `end` | Branded outro: the viewfinder zooms out from full-screen into the logo, dot pops, wordmark wipe, red FOLLOW pill. | `handle`, `tagline`, `cta` |

Every reel also gets: the brand top bar (logo + tag + date, inside the safe area), word-by-word captions
(Inter Black, active word on a red pill, key words red, safe area: below 250 px and above the bottom 420 px),
film grain + vignette, SFX on every transition / number hit / slam, voice + ducked music.

Adding a component: create `src/scenes/MyScene.tsx` (gets its props + `dur`, `words`, `sceneStart`; local frame 0 =
scene start), optionally export a `cues(props)` returning SFX `[{src, at, volume}]`, register it in
`src/scenes/index.ts`.

## SFX library (`../assets/sfx`)

`whoosh-fast` (whip), `whoosh-deep` (zoom / reveals), `impact-boom`, `hit`, `snap` (bracket lock), `tick`, `pop`,
`riser-short`, `counter-roll`, `news-sting` (outro). Generated with ElevenLabs `/v1/sound-generation`
(except the older `hit`, `whoosh`, `news-sting`).

## Limits / notes

- Everything is drawn with DOM/SVG/Canvas2D (the globe is a per-pixel canvas sphere renderer), so it renders
  headless with no GPU and is fully deterministic. No WebGL is needed.
- Render cost is dominated by the canvas planets; big globes on every scene will slow renders down.
- `rembg` cut-outs are good on product/spacecraft shots, weaker on busy scenes — check the PNG before using it.
- Remotion is free for individuals and companies with ≤ 3 employees (Remotion licence); larger teams need a
  company licence.

## Demo credits (BepiColombo)

Mercury photo + MDIS mosaic: NASA/JHUAPL/CIW (public domain) · Earth: NASA Visible Earth Blue Marble (PD) · Sun: NASA/SDO
(PD) · BepiColombo stack photo: ESA–C. Carreau, CC BY-SA 3.0 IGO · BepiColombo model: NASA (PD) · MESSENGER artwork:
NASA/JHUAPL (PD) · Map data: Natural Earth via world-atlas (PD) · Voice: ElevenLabs · Music: ZOOMED OUT library (ElevenLabs Music).

---

# Themes

`"theme"` in the spec picks colours, fonts, logo and end card for **both** modes (`src/themes.ts`; default
`DEFAULT_THEME` = `zoomedout` here, `behindthebrand` / `chispa` in the copies in those repos).

| theme | look | fonts | accent |
|---|---|---|---|
| `zoomedout` | current ZOOMED OUT look (near-black, red) | Anton titles (caps), Inter text | `#FF2D2D` |
| `behindthebrand` | ink `#111111` stage, cream `#F3EEE4` lines/text (cream `#F3EEE4` / ink `#111111` brand) | Gelasio titles, Barlow Bold text | green `#0E9F6E` |
| `chispa` | Tinte `#0B2125` + Petrol `#0F5560` glow, Nebel `#EEF4EF` lines, Salbei `#9DB8A4` labels | Karantina titles (mixed case, no capital ß), Noto Sans text | Funke `#FF8A3D` (the ONLY accent) |

GRAPHICS scenes are themed by palette + font aliasing (the theme's fonts are registered under the `ZO-Anton` /
`ZO-Inter` names, the top bar shows the theme's brand name). The `la-end` card is themed (Chispa: wordmark from
`public/themes/chispa`, typed sign-off, „Stimme mit KI erstellt“). Theme fonts/logos live in `public/themes/<id>/`
(committed); the monospace is JetBrains Mono (`@fontsource/jetbrains-mono`, OFL) in `public/themes/common/`.

# LINEART mode (Line-Art Story)

Minimal glowing line-art pictograms instead of photos: stick figures (round head, line body, no face) and objects as
thin bright outlines (3.7 px at 1080 wide) with a soft glow, off-white, exactly ONE accent colour on one detail
(awning, phone screen, fresh tiles, a key word). Big glowing title on top, a tiny spaced monospace label below it,
narration typed word by word in sync with the voice (one sentence at a time, lower-left; `"narration": {"pos": "top"}`
for top-left), backgrounds `warm` (dark + soft centre glow) or `grid` (deep navy + fine grid), grain, slow camera drift.
Elements DRAW ON stroke by stroke (stroke-dashoffset, lengths from `@remotion/paths`), the glow fades in after the
strokes. SFX are automatic (soft tick per drawn pictogram, pop on accents / lit, whoosh on camera pushes and `fade`
transitions); music is ducked from the word timings (`speechDb` −20 ≈ the requested −20 dB under speech).

Mode: `"mode": "lineart"` (or automatic when the first scene is an `la-*` scene) → no top bar / word captions, typed
narration instead. Scenes can still be mixed with GRAPHICS scenes in one spec. Use `"transition": "fade"` between
line-art scenes.

### STYLE CHOICE RULE

- **LINEART** for psychology, how-it-works, pricing, thought experiments, A-vs-B stories, tips for small businesses —
  anything that is an idea, not a photographed event.
- **GRAPHICS** for news with real photos, real places, maps, spacecraft, people in the news.
- Unsure? If the strongest visual is a real photo → GRAPHICS. If the strongest visual is a comparison → LINEART.

### Scene types

All `la-*` scenes share: `title`, `label` or `labels: [{at, text}]` (label typed in mono; a title/label identical to
the previous scene's stays put), `bg` (`warm`|`grid`), `items` (below), `camera: [{at, dur, x, y, s}]` (point x,y
moves to the centre at zoom s; slow push `drift` 0.035 by default), `narration: false`.

| type | what | extra props |
|---|---|---|
| `la-title` | big centred title (+ label) | `titleY`, `titleSize` |
| `la-split` | A-vs-B on one thin ground line (person – object – person) or two halves with a dashed divider; one side then changes through item `keys` (lit / dim / pose / walk) | `ground` (y or false), `groundFrom/To`, `divider`, `sides: ["A","B"]`, `sidesY` |
| `la-transform` | pictogram `from` undraws while `to` draws in its place with a pop | `from`, `to` (items), `morphAt` |
| `la-counter` | big monospace number counting up + mono caption | `value`, `start`, `at`, `countDur`, `prefix`, `suffix`, `decimals`, `caption`, `y` |
| `la-flow` | icons connected by drawing arrows, one after another | `nodes: [{kind, label, params, accent}]`, `at`, `step`, `dir` (`h`/`v`), `y` |
| `la-reveal` | statement revealed word by word in sync with the voice, accent word + drawn underline | `lines: [{text, fromWord, accent: [..], size, font: title|text, y}]` |
| `la-end` | theme end card: logo/wordmark, line, sign-off typed in sync, outro word, small note | `signoff`, `fromWord`, `outro`, `outroWord`, `note` |

### Items (`items: [...]`, screen px on the 1080×1920 canvas, times = seconds from scene start or `"w12"` word refs)

| type | props |
|---|---|
| `picto` (default) | `kind`, `x`, `y` (origin = feet / ground for grounded things, centre for icons), `s`, `flip`, `params` (`pose`, `hair`, `dress`, `vest`, `tie`, `hold`, `screen`, `text`, `n`, `pole`, `open`), `accent` (accent detail on from the start), `at`, `dd` (draw time), `out`, `outDur`, `clip: [x1,y1,x2,y2]`, `keys: [{at, dur, x, y, s, o, dim, lit, pose, walk, flip}]`, `sfx` |
| `text` | `text`, `font` (`title`/`text`/`mono`), `size`, `color` (`line`/`accent`/`muted`/`text`/#hex), `anim` (`type`/`fade`/`words` + `fromWord`), `box` (stamp), `align`, `width`, `spacing` |
| `line` / `arrow` | `from: [x,y]`, `to: [x,y]` or x, `bend`, `dashed`, `accent` |
| `grid` | abstract profile grid (avatar, bio lines, 3×3 tiles; no logo): `w`, `content` (`full`/`empty`), `stale: {at}` (greys out), `fresh: {at, step}` (tiles fill in the accent) |
| `counter` | `value`, `start`, `dur`, `prefix`, `suffix`, `decimals`, `size` |

Keys: `walk: true` animates a walk cycle while moving to the key's `x`; `lit: 1` = accent detail lights up + glow
brightens + soft accent halo; `dim: 0.75` = greyed out.

**Pictograms** (`src/lineart/picto.ts`, all parametric and drawable): `person` (poses `stand`, `walk`, `point`,
`phone`, `wave`, `hold`, `think`, `sit`), `woman`, `barber`, `crowd`, `shop`/`storefront`, `barbershop`,
`barberChair`, `scissors`, `comb`, `cafeTable`, `cup`, `croissant`, `bread`, `oven`, `wrench`, `toolbox`, `van`,
`counter`, `door`, `phone` (`screen`: `blank`/`grid`/`post`/`lit`), `feed` (profile grid), `calendar`, `clock`,
`coin`, `coinStack`, `banknote`, `priceTag`, `receipt`, `contract`, `chart`, `arrow`, `lightbulb`, `speechBubble`,
`question`, `check`, `cross`, `house`, `office`, `car`, `globe`, `planet`, `rocket`, `sign`. Add one = a function
returning `[{d, a?, fill?, w?}]` (a person is ~100 units tall).

Quick QA without a full render: `node scripts/stills.mjs specs/<id>.json sheet.jpg 30,120,240,400 --scale 0.5`.

### Worked example — LINEART (`specs/zwei-friseure.json`, Chispa, German)

```jsonc
{
  "id": "zwei-friseure", "theme": "chispa", "mode": "lineart",
  "voice": {"src": "zwei-friseure/voice.mp3", "words": "zwei-friseure/words.json"},
  "music": {"src": "music/curious-1.mp3", "speechDb": -20, "gapDb": -15, "tailDb": -12},
  "narration": {"pos": "bottom", "y": 1470, "size": 58},
  "scenes": [
    {"type": "la-split", "start": 0, "title": "Zwei Friseure.", "label": "G L E I C H E   S T R A S S E", "ground": 1150,
     "camera": [{"at": "w15", "dur": 0.8, "x": 569, "y": 1000, "s": 5.5}],
     "items": [
       {"kind": "barbershop", "x": 290, "y": 1150, "s": 2.1, "at": 0.3, "params": {"text": "FRISEUR"}},
       {"kind": "barbershop", "x": 790, "y": 1150, "s": 2.1, "at": "w2", "params": {"text": "FRISEUR"}},
       {"kind": "woman", "x": 460, "y": 1150, "s": 1.9, "at": "w6",
        "keys": [{"at": "w7", "dur": 1.3, "x": 540, "walk": true}, {"at": "w11", "pose": "phone"}, {"at": "w15", "lit": 1}]}]},
    {"type": "la-split", "start": "w16", "transition": "fade", "title": "Zwei Friseure.", "label": "I N S T A G R A M",
     "ground": false, "sides": ["N R .  1", "N R .  2"],
     "items": [
       {"kind": "phone", "x": 290, "y": 860, "s": 5},
       {"type": "grid", "x": 290, "y": 872, "w": 165, "content": "full", "stale": {"at": "w18"}},
       {"type": "text", "text": "MÄRZ", "font": "mono", "box": true, "x": 290, "y": 846, "at": "w21"},
       {"kind": "phone", "x": 790, "y": 860, "s": 5, "at": "w22"},
       {"type": "grid", "x": 790, "y": 872, "w": 165, "content": "empty", "fresh": {"at": "w24", "step": 0.13}}]},
    {"type": "la-reveal", "start": "w39", "transition": "fade",
     "lines": [{"text": "Dein Profil ist", "fromWord": 39}, {"text": "dein Schaufenster.", "fromWord": 42, "accent": ["Schaufenster"]}]},
    {"type": "la-end", "start": "w49", "transition": "fade", "signoff": "Content, der den Daumen stoppt.", "fromWord": 49,
     "outro": "Chispa!", "outroWord": 54}
  ]
}
```

### Worked example — GRAPHICS (`specs/bepicolombo.json`, ZOOMED OUT)

```jsonc
{
  "id": "bepicolombo", "theme": "zoomedout", "tag": "SPACE", "date": "22 NOV 2026",
  "voice": {"src": "demo/voice.mp3", "words": "demo/words.json"},
  "music": {"src": "music/epic-1.mp3", "speechDb": -21, "gapDb": -14, "tailDb": -13},
  "captions": {"red": ["mercury", "2018"]},
  "scenes": [
    {"type": "zoomOut", "start": 0, "mode": "space", "image": "demo/mercury_messenger.png", "pin": {"label": "MERCURY"}},
    {"type": "photo", "start": "w9-0.1", "src": "demo/bepi_stack.jpg", "fg": "demo/bepi_stack_fg.png", "credit": "ESA–C. Carreau, CC BY-SA 3.0 IGO"},
    {"type": "counter", "start": "w33-0.1", "value": 9, "unit": "FLYBYS"},
    {"type": "end", "start": "w78-0.15", "transition": "bracket"}
  ]
}
```
(abridged — see the full file for every prop).
