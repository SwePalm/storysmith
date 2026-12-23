# Deliver a talk

Open [Three calls](../demo/Three-calls.html) locally in Chrome. Choose **Try the story**, edit a line, then select **Deliver**. The PowerPoint contains a cover and four illustrations with your words in the speaker notes. The film keeps its original narration. Record a take to use your own voice. Save recordings before closing the tab.

For a new project adapt the [slide plan](../launch/calls/slides.json) and [packaging example](../launch/studio.mjs). Each beat maps to a list of frame names. Add a spoken cue phrase for each image change after the first. When edits remove a cue, review the chapter’s first slide for the full text.

Run `node preview/package.mjs projects/NAME/story.json build/NAME projects/NAME/slides.json` after preparing the film, matching chapters.json and frames/NAME.png images. The resulting build/NAME/StorySmith.html embeds the story, notes and assets. Inspect it before sharing.
