# Making a new toy

A new toy needs a new shape, new textures and new colours. The engine stays the same. Start from the stocking or the snowman, which already share a configurable engine.

## Steps

1. **Copy a toy.** Duplicate `public/squishy/sock/` and rename it.
2. **Model the body** in `geo.py`, built from signed distance functions. Keep the thickness close to the gingerbread man's.
3. **Run the build**, in this order:

   | Script | Produces |
   |---|---|
   | `geo.py` | The body and its decorations |
   | `build1.py` | The shell, cut into pieces |
   | `maps.py` | Colour, surface and roughness textures |
   | `bl.py` | The `.blend` file and baked shading |
   | `pack.py` | `model.json` |

   The exact commands differ per toy. They are in the `notes.md` and `all.sh` files under [`squishy-source/`](../squishy-source/README.md).
4. **Reuse the bag.** [`squishy-source/shared-bag/`](../squishy-source/shared-bag/README.md) has the four-lobed bag, stitching, ring, star and bell used by the stocking and the snowman.
5. **Set the colours and framing** in `toy.js`. Each setting is explained in [Squishy toys](squishy-toys.md#change-the-colours) and in the [engine notes](../squishy-source/engine/README.md).
6. **Change the name** in `index.html`.
7. **Add it to the picker.** Put a 4:5 cover in `public/squishy/covers/`, add a card to `public/squishy/index.html`, and add a line to `names` in `squishy-embed.js`.

To use the toy in the Christmas card as well, it also needs a `card.html`, a `model.bin`, a poster, an entry in `public/squishy/card/view.js`, and its lines in `public/card/pages/squishy/config.js`.

## Coordinates

The physics and texture grids cover x from -3.2 to 3.1 and y from -4.4 to 4.4. For the square bag, one unit is 112 pixels of the reference picture, with the origin at pixel (432, 670). Keep the whole bag inside that range and the grids need no change.

## How it should feel

These rules decide whether a toy is finished.

**Shell and clay**
- The shell is hard. It resists first, then cracks. An uncracked shell never bends.
- Under it is clay, slightly softer than modelling clay. Dents stay. It does not spring back, wobble or behave like jelly.
- Pieces vary in size and follow how the toy was actually pressed. They get smaller the longer it is kneaded.
- No long strips, and nothing that looks like melted cheese.
- Two taps break one spot. Steady kneading finishes in 20 to 30 seconds.
- The clay stays one mass, even after wild stirring, and ends up filling the bag.

**Colour**
- Mixing looks like marble: clear streaks after a few strokes, fine veins at the end, never one flat colour.
- Coloured shell stains the clay. A red hat leaves red streaks.
- Mixing depends on how much the clay is moved, not on time. It stops when the hand stops.

**Bag**
- It looks like a fairly thick soft plastic, not cling film. Folds are few, wide and shallow.
- Nothing may cross the stitching. Not clay, shell or crumbs.

**Picture and sound**
- The picture stays sharp, including the star and the bell.
- Every sound follows a physical event. When nothing breaks, nothing cracks.

## Checking it

The scripts in `squishy-source/tests/feel/` measure most of these rules. The most useful ones:

| Script | Checks |
|---|---|
| `gpuleak.mjs` | Nothing leaves the bag, measured on rendered pixels. Run at least four random seeds |
| `pace.mjs` | How long kneading takes, and how the pieces shrink |
| `holes.mjs` | No thin spots or holes after stirring |

Without a graphics card these run in software and are slow, so test short gestures. Then play with the toy next to the gingerbread man, on a real phone, with the sound on.
