// How the talk is acted, read from the words: gestures, a few steps, and a face.
import { cue } from "./cue.js";
const MARK = [-3.35, -1.75];
const S = cue.sentences,
  gapBefore = (i) => S[i].start - (S[i - 1]?.end ?? 0),
  gapAfter = (i) => (S[i + 1]?.start ?? cue.duration) - S[i].end,
  has = (s, re) => s.words.find((w) => re.test(w.w)),
  last = S[S.length - 1];
// one gesture for most sentences, on the word that carries it, and rest in between
const gestures = () => {
  const out = [],
    turn = ["ready", "openRight", "open", "openLeft", "ready", "wide"];
  let no = -9,
    small = -9,
    k = 0;
  S.forEach((s, i) => {
    const long = s.end - s.start,
      mid =
        s.words.find((w) => w.at > s.start + long * 0.3 && w.w.length > 3) ||
        s.words[0],
      hold = Math.min(2.2, long * 0.45),
      not = has(s, /^(no|not|never|nobody|nothing|stop)\b/i),
      one = has(s, /^(one|single|only|small|tiny)\b/i),
      me = has(s, /^(I|I'm|I've|my)\b/),
      final = s === last;
    if (final)
      out.push([
        mid.at - 0.1,
        "offer",
        Math.max(hold, s.end - mid.at + 1),
        { calm: 1 },
      ]);
    else if (/\?/.test(s.text)) out.push([s.start + 0.1, "open", hold]);
    else if (not && i - no > 3)
      (out.push([not.at - 0.1, "stop", 0.9]), (no = i));
    else if (one && i - small > 4)
      (out.push([one.at - 0.1, "pinch", 1.3]), (small = i));
    else if (me && k % 3 === 1) (out.push([me.at, "heart", 1.3]), k++);
    else if (has(s, /^you/i) && k % 2)
      (out.push([s.start + 0.2, "open", hold]), k++);
    else out.push([mid.at - 0.15, turn[k++ % turn.length], hold]);
    if (gapAfter(i) > 1.1 && !final)
      out.push([s.end + 0.1, k % 2 ? "hang" : "clasp", 1]);
  });
  return out;
};
// a few steps where a new part begins and there's time for them
const walks = () => {
  const to = [
    [0.4, 0.2],
    [0.05, 0.6],
    [-0.25, 0.1],
    [0.35, 0.8],
    [0, 0.1],
  ];
  let k = 0;
  return S.filter((s, i) => i && s.opens && gapBefore(i) > 0.8).map((s) => [
    s.start - 0.8,
    MARK[0] + to[k % 5][0],
    MARK[1] + to[k++ % 5][1],
  ]);
};
// smile, brows up, brows together: -1 to 1
const face = () =>
  S.map((s) => [
    s.start - 0.3,
    0.7,
    s === last
      ? [0.65, 0.2, 0]
      : /\?/.test(s.text)
        ? [0.35, 0.5, 0]
        : /!/.test(s.text)
          ? [0.7, 0.3, 0]
          : has(s, /^(no|not|never|nobody|nothing)\b/i)
            ? [0.12, 0.05, 0.18]
            : [0.34, 0.12, 0],
  ]);
export const acting = {
  mark: MARK,
  walks: walks(),
  gestures: gestures(),
  look: [last.start - 0.3, [-2.3, 0.6, 5.2], 60], // the last words go to the middle of the room and stay there
  face: face(),
};
