# One long picture

Instead of a new picture for every cut, the whole story is painted as one long picture, and it rolls past as the story is told. The old Japanese and Chinese picture scrolls worked this way. It is an option a [storyboard](storyboard.md) can have, in any look. It is never the default.

![Part of one long picture in two rows: an old woman on the phone in her kitchen, a street, a front desk, a workshop, a purchasing office and a dark office at the weekend. A green form is in every room.](long-picture.jpg)

## When it fits

- A journey, or something that goes from hand to hand.
- One day, one street, one house, one life, in order.
- Above all, a story that comes back to a place the listeners have already seen, and sees it differently.

Leave it alone when the story jumps between ideas, when the pictures are mostly faces and things up close, or when the places don't belong to the same world. Separate pictures are stronger there.

When it fits, one of the three looks can be a long picture. Tell the speaker what it does for the room, such as "The whole relay in one picture that rolls past while you talk". Its story sheet is made like the others. Paint the full length only when that look is the one being finished.

## The page

It is an ordinary storyboard page with two additions. `window.long` gives the size, and every cut says where in the long picture its window begins.

```js
window.long = { width: 19200, layers: [0.8, 1, 1.35] };
window.board = [
  { beat: "opening", line: 1, x: 0 }, // x is the left edge, in pixels
  { beat: "the-storm", line: 1, x: 4300 },
  { beat: "the-name", line: 2, x: 0 }, // the first place again
];
```

- `width` is the long picture's width in pixels. It is 1080 high and a window is 1920 wide.
- `layers` is optional. Each number is how fast that layer moves: under 1 for what is far away, 1 for the ground and the people, over 1 for what stands close to us. The depth between them is much of the pleasure.
- Something at `left` in a layer of speed `p` is seen at `left - x * p`. To put it 300 pixels into the window of a cut, place it at `x * p + 300`. Slower layers are shorter than the picture, faster ones longer.
- Draw picture `window.cut` as usual, every layer with its left edge at `x` times its speed.
- If `window.layer` is set, draw only that layer, counted from 0, on a transparent ground. `window.at` is the left edge, already in that layer's own pixels. Draw it as it looks at `window.cut`. The page may have a background of its own. Each piece is 1920 x 1080 like a picture.

```js
const paces = window.long.layers;
const { x } = window.board[window.cut - 1];
if (window.layer !== undefined) layer(window.layer, window.at, window.cut);
else paces.forEach((pace, i) => layer(i, x * pace, window.cut));
```

`draw.mjs` writes the pictures and the sheet as always, and the long picture beside them in `long/`. With `--only` it leaves the long picture out. Ten screens in four layers take about four minutes. For a 3D look, render the places and people as images and lay them out on the page.

**The same place, changed.** Give two cuts exactly the same `x` and let the later one look different: a person who is now there, a lamp that has gone out. The picture rolls back, arrives as the listeners remember it, and then changes in front of them. Let everything else in the window stay the same.

From then on the long picture keeps its new form, also for the places after it. A change at an `x` that hasn't been shown before is lost when it rolls, and `draw.mjs` tells you which picture it was. If the last scene shows somebody in a new place, draw them there from the cut where the picture last changed, outside that window.

Nothing may belong to the window itself. Dark corners or a frame drawn around each picture would show as stripes when it rolls.

## What makes it work

1. **One world that never breaks.** One ground, one light that changes gradually. Distance, weather, trees and darkness join one place to the next. The listeners should never see a seam.
2. **The same person, again and again.** Draw them anew at each stop, always recognisable. Nobody is confused by it.
3. **Take the roof off.** Open a wall and show the room and the road outside in the same picture.
4. **Empty stretches are part of it.** Snow, water, sky. That is where the silence goes, and it makes the next place matter.
5. **Something at the edge.** A dog's tail, a lit window, a road that goes on. It makes people want the next part.
6. **Every window is a finished picture.** It must be as strong standing still as any other storyboard picture. Check each one alone, then a few between the stops. The listeners see those too.

## Rolling and talking

People can't look at something new and take in an important sentence at once.

1. Names, numbers and key lines are said while the picture stands still.
2. Put the roll in a silence. The playback begins it in the quiet before the sentence, so give the beat before a move a `pause` of two to three seconds. The next place takes about three seconds to reach, and a return across the whole picture takes eight. Give that one five or six, and begin with a light sentence. Inside a beat there is no pause, so the picture rolls while the sentence is said. Use that only for a light one, or when the picture walks along with somebody.
3. Stay for at least a couple of sentences at each stop. If the picture moves all the time, nobody looks at it any more.
4. Mind what it rolls past. A long way back passes everything in between. Cross nothing that belongs to another moment while a key line is being said.
5. Give away nothing. What changes at the return must not be hinted at the first time, or be seen in passing.

The playback and the film roll by themselves. For viewers who have asked their computer for less movement, the pictures change without rolling.

On stage it becomes slides with `npm run slides`, described in [Deliver a talk](../../delivery/README.md#slides-from-a-storyboard).
