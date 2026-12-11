import { colors, samplesPerCell, shades } from "./VioletAsciiWave.type";
import { CELL_SIZE, GLYPH_FONT } from "../../GlyphField/GlyphField.type";
import type { ScenePainter } from "../SceneCanvas/SceneCanvas.type";
import posterSource from "./poster.webp";
import waveSource from "./wave.mp4";

export const paintVioletAscii: ScenePainter = (canvas, _preview, refresh) => {
  const context = canvas.getContext("2d", { alpha: false });
  const samples = document.createElement("canvas");
  const sampler = samples.getContext("2d", { alpha: false, willReadFrequently: true });
  if (!context || !sampler) return null;

  const poster = new Image();
  poster.onload = refresh;
  poster.onerror = refresh;
  poster.src = posterSource;

  const video = document.createElement("video");
  const mediaBase = canvas.closest<HTMLElement>(".astra-background-layer")?.dataset.mediaBase;
  video.src = new URL(waveSource, mediaBase ?? document.baseURI).href;
  video.preload = "none";
  video.muted = true;
  video.playsInline = true;
  video.loop = true;

  let lastSource: CanvasImageSource | undefined;
  let lastFrame = -1;
  let lastWidth = 0;
  let lastHeight = 0;
  let lastDpr = 0;

  return {
    draw({ width, height, dpr }) {
      const live = video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA;
      const source = live ? video : poster;
      const sourceWidth = live ? video.videoWidth : poster.naturalWidth;
      const sourceHeight = live ? video.videoHeight : poster.naturalHeight;
      if (!sourceWidth || !sourceHeight) return poster.complete ? undefined : false;

      const frame = live ? video.getVideoPlaybackQuality().totalVideoFrames : 0;
      if (source === lastSource && frame === lastFrame && width === lastWidth && height === lastHeight && dpr === lastDpr) return;
      lastSource = source;
      lastFrame = frame;
      lastWidth = width;
      lastHeight = height;
      lastDpr = dpr;

      const columns = Math.ceil(width / CELL_SIZE);
      const rows = Math.ceil(height / CELL_SIZE);
      const sampleWidth = columns * samplesPerCell;
      const sampleHeight = rows * samplesPerCell;
      if (samples.width !== sampleWidth) samples.width = sampleWidth;
      if (samples.height !== sampleHeight) samples.height = sampleHeight;

      const cover = Math.max(width / sourceWidth, height / sourceHeight);
      const cropWidth = width / cover;
      const cropHeight = height / cover;
      sampler.imageSmoothingQuality = "high";
      sampler.drawImage(source, (sourceWidth - cropWidth) / 2, (sourceHeight - cropHeight) / 2,
        cropWidth, cropHeight, 0, 0, sampleWidth, sampleHeight);
      const pixels = sampler.getImageData(0, 0, sampleWidth, sampleHeight).data;

      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      context.fillStyle = "#000";
      context.fillRect(0, 0, width, height);
      context.font = GLYPH_FONT;
      context.textAlign = "center";
      context.textBaseline = "middle";

      let previousShade = -1;
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < columns; x++) {
          let energy = 0;
          for (let dy = 0; dy < samplesPerCell; dy++) {
            const start = ((y * samplesPerCell + dy) * sampleWidth + x * samplesPerCell) * 4;
            for (let dx = 0; dx < samplesPerCell; dx++) {
              const index = start + dx * 4;
              energy = Math.max(energy, pixels[index + 2] * .7 + pixels[index] * .3);
            }
          }
          if (energy < 7) continue;
          const shade = Math.min(9, Math.floor(energy / 10));
          if (shade !== previousShade) {
            previousShade = shade;
            context.fillStyle = colors[shade];
          }
          context.fillText(shades[Math.min(shades.length - 1, shade)], (x + .5) * CELL_SIZE, (y + .5) * CELL_SIZE);
        }
      }
    },
    playback(enabled) {
      if (enabled) void video.play().catch(refresh);
      else video.pause();
    },
    dispose() {
      poster.onload = null;
      poster.onerror = null;
      video.pause();
      video.removeAttribute("src");
      video.load();
    },
  };
};
