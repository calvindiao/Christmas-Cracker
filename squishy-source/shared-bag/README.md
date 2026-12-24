# Shared bag and charms

The four-lobed bag with its stitching, eyelet, star clip and bell, used by the stocking and the snowman.

One unit is 112 pixels of the reference picture, with the origin at pixel (432, 670). As with the gingerbread man, the stitching sits at z = -0.42 and the table at z = -0.84.

| File | Role |
|---|---|
| `bag_arrays.pkl` | Arrays that go straight into `model.json`. The area between eyelet and stitching is already cut out, which prevents leaks, so `bag_eyelet.py` is not needed |
| `film1.*`, `film2.*` | Only the blue channel matters: the scalloped edge mask and the distance to the stitching |
| `shade.py` | Table shadow: `python3 shade.py body.npz shade.jpg`. `body.npz` holds the body vertices as `V`. Run it from this folder |
| `shade_empty.jpg` | The shadow of the bag and charms alone |
| `bag2d.py` | Measures the outline from the reference pictures |
| `hw.py`, `bag_hardware.blend` | The charms, built in Blender |
| `outline.npy`, `stitch.npy`, `bag.npy` | Outline and stitching data |

To use it in a build:

```python
B = pickle.load(open('bag_arrays.pkl', 'rb'))
for n, a in B['arrays'].items():
    add(n, a, a.dtype)
# then store hw=B['hw'] and bag_=B['bag_']
```

The build scripts expect this folder as `bag/` inside the toy's `build/` folder, so copy it there first.

## Positions

| Item | Value |
|---|---|
| Charm pivot, top of the ring | (0, 3.20) |
| Bell | centre (0.73, 3.38), radius 0.42 |
| Star | centre (-0.12, 4.28), radius 0.95 |
| Eyelet | centre (0, 2.54), radius 0.27 |
| Stitching | x ±2.72, y from -2.85 to 2.82 |
| Visible area | x ±3.05, y from -3.2 to 5.0 |

Material names: `cream` for the bell and swivel, `cream_star` for the star, and `steel`, `thread` and `dark` as on the gingerbread man.
