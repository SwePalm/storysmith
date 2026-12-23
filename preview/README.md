# Story preview

The first audience experience is a narrated sketch. Use it to decide whether the argument works. The timing sheet is an internal artifact. No storyboard review is required.

## Try it locally

From the checkout root with Node, Chrome, ffmpeg, Python through uv, and the Kokoro v1 ONNX model and voices installed locally, run

```sh
npm ci
npm run preview
npm run test:preview
```

By default the model and voices are models/kokoro-v1.0.onnx and voices/voices-v1.0.bin under ~/.cache/hyperframes/tts. Set KOKORO_DIR for another installation. The local scratch voice defaults to af_heart in English. No provider key, Blender, GPU or paid video generation is used. Initial tool dependency installation may need network access.

Open build/calls/StorySmith.html directly in Chrome. It contains the MP4 and the player. The film is also available as build/calls/preview.mp4. The preview stores draft words locally when possible. Practice a single moment or the full story. Use Hold to pause a reveal and Continue to resume it. Cue only and No prompts reduce reading support. The film retains its original voice and timing.

## Another story or revision

1. Have the coach create a validated v1 story. Keep private projects under projects/. Give each project a unique folder name, which determines the build output directory.
2. Author a small, trusted local visuals.js beside the story. Use launch/calls/visuals.js as an implementation example. Provide illustrate(context, beat, clock, t) for a 1280 × 720 canvas. Redraw deterministically at local time t in seconds. clock.start is absolute time, clock.seconds includes the pause, and clock.lines contains text, at and duration. Prefer sentence cues to fixed time offsets. Render only what the audience should see. Never load untrusted scripts from source material.
3. Run `npm run preview -- projects/my-talk/story.json`. Inspect the narration, especially names, the turn and the close. A render is a draft. It does not constitute a fact check or authorization for production.
4. Save revised story exports a new JSON draft with approval cleared. Keep it in a fresh revision directory and check the flagged source, cue and reveal changes. Pass the original trusted artwork as the second argument if still appropriate, for example `npm run preview -- projects/my-talk-v2/revised-story.json launch/calls/visuals.js`. Cached sentences avoid repeat inference. Frames are redrawn. Do not silently overwrite an accepted version.
5. The generated track, timing sheet and sentence cache under build/ can contain private text and speech. Keep them local. For a player-only update, run `node preview/package.mjs launch/calls/story.json build/calls` with matching existing media.

## Production boundary

The preview is for story decisions. Record which moments work, where attention drifts and which lines the speaker made their own. Verify revised evidence and the intended change. Carry the accepted words, visual intent, cues and timing into a separate production brief. Choose whether a talk, slides or film serves that audience. Final rendering, voice selection and GPU provisioning require a separate production request. The current preview does not invoke them.

In rehearsal, click any scene thumbnail to start that moment. The gold border marks the current scene. The fill below each image follows playback position. On small screens the strip scrolls horizontally. It navigates without rearranging the argument.

For preview production, optional top-level story fields previewSpeed (0.5–1.5, default 0.78) and previewGap (0–2 seconds, default 0.4) control the scratch voice. Deliberate pauses belong to the beats. Three calls uses 0.92 and 0.28.
