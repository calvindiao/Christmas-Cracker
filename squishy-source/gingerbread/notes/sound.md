# Sound

All sound is generated in `audio.js`. It was tuned against measurements of a recording of a real toy. The recording is not part of this repository.

## What one squeeze is made of

- A burst of about 0.4 seconds with roughly 50 to 65 short, hard clicks per second. Each lasts 3 to 6 ms.
- A dense bed of tiny crackles under it.
- A few late cracks after the hand stops.
- A single clean knock when a finger lands on an unbroken shell.

Nothing loops. Every sound comes from the physics: how many pieces broke, how fast the finger moves and how much shell is left.

## Lessons

- **Follow the crumbs.** As pieces get small, each batch of breaks triggers a few thin, quiet clicks. When nothing breaks, there are none.
- **Close the gate.** Repeated squeezes blurred together until each new one briefly muted the tail of the last.
- **Holding still should be quiet.** After one second of holding, loud clicks are kept back unless something really breaks.
- **Do not compress.** A compressor rounds off the attack and the crunch is gone. A soft clipper does the job.

## Compared with the recording

Averages of three takes.

| | Recording | Kneading | Squeeze all |
|---|---|---|---|
| Loud clicks per second, first 350 ms | 52 | 51 | 50 |
| Level (dB RMS) | -16.7 | -16.3 | -15.9 |
| Sharpness (kurtosis) | 14.6 | 13.6 | 12.6 |
| Spectrum difference (dB) | 0 | 0.9 | 1.1 |

## Known weak spots

- Clicks in the gaps between bursts are quieter than in the recording: -18.7 dB against -15.0 dB.
- The balance was checked with measurements, not by ear.
- Browsers on iPhone cannot vibrate, so there is no haptic feedback there.

## Repeating the measurements

`tests/sound/multi.sh <web folder> <label> <gestures>` records gestures from the real page. `m2.py`, `m4.py`, `m5.py`, `m6.py`, `stirm.py` and `tapm.py` analyse them. Always compare the average of three takes.
