#!/bin/bash
set -eu
mkdir -p build/launch build/ask
node -e 'const s=require("./launch/script.json");s.beats=s.beats.filter(x=>x.id==="ask");console.log(JSON.stringify(s))' > build/ask.json
voice() { uv run --python 3.12 --with soundfile --with kokoro-onnx preview/voice.py "$@"; }
voice launch/script.json build/launch
STORY_VOICE=am_michael voice build/ask.json build/ask
npm run preview -- launch/calls/story.json
node launch/studio.mjs
uv run --python 3.12 --with soundfile --with numpy python launch/mix.py
node launch/render.mjs
node launch/bundle.mjs
node launch/test.mjs
