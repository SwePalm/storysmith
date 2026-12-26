"""Local scratch narration. Only changed sentences need inference."""
import hashlib, json, os, re, sys
from pathlib import Path
import numpy as np
import soundfile as sf
import kokoro_onnx

source, dest = map(Path, sys.argv[1:])
root = Path(os.getenv("KOKORO_DIR", Path.home()/".cache/hyperframes/tts"))
model = None
voice = os.getenv("STORY_VOICE", "af_heart")
story = json.loads(source.read_text())
speed = float(story.get("previewSpeed", .78))
gap = float(story.get("previewGap", .4))
if not (.5 <= speed <= 1.5 and 0 <= gap <= 2):
    raise ValueError("Check previewSpeed and previewGap")
rate = 24000
cache = dest.parent / "voice-cache"
cache.mkdir(parents=True, exist_ok=True)
timing = []
with sf.SoundFile(dest/"track.wav","w",rate,1) as out:
    for beat in story["beats"]:
        start = out.tell()
        marks = []
        out.write(np.zeros(8400))
        for sentence in re.split(r"(?<=[.!?])\s+"," ".join(beat["spoken"].split())):
            digest = hashlib.sha256(f"v3:{speed}:{voice}:{sentence}".encode()).hexdigest()
            clip = cache / f"{digest}.wav"
            if not clip.exists():
                if model is None:
                    model = kokoro_onnx.Kokoro(str(root/"models/kokoro-v1.0.onnx"),str(root/"voices/voices-v1.0.bin"))
                samples, sr = model.create(sentence, voice=voice, speed=speed, lang="en-us")
                assert sr == rate
                sf.write(clip, samples, rate)
            samples,sr = sf.read(clip)
            marks.append(dict(text=sentence,at=(out.tell()-start)/rate,duration=len(samples)/rate))
            out.write(samples)
            out.write(np.zeros(round(rate*gap)))
        out.write(np.zeros(round(rate*beat["pause"])))
        out.write(np.zeros(-out.tell()%2000))
        timing.append(dict(start=start/rate,seconds=(out.tell()-start)/rate,lines=marks))
        print(beat['id'], timing[-1]['seconds'],flush=True)
(dest/"timing.json").write_text(json.dumps(timing))
