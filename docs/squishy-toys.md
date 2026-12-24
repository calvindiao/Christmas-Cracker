# Squishy toys

Three toys in clear bags: a gingerbread man, a Christmas stocking and a snowman. Each has a brittle shell over soft clay. They are plain web pages and can be used without the card.

![The three toys: gingerbread man, stocking and snowman](images/toys.webp)

## Controls

| Do this | What happens |
|---|---|
| Tap | A knock, and a small crack |
| Press and hold | Sinks in slowly |
| Press and drag | Kneads. 20 to 30 seconds breaks it down completely |
| Several fingers at once | Presses in several places |
| Tap the bell or the star | Rings |
| Drag outside the bag | Turns the view |
| "Squeeze all" button, Space or Enter | One strong squeeze |
| "New one" button, or R | A fresh toy |
| Sound button, or M | Sound on or off |

On a phone, the first tap starts the toy, because browsers do not allow sound before that.

## Put a toy on your site

This is free for noncommercial sites. See the [license](../README.md#license).

Copy the whole `public/squishy/` folder to your site's static folder. That is `public/` in Vite, Next.js, Astro and Nuxt, and `static/` in SvelteKit and Hugo. The toys do not depend on each other, so you can also copy just one of their folders.

**As its own page.** This feels best, especially on phones. Link to the full address:

```html
<a href="/squishy/gingerbread/index.html">Squish the gingerbread man</a>
```

**Inside a page.** The script below shows a cover picture first and loads the toy only when a visitor taps it. Only one toy on a page runs at a time.

```html
<script src="/squishy/squishy-embed.js" defer></script>
<squishy-toy toy="gingerbread"></squishy-toy>
```

`toy` can be `gingerbread`, `sock` or `snowman`. The default is up to 480px wide with a 4:5 shape, and you can change it with CSS on `squishy-toy`. On phones, leave space around the toy, because dragging on it does not scroll the page. `public/squishy/embed-demo.html` is a working example.

The buttons and captions are in Chinese. See [Change the text](#change-the-text) to translate them.

## Troubleshooting

| Problem | Fix |
|---|---|
| Stays on the loading text | Open it through a web server, and check that `model.json` and `lib/` were copied |
| 404, or the page loads without its files | Use the full address ending in `/index.html` |
| The embedded toy is blank | Your site forbids framing. Allow it for `/squishy/` in `X-Frame-Options` or `frame-ancestors` |
| The console mentions a blocked script or import map | Allow `script-src 'self' 'unsafe-inline'`, `img-src 'self' blob:` and `connect-src 'self' blob:` for `/squishy/` |
| Slow to load | Turn on gzip or Brotli for `.json` and `.js`. A toy is about 16 MB raw and 9 MB compressed |
| A linter reports errors in the toy code | Exclude `public/squishy/` |

## What is in a toy folder

| File | Role |
|---|---|
| `index.html` | The standalone page, its buttons and loading screen |
| `card.html` | The version embedded in the Christmas card |
| `app.js` | Drawing with Three.js and custom shaders, plus input |
| `sim.js` | Physics: the shell resists and then cracks, the clay keeps its dents |
| `film.js` | The clear bag and how colours mix |
| `audio.js` | Every sound, generated live from what the physics does |
| `toy.js` | Colours, framing and bell position. The gingerbread man has these built into `app.js` and `film.js` |
| `model.json` | Meshes and shell pieces, about 13 MB |
| `model.bin` | A lighter copy, used in the card |
| `*.jpg` | Colour, surface detail, bag and table shadow |
| `lib/` | A local copy of Three.js r186. Keep its license file. In the card, all three toys share the gingerbread man's copy |

A browser with WebGL 2 is required. The toys collect no data and set no cookies. The standalone pages make one outside request, for a title font from Google Fonts. Remove that line from `index.html` if you do not want it.

## Change the text

- Title, buttons, loading text and screen reader text: the toy's `index.html`. Change its `lang` attribute as well.
- Hints while playing: search for `say(` and `gate(` in `app.js`. The sound button label and the progress text are also there.

## Change the colours

For the stocking and the snowman, edit `toy.js`:

| Setting | Controls |
|---|---|
| `clay` | The three base colours of the clay |
| `pig` | What the shell's colours turn into inside the clay |
| `crumb` | The tint of small crumbs |
| `shell` | Bumps, waxy shine and glow of the shell |
| `scene` | Background and table. Change the matching colour in `index.html` too |
| `view` | Camera distance and centre |
| `mats` | Stitching, ring, bell and star |
| `bellPan`, `swing` | Which side the bell is heard from, and how far the charm swings |

The shell's own colours are painted in `albedo.jpg`. If you change files used by the card, also raise the version number described in [Architecture](architecture.md#hosting).

To build a different toy, see [Making a new toy](making-a-toy.md).
