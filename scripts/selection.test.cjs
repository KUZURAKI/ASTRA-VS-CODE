const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");
const { defaultSelection, isSelection, readSelection, writeSelection } = require("../selection.cjs");

test("accepts each original scene and rejects invalid settings", () => {
  for (const { id } of require("../backgrounds.json")) {
    assert.equal(isSelection({ id, opacity: 60 }), true);
  }
  assert.equal(isSelection({ id: "off", opacity: 5 }), true);
  assert.equal(isSelection({ id: "../unknown", opacity: 45 }), false);
  assert.equal(isSelection({ id: "dither", opacity: 101 }), false);
  assert.equal(isSelection({ id: "dither", opacity: 50, mode: "terminal" }), false);
});

test("restores selection on launch and keeps the latest value across windows", async () => {
  const folder = await fs.mkdtemp(path.join(os.tmpdir(), "astra-test-"));
  const file = path.join(folder, "selection.json");
  const scene = { id: "milky-way", opacity: 50, mode: "sidebar" };

  try {
    assert.deepEqual(await readSelection(file), defaultSelection);
    const oldSelection = { id: "milky-way", opacity: 45 };
    await fs.writeFile(file, JSON.stringify(oldSelection));
    assert.deepEqual(await readSelection(file), { ...oldSelection, mode: "editor" });

    await writeSelection(file, scene);
    await writeSelection(file, defaultSelection, true);
    assert.deepEqual(await readSelection(file), scene);

    await writeSelection(file, defaultSelection);
    assert.deepEqual(await readSelection(file), defaultSelection);
    assert.deepEqual(await fs.readdir(folder), ["selection.json"]);
  } finally {
    await fs.rm(folder, { recursive: true, force: true });
  }
});
