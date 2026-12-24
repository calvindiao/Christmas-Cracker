# Christmas stocking

The finished toy is in `public/squishy/sock/`. `christmas_sock_squishy.blend` contains the stocking, its soft core, the shell pieces (hidden by default), the bag and the charms, with textures packed in.

## Rebuilding

Copy `../shared-bag/` to `build/bag/`, then work in `build/`:

1. `python3 prep.py`
2. `python3 build1.py` for the shape and shell, about 45 seconds
3. `python3 bl.py ao`, then `maps.sh` for the textures
4. `python3 pack.py`, which writes `out/`
5. `cd bag && python3 shade.py ../body.npz ../out/shade.jpg`
6. `python3 bl.py render` for the Blender file

If only colours change, edit `maps.py` or `toy.js`, then run `maps.sh` and `pack.py`.

`node t/sh.mjs <web folder> <prefix> 864 1152 rest,press,pinch,steps` takes screenshots. When it runs several scenes in a row, cracks carry over, so capture crack patterns one scene at a time.

## Measured

All in software rendering.

| Check | Result |
|---|---|
| Distance kept from the stitching, seeds 3, 5, 8, 21 | 0.053, 0.057, 0.068, 0.020 units, all inside |
| Dents after letting go for 2 seconds | Fully kept |
| Clay filling the bag after 2, 5, 12, 25 seconds of kneading | 83%, 94%, 99%, 100% |
| "Squeeze all" button | About 42% after 3 presses, 93% after 10, done after 11 or 12 |

## Known weak spots

- Pits are nearly round, and the clay in them is a little flat.
- The outline hardly bulges when pressed.
- From the side, the reflection on the bag's upper left is too bright. Large pieces near the toe can look thin when they shift.
