import { openSceneGL } from "../SceneCanvas/SceneCanvas.gl.logic";
import type { ScenePainter } from "../SceneCanvas/SceneCanvas.type";
import { hexColor } from "../SceneCanvas/SceneCanvas.color.logic";
import { gradientBlinds } from "./ReactBitsScene.type";
import { FRAGMENT } from "./GradientBlinds.shader";

const colors = new Float32Array(24);
gradientBlinds.colors.forEach((color, index) => colors.set(hexColor(color), index * 3));

export const paintGradientBlinds: ScenePainter = (canvas, preview) => {
  const renderer = openSceneGL(canvas, [FRAGMENT]);
  if (!renderer) return null;
  const { gl, programs: [{ program, uniforms: u }], vao, dispose } = renderer;

  gl.useProgram(program);
  gl.uniform3fv(u.uColors, colors);
  gl.uniform1i(u.uColorCount, gradientBlinds.colors.length);
  gl.uniform1f(u.uAngle, gradientBlinds.angle);
  gl.uniform1f(u.uNoise, gradientBlinds.noise);
  gl.uniform1f(u.uSpotlightRadius, gradientBlinds.spotlightRadius);
  gl.uniform1f(u.uSpotlightSoftness, gradientBlinds.spotlightSoftness);
  gl.uniform1f(u.uSpotlightOpacity, gradientBlinds.spotlightOpacity);
  gl.uniform1f(u.uShine, gradientBlinds.shine);
  gl.uniform1f(u.uRelief, gradientBlinds.relief);
  gl.uniform1f(u.uGlow, gradientBlinds.glow);
  gl.uniform1f(u.uSway, gradientBlinds.sway);
  gl.uniform1f(u.uIntro, 1);
  gl.uniform3f(u.uLightColor, 1, 1, 1);
  gl.bindVertexArray(vao);
  const minimumWidth = preview ? gradientBlinds.previewMinimumWidth : gradientBlinds.minimumWidth;
  let pixelWidth = 0;
  let pixelHeight = 0;
  let blinds = 0;

  return {
    draw({ width, time }) {
      if (pixelWidth !== canvas.width || pixelHeight !== canvas.height) {
        pixelWidth = canvas.width;
        pixelHeight = canvas.height;
        gl.viewport(0, 0, pixelWidth, pixelHeight);
        gl.uniform2f(u.uResolution, pixelWidth, pixelHeight);
      }
      const nextBlinds = Math.max(1, Math.min(gradientBlinds.blindCount, Math.floor(width / minimumWidth)));
      if (blinds !== nextBlinds) {
        blinds = nextBlinds;
        gl.uniform1f(u.uBlindCount, blinds);
      }
      gl.uniform1f(u.uTime, time);
      gl.uniform1f(u.uSwayTime, time);
      gl.uniform1f(u.uGrainTime, Math.floor(time * 24) * 17.13);
      gl.uniform2f(u.uMouse,
        canvas.width * (.5 + .22 * Math.sin(time * .23) + .05 * Math.sin(time * .61 + 1.3)),
        canvas.height * (.5 - .16 * Math.sin(time * .31 + .7) - .04 * Math.sin(time * .83)));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose,
  };
};
