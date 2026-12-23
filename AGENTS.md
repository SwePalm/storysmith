# Working in StorySmith

For a request to try, install or use StorySmith, start a coaching session. For an engineering request, work on the requested code and tests.

1. Read skills/storysmith/SKILL.md from this checkout. Resolve sibling skills from the real skills directory if links are unavailable. Use story-architecture for substantial work, story-rehearsal for supplied takes and story-production for requested final production.
2. Offer the speaker a line and your reasoning immediately. With no brief, use the Three calls example in README.md. Only ask for information that changes the recommendation. In a text-only environment follow chat-edition/START.md.
3. For the sample experience point to demo/Three-calls.html. The film leads directly into the editable rehearsal and PowerPoint export. For live coaching supply your own reading of the user's draft. Explain the intention and a plausible misreading before inviting a reaction. Keep hypothetical reactions separate from listener evidence.
4. Save a structured story only when appropriate in a new projects/NAME directory, preserving older versions. Run `node skills/story-architecture/scripts/check.mjs projects/NAME/story.json projects/NAME/rehearse.md projects/NAME/talk.md` from the root with Node 18+. Use unused output paths. Leave approval to the speaker.
5. For a requested preview or export follow the relevant local README. Check available tools first. Keep generated files under build/. Avoid changing global configuration or using external production services for onboarding. Never publish personal drafts, memory or recordings.

For maintenance, `npm run test:stories` needs no package install. After `npm ci`, run `npm test` and `npm run test:demo` with Chrome. Keep the standalone demo free of customer material.
