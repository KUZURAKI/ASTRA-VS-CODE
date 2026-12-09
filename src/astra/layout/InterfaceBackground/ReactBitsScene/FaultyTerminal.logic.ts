import { createTerminalBuffers } from "./FaultyTerminal.buffers.logic";
import { openSceneGL } from "../SceneCanvas/SceneCanvas.gl.logic";
import type { ScenePainter } from "../SceneCanvas/SceneCanvas.type";
import { hexColor } from "../SceneCanvas/SceneCanvas.color.logic";
import { trackScenePointer } from "../SceneCanvas/SceneCanvas.input.logic";
import { faultyTerminal, MAX_CLICKS } from "./ReactBitsScene.type";
import { CELL_FRAGMENT, MAIN_FRAGMENT } from "./FaultyTerminal.shader";

const { clickSeconds, cellSize } = faultyTerminal;
const tint = hexColor(faultyTerminal.tint);

export const paintFaultyTerminal: ScenePainter = (canvas, preview) => {
  const renderer = openSceneGL(canvas, [CELL_FRAGMENT, MAIN_FRAGMENT], { alpha: true });
  if (!renderer) return null;
  const { gl, programs: [cellShader, terminalShader], vao, dispose } = renderer;
  const cell = cellShader.uniforms;
  const terminal = terminalShader.uniforms;
  const mouse = { x: .5, y: .5, hover: 0 };
  const clicks = new Float32Array(MAX_CLICKS * 4);
  let frameTime = 0;
  let clickIndex = 0;
  let current = 0;
  let fresh = true;

  const input = trackScenePointer(canvas, preview, (x, y) => {
    clicks.set([x, y, frameTime, 1], clickIndex * 4);
    clickIndex = (clickIndex + 1) % MAX_CLICKS;
  });
  const buffers = createTerminalBuffers(gl);
  const { targets, cells, resizeCells, bindTextures } = buffers;

  gl.useProgram(cellShader.program);
  gl.uniform1i(cell.uPrev0, 0);
  gl.uniform1i(cell.uPrev1, 1);
  gl.uniform1f(cell.uNoiseAmp, 1);
  gl.uniform1f(cell.uScale, 1);
  gl.uniform1f(cell.uMouseStrength, .2);
  gl.uniform1f(cell.uUseMouse, preview ? 0 : 1);
  gl.uniform1f(cell.uPageLoadProgress, 1);

  gl.useProgram(terminalShader.program);
  gl.uniform1i(terminal.uRings0, 0);
  gl.uniform1i(terminal.uRings1, 1);
  gl.uniform1f(terminal.uScale, 1);
  gl.uniform1f(terminal.uDigitSize, 1.5);
  gl.uniform1f(terminal.uScanlineIntensity, .3);
  gl.uniform1f(terminal.uCurvature, .15);
  gl.uniform3fv(terminal.uTint, tint);
  gl.uniform1f(terminal.uBrightness, .93);
  gl.uniform1f(terminal.uGlow, .5);
  gl.uniform1f(terminal.uScramble, .5);
  gl.uniform1f(terminal.uMouseGlow, .6);
  gl.uniform1f(terminal.uVignette, .25);
  gl.uniform1i(terminal.uClickMode, preview ? 0 : 1);
  gl.uniform1f(terminal.uClickSeconds, clickSeconds);

  return {
    draw({ width, height, time, step }) {
      frameTime = time;
      const columns = Math.max(12, Math.ceil(width / cellSize));
      const rows = Math.max(8, Math.ceil(height / cellSize));
      const pointer = input.pointer;
      const follow = 1 - Math.exp(-step / (pointer.inside ? .2 : .6));
      mouse.x += ((pointer.inside ? pointer.x : .5) - mouse.x) * follow;
      mouse.y += ((pointer.inside ? pointer.y : .5) - mouse.y) * follow;
      mouse.hover += ((pointer.inside ? 1 : 0) - mouse.hover) * (1 - Math.exp(-step / .35));
      for (let index = 0; index < clicks.length; index += 4) {
        if (time - clicks[index + 2] >= clickSeconds) clicks[index + 3] = 0;
      }

      if (resizeCells(columns, rows)) fresh = true;
      const target = targets[1 - current];
      gl.bindVertexArray(vao);
      gl.bindFramebuffer(gl.FRAMEBUFFER, target.framebuffer);
      gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
      gl.viewport(0, 0, cells.width, cells.height);
      gl.useProgram(cellShader.program);
      bindTextures(targets[current].textures);
      gl.uniform1f(cell.iTime, time * .3);
      gl.uniform2f(cell.uGridMul, columns / 15, rows / 15);
      gl.uniform2f(cell.uMouse, mouse.x, mouse.y);
      gl.uniform2i(cell.uOrigin, cells.x, cells.y);
      gl.uniform1f(cell.uHover, mouse.hover);
      gl.uniform1f(cell.uDecay, Math.exp(-step / .78));
      gl.uniform1f(cell.uFresh, fresh ? 1 : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      fresh = false;
      current = 1 - current;

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(terminalShader.program);
      bindTextures(target.textures);
      gl.uniform1f(terminal.iTime, time * .3);
      gl.uniform3f(terminal.iResolution, canvas.width, canvas.height, canvas.width / canvas.height);
      gl.uniform2f(terminal.uGridMul, columns / 15, rows / 15);
      gl.uniform1f(terminal.uGlitchAmount, step ? .7 : 0);
      gl.uniform1f(terminal.uFlickerAmount, step ? .72 : 0);
      gl.uniform2i(terminal.uOrigin, cells.x, cells.y);
      gl.uniform2i(terminal.uCellCount, cells.width, cells.height);
      gl.uniform4fv(terminal.uClicks, clicks);
      gl.uniform1f(terminal.uClock, time);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    playback(playing) {
      input.playback(playing);
      if (!playing) {
        clicks.fill(0);
        mouse.hover = 0;
      }
    },
    dispose() {
      input.playback(false);
      buffers.dispose();
      dispose();
    },
  };
};
