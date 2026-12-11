import { useEffect, useEffectEvent, useRef } from "react";
import type { SceneCanvasProps, SceneFrame } from "./SceneCanvas.type";

export const useSceneCanvas = ({ painter, preview = false, onReady }: SceneCanvasProps) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const ready = useEffectEvent(() => onReady?.());

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const frame: SceneFrame = { width: 0, height: 0, dpr: 1, time: 4, step: 0 };
    let visible = false;
    let request = 0;
    let previous = 0;
    let painted = false;
    let disposed = false;
    const renderer = painter(canvas, preview, () => resize(true));
    if (!renderer) {
      ready();
      return;
    }

    const draw = () => {
      if (!frame.width || !frame.height) return;
      if (renderer.draw(frame) !== false && !painted) {
        painted = true;
        canvas.dataset.rendered = "";
        ready();
      }
    };

    const resize = (refresh = false) => {
      if (disposed) return;
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (!width || !height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, preview ? 1 : 1.5, Math.sqrt(1_600_000 / (width * height)));
      const resized = width !== frame.width || height !== frame.height || dpr !== frame.dpr;
      if (!resized && !refresh) return;
      if (resized) {
        Object.assign(frame, { width, height, dpr, step: 0 });
        const pixelWidth = Math.max(1, Math.round(width * dpr));
        const pixelHeight = Math.max(1, Math.round(height * dpr));
        if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
        if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
      }
      draw();
    };

    const animate = (now: number) => {
      const elapsed = now - previous;
      if (!previous || elapsed >= 32) {
        frame.step = previous ? Math.min(elapsed / 1000, 0.06) : 1 / 30;
        frame.time += frame.step;
        previous = now;
        draw();
      }
      request = requestAnimationFrame(animate);
    };

    const sync = () => {
      const playing = visible && !document.hidden && !motion.matches;
      if (playing === Boolean(request)) return;
      renderer.playback?.(playing);
      if (playing) {
        request = requestAnimationFrame(animate);
      } else {
        cancelAnimationFrame(request);
        request = 0;
        previous = 0;
      }
    };

    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    const dimensions = new ResizeObserver(() => resize());
    intersection.observe(canvas);
    dimensions.observe(canvas);
    motion.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    resize();

    return () => {
      disposed = true;
      cancelAnimationFrame(request);
      intersection.disconnect();
      dimensions.disconnect();
      motion.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
      renderer.dispose?.();
      delete canvas.dataset.rendered;
    };
  }, [painter, preview]);

  return ref;
};
