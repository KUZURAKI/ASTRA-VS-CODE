const vscode = require("vscode");
const { randomBytes } = require("node:crypto");
const backgrounds = require("./backgrounds.json");
const { defaultSelection, isSelection, readSelection, normalizeSelection, writeSelection } = require("./selection.cjs");
const options = [{ id: "off", title: "Фон темы" }, ...backgrounds];

function gallery(webview, mediaRoot, selection, live) {
  const resource = (...segments) => webview.asWebviewUri(vscode.Uri.joinPath(mediaRoot, ...segments));
  const nonce = randomBytes(18).toString("base64");
  const cards = options.map(({ id, title }) => {
    const preview = id === "off"
      ? '<span class="preview theme-preview" aria-hidden="true"><code>const ready = true;</code></span>'
      : '<img class="preview" alt="" src="' + resource("previews", id + ".webp") + '">';
    return `
      <label class="card">
        <input type="radio" name="scene" value="${id}" ${selection.id === id ? "checked" : ""}>
        ${preview}
        <span class="caption">${title}</span>
      </label>`;
  }).join("");

  return `<!DOCTYPE html>
  <html lang="ru">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1">
      <meta http-equiv="Content-Security-Policy" content="default-src 'none'; form-action 'none'; img-src ${webview.cspSource}; style-src ${webview.cspSource}; script-src 'nonce-${nonce}'">
      <link rel="stylesheet" href="${resource("gallery.css")}">
      <title>Фоны из ASTRA-HUB</title>
    </head>
    <body>
      <main>
        <h1>Фоны из ASTRA-HUB</h1>
        <form>
          <fieldset>
            <legend>Фон редактора</legend>
            <div class="grid">${cards}</div>
          </fieldset>
          <footer>
            <label for="mode">Область фона</label>
            <select id="mode" name="mode">
              <option value="editor" ${selection.mode === "editor" ? "selected" : ""}>Режим 1 — редактор и мини-карта</option>
              <option value="sidebar" ${selection.mode === "sidebar" ? "selected" : ""}>Режим 2 — код, вкладки и панели слева</option>
            </select>
            <label for="opacity">Интенсивность <output for="opacity">${selection.opacity}%</output></label>
            <input id="opacity" name="opacity" type="range" min="5" max="100" value="${selection.opacity}">
            <button type="submit" disabled>${live ? "Применить" : "Сохранить выбор"}</button>
            ${live ? "" : '<p>Для показа фона открой VS Code через «Запустить ASTRA Backgrounds.command» из папки проекта.</p>'}
            <p class="status" role="status"></p>
          </footer>
        </form>
      </main>
      <script nonce="${nonce}" src="${resource("gallery.js")}"></script>
    </body>
  </html>`;
}

async function activate(context) {
  const file = process.env.ASTRA_BACKGROUNDS_SELECTION;
  const storedSelection = () => normalizeSelection(context.globalState.get("selection", defaultSelection));
  if (file) await writeSelection(file, storedSelection(), true).catch(report);
  let panel;
  let applying = false;

  async function apply(selection) {
    if (applying || !isSelection(selection)) return false;

    applying = true;
    try {
      await context.globalState.update("selection", normalizeSelection(selection));
      if (file) await writeSelection(file, selection);
      return true;
    } catch (error) {
      report(error);
      return false;
    } finally {
      applying = false;
    }
  }

  function report(error) {
    void vscode.window.showErrorMessage("ASTRA Backgrounds — " + error.message);
  }

  context.subscriptions.push(
    vscode.commands.registerCommand("astraBackgrounds.choose", async () => {
      if (panel) {
        panel.reveal();
        return;
      }

      try {
        const selection = await readSelection(file, storedSelection());
        if (panel) {
          panel.reveal();
          return;
        }

        const mediaRoot = vscode.Uri.joinPath(context.extensionUri, "media");
        const galleryPanel = vscode.window.createWebviewPanel(
          "astraBackgrounds.gallery",
          "ASTRA Backgrounds",
          vscode.ViewColumn.Active,
          { enableScripts: true, localResourceRoots: [mediaRoot] },
        );
        panel = galleryPanel;
        galleryPanel.webview.html = gallery(galleryPanel.webview, mediaRoot, selection, Boolean(file));
        const listener = galleryPanel.webview.onDidReceiveMessage(async (message) => {
          const success = await apply(message);
          if (success && file && panel === galleryPanel) {
            galleryPanel.dispose();
          } else {
            await galleryPanel.webview.postMessage({ type: success ? "saved" : "error" });
          }
        });
        galleryPanel.onDidDispose(() => {
          listener.dispose();
          panel = undefined;
        });
      } catch (error) {
        report(error);
      }
    }),
    vscode.commands.registerCommand("astraBackgrounds.disable", async () => {
      try {
        const selection = { ...await readSelection(file, storedSelection()), id: "off" };
        if (!await apply(selection)) return;

        if (panel) {
          const mediaRoot = vscode.Uri.joinPath(context.extensionUri, "media");
          panel.webview.html = gallery(panel.webview, mediaRoot, selection, Boolean(file));
        }
        void vscode.window.showInformationMessage("Фон редактора отключён.");
      } catch (error) {
        report(error);
      }
    }),
  );
}

module.exports = { activate };
