// Draw 3D splats with WebGL2. Projection and depth sorting run in JavaScript (the same
// project() the training uses); the GPU draws each blob as a quad, back to front, with
// premultiplied "over" blending. That gives exactly the front-to-back stacking of
// splat3d.mjs: C = Σ c_i α_i T_i + T_end · background.

import { project, S3, ALPHA_MIN, ALPHA_MAX, render } from './splat3d.mjs';

const VS = `#version 300 es
in vec2 corner;
in vec2 centre; in vec3 conic; in float radius; in vec4 colour;
uniform vec2 size;
out vec2 d; out vec3 k; out vec4 c;
void main() {
  d = corner * radius;
  vec2 px = centre + d;
  k = conic; c = colour;
  gl_Position = vec4(px.x / size.x * 2.0 - 1.0, 1.0 - px.y / size.y * 2.0, 0.0, 1.0);
}`;

const FS = `#version 300 es
precision highp float;
in vec2 d; in vec3 k; in vec4 c;
uniform int outlines;
out vec4 frag;
void main() {
  float q = k.x * d.x * d.x + 2.0 * k.y * d.x * d.y + k.z * d.y * d.y;
  float alpha = min(${ALPHA_MAX.toFixed(2)}, c.a * exp(-0.5 * q));
  if (outlines == 1) {
    float s = sqrt(q);
    float ring = 1.0 - smoothstep(0.0, 1.5 * fwidth(s), abs(s - 1.0));
    alpha = max(alpha * 0.25, ring * 0.55);
    if (alpha < ${ALPHA_MIN.toFixed(6)}) discard;
    vec3 col = mix(c.rgb, vec3(0.125, 0.129, 0.118), ring);
    frag = vec4(col * alpha, alpha);
    return;
  }
  if (alpha < ${ALPHA_MIN.toFixed(6)}) discard;
  frag = vec4(c.rgb * alpha, alpha);
}`;

function compile(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
  return s;
}

/** A drawer for one canvas. Falls back to the CPU renderer when WebGL2 is missing. */
export function createDrawer(canvas, bg) {
  const gl = canvas.getContext('webgl2', { premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true });
  if (!gl) return cpuDrawer(canvas, bg);
  const prog = gl.createProgram();
  gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VS));
  gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return cpuDrawer(canvas, bg);
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = (n) => gl.getAttribLocation(prog, n);
  gl.enableVertexAttribArray(loc('corner'));
  gl.vertexAttribPointer(loc('corner'), 2, gl.FLOAT, false, 0, 0);
  const inst = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, inst);
  const STRIDE = 10 * 4; // centre 2, conic 3, radius 1, colour 4
  for (const [name, size, off] of [['centre', 2, 0], ['conic', 3, 2], ['radius', 1, 5], ['colour', 4, 6]]) {
    gl.enableVertexAttribArray(loc(name));
    gl.vertexAttribPointer(loc(name), size, gl.FLOAT, false, STRIDE, off * 4);
    gl.vertexAttribDivisor(loc(name), 1);
  }
  const uSize = gl.getUniformLocation(prog, 'size');
  const uOutlines = gl.getUniformLocation(prog, 'outlines');
  let data = new Float32Array(0);

  return {
    kind: 'webgl2',
    draw(p, n, cam, { outlines = false } = {}) {
      const pr = project(p, n, cam);
      const order = pr.order;
      if (data.length < order.length * 10) data = new Float32Array(order.length * 10);
      // back to front for "over" blending
      for (let j = 0; j < order.length; j++) {
        const i = order[order.length - 1 - j], o = j * 10, s = i * S3;
        data[o] = pr.u[i]; data[o + 1] = pr.v[i];
        data[o + 2] = pr.ka[i]; data[o + 3] = pr.kb[i]; data[o + 4] = pr.kc[i];
        data[o + 5] = pr.rad[i];
        data[o + 6] = p[s + 10]; data[o + 7] = p[s + 11]; data[o + 8] = p[s + 12];
        data[o + 9] = 1 / (1 + Math.exp(-p[s + 9]));
      }
      gl.viewport(0, 0, cam.w, cam.h);
      gl.clearColor(bg[0], bg[1], bg[2], 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(prog);
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, inst);
      gl.bufferData(gl.ARRAY_BUFFER, data.subarray(0, order.length * 10), gl.DYNAMIC_DRAW);
      gl.uniform2f(uSize, cam.w, cam.h);
      gl.uniform1i(uOutlines, outlines ? 1 : 0);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, order.length);
    },
  };
}

function cpuDrawer(canvas, bg) {
  const ctx = canvas.getContext('2d');
  return {
    kind: 'cpu',
    draw(p, n, cam, { outlines = false } = {}) {
      const { color } = render(p, n, cam, bg, { opacity: outlines ? 0.25 : 1 });
      const rgba = new Uint8ClampedArray(cam.w * cam.h * 4);
      for (let k = 0; k < cam.w * cam.h; k++) {
        rgba[k * 4] = color[k * 3] * 255 + 0.5; rgba[k * 4 + 1] = color[k * 3 + 1] * 255 + 0.5;
        rgba[k * 4 + 2] = color[k * 3 + 2] * 255 + 0.5; rgba[k * 4 + 3] = 255;
      }
      ctx.putImageData(new ImageData(rgba, cam.w, cam.h), 0, 0);
      if (!outlines) return;
      // One-standard-deviation ellipse of each projected blob, from its screen conic.
      const pr = project(p, n, cam);
      ctx.save();
      ctx.strokeStyle = 'rgba(32,33,30,.5)';
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      for (const i of pr.order) {
        const a = pr.ka[i], b = pr.kb[i], c = pr.kc[i];
        const det = a * c - b * b, A = c / det, B = -b / det, C = a / det; // back to covariance
        const mid = (A + C) / 2, root = Math.sqrt(Math.max(0, mid * mid - (A * C - B * B)));
        const l1 = mid + root, l2 = Math.max(0, mid - root);
        const angle = Math.abs(B) > 1e-12 ? Math.atan2(l1 - A, B) : (A >= C ? 0 : Math.PI / 2);
        ctx.moveTo(pr.u[i] + Math.sqrt(l1) * Math.cos(angle), pr.v[i] + Math.sqrt(l1) * Math.sin(angle));
        ctx.ellipse(pr.u[i], pr.v[i], Math.sqrt(l1), Math.sqrt(l2), angle, 0, Math.PI * 2);
      }
      ctx.stroke();
      ctx.restore();
    },
  };
}
