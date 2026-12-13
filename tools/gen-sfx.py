#!/usr/bin/env python3
"""Genera los efectos de sonido (WAV 44.1 kHz mono) por síntesis procedural: sin muestras de terceros,
así que no tienen copyright. Uso: python3 tools/gen-sfx.py public/sfx"""
import math
import random
import struct
import sys
import wave

SR = 44100
random.seed(11)


def write(path, samples):
    peak = max(1e-9, max(abs(s) for s in samples))
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(b"".join(struct.pack("<h", int(max(-1, min(1, s / peak * 0.89)) * 32767)) for s in samples))


def whoosh(d=0.55):
    n = int(SR * d)
    out, lp, bp = [], 0.0, 0.0
    for i in range(n):
        t = i / n
        env = math.sin(math.pi * t) ** 1.6
        # Filtro paso banda que barre de grave a agudo y vuelve: sensación de paso de aire.
        cut = 0.02 + 0.22 * math.sin(math.pi * t) ** 2
        x = random.uniform(-1, 1)
        lp += cut * (x - lp)
        bp += cut * (lp - bp)
        out.append((lp - bp) * env)
    return out


def hit(d=0.38):
    n = int(SR * d)
    out, ph = [], 0.0
    for i in range(n):
        t = i / SR
        f = 120 * math.exp(-t * 9) + 45
        ph += 2 * math.pi * f / SR
        body = math.sin(ph) * math.exp(-t * 9)
        click = random.uniform(-1, 1) * math.exp(-t * 90) * 0.5
        out.append(body + click)
    return out


def tick(d=0.06):
    n = int(SR * d)
    return [math.sin(2 * math.pi * 2200 * i / SR) * math.exp(-i / SR * 70) + random.uniform(-0.2, 0.2) * math.exp(-i / SR * 200) for i in range(n)]


def pop(d=0.32):
    n = int(SR * d)
    out, ph = [], 0.0
    for i in range(n):
        t = i / SR
        f = 380 + 900 * (1 - math.exp(-t * 18))
        ph += 2 * math.pi * f / SR
        out.append((math.sin(ph) + 0.3 * math.sin(2 * ph)) * math.exp(-t * 11) * min(1, t * 400))
    return out


if __name__ == "__main__":
    dst = sys.argv[1] if len(sys.argv) > 1 else "public/sfx"
    for name, fn in [("whoosh", whoosh), ("hit", hit), ("tick", tick), ("pop", pop)]:
        write(f"{dst}/{name}.wav", fn())
        print("ok", name)
