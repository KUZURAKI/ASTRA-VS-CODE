const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");
const {
  defaultSelection, hasActiveScene, isSelection, normalizeSelection, readSelection, writeSelection,
} = require("../selection.cjs");

const fire = { id: "anime-fire", opacity: 60, blur: 3 };
const off = { id: "off", opacity: 45, blur: 0 };
const custom = {
  id: "custom", opacity: 80, blur: 12,
  media: { file: "936a7370-ac93-45fa-8658-98fbac807fd7.mp4", kind: "video", name: "test.mp4" },
};

test("validates scenes, panel settings, blur bounds and local media names", () => {
  for (const { id } of require("../backgrounds.json")) {
    assert.equal(isSelection({ ...defaultSelection, shared: { ...fire, id } }), true);
  }
  assert.equal(isSelection({ ...defaultSelection, shared: custom }), true);
  assert.equal(isSelection({ ...defaultSelection, mode: "terminal" }), false);
  assert.equal(isSelection({ ...defaultSelection, shared: { ...fire, blur: 25 } }), false);
  assert.equal(isSelection({ ...defaultSelection, shared: { ...fire, opacity: 101 } }), false);
  assert.equal(isSelection({ ...defaultSelection, shared: { ...custom, media: { ...custom.media, file: "../a.mp4" } } }), false);
  assert.equal(isSelection({ ...defaultSelection, shared: { ...custom, media: undefined } }), false);
});

test("honors coverage, independent overrides and the global disable command", () => {
  const selection = { ...defaultSelection, layout: "separate", shared: fire, panels: { editor: off, activity: custom } };
  assert.equal(hasActiveScene(selection), true);
  assert.equal(hasActiveScene({ ...selection, mode: "editor" }), false);
  assert.equal(hasActiveScene({ ...selection, mode: "activity" }), true);
  assert.equal(hasActiveScene({ ...selection, mode: "tree" }), true);
  assert.equal(hasActiveScene({ ...selection, enabled: false }), false);
});

test("migrates both legacy modes and persists independent media and effects", async () => {
  const folder = await fs.mkdtemp(path.join(os.tmpdir(), "astra-test-"));
  const file = path.join(folder, "selection.json");
  const selection = { ...defaultSelection, layout: "separate", shared: fire, panels: { tree: custom, activity: off } };

  try {
    assert.deepEqual(await readSelection(file), defaultSelection);
    for (const [mode, expected] of [["editor", "editor"], ["sidebar", "all"]]) {
      await fs.writeFile(file, JSON.stringify({ id: "milky-way", opacity: 45, mode }));
      assert.deepEqual(await readSelection(file), {
        ...defaultSelection, mode: expected, shared: { id: "milky-way", opacity: 45, blur: 0 },
      });
    }
    await writeSelection(file, selection);
    await writeSelection(file, defaultSelection, true);
    assert.deepEqual(await readSelection(file), selection);
    assert.deepEqual(normalizeSelection({}), defaultSelection);
    assert.deepEqual(await fs.readdir(folder), ["selection.json"]);
  } finally {
    await fs.rm(folder, { recursive: true, force: true });
  }
});
