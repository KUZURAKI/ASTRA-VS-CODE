const vscode = acquireVsCodeApi();
const form = document.querySelector("form");
const initial = JSON.parse(form.dataset.selection);
const selection = vscode.getState()?.selection ?? initial;
const { mode, layout, region, scene, opacity, blur } = form.elements;
const status = form.querySelector(".status");
const submit = form.querySelector('button[type="submit"]');
const upload = document.getElementById("upload");
const regionControl = document.getElementById("region-control");
const customChoice = document.getElementById("custom-choice");
const customName = document.getElementById("custom-name");
const opacityValue = document.getElementById("opacity-value");
const blurValue = document.getElementById("blur-value");
const legend = document.getElementById("scene-legend");

const target = () => selection.layout === "shared" ? "shared" : selection.mode === "all" ? region.value : selection.mode;
const paint = () => target() === "shared" ? selection.shared : selection.panels[target()] ?? selection.shared;

function updatePaint(key, value) {
  if (key === "shared") selection.shared = value;
  else selection.panels[key] = value;
  vscode.setState({ selection });
}

function syncControls() {
  const current = paint();
  regionControl.hidden = selection.layout === "shared" || selection.mode !== "all";
  legend.textContent = target() === "shared" ? "Общий фон" :
    "Фон · " + [...region.options].find(option => option.value === target()).textContent;
  customChoice.hidden = !current.media;
  customName.textContent = current.media?.name ?? "";
  scene.value = current.id;
  opacity.value = current.opacity;
  blur.value = current.blur;
  opacity.disabled = blur.disabled = current.id === "off";
  opacityValue.value = current.opacity + "%";
  blurValue.value = current.blur + " px";
}

mode.value = selection.mode;
layout.value = selection.layout;

form.addEventListener("input", (event) => {
  const input = event.target;
  if (input === mode) selection.mode = mode.value;
  if (input.name === "layout") selection.layout = layout.value;
  if (["scene", "opacity", "blur"].includes(input.name)) {
    updatePaint(target(), { ...paint(), id: scene.value, opacity: Number(opacity.value), blur: Number(blur.value) });
  }
  vscode.setState({ selection });
  syncControls();
});

upload.addEventListener("click", () => {
  upload.disabled = true;
  submit.disabled = true;
  status.textContent = "";
  vscode.postMessage({ type: "upload", target: target() });
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  upload.disabled = true;
  submit.disabled = true;
  status.textContent = "Применяю фон…";
  vscode.postMessage({ type: "apply", selection: { ...selection, enabled: true } });
});

window.addEventListener("message", ({ data }) => {
  if (data.type === "uploaded") {
    const current = data.target === "shared" ? selection.shared : selection.panels[data.target] ?? selection.shared;
    updatePaint(data.target, { ...current, id: "custom", media: data.media });
    syncControls();
  }
  if (data.type === "saved") status.textContent = "Выбор сохранён.";
  if (data.type === "error" || data.type === "upload-failed") status.textContent = "Подробности в уведомлении VS Code.";
  upload.disabled = false;
  submit.disabled = false;
});

syncControls();
submit.disabled = false;
