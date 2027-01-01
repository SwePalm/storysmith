# Deliver a talk

## Slides from a storyboard

When the words and the pictures are settled, run

```sh
npm run slides -- build/studio/NAME/story.json projects/NAME/board/board.json --file build/NAME.pptx
```

That gives one slide for every picture, with your words, how to say them and the pauses in the speaker notes. Use `projects/NAME/story.json` if no lines were chosen in the playback.

[One long picture](../production/kit/long-picture.md) rolls from slide to slide. Click in the silence after your sentence, let the picture arrive, then go on. A place that changes does so by itself once you are there. The rolling uses PowerPoint’s Morph, which needs PowerPoint 2019 or later, or Microsoft 365. In older versions the slides fade instead. Click through all of it on the computer you will use, before the day.

The file contains the whole talk. Check it before sharing.

## The Three calls example

Open [Three calls](../demo/Three-calls.html) locally in Chrome. Choose **Rehearse the story**, edit a line, then select **Deliver**. The PowerPoint contains a cover and four illustrations with your words in the speaker notes. The film keeps its original narration. Record a take to use your own voice. Save recordings before closing the tab.

For a new project adapt the [slide plan](../launch/calls/slides.json) and [packaging example](../launch/studio.mjs). Each beat maps to a list of frame names. Add a spoken cue phrase for each image change after the first. When edits remove a cue, review the chapter’s first slide for the full text.

Run `node preview/package.mjs projects/NAME/story.json build/NAME projects/NAME/slides.json` after preparing the film, matching chapters.json and frames/NAME.png images. The resulting build/NAME/StorySmith.html embeds the story, notes and assets. Inspect it before sharing.
