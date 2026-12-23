# Listener feedback

Start with guided feedback. Explain the intended change, offer a reading of one specific moment and name a plausible weakness. Invite disagreement. The host can do this in chat.

## Guided offline review

After [rendering a preview](../preview/README.md), place guide.json beside the story. Use shareable text only.

```json
{
  "intent":"I wanted the team to hear the wait from the caller’s side.",
  "reading":"Hearing Nora’s name makes the numbers personal. The final question might arrive too late.",
  "question":"When did your view of the calls change?",
  "options":["When I heard Nora’s name","At the final question","I read it differently"]
}
```

Run `npm run guided -- projects/NAME/story.json` and open build/Guided.html. The listener can save a local Markdown response. Treat this as prompted feedback.

## Independent recall

Use this route only when you need a first impression before revealing the intention. Render both cuts in different project folders and follow the [evaluation guide](../skills/story-architecture/references/evaluation.md).

```sh
LISTEN_PROBE="What did you expect to happen next?" npm run listen -- projects/first/story.json projects/second/story.json
```

Open build/Listening-room.html in Chrome. For independent reactions, prepare a separate file per listener with one film, setting LISTEN_OUT to a different HTML path for each. Files include every selected film and goal. Use fresh browser profiles and export notes before clearing. The prompt must match the plan exactly.

Create a private plan with these fields, adapting the references and exact quotes to your revision.

```json
{
  "baseline":"projects/first/story.json",
  "revision":"projects/second/story.json",
  "question":"What did you expect to happen next?",
  "intent":"What the listener should understand",
  "observation":"Previous feedback and its limits",
  "hypothesis":"One possible explanation",
  "change":"The edit being tested",
  "risk":"What could be lost",
  "decision":"What would warrant keeping the edit",
  "setup":{"id":"first-beat","quote":"Exact early words"},
  "payoff":{"id":"later-beat","quote":"Exact later words"}
}
```

Run `npm run --silent evaluate -- projects/plan.json projects/response.json` with the latest JSON export per session. Keep the original renders. The report matches responses to specific films and goals. Do not mix guided comments with unaided recall or infer outcomes from silence.
