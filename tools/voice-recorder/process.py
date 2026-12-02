#!/usr/bin/env python3
"""Turn raw recorder takes into game-ready voice clips.

Reads   tools/voice-recorder/recordings/<fighter>/<line>.wav
        tools/voice-recorder/tuning.json      (settings saved from the tuner page, optional)
Writes  assets/audio/voices/cast/<fighter>/<line>.m4a
        assets/audio/voices/cast/manifest.json

Each fighter has settings: pitch, voice size (formants), speed, echo removal, tone (bass,
presence, brightness), texture, grit, robot and tremble. Fighters without saved settings
get automatic ones that spread the cast across a wide range of voices.

Usage: python3 process.py [fighter ...]
"""
import io
import json
import os
import re
import subprocess
import sys
import tempfile
import wave
from fractions import Fraction

import numpy as np
from scipy import signal

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
RAW = os.path.join(HERE, 'recordings')
TUNING = os.path.join(HERE, 'tuning.json')
OUT = os.path.join(ROOT, 'assets', 'audio', 'voices', 'cast')
LINES = ['attack-1', 'attack-2', 'attack-3', 'pain-1', 'pain-2', 'ko', 'super-1', 'super-2']
# If a take is unusable, the game uses this line from the same fighter instead.
FALLBACK = {'attack-1': 'attack-2', 'attack-2': 'attack-1', 'attack-3': 'attack-2',
            'pain-1': 'pain-2', 'pain-2': 'pain-1', 'ko': 'pain-2'}
TARGET_RMS = {'attack': .17, 'pain': .16, 'ko': .15, 'super': .15}

DEFAULTS = {'pitch': 0.0, 'size': 0.0, 'speed': 1.0, 'dereverb': .7, 'bass': 0.0, 'presence': 0.0,
            'brightness': 0.0, 'texture': 'clean', 'grit': 0.0, 'robot': 0.0, 'tremble': 0.0, 'level': 0.0}
TEXTURES = ['clean', 'nasal', 'airy', 'gritty', 'breathy']
# Tone shapes dealt out by pitch so neighbouring fighters sound different: (brightness, presence, bass)
TONES = [(0, 0, 0), (-4, -2, 5), (3.5, 4, -2), (-2, 4, 3), (2.5, -3, 2), (-5, 2, 6), (4, 1, -3), (-1, -4, 4)]
HUMAN_RANGE = (100, 285)
MONSTER_RANGE = (68, 98)
PRESETS = {
    'hero': {'size': 0, 'bass': 1, 'presence': 2, 'brightness': .5, 'texture': 'clean', 'grit': 0, 'robot': 0, 'tremble': 0},
    'brute': {'size': -3, 'bass': 4, 'presence': -1, 'brightness': -2, 'texture': 'gritty', 'grit': .45, 'robot': 0, 'tremble': 0},
    'youth': {'size': 2, 'bass': -2, 'presence': 2, 'brightness': 2, 'texture': 'airy', 'grit': 0, 'robot': 0, 'tremble': 0},
    'elder': {'size': -1, 'bass': 2, 'presence': -2, 'brightness': -2, 'texture': 'breathy', 'grit': .15, 'robot': 0, 'tremble': .08},
    'sinister': {'size': -1.5, 'bass': 3, 'presence': 3, 'brightness': -3, 'texture': 'nasal', 'grit': .1, 'robot': 0, 'tremble': 0},
    'demon': {'size': -5, 'bass': 6, 'presence': -1, 'brightness': -4, 'texture': 'gritty', 'grit': .6, 'robot': 0, 'tremble': 0},
    'robot': {'size': 0, 'bass': -1, 'presence': 3, 'brightness': 1, 'texture': 'nasal', 'grit': 0, 'robot': .35, 'tremble': 0},
    'trickster': {'size': 2.5, 'bass': -2, 'presence': 4, 'brightness': 2, 'texture': 'nasal', 'grit': 0, 'robot': 0, 'tremble': 0},
}


# ---------- input ----------

def load(path):
    with wave.open(path) as w:
        sr = w.getframerate()
        x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float64) / 32768
    return x, sr


def frame_db(x, sr):
    hop = int(sr * .01)
    n = len(x) // hop
    if n == 0:
        return np.array([-120.0]), hop
    e = np.sqrt((x[:n * hop].reshape(n, hop) ** 2).mean(1) + 1e-12)
    return 20 * np.log10(e), hop


def usable(x, sr):
    db, _ = frame_db(x, sr)
    floor, peak = np.percentile(db, 10), db.max()
    voiced = (db > max(floor + 15, peak - 35)).sum() / 100
    return np.abs(x).max() >= .04 and peak - floor >= 18 and voiced >= .08


def trim(x, sr):
    db, hop = frame_db(x, sr)
    floor, peak = np.percentile(db, 10), db.max()
    active = np.where(db > max(floor + 15, peak - 35))[0]
    start = max(0, active[0] * hop - int(.015 * sr))
    end = min(len(x), (active[-1] + 1) * hop + int(.04 * sr))
    return fade(x[start:end].copy(), sr)


def fade(y, sr, fade_in=.005, fade_out=.03):
    a, b = min(len(y), int(fade_in * sr)), min(len(y), int(fade_out * sr))
    y[:a] *= np.linspace(0, 1, a)
    y[len(y) - b:] *= np.linspace(1, 0, b)
    return y


# ---------- cleanup ----------

def highpass(x, sr, cutoff=85):
    b, a = signal.butter(2, cutoff / (sr / 2), 'high')
    return signal.lfilter(b, a, x)


def dereverb(x, sr, strength):
    """Remove room echo: subtract a decayed copy of each frequency's recent past (late reverb)."""
    if strength <= 0:
        return x
    rt60 = .3 + .9 * strength
    floor_db = -(8 + 27 * strength)
    delay = .04
    n = 1024
    hop = n // 4
    _, _, spec = signal.stft(x, sr, nperseg=n, noverlap=n - hop)
    mag = np.abs(spec)
    lag = max(1, int(delay * sr / hop))
    decay = 10 ** (-3 * delay / rt60)
    late = np.zeros_like(mag)
    # Accumulate the decaying tail of everything said before, not just one echo.
    for t in range(lag, mag.shape[1]):
        late[:, t] = decay * np.maximum(mag[:, t - lag], late[:, t - lag] if t - lag >= 0 else 0)
    gain = np.clip(1 - (1 + strength) * late / np.maximum(mag, 1e-9), 10 ** (floor_db / 20), 1)
    gain = signal.convolve2d(gain, np.ones((3, 3)) / 9, mode='same', boundary='symm')
    _, y = signal.istft(spec * gain, sr, nperseg=n, noverlap=n - hop)
    return y[:len(x)]


def gate(x, sr, below_peak_db=28, ratio=4):
    """Downward expander: pushes the quiet tail after each shout further down."""
    hop = int(.005 * sr)
    n = len(x) // hop
    if n < 2:
        return x
    env = np.sqrt((x[:n * hop].reshape(n, hop) ** 2).mean(1) + 1e-12)
    db = 20 * np.log10(env)
    threshold = db.max() - below_peak_db
    reduce_db = np.where(db < threshold, (db - threshold) * (ratio - 1), 0)
    smooth = np.copy(reduce_db)
    for i in range(1, n):
        previous = smooth[i - 1]
        smooth[i] = previous * .6 + reduce_db[i] * .4 if reduce_db[i] < previous else previous * .5 + reduce_db[i] * .5
    gains = np.repeat(10 ** (smooth / 20), hop)
    gains = np.concatenate([gains, np.full(len(x) - len(gains), gains[-1])])
    return x * gains


# ---------- pitch, voice size and speed (TD-PSOLA) ----------

def track_f0(x, sr, strict=False):
    """Pitch per 5 ms hop using YIN (robust against octave errors on shouts); 0 where unvoiced."""
    hop, window = int(.005 * sr), int(.025 * sr)
    lo, hi = int(sr / 600), int(sr / 55)
    loud = np.sqrt(np.mean(x ** 2)) * .3
    count = max(1, (len(x) - window - hi) // hop + 1)
    f0 = np.zeros(count)
    for k in range(count):
        seg = x[k * hop:k * hop + window + hi]
        head = seg[:window]
        if len(seg) < window + hi or np.sqrt(np.mean(head ** 2)) < loud:
            continue
        n = 1 << int(np.ceil(np.log2(len(seg) + window)))
        ac = np.fft.irfft(np.fft.rfft(seg, n) * np.conj(np.fft.rfft(head, n)), n)[:hi + 1]
        squares = np.concatenate([[0], np.cumsum(seg ** 2)])
        energy = squares[window:window + hi + 1] - squares[:hi + 1]
        diff = energy[0] + energy - 2 * ac
        diff[0] = 0
        running = np.cumsum(diff[1:])
        cmnd = np.ones(hi + 1)
        cmnd[1:] = diff[1:] * np.arange(1, hi + 1) / np.maximum(running, 1e-12)
        below = np.where(cmnd[lo:hi] < .15)[0]
        if len(below):
            tau = lo + below[0]
            while tau + 1 < hi and cmnd[tau + 1] < cmnd[tau]:
                tau += 1
        else:
            tau = lo + int(np.argmin(cmnd[lo:hi]))
            if strict or cmnd[tau] > .35:
                continue
        # Parabolic interpolation for sub-sample accuracy.
        if 1 <= tau < hi:
            a_, b_, c_ = cmnd[tau - 1], cmnd[tau], cmnd[tau + 1]
            shift = .5 * (a_ - c_) / max(a_ - 2 * b_ + c_, 1e-12)
            tau = tau + float(np.clip(shift, -1, 1))
        f0[k] = sr / tau
    # Fill single-frame gaps, drop isolated blips and stray octave jumps.
    for k in range(1, count - 1):
        if f0[k] == 0 and f0[k - 1] and f0[k + 1]:
            f0[k] = (f0[k - 1] + f0[k + 1]) / 2
        elif f0[k] and not f0[k - 1] and not f0[k + 1]:
            f0[k] = 0
    voiced = f0 > 0
    if voiced.sum() > 4:
        smooth = signal.medfilt(np.where(voiced, f0, 0), 5)
        f0 = np.where(voiced & (smooth > 0), smooth, f0)
    return f0, hop


def pitch_marks(x, sr, f0, hop):
    smooth = signal.lfilter(*signal.butter(2, 900 / (sr / 2)), x)
    marks, periods, voiced = [], [], []
    t = 0
    unvoiced_step = int(.005 * sr)
    while t < len(x):
        k = min(int(t / hop), len(f0) - 1)
        if f0[k]:
            period = sr / f0[k]
            if voiced and voiced[-1]:
                lo, hi = int(t - period * .2), int(t + period * .2)
                lo, hi = max(0, lo), min(len(x), max(lo + 1, hi))
                t = lo + int(np.argmax(smooth[lo:hi]))
            marks.append(t)
            periods.append(int(period))
            voiced.append(True)
            t += max(1, int(period))
        else:
            marks.append(t)
            periods.append(unvoiced_step)
            voiced.append(False)
            t += unvoiced_step
    return np.array(marks), np.array(periods), np.array(voiced)


def psola(x, sr, pitch_ratio, time_ratio):
    if abs(pitch_ratio - 1) < .003 and abs(time_ratio - 1) < .003:
        return x
    f0, hop = track_f0(x, sr)
    marks, periods, voiced = pitch_marks(x, sr, f0, hop)
    out_len = int(len(x) * time_ratio)
    y = np.zeros(out_len + 4 * int(sr / 50))
    weight = np.zeros_like(y)
    padded = np.concatenate([np.zeros(sr // 20), x, np.zeros(sr // 20)])
    offset = sr // 20
    ts = 0.0
    while ts < out_len:
        ta = ts / time_ratio
        i = min(len(marks) - 1, int(np.searchsorted(marks, ta)))
        if i > 0 and abs(marks[i - 1] - ta) < abs(marks[i] - ta):
            i -= 1
        m, p = marks[i], max(8, periods[i])
        window = np.hanning(2 * p + 1)
        grain = padded[offset + m - p:offset + m + p + 1]
        if len(grain) < len(window):
            break
        start = int(round(ts)) - p
        if start >= 0:
            y[start:start + len(window)] += grain * window
            weight[start:start + len(window)] += window
        ts += p / pitch_ratio if voiced[i] else p
    weight = np.maximum(weight, .4)
    return (y / weight)[:out_len]


def wsola(x, sr, rate):
    """Time-stretch by `rate` (output/input length) keeping pitch; used for rough, unpitched takes."""
    if abs(rate - 1) < .003:
        return x
    frame = int(.04 * sr)
    out_hop = frame // 4
    in_hop = out_hop / rate
    tolerance = int(.006 * sr)
    window = np.hanning(frame)
    out_len = int(len(x) * rate)
    y = np.zeros(out_len + 2 * frame)
    norm = np.zeros_like(y)
    padded = np.concatenate([np.zeros(tolerance), x, np.zeros(2 * frame + 2 * tolerance)])
    natural = padded[tolerance:tolerance + frame]
    k = 0
    while k * out_hop < out_len:
        center = int(k * in_hop) + tolerance
        if center + frame + tolerance > len(padded):
            break
        if k:
            region = padded[center - tolerance:center + tolerance + frame]
            best = center - tolerance + int(np.argmax(np.correlate(region, natural, 'valid')))
        else:
            best = center
        y[k * out_hop:k * out_hop + frame] += padded[best:best + frame] * window
        norm[k * out_hop:k * out_hop + frame] += window
        natural = padded[best + out_hop:best + out_hop + frame]
        k += 1
    return (y / np.maximum(norm, 1e-3))[:out_len]


def shift_voice(x, sr, pitch_st, size_st, speed):
    """pitch_st: semitones of pitch; size_st: formant shift (negative = bigger body); speed: pace."""
    size = 2 ** (size_st / 12)
    if abs(size_st) > .05:
        ratio = Fraction(size).limit_denominator(300)
        x = signal.resample_poly(x, ratio.denominator, ratio.numerator)
    else:
        size = 1.0
    pitch = 2 ** (pitch_st / 12) / size
    time = size / max(.5, speed)
    f0, _ = track_f0(x, sr)
    if np.mean(f0 > 0) >= .4:
        return psola(x, sr, pitch, time)
    # Rough or screamed take: resample for pitch, then restore the timing.
    if abs(pitch - 1) > .003:
        ratio = Fraction(pitch).limit_denominator(300)
        x = signal.resample_poly(x, ratio.denominator, ratio.numerator)
    return wsola(x, sr, time * pitch)


# ---------- colour ----------

def tone(x, sr, brightness, presence, bass):
    spectrum = np.fft.rfft(x)
    freqs = np.fft.rfftfreq(len(x), 1 / sr) + 1
    gain_db = brightness * np.log2(np.maximum(freqs, 1000) / 1000)
    gain_db += presence * np.exp(-((np.log2(freqs / 3000)) ** 2) / (2 * .35 ** 2))
    gain_db += bass * np.exp(-((np.log2(freqs / 200)) ** 2) / (2 * .45 ** 2))
    return np.fft.irfft(spectrum * 10 ** (gain_db / 20), len(x))


def texture(x, sr, kind):
    if kind == 'nasal':
        b, a = signal.iirpeak(1150 / (sr / 2), 2.2)
        return x + .9 * signal.lfilter(b, a, x)
    if kind == 'airy':
        b, a = signal.butter(2, 5500 / (sr / 2), 'high')
        return x + .8 * signal.lfilter(b, a, x)
    if kind == 'breathy':
        # Noise shaped by the voice's own envelope adds breath.
        env = np.abs(signal.hilbert(x))
        env = signal.lfilter(*signal.butter(1, 30 / (sr / 2)), env)
        noise = signal.lfilter(*signal.butter(2, [1500 / (sr / 2), 7000 / (sr / 2)], 'band'), np.random.default_rng(7).standard_normal(len(x)))
        return x + .35 * env * noise
    return x


def grit(x, amount):
    if amount <= 0:
        return x
    drive = 1 + amount * 6
    peak = max(np.abs(x).max(), 1e-9)
    return (1 - amount * .6) * x + amount * .6 * np.tanh(x / peak * drive) / np.tanh(drive) * peak


def robotic(x, sr, amount):
    if amount <= 0:
        return x
    ring = x * np.sin(2 * np.pi * 70 * np.arange(len(x)) / sr)
    return (1 - amount) * x + amount * ring


def tremble(x, sr, depth):
    if depth <= 0:
        return x
    t = np.arange(len(x)) / sr
    return x * (1 - depth + depth * np.sin(2 * np.pi * 5.2 * t))


def finish(x, kind, level_db=0.0):
    voiced = x[np.abs(x) > .02 * max(np.abs(x).max(), 1e-9)]
    level = np.sqrt((voiced ** 2).mean()) if len(voiced) else 1e-6
    x = x * TARGET_RMS[kind] * 10 ** (level_db / 20) / max(level, 1e-6)
    return np.tanh(x * 1.1) / np.tanh(1.1) * .92


def process_take(x, sr, settings, line):
    s = {**DEFAULTS, **settings}
    y = highpass(x, sr)
    y = dereverb(y, sr, float(s['dereverb']))
    y = gate(trim(y, sr), sr)
    y = shift_voice(y, sr, float(s['pitch']), float(s['size']), float(s['speed']))
    y = tone(y, sr, float(s['brightness']), float(s['presence']), float(s['bass']))
    y = texture(y, sr, s['texture'])
    y = grit(y, float(s['grit']))
    y = robotic(y, sr, float(s['robot']))
    y = tremble(y, sr, float(s['tremble']))
    return fade(finish(y, line.split('-')[0], float(s['level'])), sr, .003, .02)


# ---------- automatic settings ----------

def median_f0(x, sr):
    f0, _ = track_f0(x, sr, strict=True)
    voiced = f0[f0 > 0]
    return float(np.median(voiced)) if len(voiced) else None


def profiles():
    source = open(os.path.join(ROOT, 'assets', 'fighter-voices.js'), encoding='utf-8').read()
    found = {}
    for name, body in re.findall(r"'?([\w-]+)'?:\{(kind:'\w+',f0:\d+[^}]*)\}", source):
        kind = re.search(r"kind:'(\w+)'", body).group(1)
        f0 = float(re.search(r'f0:(\d+)', body).group(1))
        growl = float(re.search(r'growl:([\d.]+)', body).group(1)) if 'growl' in body else 0
        found.setdefault(name, {'kind': kind, 'f0': f0, 'growl': growl})
    return found


def fighter_takes(fighter):
    takes, rejected = {}, []
    for line in LINES:
        path = os.path.join(RAW, fighter, line + '.wav')
        if not os.path.exists(path):
            continue
        x, sr = load(path)
        if usable(x, sr):
            takes[line] = (x, sr)
        else:
            rejected.append(line)
    return takes, rejected


def measured_pitch(takes):
    found = [median_f0(*takes[line]) for line in ('super-1', 'super-2', 'attack-3') if line in takes]
    found = [f for f in found if f]
    return float(np.median(found)) if found else 150.0


def auto_settings(fighters, voice_profiles, measured):
    """Spread the cast over a wide range: each fighter gets a pitch slot, tone shape and texture."""
    settings = {}
    for group, (low, high), limits in (('human', HUMAN_RANGE, (-7, 5)), ('monster', MONSTER_RANGE, (-9, -2))):
        members = [f for f in fighters if (voice_profiles.get(f, {}).get('kind') == 'monster') == (group == 'monster')]
        members.sort(key=lambda f: (np.log2(measured[f]) + np.log2(voice_profiles.get(f, {'f0': 125})['f0'] * 1.55), f))
        for rank, fighter in enumerate(members):
            target = low * (high / low) ** (rank / max(1, len(members) - 1))
            pitch = float(np.clip(12 * np.log2(target / measured[fighter]), *limits))
            settings[fighter] = {**DEFAULTS, 'pitch': round(pitch, 1),
                                 # Voice size follows pitch partway, so low voices sound bigger without sounding slowed.
                                 'size': round(float(np.clip(pitch * .4, -4, 2.5)), 1)}
    order = sorted(fighters, key=lambda f: np.log2(measured[f]) + settings[f]['pitch'] / 12)
    for rank, fighter in enumerate(order):
        profile = voice_profiles.get(fighter, {'kind': 'male', 'f0': 125, 'growl': 0})
        s = settings[fighter]
        s['brightness'], s['presence'], s['bass'] = TONES[rank % len(TONES)]
        s['texture'] = TEXTURES[rank % 4]
        s['grit'] = round(max(min(.35, profile.get('growl', 0)), .3 if s['texture'] == 'gritty' else 0), 2)
        if profile['kind'] == 'monster':
            s.update(PRESETS['demon'])
        elif profile['kind'] == 'robot':
            s['robot'] = .3
        elif profile['kind'] == 'elder':
            s['tremble'] = .07
    return settings


def load_tuning():
    return json.load(open(TUNING)) if os.path.exists(TUNING) else {}


def all_settings():
    """Automatic settings overlaid with anything saved from the tuner."""
    voice_profiles = profiles()
    fighters = sorted(d for d in os.listdir(RAW) if os.path.isdir(os.path.join(RAW, d)))
    measured = {f: measured_pitch(fighter_takes(f)[0]) for f in fighters}
    settings = auto_settings(fighters, voice_profiles, measured)
    for fighter, saved in load_tuning().items():
        if fighter in settings:
            settings[fighter] = {**settings[fighter], **saved}
    return settings, measured


# ---------- output ----------

def wav_bytes(x, sr):
    buffer = io.BytesIO()
    with wave.open(buffer, 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())
    return buffer.getvalue()


def encode(x, sr, path):
    with tempfile.NamedTemporaryFile(suffix='.wav', delete=False) as tmp:
        tmp.write(wav_bytes(x, sr))
        name = tmp.name
    os.makedirs(os.path.dirname(path), exist_ok=True)
    subprocess.run(['afconvert', '-f', 'm4af', '-d', 'aac', '-b', '64000', name, path], check=True)
    os.unlink(name)


def render_fighter(fighter, settings):
    takes, rejected = fighter_takes(fighter)
    lines = {}
    for line, (x, sr) in takes.items():
        encode(process_take(x, sr, settings, line), sr, os.path.join(OUT, fighter, line + '.m4a'))
        lines[line] = line
    for line in LINES:
        if line in lines:
            continue
        substitute, seen = FALLBACK.get(line), {line}
        while substitute and substitute not in takes and substitute not in seen:
            seen.add(substitute)
            substitute = FALLBACK.get(substitute)
        if substitute in takes:
            lines[line] = substitute
    return lines, rejected


def write_manifest(updates):
    path = os.path.join(OUT, 'manifest.json')
    manifest = json.load(open(path)) if os.path.exists(path) else {}
    manifest.update(updates)
    os.makedirs(OUT, exist_ok=True)
    json.dump(manifest, open(path, 'w'), indent=1, sort_keys=True)


def main(only=None):
    settings, measured = all_settings()
    updates = {}
    for fighter in sorted(settings):
        if only and fighter not in only:
            continue
        lines, rejected = render_fighter(fighter, settings[fighter])
        updates[fighter] = lines
        s = settings[fighter]
        final = measured[fighter] * 2 ** (s['pitch'] / 12)
        print(f"{fighter:10} recorded {measured[fighter]:4.0f} Hz  pitch {s['pitch']:+.1f}  size {s['size']:+.1f}  "
              f"final {final:4.0f} Hz  {s['texture']:7} bright {s['brightness']:+} pres {s['presence']:+} bass {s['bass']:+}"
              + (f"  REJECTED {rejected}" if rejected else ''), flush=True)
    write_manifest(updates)


if __name__ == '__main__':
    main(set(sys.argv[1:]) or None)
