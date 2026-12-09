const vscode = acquireVsCodeApi();
const form = document.querySelector("form");
const opacity = form.elements.opacity;
const mode = form.elements.mode;
const output = form.querySelector("output");
const status = form.querySelector(".status");
const submit = form.querySelector("button");

function syncControls() {
  opacity.disabled = form.elements.scene.value === "off";
  mode.disabled = opacity.disabled;
  output.value = opacity.value + "%";
}

form.addEventListener("input", syncControls);
form.addEventListener("submit", (event) => {
  event.preventDefault();
  submit.disabled = true;
  status.textContent = "Применяю фон…";
  vscode.postMessage({ id: form.elements.scene.value, opacity: Number(opacity.value), mode: mode.value });
});

window.addEventListener("message", (event) => {
  if (event.data.type === "saved" || event.data.type === "error") {
    submit.disabled = false;
    status.textContent = event.data.type === "saved"
      ? "Выбор сохранён."
      : "Не удалось сохранить фон. Подробности в уведомлении VS Code.";
  }
});

syncControls();
submit.disabled = false;
