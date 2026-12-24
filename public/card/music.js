// A soft music box version of Silent Night (Franz Xaver Gruber, 1818, public domain), synthesised live
import { sound } from './audio.js';

const N = { C4: 60, D4: 62, E4: 64, F4: 65, G4: 67, A4: 69, B4: 71, C5: 72, D5: 74, E5: 76, F5: 77 };
const A = 'G4 1.5 A4 .5 G4 1 E4 3', B = 'A4 2 A4 1 C5 1.5 B4 .5 A4 1';
// One bar per line: low chord notes | melody (note name and length in eighth notes, six to a bar)
const SONG = [['C', A], ['C', A], ['G', 'D5 2 D5 1 B4 3'], ['C', 'C5 2 C5 1 G4 3'], ['F', B], ['C', A], ['F', B], ['C', A],
  ['G', 'D5 2 D5 1 F5 1.5 D5 .5 B4 1'], ['C', 'C5 3 E5 3'], ['G', 'C5 1.5 G4 .5 E4 1 G4 1.5 F4 .5 D4 1'], ['C', 'C4 6'], ['C', '']];
const CHORD = { C: [48, 55, 60, 64, 60, 55], F: [53, 57, 60, 65, 60, 57], G: [43, 50, 55, 59, 55, 50] };
const BEAT = 0.43, hz = m => 440 * 2 ** ((m - 69) / 12);

export function startMusic(volume) {
  let bus = null, bar = 0, at = 0;
  const pluck = (c, m, t, v, d) => {
    for (const [k, a, l] of [[1, 1, d], [3.01, 0.16, d * 0.35], [6.2, 0.05, 0.12]]) {
      const o = c.createOscillator(), g = c.createGain();
      o.frequency.value = hz(m) * k; g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(v * a, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + l);
      o.connect(g).connect(bus); o.start(t); o.stop(t + l + 0.02);
    }
  };
  const level = () => bus && bus.gain.setTargetAtTime(sound.ducked ? 0 : volume, bus.context.currentTime, 0.5);
  sound.onChange(level);
  sound.ac;   // Tries to play as soon as the card opens. If the browser refuses, audio.js unlocks sound on the first touch and the loop below carries on from there
  setInterval(() => {
    if (!sound.on || sound.ducked || document.hidden) return;   // Silent while in the background
    const c = sound.running && sound.ac; if (!c) return;
    if (!bus) { bus = c.createGain(); bus.gain.value = 0; bus.connect(sound.out); level(); }
    if (at < c.currentTime) at = c.currentTime + 0.1;     // Just started, or back from mute: carry on from this bar
    if (at - c.currentTime > 0.9) return;
    const [ch, mel] = SONG[bar], m = mel.split(' ').filter(Boolean); let t = at;
    CHORD[ch].forEach((n, i) => pluck(c, n + 12, at + i * BEAT, 0.16, 1.3));
    for (let i = 0; i < m.length; i += 2) { pluck(c, N[m[i]] + 12, t + Math.random() * 0.012, 0.5, 1.9); t += +m[i + 1] * BEAT; }
    at += 6 * BEAT; bar = (bar + 1) % SONG.length;
  }, 300);
}
