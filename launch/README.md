# Three calls

The speaker starts with a slide and ends with a question. Her first line makes a promise about what she will abandon. The repeated phone, three short rings and the return to the opening slide let the listener hear the reason before she says it. The quiet phone at the end leaves the decision with the room.

This is original fiction. The figures and Nora are illustrative. The outer film is a scripted, captioned invitation. The inner talk is an editable four-scene project. The rehearsal and delivery views in the film come from that project. The first chart and the notes montage are illustrations.

With the [preview dependencies](../preview/README.md) installed, run `bash launch/build.sh` from the checkout root. The build uses two local Kokoro voices, an original synthesized score and phone sounds, Chrome, the StorySmith player and FFmpeg. It regenerates the MP4, subtitles and standalone HTML in demo/. To check just the shipped experience after npm ci with Chrome, run `npm run test:demo`. It needs no voice models or prior renders.
