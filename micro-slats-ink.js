// 《與脈》水墨風 MicroSlats（改編自 React Bits MicroSlats，純 WebGL2 零外部依賴版）
// 特色：Navier-Stokes 真實流體互動＋多層山嵐波浪＋宣紙透明底＋細密水墨筆觸＋五脈墨色切換重展

(function (global) {
  "use strict";

  const FLUID_SIZE = 96;
  const PRESSURE_STEPS = 16;
  const SPLAT_FORCE = 6900;
  const SPLASH_JETS = 3;
  const PIXEL_BUDGET = 3.6e6;

  const clamp = (v, min, max) => Math.min(Math.max(v, min), max);

  function parseColor(value, fallback) {
    try {
      const ctx = document.createElement("canvas").getContext("2d");
      if (!ctx) return fallback;
      ctx.fillStyle = "#000000";
      ctx.fillStyle = value;
      const resolved = ctx.fillStyle;
      if (resolved.startsWith("#")) {
        const n = parseInt(resolved.slice(1), 16);
        return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255, 1];
      }
      const parts = resolved.match(/[\d.]+/g);
      if (!parts || parts.length < 3) return fallback;
      return [
        Number(parts[0]) / 255,
        Number(parts[1]) / 255,
        Number(parts[2]) / 255,
        parts[3] !== undefined ? Number(parts[3]) : 1
      ];
    } catch {
      return fallback;
    }
  }

  // ==================== GLSL ES 3.00 Shaders ====================
  const passVertex = `#version 300 es
in vec2 position;
void main() {
  gl_Position = vec4(position, 0.0, 1.0);
}`;

  const fluidVertex = `#version 300 es
in vec2 position;
uniform vec2 uTexel;
out vec2 vUv;
out vec2 vL;
out vec2 vR;
out vec2 vT;
out vec2 vB;
void main() {
  vUv = position * 0.5 + 0.5;
  vL = vUv - vec2(uTexel.x, 0.0);
  vR = vUv + vec2(uTexel.x, 0.0);
  vT = vUv + vec2(0.0, uTexel.y);
  vB = vUv - vec2(0.0, uTexel.y);
  gl_Position = vec4(position, 0.0, 1.0);
}`;

  const fluidHead = `#version 300 es
precision highp float;
in vec2 vUv;
in vec2 vL;
in vec2 vR;
in vec2 vT;
in vec2 vB;
out vec4 fragColor;
`;

  const splatFragment = `${fluidHead}
uniform sampler2D uTarget;
uniform float uAspect;
uniform vec2 uPoint;
uniform vec3 uValue;
uniform float uRadius;
void main() {
  vec2 offset = vUv - uPoint;
  offset.x *= uAspect;
  float falloff = exp(-dot(offset, offset) / uRadius);
  fragColor = vec4(texture(uTarget, vUv).xyz + uValue * falloff, 1.0);
}`;

  const curlFragment = `${fluidHead}
uniform sampler2D uVelocity;
void main() {
  float left = texture(uVelocity, vL).y;
  float right = texture(uVelocity, vR).y;
  float top = texture(uVelocity, vT).x;
  float bottom = texture(uVelocity, vB).x;
  fragColor = vec4(0.5 * (right - left - top + bottom), 0.0, 0.0, 1.0);
}`;

  const vorticityFragment = `${fluidHead}
uniform sampler2D uVelocity;
uniform sampler2D uCurl;
uniform float uSwirl;
uniform float uDt;
void main() {
  float left = texture(uCurl, vL).x;
  float right = texture(uCurl, vR).x;
  float top = texture(uCurl, vT).x;
  float bottom = texture(uCurl, vB).x;
  float middle = texture(uCurl, vUv).x;
  vec2 force = 0.5 * vec2(abs(top) - abs(bottom), abs(right) - abs(left));
  force = force / (length(force) + 0.0001) * uSwirl * middle;
  force.y = -force.y;
  vec2 velocity = texture(uVelocity, vUv).xy + force * uDt;
  fragColor = vec4(clamp(velocity, -1000.0, 1000.0), 0.0, 1.0);
}`;

  const divergenceFragment = `${fluidHead}
uniform sampler2D uVelocity;
void main() {
  vec2 middle = texture(uVelocity, vUv).xy;
  float left = vL.x < 0.0 ? -middle.x : texture(uVelocity, vL).x;
  float right = vR.x > 1.0 ? -middle.x : texture(uVelocity, vR).x;
  float top = vT.y > 1.0 ? -middle.y : texture(uVelocity, vT).y;
  float bottom = vB.y < 0.0 ? -middle.y : texture(uVelocity, vB).y;
  fragColor = vec4(0.5 * (right - left + top - bottom), 0.0, 0.0, 1.0);
}`;

  const pressureFragment = `${fluidHead}
uniform sampler2D uPressure;
uniform sampler2D uDivergence;
void main() {
  float left = texture(uPressure, vL).x;
  float right = texture(uPressure, vR).x;
  float top = texture(uPressure, vT).x;
  float bottom = texture(uPressure, vB).x;
  float divergence = texture(uDivergence, vUv).x;
  fragColor = vec4((left + right + top + bottom - divergence) * 0.25, 0.0, 0.0, 1.0);
}`;

  const projectFragment = `${fluidHead}
uniform sampler2D uPressure;
uniform sampler2D uVelocity;
void main() {
  float left = texture(uPressure, vL).x;
  float right = texture(uPressure, vR).x;
  float top = texture(uPressure, vT).x;
  float bottom = texture(uPressure, vB).x;
  vec2 velocity = texture(uVelocity, vUv).xy - vec2(right - left, top - bottom);
  fragColor = vec4(velocity, 0.0, 1.0);
}`;

  const advectFragment = `${fluidHead}
uniform sampler2D uVelocity;
uniform sampler2D uSource;
uniform vec2 uTexel;
uniform float uDt;
uniform float uFade;
void main() {
  vec2 from = vUv - uDt * texture(uVelocity, vUv).xy * uTexel;
  fragColor = texture(uSource, from) / (1.0 + uFade * uDt);
}`;

  const scaleFragment = `${fluidHead}
uniform sampler2D uSource;
uniform float uValue;
void main() {
  fragColor = texture(uSource, vUv) * uValue;
}`;

  // 水墨波場著色器：保留 MicroSlats 透視與流體，強化上淡下濃山嵐留白與墨韻層次
  const fieldFragment = `#version 300 es
precision highp float;
uniform vec2 uSize;
uniform vec4 uGrid;
uniform vec2 uOrigin;
uniform vec2 uSlat;
uniform float uTime;
uniform float uScale;
uniform float uDirection;
uniform float uChop;
uniform float uStretch;
uniform float uGlint;
uniform float uContrast;
uniform float uPerspective;
uniform float uFog;
uniform float uIntro;
uniform sampler2D tVelocity;
uniform sampler2D tInk;
uniform vec2 uFluidTexel;
uniform float uFluid;
uniform float uInk;
uniform float uLean;
out vec4 fragColor;

const float TURN[4] = float[4](0.0, -0.95, 0.78, 1.62);
const float LENGTH[4] = float[4](2.6, 1.7, 1.12, 0.76);
const float HEIGHT[4] = float[4](1.0, 0.75, 0.5, 0.3);
const float SHIFT[4] = float[4](0.0, 2.3, 4.1, 1.1);

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

void main() {
  vec2 cell = floor(gl_FragCoord.xy);
  float row = uGrid.y - 1.0 - cell.y;
  vec2 center = uOrigin + vec2(cell.x, row) * uGrid.zw + uSlat * 0.5;
  float v = clamp(center.y / uSize.y, 0.0, 1.0);

  vec2 flow = vec2(0.0);
  float ink = 0.0;
  if (uFluid > 0.5) {
    vec2 fluidUv = clamp(vec2(center.x / uSize.x, 1.0 - center.y / uSize.y), 0.0, 1.0);
    flow = texture(tVelocity, fluidUv).xy * uFluidTexel * uSize;
    ink = texture(tInk, fluidUv).x;
  }

  float horizon = mix(8.0, 0.5, uPerspective);
  float depth = (1.0 + horizon) / (v + horizon);
  vec2 world = vec2((center.x - uSize.x * 0.5) / uSize.y * depth, (depth - 1.0) * horizon * 2.2);
  world -= flow * 0.00022 * depth;
  world /= max(uScale, 0.05);

  float meander = 0.55 * sin(dot(world, vec2(0.23, 0.41)) * 0.9 + uTime * 0.13)
    + 0.3 * sin(dot(world, vec2(-0.37, 0.19)) * 1.4 - uTime * 0.09);

  float steep = uChop * 0.45;
  float height = 0.0;
  float total = 0.0;
  for (int i = 0; i < 4; i++) {
    float angle = uDirection + TURN[i];
    vec2 heading = vec2(cos(angle), sin(angle));
    float k = 6.2831853 / LENGTH[i];
    float omega = sqrt(9.81 * k) * 0.35;
    float theta = k * dot(world, heading) - omega * uTime + SHIFT[i] + meander * (0.6 + 0.3 * float(i));
    height += HEIGHT[i] * (cos(theta) + steep * cos(2.0 * theta));
    total += HEIGHT[i] * (1.0 + steep);
  }
  float level = clamp(0.5 + 0.5 * height / (total * 0.85), 0.0, 1.0);
  float crest = smoothstep(0.55, 1.0, level);
  float glint = crest * crest * uGlint;

  // 上淡下濃的山嵐墨韻：上方自然淡出留白，讓直書浮水印與印章清透
  float topBreath = smoothstep(0.06, 0.48, v);
  float haze = mix(1.0, 1.0 - uFog, pow(1.0 - v, 1.35)) * (0.24 + 0.76 * topBreath);

  // 微幅手繪筆觸濃淡差異
  float brushJitter = 0.86 + 0.24 * hash21(vec2(cell.x, row));
  float light = (pow(level, uContrast) + glint * 0.65) * haze * brushJitter;
  float glow = 1.0 - exp(-max(ink, 0.0) * uInk * 1.75);
  light = 1.0 - (1.0 - clamp(light, 0.0, 1.0)) * (1.0 - glow * 0.88);

  // 切換角色時由遠山往近景重展的水墨波浪進場
  float front = uIntro * 1.35;
  float reveal = 1.0 - smoothstep(front - 0.38, front, v);
  float sweep = exp(-pow((v - front + 0.2) / 0.08, 2.0)) * (1.0 - uIntro);
  light = (light + sweep * 0.6) * reveal;

  float span = mix(1.0 - uStretch, 1.0, level) + glow * 0.35;
  span = clamp(span * (0.88 + 0.22 * brushJitter), 0.1, 1.0) * mix(0.08, 1.0, reveal);
  float tint = clamp(max(glint * 1.35, glow * 1.05) + sweep * 0.8, 0.0, 1.0);
  float lean = clamp(flow.x / 1100.0, -1.0, 1.0) * uLean * reveal;

  fragColor = vec4(clamp(light, 0.0, 1.0), span, tint, 0.5 + 0.5 * lean);
}`;

  // 無網格連續宣紙水墨流體著色器（墨分五色：FBM 水墨雲煙＋Navier-Stokes 即時撥墨渦流＋點擊潑墨）
  const inkWashFragment = `#version 300 es
precision highp float;
uniform vec2 uSize;
uniform float uDpr;
uniform float uTime;
uniform float uIntro;
uniform sampler2D tVelocity;
uniform sampler2D tInk;
uniform float uFluid;
uniform float uInkStrength;
uniform vec3 uColor;
uniform vec3 uGlintColor;
uniform float uInkOpacity;
out vec4 fragColor;

float hash(vec2 p) {
  p = fract(p * vec2(127.1, 311.7));
  p += dot(p, p + 34.5);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = rot * p * 2.02 + vec2(17.3, 9.2);
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 uv = gl_FragCoord.xy / (uSize * uDpr);
  // uv.y = 0 在底部，1 在頂部
  float aspect = uSize.x / max(uSize.y, 1.0);
  vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.5);

  vec2 vel = vec2(0.0);
  float cursorInk = 0.0;
  if (uFluid > 0.5) {
    vel = texture(tVelocity, uv).xy;
    cursorInk = max(texture(tInk, uv).x, 0.0);
  }

  // 流體速度場扭曲水墨紋理，產生真實撥墨渦流
  vec2 warp = p * 2.35 - vel * 0.0018;
  float q = fbm(warp + vec2(uTime * 0.14, -uTime * 0.08));
  float r = fbm(warp + 1.6 * vec2(q, q * 0.7) + vec2(-uTime * 0.1, uTime * 0.12));

  // 山嵐層次：中下方濃潤托起角色，上方與邊緣自然留白
  float bottomRich = smoothstep(0.95, 0.18, uv.y);
  float radialSoft = 1.0 - smoothstep(0.28, 0.88, length(vec2(p.x * 0.85, (uv.y - 0.36) * 1.05)));
  float ambientWash = smoothstep(0.32, 0.86, r) * (0.28 + 0.72 * bottomRich) * (0.45 + 0.55 * radialSoft);

  // 滑鼠撥墨與點擊潑墨：在宣紙上暈開濃淡墨跡與青金水光
  float fluidInk = 1.0 - exp(-cursorInk * uInkStrength * 2.1);
  float inkEdge = fbm(p * 7.5 - vel * 0.003 + uTime * 0.06);
  float organicFluid = fluidInk * (0.72 + 0.45 * inkEdge);

  // 切換角色時由遠而近的暈染展開
  float front = uIntro * 1.4;
  float reveal = smoothstep(1.0 - front, 1.35 - front, 1.0 - uv.y);

  // 總墨量
  float density = clamp((ambientWash * 0.55 + organicFluid * 0.92) * reveal, 0.0, 1.0);

  // 墨分五色：淡處偏青碧水光，濃處沉入山脈主墨色，最濃邊緣帶微光
  float coreMix = smoothstep(0.18, 0.78, density);
  float shimmer = smoothstep(0.35, 0.92, organicFluid) * (0.45 + 0.55 * inkEdge);
  vec3 col = mix(uGlintColor, uColor, coreMix);
  col = mix(col, uGlintColor * 1.15, shimmer * 0.42);

  float alpha = clamp(density * uInkOpacity, 0.0, 0.86);
  fragColor = vec4(col * alpha, alpha);
}`;

  // ==================== 輕量 WebGL2 工具函式 ====================
  function compileShader(gl, type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.warn("InkMicroSlats shader error:", gl.getShaderInfoLog(shader));
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  function createProgram(gl, vertSrc, fragSrc, uniformNames) {
    const vs = compileShader(gl, gl.VERTEX_SHADER, vertSrc);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, fragSrc);
    if (!vs || !fs) return null;
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.warn("InkMicroSlats link error:", gl.getProgramInfoLog(prog));
      gl.deleteProgram(prog);
      return null;
    }
    const uniforms = {};
    uniformNames.forEach((name) => {
      uniforms[name] = gl.getUniformLocation(prog, name);
    });
    return { program: prog, uniforms };
  }

  function createTarget(gl, w, h, isFloat) {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, isFloat ? gl.LINEAR : gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, isFloat ? gl.LINEAR : gl.NEAREST);
    if (isFloat) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    } else {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    }

    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { width: w, height: h, texture: tex, buffer: fbo };
  }

  function disposeTarget(gl, target) {
    if (!target) return;
    gl.deleteFramebuffer(target.buffer);
    gl.deleteTexture(target.texture);
  }

  function createInkMicroSlats(container, initialOpts = {}) {
    if (!container) return null;

    const canvas = document.createElement("canvas");
    canvas.className = "ink-slats-canvas";
    canvas.setAttribute("aria-hidden", "true");
    container.insertBefore(canvas, container.firstChild);

    const gl = canvas.getContext("webgl2", {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      depth: false,
      preserveDrawingBuffer: false
    });
    if (!gl) {
      canvas.remove();
      return null;
    }

    const floatExt = gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float");
    const floatTargets = !!floatExt;

    // 全螢幕三角形幾何體
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    // 建立著色器程式（連續宣紙水墨流體）
    const inkWashProg = createProgram(gl, passVertex, inkWashFragment, [
      "uSize", "uDpr", "uTime", "uIntro", "tVelocity", "tInk",
      "uFluid", "uInkStrength", "uColor", "uGlintColor", "uInkOpacity"
    ]);
    const splatProg = createProgram(gl, fluidVertex, splatFragment, [
      "uTexel", "uTarget", "uAspect", "uPoint", "uValue", "uRadius"
    ]);
    const curlProg = createProgram(gl, fluidVertex, curlFragment, ["uTexel", "uVelocity"]);
    const vorticityProg = createProgram(gl, fluidVertex, vorticityFragment, [
      "uTexel", "uVelocity", "uCurl", "uSwirl", "uDt"
    ]);
    const divergenceProg = createProgram(gl, fluidVertex, divergenceFragment, ["uTexel", "uVelocity"]);
    const pressureProg = createProgram(gl, fluidVertex, pressureFragment, [
      "uTexel", "uPressure", "uDivergence"
    ]);
    const projectProg = createProgram(gl, fluidVertex, projectFragment, [
      "uTexel", "uPressure", "uVelocity"
    ]);
    const advectProg = createProgram(gl, fluidVertex, advectFragment, [
      "uTexel", "uVelocity", "uSource", "uDt", "uFade"
    ]);
    const scaleProg = createProgram(gl, fluidVertex, scaleFragment, ["uTexel", "uSource", "uValue"]);

    if (!inkWashProg) {
      canvas.remove();
      return null;
    }

    // 1x1 空白貼圖
    const blankTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, blankTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]));

    const state = {
      color: parseColor(initialOpts.color || "#24423F", [0.14, 0.26, 0.25, 1]),
      glintColor: parseColor(initialOpts.glintColor || "#5C9B94", [0.36, 0.61, 0.58, 1]),
      targetColor: parseColor(initialOpts.color || "#24423F", [0.14, 0.26, 0.25, 1]),
      targetGlint: parseColor(initialOpts.glintColor || "#5C9B94", [0.36, 0.61, 0.58, 1]),
      slatWidth: initialOpts.slatWidth ?? 5,
      slatHeight: initialOpts.slatHeight ?? 28,
      gap: initialOpts.gap ?? 3,
      roundness: initialOpts.roundness ?? 0.85,
      scale: initialOpts.scale ?? 1.45,
      speed: initialOpts.speed ?? 0.45,
      direction: initialOpts.direction ?? 255,
      chop: initialOpts.chop ?? 0.42,
      stretch: initialOpts.stretch ?? 0.22,
      glint: initialOpts.glint ?? 0.65,
      contrast: initialOpts.contrast ?? 1.15,
      perspective: initialOpts.perspective ?? 0.68,
      fog: initialOpts.fog ?? 0.78,
      interactive: initialOpts.interactive ?? true,
      cursorStrength: initialOpts.cursorStrength ?? 1.8,
      cursorSize: initialOpts.cursorSize ?? 58,
      swirl: initialOpts.swirl ?? 0.65,
      trail: initialOpts.trail ?? 2.0,
      lean: initialOpts.lean ?? 0.75,
      intro: initialOpts.intro ?? true,
      introDuration: initialOpts.introDuration ?? 1.4,
      inkOpacity: initialOpts.inkOpacity ?? 0.62
    };

    const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let width = 1;
    let height = 1;
    let dpr = 1;
    let fieldTarget = createTarget(gl, 1, 1, false);
    let fluid = null;
    let fluidTexel = [1, 1];
    let raf = 0;
    let last = performance.now();
    let time = 0;
    let introClock = state.intro && !reducedMotion ? 0 : 1;
    let visible = true;
    let activePage = true;
    let alive = true;
    let fluidUntil = 0;
    let fluidDirty = false;
    let splashTurn = 0;
    const splats = [];
    const pointer = { x: 0, y: 0, tracked: false };

    function bindTex(unit, tex) {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, tex);
    }

    function drawTo(target) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.buffer : null);
      gl.viewport(0, 0, target ? target.width : canvas.width, target ? target.height : canvas.height);
      gl.bindVertexArray(vao);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    function swapPair(w, h) {
      return {
        read: createTarget(gl, w, h, true),
        write: createTarget(gl, w, h, true),
        swap() {
          const tmp = this.read;
          this.read = this.write;
          this.write = tmp;
        }
      };
    }

    function disposeFluid() {
      if (!fluid) return;
      [fluid.velocity, fluid.ink, fluid.pressure].forEach((p) => {
        disposeTarget(gl, p.read);
        disposeTarget(gl, p.write);
      });
      disposeTarget(gl, fluid.divergence);
      disposeTarget(gl, fluid.curl);
      fluid = null;
    }

    function buildFluid() {
      if (!floatTargets) return;
      const aspect = width / height;
      const w = Math.max(8, Math.round(aspect >= 1 ? FLUID_SIZE * aspect : FLUID_SIZE));
      const h = Math.max(8, Math.round(aspect >= 1 ? FLUID_SIZE : FLUID_SIZE / aspect));
      if (fluid && fluid.width === w && fluid.height === h) return;
      disposeFluid();
      fluid = {
        width: w,
        height: h,
        velocity: swapPair(w, h),
        ink: swapPair(w, h),
        pressure: swapPair(w, h),
        divergence: createTarget(gl, w, h, true),
        curl: createTarget(gl, w, h, true)
      };
      fluidTexel = [1 / w, 1 / h];
    }

    function applyResize() {
      width = Math.max(1, container.clientWidth);
      height = Math.max(1, container.clientHeight);
      dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(PIXEL_BUDGET / (width * height)));
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      buildFluid();
    }

    function splat(pair, point, value, radius) {
      gl.useProgram(splatProg.program);
      gl.uniform2fv(splatProg.uniforms.uTexel, fluidTexel);
      bindTex(0, pair.read.texture);
      gl.uniform1i(splatProg.uniforms.uTarget, 0);
      gl.uniform1f(splatProg.uniforms.uAspect, width / height);
      gl.uniform2fv(splatProg.uniforms.uPoint, point);
      gl.uniform3fv(splatProg.uniforms.uValue, value);
      gl.uniform1f(splatProg.uniforms.uRadius, radius);
      drawTo(pair.write);
      pair.swap();
    }

    function stepFluid(f, dt) {
      if (state.swirl > 0) {
        gl.useProgram(curlProg.program);
        gl.uniform2fv(curlProg.uniforms.uTexel, fluidTexel);
        bindTex(0, f.velocity.read.texture);
        gl.uniform1i(curlProg.uniforms.uVelocity, 0);
        drawTo(f.curl);

        gl.useProgram(vorticityProg.program);
        gl.uniform2fv(vorticityProg.uniforms.uTexel, fluidTexel);
        bindTex(0, f.velocity.read.texture);
        gl.uniform1i(vorticityProg.uniforms.uVelocity, 0);
        bindTex(1, f.curl.texture);
        gl.uniform1i(vorticityProg.uniforms.uCurl, 1);
        gl.uniform1f(vorticityProg.uniforms.uSwirl, clamp(state.swirl, 0, 2) * 40);
        gl.uniform1f(vorticityProg.uniforms.uDt, dt);
        drawTo(f.velocity.write);
        f.velocity.swap();
      }

      gl.useProgram(divergenceProg.program);
      gl.uniform2fv(divergenceProg.uniforms.uTexel, fluidTexel);
      bindTex(0, f.velocity.read.texture);
      gl.uniform1i(divergenceProg.uniforms.uVelocity, 0);
      drawTo(f.divergence);

      gl.useProgram(scaleProg.program);
      gl.uniform2fv(scaleProg.uniforms.uTexel, fluidTexel);
      bindTex(0, f.pressure.read.texture);
      gl.uniform1i(scaleProg.uniforms.uSource, 0);
      gl.uniform1f(scaleProg.uniforms.uValue, 0.8);
      drawTo(f.pressure.write);
      f.pressure.swap();

      gl.useProgram(pressureProg.program);
      gl.uniform2fv(pressureProg.uniforms.uTexel, fluidTexel);
      bindTex(1, f.divergence.texture);
      gl.uniform1i(pressureProg.uniforms.uDivergence, 1);
      for (let i = 0; i < PRESSURE_STEPS; i++) {
        bindTex(0, f.pressure.read.texture);
        gl.uniform1i(pressureProg.uniforms.uPressure, 0);
        drawTo(f.pressure.write);
        f.pressure.swap();
      }

      gl.useProgram(projectProg.program);
      gl.uniform2fv(projectProg.uniforms.uTexel, fluidTexel);
      bindTex(0, f.pressure.read.texture);
      gl.uniform1i(projectProg.uniforms.uPressure, 0);
      bindTex(1, f.velocity.read.texture);
      gl.uniform1i(projectProg.uniforms.uVelocity, 1);
      drawTo(f.velocity.write);
      f.velocity.swap();

      const fade = 1 / clamp(state.trail, 0.1, 10);
      gl.useProgram(advectProg.program);
      gl.uniform2fv(advectProg.uniforms.uTexel, fluidTexel);
      gl.uniform1f(advectProg.uniforms.uDt, dt);
      bindTex(0, f.velocity.read.texture);
      gl.uniform1i(advectProg.uniforms.uVelocity, 0);
      bindTex(1, f.velocity.read.texture);
      gl.uniform1i(advectProg.uniforms.uSource, 1);
      gl.uniform1f(advectProg.uniforms.uFade, fade * 1.4);
      drawTo(f.velocity.write);
      f.velocity.swap();

      bindTex(0, f.velocity.read.texture);
      gl.uniform1i(advectProg.uniforms.uVelocity, 0);
      bindTex(1, f.ink.read.texture);
      gl.uniform1i(advectProg.uniforms.uSource, 1);
      gl.uniform1f(advectProg.uniforms.uFade, fade);
      drawTo(f.ink.write);
      f.ink.swap();
    }

    function clearFluid(f) {
      gl.useProgram(scaleProg.program);
      gl.uniform2fv(scaleProg.uniforms.uTexel, fluidTexel);
      gl.uniform1f(scaleProg.uniforms.uValue, 0);
      [f.velocity, f.ink, f.pressure].forEach((pair) => {
        bindTex(0, pair.read.texture);
        gl.uniform1i(scaleProg.uniforms.uSource, 0);
        drawTo(pair.write);
        pair.swap();
      });
    }

    function computeGrid() {
      const slatW = clamp(state.slatWidth, 2, 64);
      const slatH = clamp(state.slatHeight, 4, 240);
      const gapSize = clamp(state.gap, 1, 64);
      const pitchX = slatW + gapSize;
      const pitchY = slatH + gapSize;
      const cols = Math.min(1024, Math.ceil((width + gapSize) / pitchX) + 1);
      const rows = Math.min(1024, Math.ceil((height + gapSize) / pitchY) + 1);
      const originX = (width - (cols * pitchX - gapSize)) / 2;
      const originY = (height - (rows * pitchY - gapSize)) / 2;
      if (fieldTarget.width !== cols || fieldTarget.height !== rows) {
        disposeTarget(gl, fieldTarget);
        fieldTarget = createTarget(gl, cols, rows, false);
      }
      const tilt = Math.min(0.45, Math.asin(clamp((pitchX * 1.5 - slatW * 0.5) / (slatH * 0.5), 0, 1)));
      return { slatW, slatH, tilt, grid: [cols, rows, pitchX, pitchY], origin: [originX, originY] };
    }

    let resizePending = true;

    function frame(now) {
      raf = 0;
      if (!alive || !visible || !activePage) return;
      if (resizePending) {
        resizePending = false;
        applyResize();
      }
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;

      // 絲滑插值切換五脈墨色
      const lerpAmt = Math.min(1, dt * 6);
      for (let i = 0; i < 3; i++) {
        state.color[i] += (state.targetColor[i] - state.color[i]) * lerpAmt;
        state.glintColor[i] += (state.targetGlint[i] - state.glintColor[i]) * lerpAmt;
      }

      if (!reducedMotion) time += dt * state.speed;
      introClock = state.intro && !reducedMotion ? introClock + dt / Math.max(0.25, state.introDuration) : 1;
      const introLin = Math.min(introClock, 1);
      const introEase = introLin < 0.5 ? 4 * introLin * introLin * introLin : 1 - Math.pow(-2 * introLin + 2, 3) / 2;

      if (fluid && splats.length) {
        const radius = Math.pow(clamp(state.cursorSize, 4, 600) / height, 2) * 0.35;
        const aspect = width / height;
        for (const [u, v, du, dv, turn] of splats) {
          if (turn === null) {
            splat(fluid.velocity, [u, v], [du * SPLAT_FORCE, dv * SPLAT_FORCE, 0], radius);
            splat(fluid.ink, [u, v], [0.28, 0, 0], radius);
          } else {
            const jet = radius * 0.55;
            const reach = Math.sqrt(jet * 0.5) * 1.9;
            const push = SPLAT_FORCE * 0.08;
            for (let i = 0; i < SPLASH_JETS; i++) {
              const angle = turn + (i / SPLASH_JETS) * Math.PI * 2;
              const dx = Math.cos(angle);
              const dy = Math.sin(angle);
              const pt = [u + (dx * reach) / aspect, v + dy * reach];
              const spin = [(dx - dy) * Math.SQRT1_2 * push, (dy + dx) * Math.SQRT1_2 * push, 0];
              splat(fluid.velocity, pt, spin, jet);
              splat(fluid.ink, pt, [0.8, 0, 0], jet);
            }
            splat(fluid.ink, [u, v], [0.48, 0, 0], radius);
          }
        }
        splats.length = 0;
        fluidDirty = true;
      }

      const fluidActive = fluid !== null && now < fluidUntil;
      if (fluid) {
        if (fluidActive) {
          stepFluid(fluid, Math.min(Math.max(dt, 1 / 240), 1 / 30));
        } else if (fluidDirty) {
          clearFluid(fluid);
          fluidDirty = false;
        }
      }

      // 繪製無網格連續宣紙水墨流體
      gl.useProgram(inkWashProg.program);
      gl.uniform2f(inkWashProg.uniforms.uSize, width, height);
      gl.uniform1f(inkWashProg.uniforms.uDpr, dpr);
      gl.uniform1f(inkWashProg.uniforms.uTime, time);
      gl.uniform1f(inkWashProg.uniforms.uIntro, introEase);
      gl.uniform1f(inkWashProg.uniforms.uFluid, fluidActive ? 1 : 0);
      bindTex(0, fluid ? fluid.velocity.read.texture : blankTex);
      gl.uniform1i(inkWashProg.uniforms.tVelocity, 0);
      bindTex(1, fluid ? fluid.ink.read.texture : blankTex);
      gl.uniform1i(inkWashProg.uniforms.tInk, 1);
      gl.uniform1f(inkWashProg.uniforms.uInkStrength, state.cursorStrength);
      gl.uniform3f(inkWashProg.uniforms.uColor, state.color[0], state.color[1], state.color[2]);
      gl.uniform3f(inkWashProg.uniforms.uGlintColor, state.glintColor[0], state.glintColor[1], state.glintColor[2]);
      gl.uniform1f(inkWashProg.uniforms.uInkOpacity, state.inkOpacity);

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.bindVertexArray(vao);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      if (!reducedMotion || fluidActive || fluidDirty) {
        raf = requestAnimationFrame(frame);
      }
    }

    function start() {
      if (raf || !visible || !activePage || !alive) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }

    function locate(e) {
      const rect = container.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const w = Math.max(1, rect.width);
      const h = Math.max(1, rect.height);
      return { x, y, u: x / w, v: 1 - y / h, h, inside: x >= 0 && y >= 0 && x <= w && y <= h };
    }

    function queue(u, v, du, dv, turn) {
      if (splats.length > 32) splats.shift();
      splats.push([u, v, du, dv, turn]);
      fluidUntil = performance.now() + Math.max(1.5, state.trail * 5) * 1000;
      start();
    }

    function onPointerMove(e) {
      if (!fluid || !state.interactive || reducedMotion || !activePage) return;
      const spot = locate(e);
      if (!spot.inside) {
        pointer.tracked = false;
        return;
      }
      if (pointer.tracked && (spot.x !== pointer.x || spot.y !== pointer.y)) {
        queue(spot.u, spot.v, (spot.x - pointer.x) / spot.h, (spot.y - pointer.y) / spot.h, null);
      }
      pointer.x = spot.x;
      pointer.y = spot.y;
      pointer.tracked = true;
    }

    function onPointerDown(e) {
      if (!fluid || !state.interactive || reducedMotion || !activePage) return;
      const spot = locate(e);
      if (!spot.inside) return;
      splashTurn += 2.39996;
      queue(spot.u, spot.v, 0, 0, splashTurn);
    }

    function onPointerLeave() {
      pointer.tracked = false;
    }

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("blur", onPointerLeave);

    const ro = new ResizeObserver(() => {
      resizePending = true;
      start();
    });
    ro.observe(container);

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
    });
    io.observe(container);

    start();

    return {
      setTheme({ color, glintColor, replayIntro = true }) {
        if (color) state.targetColor = parseColor(color, state.targetColor);
        if (glintColor) state.targetGlint = parseColor(glintColor, state.targetGlint);
        if (replayIntro && !reducedMotion) {
          introClock = 0;
        }
        start();
      },
      setActive(isActive) {
        activePage = isActive;
        if (isActive) {
          visible = true;
          resizePending = true;
          start();
        } else if (raf) {
          cancelAnimationFrame(raf);
          raf = 0;
        }
      },
      destroy() {
        alive = false;
        cancelAnimationFrame(raf);
        ro.disconnect();
        io.disconnect();
        window.removeEventListener("pointermove", onPointerMove);
        window.removeEventListener("pointerdown", onPointerDown);
        window.removeEventListener("blur", onPointerLeave);
        disposeFluid();
        disposeTarget(gl, fieldTarget);
        if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
      }
    };
  }

  global.createInkMicroSlats = createInkMicroSlats;
})(window);
