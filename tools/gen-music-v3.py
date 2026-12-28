#!/usr/bin/env python3
"""Brand-new high-energy 138 BPM Cyber-Phonk / Glitch-Tech soundtrack for Promo V3 (F minor).
Completely distinct from dark-tech-minimal (120 BPM Am): heavy saturated 808 glides, aggressive
snare/clap, rapid 16th/32nd trap hi-hat rolls, gritty synth riff, snare build, and hard bass drop.
Usage:
  python3 tools/gen-music-v3.py public/music/cyber-rush-short.wav 32 28
  python3 tools/gen-music-v3.py public/music/cyber-rush-long.wav 58 52
"""
import math
import random
import struct
import sys
import wave

SR = 44100
BPM = 138.0
BEAT = 60.0 / BPM
BAR = BEAT * 4.0
LENGTH = float(sys.argv[2]) if len(sys.argv) > 2 else 32.0
OUTRO = float(sys.argv[3]) if len(sys.argv) > 3 else 28.0
N = int(SR * LENGTH)
random.seed(42)

L = [0.0] * N
R = [0.0] * N


def hz(midi):
    return 440.0 * (2.0 ** ((midi - 69.0) / 12.0))


def add(start, samples, gain=1.0, pan=0.0):
    i0 = int(start * SR)
    gl = gain * math.cos((pan + 1.0) * math.pi / 4.0)
    gr = gain * math.sin((pan + 1.0) * math.pi / 4.0)
    for k, s in enumerate(samples):
        i = i0 + k
        if i >= N:
            break
        if i >= 0:
            L[i] += s * gl
            R[i] += s * gr


def hard_kick():
    n = int(SR * 0.32)
    out, ph = [], 0.0
    for i in range(n):
        t = i / SR
        f = 42.0 + 180.0 * math.exp(-t * 48.0)
        ph += 2.0 * math.pi * f / SR
        body = math.tanh(math.sin(ph) * 2.1) * math.exp(-t * 9.5)
        click = math.sin(2.0 * math.pi * 1600.0 * t) * math.exp(-t * 240.0) * 0.35
        out.append(body + click)
    return out


def sub_808(freq_start, freq_end, dur):
    n = int(SR * dur)
    out, ph = [], 0.0
    for i in range(n):
        t = i / SR
        u = min(1.0, t / max(0.06, dur * 0.35))
        f = freq_start + (freq_end - freq_start) * (u * u)
        ph += 2.0 * math.pi * f / SR
        s = math.sin(ph) + 0.25 * math.sin(2.0 * ph)
        sat = math.tanh(s * 2.4)
        env = min(1.0, t * 250.0) * math.exp(-t * 2.8) * min(1.0, (dur - t) * 140.0)
        out.append(sat * env)
    return out


def snare():
    n = int(SR * 0.22)
    out, hp, prev = [], 0.0, 0.0
    for i in range(n):
        t = i / SR
        x = random.uniform(-1.0, 1.0)
        hp = x - 0.82 * prev
        prev = x
        tone = math.sin(2.0 * math.pi * (210.0 + 90.0 * math.exp(-t * 40.0)) * t) * math.exp(-t * 26.0)
        snap = hp * math.exp(-t * 19.0)
        out.append(math.tanh((tone * 0.7 + snap * 0.9) * 1.5))
    return out


def hat(dur=0.055, decay=75.0):
    n = int(SR * dur)
    out, prev = [], 0.0
    for i in range(n):
        x = random.uniform(-1.0, 1.0)
        out.append((x - prev) * math.exp(-i / SR * decay))
        prev = x
    return out


def cyber_lead(freq, dur=0.19):
    n = int(SR * dur)
    out, ph1, ph2, lp = [], 0.0, 0.0, 0.0
    for i in range(n):
        t = i / SR
        ph1 = (ph1 + freq / SR) % 1.0
        ph2 = (ph2 + (freq * 1.006) / SR) % 1.0
        raw = (2.0 * ph1 - 1.0) * 0.55 + (1.0 if ph2 > 0.5 else -1.0) * 0.45
        cut = 0.08 + 0.42 * math.exp(-t * 20.0)
        lp += cut * (raw - lp)
        env = min(1.0, t * 300.0) * math.exp(-t * 11.0) * min(1.0, (dur - t) * 150.0)
        out.append(math.tanh(lp * 1.8) * env)
    return out


def cowbell_phonk(freq, dur=0.16):
    n = int(SR * dur)
    out = []
    for i in range(n):
        t = i / SR
        s1 = 1.0 if math.sin(2.0 * math.pi * freq * t) > 0 else -1.0
        s2 = 1.0 if math.sin(2.0 * math.pi * freq * 1.498 * t) > 0 else -1.0
        env = math.exp(-t * 18.0) * min(1.0, t * 400.0)
        out.append((s1 * 0.6 + s2 * 0.4) * env * 0.5)
    return out


# F minor dark cyber-phonk progression: Fm -> Db -> Eb -> C7
ROOTS = [41, 41, 37, 39, 41, 41, 37, 36]
RIFF = [
    (0.0, 65), (0.5, 68), (1.0, 72), (1.5, 70), (2.0, 68), (2.5, 65), (3.0, 63), (3.5, 65),
]
DROP_BAR = 2  # Bar 0-1: tense intro + snare build; Bar 2 (~3.48s): FULL DROP!

K = hard_kick()
SN = snare()
HT_S = hat(0.045, 95.0)
HT_L = hat(0.11, 26.0)

bars = int(math.ceil(LENGTH / BAR))
for b in range(bars):
    t0 = b * BAR
    root = ROOTS[b % len(ROOTS)]
    is_intro = b < DROP_BAR
    is_outro = t0 >= OUTRO

    # Intro snare roll build-up leading directly into Bar 2 drop!
    if b == DROP_BAR - 1:
        for step in range(16):
            tt = t0 + step * (BEAT / 4.0)
            g = 0.14 + 0.42 * (step / 15.0)
            add(tt, SN, g, pan=(step % 2 - 0.5) * 0.3)
        continue

    if is_intro:
        # Bar 0: ominous pulse + cyber lead stab
        add(t0, K, 0.85)
        add(t0, sub_808(hz(root), hz(root), BAR * 0.9), 0.55)
        for off, note in RIFF[:4]:
            add(t0 + off * BEAT, cyber_lead(hz(note), 0.16), 0.22, pan=-0.2)
        continue

    if is_outro:
        # Clean energetic outro pulse without harsh snare clutter
        add(t0, K, 0.72)
        add(t0 + 2 * BEAT, K, 0.65)
        add(t0, sub_808(hz(root), hz(root), BEAT * 3.6), 0.45)
        for off, note in RIFF:
            add(t0 + off * BEAT, cyber_lead(hz(note), 0.18), 0.16, pan=0.3 if int(off * 2) % 2 else -0.3)
        continue

    # FULL DROP BARS: punchy syncopated kick + 808 + snappy snare + trap hi-hat rolls + phonk synth
    kick_pos = [0.0, 0.75, 1.5, 2.5, 3.25] if b % 2 == 0 else [0.0, 1.5, 2.25, 2.75, 3.5]
    for kp in kick_pos:
        add(t0 + kp * BEAT, K, 0.95)

    # Snare on 2 and 4
    add(t0 + 1.0 * BEAT, SN, 0.52, pan=0.05)
    add(t0 + 3.0 * BEAT, SN, 0.56, pan=-0.05)

    # Saturated 808 bass with octave glide on bar 3/7
    glide_to = root + 12 if b % 4 == 3 else root
    add(t0 + 0.0 * BEAT, sub_808(hz(root), hz(root), BEAT * 1.45), 0.62)
    add(t0 + 1.5 * BEAT, sub_808(hz(root), hz(root), BEAT * 0.95), 0.52)
    add(t0 + 2.5 * BEAT, sub_808(hz(root), hz(glide_to), BEAT * 1.4), 0.58)

    # 8th & 16th trap hi-hat rolls
    for h in range(8):
        add(t0 + h * (BEAT / 2.0), HT_L if h in (3, 7) else HT_S, 0.18 if h % 2 else 0.24, pan=0.32 if h % 2 else -0.28)
    if b % 2 == 1:
        for r in range(4):
            add(t0 + 3.25 * BEAT + r * (BEAT / 8.0), HT_S, 0.20, pan=-0.4 + 0.25 * r)

    # Gritty cyber lead + phonk cowbell counter-melody
    oct_shift = 12 if (b // 4) % 2 == 1 else 0
    for off, note in RIFF:
        add(t0 + off * BEAT, cyber_lead(hz(note + oct_shift), 0.17), 0.18, pan=-0.38 if int(off * 2) % 2 else 0.38)
    if b % 2 == 0:
        for off, note in [(0.0, 77), (0.5, 77), (1.0, 80), (1.75, 79), (2.5, 77), (3.0, 75)]:
            add(t0 + off * BEAT, cowbell_phonk(hz(note), 0.14), 0.13, pan=0.22)

# Normalize + warm soft clipper for punchy loudness
peak = max(1e-9, max(max(abs(x) for x in L), max(abs(x) for x in R)))
g = 0.95 / peak
with wave.open(sys.argv[1], "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    frames = bytearray()
    for a, b in zip(L, R):
        al = math.tanh(a * g * 1.35) / math.tanh(1.35)
        ar = math.tanh(b * g * 1.35) / math.tanh(1.35)
        frames += struct.pack("<hh", int(al * 32767 * 0.98), int(ar * 32767 * 0.98))
    w.writeframes(bytes(frames))
print(f"{sys.argv[1]}: {LENGTH:.1f}s @ {BPM:.0f} BPM (drop @ {DROP_BAR * BAR:.2f}s)")
