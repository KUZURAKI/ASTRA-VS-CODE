export const createTerminalBuffers = (gl: WebGL2RenderingContext) => {
  const cells = { width: 0, height: 0, x: 0, y: 0 };
  const attachments = [gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1];
  const targets = Array.from({ length: 2 }, () => {
    const framebuffer = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
    const textures = attachments.map((attachment) => {
      const texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, attachment, gl.TEXTURE_2D, texture, 0);
      return texture;
    });
    gl.drawBuffers(attachments);
    return { framebuffer, textures };
  });
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  const resizeCells = (columns: number, rows: number) => {
    const minX = Math.floor(-.42 * columns) - 2;
    const minY = Math.floor(-.42 * rows) - 2;
    const width = Math.ceil(1.42 * columns) - minX + 3;
    const height = Math.ceil(1.42 * rows) - minY + 3;
    if (width === cells.width && height === cells.height) return false;
    Object.assign(cells, { width, height, x: minX, y: minY });
    gl.activeTexture(gl.TEXTURE0);
    for (const { textures } of targets) {
      for (const texture of textures) {
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      }
    }
    return true;
  };

  const bindTextures = (textures: (WebGLTexture | null)[]) => {
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, textures[0]);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, textures[1]);
  };

  const dispose = () => {
    for (const { framebuffer, textures } of targets) {
      for (const texture of textures) gl.deleteTexture(texture);
      gl.deleteFramebuffer(framebuffer);
    }
  };

  return { targets, cells, resizeCells, bindTextures, dispose };
};
