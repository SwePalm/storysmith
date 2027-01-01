// When everything is said. cue.sentences has start, end, text and words; cue.level(t) is how loud the voice is, 0 to 1.
import { clamp, lerp } from "../../../production/kit/kit.js";
const T = window.TALK.timing;
const sentences = T.beats.flatMap((b) =>
  b.sentences.map((s, i) => ({
    opens: !i, // the first one of a beat
    text: s.text,
    start: s.start,
    end: s.end,
    words: s.words,
  })),
);
const track = (a) => (t) => {
  const x = clamp(t * T.mouth.rate, 0, a.length - 1.001),
    i = Math.floor(x);
  return lerp(a[i], a[i + 1], x - i);
};
export const cue = {
  duration: T.duration,
  sentences,
  level: track(T.mouth.level),
  open: track(T.mouth.open),
  wide: track(T.mouth.wide),
};
