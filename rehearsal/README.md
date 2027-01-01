# A rehearsal in two takes

Run [the preview build](../preview/README.md) or refresh an existing render with `node preview/package.mjs launch/calls/story.json build/calls`. Open build/calls/StorySmith.html in Chrome. The portable file works offline. A file preview pane may restrict microphone access, so use a browser tab.

1. Choose Rehearse and select **The question** in the scene strip. Read the reply once. Try Cue only.
2. Select **Record from here** and allow microphone access. The recorder starts at the beginning of that scene. Hold pauses the image while your voice continues. Next advances without ending the recording. Stop after the question.
3. Listen to the take. Try giving the room a breath after Nora’s third call. Record again from that scene. Switch between the two attempts. Decide which question you would rather answer.
4. Save the take you want to keep. Recordings stay in memory until deleted or the tab is closed. Saved recordings are local video files. Camera recording is optional. Keep the tab foregrounded while recording. A browser may suspend the recording if you switch away.

The player compares how long a scene took with your previous attempt. The delivery suggestion comes from the story. For feedback on actual words, share a saved take with the story-rehearsal skill locally. Ask it to find a phrase worth keeping and one moment to try again. Review transcription errors before using wording in a draft.

## Practice away from the screen

`npm run listen -- projects/my-talk/story.json` makes two sound files in build/my-talk/listen. Send them to your phone.

- **listen.m4a** is the whole talk read aloud, with a chapter for each part.
- **take-turns.m4a** leaves every other part to you. A second voice gives the cue, then there’s time for you to say it. After that you swap.

It needs the same voice as [the playback](../preview/README.md).

## See someone else give it

![Three frames from a film. A presenter beside a big screen with a picture from the story, the same presenter closer, and the full room seen over the presenter’s shoulder.](stage/stage.jpg)

If you don’t speak in front of people often, it can help to watch somebody else go first.

```sh
npm run stage -- projects/my-talk/story.json
```

An animated presenter gives your talk in a large room, with your pictures behind them and your silences in place. Watch when they look at the picture and when they look at the people. Count how long a pause really is. And see the room from where you’ll stand. It’s one way to give your talk. Yours may be quite different.

The film is build/my-talk/stage/film.mp4. It takes around ten minutes for every minute of talk on a recent Mac, so let it work while you do something else.

- **Your chosen words.** If you picked other lines in the playback, use `npm run stage -- build/studio/my-talk/story.json projects/my-talk/board/board.json`.
- **A first look.** Add `--sheet` to get twenty moments in one picture.
- **A meeting instead of a stage.** Add `--room meeting`, and the presenter gives your talk to twelve colleagues round a table.
- **Another presenter.** Add `--presenter overshirt`.
- **A part of a long talk.** Add `--from` and `--to` with the id of a beat, or with seconds into the film. `--from turn --to turn` films that beat alone.

![Three frames from the same film in a meeting room. A presenter beside a screen on a striped wall, the same presenter closer, and twelve colleagues round an oak table in the sun.](stage/meeting.jpg)

It needs the same tools and voice as [the playback](../preview/README.md), and reads English. The voice is made by a computer, so take the timing from it and leave the warmth to yourself.

## Hear your silences

![A line from a talk, the silence after it drawn as a long line, and two buttons: With the silence, and As you said it.](your-take.jpg)

A planned silence is the first thing to go when you’re nervous. Record yourself on your phone, or save a take from the player, then run

```sh
node skills/story-rehearsal/scripts/take.mjs projects/my-talk/story.json my-take.m4a build/my-take.html
```

The page finds the silences your story asks for, 1.5 seconds or longer, and shows how long you gave them. Where you hurried, you can hear the moment as you said it, and again in your own voice with the silence put back. You don’t have to say the lines word for word. If you changed a place too much to be sure which silence it was, the page leaves it out.

You need Node, ffmpeg, whisper-cli and [a Whisper model](https://huggingface.co/ggerganov/whisper.cpp) in ~/.cache/hyperframes/whisper/models/ggml-small.en.bin. Set WHISPER_MODEL for another place or model, and STORY_LANGUAGE for another language. Nothing is uploaded. The page contains your voice, so check who you send it to.

We tried it on 268 silences of known length in made voices and in people reading aloud, all in English. It judged 264 right and left four out. It hasn’t been tried on speakers in front of a real audience.

## For maintenance

Run `npm run test:rehearsal` after packaging. The test uses a simulated microphone, never the real microphone. Test recordings remain in the ignored build directory. `npm run test:stage` draws a few moments of the stage film twice and checks that they come out the same.
