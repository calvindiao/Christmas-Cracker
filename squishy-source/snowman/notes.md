# Snowman

The finished toy is in `public/squishy/snowman/`. It shares its physics and sound with the gingerbread man, while shape, bag and colours are its own. `snowman_squishy.blend` shows the untouched toy. The shell pieces are in the hidden object `shell_shards`.

## Rebuilding

The scripts in `build/` expect these folders. Create them or change the paths:

- `/tmp/w/sn`: a copy of `build/`, with `../shared-bag/` copied in as `bag/`
- `/tmp/w/eng/out`: the output of `../engine/make_engine.py`
- `/tmp/w/gb`: a copy of the gingerbread web page

| Command | Does |
|---|---|
| `bash all.sh` | The full build, about 2 minutes. Add `render` to save the Blender file and a still |
| `bash tex.sh` | Textures and packing only, about 1 minute |
| `bash web.sh` | Puts the web page together. Its last line calls a one-time fix that is not in this repository and can be removed |

`build/test/` checks leaks, dents, pace and clicks.

## Measured

All in software rendering.

| Check | Result |
|---|---|
| Leaks: random kneading with 3 seeds, "squeeze all" with 1 | None. Closest distance to the stitching is 0.03 units |
| Dents after letting go for 2 seconds | 97% kept after a tap, 98% after a hold |
| Kneaded after 5, 10, 20, 25 seconds | 27%, 48%, 97%, 100% |

## Known weak spots

- White pieces on pale clay have little contrast, so dents are harder to read than on the gingerbread man.
- After 2 seconds of kneading, the face can still be one piece.
- Up close, the scalloped edge is not quite even, and the eyelet and ring could look more metallic.
