# Story project v1

Use JSON. All strings below carry meaningful content. Use stable short IDs without spaces. Empty arrays are valid for sources, open issues and dependencies. Keep a source locator specific enough for a later reader to check. For supplied material this may be a file and section. Include the relevant statement and its limits in evidence. Never publish private sources.

    {
      "version": 1,
      "approved": false,
      "title": "...",
      "audience": "...",
      "before": "...",
      "after": "...",
      "resistance": "...",
      "success": "...",
      "targetSeconds": 180,
      "choice": "route-id",
      "routes": [{"id":"route-id","opening":"...","turn":"...","close":"...","tradeoff":"..."}],
      "reason": "...",
      "sources": [{"id":"s1","locator":"...","evidence":"...","limit":"..."}],
      "open": [],
      "beats": [{"id":"b1","chapter":"...","spoken":"...","cue":"...","visual":"...","delivery":"...","effect":"...","dependsOn":[],"sources":["s1"],"pause":2}]
    }

Develop the chosen route into beats. Use a short memory cue, an actionable delivery suggestion, a visual direction and the intended effect. Include only real prerequisites in dependsOn. Pause is deliberate silence in seconds. Use open for unresolved issues and identify assumptions inline. Never mark approved without an explicit decision.

Run node scripts/check.mjs /absolute/path/story.json /absolute/path/rehearse.md /absolute/path/talk.md from the story-architecture skill. The optional output paths create a rehearsal copy and a speech-only copy. Omit both to check without writing. Existing files are protected. Use a new directory for revisions. Estimate timing at 135 words per minute plus pauses for English. For other speaking rates supply WPM in the environment. Verify by rehearsal, especially for languages without space-delimited words.
