import { openSceneGL } from "../SceneCanvas/SceneCanvas.gl.logic";
import type { ScenePainter } from "../SceneCanvas/SceneCanvas.type";
import { toOklab, hexColor } from "../SceneCanvas/SceneCanvas.color.logic";
import { createGrainientInput } from "./Grainient.input.logic";
import { grainient } from "./ReactBitsScene.type";
import { COMPOSITE, FIELD, VERTEX } from "./Grainient.shader";

const { colors, angle } = grainient;
const direction = [Math.sin(angle), Math.cos(angle)];

const ramp = new Float32Array(24);
colors.forEach((color, index) => ramp.set(toOklab(hexColor(color)), index * 3));

export const paintGrainient: ScenePainter = (canvas, preview) => {
  const renderer = openSceneGL(canvas, [FIELD, COMPOSITE], { vertex: VERTEX });
  if (!renderer) return null;
  const { gl, programs: [field, composite], vao, dispose } = renderer;
  const fu = field.uniforms;
  const cu = composite.uniforms;
  const target = gl.createTexture();
  const buffer = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D, target);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.useProgram(field.program);
  gl.uniform3fv(fu.uRamp, ramp);
  gl.uniform1i(fu.uCount, colors.length);
  gl.uniform2f(fu.uDir, direction[0], direction[1]);
  gl.uniform1f(fu.uBands, 1);
  gl.uniform1f(fu.uSoftness, 1);
  gl.uniform1f(fu.uFlow, .8);
  gl.uniform1f(fu.uScale, 1);
  gl.uniform1f(fu.uSilk, .35);
  gl.uniform1f(fu.uContrast, 1);
  gl.uniform1f(fu.uSaturation, 1);
  gl.uniform1f(fu.uSettle, 1);
  gl.uniform1f(fu.uReveal, 1);

  gl.bindVertexArray(vao);
  gl.useProgram(composite.program);
  gl.uniform1i(cu.uField, 0);
  gl.uniform1f(cu.uGrain, .08);

  const input = createGrainientInput(canvas, preview);
  let fieldWidth = 0;
  let fieldHeight = 0;

  return {
    draw({ width, height, dpr, time, step }) {
      const aspect = width / height;
      input.update(step, aspect);
      const nextWidth = Math.max(1, Math.round(canvas.width / 2));
      const nextHeight = Math.max(1, Math.round(canvas.height / 2));
      if (fieldWidth !== nextWidth || fieldHeight !== nextHeight) {
        fieldWidth = nextWidth;
        fieldHeight = nextHeight;
        gl.bindTexture(gl.TEXTURE_2D, target);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, fieldWidth, fieldHeight, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, target, 0);
      }

      gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
      gl.viewport(0, 0, fieldWidth, fieldHeight);
      gl.useProgram(field.program);
      gl.uniform1f(fu.uAspect, aspect);
      gl.uniform1f(fu.uTime, time * .16);
      gl.uniform1f(fu.uExtent, aspect * Math.abs(direction[0]) + Math.abs(direction[1]));
      const { stirCount, twirlCount } = input;
      gl.uniform1i(fu.uStirCount, stirCount);
      gl.uniform1i(fu.uTwirlCount, twirlCount);
      if (stirCount) {
        gl.uniform4fv(fu.uStir, input.stirs, 0, stirCount * 4);
        gl.uniform1fv(fu.uStirWeight, input.weights, 0, stirCount);
      }
      if (twirlCount) gl.uniform4fv(fu.uTwirl, input.twirls, 0, twirlCount * 4);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(composite.program);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, target);
      gl.uniform1f(cu.uGrainSize, 1.2 * dpr);
      gl.uniform1f(cu.uFrame, Math.floor(time * 24) % 97);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    playback: input.playback,
    dispose() {
      input.playback(false);
      gl.deleteTexture(target);
      gl.deleteFramebuffer(buffer);
      dispose();
    },
  };
};
