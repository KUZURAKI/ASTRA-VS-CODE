import { flowEddies as eddies, flowTones as tones } from "./SceneCanvas.type";
import type { SceneFrame, ScenePainter } from "./SceneCanvas.type";

export const paintFlowField: ScenePainter = (canvas, preview) => {
  const context = canvas.getContext("2d", { alpha: false });
  if (!context) return null;

  const count = preview ? 310 : 1650;
  const particles = new Float32Array(count * 3);
  let width = 0;
  let height = 0;

  const spawn = (index: number) => {
    particles[index] = Math.random() * width;
    particles[index + 1] = Math.random() * height;
    particles[index + 2] = 32 + Math.random() * 130;
  };

  const trace = (time: number, step: number) => {
    const scale = Math.min(width, height);
    const horizontalTime = time * .24;
    const verticalTime = time * .20;
    context.fillStyle = "rgba(5, 5, 10, .095)";
    context.fillRect(0, 0, width, height);
    context.lineWidth = preview ? .6 : .84;

    for (let group = 0; group < tones.length; group++) {
      context.strokeStyle = tones[group];
      context.beginPath();
      const stride = scale * step * (.36 + group * .075);

      for (let index = group * 3; index < particles.length; index += tones.length * 3) {
        const x = particles[index];
        const y = particles[index + 1];
        const nx = x / width;
        const ny = y / height;
        let vx = Math.sin(ny * 8 + nx * 3 + horizontalTime) * .19;
        let vy = Math.cos(nx * 7 - ny * 4 - verticalTime) * .17;

        for (const [cx, cy, strength] of eddies) {
          const dx = (nx - cx) * width / scale;
          const dy = (ny - cy) * height / scale;
          const turn = strength * .18 / (.024 + dx * dx + dy * dy);
          vx -= dy * turn;
          vy += dx * turn;
        }

        const nextX = x + vx * stride;
        const nextY = y + vy * stride;
        if (--particles[index + 2] <= 0 || nextX < 0 || nextY < 0 || nextX > width || nextY > height) {
          spawn(index);
          continue;
        }

        context.moveTo(x, y);
        context.lineTo(nextX, nextY);
        particles[index] = nextX;
        particles[index + 1] = nextY;
      }
      context.stroke();
    }
  };

  return {
    draw(frame: SceneFrame) {
      const resized = width !== frame.width || height !== frame.height || frame.step === 0;
      width = frame.width;
      height = frame.height;
      context.setTransform(frame.dpr, 0, 0, frame.dpr, 0, 0);
      if (resized) {
        context.fillStyle = "#05050a";
        context.fillRect(0, 0, width, height);
        for (let index = 0; index < particles.length; index += 3) spawn(index);
        for (let frameIndex = 0; frameIndex < 24; frameIndex++) trace(frame.time, 1 / 30);
      } else {
        trace(frame.time, frame.step);
      }
    },
  };
};
