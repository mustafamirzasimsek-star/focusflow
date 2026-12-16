"""Render original Butino sound cues using only the Python standard library."""
from array import array
from math import exp, pi, sin
from pathlib import Path
import random
import sys
import wave

RATE = 24000
DEST = Path(__file__).resolve().parents[1] / 'assets' / 'sounds'
# Onset seconds, frequency, note length, relative level.
RECIPES = {
    'ui_tap': (0.078, 0.17, [(0, 349.23, .078, 1)]),
    'complete': (0.145, 0.24, [(0, 523.25, .082, 1), (.050, 659.25, .095, .60)]),
    'pomodoro_done': (0.465, 0.36, [(0, 440, .150, .85), (.112, 554.37, .170, .9), (.233, 659.25, .232, 1)]),
    'break_done': (0.324, 0.30, [(0, 698.46, .140, .8), (.119, 587.33, .205, 1)]),
    'lap_marked': (0.112, 0.20, [(0, 466.16, .112, 1)]),
    'countdown_saved': (0.182, 0.22, [(0, 392., .115, 1), (.066, 523.25, .116, .68)]),
    'countdown_done': (0.445, 0.33, [(0, 493.88, .150, 1), (.192, 739.99, .253, .83)]),
}

def render(duration, level, notes, hybrid):
    samples = [0.0] * round(duration * RATE)
    for onset, freq, length, weight in notes:
        noise = random.Random(971 + round(freq))
        prior = 0
        for i in range(round(length * RATE)):
            pos = round(onset * RATE) + i
            if pos >= len(samples):
                break
            t = i / RATE
            x = 2 * pi * freq * t
            # Rounded felt strike, a quiet ceramic overtone, no harsh square wave.
            texture = noise.uniform(-1, 1)
            wood = sin(x) + .14 * exp(-45 * t) * sin(2.77 * x) + .045 * (texture - prior) * exp(-150 * t)
            prior = texture
            glass = .14 * exp(-6 * t) * sin(2 * x + .23) if hybrid else 0
            env = sin(min(1., t / .011) * pi / 2) ** 2 * exp(-4.4 * t / length)
            fade = sin(min(1., max(0., (length - t) / .018)) * pi / 2) ** 2
            samples[pos] += (wood + glass) * env * fade * weight
    peak = max(map(abs, samples))
    return [int(v * 32767 * level / peak) for v in samples]

def save(path, samples):
    data = array('h', samples)
    if sys.byteorder != 'little':
        data.byteswap()
    with wave.open(str(path), 'wb') as stream:
        stream.setparams((1, 2, RATE, 0, 'NONE', 'not compressed'))
        stream.writeframes(data.tobytes())

if __name__ == '__main__':
    preview = []
    for name, (duration, level, notes) in RECIPES.items():
        samples = render(duration, level, notes, hybrid=name in ('pomodoro_done', 'break_done', 'countdown_done'))
        save(DEST / (name + '.wav'), samples)
        preview.extend(samples)
        preview.extend([0] * round(.62 * RATE))
    if len(sys.argv) > 1:
        save(Path(sys.argv[1]), preview)
