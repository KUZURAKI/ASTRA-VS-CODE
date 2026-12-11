const fs = require("node:fs/promises");
const path = require("node:path");
const { randomUUID } = require("node:crypto");
const backgrounds = require("./backgrounds.json");

const panelIds = ["activity", "tree", "editor"];
const mediaExtensions = {
  image: ["png", "jpg", "jpeg", "webp", "avif", "gif"],
  video: ["mp4", "webm"],
};
const sceneIds = new Set(["off", ...backgrounds.map(({ id }) => id)]);
const defaultSelection = {
  enabled: true,
  mode: "all",
  layout: "shared",
  shared: { id: "off", opacity: 45, blur: 0 },
  panels: {},
};

function validMedia(media) {
  return Boolean(media && Object.hasOwn(mediaExtensions, media.kind) &&
    typeof media.name === "string" && media.name.length > 0 && media.name.length <= 255 &&
    typeof media.file === "string" && /^[a-f0-9-]{36}\.[a-z0-9]+$/.test(media.file) &&
    mediaExtensions[media.kind].includes(path.extname(media.file).slice(1)));
}

function validPaint(paint) {
  return Boolean(paint && (sceneIds.has(paint.id) || paint.id === "custom") &&
    (paint.media === undefined ? paint.id !== "custom" : validMedia(paint.media)) &&
    Number.isInteger(paint.opacity) && paint.opacity >= 5 && paint.opacity <= 100 &&
    Number.isInteger(paint.blur) && paint.blur >= 0 && paint.blur <= 24);
}

function isSelection(selection) {
  if (!selection || typeof selection !== "object") return false;
  if (!Object.hasOwn(selection, "shared")) {
    return sceneIds.has(selection.id) && [undefined, "editor", "sidebar"].includes(selection.mode) &&
      validPaint({ ...selection, blur: 0 });
  }
  return typeof selection.enabled === "boolean" &&
    ["all", ...panelIds].includes(selection.mode) && ["shared", "separate"].includes(selection.layout) &&
    validPaint(selection.shared) && selection.panels && typeof selection.panels === "object" &&
    !Array.isArray(selection.panels) && Object.entries(selection.panels).every(([key, value]) =>
      panelIds.includes(key) && validPaint(value)) &&
    (selection.mediaRoot === undefined || (typeof selection.mediaRoot === "string" && path.isAbsolute(selection.mediaRoot)));
}

function normalizePaint({ id, opacity, blur, media }) {
  return media
    ? { id, opacity, blur, media: { kind: media.kind, file: media.file, name: media.name } }
    : { id, opacity, blur };
}

function normalizeSelection(selection) {
  if (!isSelection(selection)) return defaultSelection;
  if (!Object.hasOwn(selection, "shared")) {
    return {
      ...defaultSelection,
      mode: selection.mode === "sidebar" ? "all" : "editor",
      shared: { id: selection.id, opacity: selection.opacity, blur: 0 },
    };
  }
  const { enabled, mode, layout, shared, panels, mediaRoot } = selection;
  return {
    enabled, mode, layout,
    shared: normalizePaint(shared),
    panels: Object.fromEntries(panelIds.filter(id => Object.hasOwn(panels, id)).map(id => [id, normalizePaint(panels[id])])),
    ...(mediaRoot ? { mediaRoot } : {}),
  };
}

function hasActiveScene(selection) {
  const regions = selection.mode === "all" ? panelIds : [selection.mode];
  return selection.enabled && regions.some(id =>
    (selection.layout === "separate" ? selection.panels[id] ?? selection.shared : selection.shared).id !== "off");
}

async function readSelection(file, fallback = defaultSelection) {
  if (!file) return fallback;

  try {
    const selection = JSON.parse(await fs.readFile(file, "utf8"));
    return isSelection(selection) ? normalizeSelection(selection) : fallback;
  } catch (error) {
    if (error.code === "ENOENT") return fallback;
    throw error;
  }
}

async function writeSelection(file, selection, initial = false) {
  if (!isSelection(selection)) throw new Error("Не удалось распознать фон редактора.");

  const temporary = file + "." + randomUUID();
  await fs.writeFile(temporary, JSON.stringify(normalizeSelection(selection)), { mode: 0o600, flag: "wx" });

  try {
    if (initial) {
      await fs.link(temporary, file).catch(error => {
        if (error.code !== "EEXIST") throw error;
      });
    } else {
      await fs.rename(temporary, file);
    }
  } finally {
    await fs.rm(temporary, { force: true });
  }
}

module.exports = {
  defaultSelection, hasActiveScene, isSelection, mediaExtensions, normalizeSelection, panelIds, readSelection, writeSelection,
};
