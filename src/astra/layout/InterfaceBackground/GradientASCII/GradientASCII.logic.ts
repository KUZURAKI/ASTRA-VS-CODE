import { useEffect, useEffectEvent, useRef } from "react";
import type { InterfaceBackgroundRendererProps } from "../InterfaceBackground.type";
import { createGradientASCIIInput } from "./GradientASCII.input.logic";
import { createGradientASCIIRenderer } from "./GradientASCII.renderer.logic";
import { gradientASCIIDefaults, type GradientASCIIFrame } from "./GradientASCII.type";

export const useGradientASCII = ({ preview = false, onReady }: InterfaceBackgroundRendererProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const signalReady = useEffectEvent(() => onReady?.());

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const state: GradientASCIIFrame = { time: 0, glyphTime: 0, frameSeed: 0, reducedMotion: motion.matches };
    let grainClock = 0;
    let request = 0;
    let last = 0;
    let visible = true;
    let disposed = false;
    let rendered = false;
    const renderer = createGradientASCIIRenderer(canvas, preview, wake);
    if (!renderer) {
      signalReady();
      return;
    }
    const input = createGradientASCIIInput(canvas, !preview, () => visible && !document.hidden && !motion.matches, wake);

    const frame = (now: number) => {
      request = 0;
      if (disposed || !visible || document.hidden) return;

      const readiness = renderer.checkReady();
      if (readiness === "failed") {
        dispose();
        signalReady();
        return;
      }
      if (readiness === "pending") {
        wake();
        return;
      }

      const dt = last ? Math.min(.05, Math.max(.001, (now - last) / 1000)) : 1 / 60;
      last = now;
      if (!motion.matches) {
        const { speed } = gradientASCIIDefaults;
        state.time += dt * speed * .5;
        state.glyphTime += dt * Math.max(speed, .15);
        grainClock += dt;
        if (grainClock > 1 / 24) {
          grainClock = 0;
          state.frameSeed = (state.frameSeed + 1) % 97;
        }
      }
      input.updateInput(dt);
      renderer.draw(state, input.trailData, input.clickData);
      if (!rendered) {
        rendered = true;
        canvas.dataset.rendered = "";
        signalReady();
      }
      if (!motion.matches || input.active) wake();
      else last = 0;
    };

    function wake() {
      if (!request && !disposed && visible && !document.hidden) request = requestAnimationFrame(frame);
    }

    const onVisibility = () => {
      last = 0;
      wake();
    };

    const onMotion = () => {
      state.reducedMotion = motion.matches;
      if (motion.matches) input.reset();
      onVisibility();
    };

    const onContextLoss = () => {
      dispose();
      signalReady();
    };

    const resize = () => {
      renderer.resize();
      wake();
    };

    const dimensions = new ResizeObserver(resize);
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      onVisibility();
    });

    const dispose = () => {
      if (disposed) return;
      disposed = true;
      delete canvas.dataset.rendered;
      cancelAnimationFrame(request);
      dimensions.disconnect();
      intersection.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      motion.removeEventListener("change", onMotion);
      canvas.removeEventListener("webglcontextlost", onContextLoss);
      input.dispose();
      renderer.dispose();
    };

    dimensions.observe(canvas);
    intersection.observe(canvas);
    document.addEventListener("visibilitychange", onVisibility);
    motion.addEventListener("change", onMotion);
    canvas.addEventListener("webglcontextlost", onContextLoss);
    resize();
    return dispose;
  }, [preview]);

  return canvasRef;
};
