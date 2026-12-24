# Squishy toy source

Everything behind the three toys: Blender files, build scripts, the shared engine and test scripts. None of it needs to be deployed. The finished toys are in [`public/squishy/`](../public/squishy/).

| Folder | Contents |
|---|---|
| `engine/` | The configurable engine, a page template and `toy.js` templates. See its [README](engine/README.md) |
| `gingerbread/` | `build/` models it, `post/` holds later corrections, `notes/` records the tuning |
| `sock/` | Build scripts, Blender file and [notes](sock/notes.md) |
| `snowman/` | Build scripts, Blender file and [notes](snowman/notes.md) |
| `shared-bag/` | The bag and charms shared by the stocking and the snowman. See its [README](shared-bag/README.md) |
| `tests/` | Scripts that measure feel and sound |

To make another toy, start with [Making a new toy](../docs/making-a-toy.md).

## Before you run anything

- **Paths are hard-coded** to the folders used while building, such as `/tmp/w`, `/tmp/s` and `/home/user`. Change them for your computer.
- Python needs `bpy numpy scipy scikit-image pillow`. The browser scripts need Node and Playwright.
- `public/squishy/` is the reference for how the toys look and behave today. Its engine files are newer than the copy in `engine/`, because the lighter renderer for the card was added there directly.
- For the gingerbread man, `build/` and the `.blend` file are the first version. Later changes were applied to `model.json` and the textures by the scripts in `post/`, so running `build/` alone does not give today's toy.
- `post/port2.py`, `post/pigment.py`, `tests/feel/p7*.py`, `tests/feel/patch_film.py` and `tests/sound/interaction.py` are one-time patches for older engine files. They are kept as a record and will not apply to the current code.
