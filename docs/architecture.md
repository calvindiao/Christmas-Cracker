# Architecture

The card is a static site with two small server functions. There is no framework and no build step: what is in `public/` is what the browser gets.

```mermaid
flowchart LR
  S[Sender page<br>send.html] -- asks for a link id --> Seat[api/seat.js]
  S -- /c/code --> Chat[Chat app]
  Chat -- reads title and picture --> CardFn[api/card.js]
  Chat -- friend taps --> CardFn
  CardFn -- index.html with names in the title --> Card[The card]
  Card -- may I open, cracker pulled --> Seat
  Seat <--> Blob[(Private Vercel Blob)]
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
| `sign.js` | Packs names and the note into a link. Used by the browser and by `api/card.js` |
| `seat.js`, `closed.js` | The browser side of the one-person rule, and the page shown when a cracker is already used |
| `send.js` | The sender page |

Each page is a folder in `public/card/pages/`: `cracker`, `stamps`, `squishy` and `fortune`. A page is loaded only when it is needed, and the next one is fetched in the background while the current one is on screen. The interface is described in the [development guide](development.md#page-interface).

## How each page works

1. **Cracker.** A spring in `page.js` drives the tension. Past the threshold, the picture is swapped for two halves that fly on computed paths, and `pop.js` generates the snap.
2. **Stamps.** `paper.js` draws a sheet that really bends, using WebGL 2. `flight.js` is a set of pure functions from time to pose, so any frame can be checked on its own. Without WebGL the same flight runs with a flat picture.
3. **Squishy.** The toy runs in an iframe from `public/squishy/` and talks to the page with `postMessage`. The messages are listed at the top of `public/squishy/card/embed.js`. The toy is built in the background while the stamp page is at rest, so the wait here is about one second.
4. **Fortune.** `jar.js` is a small 2D physics simulation for the balls. `chances.js` remembers what this browser has drawn, and `poster.js` paints the picture that gets saved.

## Signed links

`/send` turns the sender's name, the recipient's name and an optional note into a link such as `/c/QWxpY2U`. The code is base64url text and is **not encrypted**: anyone holding the link can read the names and the note. They are not uploaded or stored when the link is made, but opening the link does send the code to the server as part of the address.

Chat apps do not run scripts when they build a link preview. So `/c/:code` is served by `api/card.js`, which returns `public/index.html` with the names already written into the title and the preview tags. On hosts without functions, `/?c=code` opens the same signed card, without the personal preview.

## One link, one person

A link made with "send to one person" carries a 12-character id. It belongs to whoever **pulls the cracker** first. Just opening the page does not claim it.

- The same browser, or the same network, counts as the same person. This covers opening the link in a chat app and then again in a normal browser.
- The sender can preview their own link without claiming it.
- Anyone else sees a friendly "this cracker has already been pulled" page.
- Group links, and links without an id, stay open to everyone.
- If the server or its storage cannot be reached, the card opens. A friend should not miss a card because of an outage.

The record for a link holds only keyed hashes of a random browser id and of the network address. Names and raw IP addresses are never written to it.

The fortune page has its own limit: one draw per visit and two per browser, kept in `localStorage`.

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
- The one-person rule needs a **private** Vercel Blob store connected to the project, which provides `BLOB_READ_WRITE_TOKEN`. Without it every link simply stays open.

### Running the server functions

The plain static server is enough for working on the pages. To run `/c/...` links and the one-person rule locally, use the Vercel CLI:

```sh
npm install
npx vercel dev
```

It asks you to log in and link a Vercel project the first time.
