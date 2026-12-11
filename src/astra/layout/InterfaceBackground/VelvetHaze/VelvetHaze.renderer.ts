import { fragmentShader, vertexShader } from "./VelvetHaze.shader";
import type { VelvetHazeFrame } from "./VelvetHaze.type";

const compileShader = (context: WebGL2RenderingContext, type: number, source: string) => {
  const shader = context.createShader(type);
  if (!shader) return null;

  context.shaderSource(shader, source);
  context.compileShader(shader);
  if (context.getShaderParameter(shader, context.COMPILE_STATUS)) return shader;

  context.deleteShader(shader);
  return null;
};

export const createVelvetRenderer = (context: WebGL2RenderingContext) => {
  const vertex = compileShader(context, context.VERTEX_SHADER, vertexShader);
  const fragment = compileShader(context, context.FRAGMENT_SHADER, fragmentShader);
  const program = context.createProgram();

  if (program && vertex && fragment) {
    context.attachShader(program, vertex);
    context.attachShader(program, fragment);
    context.linkProgram(program);
  }
  context.deleteShader(vertex);
  context.deleteShader(fragment);

  if (!program || !context.getProgramParameter(program, context.LINK_STATUS)) {
    context.deleteProgram(program);
    return null;
  }

  const attributes = context.createVertexArray();
  if (!attributes) {
    context.deleteProgram(program);
    return null;
  }

  const resolution = context.getUniformLocation(program, "uRes");
  const ratio = context.getUniformLocation(program, "uDpr");
  const time = context.getUniformLocation(program, "uTime");
  const grain = context.getUniformLocation(program, "uFrame");
  const lamp = context.getUniformLocation(program, "uLamp");
  const lampStrength = context.getUniformLocation(program, "uLampOn");
  const smear = context.getUniformLocation(program, "uSmear");
  const ripples = context.getUniformLocation(program, "uRipple[0]");

  context.useProgram(program);
  context.bindVertexArray(attributes);
  let width = 0;
  let height = 0;
  let dpr = 0;

  return {
    draw(frame: VelvetHazeFrame) {
      const nextWidth = context.drawingBufferWidth;
      const nextHeight = context.drawingBufferHeight;
      if (width !== nextWidth || height !== nextHeight) {
        width = nextWidth;
        height = nextHeight;
        context.viewport(0, 0, width, height);
        context.uniform2f(resolution, width, height);
      }
      if (dpr !== frame.dpr) {
        dpr = frame.dpr;
        context.uniform1f(ratio, dpr);
      }
      context.uniform1f(time, frame.time);
      context.uniform1f(grain, Math.floor(frame.time * 24) % 4096);
      context.uniform2fv(lamp, frame.lamp);
      context.uniform1f(lampStrength, frame.lampStrength);
      context.uniform2fv(smear, frame.smear);
      context.uniform4fv(ripples, frame.ripples);
      context.drawArrays(context.TRIANGLES, 0, 3);
    },
    dispose() {
      context.deleteVertexArray(attributes);
      context.deleteProgram(program);
    },
  };
};
