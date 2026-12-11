import { chromeArcsShader, ditherShader, sceneVertex } from "./SceneCanvas.shader";
import type { ScenePainter } from "./SceneCanvas.type";

const compile = (gl: WebGL2RenderingContext, type: number, source: string) => {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
  gl.deleteShader(shader);
  return null;
};

export const openSceneGL = (
  canvas: HTMLCanvasElement,
  fragments: readonly string[],
  { alpha = false, vertex = sceneVertex } = {},
) => {
  const gl = canvas.getContext("webgl2", { alpha, antialias: false, depth: false, powerPreference: "low-power" });
  if (!gl) return null;

  const vertexShader = compile(gl, gl.VERTEX_SHADER, vertex);
  if (!vertexShader) return null;

  const programs = fragments.flatMap((source) => {
    const fragment = compile(gl, gl.FRAGMENT_SHADER, source);
    if (!fragment) return [];
    const program = gl.createProgram();
    if (program) {
      gl.attachShader(program, vertexShader);
      gl.attachShader(program, fragment);
      gl.linkProgram(program);
    }
    gl.deleteShader(fragment);
    if (!program || !gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return [];
    }

    const uniforms: Record<string, WebGLUniformLocation | null> = {};
    for (let index = 0; index < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); index++) {
      const info = gl.getActiveUniform(program, index);
      if (info) uniforms[info.name.replace(/\[0\]$/, "")] = gl.getUniformLocation(program, info.name);
    }
    return [{ program, uniforms }];
  });
  gl.deleteShader(vertexShader);
  if (programs.length !== fragments.length) {
    programs.forEach(({ program }) => gl.deleteProgram(program));
    return null;
  }

  const vao = gl.createVertexArray();
  const dispose = () => {
    gl.deleteVertexArray(vao);
    programs.forEach(({ program }) => gl.deleteProgram(program));
    if (!canvas.isConnected) gl.getExtension("WEBGL_lose_context")?.loseContext();
  };
  return { gl, programs, vao, dispose };
};

const createShaderPainter = (source: string): ScenePainter => (canvas, preview) => {
  const renderer = openSceneGL(canvas, [source]);
  if (!renderer) return null;

  const { gl, programs: [{ program, uniforms }], vao, dispose } = renderer;
  let width = 0;
  let height = 0;
  let pixel = 0;
  gl.useProgram(program);
  gl.bindVertexArray(vao);

  return {
    draw(frame) {
      if (width !== canvas.width || height !== canvas.height) {
        width = canvas.width;
        height = canvas.height;
        gl.viewport(0, 0, width, height);
        gl.uniform2f(uniforms.uSize ?? null, width, height);
      }
      const nextPixel = Math.max(1, Math.round((preview ? 2 : 3) * frame.dpr));
      if (pixel !== nextPixel) {
        pixel = nextPixel;
        gl.uniform1f(uniforms.uPixel ?? null, pixel);
      }
      gl.uniform1f(uniforms.uTime ?? null, frame.time);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose,
  };
};

export const paintChromeArcs = createShaderPainter(chromeArcsShader);
export const paintDither = createShaderPainter(ditherShader);
