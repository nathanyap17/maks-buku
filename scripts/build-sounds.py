"""Makes the app's sound effects from scratch (no samples, no licences): python scripts/build-sounds.py
Kitchen sounds: a wooden board, a page, a steel lid, a wok bell."""
import math
import random
import struct
import wave
from pathlib import Path

RATE = 22050
OUT = Path(__file__).resolve().parents[1] / "mobile/assets/sounds"
random.seed(7)


def tone(freq, length, decay, gain=1.0, start=0.0, slide=0.0, partials=((1, 1.0),)):
    return [("tone", freq, length, decay, gain, start, slide, partials)]


def noise(length, decay, gain, start=0.0, low=0.2, high=0.2, rise=0.0):
    return [("noise", length, decay, gain, start, low, high, rise)]


def render(name, parts, peak):
    total = max((p[5] + p[2]) if p[0] == "tone" else (p[4] + p[1]) for p in parts)
    buf = [0.0] * int(total * RATE + 200)
    for p in parts:
        if p[0] == "tone":
            _, freq, length, decay, gain, start, slide, partials = p
            for k, g in partials:
                phase = 0.0
                for n in range(int(length * RATE)):
                    t = n / RATE
                    phase += 2 * math.pi * freq * k * (1 + slide * t) / RATE
                    env = min(1, t / 0.003) * math.exp(-t * decay * (1 + 0.5 * (k - 1)))
                    buf[int(start * RATE) + n] += math.sin(phase) * env * gain * g
        else:
            _, length, decay, gain, start, low, high, rise = p
            y = 0.0
            count = int(length * RATE)
            for n in range(count):
                t = n / RATE
                y += (low + (high - low) * n / count) * (random.uniform(-1, 1) - y)
                env = (min(1, t / rise) if rise else 1) * math.exp(-max(0, t - rise) * decay)
                buf[int(start * RATE) + n] += y * env * gain
    fade = int(0.01 * RATE)
    for n in range(fade):
        buf[-1 - n] *= n / fade
    top = max(abs(x) for x in buf)
    with wave.open(str(OUT / f"{name}.wav"), "wb") as f:
        f.setnchannels(1), f.setsampwidth(2), f.setframerate(RATE)
        f.writeframes(b"".join(struct.pack("<h", int(x / top * peak * 32767)) for x in buf))


WOOD = ((1, 1.0), (2.76, 0.35), (5.4, 0.12))
BELL = ((1, 1.0), (2.01, 0.5), (3.02, 0.25), (4.2, 0.12))
OUT.mkdir(parents=True, exist_ok=True)
render("tap", tone(620, 0.07, 70, partials=WOOD) + noise(0.012, 300, 0.25, low=0.6, high=0.6), 0.35)
render("tab", tone(440, 0.09, 45, partials=WOOD) + tone(660, 0.1, 45, start=0.045, partials=WOOD), 0.35)
render("open", noise(0.24, 14, 1.0, low=0.08, high=0.6, rise=0.09) + noise(0.03, 120, 0.6, 0.2, 0.5, 0.5), 0.3)
render("back", noise(0.2, 16, 1.0, low=0.6, high=0.08, rise=0.05), 0.26)
render("tick", tone(1180, 0.06, 60, partials=WOOD), 0.35)
render("listen", tone(523, 0.12, 22, partials=BELL) + tone(784, 0.16, 20, start=0.08, partials=BELL), 0.4)
render("heard", tone(784, 0.12, 22, partials=BELL) + tone(523, 0.16, 20, start=0.08, partials=BELL), 0.4)
render("success", tone(659, 0.5, 8, partials=BELL) + tone(988, 0.6, 7, 0.9, 0.09, partials=BELL) + tone(1319, 0.8, 6, 0.7, 0.18, partials=BELL), 0.5)
render("send", noise(0.45, 9, 1.0, low=0.05, high=0.7, rise=0.22) + tone(500, 0.4, 7, 0.25, slide=2.2), 0.35)
render("error", tone(233, 0.16, 18, partials=WOOD) + tone(185, 0.22, 15, start=0.11, partials=WOOD), 0.45)
print(sorted((p.name, p.stat().st_size) for p in OUT.glob("*.wav")))
