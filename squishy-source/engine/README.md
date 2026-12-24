# Configurable engine

The gingerbread man was built first, with its colours and positions written into `app.js` and `film.js`. This version moves all of that into one file per toy, `toy.js`. The stocking and the snowman use it.

| File | Role |
|---|---|
| `app.js`, `film.js` | The configurable engine |
| `sim.js`, `audio.js`, `lib/` | Physics, sound and Three.js, the same for every toy |
| `index.tmpl.html` | Page template. Replace `{{NAME}}` and `{{META}}`, then save as `index.html` |
| `toy.gingerbread.js` | The gingerbread man as a configuration, with every setting explained |
| `toy.square-bag.js` | Template for the four-lobed bag. Positions, framing and charms are filled in, colours are up to you |
| `make_engine.py` | Rebuilds `app.js` and `film.js` from a gingerbread `web` folder. It stops with an error if a line it expects has changed |

With the gingerbread configuration, the engine was compared with the original using the same random seed. Resting, holding and dragging matched pixel for pixel.

## How colour gets into the clay

The clay can carry three colours: `a`, `b` and white. Colour `a` first turns into `aMid` and then into `a`.

`shed` is a short piece of GLSL. It receives the colour of a shell piece and returns two numbers: how much it counts as `a`, and how much as white. Whatever is left counts as `b`. For the stocking, `a` is red and `b` is green, and the white cuff and snowflakes only lighten the clay.

`W(r, g, b)` tints every dark area, broken edge and gap. Returned unchanged, it gives the warm brown of the gingerbread man. For white or cool clay, take some yellow out here or the shadows look dirty.

## Optional settings

Leave these out and the toy behaves like the gingerbread man. `public/squishy/snowman/toy.js` is a good example of them in use.

| Setting | Use |
|---|---|
| `tear` | How far the shell stretches before it counts as torn. Raise it if a pale shell shows grey spots |
| `shadowBias` | Raise it if a white shell shows a woven pattern |
| `wobble` | Uneven stitch thickness. Lower it if the thread looks hairy |
| `edge` | Broken edges, pits and the shadows of pieces |
| `wet`, `dry`, `glare`, `blur`, `smear` | Shine of the clay and the bag, and how soft reflections are |
| `pig.bMid` | A step in between for colour `b`, so blue over yellow does not turn green-grey |
| `pig.rate`, `pig.sharp`, `pig.fade` | How fast colour comes off, how clear its edges are, how faint it ends up |
| `bellPan`, `swing` | Which side the bell is heard from, how far the charm swings |
| `rest`, `hangShadow` | Extra resting folds in the bag, shadows on the charms |

White and cream plastic can show a dark rim at shallow angles. The `soft()` helper in the snowman's `toy.js` removes it.
