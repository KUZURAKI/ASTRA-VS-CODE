const vscode = require("vscode");
const fs = require("node:fs/promises");
const path = require("node:path");
const { randomBytes, randomUUID } = require("node:crypto");
const backgrounds = require("./backgrounds.json");
const {
  defaultSelection, isSelection, mediaExtensions, normalizeSelection, panelIds, readSelection, writeSelection,
} = require("./selection.cjs");

const options = [{ id: "off", title: "Фон темы" }, ...backgrounds];
const labels = { activity: "Навигация", tree: "Дерево проекта", editor: "Редактор кода" };

function escapeAttribute(value) {
  return value.replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}

function gallery(webview, mediaRoot, selection, live) {
  const resource = (...segments) => webview.asWebviewUri(vscode.Uri.joinPath(mediaRoot, ...segments));
  const nonce = randomBytes(18).toString("base64");
  const cards = options.map(({ id, title }) => {
    const preview = id === "off"
      ? '<span class="preview theme-preview" aria-hidden="true"><code>const ready = true;</code></span>'
      : '<img class="preview" loading="lazy" decoding="async" alt="" src="' + resource("previews", id + ".webp") + '">';
    return `
      <label class="card">
        <input type="radio" name="scene" value="${id}">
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
      <title>Фоны ASTRA</title>
    </head>
    <body>
      <main>
        <h1>Фоны ASTRA</h1>
        <form data-selection="${escapeAttribute(JSON.stringify(selection))}">
          <fieldset class="controls">
            <legend>Область фона</legend>
            <label for="mode">Режим</label>
            <select id="mode" name="mode">
              <option value="all">1 — навигация, дерево и редактор</option>
              <option value="editor">2 — только редактор</option>
              <option value="tree">3 — только дерево проекта</option>
              <option value="activity">4 — только навигация</option>
            </select>
            <label><input type="radio" name="layout" value="shared"> Общий фон</label>
            <label><input type="radio" name="layout" value="separate"> Разные фоны</label>
            <label id="region-control" hidden>Настроить
              <select name="region">
                ${panelIds.map(id => `<option value="${id}">${labels[id]}</option>`).join("")}
              </select>
            </label>
          </fieldset>
          <fieldset>
            <legend id="scene-legend">Фон</legend>
            <div class="grid">${cards}</div>
            <div class="custom">
              <button type="button" id="upload">Загрузить фото или видео…</button>
              <label id="custom-choice" hidden>
                <input type="radio" name="scene" value="custom">
                <span id="custom-name"></span>
              </label>
            </div>
          </fieldset>
          <footer>
            <label for="opacity">Интенсивность <output id="opacity-value" for="opacity"></output></label>
            <input id="opacity" name="opacity" type="range" min="5" max="100">
            <label for="blur">Размытие <output id="blur-value" for="blur"></output></label>
            <input id="blur" name="blur" type="range" min="0" max="24">
            <button type="submit" disabled>${live ? "Применить" : "Сохранить выбор"}</button>
            ${live ? "" : '<p>Для показа фона запусти VS Code через ASTRA.</p>'}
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
  const localMedia = path.join(context.globalStorageUri.fsPath, "media");
  const storedSelection = () => normalizeSelection(context.globalState.get("selection", defaultSelection));
  const publish = selection => file && writeSelection(file, { ...selection, mediaRoot: localMedia });
  if (file) await writeSelection(file, { ...storedSelection(), mediaRoot: localMedia }, true).catch(report);
  let panel;
  let applying = false;

  async function apply(input) {
    if (applying || !isSelection(input)) return false;
    applying = true;
    try {
      const selection = normalizeSelection(input);
      delete selection.mediaRoot;
      for (const paint of [selection.shared, ...Object.values(selection.panels)]) {
        if (paint.id === "custom") await fs.access(path.join(localMedia, paint.media.file));
      }
      const previous = storedSelection();
      await context.globalState.update("selection", selection);
      try {
        await publish(selection);
      } catch (error) {
        await context.globalState.update("selection", previous).catch(report);
        throw error;
      }
      return selection;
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
        const { mediaRoot: unusedMediaRoot, ...selection } = await readSelection(file, storedSelection());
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
        const uploads = new Set();
        let disposed = false;
        let uploading = false;
        let saving = false;
        galleryPanel.webview.html = gallery(galleryPanel.webview, mediaRoot, selection, Boolean(file));
        const post = message => disposed ? undefined : galleryPanel.webview.postMessage(message);
        const discardUploads = () => {
          for (const fileName of uploads) {
            void fs.rm(path.join(localMedia, fileName), { force: true }).catch(report);
          }
          uploads.clear();
        };

        async function upload(target) {
          if (uploading || !["shared", ...panelIds].includes(target)) return;
          uploading = true;
          try {
            const [picked] = await vscode.window.showOpenDialog({
              title: "Выбрать фон ASTRA",
              canSelectMany: false,
              filters: { "Изображения": mediaExtensions.image, "Видео": mediaExtensions.video },
            }) ?? [];
            if (!picked || disposed) {
              await post({ type: "upload-cancelled" });
              return;
            }

            const extension = path.extname(picked.fsPath).slice(1).toLowerCase();
            const kind = Object.keys(mediaExtensions).find(key => mediaExtensions[key].includes(extension));
            if (picked.scheme !== "file" || !kind) throw new Error("Выбери локальное изображение, MP4 или WebM.");
            if (!(await fs.stat(picked.fsPath)).isFile()) throw new Error("Нужен файл изображения или видео.");
            const name = path.basename(picked.fsPath).slice(0, 255);
            const fileName = randomUUID() + "." + extension;
            const destination = path.join(localMedia, fileName);
            await fs.mkdir(localMedia, { recursive: true, mode: 0o700 });
            await fs.copyFile(picked.fsPath, destination);
            if (disposed) {
              await fs.rm(destination, { force: true });
              return;
            }
            uploads.add(fileName);
            await post({ type: "uploaded", target, media: { kind, file: fileName, name } });
          } catch (error) {
            report(error);
            await post({ type: "upload-failed" });
          } finally {
            uploading = false;
          }
        }

        const listener = galleryPanel.webview.onDidReceiveMessage(async (message) => {
          if (message?.type === "upload") {
            await upload(message.target);
            return;
          }
          if (message?.type !== "apply" || saving || uploading) return;
          saving = true;
          try {
            const saved = await apply(message.selection);
            if (!saved) {
              await post({ type: "error" });
              return;
            }

            for (const paint of [saved.shared, ...Object.values(saved.panels)]) {
              if (paint.media) uploads.delete(paint.media.file);
            }
            if (file && panel === galleryPanel) galleryPanel.dispose();
            else await post({ type: "saved" });
          } finally {
            saving = false;
            if (disposed) discardUploads();
          }
        });
        galleryPanel.onDidDispose(() => {
          disposed = true;
          listener.dispose();
          panel = undefined;
          if (!saving) discardUploads();
        });
      } catch (error) {
        report(error);
      }
    }),
    vscode.commands.registerCommand("astraBackgrounds.disable", async () => {
      try {
        const selection = { ...await readSelection(file, storedSelection()), enabled: false };
        if (await apply(selection)) {
          panel?.dispose();
          void vscode.window.showInformationMessage("Фоны ASTRA отключены.");
        }
      } catch (error) {
        report(error);
      }
    }),
  );
}

module.exports = { activate };
