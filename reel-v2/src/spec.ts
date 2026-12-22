// ZOOMED OUT reel spec — the JSON contract between the daily routine and the engine.
export type Word = [string, number, number]; // [text, startSec, endSec] (already speed-adjusted)

export type TransitionKind = 'cut' | 'whip' | 'whipUp' | 'zoom' | 'bracket' | 'flash' | 'fade';

export type SceneBase = {
  type: string;
  /** start time: seconds (number) or "w<index>" = start of that word in words.json */
  start: number | string;
  /** transition INTO this scene (default 'whip') */
  transition?: TransitionKind;
  /** show word captions during this scene (default true) */
  captions?: boolean;
  /** LINEART: hide the typed narration during this scene (default true) */
  narration?: boolean;
  /** optional kinetic title drawn on top of this scene */
  overlay?: KineticProps;
  [k: string]: unknown;
};

export type KineticLine = {text: string; at: number; red?: string[]; bracket?: string; bracketAt?: number; bracketLabel?: string};
export type KineticProps = {lines: KineticLine[]; exitAt?: number; y?: number; size?: number};

export type Sfx = {src: string; at: number; volume?: number};

export type ReelSpec = {
  id: string;
  /** colours / fonts / logo / end card: "zoomedout" | "behindthebrand" | "chispa" (src/themes.ts) */
  theme?: string;
  /** "magazine" (DEFAULT for Behind The Brand: mg-* scenes, full-bleed cream/ink, big word captions, progress bar),
   *  "graphics" (photo/news scenes + top bar + word captions) or "lineart" (la-* scenes + typed narration).
   *  Default: inferred from the first scene type (mg-* / la-* / legacy), else DEFAULT_MODE in src/themes.ts. */
  mode?: 'graphics' | 'lineart' | 'magazine' | 'cartoon';
  /** CARTOON: who speaks when + 30 fps loudness for lip-sync (files written by scripts/voice-cast.mjs) */
  lines?: {who: string; s: number; e: number; w0: number; w1: number}[] | string;
  env?: number[] | string;
  /** MAGAZINE: last-second sign-off (wordmark + handle over the final scene); false = none */
  end?: {dur?: number; handle?: string} | false;
  /** LINEART narration: typed word by word, one sentence at a time (pos "bottom" = lower-left, "top" = top-left) */
  narration?: {pos?: 'bottom' | 'top'; x?: number; y?: number; size?: number; width?: number} | false;
  fps?: number;
  width?: number;
  height?: number;
  /** total length in seconds (default: last word end + 2.6) */
  duration?: number;
  tag?: string; // small category tag in the top bar, e.g. "SPACE"
  date?: string;
  voice: {src: string; words: Word[] | string; volume?: number};
  music?: {src: string; speechDb?: number; gapDb?: number; tailDb?: number; offset?: number; mute?: [number | string, number | string][]};
  captions?: {
    red?: string[]; // words (case-insensitive, punctuation ignored) drawn in red
    replace?: {from: number; to: number; text: string}[]; // merge word indices [from..to] into one token
    maxWords?: number;
    y?: number;
    /** MAGAZINE: words always drawn green, caption size (px) */
    green?: string[];
    size?: number;
  };
  scenes: SceneBase[];
  sfx?: Sfx[];
  sfxVolume?: number;
  cover?: {frame: number};
};
