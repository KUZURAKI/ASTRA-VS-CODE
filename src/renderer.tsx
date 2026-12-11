import { memo } from "react";
import { createRoot } from "react-dom/client";
import InterfaceBackgroundScene from "./astra/layout/InterfaceBackground/InterfaceBackgroundScene";
import type { InterfaceBackgroundId } from "./astra/layout/InterfaceBackground/InterfaceBackground.type";
import MinimapFilter from "./MinimapFilter";
import PanelEffects from "./PanelEffects";
import panelOutline from "./panelOutline";
import { observeSceneActivity } from "./sceneActivity";
import "./renderer.css";

const panelSelectors = { activity: ".part.activitybar", tree: ".part.sidebar", editor: ".part.editor" };

type Panel = keyof typeof panelSelectors;
type Theme = "dark" | "light";
type Paint = { opacity: number; blur: number } & (
  { id: InterfaceBackgroundId | "off" } |
  { id: "custom"; media: { kind: "image" | "video"; file: string } }
);
type Selection = {
  enabled: boolean;
  mode: "all" | Panel;
  layout: "shared" | "separate";
  shared: Paint;
  panels: Partial<Record<Panel, Paint>>;
  customBase?: string;
};
type Area = { id: Panel; element: HTMLElement; bounds: DOMRect; paint: Paint };

function releaseVideo(video: HTMLVideoElement | null) {
  if (!video) return;
  return () => {
    video.pause();
    video.removeAttribute("src");
    video.load();
  };
}

const PaintScene = memo(function PaintScene({ paint, theme, customBase }: {
  paint: Paint; theme: Theme; customBase: string | undefined;
}) {
  if (paint.id === "off") return null;
  if (paint.id !== "custom") return <InterfaceBackgroundScene id={paint.id} theme={theme} />;
  if (!customBase) return null;
  const src = new URL(paint.media.file, customBase).href;
  return paint.media.kind === "video"
    ? <video key={src} ref={releaseVideo} src={src} autoPlay muted loop playsInline />
    : <img src={src} alt="" draggable={false} />;
});

let mounted: ReturnType<typeof mount>;

function mount(css: string, mediaBase: string) {
  const workbench = document.querySelector<HTMLElement>(".monaco-workbench");
  const grid = workbench?.querySelector(":scope > .monaco-grid-view");
  if (!workbench || !grid) return;

  const panels = (Object.entries(panelSelectors) as [Panel, string][]).flatMap(([id, selector]) => {
    const element = grid.querySelector<HTMLElement>(selector);
    return element ? [{ id, element }] : [];
  });
  if (!panels.some(panel => panel.id === "editor")) return;

  const host = document.createElement("div");
  host.className = "astra-background-host";
  host.setAttribute("aria-hidden", "true");
  const styles = document.createElement("style");
  styles.textContent = css;
  grid.prepend(host);
  document.head.append(styles);

  let root: ReturnType<typeof createRoot> | undefined;
  let selection: Selection | undefined;
  let active = false;
  let frame = 0;
  let areas: Area[] = [];
  let origin: DOMRect;
  let theme: Theme = "dark";
  let key = "";

  function render() {
    if (!selection) return;
    const { customBase } = selection;
    const compositions = new Map<string, Area[]>();
    for (const area of areas) {
      const { paint } = area;
      const sceneKey = paint.id === "custom" ? `custom-${paint.media.file}` : paint.id;
      const group = compositions.get(sceneKey);
      if (group) group.push(area);
      else compositions.set(sceneKey, [area]);
    }
    const editorActive = active && areas.some(area => area.id === "editor");
    root ??= createRoot(host);
    root.render(
      <>
        {editorActive && <MinimapFilter />}
        {[...compositions].map(([sceneKey, group]) => {
          const left = Math.min(...group.map(({ bounds }) => bounds.left));
          const top = Math.min(...group.map(({ bounds }) => bounds.top));
          const width = Math.max(...group.map(({ bounds }) => bounds.right)) - left;
          const height = Math.max(...group.map(({ bounds }) => bounds.bottom)) - top;
          const sceneBounds = new DOMRect(left, top, width, height);
          const clipPath = 'path("' + group.map(({ element, bounds }) => panelOutline(element, bounds, sceneBounds)).join(" ") + '")';
          const paint = group[0].paint;
          const mixedEffects = group.some(area => area.paint.blur !== paint.blur || area.paint.opacity !== paint.opacity);
          const filterId = `astra-panel-effects-${sceneKey}`;

          return (
            <div
              key={sceneKey}
              className="astra-background-layer"
              data-theme={theme}
              data-scene={paint.id}
              data-media-base={mediaBase}
              hidden={!active}
              style={{ left: left - origin.left, top: top - origin.top, width, height, clipPath }}
            >
              {mixedEffects && <PanelEffects id={filterId} bounds={sceneBounds} areas={group} />}
              <div className="astra-background-scene"
                style={mixedEffects ? { filter: `url("#${filterId}")` } : {
                  opacity: paint.opacity / 100,
                  filter: paint.blur ? `blur(${paint.blur}px)` : undefined,
                }}>
                {(paint.id !== "custom" || active) &&
                  <PaintScene paint={paint} theme={theme} customBase={customBase} />}
              </div>
            </div>
          );
        })}
      </>,
    );
  }

  function paintPanel(panel: Panel) {
    return selection?.layout === "separate" ? selection.panels[panel] ?? selection.shared : selection?.shared;
  }

  function clearPanels() {
    for (const { element } of panels) delete element.dataset.astraRegion;
  }

  const syncLayout = () => {
    if (!active || !selection) return;
    if (workbench.matches(".hc-light, .hc-black")) {
      clearPanels();
      areas = [];
      render();
      return;
    }
    theme = workbench.matches(".vs") ? "light" : "dark";
    origin = grid.getBoundingClientRect();
    areas = panels.flatMap(({ id, element }) => {
      const bounds = element.getBoundingClientRect();
      const paint = paintPanel(id);
      const visible = bounds.width > 0 && bounds.height > 0 && (selection?.mode === "all" || selection?.mode === id) &&
        (id !== "editor" || [...element.querySelectorAll(".editor-instance .monaco-editor")].some(node => node.checkVisibility()));
      if (visible && paint && paint.id !== "off") {
        element.dataset.astraRegion = id;
        return [{ id, element, bounds, paint }];
      }
      delete element.dataset.astraRegion;
      return [];
    });
    render();
  };

  const requestLayout = () => {
    if (!active || frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      syncLayout();
    });
  };
  const sizeObserver = new ResizeObserver(requestLayout);
  const positionObserver = new MutationObserver(requestLayout);
  const editor = panels.find(panel => panel.id === "editor")?.element;
  const tabsObserver = new MutationObserver(mutations => {
    const selector = ".editor-instance, .monaco-editor, .editor-container, .tab.active";
    const relevant = mutations.some(mutation => mutation.type === "attributes"
      ? (mutation.target as Element).matches(".tab, .editor-instance")
      : [...mutation.addedNodes, ...mutation.removedNodes].some(node =>
        node instanceof Element && (node.matches(selector) || node.querySelector(selector))));
    if (relevant) requestLayout();
  });
  const watchLayout = () => {
    sizeObserver.observe(grid);
    positionObserver.observe(workbench, { attributes: true, attributeFilter: ["class"] });
    for (const { element } of panels) {
      sizeObserver.observe(element);
      positionObserver.observe(element, { attributes: true, attributeFilter: ["class", "style"] });
    }
    if (editor) tabsObserver.observe(editor, {
      childList: true, subtree: true, attributes: true, attributeFilter: ["class", "style"],
    });
  };

  function stopLayout() {
    tabsObserver.disconnect();
    positionObserver.disconnect();
    sizeObserver.disconnect();
    cancelAnimationFrame(frame);
    frame = 0;
  }

  const stopActivity = observeSceneActivity((focused, release) => {
    active = focused;
    if (active) {
      watchLayout();
      syncLayout();
      return;
    }
    stopLayout();
    clearPanels();
    if (release) {
      root?.unmount();
      root = undefined;
      areas = [];
    } else if (root) {
      render();
    }
  });

  return {
    update(next: Selection) {
      const nextKey = JSON.stringify(next);
      if (nextKey === key) return;
      key = nextKey;
      selection = next;
      if (active) syncLayout();
    },
    dispose() {
      stopActivity();
      clearPanels();
      stopLayout();
      root?.unmount();
      host.remove();
      styles.remove();
    },
  };
}

export function apply(selection: Selection, css: string, mediaBase: string) {
  if (!selection.enabled || !selection.shared) {
    mounted?.dispose();
    mounted = undefined;
    return true;
  }

  mounted ??= mount(css, mediaBase);
  if (!mounted) return false;
  mounted.update(selection);
  return true;
}
