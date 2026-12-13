import { useEffect, useRef } from 'react';

// Slowly folding cloth, in the site's charcoal and orange.
// The shader is from the Silk component of Honest UI, run with plain WebGL so no library is needed.
const VERT = `#version 300 es
in vec2 position;
void main() { gl_Position = vec4(position, 0.0, 1.0); }`;

const FRAG = `#version 300 es
precision highp float;
uniform vec2 uResolution;
uniform float uTime;
out vec4 fragColor;

const vec3 BASE = vec3(0.095, 0.095, 0.108);
const vec3 WARM = vec3(0.135, 0.11, 0.11);
const vec3 SHEEN = vec3(1.0, 0.45, 0.20);

vec2 hash22(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx + p3.yz) * p3.zy) * 2.0 - 1.0;
}
float gnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float a = dot(hash22(i), f);
  float b = dot(hash22(i + vec2(1.0, 0.0)), f - vec2(1.0, 0.0));
  float c = dot(hash22(i + vec2(0.0, 1.0)), f - vec2(0.0, 1.0));
  float d = dot(hash22(i + vec2(1.0, 1.0)), f - vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
mat2 rot2(float a) { return mat2(cos(a), -sin(a), sin(a), cos(a)); }
vec3 toLinear(vec3 c) { return pow(c, vec3(2.2)); }

float cloth(vec2 p, float t) {
  float bend = gnoise(p * vec2(0.28, 0.4) + vec2(t * 0.04, -t * 0.03)) * 4.0;
  bend += gnoise(p * vec2(0.6, 0.7) + vec2(-t * 0.05, t * 0.04) + 7.3) * 1.2;
  return sin(p.y * 2.4 + bend + t * 0.2) * 0.5 + sin(p.y * 1.3 - p.x * 0.35 + bend * 0.7 - t * 0.13) * 0.5;
}

void main() {
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec2 uv = gl_FragCoord.xy / uResolution;
  float angle = radians(-18.0);
  vec2 p = rot2(angle) * ((uv - 0.5) * vec2(aspect, 1.0) * 3.0);
  float e = 0.004;
  float h = cloth(p, uTime);
  vec3 n = normalize(vec3(-(cloth(p + vec2(e, 0.0), uTime) - h) / e * 0.4, -(cloth(p + vec2(0.0, e), uTime) - h) / e * 0.4, 1.0));
  vec3 light = normalize(vec3(-0.35, 0.55, 0.75));
  float diffuse = clamp(dot(n, light), 0.0, 1.0);
  float spec = pow(clamp(dot(n, normalize(light + vec3(0.0, 0.0, 1.0))), 0.0, 1.0), 60.0);
  float rim = pow(1.0 - clamp(n.z, 0.0, 1.0), 1.5);
  float blend = smoothstep(-0.7, 0.7, dot((uv - 0.5) * vec2(aspect, 1.0), rot2(angle) * vec2(0.0, 1.0)) + h * 0.15);
  vec3 shade = mix(toLinear(BASE), toLinear(WARM), (1.0 - blend) * 0.7) * mix(0.35, 1.25, diffuse * diffuse);
  shade += toLinear(SHEEN) * (spec * 0.8 + rim * 0.12) * 0.2;
  fragColor = vec4(pow(clamp(shade, 0.0, 1.0), vec3(1.0 / 2.2)), 1.0);
}`;

export default function Silk() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const gl = canvas.getContext('webgl2', { antialias: false });
    // Without WebGL the plain panel behind it shows.
    if (!gl) return;
    const shader = (type: number, source: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, source);
      gl.compileShader(s);
      return s;
    };
    const program = gl.createProgram()!;
    const vs = shader(gl.VERTEX_SHADER, VERT), fs = shader(gl.FRAGMENT_SHADER, FRAG);
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.useProgram(program);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const at = gl.getAttribLocation(program, 'position');
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    const size = gl.getUniformLocation(program, 'uResolution'), time = gl.getUniformLocation(program, 'uTime');

    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frame = 0, visible = false;
    const draw = (now: number) => {
      gl.uniform1f(time, still ? 8 : now / 1000);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const loop = (now: number) => { draw(now); frame = visible && !still ? requestAnimationFrame(loop) : 0; };
    // The folds are soft, so drawing at a little over half size looks the same and costs much less.
    const resized = new ResizeObserver(() => {
      canvas.width = Math.max(1, Math.round(canvas.clientWidth * 0.6));
      canvas.height = Math.max(1, Math.round(canvas.clientHeight * 0.6));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(size, canvas.width, canvas.height);
      draw(performance.now());
    });
    resized.observe(canvas);
    const seen = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !frame) frame = requestAnimationFrame(loop);
    });
    seen.observe(canvas);
    return () => {
      cancelAnimationFrame(frame);
      resized.disconnect();
      seen.disconnect();
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" />;
}
