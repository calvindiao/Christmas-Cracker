# Feel: how the shell breaks and the clay moves

These notes explain decisions in `sim.js` and `app.js` that are hard to see from the code.

## A hard shell that does not spring back

Early versions bounced after a tap. There were four separate causes:

1. **Dents crept back.** Clay that has not been kneaded now stays exactly where the finger left it. Kneaded clay also stops once the stirring stops.
2. **The shell bent before cracking.** It now stays rigid for about 0.03 seconds, then drops in a single frame.
3. **The whole toy dipped and bounced.** Movement of the whole toy is switched off while a finger is down.
4. **The bag tightened and pulled its edge back.** The film now follows the dents, and its folds stay after release.

## Kneading pace

- Each spot remembers how long it has been kneaded. The longer it has been, the smaller the pieces allowed there. Pieces break one at a time, not all at once.
- Once most of the bag has been worked, the corners start to break up too.
- Areas nobody touched stay whole.
- Half of the progress figure comes from kneading time, and half from how much of the toy was covered. Circling on one spot stops at about 66%.

## No stretched pieces

A piece carried far by the clay used to be stretched back towards its starting point, which made long bent strips. In kneaded areas, pieces now only slide and turn. A piece that is too long breaks across, and one too thin to break sinks into the clay.

A thin layer of clay is always kept, so circling on one spot never wears through to the table.

## Measured

All in software rendering, so speeds on a real phone differ.

| Check | Result |
|---|---|
| Kneaded after 5, 10, 15, 20 seconds | About 28%, 47%, 75%, 98% |
| Dents in kneaded clay after 3 seconds | 90 to 97% kept |
| Closest distance to the stitching, seeds 3, 8, 21 | 0.020 units, all inside |
| Holes after circling on the hat, 3 spots for 14 seconds each | None in 48 frames |
| Time per physics step | 2 to 3 ms on average, 40 ms at worst |

`tests/feel/pace.mjs` and `tests/feel/holes.mjs` repeat the pace and hole checks.
