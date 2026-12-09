import { CLICK_LIFE, MAX_CLICKS, MAX_TRAIL, TRAIL_LIFE, TRAIL_STEP } from "./GradientASCII.type";
import type { Point } from "./GradientASCII.type";

export const createGradientASCIIInput = (
  canvas: HTMLCanvasElement,
  enabled: boolean,
  isActive: () => boolean,
  wake: () => void,
) => {
  const clickData = new Float32Array(MAX_CLICKS * 4);
  const trailData = new Float32Array(MAX_TRAIL * 4);
  const clicks: Point[] = [];
  const trail: Point[] = [];
  const pointer = { x: 0, y: 0, inside: false };

  const updateInput = (dt: number) => {
    trail.forEach(point => {
      point.age += dt;
    });
    while (trail.length && trail[trail.length - 1].age > TRAIL_LIFE) trail.pop();
    for (let i = 0; i < MAX_TRAIL; i++) {
      const point = trail[i];
      if (!point) {
        trailData[i * 4 + 2] = 0;
        continue;
      }
      const k = 1 - point.age / TRAIL_LIFE;
      trailData.set([point.x, point.y, k * k, 0], i * 4);
    }
    clicks.forEach(click => {
      click.age += dt;
    });
    while (clicks.length && clicks[clicks.length - 1].age > CLICK_LIFE) clicks.pop();
    for (let i = 0; i < MAX_CLICKS; i++) {
      const click = clicks[i];
      if (!click) {
        clickData[i * 4 + 3] = 0;
        continue;
      }
      const k = click.age / CLICK_LIFE;
      const envelope = Math.min(1, click.age / 0.08) * (1 - k) * (1 - k);
      clickData.set([click.x, click.y, click.age, envelope], i * 4);
    }
  };

  const locate = (event: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) / Math.max(1, rect.width);
    const y = 1 - (event.clientY - rect.top) / Math.max(1, rect.height);
    const aspect = rect.width / Math.max(1, rect.height);
    pointer.inside = x >= 0 && x <= 1 && y >= 0 && y <= 1;
    pointer.x = (x - 0.5) * aspect;
    pointer.y = y - 0.5;
  };

  const onPointerMove = (event: PointerEvent) => {
    if (!isActive()) return;
    locate(event);
    if (!pointer.inside) return;
    const head = trail[0];
    const gap = head ? Math.hypot(pointer.x - head.x, pointer.y - head.y) : Infinity;
    if (gap < TRAIL_STEP) return;
    if (head && head.age < 0.1) {
      const steps = Math.min(6, Math.floor(gap / (TRAIL_STEP * 2)));
      for (let i = 1; i <= steps; i++) {
        const k = i / (steps + 1);
        trail.unshift({ x: head.x + (pointer.x - head.x) * k, y: head.y + (pointer.y - head.y) * k, age: 0 });
      }
    }
    trail.unshift({ x: pointer.x, y: pointer.y, age: 0 });
    trail.length = Math.min(trail.length, MAX_TRAIL);
    wake();
  };

  const onPointerDown = (event: PointerEvent) => {
    if (!isActive()) return;
    locate(event);
    if (!pointer.inside) return;
    clicks.unshift({ x: pointer.x, y: pointer.y, age: 0 });
    if (clicks.length > MAX_CLICKS) clicks.pop();
    wake();
  };

  if (enabled) {
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
  }

  return {
    clickData,
    trailData,
    updateInput,
    reset() {
      trail.length = 0;
      clicks.length = 0;
      trailData.fill(0);
      clickData.fill(0);
    },
    get active() {
      return clicks.length > 0 || trail.length > 0;
    },
    dispose() {
      if (!enabled) return;
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
    },
  };
};
