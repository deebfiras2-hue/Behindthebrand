#!/usr/bin/env python3
"""edge-tts fallback for scripts/voice.mjs (never-silent voice).
usage: python3 edge_voice.py TEXT_FILE OUT.mp3 OUT_words.json [--voice en-US-AndrewMultilingualNeural] [--rate +8%]
Writes the mp3 and words.json = [[word, start, end], ...] (seconds) from the WordBoundary events.
"""
import asyncio, json, re, sys

import os, ssl

import edge_tts
import edge_tts.communicate as _ec

# behind a TLS-inspecting proxy: trust the system/extra CA bundle and use the proxy from the environment
_ca = os.environ.get('SSL_CERT_FILE') or os.environ.get('REQUESTS_CA_BUNDLE')
if _ca and os.path.exists(_ca):
    _ec.SSL_CTX = ssl.create_default_context(cafile=_ca)
PROXY = os.environ.get('HTTPS_PROXY') or os.environ.get('https_proxy') or None


def main():
    a = sys.argv[1:]
    def opt(k, d):
        return a[a.index(k) + 1] if k in a else d
    text_file, out_mp3, out_words = a[0], a[1], a[2]
    voice = opt('--voice', 'en-US-AndrewMultilingualNeural')
    rate = opt('--rate', '+8%')
    text = open(text_file, encoding='utf8').read()
    # ElevenLabs audio tags like [pause] mean nothing to edge-tts -> drop them
    text = re.sub(r'\[[^\]]*\]', ' ', text)
    text = re.sub(r'\s+', ' ', text).strip()

    async def run():
        try:
            com = edge_tts.Communicate(text, voice, rate=rate, boundary='WordBoundary', proxy=PROXY)
        except TypeError:  # older edge-tts: WordBoundary is the default
            com = edge_tts.Communicate(text, voice, rate=rate, proxy=PROXY)
        words = []
        with open(out_mp3, 'wb') as f:
            async for ch in com.stream():
                if ch['type'] == 'audio':
                    f.write(ch['data'])
                elif ch['type'] == 'WordBoundary':
                    s = ch['offset'] / 1e7
                    words.append([ch['text'], round(s, 3), round(s + ch['duration'] / 1e7, 3)])
        return words

    words, err = None, None
    for attempt in range(4):  # the service drops connections now and then -> retry with backoff
        try:
            words = asyncio.run(run())
            if words:
                break
        except Exception as e:  # noqa
            err = e
            print(f'edge-tts attempt {attempt + 1} failed: {e}', file=sys.stderr)
        import time; time.sleep(2 + 3 * attempt)
    if not words:
        raise SystemExit(f'edge-tts failed: {err}')
    # WordBoundary texts carry no punctuation -> re-attach it from the script tokens when they line up
    toks = text.split()
    norm = lambda s: re.sub(r"[^a-z0-9']", '', s.lower())
    j = 0
    for w in words:
        while j < len(toks) and not norm(toks[j]).startswith(norm(w[0])[:3] or '#'):
            j += 1
        if j < len(toks) and norm(toks[j]) == norm(w[0]):
            w[0] = toks[j]
            j += 1
    if not words:
        raise SystemExit('edge-tts returned no word boundaries')
    json.dump(words, open(out_words, 'w'), indent=0)
    print(f'edge-tts ok: {len(words)} words, voice {voice} rate {rate}')


if __name__ == '__main__':
    main()
