# Artwork

The original pictures are in `public/images/`. The card uses smaller, processed copies from `public/assets/`, so the originals can stay untouched. Everything except the two backgrounds has a transparent background.

![Overview of the original artwork](images/artwork.webp)

| Folder | Files | Size |
|---|---|---|
| `backgrounds/` | `snowy-forest` (page 1), `starry-sky` (pages 2 to 4) | 756×1344 |
| `props/` | `christmas-cracker` | 1152×864 |
| `props/` | `gumball-machine` | 1024×1024 |
| `stamps/` | `santa`, `gingerbread`, `snowman` | 864×1152 |
| `toys/` | `gingerbread`, `sock`, `snowman`, the references for the 3D toys | 864×1152 |
| `fortunes/` | The eight slips below | 864×1152 |

## The fortune slips

The slips are pictures with Chinese text. This is what each one wishes you:

| File | Fortune |
|---|---|
| `best-luck` | The best of luck. The plans you have been saving up all get ticked off |
| `breakthrough` | A stuck problem solves itself on a walk or over a warm meal |
| `easter-egg` | The rare one, about 1 draw in 20. Send the sender a screenshot, and they owe you a coffee, a milk tea or a late-night snack |
| `freedom` | Stay out late with friends or stay in with a series. This year is up to you |
| `health` | Good appetite, deep sleep and a clean check-up |
| `koi` | Green lights all the way, and home just before the rain |
| `travel` | Pack a bag, find some sun, walk a few new streets |
| `wealth` | Money finds its way into your pocket. Enjoy it |

## Things to know

- Each original is one flat picture. The separate parts used in the card, such as the two cracker halves, the glass jar and the loose balls, were painted for `public/assets/`.
- The handwritten title is a vector drawing in `tools/title.svg`. `tools/title.cjs` colours it and adds the dry-brush texture.
- Decorations used on several pages, such as holly, bells and snowflakes, are in `public/assets/deco/`.
