// Sound shared by the whole card: one AudioContext and one master switch. No audio files, everything is synthesised live.
const KEY = 'xmas-card-sound';
let ac = null, master = null, noiseBuf = null, on = true;
try { on = localStorage.getItem(KEY) !== 'off'; } catch { /* Private browsing */ }
const subs = new Set();

function ensure() {
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { ac = new AC({ latencyHint: 'interactive' }); } catch { return null; }
    const lim = ac.createDynamicsCompressor();
    lim.threshold.value = -10; lim.ratio.value = 8; lim.attack.value = 0.002; lim.release.value = 0.12;
    master = ac.createGain(); master.gain.value = on ? 1 : 0;
    master.connect(lim).connect(ac.destination);
    ac.addEventListener('statechange', () => subs.forEach(f => f(on)));
  }
  if (ac.state !== 'running' && !document.hidden) ac.resume().catch(() => {});
  return ac;
}
// Phone browsers allow sound only when a finger lifts or on a click
for (const e of ['mousedown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(e, ensure, { capture: true, passive: true });
document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend().catch(() => {}) : ac.resume().catch(() => {}); });

export const sound = {
  get on() { return on; },
  /** The AudioContext, or null while sound is not allowed yet. Callers can simply skip */
  get ac() { const c = ensure(); return c && c.state === 'running' ? c : null; },
  /** The AudioContext even while it still sleeps, for code that builds its sounds before the first touch */
  get context() { return ensure(); },
  /** Whether sound can play right now. Only reads the state, never tries to unlock it */
  get running() { return ac?.state === 'running'; },
  /** Connect every sound here, never straight to destination */
  get out() { return master; },
  set(v) {
    on = !!v; try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* Same as above */ }
    if (ensure()) master.gain.setTargetAtTime(on ? 1 : 0, ac.currentTime, 0.03);
    subs.forEach(f => f(on));
  },
  toggle() { sound.set(!on); },
  /** Called when the switch changes. Returns a function that unsubscribes */
  onChange(f) { subs.add(f); return () => subs.delete(f); },
  /** A pitched sound. freq can slide to the value in to */
  tone({ freq = 440, to = freq, dur = 0.2, vol = 0.2, type = 'sine', at = 0, attack = 0.004 } = {}) {
    const c = sound.ac; if (!c || !on) return;
    const t = c.currentTime + at, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.03);
  },
  /** Noise: paper, air, crumbling */
  noise({ dur = 0.1, vol = 0.2, freq = 2000, to = freq, q = 0.8, type = 'bandpass', at = 0, attack = 0.002 } = {}) {
    const c = sound.ac; if (!c || !on) return;
    if (!noiseBuf) { noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const t = c.currentTime + at, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = noiseBuf; s.loop = true; f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(master); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.03);
  },
  /** Pages that need quiet (the squishy page) call duck(true) on enter and duck(false) on leave. The music steps back */
  duck(v) { sound.ducked = !!v; subs.forEach(f => f(on)); },
  ducked: false,
  /** One small bell */
  chime(freq = 1318, vol = 0.12, at = 0) { [[1, 1], [2.76, 0.35], [5.4, 0.12]].forEach(([m, v]) => sound.tone({ freq: freq * m, dur: 1.1 / Math.sqrt(m), vol: vol * v, at })); },
};
