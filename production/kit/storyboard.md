# The storyboard

One finished picture for every cut of a talk, shown with the voice in the [playback](../../preview/README.md). It is the first thing the speaker sees of their story, so it has to be something they would be proud to stand in front of. Never trade picture quality for speed.

Settle the words first. Pictures are made for words that stay.

## Three looks

Choose the look freely for this subject, this occasion and these listeners. Any style in the world is allowed, including one you make up. [Lit 3D film](look-3d.md) is one of them, not the starting point. If the speaker has already said how it should look, that is the recommendation.

Pick one to recommend and two genuinely different alternatives. For each, write

- a plain name and one short sentence to the speaker about what it does for this room
- a description for whoever draws it, in 80 words or fewer: what the look is, what it is made of, how people are shown and what to be careful with in this story

A story that travels, or that comes back to a place it has already shown, can also be told as [one long picture](long-picture.md) that rolls past while the speaker talks. Any look can be drawn that way. Make it one of the three when the story asks for it.

## The cuts

The cuts are the same in every look. The camera and the staging are not: each look shows them its own way.

1. One idea per picture. Most scenes need one or two. Cut where the thought turns, on the sentence that turns it.
2. Decide what each picture says that the words do not. A picture that only repeats the words is wasted.
3. Vary the framing for a reason: a wide to know where we are, a face for a feeling, a close object for the thing that matters. Let the last picture answer the first.
4. Keep the reveal out of every picture before its sentence, and out of the strip as far as you can: all pictures are visible under the film. A surprise can have two pictures from the same place: before the sentence, and on it.
5. Pictures must stay true under every offered line. No captions or headlines. Lettering belongs only on things in the story, and only when every version says it.
6. Nothing impossible. Where people stand, how many there are and what the clock says must hold from picture to picture. One mistake costs the listeners' trust.

## The story sheets

A story sheet is six pictures of the speaker's own story in one image, two rows of three. Choose the six cuts that carry the story, with the turn among them. A shorter story shows every cut. Make one sheet in each look, from the same cuts, and finish all three with the same care.

If you can start other agents, let one draw each look. Give it the look's description, the story, the cuts and this file.

Keep each look in `projects/NAME/looks/LOOK/`. Draw it as a web page with SVG, canvas, CSS, shaders or three.js, which is imported as `three`. The people and hands of the 3D kit can be used in any look, from `/kit/people.js`. The page lists the cuts and draws the one it is asked for:

```html
<body style="margin: 0; background: #f3eee2">
  <script type="module">
    window.ready = false;
    window.board = [
      { beat: "opening", line: 1 }, // the beat in story.json and the sentence
      { beat: "opening", line: 3 },
      { beat: "the-turn", line: 1 },
    ];
    // Draw picture number window.cut, 1920 x 1080. The first is 1.
    window.ready = true;
  </script>
</body>
```

```sh
node production/kit/draw.mjs projects/NAME/looks/LOOK/page.html --board projects/NAME/looks/LOOK --only 1,3,4,6,7,9
```

That writes the pictures and `sheet.jpg`. Make 3D film with [its own guide](look-3d.md), which writes the same files.

## Work in this order

1. Sketch all six small and side by side. Fix the staging of all of them before finishing any.
2. Build each person once, properly, and reuse them. They must be recognisable all the way. Give them real poses with weight and hands that do something.
3. Go closer than you first thought. A face, a pair of hands or the view from the floor is nearly always stronger than people standing there whole. If a picture could be a stock illustration, start it again with a bolder idea.
4. Something new in every picture, one place for the eye to land, and the turn in the strongest contrast to the picture before.
5. Look at every picture at full size, then at the sheet. Each must still read at a third of the screen.
6. When the three sheets are ready, let the speaker see them. Finish the recommended look for the playback without waiting for an answer. Leave out `--only` and write to the board. In a long talk, plan every cut first, then let several agents draw a part each, with the finished six as the bar:

   ```sh
   node production/kit/draw.mjs projects/NAME/looks/LOOK/page.html --board projects/NAME/board
   ```

7. Give the finished storyboard to one fresh critic, a new agent that has seen neither the pictures nor the code. Send [critic-board.md](critic-board.md) and a folder with the pictures, `board.json`, `sheet.jpg` and `story.json`. Nothing about your intentions. Make the one change that would lift the first impression most, repair every `BLOCKER` and `VISIBLE` fault, and look at each repair yourself.
8. Play the single file and check that each picture lands with its sentence.

`projects/NAME/board` always holds the look the speaker has now. If they choose another sheet, draw every cut in that look and write it there. Reloading the playback shows it.

## The same story in another room

When a finished story goes to other listeners, most pictures can stay. Copy them. Redraw those where the words changed, and the one where the story rests on a person if these listeners need to meet that person differently.

1. Keep the place, the moment, what the person is doing, the framing and the light. Change only the person: how they stand, what the hands do, where they look and the face. Put it in the whole body. A new mouth alone will not be seen.
2. Name the difference in one plain word for each room before you draw, such as "alone" and "steady". Both must be true to the same words and to what the speaker said about the person. Somebody real is never made more frightened, careless or guilty than the speaker told it.
3. If the picture comes back later in the story, check that the later one still answers it.
4. The copied pictures have had their critic. Send a new critic only the pictures you drew, and never repair a copied one unless something in it is wrong for this room.
5. Put the first picture and the new one side by side in one image, `projects/NEW/two-rooms.jpg`, the first room to the left. Look at it small. If you can't tell which is which without the names, draw the new one again. Nothing but the person's bearing may differ. If a repair changed hair, clothes or anything else, draw the first room's picture again with the same repair for this image, and leave the first project alone.
