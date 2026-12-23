// Treat audio energy as evidence of sound, never of words or emotion.
function listen(samples, part, beat) {
  const span = part.end - part.start;
  const frames = samples.filter((x) => x.t >= part.start && x.t < part.end);
  const sorted = frames.map((x) => x.rms).sort((a, b) => a - b);
  const level = (q) => sorted[Math.floor(sorted.length * q)] || 0;
  if (span < 1 || frames.length < 10)
    return "That was a short test. Tell the whole moment once before listening back.";
  if (level(0.96) < 0.004)
    return "I could barely hear a signal. Check your microphone before the next take.";
  if (level(0.1) > 0.55 * level(0.9))
    return "The sound level was nearly constant. Listen for background noise before judging the pauses.";
  const threshold = Math.max(0.003, level(0.9) * 0.12);
  const audible = frames.filter((x) => x.rms >= threshold);
  const gaps = [];
  for (let n = 1; n < audible.length; n++) {
    let from = audible[n - 1].t,
      to = audible[n].t;
    if (to - from > 0.68) gaps.push({ from, to });
  }
  const last = audible.at(-1).t;
  const tail = part.end - last;
  const gap = gaps.sort((a, b) => b.to - b.from - (a.to - a.from))[0];
  let observation;
  if (beat.pause >= 2 && tail >= beat.pause * 0.75)
    observation =
      "You left about " +
      tail.toFixed(1) +
      " seconds of quiet at the end. Listen back for how the last line lands.";
  else if (gap)
    observation =
      "At " +
      stamp(gap.from) +
      " there’s a quiet stretch of about " +
      (gap.to - gap.from).toFixed(1) +
      " seconds. Listen for what comes just before it.";
  else
    observation =
      "The microphone picked up no clear internal pause longer than a beat. Try a breath between two ideas.";
  if (beat.pause >= 2 && tail < beat.pause * 0.5)
    observation +=
      " Try holding the ending for " +
      beat.pause +
      " seconds before advancing.";
  return observation;
}
