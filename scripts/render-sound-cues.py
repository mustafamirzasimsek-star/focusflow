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
    # A bright ascent and a warm, resolved chord for a finished focus block.
    'pomodoro_done': (3.30, 0.36, [(0, 440., .86, .78), (.25, 554.37, .90, .76),
        (.50, 659.25, .92, .83), (.83, 880., 1.04, .74), (1.48, 440., 1.58, .66),
        (1.54, 554.37, 1.55, .54), (1.61, 659.25, 1.65, .53)]),
    # Lower, rounded descending phrase: calm but distinct from Focus.
    'break_done': (2.65, 0.30, [(0, 659.25, .78, .84), (.30, 587.33, .88, .77),
        (.62, 493.88, .96, .74), (1.05, 392., 1.45, .86), (1.13, 587.33, 1.46, .38)]),
    'lap_marked': (0.112, 0.20, [(0, 466.16, .112, 1)]),
    'countdown_saved': (0.182, 0.22, [(0, 392., .115, 1), (.066, 523.25, .116, .68)]),
    # Two clear three-note calls, followed by a short, sweet settling tone.
    'countdown_done': (3.85, 0.34, [(0, 493.88, .62, .84), (.23, 739.99, .69, .78),
        (.46, 659.25, 1.11, .86), (1.29, 493.88, .69, .83), (1.55, 739.99, .80, .75),
        (1.82, 880., .91, .71), (2.40, 659.25, 1.41, .65), (2.47, 440., 1.27, .39)]),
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
            if hybrid:
                # Soft electric mallet with a musical sustain and an unclickable release.
                # Keep the same first-chime gain and avoid a sudden peak on chords.
                attack = sin(min(1., t / .022) * pi / 2) ** 2
                sustain = exp(-2.55 * t / length)
                release = sin(min(1., max(0., (length - t) / min(.22, length * .28))) * pi / 2) ** 2
                mallet = sin(x) + .18 * sin(2 * x + .15) * exp(-4.3 * t) + .087 * sin(3.005 * x) * exp(-10.2 * t)
                samples[pos] += mallet * attack * sustain * release * weight
            else:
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
        if name in ('pomodoro_done', 'break_done', 'countdown_done'):
            preview.extend(samples)
            preview.extend([0] * round(.48 * RATE))
    if len(sys.argv) > 1:
        save(Path(sys.argv[1]), preview)
