#!/usr/bin/env python3
"""Genera la pista del Short: beat dark tech / electrónica minimalista (120 BPM, La menor), por síntesis
procedural: sin muestras de terceros, así que no tiene copyright.
Uso: python3 tools/gen-music.py public/music/dark-tech-minimal.wav            (Short, 34 s)
     python3 tools/gen-music.py public/music/dark-tech-minimal-long.wav 66 58   (16:9: duración y corte)

Estructura (compás = 2 s): bombo desde el inicio, hats y arpegio desde el compás 1, palmada desde el 3,
y a partir del segundo 28 (cierre/CTA del Short) se va el bombo y queda el pad con el arpegio."""
import math
import random
import struct
import sys
import wave

SR = 44100
BPM = 120
BEAT = 60 / BPM
BAR = BEAT * 4
LENGTH = float(sys.argv[2]) if len(sys.argv) > 2 else 34.0
BREAK = float(sys.argv[3]) if len(sys.argv) > 3 else 28.0
# Versión larga: el arpegio sube una octava en frases alternas de 4 compases para que no se haga repetitivo.
LONG = LENGTH > 40
N = int(SR * LENGTH)
random.seed(7)

L = [0.0] * N
R = [0.0] * N


def add(start, samples, gain=1.0, pan=0.0):
    i0 = int(start * SR)
    gl = gain * math.cos((pan + 1) * math.pi / 4)
    gr = gain * math.sin((pan + 1) * math.pi / 4)
    for k, s in enumerate(samples):
        i = i0 + k
        if i >= N:
            break
        L[i] += s * gl
        R[i] += s * gr


def hz(midi):
    return 440.0 * 2 ** ((midi - 69) / 12)


def kick():
    n = int(SR * 0.42)
    out, ph = [], 0.0
    for i in range(n):
        t = i / SR
        f = 45 + 110 * math.exp(-t * 32)
        ph += 2 * math.pi * f / SR
        out.append(math.sin(ph) * math.exp(-t * 7.5) + (0.25 * math.exp(-t * 300) * random.uniform(-1, 1)))
    return out


def hat(decay=55.0):
    n = int(SR * 0.09)
    out, prev = [], 0.0
    for i in range(n):
        x = random.uniform(-1, 1)
        out.append((x - prev) * math.exp(-i / SR * decay))  # paso alto de primer orden
        prev = x
    return out


def clap():
    n = int(SR * 0.25)
    out, lp, ph = [], 0.0, 0.0
    for i in range(n):
        t = i / SR
        x = random.uniform(-1, 1)
        lp += 0.35 * (x - lp)
        ph += 2 * math.pi * 190 / SR
        # Tres ataques muy seguidos, como una palmada electrónica.
        env = sum(math.exp(-(t - d) * 60) for d in (0.0, 0.011, 0.022) if t >= d) * 0.5 + 0.0
        out.append((x - lp) * env * math.exp(-t * 14) + 0.25 * math.sin(ph) * math.exp(-t * 30))
    return out


def bass(freq, dur):
    n = int(SR * dur)
    out, ph, lp = [], 0.0, 0.0
    for i in range(n):
        t = i / SR
        ph = (ph + freq / SR) % 1.0
        saw = 2 * ph - 1
        cut = 0.02 + 0.05 * math.exp(-t * 18)
        lp += cut * (saw - lp)
        env = min(1.0, t * 400) * math.exp(-t * 5) * min(1.0, (dur - t) * 200)
        out.append((lp * 1.6 + 0.5 * math.sin(2 * math.pi * freq * t)) * env)
    return out


def pluck(freq, dur=0.22):
    n = int(SR * dur)
    out, lp = [], 0.0
    for i in range(n):
        t = i / SR
        sq = 1.0 if math.sin(2 * math.pi * freq * t) > 0 else -1.0
        cut = 0.04 + 0.25 * math.exp(-t * 28)
        lp += cut * (sq - lp)
        out.append(lp * math.exp(-t * 16))
    return out


# Progresión por compás: Am · Am · F · G (pad, bajo y arpegio).
CHORDS = [(57, 60, 64), (57, 60, 64), (53, 57, 60), (55, 59, 62)]
ARP = [0, 1, 2, 1, 0, 2, 1, 2]

bars = int(math.ceil(LENGTH / BAR))
for b in range(bars):
    t0 = b * BAR
    chord = CHORDS[b % 4]
    root = chord[0] - 24
    for q in range(4):
        t = t0 + q * BEAT
        if t >= LENGTH:
            break
        if t < BREAK:
            add(t, kick(), 0.95)
            # Bajo en las corcheas a contratiempo, con la caída del bombo dejando hueco.
            add(t + BEAT / 2, bass(hz(root), BEAT / 2 - 0.01), 0.42)
            if b >= 3 and q in (1, 3):
                add(t, clap(), 0.22, pan=0.1)
        if b >= 1 and t < BREAK + BAR:
            add(t + BEAT / 2, hat(), 0.16, pan=0.25)
            if b >= 5:
                add(t + BEAT / 4, hat(90), 0.06, pan=-0.3)
                add(t + 3 * BEAT / 4, hat(90), 0.05, pan=0.35)
    if b >= 1:
        for s in range(8):
            note = chord[ARP[s]] + (24 if LONG and (b // 4) % 2 == 1 and s % 4 == 3 else 12)
            add(t0 + s * BEAT / 2, pluck(hz(note)), 0.10, pan=-0.45 if s % 2 else 0.45)

# Pad: sierras desafinadas a izquierda y derecha, muy filtradas, con entrada lenta.
for ch, detune in ((L, -0.07), (R, 0.07)):
    phases = [0.0, 0.0, 0.0]
    lp1 = lp2 = 0.0
    for i in range(N):
        t = i / SR
        chord = CHORDS[int(t / BAR) % 4]
        s = 0.0
        for k, m in enumerate(chord):
            f = hz(m - 12 + detune * (1 if k % 2 else -1))
            phases[k] = (phases[k] + f / SR) % 1.0
            s += 2 * phases[k] - 1
        lp1 += 0.018 * (s - lp1)
        lp2 += 0.018 * (lp1 - lp2)
        # Bombeo suave al ritmo del bombo (efecto sidechain) mientras suena.
        beat_t = (t % BEAT) / BEAT
        duck = 1.0 if t >= BREAK else 0.55 + 0.45 * min(1.0, beat_t * 2.2)
        env = min(1.0, t / 1.5)
        ch[i] += lp2 * 0.11 * env * duck

peak = max(1e-9, max(max(abs(x) for x in L), max(abs(x) for x in R)))
g = 0.89 / peak
with wave.open(sys.argv[1], "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    frames = bytearray()
    for a, b in zip(L, R):
        frames += struct.pack("<hh", int(math.tanh(a * g * 1.1) / math.tanh(1.1) * 32767 * 0.98), int(math.tanh(b * g * 1.1) / math.tanh(1.1) * 32767 * 0.98))
    w.writeframes(bytes(frames))
print(f"{sys.argv[1]}: {LENGTH:.0f} s, pico normalizado a {20 * math.log10(0.89):.1f} dBFS")
