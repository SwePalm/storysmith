# Coach a consequential story

Use this pass for a new pitch or substantial story decision. Work privately. Give the speaker a line to try and the insight that changes the talk. Keep the rest available for inspection.

## Find the change

Infer who can act, who bears the cost, the current belief and what would count as movement in the room. Distinguish your reading from the speaker's facts. Try completing “Even if they agree with everything, they may still walk away because …” Choose the smallest next commitment that addresses that resistance. For reflective talks, a question or changed interpretation can suffice.

## Find alternatives that compete

Use choices.md. Try two or three routes with different mechanisms for changing the listener's mind. Write the opening aloud, identify the turn, the close and the cost of each route. If the same reveal and ending fit every opening, try again. Recommend one based on the audience and available evidence. Say what would change your recommendation. Respect a route the speaker has already chosen.

## Compose and challenge

For each pivotal moment choose the job before the device. Pair a concrete image with an invitation to predict, allow silence, then complicate the prediction. Or concede the skeptic's best point, demonstrate the boundary of the evidence and offer a reversible test. Use repetition only when its meaning changes. Remove any flourish that does no work.

Read as the person who has to live with the proposal. Quote the most vulnerable line. Write their strongest objection in their voice. Check whether a different interpretation of the evidence breaks the story. Distinguish observed events, estimates, imagined cases, simulation and measured outcomes. Repair the actual passage and check the new words. Identify one remaining uncertainty that could change the recommendation. Ask at most one material question. Continue with a labeled assumption when possible.

## Leave a private record

For a complete new project save review.json alongside story.json. Keep it outside audience files. Use this shape with real values.

    {"pivot":"beat-id","quote":"exact excerpt from that beat","objection":"listener's challenge","response":"how the revised words handle it","craft":"why this combination works and what to rehearse","switch":"when another route wins","question":"highest-value unresolved question"}

Run node scripts/coach.mjs /path/to/story.json /path/to/review.json /path/to/coach.md from the architecture skill. Reread after every revision, including changes outside the quoted passage. A matching quote only checks the reference. The host model must do the critique. Never imply a score or audience validation.
