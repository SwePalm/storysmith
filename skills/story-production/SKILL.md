---
name: story-production
description: Produce a finished narrated film or high-resolution visual set from a chosen StorySmith story, with animated characters, light, voice and sound made in code and reviewed by fresh critics. Use for explicit production requests including animation, rendering and film assembly. Keep exploration, previews and practice in the coaching workflow.
---

# Produce the chosen story

Use the approved revision or the version explicitly chosen for production. Identify the words, intended audience change, timing constraints and deliverable. A working title is not a request for a title card. Preserve the editable story and rehearsal player. Write production assets separately. Do not select private rehearsal recordings without the speaker's direction.

Read production/README.md in the StorySmith checkout. Validate the project with story-architecture. Make a beat-to-shot plan keyed by the original beat IDs. Keep this internal unless asked. When a real choice belongs to the speaker, show two or three finished options and recommend one. Do not send a list of questions.

## Make the picture

For an animated film, read production/kit/README.md and start from the kit, never from an empty scene. If the playback had a storyboard, its look, people, places and framings are your starting point. Keep that look, whatever technique it takes. production/little-step is a complete example. Copy its structure, not its story, room or people. Another technique, such as Blender or drawn scenes, is fine when it serves the story better or the speaker asks for it. If the checkout or its tools are missing, say what is needed before you begin.

Work in this order: words and voice timing, a rough version of every shot, staging, acting, light, sound, critics, final render. Look at the whole film at every step. Do not polish a shot whose staging is still wrong.

- Let the audience decide before showing the reveal.
- Show a consequential object when the speaker first names it. Hold back the detail that changes its meaning until the reveal. Check both moments against the soundtrack.
- Check the first and last image together for a meaningful callback.
- Give every movement a cause and every look a reason. Eyes lead, the head follows, the body comes last.

When a GPU job is appropriate, use a unique session, send only necessary trusted scene files and stop your own session after transfer. Never forward a project environment file. Verify the resulting files and assignment status.

## Make the sound

Use the speaker's chosen voice. For external narration send only authorized spoken text and voice direction. Keep takes by beat. Re-time shots, reveals and sound cues to actual speech after any narration change.

Build room tone, contact sounds and music in code with production/kit/foley.py. A touch is heard when it is seen. Music stays under the voice and speaks in the pauses.

## Let fresh critics see it

Run two critic rounds as standard. Add a third for work that really matters to the speaker.

1. Render the whole film to a new folder with `--strips`. Give a new agent only production/kit/critic.md, that folder, story.json, timing.json and the film's path for closer looks. Use a critic who has not seen the film, the code or earlier reviews.
2. Read the first impression before the faults. Make the one change that would lift it most, even when no single fault asks for it. Repair every blocker and visible fault without damaging what the critic said works. Leave the approved words alone. Take a problem in the words back to the speaker.
3. Look at every repair yourself. Run `--check` and `--jumps`. Keep a copy of the cut.
4. Repeat with a different critic.

Stop when the planned rounds are done, not when a critic approves. Repair and check the last round's faults too, then report any that remain. If you cannot start a separate agent, use the same brief yourself and call it a self-review, not an independent one. If the critic would run on an outside service, get the speaker's permission before sending private material.

Critics see still frames. Never say that they, or you, watched the motion or heard the sound. Check motion with `--jumps`, and sound with the mix report and the exported file. Tell the speaker which moments deserve their own eyes and ears.

## Deliver

Inspect the exported audio, cut points, text, compression and ending. Document missing checks and distinguish stills with editorial moves from character animation. Deliver the film and editable source assets, with any remaining limitations.

For a live talk, `npm run slides` turns the finished storyboard into PowerPoint with the speaker’s words in the notes. A long picture rolls from slide to slide. Choose image changes a speaker can comfortably cue. Keep the words and pauses in speaker notes. Preserve editable meeting details. Read delivery/README.md for the offline player and slide plan. Check the first cue, reveal, closing callback and any revised notes in the export. Offer the existing narrated film and an optional personal recording separately. Never silently replace the approved narration.
