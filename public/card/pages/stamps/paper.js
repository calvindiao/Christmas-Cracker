// Paper that bends: uses WebGL to draw a stamp that really curls, unfolds and catches the light.
// Coordinates are CSS pixels, the origin is the centre of the picture, x points right, y down, z towards the viewer.

import { VIEW, mix, smooth } from './flight.js';

const BEND = `
uniform vec2 uSize;      // Width and height of the stamp
uniform mat3 uRot;
uniform vec3 uPos;
uniform float uCurl;     // Curl: how many radians the left and right side bend
uniform float uDir;      // Direction of the curl
uniform float uCup;      // A slight cup in the other direction
uniform vec3 uWave;      // Ripples from the wind: height, density, phase
uniform vec4 uCorner;    // How far the four corners lift: top left, top right, bottom left, bottom right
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
uniform float uShadow;   // 0 draws the paper, 1 draws the shadow
uniform vec3 uCast;      // Direction and depth of the shadow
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
uniform float uSide, uAlpha, uShadow, uInk, uCurl, uFringe;
uniform vec3 uInkColor;
uniform vec4 uMarkBox;   // Centre, width and angle of the postmark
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
    float a = texture(uTex, vUV).a;
    vec3 col = texture(uBack, vec2(1.0 - vUV.x, vUV.y)).rgb;
    c = vec4(col * a, a);
  }
  // Solid parts first, then the translucent fringe, so edges do not hide the paper behind and leave black lines
  if (uFringe > 0.5 ? (c.a >= 0.5 || c.a < 0.02) : c.a < 0.5) discard;
  vec3 N = normalize(vN) * uSide;
  vec3 L = normalize(vec3(-0.42, -0.62, 0.95));
  vec3 V = normalize(vec3(0.0, 0.0, ${VIEW}.0) - vP);
  float base = L.z;
  float lit = dot(N, L) / base;                // Exactly 1 when flat, so the colours of the picture stay unchanged
  vec3 cool = vec3(0.49, 0.47, 0.62), warm = vec3(1.0);
  vec3 shade = mix(cool, warm, smoothstep(-0.55, 1.0, lit));
  shade += vec3(0.05, 0.045, 0.035) * smoothstep(1.0, 1.25, lit);
  // When curled, the hollow inside is darker
  float hollow = clamp(abs(uCurl) * 0.32, 0.0, 0.5) * (1.0 - smoothstep(0.0, 0.62, length(vS)));
  shade *= 1.0 - hollow * (uSide > 0.0 ? 0.55 : 0.15);
  vec3 H = normalize(L + V);
  float sp = pow(max(dot(N, H), 0.0), 38.0);
  vec3 col = c.rgb * shade + vec3(1.0, 0.95, 0.84) * sp * 0.10 * c.a * smoothstep(0.02, 0.5, abs(uCurl));
  o = vec4(min(col, vec3(c.a)), c.a) * uAlpha;
}`;

const PVS = `#version 300 es
precision highp float;
in vec4 aA;  // x y size angle
in vec2 aB;  // kind alpha
uniform vec2 uView; uniform float uDpr;
out float vR, vK, vA;
void main(){
  gl_Position = vec4(aA.x / (uView.x * 0.5), -aA.y / (uView.y * 0.5), 0.0, 1.0);
  gl_PointSize = aA.z * uDpr;
  vR = aA.w; vK = aB.x; vA = aB.y;
}`;
const PFS = `#version 300 es
precision highp float;
in float vR, vK, vA;
uniform sampler2D uDot;   // Left half is a sparkle, right half a snowflake
out vec4 o;
void main(){
  vec2 p = gl_PointCoord - 0.5;
  float c = cos(vR), s = sin(vR); p = mat2(c, -s, s, c) * p;
  if (max(abs(p.x), abs(p.y)) > 0.5) discard;
  o = texture(uDot, vec2((p.x + 0.5 + vK) * 0.5, p.y + 0.5)) * vA;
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

// Order of rotation: turn in its own plane (spin), flip over (yaw), lean back and forth (pitch), then sway sideways (roll)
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

// Postmark of the Christmas post office. Only its alpha is used, the colour comes from each stamp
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
  g.font = '700 34px Georgia, "Times New Roman", serif';
  arc(text.top, 115, 0, 0.27); arc(text.bottom, 115, Math.PI, 0.27, true);
  g.font = '700 62px Georgia, "Times New Roman", serif'; g.fillText(text.day, 0, -20);
  g.font = '700 33px Georgia, "Times New Roman", serif'; g.fillText(text.date, 0, 34);
  g.lineWidth = 7;
  for (let i = 0; i < 5; i++) {
    g.beginPath();
    for (let x = 0; x <= 300; x += 6) { const y = -84 + i * 42 + Math.sin(x / 24) * 9; x ? g.lineTo(150 + x, y) : g.moveTo(150 + x, y); }
    g.stroke();
  }
  // Uneven printing makes it look real: rough edges, thick ink in places, gaps in others
  const im = g.getImageData(0, 0, 640, 320), d = im.data, ink = new Uint8Array(640 * 320);
  for (let i = 0; i < ink.length; i++) ink[i] = d[i * 4 + 3];
  const hash = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); };
  const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = smooth(x - i), v = smooth(y - j); return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v); };
  for (let y = 0; y < 320; y++) for (let x = 0; x < 640; x++) {
    const sx = Math.round(x + (noise(x / 5, y / 5) - 0.5) * 3), sy = Math.round(y + (noise(x / 5 + 90, y / 5) - 0.5) * 3);
    const a = sx < 0 || sy < 0 || sx > 639 || sy > 319 ? 0 : ink[sy * 640 + sx];
    const lack = noise(x / 2.2, y / 2.2) * 0.55 + noise(x / 60 + 7, y / 60) * 0.75;
    d[(y * 640 + x) * 4 + 3] = a * (1 - 0.75 * smooth((lack - 0.86) / 0.2));
  }
  g.putImageData(im, 0, 0);
  return c;
}

const PAD = 1.42;
function drawShadow(img) {
  const w = 180, h = 240, c = canvas2d(w, h), g = c.getContext('2d');
  // Avoids ctx.filter (missing on older iPhones). Shrinking and layering a few times gives a soft blur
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
    this.canvas = canvas; this.markText = markText; this.images = []; this.backs = [];
    const gl = this.gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'low-power' });
    if (!gl) throw new Error('webgl2');
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; });
    canvas.addEventListener('webglcontextrestored', () => { this.lost = false; this.init(); this.images.forEach((im, i) => im && this.setImage(i, im)); this.backs.forEach((im, i) => im && this.setBack(i, im)); if (this.dotImages) this.setDots(this.dotImages); this.resize(this.w, this.h, this.dpr); });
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
    gl.enableVertexAttribArray(a1); gl.vertexAttribPointer(a1, 4, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(a2); gl.vertexAttribPointer(a2, 2, gl.FLOAT, false, 24, 16);
    gl.bindVertexArray(null);
    this.tex = []; this.shadowTex = [];
    this.backTex = [];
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

  setBack(i, img) { this.backs[i] = img; this.backTex[i] = this.texture(img); }

  /** Sparkles and snowflakes share one picture, with a transparent margin around each cell */
  setDots(list) {
    const c = canvas2d(256, 128), g = c.getContext('2d');
    list.forEach((im, i) => { const k = 120 / Math.max(im.width, im.height), w = im.width * k, h = im.height * k; g.drawImage(im, i * 128 + 64 - w / 2, 64 - h / 2, w, h); });
    this.dotImages = list; this.dotTex = this.texture(c);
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

  // s: { image, width, height, x, y, z, curl, dir, cup, wave, corner, alpha, shadow, ink, ... }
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
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.backTex[s.back]);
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
    gl.uniform4f(u.uMarkBox, ...(s.markBox || [0, 0, 1, 0]));
    gl.bindTexture(gl.TEXTURE_2D, this.tex[s.image]);
    // The y axis points down, so the front runs counter-clockwise on screen
    for (const fringe of [0, 1]) {
      gl.depthMask(!fringe); gl.uniform1f(u.uFringe, fringe);
      for (const side of [-1, 1]) {
        gl.cullFace(side > 0 ? gl.BACK : gl.FRONT); gl.uniform1f(u.uSide, side);
        gl.drawElements(gl.TRIANGLES, this.count, gl.UNSIGNED_SHORT, 0);
      }
    }
    gl.depthMask(true);
  }

  end() {}

  // list has 6 numbers per item: x y size angle kind (0 sparkle, 1 snowflake) alpha
  points(list, n) {
    if (!n || !this.dotTex) return;
    const gl = this.gl, { p, u } = this.dots;
    gl.useProgram(p); gl.bindVertexArray(this.pvao);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
    gl.uniform2f(u.uView, this.w, this.h); gl.uniform1f(u.uDpr, this.dpr);
    gl.uniform1i(u.uDot, 0); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.dotTex);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.pbuf); gl.bufferData(gl.ARRAY_BUFFER, list.subarray(0, n * 6), gl.DYNAMIC_DRAW);
    gl.drawArrays(gl.POINTS, 0, n);
  }
}
