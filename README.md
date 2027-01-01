# StorySmith

**Before you make your next slide, watch the story you’re about to tell.**

“I’d spent an hour choosing the font.” In [Three calls](demo/Three-calls.mp4), a speaker takes a perfectly good slide to StorySmith. A question from the coach and a few seconds of video change what she wants to say.

## Watch the film. Then take over.

[Download StorySmith (ZIP)](https://github.com/SwePalm/storysmith/archive/refs/heads/main.zip), unzip it, then open **demo/Three-calls.html** in Chrome. The film and the interactive rehearsal are both inside that file. No installation or API key is needed.

1. Watch the 80-second film.
2. Select **Rehearse the story**. The narration goes quiet. Try Nora’s line in your own words. Change the text beside the picture.
3. Choose **Deliver** and download the PowerPoint. Look in the speaker notes on slide four for your words. You can also save the narrated example or record your own take.

Curious about the opening? Finish the film or open its transcript, then expand **Why this story?** Compare the three green ticks with a different opening that names Nora immediately. You can try both without changing your script.

The fictional example works offline with synthetic narration. The film keeps its original soundtrack. [Read the transcript](launch/transcript.md).

**Hear it another way.** Open **demo/Three-calls-playback.html** to watch the speaker’s talk with its words beside the picture. Choose a line, then pick another way to say it. With [StorySmith installed](preview/README.md), you can type your own words and hear those too.

## From a rough thought to the room

1. **You bring what you have.** A thought, some notes, or an invitation that only says “inspire us”. StorySmith looks up what it needs, finds the story and writes the talk.
2. **Four people hear it first.** Before the talk gets a voice, four imagined listeners from your room each say where they stopped listening or stopped believing. It changes the one place that lost most of them. [See an example](COACHING.md#the-room-hears-it-first).
3. **You watch it.** The playback has a picture for every cut, a voice, and your words beside it. You see three looks made for your story and can choose another one. A story that travels can be [one long picture](production/kit/long-picture.md) that rolls past as you talk. Pick a line to hear it said another way, or type your own.
4. **You make it yours.** New to the stage? [Watch someone else give your talk first](rehearsal/README.md#see-someone-else-give-it), with your pictures and your words. Take the talk with you as sound and say every other part yourself. Then record yourself on your phone. Where you hurried a silence that matters, you can hear it again [in your own voice, with the silence put back](rehearsal/README.md#hear-your-silences).
5. **You give it.** With [slides made from your pictures](delivery/README.md#slides-from-a-storyboard), with an animated film behind you, or with nothing but the words.

![One long picture in two rows. A green form travels from a front desk to a workshop, a purchasing office and a dark office at the weekend.](production/kit/long-picture.jpg)

![Three frames from a film. A presenter beside a big screen with a picture from the story, the same presenter closer, and the full room seen over the presenter’s shoulder.](rehearsal/stage/stage.jpg)

![A line from a talk, the silence after it drawn as a long line, and two buttons: With the silence, and As you said it.](rehearsal/your-take.jpg)

Step one works in any chat, where you get the talk as text. The listeners need an assistant that can start helpers. The playback, the sound and the film are made on your own computer by [a coding agent](#for-people-using-a-coding-agent).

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
- **Offering choices.** Give two or three fitted ways to say a line that matters, with your recommendation in place. Never ask the speaker to describe a reaction or settle a technical detail. Treat your own reading as a hypothesis.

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
| Watch the offline example | The [film and rehearsal](demo/Three-calls.html) or the [playback](demo/Three-calls-playback.html) in Chrome |
| Watch my own story and change its words | A workspace agent and the [preview setup](preview/README.md) |
| See someone else give my talk first | The same setup and [one command](rehearsal/README.md#see-someone-else-give-it) |
| Practice on a walk | The same setup and [the listening files](rehearsal/README.md#practice-away-from-the-screen) |
| Hear the silences in my own recording | ffmpeg, whisper-cli and [one command](rehearsal/README.md#hear-your-silences) |
| Make an animated film | A workspace agent and [the film kit](production/kit/README.md) |
| Get my story as PowerPoint slides | The same setup and [one command](delivery/README.md#slides-from-a-storyboard) |
| Try a PowerPoint export | Choose Deliver in the interactive story above |

The generated media in a developer’s build folder is absent from a fresh clone. Custom rendering and production need additional local tools. Keep working drafts in projects/ and generated files in build/. Both are ignored by Git. Check what is embedded before sharing any exported file.

[How coaching works](COACHING.md) · [Rebuild Three calls](launch/README.md)
