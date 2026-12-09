const fs = require("node:fs/promises");
const { randomUUID } = require("node:crypto");
const backgrounds = require("./backgrounds.json");

const defaultSelection = { id: "off", opacity: 45, mode: "editor" };
const sceneIds = new Set(["off", ...backgrounds.map(({ id }) => id)]);

function isSelection(selection) {
  return Boolean(selection && sceneIds.has(selection.id) &&
    (selection.mode === undefined || ["editor", "sidebar"].includes(selection.mode)) &&
    Number.isInteger(selection.opacity) && selection.opacity >= 5 && selection.opacity <= 100);
}

function normalizeSelection(selection) {
  return { ...selection, mode: selection.mode ?? defaultSelection.mode };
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

module.exports = { defaultSelection, isSelection, readSelection, normalizeSelection, writeSelection };
