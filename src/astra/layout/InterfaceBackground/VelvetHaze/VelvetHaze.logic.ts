import { useEffect, useEffectEvent, useRef } from "react";
import { createVelvetRenderer } from "./VelvetHaze.renderer";
import { SCENE_INTERACTIVE_CONTROL } from "../SceneCanvas/SceneCanvas.type";
import { createVelvetFrame, tickVelvetLight } from "./VelvetHaze.motion.logic";
import { rippleCount, velvetPointerTimeout } from "./VelvetHaze.type";
import type { VelvetPoint } from "./VelvetHaze.type";

export const useVelvetHaze = (preview: boolean, onReady?: () => void) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const signalReady = useEffectEvent(() => onReady?.());

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const context = canvas.getContext("webgl2", {
      alpha: false,
      antialias: false,
      depth: false,
      powerPreference: "low-power",
    });
    if (!context) {
      signalReady();
      return;
    }

    let renderer = createVelvetRenderer(context);
    if (!renderer) {
      signalReady();
      return;
    }

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const frame = createVelvetFrame(motion.matches);
    let pointer: VelvetPoint | null = null;
    let lastPointer = -Infinity;
    let rippleIndex = 0;
    let visible = false;
    let animation = 0;
    let previousFrame = 0;

    const paint = () => {
      if (!renderer) return;

      renderer.draw(frame);
      if (canvas.dataset.rendered === undefined) {
        canvas.dataset.rendered = "";
        signalReady();
      }
    };

    const animate = (timestamp: number) => {
      animation = 0;
      const step = previousFrame ? Math.min((timestamp - previousFrame) / 1000, 0.1) : 0;
      previousFrame = timestamp;
      frame.time += step;

      tickVelvetLight(frame, step, timestamp - lastPointer < velvetPointerTimeout ? pointer : null);
      paint();
      syncAnimation();
    };

    const stop = () => {
      cancelAnimationFrame(animation);
      animation = 0;
      previousFrame = 0;
    };

    const syncAnimation = () => {
      if (visible && !document.hidden && !motion.matches && renderer) {
        if (!animation) animation = requestAnimationFrame(animate);
      } else {
        stop();
      }
    };

    const resize = () => {
      if (!renderer) return;

      const width = Math.max(1, canvas.clientWidth);
      const height = Math.max(1, canvas.clientHeight);
      frame.dpr = Math.min(window.devicePixelRatio || 1, preview ? 1 : 1.4, Math.sqrt(1_800_000 / (width * height)));
      const pixelWidth = Math.max(1, Math.round(width * frame.dpr));
      const pixelHeight = Math.max(1, Math.round(height * frame.dpr));
      if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
      if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
      paint();
    };

    const move = (event: PointerEvent) => {
      if (!visible || motion.matches) return;

      const rect = canvas.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width;
      const y = (event.clientY - rect.top) / rect.height;
      pointer = x >= 0 && x <= 1 && y >= 0 && y <= 1 ? [x, y] : null;
      lastPointer = performance.now();
    };

    const ripple = (event: PointerEvent) => {
      if (event.button !== 0 || !renderer || !visible || motion.matches) return;
      if (event.target instanceof Element && event.target.closest(SCENE_INTERACTIVE_CONTROL)) return;

      move(event);
      if (!pointer) return;

      frame.ripples.set([pointer[0], pointer[1], frame.time, 1], rippleIndex * 4);
      rippleIndex = (rippleIndex + 1) % rippleCount;
    };

    const updateMotion = () => {
      if (motion.matches) {
        frame.time = 9;
        frame.lampStrength = 0;
        frame.smear.fill(0);
        frame.ripples.fill(0);
        paint();
      }
      syncAnimation();
    };

    const loseContext = (event: Event) => {
      event.preventDefault();
      renderer = null;
      delete canvas.dataset.rendered;
      stop();
    };

    const restoreContext = () => {
      renderer = createVelvetRenderer(context);
      resize();
      syncAnimation();
    };

    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      syncAnimation();
    });
    const size = new ResizeObserver(resize);
    intersection.observe(canvas);
    size.observe(canvas);
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", ripple, { passive: true });
    document.addEventListener("visibilitychange", syncAnimation);
    motion.addEventListener("change", updateMotion);
    canvas.addEventListener("webglcontextlost", loseContext);
    canvas.addEventListener("webglcontextrestored", restoreContext);
    resize();

    return () => {
      stop();
      intersection.disconnect();
      size.disconnect();
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", ripple);
      document.removeEventListener("visibilitychange", syncAnimation);
      motion.removeEventListener("change", updateMotion);
      canvas.removeEventListener("webglcontextlost", loseContext);
      canvas.removeEventListener("webglcontextrestored", restoreContext);
      renderer?.dispose();
      if (!canvas.isConnected) context.getExtension("WEBGL_lose_context")?.loseContext();
      delete canvas.dataset.rendered;
    };
  }, [preview]);

  return canvasRef;
};
