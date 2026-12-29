"""Makes apps/frog-school/voice.bin and voice.js from every sentence the games can say.

Usage: python3 voice.py <piper voice .onnx> <lines.json> [--check <whisper folder>] [--remake <list.json>]   (lines.json comes from `node lines.mjs`)
Voice: en_GB cori (high), trained on public domain LibriVox recordings.
https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/vits-piper-en_GB-cori-high.tar.bz2
"""
import json, multiprocessing, os, re, subprocess, sys, pathlib, wave, io
from difflib import SequenceMatcher
import numpy as np
from piper_tts import PiperVoice, SynthesisConfig

APP = pathlib.Path(__file__).resolve().parents[2] / 'apps' / 'frog-school'
# Said alone, the voice adds a vowel ("say" for sss), so the clean part of each sound is cut out: where to find it, and which moments count.
SOUND = {'sss': ('[[ hˈɪssss ]].', lambda mid, high: mid > 6500), 'mmm': ('[[ hˈʌmmmm ]].', lambda mid, high: mid < 420 and high < 0.02), 'fff': ('[[ fːːːː ]]', lambda mid, high: mid > 5000)}
# Beats of a word, said one at a time as they sound inside the word.
BEATS = {'cat': ['kˈæt'], 'sun': ['sˈʌn'], 'teddy': ['tˈɛ', 'dˈi'], 'mushroom': ['mˈʌʃ', 'ɹˈuːm'], 'feather': ['fˈɛð', 'ðˈə'], 'banana': ['bˈə', 'nˈɑː', 'nˈə'], 'tomato': ['tˈə', 'mˈɑː', 'tˈəʊ'],
         'umbrella': ['ˈʌm', 'bɹˈɛl', 'lˈə'], 'butterfly': ['bˈʌt', 'tˈə', 'flˈaɪ']}

voice = None; rate = json.load(open(sys.argv[1] + '.json'))['audio']['sample_rate']
def norm(t): return [dict(zip('1234567', 'one two three four five six seven'.split())).get(w, w) for w in re.sub(r'[^a-z0-9 ]', '', t.lower().replace('-', ' ')).split()]
hear = None
def start():   # each worker loads its own voice, and ears if asked to check
    global voice, hear
    with turn.get_lock(): core = cores[turn.value % len(cores)]; turn.value += 1
    if hasattr(os, 'sched_setaffinity'): os.sched_setaffinity(0, {core})
    voice = PiperVoice.load(sys.argv[1])
    if '--check' not in sys.argv: return
    import sherpa_onnx   # --check names a folder with sherpa-onnx-whisper-base.en: each take is listened to, and the clearest is kept
    d = sys.argv[sys.argv.index('--check') + 1] + '/base.en-'; ears = sherpa_onnx.OfflineRecognizer.from_whisper(encoder=d + 'encoder.int8.onnx', decoder=d + 'decoder.int8.onnx', tokens=d + 'tokens.txt', num_threads=1)
    def hear(a):
        q = ears.create_stream(); q.accept_waveform(rate, np.concatenate([np.zeros(rate // 4, np.float32), a, np.zeros(rate // 2, np.float32)]).astype(np.float32)); ears.decode_stream(q); return norm(q.result.text)

def raw(text, slow, lively=0.6):
    buf = io.BytesIO()
    with wave.open(buf, 'wb') as w: voice.synthesize_wav(text, w, syn_config=SynthesisConfig(length_scale=slow, noise_scale=lively, noise_w_scale=0.6))
    buf.seek(0); a = np.frombuffer(wave.open(buf).readframes(10**9), np.int16).astype(np.float32) / 32768
    loud = np.flatnonzero(np.abs(a) > 0.012); a = a[max(0, loud[0] - rate // 40): loud[-1] + rate // 12]   # trim the silence, keep a little air
    a = a * min(0.89 / np.abs(a).max(), 0.115 / np.sqrt(np.mean(a[np.abs(a) > 0.02] ** 2)))
    n = rate // 100; a[:n] *= np.linspace(0, 1, n); a[-n:] *= np.linspace(1, 0, n); return a

def stretch(text, slow, good, n):   # the longest unbroken stretch that is only this sound
    a = raw(text, slow, 0.4); run = []; top = []
    for i in range(0, len(a) - n, n):
        z = a[i:i + n]; p = np.abs(np.fft.rfft(z * np.hanning(n))) ** 2; h = np.fft.rfftfreq(n, 1 / rate)
        if np.sqrt((z ** 2).mean()) > 0.008 and good((p * h).sum() / p.sum(), p[h > 700].sum() / p.sum()): run = run + [i]; top = max(top, run, key=len)
        else: run = []
    return a, top

def sound(q, seconds=0.75):
    text, good = SOUND[q]; n = rate // 25; top = []
    for _ in range(12):
        a, found = stretch(text, 3.2 if q == 'mmm' else 2.2, good, n)
        if len(found) > len(top): top, src = found, a
        if len(top) * n > rate * (0.6 if q == 'mmm' else 0.16): break
    a = src[top[0] + n // 4: top[-1] + n - n // 4]
    if q != 'mmm':   # a hiss can be made longer by overlapping short grains of itself
        g = int(rate * 0.06); w = np.hanning(g); out = np.zeros(int(rate * seconds) + g); rng = np.random.default_rng(3)
        for i in range(0, len(out) - g, g // 2): k = rng.integers(0, len(a) - g); z = a[k:k + g]; out[i:i + g] += w * z / (np.sqrt((z ** 2).mean()) + 1e-6)
        a = out
    a = a * 0.09 / np.sqrt((a ** 2).mean()); f = int(rate * 0.07); a[:f] *= np.linspace(0, 1, f); a[-f:] *= np.linspace(1, 0, f); return a.astype(np.float32)

def best(text, slow, tries):   # the take that is heard most exactly
    want, top = norm(text), None
    for k in range(tries if hear else 1):
        a = raw(text if len(text) > 13 else text[:-1] + '.!,?'[k % 4], slow * (1 + 0.05 * (k % 4)), 0.6 - 0.05 * (k % 5))
        if not hear: return a
        score = SequenceMatcher(None, ' '.join(want), ' '.join(hear(a))).ratio()
        if top is None or score > top[0]: top = (score, a)
        if score == 1 or (score > 0.93 and k): break
    return top[1]

def make(t):
    m = re.fullmatch(r'(\w+) (\d)', t)
    if m and m[1] in BEATS:   # one beat of a word: the middling take, so a stray long one is never used
        a = sorted((raw(f'[[ {BEATS[m[1]][int(m[2]) - 1]} ]].', 1.2) for _ in range(5)), key=len)[1]
    elif '{' in t:   # a stretched sound stands by itself, with a little quiet on each side
        gap, parts = np.zeros(int(rate * 0.13), np.float32), []
        for p in re.split(r'\{(\w+)\}', t):
            if p in SOUND: parts += [gap, sound(p), gap]
            elif re.search(r'\w', p): parts.append(best(p.strip(' ,'), 1.14, 5))
        a = np.concatenate(parts)
    else: a = best(t, 1.24 if len(t) < 14 else 1.14, 16 if len(t) < 14 else 4)
    mp3 = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(rate), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '40k', '-write_xing', '0', '-f', 'mp3', '-'], input=a.astype(np.float32).tobytes(), capture_output=True, check=True).stdout
    return mp3, round(len(a) / rate + 0.05, 2)

lines = json.load(open(sys.argv[2])); at = 0; clips = {}
# Sentences that already have a clip keep it, except the ones listed in a file given with --remake.
again = set(json.load(open(sys.argv[sys.argv.index('--remake') + 1]))) if '--remake' in sys.argv else set()
old = {}
if (APP / 'voice.bin').exists():
    data = (APP / 'voice.bin').read_bytes(); src = (APP / 'voice.js').read_text(); src = src[src.index('{'):src.rindex('}') + 1]
    old = {t: (data[a:a + n], sec) for t, (a, n, sec) in json.loads(src).items() if t not in again}
def get(t): return old.get(t) or make(t)
# One process for each core, each with one thread, is far quicker than sharing.
cores = multiprocessing.Array('i', sorted(os.sched_getaffinity(0)) if hasattr(os, 'sched_getaffinity') else [0]); turn = multiprocessing.Value('i', 0)
with multiprocessing.get_context('fork').Pool(len(cores), start) as pool, open(APP / 'voice.tmp', 'wb') as out:
    for t, (mp3, sec) in zip(lines, pool.imap(get, lines, 4)): out.write(mp3); clips[t] = [at, len(mp3), sec]; at += len(mp3)
os.replace(APP / 'voice.tmp', APP / 'voice.bin')
body = ',\n'.join(f'{json.dumps(t, ensure_ascii=False)}:{json.dumps(c, separators=(",", ":"))}' for t, c in clips.items())
(APP / 'voice.js').write_text('// Made by sources/frog-school/voice.py. For each sentence: where its clip starts in voice.bin, how long it is there, and its seconds.\nexport const CLIPS = {\n' + body + '\n};\n')
print(len(lines), 'clips', at // 1024, 'KB', round(sum(c[2] for c in clips.values()) / 60, 1), 'min')
