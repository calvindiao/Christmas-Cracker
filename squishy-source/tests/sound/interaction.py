# interaction.py <app.js>：把声音线程的交互改动改进任意一份 app.js（源文件或生成的都行）。
# 三轮改动各有一个记号，已经改过的那一轮会跳过，所以可以放心重跑；找不到要改的行会报错，不会写坏文件
import sys
f=sys.argv[1]; s=open(f).read(); did=[]
def r(a,b,n=1):
    global s; assert s.count(a)==n,(s.count(a),a); s=s.replace(a,b)
if 'queued = 0' not in s:
    did.append('第三轮')
    # 整只捏：连点几下就捏几下；换一只的路上按了，等新的落稳再捏
    r("squeezeEnd = 0, touchy","squeezeEnd = 0, queued = 0, touchy")
    r("  audio.start(); if (squeezeIds.length || swapping) return; squeezeEnd = 0;","  audio.start(); if (swapping) { queued = 1; return; } if (squeezeIds.length) letLoose(); squeezeEnd = 0; // 上一把还没松就又按了：松开重来，一下都不丢\n ")
    r("function ungrab() { if (squeezeIds.length)","function ungrab() { if (queued) queued = 2; if (squeezeIds.length)")
    r("const letGo = () => { letLoose();","const letGo = () => { queued = 0; letLoose();")
    r("function landed() { swapping = '';","function landed() { swapping = ''; if (queued) { const q = queued; queued = 0; grab(); if (q > 1) ungrab(); }")
    # 按钮：别的手指正按着玩具时，浏览器不给第二根手指发 click，所以自己认抬手
    r("$('snd').onclick = () => {","""const button = (id, fn) => { const b = $(id); let pid = null, at = -1e9; b.addEventListener('pointerdown', e => { if (!e.button) pid = e.pointerId; }); b.addEventListener('pointerup', e => { if (e.pointerId !== pid) return; pid = null; const r = b.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return; at = performance.now(); fn(); }); b.addEventListener('click', e => { if (!e.detail || performance.now() - at > 700) fn(); }); };
button('snd', () => {""")
    r("if (audio.on) audio.whenRunning(() => audio.tap(1, 0)); };","if (audio.on) audio.whenRunning(() => audio.tap(1, 0)); });")
    r("$('new').onclick = renew;","button('new', renew);")
    r("if (f.full && stage < 2)","if (f.full && f.on && f.depth > .1 && stage < 2)")
if 'audio.duck()' not in s:
    did.append('第四轮')
    r("if (squeezeIds.length) letLoose(); squeezeEnd = 0;","if (squeezeIds.length) letLoose(); const again = squeezeT && clock - squeezeT < .7; if (again) audio.duck(); squeezeEnd = 0;")
    r("later(i * .055 * (.5 + Math.random()),","later(i * (again ? .015 : .055) * (.5 + Math.random()),")
    r("if (f.full && f.on && f.depth > .1 && stage < 2)","if (f.full && f.on && !f.up && f.t >= .145 && f.depth > .1 && stage < 2)")
    r("bar.style.width = '100%'; audio.prime();","bar.style.width = '100%'; await audio.loaded; audio.prime();")
if '(again ? .04 : 0)' not in s:
    did.append('第五轮')
    r("later(i * (again ? .015 : .055) * (.5 + Math.random()),","later((again ? .04 : 0) + i * (again ? .012 : .055) * (.5 + Math.random()),")
open(f,'w').write(s); print('改了：'+('、'.join(did) or '都已经在里面了'))
