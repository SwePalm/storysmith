"""The room's sound: the voice in a hall or a meeting room, the people in the seats breathing, the speaker's shoes.
render.mjs calls it: python sound.py plan.json out.wav"""

import json, os, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "../../production/kit"))
from foley import *

plan = json.load(open(sys.argv[1]))
D = plan["duration"]
small = plan.get("room") == "meeting"
m = Mix(D)


# the room itself: air, a far ventilation hum, and people being quiet
air = room_tone(D + 1)
m.bed(air / np.sqrt((air**2).mean()) * 0.0032, 1.0)
vent = bp(noise(D + 1), 90, 260, 1)
m.bed(vent / np.sqrt((vent**2).mean()) * 0.0022 * wander(D + 1, 0.4, 0.5), 1.0, pan=0.3)
r = np.random.default_rng(66)
t = 0.4
while t < D - 1:
    pan = r.uniform(-0.9, 0.9)
    if r.random() < 0.8:
        m.put(t, cloth(r.uniform(0.35, 1.1)), r.uniform(0.008, 0.022), pan, rv=0.5, bus="bed")
    else:
        m.put(t, breath(r.uniform(0.7, 1.2), 900), r.uniform(0.004, 0.009), pan, rv=0.5, bus="bed")
    t += r.exponential(4.2 if small else 1.9) + 0.35
if small:  # a cup is put down, a pen, somebody turns a page
    m.put(0.5, china(0.5, 0.9), 0.016, 0.4, rv=0.3, bus="bed")
    m.put(1.3, wood(0.3, 1.9), 0.008, -0.3, rv=0.3, bus="bed")
    m.put(D - 2.6, paper(0.5, 60, 0.8), 0.012, 0.3, rv=0.3, bus="bed")
else:
    m.put(0.55, wood(0.5, 0.7), 0.02, -0.6, rv=0.6, bus="bed")  # a seat
    m.put(D - 3.1, wood(0.4, 0.6), 0.014, 0.5, rv=0.6, bus="bed")
# the speaker's shoes, on the boards or on a carpet
for s in plan["steps"]:
    v = 0.5 if s.get("soft") else 0.8
    if small:
        x = float(np.clip(s["x"] / 4, -0.8, 0.8))
        m.put(s["t"], lp(step_wood(v, 0.7), 420), 0.05, x, rv=0.2)
        m.put(s["t"] - 0.1, cloth(0.3), 0.009, x, rv=0.2)
        continue
    m.put(s["t"], lp(step_wood(v, 0.9 + 0.12 * r.random()), 1700), 0.075, float(np.clip(s["x"] / 6, -0.8, 0.8)), rv=0.45)
    m.put(s["t"] - 0.12, cloth(0.3), 0.008, float(np.clip(s["x"] / 6, -0.8, 0.8)), rv=0.3)

# the voice, and a little of the room round it
m.voice(plan["voice"], 1.0, duck=0.35)
ir = make_ir(0.34, 5200, 0.006, 8) if small else make_ir(1.1, 3600, 0.022, 8)
wet = np.stack([fftconvolve(hp(m.v, 180), ir[:, c])[: len(m.v)] for c in (0, 1)], 1)
m.put(0, wet, 0.13 if small else 0.085, rv=0, bus="fx")
m.write(sys.argv[2], room=(0.3, 0.3) if small else (0.9, 0.3), lufs=-17.0, level=0.0)
