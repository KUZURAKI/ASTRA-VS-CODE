import { hexColor, toOklab } from "../SceneCanvas/SceneCanvas.color.logic";
import { BLUR, COMPOSITE, FIELD, HALO } from "./GradientASCII.shader";
import { buildAtlas, createTarget, link, resolve, sizeTarget } from "./GradientASCII.resources.logic";
import { ATLAS_CELL_H, ATLAS_CELL_W, gradientASCIIDefaults as s, MAX_COLORS } from "./GradientASCII.type";
import type { Atlas, GradientASCIIFrame, Program } from "./GradientASCII.type";

const ramp = new Float32Array(MAX_COLORS * 3);
s.colors.forEach((color, index) => ramp.set(toOklab(hexColor(color)), index * 3));

export const createGradientASCIIRenderer = (canvas: HTMLCanvasElement, preview: boolean, wake: () => void) => {
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    powerPreference: 'low-power',
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    stencil: false
  });
  if (!gl) return null;

  const parallel = gl.getExtension('KHR_parallel_shader_compile');
  const field = link(gl, FIELD);
  const halo = link(gl, HALO);
  const blur = link(gl, BLUR);
  const composite = link(gl, COMPOSITE);
  if (!field || !halo || !blur || !composite) {
    [field, halo, blur, composite].forEach(item => { if (item) gl.deleteProgram(item.program); });
    return null;
  }
  const programs = [field, halo, blur, composite];
  if (!parallel && !programs.every(item => resolve(gl, item))) {
    programs.forEach(item => gl.deleteProgram(item.program));
    return null;
  }
  const vao = gl.createVertexArray();
  const fieldTarget = createTarget(gl, 2);
  const haloA = createTarget(gl, 1);
  const haloB = createTarget(gl, 1);

  const cellSize = preview ? 9 : 18;
  let ratio = 1;
  let ready = !parallel;
  let disposed = false;
  let atlas: Atlas | null = null;

  const linked = () =>
    !parallel || programs.every(({ program }) => gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR));

  const checkReady = () => {
    if (gl.isContextLost()) return "failed";
    if (!ready) {
      if (!linked()) return "pending";
      if (!programs.every(item => resolve(gl, item))) return "failed";
      ready = true;
    }
    if (!atlas) {
      atlas = buildAtlas(gl, s.characters, s.fontFamily);
      document.fonts?.load?.(`300 64px ${s.fontFamily}`, s.characters).then(
        () => {
          if (disposed) return;
          if (atlas) gl.deleteTexture(atlas.texture);
          atlas = buildAtlas(gl, s.characters, s.fontFamily);
          wake();
        },
        () => {},
      );
    }
    return "ready";
  };

  const bindGlyphs = (program: Program, width: number, height: number, frame: GradientASCIIFrame) => {
    if (!atlas) return;
    const u = program.uniforms;
    const cellH = cellSize * ratio;
    const cellW = cellH * (ATLAS_CELL_W / ATLAS_CELL_H);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, fieldTarget.textures[0]);
    gl.uniform1i(u.uField, 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, fieldTarget.textures[1]);
    gl.uniform1i(u.uAux, 1);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, atlas.texture);
    gl.uniform1i(u.uAtlas, 2);
    gl.uniform2f(u.uResolution, width, height);
    gl.uniform2f(u.uCell, cellW, cellH);
    gl.uniform2f(
      u.uOffset,
      (width - Math.ceil(width / cellW) * cellW) / 2,
      (height - Math.ceil(height / cellH) * cellH) / 2
    );
    gl.uniform2f(u.uAtlasGrid, atlas.grid[0], atlas.grid[1]);
    gl.uniform1f(u.uCount, atlas.count);
    gl.uniform1f(u.uDensity, s.density);
    gl.uniform1f(u.uOpacity, s.glyphOpacity);
    gl.uniform1f(u.uFlicker, frame.reducedMotion ? 0 : s.flicker);
    gl.uniform1f(u.uDepth, s.depthOfField);
    gl.uniform1f(u.uGlyphTime, frame.glyphTime);
    gl.uniform1f(u.uSeedValue, s.variation);
    gl.uniform1f(u.uLight, s.lightMode ? 1 : 0);
  };

  const draw = (frame: GradientASCIIFrame, trailData: Float32Array, clickData: Float32Array) => {
    const aspect = canvas.width / canvas.height;
    gl.bindVertexArray(vao);
    gl.disable(gl.BLEND);

    gl.bindFramebuffer(gl.FRAMEBUFFER, fieldTarget.framebuffer);
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
    gl.viewport(0, 0, fieldTarget.width, fieldTarget.height);
    gl.useProgram(field.program);
    const fu = field.uniforms;
    gl.uniform1f(fu.uAspect, aspect);
    gl.uniform1f(fu.uTime, frame.time);
    gl.uniform1i(fu.uShape, s.shape);
    gl.uniform3fv(fu.uRamp, ramp);
    gl.uniform1i(fu.uCount, s.colors.length);
    gl.uniform1f(fu.uScale, s.scale);
    gl.uniform1f(fu.uSoftness, s.softness);
    gl.uniform1f(fu.uFlow, s.flow);
    gl.uniform2f(fu.uSeed, s.variation * 3.17, s.variation * 1.91);
    gl.uniform4fv(fu.uTrail, trailData);
    gl.uniform1f(fu.uRadius, s.scrambleRadius);
    gl.uniform4fv(fu.uClicks, clickData);
    gl.uniform1i(fu.uClickEffect, s.clickEffect);
    gl.uniform1f(fu.uIntro, 1);
    gl.uniform1f(fu.uFrame, frame.frameSeed);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    const glowing = s.glow > 0.001;
    if (glowing) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, haloA.framebuffer);
      gl.drawBuffers([gl.COLOR_ATTACHMENT0]);
      gl.viewport(0, 0, haloA.width, haloA.height);
      gl.useProgram(halo.program);
      bindGlyphs(halo, canvas.width, canvas.height, frame);
      gl.uniform1f(halo.uniforms.uDownscale, canvas.width / haloA.width);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.useProgram(blur.program);
      gl.activeTexture(gl.TEXTURE0);
      gl.uniform1i(blur.uniforms.uSource, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, haloB.framebuffer);
      gl.bindTexture(gl.TEXTURE_2D, haloA.textures[0]);
      gl.uniform2f(blur.uniforms.uStep, 1 / haloA.width, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, haloA.framebuffer);
      gl.bindTexture(gl.TEXTURE_2D, haloB.textures[0]);
      gl.uniform2f(blur.uniforms.uStep, 0, 1 / haloA.height);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.useProgram(composite.program);
    bindGlyphs(composite, canvas.width, canvas.height, frame);
    const cu = composite.uniforms;
    gl.activeTexture(gl.TEXTURE3);
    gl.bindTexture(gl.TEXTURE_2D, haloA.textures[0]);
    gl.uniform1i(cu.uHalo, 3);
    gl.uniform1f(cu.uGlow, glowing ? s.glow : 0);
    gl.uniform1f(cu.uGradient, s.gradientOpacity);
    gl.uniform1f(cu.uGrain, s.grain);
    gl.uniform1f(cu.uFrame, frame.frameSeed);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const resize = () => {
    const width = Math.max(1, canvas.clientWidth);
    const height = Math.max(1, canvas.clientHeight);
    const pixelRatio = preview ? 1 : Math.min(window.devicePixelRatio || 1, 1.25);
    ratio = Math.min(pixelRatio, Math.sqrt(1_600_000 / (width * height)));
    canvas.width = Math.max(1, Math.round(width * ratio));
    canvas.height = Math.max(1, Math.round(height * ratio));
    sizeTarget(gl, fieldTarget, Math.max(1, Math.round(canvas.width / 2)), Math.max(1, Math.round(canvas.height / 2)));
    const haloWidth = Math.max(1, Math.round(canvas.width / 4));
    const haloHeight = Math.max(1, Math.round(canvas.height / 4));
    sizeTarget(gl, haloA, haloWidth, haloHeight);
    sizeTarget(gl, haloB, haloWidth, haloHeight);
  };

  const dispose = () => {
    disposed = true;
    for (const target of [fieldTarget, haloA, haloB]) {
      target.textures.forEach(texture => gl.deleteTexture(texture));
      gl.deleteFramebuffer(target.framebuffer);
    }
    if (atlas) gl.deleteTexture(atlas.texture);
    gl.deleteVertexArray(vao);
    programs.forEach(({ program }) => gl.deleteProgram(program));
    if (!canvas.isConnected) gl.getExtension("WEBGL_lose_context")?.loseContext();
  };

  return { checkReady, draw, resize, dispose };
};
