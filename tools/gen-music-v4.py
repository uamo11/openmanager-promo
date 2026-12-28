#!/usr/bin/env python3
"""Multi-section evolving 138 BPM soundtrack for Promo V4 (NO repetitive single loop!).
Sections:
  1. Intro + accelerating snare build (bars 0..1, 0.0 -> 3.48s)
  2. Drop #1 — Dark Cyber-Phonk (F minor, aggressive 808 + gritty lead)
  3. Half-Time Melodic Breakdown (Db major / Bb minor — lush supersaw chords + bell arp for Themes & Icons!)
  4. Mini snare build -> Drop #2 Climax (F minor, octave lead + fifth stabs + double-time hats for OpenCode/UltraRAM/RE!)
  5. Heroic Wide Outro (clean resolving chords for Final CTA + Duotone Icon!)

Usage:
  python3 tools/gen-music-v4.py public/music/cyber-v4-short.wav 36
  python3 tools/gen-music-v4.py public/music/cyber-v4-long.wav 60
"""
import math
import random
import struct
import sys
import wave

SR = 44100
BPM = 138.0
BEAT = 60.0 / BPM
BAR = BEAT * 4.0  # ~1.7391s
LENGTH = float(sys.argv[2]) if len(sys.argv) > 2 else 60.0
IS_LONG = LENGTH > 42.0
N = int(SR * LENGTH)
random.seed(1337)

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


def kick(punch=1.0):
    n = int(SR * 0.30)
    out, ph = [], 0.0
    for i in range(n):
        t = i / SR
        f = 42.0 + 190.0 * math.exp(-t * 50.0)
        ph += 2.0 * math.pi * f / SR
        body = math.tanh(math.sin(ph) * (1.8 + 0.6 * punch)) * math.exp(-t * 9.5)
        click = math.sin(2.0 * math.pi * 1700.0 * t) * math.exp(-t * 250.0) * 0.32 * punch
        out.append(body + click)
    return out


def sub_808(f0, f1, dur, drive=2.2):
    n = int(SR * dur)
    out, ph = [], 0.0
    for i in range(n):
        t = i / SR
        u = min(1.0, t / max(0.05, dur * 0.35))
        f = f0 + (f1 - f0) * (u * u)
        ph += 2.0 * math.pi * f / SR
        s = math.sin(ph) + 0.22 * math.sin(2.0 * ph)
        env = min(1.0, t * 260.0) * math.exp(-t * 2.5) * min(1.0, (dur - t) * 140.0)
        out.append(math.tanh(s * drive) * env)
    return out


def snare(tight=1.0):
    n = int(SR * 0.22)
    out, prev = [], 0.0
    for i in range(n):
        t = i / SR
        x = random.uniform(-1.0, 1.0)
        hp = x - 0.84 * prev
        prev = x
        tone = math.sin(2.0 * math.pi * (205.0 + 95.0 * math.exp(-t * 42.0)) * t) * math.exp(-t * (22.0 * tight))
        snap = hp * math.exp(-t * (17.0 * tight))
        out.append(math.tanh((tone * 0.65 + snap * 0.95) * 1.45))
    return out


def hat(dur=0.05, decay=85.0):
    n = int(SR * dur)
    out, prev = [], 0.0
    for i in range(n):
        x = random.uniform(-1.0, 1.0)
        out.append((x - prev) * math.exp(-i / SR * decay))
        prev = x
    return out


def saw_lead(freq, dur=0.18, bright=1.0):
    n = int(SR * dur)
    out, ph1, ph2, lp = [], 0.0, 0.0, 0.0
    for i in range(n):
        t = i / SR
        ph1 = (ph1 + freq / SR) % 1.0
        ph2 = (ph2 + (freq * 1.007) / SR) % 1.0
        raw = (2.0 * ph1 - 1.0) * 0.6 + (1.0 if ph2 > 0.5 else -1.0) * 0.4
        cut = (0.06 + 0.36 * math.exp(-t * 18.0)) * bright
        lp += min(0.85, cut) * (raw - lp)
        env = min(1.0, t * 280.0) * math.exp(-t * 9.5) * min(1.0, (dur - t) * 140.0)
        out.append(math.tanh(lp * 1.7) * env)
    return out


def bell_arp(freq, dur=0.28):
    n = int(SR * dur)
    out = []
    for i in range(n):
        t = i / SR
        s = math.sin(2.0 * math.pi * freq * t) + 0.35 * math.sin(2.0 * math.pi * freq * 2.0 * t) * math.exp(-t * 18.0) + 0.15 * math.sin(2.0 * math.pi * freq * 3.0 * t) * math.exp(-t * 28.0)
        env = min(1.0, t * 350.0) * math.exp(-t * 8.0)
        out.append(s * env * 0.65)
    return out


def chord_pad(midis, dur, cutoff=0.055):
    n = int(SR * dur)
    out = [0.0] * n
    for det in (-0.08, 0.0, 0.08):
        phs = [0.0] * len(midis)
        lp = 0.0
        for i in range(n):
            t = i / SR
            s = 0.0
            for k, m in enumerate(midis):
                f = hz(m + det)
                phs[k] = (phs[k] + f / SR) % 1.0
                s += (2.0 * phs[k] - 1.0)
            lp += cutoff * (s / len(midis) - lp)
            env = min(1.0, t / 0.12) * min(1.0, (dur - t) / 0.18)
            out[i] += lp * env * 0.36
    return out


def brass_stab(midis, dur=0.32):
    n = int(SR * dur)
    out = [0.0] * n
    phs = [0.0] * len(midis)
    lp = 0.0
    for i in range(n):
        t = i / SR
        s = 0.0
        for k, m in enumerate(midis):
            f = hz(m)
            phs[k] = (phs[k] + f / SR) % 1.0
            s += (2.0 * phs[k] - 1.0)
        cut = 0.12 + 0.45 * math.exp(-t * 14.0)
        lp += cut * (s / len(midis) - lp)
        env = min(1.0, t * 240.0) * math.exp(-t * 5.5) * min(1.0, (dur - t) * 120.0)
        out[i] = math.tanh(lp * 2.0) * env
    return out


K_HARD = kick(1.1)
K_SOFT = kick(0.75)
SN = snare(1.0)
SN_TIGHT = snare(1.4)
HT_S = hat(0.042, 100.0)
HT_O = hat(0.12, 24.0)

# Section boundaries in bars (1 bar = 1.739s):
# Long (60s = ~35 bars):
#   0..1: Intro + build (0..3.48s)
#   2..11: Drop #1 Cyber-Phonk (3.48..20.87s) -> MCP + GKI .ko + ELF/KernelSU
#   12..19: Half-time Melodic Breakdown in Db/Bbm (20.87..34.78s) -> Icon Packs + Themes!
#   20: Quick snare build (34.78..36.52s)
#   21..30: Drop #2 Climax F minor octave/brass (36.52..53.91s) -> OpenCode + UltraRAM + Crisp RE/Security!
#   31..34: Heroic Outro (53.91..60s) -> CTA + Duotone Icon!
#
# Short (36s = ~21 bars):
#   0..1: Intro + build (0..3.48s)
#   2..7: Drop #1 Cyber-Phonk (3.48..13.91s) -> MCP + GKI .ko
#   8..12: Half-time Melodic Breakdown (13.91..22.61s) -> Icon Packs + Themes!
#   13..17: Drop #2 Climax (22.61..31.30s) -> OpenCode + UltraRAM + Crisp RE/Security!
#   18..20: Heroic Outro (31.30..36s) -> CTA + Duotone Icon!

if IS_LONG:
    S1_END, S2_END, BUILD2, S3_END = 12, 20, 20, 31
else:
    S1_END, S2_END, BUILD2, S3_END = 8, 13, -1, 18

ROOTS_FM = [41, 41, 37, 39, 41, 44, 37, 36]
RIFF_A = [(0.0, 65), (0.5, 68), (1.0, 72), (1.5, 70), (2.0, 68), (2.5, 65), (3.0, 63), (3.5, 65)]
RIFF_A2 = [(0.0, 72), (0.5, 70), (1.0, 68), (1.5, 72), (2.0, 75), (2.5, 72), (3.0, 70), (3.5, 68)]

# Breakdown chords (DbMaj7 -> Bbm7 -> GbMaj7 -> Ab7) — fresh harmonic palette!
BD_CHORDS = [
    (37, [61, 65, 68, 72]),
    (34, [58, 61, 65, 68]),
    (42, [61, 66, 70, 73]),
    (44, [63, 68, 72, 75]),
]

# Climax Drop #2 heroic riff (higher register + energetic syncopation)
RIFF_C = [(0.0, 77), (0.5, 80), (0.75, 77), (1.25, 75), (1.5, 77), (2.0, 84), (2.5, 82), (3.0, 80), (3.5, 79)]

bars = int(math.ceil(LENGTH / BAR))
for b in range(bars):
    t0 = b * BAR

    # --- SECTION 0: INTRO & SNARE BUILD ---
    if b == 0:
        add(t0, K_HARD, 0.88)
        add(t0, sub_808(hz(41), hz(41), BAR * 0.95, 1.8), 0.56)
        add(t0, chord_pad([53, 56, 60], BAR, 0.04), 0.42, pan=-0.2)
        add(t0, chord_pad([53, 60, 65], BAR, 0.04), 0.42, pan=0.2)
        continue
    if b == 1 or b == BUILD2:
        # Accelerating snare build + rising pitch lead!
        for step in range(16):
            tt = t0 + step * (BEAT / 4.0)
            g = 0.14 + 0.48 * (step / 15.0)
            add(tt, SN_TIGHT, g, pan=(step % 2 - 0.5) * 0.35)
            if step % 2 == 0:
                add(tt, saw_lead(hz(53 + step), 0.11, 1.15), 0.14 + 0.12 * (step / 15.0))
        continue

    # --- SECTION 1: DROP #1 CYBER-PHONK (F minor) ---
    if b < S1_END:
        rel = b - 2
        root = ROOTS_FM[rel % len(ROOTS_FM)]
        kpos = [0.0, 0.75, 1.5, 2.5, 3.25] if rel % 2 == 0 else [0.0, 1.5, 2.25, 2.75, 3.5]
        for kp in kpos:
            add(t0 + kp * BEAT, K_HARD, 0.95)
        add(t0 + 1.0 * BEAT, SN, 0.55, pan=0.06)
        add(t0 + 3.0 * BEAT, SN, 0.58, pan=-0.06)
        glide = root + 12 if rel % 4 == 3 else root
        add(t0, sub_808(hz(root), hz(root), BEAT * 1.45), 0.62)
        add(t0 + 1.5 * BEAT, sub_808(hz(root), hz(root), BEAT * 0.95), 0.52)
        add(t0 + 2.5 * BEAT, sub_808(hz(root), hz(glide), BEAT * 1.4), 0.58)
        for h in range(8):
            add(t0 + h * (BEAT / 2.0), HT_O if h in (3, 7) else HT_S, 0.18 if h % 2 else 0.25, pan=0.3 if h % 2 else -0.3)
        riff = RIFF_A if (rel // 2) % 2 == 0 else RIFF_A2
        for off, note in riff:
            add(t0 + off * BEAT, saw_lead(hz(note), 0.17, 1.0), 0.19, pan=-0.38 if int(off * 2) % 2 else 0.38)
        continue

    # --- SECTION 2: HALF-TIME MELODIC BREAKDOWN (DbMaj7 / Bbm7) ---
    if b < S2_END:
        rel = b - S1_END
        bd_root, notes = BD_CHORDS[rel % len(BD_CHORDS)]
        # Lush stereo chords + soft half-time kick/snare + sparkling bell arpeggio!
        add(t0, chord_pad(notes, BAR * 0.98, 0.065), 0.55, pan=-0.35)
        add(t0, chord_pad([n + 12 for n in notes[:2]], BAR * 0.98, 0.045), 0.32, pan=0.35)
        add(t0, K_SOFT, 0.78)
        add(t0 + 2.5 * BEAT, K_SOFT, 0.62)
        add(t0 + 2.0 * BEAT, SN, 0.44, pan=0.0)
        add(t0, sub_808(hz(bd_root), hz(bd_root), BEAT * 3.5, 1.3), 0.48)
        for s in range(8):
            note = notes[s % len(notes)] + (12 if s >= 4 else 0)
            add(t0 + s * (BEAT / 2.0), bell_arp(hz(note), 0.26), 0.22, pan=-0.45 + 0.13 * s)
        for h in range(4):
            add(t0 + h * BEAT + BEAT / 2.0, HT_S, 0.14, pan=0.25 if h % 2 else -0.25)
        continue

    # --- SECTION 3: DROP #2 CLIMAX (F minor + octave lead + brassy stabs + fast hats) ---
    if b < S3_END:
        rel = b - (BUILD2 + 1 if BUILD2 >= 0 else S2_END)
        root = ROOTS_FM[rel % len(ROOTS_FM)]
        for kp in (0.0, 0.75, 1.5, 2.0, 2.75, 3.5):
            add(t0 + kp * BEAT, K_HARD, 0.96)
        add(t0 + 1.0 * BEAT, SN, 0.60, pan=0.05)
        add(t0 + 3.0 * BEAT, SN, 0.64, pan=-0.05)
        # Brassy power-chord stab on bar downbeat & beat 2.5!
        add(t0, brass_stab([root + 12, root + 19, root + 24], 0.34), 0.36, pan=-0.2)
        add(t0 + 2.5 * BEAT, brass_stab([root + 12, root + 19, root + 24], 0.28), 0.30, pan=0.2)
        add(t0, sub_808(hz(root), hz(root), BEAT * 1.4, 2.5), 0.64)
        add(t0 + 2.0 * BEAT, sub_808(hz(root), hz(root + (12 if rel % 2 else 0)), BEAT * 1.8, 2.5), 0.62)
        # Double-time 16th hi-hats with groove accents
        for h in range(16):
            add(t0 + h * (BEAT / 4.0), HT_O if h == 14 else HT_S, 0.22 if h % 4 == 0 else 0.13, pan=-0.35 + 0.7 * ((h % 4) / 3.0))
        for off, note in RIFF_C:
            add(t0 + off * BEAT, saw_lead(hz(note), 0.16, 1.25), 0.20, pan=0.35 if int(off * 4) % 2 else -0.35)
        continue

    # --- SECTION 4: HEROIC RESOLVING OUTRO ---
    rel = b - S3_END
    outro_chords = [(41, [53, 60, 65, 68]), (37, [49, 56, 61, 65]), (39, [51, 58, 63, 67]), (41, [53, 60, 65, 72])]
    o_root, o_notes = outro_chords[rel % len(outro_chords)]
    add(t0, K_SOFT, 0.72)
    add(t0 + 2.0 * BEAT, K_SOFT, 0.65)
    add(t0, sub_808(hz(o_root), hz(o_root), BEAT * 3.7, 1.4), 0.46)
    add(t0, chord_pad(o_notes, BAR * 0.98, 0.07), 0.56, pan=-0.3)
    add(t0, chord_pad([n + 12 for n in o_notes[:3]], BAR * 0.98, 0.05), 0.34, pan=0.3)
    for s in range(4):
        add(t0 + s * BEAT, bell_arp(hz(o_notes[s % len(o_notes)] + 12), 0.35), 0.20, pan=-0.3 + 0.2 * s)

# Normalize + warm saturation
peak = max(1e-9, max(max(abs(x) for x in L), max(abs(x) for x in R)))
g = 0.94 / peak
with wave.open(sys.argv[1], "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    frames = bytearray()
    for a, b in zip(L, R):
        al = math.tanh(a * g * 1.28) / math.tanh(1.28)
        ar = math.tanh(b * g * 1.28) / math.tanh(1.28)
        frames += struct.pack("<hh", int(al * 32767 * 0.98), int(ar * 32767 * 0.98))
    w.writeframes(bytes(frames))
print(f"{sys.argv[1]}: {LENGTH:.1f}s @ {BPM:.0f} BPM (multi-section: drop1={2*BAR:.2f}s, breakdown={S1_END*BAR:.2f}s, drop2={(BUILD2+1 if BUILD2>=0 else S2_END)*BAR:.2f}s, outro={S3_END*BAR:.2f}s)")
