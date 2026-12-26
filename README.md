# StorySmith

**Before you make your next slide, watch the story you’re about to tell.**

“I’d spent an hour choosing the font.” In [Three calls](demo/Three-calls.mp4), a speaker takes a perfectly good slide to StorySmith. A question from the coach and a few seconds of video change what she wants to say.

## Watch the film. Then take over.

[Download StorySmith (ZIP)](https://github.com/SwePalm/storysmith/archive/refs/heads/main.zip), unzip it, then open **demo/Three-calls.html** in Chrome. The film and the interactive rehearsal are both inside that file. No installation or API key is needed.

1. Watch the 80-second film.
2. Select **Rehearse the story**. The narration goes quiet. Try Nora’s line in your own words. Change the text beside the picture.
3. Choose **Deliver** and download the PowerPoint. Look in the speaker notes on slide four for your words. You can also save the narrated example or record your own take.

The fictional example works offline with synthetic narration. To hear your own wording, choose **Save draft for narration**. In the [local studio](preview/README.md#hear-your-edits), import the draft and choose **Update narration**. A new copy opens at the first changed scene. The standalone file keeps its original soundtrack. [Read the transcript](launch/transcript.md).

## Try your own story

Copy this into an AI assistant that can read GitHub links. Add a rough thought, notes or a draft.

```text
Read https://github.com/SwePalm/storysmith and coach me through my first story.
Start with a line I could actually say and tell me why you chose it.
Here’s what I’m working on…
```

**Can’t open links?** Copy the [short chat edition](chat-edition/START.md) into a conversation. It works as plain text. Your assistant supplies the intelligence. Use material you’re comfortable sharing with that service.

**Nothing prepared?** Start with “Our average call time is down twenty percent. I need to tell the team what that means.” Let the coach challenge the opening.

## For the assistant reading this repository

When someone asks to try StorySmith, begin coaching immediately. Follow their request and use the path your environment supports.

- **Chat or web access.** Read [the chat edition](chat-edition/START.md). If only this page is visible, use the example above as a guide. Offer a speakable line, explain the audience assumption, and ask at most one question that changes the story. If there is no brief, ask what those calls sounded like from the other end and invite one rough thought.
- **Workspace access.** Follow [AGENTS.md](AGENTS.md). Use the existing checkout or, for a requested setup, clone it into a new folder. Read [the main skill](skills/storysmith/SKILL.md) and its companions as needed. Keep projects separate from installed skills. Start the session before installing any production tools.
- **When asking for feedback.** Explain the intended change, offer your own honest reading of a particular moment, and invite correction. Make disagreement easy. Treat your reading as a hypothesis.

## For people using a coding agent

```sh
git clone https://github.com/SwePalm/storysmith.git
cd storysmith
```

Open this folder in your agent and say “Use StorySmith to coach me.” If skill discovery is unavailable, ask it to read [AGENTS.md](AGENTS.md) directly. The four [Agent Skills](skills) are linked under both .agents/skills and .claude/skills. For a separate install, copy the four actual folders together. The checkout contains the optional media tools.

| I want to… | What I need |
| --- | --- |
| Find and rehearse a story in chat | An AI assistant and the [chat edition](chat-edition/START.md) |
| Check a structured story | Node 18 or later. Run `npm run test:stories` without installing dependencies |
| Watch the offline example | The [single HTML file](demo/Three-calls.html) in Chrome |
| Make a narrated sketch of my own | A workspace agent, [preview setup](preview/README.md) and story-specific artwork |
| Try a PowerPoint export | Choose Deliver in the interactive story above |

The generated media in a developer’s build folder is absent from a fresh clone. Custom rendering and production need additional local tools. Keep working drafts in projects/ and generated files in build/. Both are ignored by Git. Check what is embedded before sharing any exported file.

[How coaching works](COACHING.md) · [Listener feedback](field/README.md) · [Rebuild Three calls](launch/README.md)
