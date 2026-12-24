# Bag, clay colours and shell material

These notes explain decisions in `film.js` and in the shaders in `app.js`.

## The bag

- **Few folds.** At rest there are only four wide, shallow waves near the corners and the stitching. A press adds one or two short, soft folds beside the finger. More than that looks like cling film.
- **No bounce.** Only the film next to a finger moves. It stays where it was pressed.
- White spots baked into the table shadow looked like folds too, so they were smoothed out of `shade.jpg`.

## Marbled clay

- The base colour changes in one direction only, from cream to yellow. Going back and forth creates outlines, like the lines on a map.
- One side of each band is sharp and the other fades, with fine threads in between.
- Mixing follows how much each bit of clay has been moved. It fades between 12 and 35 seconds of kneading, and about a fifth of the pattern always stays.

## Colour from the shell

- A separate map tracks red, caramel and white pigment, plus how much the clay has been stirred. It moves with the same flow as the clay.
- As clay passes under a coloured piece, that colour drops in as grains and is then pulled into streaks. Most of it comes off in the first seconds, so the clay does not keep getting redder.
- Red goes from cream through pink to strawberry. It never passes through brown.

## Shell pieces

- Broken edges have thickness and a rough rim, and cast a stronger shadow.
- Stretched parts of the shell are not drawn, so the clay shows through.

## Measured

| Check | Result |
|---|---|
| Picture change kept 2 seconds after release | 100% after a tap, 98% after a hold |
| Closest distance to the stitching, seeds 3, 5, 8, 21 | Clay 0.026, shell 0.020 units, all inside |
| Cost of the pigment map | 6 to 10% more time per frame |

## Known weak spots

- A few small pieces look grey up close.
- Pressing an arm at a very shallow angle can make the edge of the film look torn.
