import { SCENE_INTERACTIVE_CONTROL } from "./SceneCanvas.type";

export const trackScenePointer = (
  canvas: HTMLCanvasElement,
  preview: boolean,
  onPress: (x: number, y: number) => void,
) => {
  const pointer = { x: .5, y: .5, inside: false };
  let active = false;

  const move = (event: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    pointer.x = (event.clientX - rect.left) / Math.max(1, rect.width);
    pointer.y = 1 - (event.clientY - rect.top) / Math.max(1, rect.height);
    pointer.inside = pointer.x >= 0 && pointer.x <= 1 && pointer.y >= 0 && pointer.y <= 1;
  };

  const leave = () => {
    pointer.inside = false;
  };

  const press = (event: PointerEvent) => {
    if (event.button !== 0 || (event.target instanceof Element && event.target.closest(SCENE_INTERACTIVE_CONTROL))) return;
    move(event);
    if (pointer.inside) onPress(pointer.x, pointer.y);
  };

  const playback = (playing: boolean) => {
    if (preview || active === playing) return;
    active = playing;
    if (playing) {
      window.addEventListener("pointermove", move, { passive: true });
      window.addEventListener("pointerdown", press, { passive: true });
      document.documentElement.addEventListener("pointerleave", leave);
    } else {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", press);
      document.documentElement.removeEventListener("pointerleave", leave);
      leave();
    }
  };

  return { pointer, playback };
};
