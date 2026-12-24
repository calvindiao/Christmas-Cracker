// 会弯曲的纸：用 WebGL 画一张真的能卷、能展开、有光影的邮票。
// 坐标单位是 CSS 像素，原点在画面中心，x 向右、y 向下、z 朝向看的人。

const VIEW = 1500; // 眼睛离画面的距离，越小透视越强

const BEND = `
uniform vec2 uSize;      // 邮票宽高
uniform mat3 uRot;
uniform vec3 uPos;
uniform float uCurl;     // 卷曲：左右两边各弯过多少弧度
uniform float uDir;      // 卷曲方向
uniform float uCup;      // 另一个方向上微微兜起
uniform vec3 uWave;      // 风吹的波纹：幅度、密度、相位
uniform vec4 uCorner;    // 四个角翘起多少：左上、右上、左下、右下
vec3 bend(vec2 p){
  vec2 d = vec2(cos(uDir), sin(uDir));
  float s = dot(p, d), q = dot(p, vec2(-d.y, d.x));
  float k = uCurl * 2.0 / uSize.x;
  float a = k * s;
  float flat_ = step(abs(k), 1e-6);
  float kk = k + flat_;
  float x = mix(sin(a) / kk, s, flat_);
  float z = mix((1.0 - cos(a)) / kk, 0.0, flat_);
  z += uCup * q * q / uSize.y;
  z += uWave.x * sin(s / uSize.x * uWave.y + q / uSize.y * 1.7 + uWave.z);
  vec2 n = p / uSize;
  vec4 c = max(vec4(-n.x - n.y, n.x - n.y, -n.x + n.y, n.x + n.y) - 0.52, 0.0);
  z += dot(c * c, uCorner) * uSize.x;
  return vec3(d * x + vec2(-d.y, d.x) * q, z);
}`;

const VS = `#version 300 es
precision highp float;
in vec2 aP;
uniform vec2 uView;
uniform float uPad;
uniform float uShadow;   // 0 画纸，1 画影子
uniform vec3 uCast;      // 影子往哪边落、落在多深
out vec2 vUV; out vec3 vN; out vec3 vP; out vec2 vS;
${BEND}
void main(){
  vec2 p = aP * uSize * uPad;
  vec3 b = bend(p);
  vec3 bx = bend(p + vec2(1.0, 0.0)) - b, by = bend(p + vec2(0.0, 1.0)) - b;
  vN = uRot * normalize(cross(bx, by));
  vec3 P = uRot * b + uPos;
  if (uShadow > 0.5) { float h = P.z - uCast.z; P.xy += uCast.xy * h; P.z = uCast.z; }
  vP = P; vUV = aP + 0.5; vS = p / uSize;
  float w = (${VIEW}.0 - P.z) / ${VIEW}.0;
  gl_Position = vec4(P.x / (uView.x * 0.5), -P.y / (uView.y * 0.5), -P.z * 0.0006 * w, w);
}`;

const FS = `#version 300 es
precision highp float;
in vec2 vUV; in vec3 vN; in vec3 vP; in vec2 vS;
uniform sampler2D uTex, uBack, uMark;
uniform float uSide, uAlpha, uShadow, uInk, uCurl;
uniform vec3 uInkColor, uBackTint;
uniform vec4 uMarkBox;   // 邮戳中心、宽度、角度
out vec4 o;
void main(){
  if (uShadow > 0.5) {
    float a = texture(uTex, vUV).a * uAlpha;
    o = vec4(vec3(0.018, 0.035, 0.13) * a, a);
    return;
  }
  vec4 c;
  if (uSide > 0.0) {
    c = texture(uTex, vUV);
    if (uInk > 0.0) {
      vec2 m = vS - uMarkBox.xy; m.y *= 4.0 / 3.0;
      float cs = cos(uMarkBox.w), sn = sin(uMarkBox.w);
      m = vec2(cs * m.x + sn * m.y, -sn * m.x + cs * m.y) / uMarkBox.z;
      m.y *= 2.0;
      if (abs(m.x) < 0.5 && abs(m.y) < 0.5) {
        float k = texture(uMark, m + 0.5).a * uInk;
        c.rgb = mix(c.rgb, uInkColor * c.a, k);
      }
    }
  } else {
    vec4 b = texture(uBack, vec2(1.0 - vUV.x, vUV.y));
    float a = texture(uTex, vUV).a;
    // 背面底图里 r 通道是花纹，g 通道是纸纹
    vec3 cream = vec3(0.985, 0.935, 0.825);
    vec3 col = mix(uBackTint, cream, b.r) * (0.86 + 0.28 * b.g);
    c = vec4(col * a, a);
  }
  if (c.a < 0.04) discard;
  vec3 N = normalize(vN) * uSide;
  vec3 L = normalize(vec3(-0.42, -0.62, 0.95));
  vec3 V = normalize(vec3(0.0, 0.0, ${VIEW}.0) - vP);
  float base = L.z;
  float lit = dot(N, L) / base;                // 平放时正好是 1，不改画的颜色
  vec3 cool = vec3(0.43, 0.47, 0.70), warm = vec3(1.0);
  vec3 shade = mix(cool, warm, smoothstep(-0.55, 1.0, lit));
  shade += vec3(0.05, 0.045, 0.035) * smoothstep(1.0, 1.25, lit);
  // 卷起来时，内侧凹处更暗
  float hollow = clamp(abs(uCurl) * 0.32, 0.0, 0.5) * (1.0 - smoothstep(0.0, 0.62, length(vS)));
  shade *= 1.0 - hollow * (uSide > 0.0 ? 0.55 : 0.15);
  vec3 H = normalize(L + V);
  float sp = pow(max(dot(N, H), 0.0), 38.0);
  vec3 col = c.rgb * shade + vec3(1.0, 0.95, 0.84) * sp * 0.10 * c.a * smoothstep(0.02, 0.5, abs(uCurl));
  o = vec4(min(col, vec3(c.a)), c.a) * uAlpha;
}`;

const PVS = `#version 300 es
precision highp float;
in vec4 aA;  // x y 大小 角度
in vec4 aB;  // 种类 透明 暖色 -
uniform vec2 uView; uniform float uDpr;
out float vR, vK, vA, vW, vS;
void main(){
  gl_Position = vec4(aA.x / (uView.x * 0.5), -aA.y / (uView.y * 0.5), 0.0, 1.0);
  gl_PointSize = aA.z * uDpr; vS = aA.z * uDpr;
  vR = aA.w; vK = aB.x; vA = aB.y; vW = aB.z;
}`;
const PFS = `#version 300 es
precision highp float;
in float vR, vK, vA, vW, vS;
out vec4 o;
float seg(vec2 p, vec2 a, vec2 b){ vec2 q = p - a, d = b - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0.0, 1.0)); }
void main(){
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float c = cos(vR), s = sin(vR); p = mat2(c, -s, s, c) * p;
  float px = 2.0 / vS, a = 0.0;
  if (vK < 0.5) { float r = length(p); a = smoothstep(1.0, 0.12, r); a *= a; }
  else if (vK < 1.5) {               // 手绘四角星
    vec2 q = abs(p); float d = pow(q.x, 0.52) + pow(q.y, 0.52);
    a = smoothstep(0.98 + px, 0.98 - px * 2.0, d);
    a = max(a, 0.35 * smoothstep(0.6, 0.0, length(p)));
  } else {                           // 六瓣雪花
    float an = atan(p.y, p.x), r = length(p); an = mod(an + 0.5236, 1.0472) - 0.5236;
    vec2 q = r * vec2(cos(an), abs(sin(an)));
    float d = min(seg(q, vec2(0.0), vec2(0.9, 0.0)), min(seg(q, vec2(0.42, 0.0), vec2(0.62, 0.2)), seg(q, vec2(0.66, 0.0), vec2(0.8, 0.14))));
    a = smoothstep(0.055 + px, 0.055 - px, d);
  }
  vec3 col = mix(vec3(0.95, 0.97, 1.0), vec3(1.0, 0.82, 0.46), vW);
  a *= vA; o = vec4(col * a, a);
}`;

function program(gl, vs, fs) {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  const u = {};
  const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0;
  for (let i = 0; i < n; i++) { const { name } = gl.getActiveUniform(p, i); u[name] = gl.getUniformLocation(p, name); }
  return { p, u };
}

// 旋转顺序：先绕自身平面转（spin），再翻面（yaw），再前后仰（pitch），最后左右摆（roll）
export function rotation({ spin = 0, yaw = 0, pitch = 0, roll = 0 }) {
  const cs = Math.cos(spin), ss = Math.sin(spin), cy = Math.cos(yaw), sy = Math.sin(yaw);
  const cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll);
  const col = (x, y, z) => {
    [x, y] = [cs * x - ss * y, ss * x + cs * y];
    [x, z] = [cy * x + sy * z, -sy * x + cy * z];
    [y, z] = [cp * y - sp * z, sp * y + cp * z];
    [x, y] = [cr * x - sr * y, sr * x + cr * y];
    return [x, y, z];
  };
  return [...col(1, 0, 0), ...col(0, 1, 0), ...col(0, 0, 1)];
}

const canvas2d = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

// 邮票背面的花纹：白色部分会变成奶油色，黑色部分会染成底色
function drawBack() {
  const W = 480, H = 640, c = canvas2d(W, H), g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  g.strokeStyle = g.fillStyle = '#f00';
  g.fillRect(0, 0, W, 34); g.fillRect(0, H - 34, W, 34); g.fillRect(0, 0, 34, H); g.fillRect(W - 34, 0, 34, H);
  g.lineWidth = 3; g.strokeRect(50, 50, W - 100, H - 100);
  g.lineCap = 'round';
  const flake = (x, y, r, w) => {
    g.save(); g.translate(x, y); g.lineWidth = w;
    for (let i = 0; i < 6; i++) {
      g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -r);
      for (const [a, b] of [[0.42, 0.26], [0.68, 0.2]]) { g.moveTo(-r * b, -r * (a + b * 0.8)); g.lineTo(0, -r * a); g.lineTo(r * b, -r * (a + b * 0.8)); }
      g.stroke();
    }
    g.restore();
  };
  const star = (x, y, r) => {
    g.beginPath();
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, q = i % 2 ? r * 0.26 : r; g.lineTo(x + Math.sin(a) * q, y - Math.cos(a) * q); }
    g.fill();
  };
  flake(W / 2, H / 2, 104, 9);
  for (const [x, y] of [[110, 118], [W - 110, 118], [110, H - 118], [W - 110, H - 118]]) star(x, y, 26);
  for (const [x, y, r] of [[W / 2, 118, 30], [W / 2, H - 118, 30], [112, H / 2, 24], [W - 112, H / 2, 24]]) flake(x, y, r, 4);
  for (const [x, y] of [[175, 175], [W - 175, 175], [175, H - 175], [W - 175, H - 175]]) { g.beginPath(); g.arc(x, y, 5, 0, 7); g.fill(); }
  // 磨旧和纸纹
  const im = g.getImageData(0, 0, W, H), d = im.data;
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < d.length; i += 4) {
    const n = rnd();
    if (d[i] > 90 && n > 0.93) d[i] *= 0.45; else if (d[i] < 90 && n > 0.985) d[i] = 120;
    d[i + 1] = 118 + rnd() * 30; d[i + 2] = 0; d[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  return c;
}

// 圣诞邮局的邮戳，只用透明度，颜色由每张邮票决定
function drawMark(text) {
  const c = canvas2d(640, 320), g = c.getContext('2d');
  g.strokeStyle = g.fillStyle = '#000'; g.lineCap = 'round';
  g.translate(160, 160);
  g.lineWidth = 7; g.beginPath(); g.arc(0, 0, 140, 0, 7); g.stroke();
  g.lineWidth = 3.5; g.beginPath(); g.arc(0, 0, 90, 0, 7); g.stroke();
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const arc = (s, r, mid, step, flip) => {
    [...s].forEach((ch, i) => {
      const a = mid + (i - (s.length - 1) / 2) * step * (flip ? -1 : 1);
      g.save(); g.rotate(a); g.translate(0, -r); if (flip) g.rotate(Math.PI); g.fillText(ch, 0, 0); g.restore();
    });
  };
  g.font = '700 32px Georgia, "Times New Roman", serif';
  arc(text.top, 115, 0, 0.27); arc(text.bottom, 115, Math.PI, 0.27, true);
  g.font = '700 58px Georgia, "Times New Roman", serif'; g.fillText(text.day, 0, -18);
  g.font = '700 30px Georgia, "Times New Roman", serif'; g.fillText(text.date, 0, 34);
  g.lineWidth = 7;
  for (let i = 0; i < 5; i++) {
    g.beginPath();
    for (let x = 0; x <= 300; x += 6) { const y = -84 + i * 42 + Math.sin(x / 24) * 9; x ? g.lineTo(150 + x, y) : g.moveTo(150 + x, y); }
    g.stroke();
  }
  // 印得不太匀才像真的
  const im = g.getImageData(0, 0, 640, 320), d = im.data;
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 3; i < d.length; i += 4) if (d[i]) {
    const p = (i - 3) / 4, x = p % 640, y = (p / 640) | 0;
    const patch = 0.82 + 0.18 * Math.sin(x * 0.021 + 1) * Math.sin(y * 0.033 + 2);
    d[i] *= patch * (rnd() > 0.88 ? 0.45 : 1);
  }
  g.putImageData(im, 0, 0);
  return c;
}

const PAD = 1.42;
function drawShadow(img) {
  const w = 180, h = 240, c = canvas2d(w, h), g = c.getContext('2d');
  // 不用 ctx.filter（旧 iPhone 不支持），缩小再叠加几次就是柔和的模糊
  const iw = w / PAD, ih = h / PAD;
  for (let i = 0; i < 40; i++) {
    const a = i * 2.39996, r = Math.sqrt((i + 0.5) / 40) * 17;
    g.globalAlpha = 1 / (i + 1);
    const t = canvas2d(w, h), k = t.getContext('2d');
    k.drawImage(img, (w - iw) / 2 + Math.cos(a) * r, (h - ih) / 2 + Math.sin(a) * r, iw, ih);
    g.globalCompositeOperation = 'source-over';
    if (i) { g.globalCompositeOperation = 'destination-out'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'lighter'; }
    g.drawImage(t, 0, 0);
  }
  return c;
}

export class PaperStage {
  constructor(canvas, { markText }) {
    this.canvas = canvas; this.markText = markText; this.images = [];
    const gl = this.gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'low-power' });
    if (!gl) throw new Error('webgl2');
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; });
    canvas.addEventListener('webglcontextrestored', () => { this.lost = false; this.init(); this.images.forEach((im, i) => im && this.setImage(i, im)); this.resize(this.w, this.h, this.dpr); });
    this.init();
  }

  init() {
    const gl = this.gl;
    this.paper = program(gl, VS, FS);
    this.dots = program(gl, PVS, PFS);
    const NX = 36, NY = 48, v = [], ix = [];
    for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) v.push(i / NX - 0.5, j / NY - 0.5);
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + NX + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); }
    this.count = ix.length;
    this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
    const at = gl.getAttribLocation(this.paper.p, 'aP'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW);
    this.pvao = gl.createVertexArray(); gl.bindVertexArray(this.pvao);
    this.pbuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.pbuf);
    const a1 = gl.getAttribLocation(this.dots.p, 'aA'), a2 = gl.getAttribLocation(this.dots.p, 'aB');
    gl.enableVertexAttribArray(a1); gl.vertexAttribPointer(a1, 4, gl.FLOAT, false, 32, 0);
    gl.enableVertexAttribArray(a2); gl.vertexAttribPointer(a2, 4, gl.FLOAT, false, 32, 16);
    gl.bindVertexArray(null);
    this.tex = []; this.shadowTex = [];
    this.back = this.texture(drawBack());
    this.mark = this.texture(drawMark(this.markText));
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthFunc(gl.LEQUAL);
  }

  texture(src) {
    const gl = this.gl, t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const ext = gl.getExtension('EXT_texture_filter_anisotropic');
    if (ext) gl.texParameterf(gl.TEXTURE_2D, ext.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    return t;
  }

  setImage(i, img) {
    this.images[i] = img;
    this.tex[i] = this.texture(img);
    this.shadowTex[i] = this.shadowTex.find(Boolean) || this.texture(drawShadow(img));
  }

  resize(w, h, dpr) {
    this.w = w; this.h = h; this.dpr = dpr;
    const W = Math.max(1, Math.round(w * dpr)), H = Math.max(1, Math.round(h * dpr));
    if (this.canvas.width !== W || this.canvas.height !== H) { this.canvas.width = W; this.canvas.height = H; }
  }

  begin() {
    const gl = this.gl;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(0, 0, 0, 0); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  }

  // s：{ image, width, height, x, y, z, curl, dir, cup, wave, corner, alpha, shadow, ink, ... }
  draw(s) {
    const gl = this.gl, { p, u } = this.paper;
    if (!this.tex[s.image] || s.alpha <= 0.002) return;
    gl.useProgram(p); gl.bindVertexArray(this.vao);
    gl.uniform2f(u.uView, this.w, this.h);
    gl.uniform2f(u.uSize, s.width, s.height);
    gl.uniformMatrix3fv(u.uRot, false, rotation(s));
    gl.uniform3f(u.uPos, s.x, s.y, s.z || 0);
    gl.uniform1f(u.uCurl, s.curl || 0); gl.uniform1f(u.uDir, s.dir || 0); gl.uniform1f(u.uCup, s.cup || 0);
    gl.uniform3f(u.uWave, ...(s.wave || [0, 0, 0]));
    gl.uniform4f(u.uCorner, ...(s.corner || [0, 0, 0, 0]));
    gl.uniform1i(u.uTex, 0); gl.uniform1i(u.uBack, 1); gl.uniform1i(u.uMark, 2);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.back);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.mark);
    gl.activeTexture(gl.TEXTURE0);
    if (s.shadow > 0.002) {
      gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
      gl.uniform1f(u.uShadow, 1); gl.uniform1f(u.uPad, PAD); gl.uniform1f(u.uAlpha, s.shadow * s.alpha);
      gl.uniform3f(u.uCast, 0.12, 0.34, (s.z || 0) - (s.height * 0.11));
      gl.bindTexture(gl.TEXTURE_2D, this.shadowTex[s.image]);
      gl.drawElements(gl.TRIANGLES, this.count, gl.UNSIGNED_SHORT, 0);
    }
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE);
    gl.uniform1f(u.uShadow, 0); gl.uniform1f(u.uPad, 1); gl.uniform1f(u.uAlpha, s.alpha);
    gl.uniform1f(u.uInk, s.ink || 0); gl.uniform3f(u.uInkColor, ...(s.inkColor || [0, 0, 0]));
    gl.uniform4f(u.uMarkBox, ...(s.markBox || [0, 0, 1, 0])); gl.uniform3f(u.uBackTint, ...(s.backTint || [0.6, 0.1, 0.1]));
    gl.bindTexture(gl.TEXTURE_2D, this.tex[s.image]);
    // y 轴朝下，所以正面在屏幕上是逆时针
    for (const side of [-1, 1]) {
      gl.cullFace(side > 0 ? gl.BACK : gl.FRONT); gl.uniform1f(u.uSide, side);
      gl.drawElements(gl.TRIANGLES, this.count, gl.UNSIGNED_SHORT, 0);
    }
  }

  end() {}

  // list 每 8 个数一颗：x y 大小 角度 种类 透明 暖色 0
  points(list, n) {
    if (!n) return;
    const gl = this.gl, { p, u } = this.dots;
    gl.useProgram(p); gl.bindVertexArray(this.pvao);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
    gl.uniform2f(u.uView, this.w, this.h); gl.uniform1f(u.uDpr, this.dpr);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.pbuf); gl.bufferData(gl.ARRAY_BUFFER, list.subarray(0, n * 8), gl.DYNAMIC_DRAW);
    gl.drawArrays(gl.POINTS, 0, n);
  }
}
