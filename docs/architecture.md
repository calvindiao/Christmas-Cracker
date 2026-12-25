# Architecture

The card is a static site with one small server function. There is no framework and no build step: what is in `public/` is what the browser gets.

```mermaid
flowchart LR
  S[Sender page<br>send.html] -- /c/code --> Chat[Chat app]
  Chat -- reads title and picture --> CardFn[api/card.js]
  Chat -- friend taps --> CardFn
  CardFn -- index.html with names in the title --> Card[The card]
```

## The card shell

`public/index.html` loads `public/card/app.js`, which owns everything shared between pages:

| File in `public/card/` | Role |
|---|---|
| `app.js` | Loads pages, turns them, draws the page dots, handles the back gesture |
| `config.js` | Page order, backgrounds, amount of snow, music |
| `audio.js` | One `AudioContext` and one sound switch for the whole card |
| `music.js` | The music box version of *Silent Night*, generated live |
| `snow.js` | Falling snow on one canvas, 30 frames per second, 15 on the squishy page |
| `save.js` | Saves or shares a picture, with a long-press fallback |
| `base.css` | Shared colours, type, buttons and page margins |
| `en.js`, `en.css` | The English card: all its text, and the few sizes that differ. Loaded on `/en` only |
| `sign.js` | Packs names and the note into a link. Used by the browser and by `api/card.js` |
| `visits.js` | Counts visits on the live site, without the link code |
| `send.js` | The sender page |

Each page is a folder in `public/card/pages/`: `cracker`, `stamps`, `squishy` and `fortune`. A page is loaded only when it is needed, and the next one is fetched in the background while the current one is on screen. The interface is described in the [development guide](development.md#page-interface).

## How each page works

1. **Cracker.** A spring in `page.js` drives the tension. Past the threshold, the picture is swapped for two halves that fly on computed paths, and `pop.js` generates the snap.
2. **Stamps.** `paper.js` draws a sheet that really bends, using WebGL 2. `flight.js` is a set of pure functions from time to pose, so any frame can be checked on its own. Without WebGL the same flight runs with a flat picture.
3. **Squishy.** The toy runs in an iframe from `public/squishy/` and talks to the page with `postMessage`. The messages are listed at the top of `public/squishy/card/embed.js`. The toy is built in the background while the stamp page is at rest, so the wait here is about one second.
4. **Fortune.** `jar.js` is a small 2D physics simulation for the balls. `chances.js` remembers which slips came up lately, and `poster.js` paints the picture that gets saved.

## Signed links

`/send` turns the sender's name, the recipient's name and an optional note into a link such as `/c/QWxpY2U`. The code is base64url text and is **not encrypted**: anyone holding the link can read the names and the note. They are not uploaded or stored when the link is made, but opening the link does send the code to the server as part of the address.

Links to the English card start with `/en`, such as `/en/c/QWxpY2U`.

Chat apps do not run scripts when they build a link preview. So `/c/:code` is served by `api/card.js`, which returns `public/index.html`, or `public/en/index.html` for English, with the names already written into the title and the preview tags. On hosts without functions, `/?c=code` opens the same signed card, without the personal preview.

## Two languages

Both cards run the same code. `public/index.html` is Chinese and `public/en/index.html` is English, and the `lang` attribute of the page decides which one starts. On the English page, `app.js` loads `en.js` before the first page. It writes the English text over the Chinese text in each page's `config.js`, so artwork, timings and behaviour are shared, and the Chinese card downloads nothing extra.

The jokes, the fortunes and the lines of the toys are written for each language, not translated. The pictures with lettering, the eight slips and the receipt stamp, have their own English copies in `public/assets/en/`.

## Opening a card again

A link has no limits: anyone who has it can open the card, as often as they like. Each time the card is opened, or started over from page 1, there is a new random stamp and toy, and the machine gives one capsule.

The fortune page remembers in `localStorage` which slips this browser saw lately, so the next visit brings a different one. The treat slip is separate and keeps its own 5% chance every time.

Links made by earlier versions carry an id on their third line. It is ignored, so they open like any other link.

## The lighter toy renderer

The toy was first built to run alone on a page. Inside the card it uses a faster path:

- `public/squishy/card/embed.js` sets `window.__lite` before the engine starts, and `lite.js` supplies cheaper shaders.
- Patterns that never change are painted once into textures. Window light is reduced to nine coefficients.
- Two frames are timed at load to choose one of four resolution levels. If kneading is still slow, the level drops further, then the toy locks to a steady 30 frames per second.
- Meshes are thinned and packed into `model.bin`, about 1 MB instead of 13 MB. If it cannot be read, the page falls back to `model.json`.

The physics is the same in both versions. Add `?full` to a toy's `card.html` to compare the two renderers.

## Hosting

The site runs on Vercel and deploys from `main`. `vercel.json` contains the routes, cache times and headers.

- Pages are marked `noindex`, so search engines do not list personal cards.
- Files under `/assets/` and `/squishy/` are cached for a day. After changing a file in `public/squishy/`, also change `version` in `public/card/pages/squishy/config.js`, or returning visitors keep the old copy.
- Visits are counted with Vercel Web Analytics, which sets no cookies. A link code contains names, so `visits.js` reports every personal link as `/c`, or `/en/c` for the English card. To count visits on your own copy, change the host names in that file and turn on Web Analytics for your project.

### Running the server function

The plain static server is enough for working on the pages. To run `/c/...` links locally, use the Vercel CLI:

```sh
npx vercel dev
```

It asks you to log in and link a Vercel project the first time.
