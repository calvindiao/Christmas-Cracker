<p align="center">
  <a href="https://gift.techliker.com"><img src="docs/images/hero.webp" width="100%" alt="Four phones showing the pages of the Christmas card: a cracker to pull, a Santa stamp, a gingerbread squishy toy and a gumball machine"></a>
</p>

<h1 align="center">Christmas Cracker</h1>

<p align="center">
  An interactive Christmas card for the browser. Pull a cracker, catch a stamp,<br>
  crush a squishy toy, and take home a fortune from the gumball machine.
</p>

<p align="center">
  <a href="https://gift.techliker.com"><b>Open the card</b></a> ·
  <a href="https://gift.techliker.com/send"><b>Send one to a friend</b></a> ·
  <a href="docs/architecture.md">Architecture</a> ·
  <a href="docs/development.md">Development guide</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/JavaScript-ES%20modules-f7df1e" alt="JavaScript ES modules">
  <img src="https://img.shields.io/badge/WebGL%202-Three.js%20r186-4f7358" alt="WebGL 2 with Three.js r186">
  <img src="https://img.shields.io/badge/build%20step-none-b9483d" alt="No build step">
  <img src="https://img.shields.io/badge/hosted%20on-Vercel-16356f" alt="Hosted on Vercel">
  <a href="#license"><img src="https://img.shields.io/badge/license-noncommercial-8f2620" alt="License: noncommercial use only"></a>
</p>

The card is made for phones held upright and also works on a computer. It comes in Chinese, the language it was first made in, and in [English](https://gift.techliker.com/en). The sender picks one on the signature page.

## The four pages

<table>
  <tr>
    <td width="25%"><img src="docs/images/page-1-cracker.webp" alt="Page 1: a striped Christmas cracker in a snowy forest"></td>
    <td width="25%"><img src="docs/images/page-2-stamp.webp" alt="Page 2: a postmarked stamp with Santa and a small reindeer"></td>
    <td width="25%"><img src="docs/images/page-3-squishy.webp" alt="Page 3: a gingerbread man sealed in a clear bag"></td>
    <td width="25%"><img src="docs/images/page-4-fortune.webp" alt="Page 4: a red gumball machine standing in the snow"></td>
  </tr>
  <tr>
    <td valign="top"><b>1. Pull the cracker</b><br>Tap, drag, pinch or flick the phone. It snaps open with confetti, a paper crown and a bad joke.</td>
    <td valign="top"><b>2. Catch a stamp</b><br>The wind drops one of three stamps. The paper bends as it falls, then gets a postmark.</td>
    <td valign="top"><b>3. Crush a squishy</b><br>One of three toys with a brittle shell and soft clay inside. Knead it for 10 to 15 seconds until it gives in.</td>
    <td valign="top"><b>4. Draw a fortune</b><br>Turn the knob, open the capsule and keep one of eight fortune slips as a picture.</td>
  </tr>
</table>

### In motion

<table>
  <tr>
    <td width="33%"><img src="docs/images/motion-cracker.webp" alt="Animation: the cracker splits and a paper crown falls out"></td>
    <td width="33%"><img src="docs/images/motion-stamp.webp" alt="Animation: a stamp falls like a leaf and unfolds"></td>
    <td width="33%"><img src="docs/images/motion-fortune.webp" alt="Animation: a capsule rolls out of the gumball machine and opens"></td>
  </tr>
</table>

## The squishy toys

<table>
  <tr>
    <td width="33%"><a href="https://gift.techliker.com/squishy/gingerbread/index.html"><img src="public/squishy/covers/gingerbread.jpg" alt="Gingerbread man squishy toy"></a></td>
    <td width="33%"><a href="https://gift.techliker.com/squishy/sock/index.html"><img src="public/squishy/covers/sock.jpg" alt="Christmas stocking squishy toy"></a></td>
    <td width="33%"><a href="https://gift.techliker.com/squishy/snowman/index.html"><img src="public/squishy/covers/snowman.jpg" alt="Snowman squishy toy"></a></td>
  </tr>
  <tr>
    <td align="center"><b>Gingerbread man</b></td>
    <td align="center"><b>Christmas stocking</b></td>
    <td align="center"><b>Snowman</b></td>
  </tr>
</table>

The toys are also a small game of their own: **[play it here](https://gift.techliker.com/play)**. One toy takes about 20 seconds, and the next one is a tap away.

Each toy also runs on its own, with the full renderer. [Pick one and play](https://gift.techliker.com/squishy/index.html), or [put one on your own site](docs/squishy-toys.md) with two lines of HTML.

## What makes it interesting

- **The shell really breaks.** Cracks grow from where you press, along the way your finger moves. Pieces keep breaking down the longer you knead, and the dents stay.
- **The colours mix.** Bits of red hat and white icing bleed into the clay and stretch into marbled streaks.
- **No sound files.** The snap of the cracker, the crunch of the shell and the music box playing *Silent Night* are all generated in the browser.
- **Made for slower phones.** Inside the card, the toy uses a lighter renderer that picks its resolution by timing the device.
- **Personal links.** The sender's name travels inside the link and appears in the chat preview. A link can be opened as often as you like, with a new stamp, toy and fortune each time.
- **Easy to read.** Plain JavaScript modules, no framework and no build step.

## Run it locally

You need Git and Python 3. There is nothing to install.

```sh
git clone https://github.com/calvindiao/Christmas-Cracker.git
cd Christmas-Cracker
python3 -m http.server 8000 -d public
```

| Address | What you get |
|---|---|
| <http://localhost:8000/> | The card, from page 1 |
| <http://localhost:8000/#3> | The card, starting at page 3 (`#1` to `#4`) |
| <http://localhost:8000/play.html> | The squishy game |
| <http://localhost:8000/squishy/> | The three toys on their own |
| <http://localhost:8000/send.html> | The sender page |

Opening `index.html` by double-clicking does not work, because browsers block modules loaded from disk. The static server also does not run the function in `api/`, so the `/c/...` links made by the sender page only open on Vercel. See [Architecture](docs/architecture.md#running-the-server-function) for running it.

## Project layout

```
public/            Everything that is served
  index.html       The card
  send.html        The sender page
  play.html        The squishy game, page 3 on its own
  card/            Card code: shell, sound, snow, and one folder per page
  assets/          Artwork used by the card
  squishy/         The three toys, playable on their own or embedded
  images/          Original artwork
api/               Vercel function that serves signed links
tools/             Scripts that rebuild fonts, share pictures and toy data
squishy-source/    Blender files, build scripts and tests behind the toys
docs/              Documentation
```

## Documentation

| Guide | Read it to |
|---|---|
| [Architecture](docs/architecture.md) | See how the card, links and hosting fit together |
| [Development guide](docs/development.md) | Change a page, its text or its artwork |
| [Squishy toys](docs/squishy-toys.md) | Embed a toy on another site, or change its colours and text |
| [Making a new toy](docs/making-a-toy.md) | Model a fourth toy and keep the same feel |
| [Artwork](docs/artwork.md) | Find the original pictures |

## Known limits

- Frame rate and sound were tuned with measurements on a computer, not on a range of real phones.
- The card is designed for portrait. Phones held sideways are asked to turn.
- The standalone toys load a 13 MB mesh and a title font from Google Fonts. The versions inside the card do neither.

## Credits

- [Three.js](https://threejs.org) r186, MIT.
- [LXGW WenKai](https://github.com/lxgw/LxgwWenKai) and ZCOOL XiaoWei, SIL Open Font License 1.1. Mountains of Christmas, Apache License 2.0. Details are in [`public/card/fonts/LICENSE.txt`](public/card/fonts/LICENSE.txt).
- [QR Code Generator for JavaScript](http://www.d-project.com/) by Kazuhiko Arase, MIT.
- *Silent Night*, Franz Xaver Gruber, 1818, public domain.

## License

You may use, change and share this project for free, as long as it is **not for commercial use**.

| What | License |
|---|---|
| Code | [PolyForm Noncommercial 1.0.0](LICENSE.md) |
| Artwork, 3D models, textures, on-screen text and documentation | [CC BY-NC 4.0](LICENSE-ASSETS.txt) |
| Third-party files: Three.js, the QR code library and the fonts | Their own licenses, listed under [Credits](#credits) |

When you share it, keep the copyright notice and link back to this repository. Commercial use needs permission from [the author](https://github.com/calvindiao) first.
