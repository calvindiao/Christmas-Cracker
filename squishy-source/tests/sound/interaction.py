# interaction.py <app.js>: applies the interaction changes of the sound work to any app.js (source or generated).
# Each of the three rounds leaves a mark, and rounds already applied are skipped, so running it again is safe. If a line is not found it stops with an error and does not damage the file
import sys
f=sys.argv[1]; s=open(f).read(); did=[]
def r(a,b,n=1):
    global s; assert s.count(a)==n,(s.count(a),a); s=s.replace(a,b)
if 'queued = 0' not in s:
    did.append('round 3')
    # Squeeze all: as many squeezes as taps. If pressed while the toy is changing, wait until the new one has settled
    r("squeezeEnd = 0, touchy","squeezeEnd = 0, queued = 0, touchy")
    r("  audio.start(); if (squeezeIds.length || swapping) return; squeezeEnd = 0;","  audio.start(); if (swapping) { queued = 1; return; } if (squeezeIds.length) letLoose(); squeezeEnd = 0; // Pressed again before the last squeeze was over: let go and start again, no press is lost\n ")
    r("function ungrab() { if (squeezeIds.length)","function ungrab() { if (queued) queued = 2; if (squeezeIds.length)")
    r("const letGo = () => { letLoose();","const letGo = () => { queued = 0; letLoose();")
    r("function landed() { swapping = '';","function landed() { swapping = ''; if (queued) { const q = queued; queued = 0; grab(); if (q > 1) ungrab(); }")
    # Button: while another finger holds the toy, browsers send no click for the second one, so detect the lift ourselves
    r("$('snd').onclick = () => {","""const button = (id, fn) => { const b = $(id); let pid = null, at = -1e9; b.addEventListener('pointerdown', e => { if (!e.button) pid = e.pointerId; }); b.addEventListener('pointerup', e => { if (e.pointerId !== pid) return; pid = null; const r = b.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return; at = performance.now(); fn(); }); b.addEventListener('click', e => { if (!e.detail || performance.now() - at > 700) fn(); }); };
button('snd', () => {""")
    r("if (audio.on) audio.whenRunning(() => audio.tap(1, 0)); };","if (audio.on) audio.whenRunning(() => audio.tap(1, 0)); });")
    r("$('new').onclick = renew;","button('new', renew);")
    r("if (f.full && stage < 2)","if (f.full && f.on && f.depth > .1 && stage < 2)")
if 'audio.duck()' not in s:
    did.append('round 4')
    r("if (squeezeIds.length) letLoose(); squeezeEnd = 0;","if (squeezeIds.length) letLoose(); const again = squeezeT && clock - squeezeT < .7; if (again) audio.duck(); squeezeEnd = 0;")
    r("later(i * .055 * (.5 + Math.random()),","later(i * (again ? .015 : .055) * (.5 + Math.random()),")
    r("if (f.full && f.on && f.depth > .1 && stage < 2)","if (f.full && f.on && !f.up && f.t >= .145 && f.depth > .1 && stage < 2)")
    r("bar.style.width = '100%'; audio.prime();","bar.style.width = '100%'; await audio.loaded; audio.prime();")
if '(again ? .04 : 0)' not in s:
    did.append('round 5')
    r("later(i * (again ? .015 : .055) * (.5 + Math.random()),","later((again ? .04 : 0) + i * (again ? .012 : .055) * (.5 + Math.random()),")
open(f,'w').write(s); print('changed: '+(', '.join(did) or 'nothing, everything is already in'))
