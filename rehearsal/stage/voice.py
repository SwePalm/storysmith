"""Gives a spoken story to the room: a little silence before and after, when each word is said, and how the mouth moves.

python voice.py <folder with track.wav and timing.json> <seconds before> <seconds after>   writes voice.wav and mouth.json beside them
"""

import json, sys
from pathlib import Path
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfiltfilt

here, before, after = Path(sys.argv[1]), float(sys.argv[2]), float(sys.argv[3])
clock = json.loads((here / "timing.json").read_text())
y, sr = sf.read(here / "track.wav")
y = np.concatenate([np.zeros(int(before * sr)), y, np.zeros(int(after * sr))])
y = np.concatenate([y, np.zeros(-len(y) % (sr // 24))])
y *= 0.8 / abs(y).max()
sf.write(here / "voice.wav", y, sr, subtype="PCM_16")

# the mouth: how open and how wide, 96 times a second
R = 96
hop, n = sr / R, int(sr * 0.03)
F = np.fft.rfftfreq(1024, 1 / sr)
opened, wide, level = [], [], []
for i in range(int(len(y) / hop)):
    c = int(i * hop)
    w = y[max(0, c - n // 2) : c + n // 2]
    near = y[max(0, c - n) : c + n]
    level.append(np.sqrt((near**2).mean()) / 0.14)
    loud = np.sqrt((w**2).mean())
    if loud < 0.01:
        opened.append(0)
        wide.append(0.5)
        continue
    S = np.abs(np.fft.rfft(w * np.hanning(len(w)), 1024)) ** 2
    low, mid, high = (S[(F > a) & (F < b)].sum() for a, b in ((90, 420), (450, 1100), (1500, 3200)))
    opened.append(min(1, loud / 0.14) * (0.35 + 0.65 * mid / (mid + low + 1e-9)))
    wide.append(np.clip(0.2 + 5 * high / (mid + low + high + 1e-9), 0, 1))
smooth = lambda a, f: [round(float(v), 2) for v in sosfiltfilt(butter(2, f, "low", fs=R, output="sos"), np.array(a)).clip(0, 1)]


# the words: by their length, with a little more after a comma. Close enough for a hand or a glance
def words(text, start, end):
    said = text.split()
    size = [len(w) + 1.5 + 4 * (w[-1] in ",;:") for w in said]
    at = start + (end - start) * np.cumsum([0, *size[:-1]]) / sum(size)
    return [dict(w=w, at=round(float(t), 3)) for w, t in zip(said, at)]


beats = []
for i, beat in enumerate(clock):
    lines = []
    for line in beat["lines"]:
        start = before + beat["start"] + line["at"]
        end = start + line["duration"]
        lines.append(dict(text=line["text"], start=start, end=end, words=words(line["text"], start, end)))
    beats.append(dict(id=f"scene{i + 1}", sentences=lines))
mouth = dict(rate=R, open=smooth(opened, 9), wide=smooth(wide, 6), level=smooth(level, 3))
(here / "mouth.json").write_text(json.dumps(dict(duration=len(y) / sr, beats=beats, mouth=mouth)))
