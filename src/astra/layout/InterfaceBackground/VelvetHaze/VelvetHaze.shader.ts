import { rippleCount } from "./VelvetHaze.type";

export const vertexShader = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

export const fragmentShader = `#version 300 es
precision highp float;

uniform vec2 uRes;
uniform float uDpr;
uniform float uTime;
uniform float uFrame;
uniform vec2 uLamp;
uniform float uLampOn;
uniform vec2 uSmear;
uniform vec4 uRipple[${rippleCount}];

out vec4 frag;

const vec3 inkColor = vec3(17.0, 17.0, 18.0) / 255.0;
const vec3 shadowColor = vec3(6.0, 5.0, 6.0) / 255.0;
const vec3 emberColor = vec3(134.0, 112.0, 95.0) / 255.0;
const vec3 violetColor = vec3(154.0, 79.0, 176.0) / 255.0;
const vec3 lavenderColor = vec3(182.0, 172.0, 214.0) / 255.0;
const vec3 silverColor = vec3(210.0, 209.0, 214.0) / 255.0;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x),
             mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x), u.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 r = mat2(0.8, -0.6, 0.6, 0.8);
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = r * p * 2.03 + 11.7;
    a *= 0.5;
  }
  return v;
}

float lobe(vec2 q, vec2 center, vec2 size) {
  vec2 d = (q - center) / size;
  return exp(-dot(d, d));
}

void main() {
  vec2 px = gl_FragCoord.xy / max(uDpr, 1.0);
  vec2 cssRes = uRes / max(uDpr, 1.0);
  vec2 aspect = vec2(uRes.x / uRes.y, 1.0);
  vec2 weave = (vec2(hash12(vec2(uFrame, 3.1)), hash12(vec2(7.7, uFrame))) - 0.5) * 0.6 / cssRes;
  vec2 uv = gl_FragCoord.xy / uRes + weave;
  uv.y = 1.0 - uv.y;

  vec2 q = uv;
  vec2 lampDistance = (q - uLamp) * aspect;
  float fall = exp(-dot(lampDistance, lampDistance) / (0.42 * 0.42));
  q += (uLamp - q) * fall * 0.192 * uLampOn;
  q -= uSmear * fall;

  float ring = 0.0;
  for (int i = 0; i < ${rippleCount}; i++) {
    vec4 ripple = uRipple[i];
    float age = uTime - ripple.z;
    if (ripple.w <= 0.0 || age < 0.0 || age > 2.0) continue;

    vec2 offset = (q - ripple.xy) * aspect;
    float distance = length(offset);
    float wave = (distance - age * 0.55) / 0.06;
    float strength = exp(-wave * wave - age * 1.8) * ripple.w;
    q += (offset / max(distance, 1e-4)) / aspect * strength * 0.03;
    ring += strength;
  }

  float drift = uTime * 0.06;
  vec2 warp = vec2(fbm(q * 1.4 + vec2(0.0, drift)), fbm(q * 1.4 + vec2(5.2, 1.3 - drift * 0.8))) - 0.5;
  q += warp * 0.2;
  float sway = sin(q.x * 3.3 + uTime * 0.21) * 0.025 + sin(q.x * 7.1 - uTime * 0.13) * 0.01;

  vec2 light = vec2(0.34, 0.2);
  float edge = 0.45 + 0.2 * smoothstep(0.02, 0.5, q.x) - 0.1 * smoothstep(0.45, 1.0, q.x) + sway;
  float softness = mix(0.03, 0.12, smoothstep(0.0, 0.8, q.x)) + 0.004;
  float fold = 1.0 - smoothstep(edge - softness, edge + softness, q.y);
  float haze = lobe(q, light, vec2(0.75, 0.52));
  float under = lobe(q, light + vec2(0.1, 0.36), vec2(0.24, 0.1)) * 0.34;
  float silver = min(haze * 1.18, 1.0) * fold + under;
  float violet = lobe(q, vec2(0.7, 0.0), vec2(0.27, 0.24));
  float lavender = lobe(q, vec2(0.5, 0.02), vec2(0.3, 0.24));
  float ember = lobe(q, vec2(0.66, 0.28), vec2(0.18, 0.09)) * 0.7;

  vec3 lightColor = mix(silverColor, lavenderColor, lavender * 0.8);
  vec3 color = mix(inkColor, lightColor, clamp(silver, 0.0, 1.0));
  color = mix(color, violetColor, clamp(violet, 0.0, 1.0) * 0.72);
  color = mix(color, emberColor, clamp(ember, 0.0, 1.0) * 0.75);

  float push = 1.0 - fall * 0.55 * uLampOn;
  vec2 normal = vec2(0.874, 0.486);
  float distance = dot(q - vec2(0.6, 0.37), normal) + sway * 0.8;
  float shade = smoothstep(-0.14, 0.26, distance) * push;
  color = mix(color, shadowColor, shade * 0.97);
  color += silverColor * lobe(q, vec2(0.67, 0.53), vec2(0.13, 0.05)) * 0.14;
  color = mix(color, inkColor, smoothstep(0.62, 0.92, uv.y) * 0.8);
  color += silverColor * (fall * 0.08 * uLampOn + ring * 0.07);

  vec2 vignette = (uv - vec2(0.36, 0.3)) * vec2(1.0, 1.1);
  color = mix(color, inkColor * 0.85, 0.5 * smoothstep(0.45, 1.1, length(vignette)));

  vec2 grain = floor(px);
  float fine = hash12(grain + uFrame * vec2(17.13, 31.71)) - 0.5;
  float coarse = hash12(floor(grain * 0.5) + uFrame * vec2(5.3, 9.7)) - 0.5;
  float luminance = dot(color, vec3(0.299, 0.587, 0.114));
  color += (fine * 0.8 + coarse * 0.35) * 0.085 * (0.55 + 0.9 * sqrt(luminance));

  frag = vec4(clamp(color, 0.0, 1.0), 1.0);
}`;
