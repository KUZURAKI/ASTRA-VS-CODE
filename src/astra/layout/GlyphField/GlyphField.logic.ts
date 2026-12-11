import { useEffect, useEffectEvent, useRef } from "react";
import { BASE_ALPHA, CELL_SIZE, DRIFT_SPEED, GLYPH_FONT, LIGHT_CONTRAST, MUTATION_RATE, POINTER_PUSH, POINTER_RADIUS, RIPPLE_LIFETIME, RIPPLE_SPEED, RIPPLE_WIDTH, THEME_SETTLE_DELAY, WAVE_ALPHA, POINTER_ALPHA, RIPPLE_ALPHA, randomGlyph, type GlyphCell, type GlyphFieldProps, type GlyphPointer, type GlyphRipple } from "./GlyphField.type";

import { observeVisibility } from "../../hooks/observeVisibility";

const createCell = (): GlyphCell => ({
  char: randomGlyph(),
  phase: Math.random() * Math.PI * 2,
  speed: 0.4 + Math.random() * 0.9,
  heat: 0,
  offsetX: 0,
  offsetY: 0,
});

export const useGlyphFieldView = ({ onReady }: GlyphFieldProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const signalReady = useEffectEvent(() => onReady?.());

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) {
      signalReady();
      return;
    }

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    let width = 0;
    let height = 0;
    let columns = 0;
    let rows = 0;
    let cells: GlyphCell[] = [];
    const root = canvas.closest<HTMLElement>(".astra-background-layer") ?? document.documentElement;
    let tone = "";
    let contrast = 1;
    const syncTheme = () => {
      tone = getComputedStyle(root).getPropertyValue("--background-glyph").trim() || "#fff";
      contrast = root.dataset.theme === "light" ? LIGHT_CONTRAST : 1;
    };
    syncTheme();
    let settleTimer = 0;
    let lastTime = 0;
    let frame = 0;
    let isVisible = false;
    const ripples: GlyphRipple[] = [];
    const pointer: GlyphPointer = {
      x: -9999,
      y: -9999,
      targetX: -9999,
      targetY: -9999,
      presence: 0,
      isInside: false,
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const ratio = window.devicePixelRatio || 1;
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      const nextColumns = Math.ceil(width / CELL_SIZE) + 2;
      const nextRows = Math.ceil(height / CELL_SIZE) + 2;
      if (nextColumns !== columns || nextRows !== rows) {
        const previous = cells;
        const previousColumns = columns;
        cells = Array.from({ length: nextColumns * nextRows }, (_, index) => {
          const column = index % nextColumns;
          const row = Math.floor(index / nextColumns);
          return column < previousColumns
            ? (previous[row * previousColumns + column] ?? createCell())
            : createCell();
        });
        columns = nextColumns;
        rows = nextRows;
      }
      draw(lastTime);
    };

    const draw = (time: number) => {
      const seconds = time / 1000;
      context.clearRect(0, 0, width, height);
      context.fillStyle = tone;
      context.font = GLYPH_FONT;
      context.textAlign = "center";
      context.textBaseline = "middle";

      pointer.x += (pointer.targetX - pointer.x) * 0.18;
      pointer.y += (pointer.targetY - pointer.y) * 0.18;
      pointer.presence +=
        ((pointer.isInside ? 1 : 0) - pointer.presence) * 0.08;

      const drift = reduceMotion ? 0 : seconds * DRIFT_SPEED * CELL_SIZE * 6;
      const shiftX = drift % CELL_SIZE;
      const shiftY = (drift * 0.6) % CELL_SIZE;
      const columnShift = Math.floor(drift / CELL_SIZE);
      const rowShift = Math.floor((drift * 0.6) / CELL_SIZE);
      const pointerPresent = pointer.presence > 0.01;

      while (ripples.length && time - ripples[0].startedAt > RIPPLE_LIFETIME) {
        ripples.shift();
      }

      for (let row = 0; row < rows; row += 1) {
        const cellRow = (((row + rowShift) % rows) + rows) % rows;
        const baseY = (row - 1) * CELL_SIZE + CELL_SIZE / 2 - shiftY;
        const waveOffset = Math.sin(baseY * 0.008 + seconds * 0.4) * 2;
        const waveStrength = Math.cos(baseY * 0.014 - seconds * 0.6);
        const pointerOffsetY = baseY - pointer.y;
        const pointerNearRow = pointerPresent && Math.abs(pointerOffsetY) < POINTER_RADIUS;

        for (let column = 0; column < columns; column += 1) {
          const cellColumn =
            (((column + columnShift) % columns) + columns) % columns;
          const cell = cells[cellRow * columns + cellColumn];
          const baseX = (column - 1) * CELL_SIZE + CELL_SIZE / 2 - shiftX;

          const wave =
            Math.sin(baseX * 0.012 + seconds * 0.9 + waveOffset) * waveStrength;
          const twinkle = Math.sin(seconds * cell.speed * 2 + cell.phase);
          let alpha =
            BASE_ALPHA + Math.max(0, wave) * WAVE_ALPHA + twinkle * 0.025;

          let pushX = 0;
          let pushY = 0;
          const dx = baseX - pointer.x;
          if (pointerNearRow && Math.abs(dx) < POINTER_RADIUS) {
            const distance = Math.hypot(dx, pointerOffsetY);
            if (distance < POINTER_RADIUS) {
              const force =
                (1 - distance / POINTER_RADIUS) ** 2 * pointer.presence;
              alpha += force * POINTER_ALPHA;
              pushX = (dx / (distance || 1)) * force * POINTER_PUSH;
              pushY = (pointerOffsetY / (distance || 1)) * force * POINTER_PUSH;
              if (Math.random() < force * 0.08) {
                cell.char = randomGlyph();
              }
            }
          }

          for (const ripple of ripples) {
            const age = time - ripple.startedAt;
            const radius = age * RIPPLE_SPEED;
            const gap = Math.abs(
              Math.hypot(baseX - ripple.x, baseY - ripple.y) - radius,
            );
            if (gap < RIPPLE_WIDTH) {
              const strength =
                (1 - gap / RIPPLE_WIDTH) * (1 - age / RIPPLE_LIFETIME);
              cell.heat = Math.max(cell.heat, strength);
              if (Math.random() < strength * 0.3) {
                cell.char = randomGlyph();
              }
            }
          }

          if (!reduceMotion && Math.random() < MUTATION_RATE) {
            cell.char = randomGlyph();
          }

          cell.offsetX += (pushX - cell.offsetX) * 0.2;
          cell.offsetY += (pushY - cell.offsetY) * 0.2;
          alpha += cell.heat * RIPPLE_ALPHA;
          cell.heat *= 0.93;

          context.globalAlpha = Math.min(1, Math.max(0, alpha * contrast));
          context.fillText(
            cell.char,
            baseX + cell.offsetX,
            baseY + cell.offsetY,
          );
        }
      }
      context.globalAlpha = 1;
    };

    const loop = (time: number) => {
      lastTime = time;
      draw(time);
      frame = requestAnimationFrame(loop);
    };

    const localPoint = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const passive = event.target instanceof Element && event.target.closest("[data-glyph-passive]");
      return {
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
        isInside:
          !passive &&
          event.clientX >= rect.left &&
          event.clientX <= rect.right &&
          event.clientY >= rect.top &&
          event.clientY <= rect.bottom,
      };
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (!isVisible) return;
      const point = localPoint(event);
      if (pointer.presence < 0.01) {
        pointer.x = point.x;
        pointer.y = point.y;
      }
      pointer.targetX = point.x;
      pointer.targetY = point.y;
      pointer.isInside = point.isInside;
    };

    const handlePointerLeave = () => {
      pointer.isInside = false;
    };

    const handlePointerDown = (event: PointerEvent) => {
      if (!isVisible) return;
      const point = localPoint(event);
      if (point.isInside) {
        ripples.push({ x: point.x, y: point.y, startedAt: performance.now() });
      }
    };

    const themeObserver = new MutationObserver(() => {
      syncTheme();
      if (!reduceMotion) {
        return;
      }
      draw(0);
      window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(() => {
        syncTheme();
        draw(0);
      }, THEME_SETTLE_DELAY);
    });
    themeObserver.observe(root, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);
    resize();
    signalReady();

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerdown", handlePointerDown);
    document.documentElement.addEventListener(
      "pointerleave",
      handlePointerLeave,
    );
    const unobserve = reduceMotion ? undefined : observeVisibility(canvas, (visible) => {
      isVisible = visible;
      if (visible) {
        frame = requestAnimationFrame(loop);
      } else {
        pointer.isInside = false;
        cancelAnimationFrame(frame);
      }
    });

    return () => {
      unobserve?.();
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      themeObserver.disconnect();
      window.clearTimeout(settleTimer);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerdown", handlePointerDown);
      document.documentElement.removeEventListener(
        "pointerleave",
        handlePointerLeave,
      );
    };
  }, []);
  return { canvasRef };
};
