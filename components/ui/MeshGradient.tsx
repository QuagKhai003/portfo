'use client';
import { useEffect, useRef } from 'react';

const ORBITS = [
  { home: [0.75, 0.20], amp: [0.28, 0.22], freq: [0.31, 0.23], phase: [0.10, 0.80] },
  { home: [0.20, 0.75], amp: [0.24, 0.28], freq: [0.27, 0.35], phase: [1.50, 2.10] },
  { home: [0.55, 0.55], amp: [0.30, 0.25], freq: [0.38, 0.29], phase: [3.00, 1.20] },
  { home: [0.80, 0.80], amp: [0.26, 0.28], freq: [0.29, 0.41], phase: [4.20, 3.50] },
  { home: [0.22, 0.22], amp: [0.28, 0.24], freq: [0.42, 0.33], phase: [5.10, 0.70] },
  { home: [0.60, 0.15], amp: [0.25, 0.30], freq: [0.36, 0.27], phase: [2.50, 4.50] },
  { home: [0.35, 0.85], amp: [0.30, 0.24], freq: [0.33, 0.38], phase: [1.30, 6.00] },
  { home: [0.88, 0.50], amp: [0.24, 0.28], freq: [0.40, 0.32], phase: [3.50, 2.20] },
];

// toFixed(5) guarantees a decimal point — GLSL ES 3.0 rejects bare integer literals in float expressions
const ff = (n: number) => n.toFixed(5);

const VERT = `#version 300 es
in vec2 a_pos;
void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }`;

function buildFrag(n: number): string {
  const colorUniforms = Array.from({ length: n }, (_, i) => `uniform vec3 u_c${i};`).join('\n');
  const sizeUniforms  = Array.from({ length: n }, (_, i) => `uniform float u_s${i};`).join('\n');

  const positions = ORBITS.slice(0, n).map((o, i) =>
    `  vec2 p${i} = vec2(${ff(o.home[0])} + ${ff(o.amp[0])} * sin(u_time * ${ff(o.freq[0])} + ${ff(o.phase[0])}),\n` +
    `               ${ff(o.home[1])} + ${ff(o.amp[1])} * cos(u_time * ${ff(o.freq[1])} + ${ff(o.phase[1])}));`
  ).join('\n');

  const gaussians = Array.from({ length: n }, (_, i) =>
    `  vec2 d${i} = (uv - p${i}) * vec2(aspect, 1.0);\n` +
    `  float g${i} = exp(-dot(d${i}, d${i}) / (u_s${i} * u_s${i}));`
  ).join('\n');

  const sum = Array.from({ length: n }, (_, i) => `u_c${i} * g${i}`).join(' + ');

  return `#version 300 es
precision highp float;

uniform float u_time;
uniform vec2 u_res;
${colorUniforms}
${sizeUniforms}

out vec4 fragColor;

// ACES filmic tonemapper — curves highlights softly, preserves hue/saturation at overlaps
vec3 aces(vec3 x) {
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_res;
  float aspect = u_res.x / u_res.y;

${positions}

${gaussians}

  // Accumulate — HDR values allowed, tonemapper handles the compression
  vec3 raw = ${sum};
  fragColor = vec4(aces(raw * 1.3), 1.0);
}`;
}

function hexToRgb(hex: string): [number, number, number] {
  const m = hex.replace('#', '').match(/.{2}/g)!;
  return [parseInt(m[0], 16) / 255, parseInt(m[1], 16) / 255, parseInt(m[2], 16) / 255];
}

function compile(gl: WebGL2RenderingContext, type: number, src: string): WebGLShader {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
    console.error('Shader compile error:', gl.getShaderInfoLog(s), '\n', src);
  return s;
}

const DEFAULT_NODE_SIZE = 0.65;

interface MeshGradientProps {
  colors?: string[];
  /** Per-node sizes (Gaussian sigma in UV space). Single number applies to all nodes. Default: 0.65 */
  sizes?: number | number[];
  speed?: number;
  className?: string;
}

const DEFAULT_COLORS = ['#1ddaae', '#db4b24', '#dbad24', '#ca393b'];

export default function MeshGradient({ colors = DEFAULT_COLORS, sizes, speed = 0.8, className = '' }: MeshGradientProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const speedRef = useRef(speed);
  const colorsRef = useRef(colors);
  const sizesRef  = useRef(sizes);
  useEffect(() => {
    speedRef.current = speed;
    colorsRef.current = colors;
    sizesRef.current = sizes;
  }, [speed, colors, sizes]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl2');
    if (!gl) { console.error('WebGL2 not supported'); return; }

    const count = Math.min(colorsRef.current.length, ORBITS.length);
    const fragSrc = buildFrag(count);

    const vs = compile(gl, gl.VERTEX_SHADER, VERT);
    const fs = compile(gl, gl.FRAGMENT_SHADER, fragSrc);
    const prog = gl.createProgram()!;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS))
      console.error('Program link error:', gl.getProgramInfoLog(prog));

    gl.useProgram(prog);

    // Full-screen triangle (covers clip space with 3 vertices)
    const buf = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const posLoc = gl.getAttribLocation(prog, 'a_pos');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const uTime = gl.getUniformLocation(prog, 'u_time');
    const uRes  = gl.getUniformLocation(prog, 'u_res');
    const colorLocs = Array.from({ length: count }, (_, i) =>
      gl.getUniformLocation(prog, `u_c${i}`)
    );
    const sizeLocs = Array.from({ length: count }, (_, i) =>
      gl.getUniformLocation(prog, `u_s${i}`)
    );

    const resize = () => {
      canvas.width  = window.innerWidth;
      canvas.height = window.innerHeight;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uRes, canvas.width, canvas.height);
    };
    window.addEventListener('resize', resize);
    resize();

    let rafId = 0;
    const draw = (t: number) => {
      rafId = requestAnimationFrame(draw);
      gl.uniform1f(uTime, t * 0.001 * speedRef.current);
      const palette = colorsRef.current;
      const sizesProp = sizesRef.current;
      for (let i = 0; i < count; i++) {
        const [r, g, b] = hexToRgb(palette[i] ?? DEFAULT_COLORS[i] ?? '#000000');
        gl.uniform3f(colorLocs[i], r, g, b);
        const sz = Array.isArray(sizesProp)
          ? (sizesProp[i] ?? DEFAULT_NODE_SIZE)
          : (sizesProp ?? DEFAULT_NODE_SIZE);
        gl.uniform1f(sizeLocs[i], sz);
      }
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    rafId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      gl.deleteProgram(prog);
      gl.deleteBuffer(buf);
    };
  }, [colors.length]);

  return (
    <canvas
      ref={canvasRef}
      className={`absolute inset-0 ${className}`}
      style={{ display: 'block', width: '100%', height: '100%' }}
    />
  );
}
