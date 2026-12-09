import { createRoot } from "react-dom/client";
import InterfaceBackgroundScene from "./astra/layout/InterfaceBackground/InterfaceBackgroundScene";
import type { InterfaceBackgroundId } from "./astra/layout/InterfaceBackground/InterfaceBackground.type";
import MinimapFilter from "./MinimapFilter";
import panelOutline from "./panelOutline";
import "./renderer.css";

type Mode = "editor" | "sidebar";
type Selection = { id: InterfaceBackgroundId | "off"; opacity: number; mode?: Mode };

let current: Selection | undefined;
let mounted: ReturnType<typeof mount>;

function mount(id: InterfaceBackgroundId, css: string, mediaBase: string) {
  const workbench = document.querySelector<HTMLElement>(".monaco-workbench");
  const grid = workbench?.querySelector(":scope > .monaco-grid-view");
  const editor = grid?.querySelector(".part.editor");
  const content = editor?.querySelector(":scope > .content");
  if (!workbench || !grid || !editor || !content) return;

  const panels = [...grid.querySelectorAll(".part:is(.editor, .sidebar, .activitybar)")];
  const layer = document.createElement("div");
  layer.className = "astra-background-layer";
  layer.dataset.mediaBase = mediaBase;
  layer.setAttribute("aria-hidden", "true");
  const styles = document.createElement("style");
  styles.textContent = css;
  grid.prepend(layer);
  document.head.append(styles);

  const syncLayout = () => {
    layer.dataset.theme = workbench.matches(".vs, .hc-light") ? "light" : "dark";
    const extended = workbench.dataset.astraMode === "sidebar";
    const gridBounds = grid.getBoundingClientRect();
    const areas = (extended ? panels : [editor]).flatMap(panel => {
      const bounds = panel.getBoundingClientRect();
      return bounds.width && bounds.height ? [{ panel, bounds }] : [];
    });

    const left = Math.min(...areas.map(({ bounds }) => bounds.left));
    const top = Math.min(...areas.map(({ bounds }) => bounds.top));
    const right = Math.max(...areas.map(({ bounds }) => bounds.right));
    const bottom = Math.max(...areas.map(({ bounds }) => bounds.bottom));
    const sceneBounds = extended && areas.length
      ? new DOMRect(left, top, right - left, bottom - top)
      : content.getBoundingClientRect();

    layer.style.left = (sceneBounds.left - gridBounds.left) + "px";
    layer.style.top = (sceneBounds.top - gridBounds.top) + "px";
    layer.style.width = sceneBounds.width + "px";
    layer.style.height = sceneBounds.height + "px";
    const outlines = areas.map(({ panel, bounds }) => panelOutline(panel, bounds, sceneBounds));
    layer.style.clipPath = outlines.length ? 'path("' + outlines.join(" ") + '")' : "inset(100%)";
  };

  let frame = 0;
  const requestLayout = () => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      syncLayout();
    });
  };
  const sizeObserver = new ResizeObserver(requestLayout);
  sizeObserver.observe(grid);
  sizeObserver.observe(content);
  const positionObserver = new MutationObserver(requestLayout);
  positionObserver.observe(workbench, { attributes: true, attributeFilter: ["class"] });
  for (const panel of panels) {
    sizeObserver.observe(panel);
    positionObserver.observe(panel, { attributes: true, attributeFilter: ["class", "style"] });
  }

  const root = createRoot(layer);
  root.render(
    <>
      <MinimapFilter />
      <div className="astra-background-scene">
        <InterfaceBackgroundScene id={id} />
      </div>
    </>,
  );

  return {
    update(selection: Selection) {
      workbench.dataset.astraMode = selection.mode ?? "editor";
      layer.style.setProperty("--astra-scene-opacity", String(selection.opacity / 100));
      syncLayout();
    },
    dispose() {
      delete workbench.dataset.astraMode;
      positionObserver.disconnect();
      sizeObserver.disconnect();
      cancelAnimationFrame(frame);
      root.unmount();
      layer.remove();
      styles.remove();
    },
  };
}

export function apply(selection: Selection, css: string, mediaBase: string) {
  if (selection.id !== current?.id) {
    mounted?.dispose();
    mounted = undefined;

    if (selection.id !== "off") {
      mounted = mount(selection.id, css, mediaBase);
      if (!mounted) return false;
    }
  }

  if (selection.id !== current?.id || selection.opacity !== current?.opacity || selection.mode !== current?.mode) {
    mounted?.update(selection);
    current = selection;
  }

  return true;
}
