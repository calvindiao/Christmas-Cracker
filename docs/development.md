# Development guide

How to change the card without breaking the parts that are shared. For the overall picture, read [Architecture](architecture.md) first.

## Start

```sh
python3 -m http.server 8000 -d public
```

Open `http://localhost:8000/#2` to go straight to page 2. `#1` to `#4` all work, and `http://localhost:8000/en/#2` does the same in English.

The card has no build step and makes no requests to other sites. Keep both true.

## Where things are

| Page | Code | Artwork |
|---|---|---|
| 1. Cracker | `public/card/pages/cracker/` | `public/assets/cracker-*` |
| 2. Stamps | `public/card/pages/stamps/` | `public/assets/stamps/` |
| 3. Squishy | `public/card/pages/squishy/` | `public/squishy/` |
| 4. Fortune | `public/card/pages/fortune/` | `public/assets/fortune/` |

Every page folder has a `page.js`, a `page.css` and a `config.js`. Text, picture paths and timings live in `config.js`, so most changes never touch `page.js`.

`config.js` holds the Chinese text. The English text of all pages is in `public/card/en.js`. When you add a line to one, add it to the other.

## Page interface

```js
export default {
  mount(root, ctx) {},  // Called once. Put the content into root. May be async.
  enter() {},           // Called every time the page is shown. Reset, then start.
  leave() {},           // Stop animation frames, timers and iframes.
  preload() {},         // Called while the previous page is on screen.
  warm() {},            // Optional. Called once the previous page is at rest and has called ctx.idle(): heavy work goes here.
};
```

`ctx` gives a page what it needs from the shell:

| Member | Use |
|---|---|
| `next()` `prev()` `goTo(i)` `restart()` | Turn pages. The shell does the transition |
| `sound` | `tone()`, `noise()`, `chime()` for simple sounds. For your own, use `ac` (null until the browser allows sound) and connect to `out`. `duck(true)` quietens the music |
| `save(blob, name)` | Save or share a picture. Returns `'saved'`, `'declined'` or `'manual'`. On `'manual'`, show the picture and ask for a long press |
| `idle()` | Tell the card that the page is at rest, so the next one can `warm()` up |
| `preload(urls)` `toast(text)` | Fetch pictures early, show a short message |
| `reduced` | True when the visitor asked for reduced motion |
| `card` | `from`, `to` and `note` from the link |

The shell draws the sound button, page dots, background and snow. Pages must not draw their own, and must not create a second `AudioContext`. Each page provides its own button to the next page.

## The squishy game

`public/play.html` is page 3 on its own, in Chinese. It uses the same shell and the same page code. `public/card/play.js` sets everything that differs: the start button, the pace, the button texts and the count on the receipt. A change to page 3 therefore reaches both, so check `/play.html` and `/#3`.

## Look and wording

- Warm, slightly worn picture-book painting. Use only the colour variables in `base.css`.
- New artwork needs the same grain and brush feel as the rest. Avoid flat vector shapes, especially plain four-pointed stars. Shared decorations are in `public/assets/deco/`.
- Leave room at the top for the phone's status bar, and keep space between the main object and the text around it.
- Do not give away the next page. A button says "see the next surprise", not what the surprise is.
- Stamps and toys arrive at random. Do not say how many there are.
- Code comments, docs and commit messages are in English. Only text shown to visitors of the Chinese card is in Chinese.
- No written sound effects and no emoji. Real sounds are welcome.
- Body text is at least 15px.
- English lines run longer. Lines spoken by the toys must fit on one line of the note at 360 pixels, about 35 characters. Sizes that differ in English are in `public/card/en.css`.
- Everything must fit without overlap at 360×640, 390×844, 430×932 and 1280×800.

## Technical rules

- Animate only `transform` and `opacity`. Do not put `filter`, blur or blend modes on something that moves.
- Size things with `cqw`, `cqh` or `%`, not `vw` or `vh`, because on a computer the card is a phone-shaped frame.
- Pictures are WebP at twice their display size, ideally under 250 KB. Originals stay in `public/images/`.
- Touch targets are at least 44px. Everything works with a keyboard, and `prefers-reduced-motion` gets a simpler version.
- Fast repeated taps, leaving in the middle of an animation and coming back must all work.
- Random results do not repeat back to back. To test one result, set `force` in the page's `config.js` (`forceJoke` for the cracker jokes).
- `localStorage` can throw in private windows. Always guard it.

## After you change something

| You changed | Run | Needs |
|---|---|---|
| Any text in the card | `python3 tools/fonts.py` | `pip install fonttools brotli` |
| Text of a fortune slip or the receipt stamp in `en.js` | `python3 tools/english_art.py` | NumPy, SciPy, Pillow, and the fonts from `tools/fonts.py` |
| Background 1 or the cracker picture | `node tools/share.cjs`, with the site served on port 8123 | Playwright |
| The handwritten title in `tools/title.svg` | `node tools/title.cjs` | Playwright |
| Shell, bag or stitch meshes in a toy's `model.json` | `node tools/squishy_thin.mjs /tmp/mo`, then `python3 tools/squishy_pack.py` | `npm i meshoptimizer --prefix /tmp/mo`, NumPy |
| How a toy is framed in `public/squishy/card/view.js` | `node tools/squishy_poster.cjs`, with the site served on port 8000 | Playwright, Pillow |
| Background 2 or the still pictures of the toys | `node tools/share.cjs share-play.jpg`, with the site served on port 8123 | Playwright |
| Mitten, receipt or other paper art on page 3 | `python3 tools/squishy_art.py` | NumPy, SciPy, Pillow, and the fonts from `tools/fonts.py` |
| Any file in `public/squishy/` | Raise `version` in `public/card/pages/squishy/config.js` | |

The card ships fonts that contain only the characters it uses. A new character shows up in a fallback font until `tools/fonts.py` has run.

`tools/dist.sh <folder>` copies just the files the card needs, for hosting it somewhere other than Vercel. The sender page is left out.

## Checking a change

1. Open the page at the four sizes above.
2. Capture the animation at several moments, not only the start and the end.
3. Tap quickly, go back, return, mute, and turn on reduced motion.
4. Check that the browser console is empty.
5. Ask someone who has not seen the card to open it. If they need an explanation, the page is not done.
