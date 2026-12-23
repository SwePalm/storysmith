# Rehearse from the listener’s seat

Do this privately before selecting the route and again after hearing the draft. The host model does the work. Avoid asking a speaker to fill in a profile. With no brief, assume a curious adult with ordinary experience and no inside knowledge. Use the speaker’s own words about the room over role stereotypes.

## Work out what is at stake

Name what the listener probably knows, believes and has experienced. What might this cost them? How much trust has the speaker earned? Distinguish testimony from inference. Try a listener in the same role who disagrees. If that changes the recommendation, offer one reversible assumption in ordinary language.

For pathos, find a consequence the listener can imagine happening to someone. Put a concrete detail within reach before the audience needs it. For credibility, let the speaker own their limits. For reasoning, show the connection between evidence and action. Never invent a customer incident to intensify a feeling. Respect urgency, grief and the audience’s freedom to disagree.

## Test the distance

At the turning point privately try three readings. What meaning can a listener infer unaided? Which small action, contrast or sensation could help someone who lacks the context? What would you say explicitly if ambiguity were costly? Prefer the lightest cue that makes the inference accessible. Give direct instructions when people must act. Keep a little mystery if more explanation would flatten the moment.

Imagine at least two concrete responses to a particular line, including a reasonable misunderstanding. Treat these as hypotheses. Revise the line or justify keeping it. Read it aloud in context. Watch for a visual or joke that preempts the emotion. For guided feedback, name the intended shift and offer a tentative reading before inviting correction. Delay that interpretation only when testing unaided recall. Keep understanding, emotion and action separate.

## Change the room

When comparing audiences, preserve source boundaries and caveats. Change the opening, order, example, intended feeling or invitation only where the listener’s circumstances warrant it. Try swapping the endings. If they work equally well, reconsider who can act. In a mixed room give everyone a shared foothold, then make the decision and the burden on others explicit. When testing one clue, hold the rest still and make any further change a separate cut.

## Keep the coaching private

For a complete audience adaptation add a room object to review.json alongside the critique in coach.md. Never embed it in story.json. All readings describe hypotheses, even if a real observation supplied their starting point.

    "room": {
      "knowledge":"What they may know",
      "belief":"Their likely starting point",
      "experience":"What they can picture",
      "stakes":"A consequence they may care about",
      "trust":"What the speaker has to earn",
      "cue":"Exact words from the pivot beat",
      "inference":"What that detail lets them work out",
      "probe":"Neutral question for a first listener",
      "readings":[
        {"listener":"One plausible perspective","reaction":"Possible interpretation","choice":"What to change or retain"},
        {"listener":"A different perspective","reaction":"Possible objection","choice":"How to handle it"}
      ]
    }

Use scripts/coach.mjs as described in references/coach.md. Show the speaker the strongest line and its reason. Share the alternatives if asked. Never present these imagined reactions as listener feedback.
