export const sceneVertex = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

export const chromeArcsShader = `#version 300 es
precision highp float;
uniform vec2 uSize;
uniform float uTime;
out vec4 color;

float shine(float x, float center, float width) {
  float d = (x - center) / width;
  return exp(-d * d);
}

void main() {
  vec2 uv = gl_FragCoord.xy / uSize;
  float aspect = uSize.x / uSize.y;
  vec2 p = (uv - vec2(.5, .5)) * vec2(aspect, 1.);
  vec2 q = p - vec2(1.05 * aspect + .45, -.85);
  float radius = length(vec2(q.x, q.y * .83));
  float arc = radius * 7.6 - uTime * .32;
  float ring = floor(arc);
  float bevel = fract(arc);
  float angle = atan(q.y, -q.x);
  float crest = .36 + .23 * sin(ring * 1.24 + uTime * .29);
  float chroma = angle - crest - .29 * (bevel - .22) - .33 * pow(bevel, 3.);
  float ridge = .70 * shine(bevel, .06, .08) + .90 * shine(bevel, .30, .23);
  float metal = .022 + .062 * shine(bevel, .15, .16) + .04 * shine(bevel, .84, .16);
  vec3 surface = vec3(.70, .75, .86) * metal;
  surface += vec3(.95, .40, .12) * shine(chroma, -.063, .095) * ridge * .77;
  surface += vec3(.43, .73, 1.) * shine(chroma, .049, .094) * ridge * .88;
  surface += vec3(1., .98, .86) * shine(chroma, -.008, .041) * ridge * .94;
  surface += vec3(.22, .25, .31) * shine(bevel, .023, .017) * (.28 + .72 * uv.y);
  float vignette = smoothstep(.02, .67, uv.x) * (.55 + .45 * sin(uv.y * 1.75));
  color = vec4(surface * vignette, 1.);
}`;

export const ditherShader = `#version 300 es
precision highp float;
uniform vec2 uSize;
uniform float uTime;
uniform float uPixel;
out vec4 color;

float bayer(vec2 cell) {
  ivec2 pos = ivec2(mod(cell, 8.));
  int x = pos.x;
  int y = pos.y;
  int first = ((x & 1) ^ (y & 1)) * 2 + (y & 1);
  int second = (((x >> 1) & 1) ^ ((y >> 1) & 1)) * 2 + ((y >> 1) & 1);
  int third = (((x >> 2) & 1) ^ ((y >> 2) & 1)) * 2 + ((y >> 2) & 1);
  return (float(first * 16 + second * 4 + third) + .5) / 64.;
}

void main() {
  vec2 cell = floor(gl_FragCoord.xy / uPixel);
  vec2 uv = (cell + .5) * uPixel / uSize;
  float phase = uTime * .6;
  float crest = .55 + .20 * sin(uv.x * 5.7 - phase)
                    + .12 * sin(uv.x * 9.2 + phase * .71)
                    + .07 * cos(uv.x * 17. - phase * 1.35);
  float slope = crest - uv.y + .05 * sin(uv.x * 15. + uv.y * 9. + phase);
  float density = smoothstep(-.30, .27, slope);
  vec3 back = vec3(0., .067, .133);
  vec3 front = vec3(1., 0., .533);
  color = vec4(mix(back, front, step(bayer(cell), density)), 1.);
}`;
