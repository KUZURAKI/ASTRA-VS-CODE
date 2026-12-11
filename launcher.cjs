const fs = require("node:fs/promises");
const { watch } = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { spawn } = require("node:child_process");
const { hasActiveScene, readSelection } = require("./selection.cjs");

const app = "/Applications/Visual Studio Code.app";

function workbenchUrl(file) {
  return pathToFileURL(file).href.replace(/^file:\/\//, "vscode-file://vscode-app");
}

function connect(child, onEvent) {
  let nextId = 0;
  let buffer = "";
  const pending = new Map();
  const input = child.stdio[3];
  const output = child.stdio[4];

  function disconnect() {
    for (const { reject } of pending.values()) reject(new Error("Соединение с VS Code закрыто."));
    pending.clear();
  }

  input.on("error", disconnect);
  output.on("error", disconnect);
  output.on("end", disconnect);
  output.setEncoding("utf8").on("data", (chunk) => {
    buffer += chunk;
    let end;
    while ((end = buffer.indexOf("\0")) !== -1) {
      const response = JSON.parse(buffer.slice(0, end));
      buffer = buffer.slice(end + 1);
      const request = pending.get(response.id);
      if (!request) {
        if (response.method) onEvent(response);
        continue;
      }

      pending.delete(response.id);
      if (response.error) request.reject(new Error(response.error.message));
      else request.resolve(response.result);
    }
  });

  return (method, params, sessionId) => new Promise((resolve, reject) => {
    if (input.destroyed) {
      reject(new Error("Соединение с VS Code закрыто."));
      return;
    }
    const id = ++nextId;
    pending.set(id, { resolve, reject });
    input.write(JSON.stringify({ id, method, params, sessionId }) + "\0");
  });
}

async function start(args) {
  const bundle = path.join(__dirname, "dist");
  const [renderer, css] = await Promise.all([
    fs.readFile(path.join(bundle, "renderer.js"), "utf8"),
    fs.readFile(path.join(bundle, "renderer.css"), "utf8"),
  ]);
  const executable = await fs.realpath(path.join(app, "Contents/MacOS/Code"));
  const appRoot = path.resolve(path.dirname(executable), "../Resources/app");
  const expected = workbenchUrl(path.join(appRoot, "out/vs/code/electron-browser/workbench/workbench.html"));
  const mediaBase = workbenchUrl(bundle + "/");
  const folder = await fs.mkdtemp(path.join(os.tmpdir(), "astra-backgrounds-"));
  const prefs = path.join(folder, "selection.json");
  const env = { ...process.env, ASTRA_BACKGROUNDS_SELECTION: prefs };
  delete env.ELECTRON_RUN_AS_NODE;

  const child = spawn(executable, ["--remote-debugging-pipe", ...args], {
    stdio: ["ignore", "ignore", "ignore", "pipe", "pipe"],
    env,
  });
  const sessions = new Map();
  let active = true;
  let ready = false;
  let timer;
  let syncing = false;
  let pendingSync = false;
  const isWorkbench = url => url.split(/[?#]/, 1)[0] === expected;

  function schedule(delay = 25) {
    if (!active) return;
    if (syncing) {
      pendingSync = true;
      return;
    }
    clearTimeout(timer);
    timer = setTimeout(sync, delay);
  }

  const send = connect(child, ({ method, params, sessionId }) => {
    if (method === "Page.frameNavigated" && !params.frame.parentId) {
      for (const session of sessions.values()) {
        if (session.id !== sessionId) continue;
        session.contextId = undefined;
        session.settings = undefined;
        session.retries = 0;
        schedule();
        break;
      }
    }
    if ((method === "Target.targetCreated" || method === "Target.targetInfoChanged") &&
        isWorkbench(params.targetInfo.url)) schedule();
    if (method === "Target.targetDestroyed" && sessions.delete(params.targetId)) schedule();
  });
  const watcher = watch(folder, { persistent: false }, (_event, fileName) => {
    if (!fileName || fileName === path.basename(prefs)) schedule();
  });
  watcher.on("error", error => console.error(error.message));

  const done = new Promise((resolve, reject) => {
    child.once("error", reject);
    child.once("close", resolve);
  }).finally(async () => {
    active = false;
    watcher.close();
    clearTimeout(timer);
    await fs.rm(folder, { recursive: true, force: true });
  });

  async function setScene(session, settings, show) {
    if (!session.contextId) {
      const { frameTree } = await send("Page.getFrameTree", {}, session.id);
      if (!isWorkbench(frameTree.frame.url)) return true;
      const { executionContextId } = await send("Page.createIsolatedWorld", {
        frameId: frameTree.frame.id,
        worldName: "ASTRA Backgrounds",
      }, session.id);
      session.contextId = executionContextId;
    }

    const flags = { contextId: session.contextId, returnByValue: true };
    let result = await send("Runtime.evaluate", {
      ...flags,
      expression: 'globalThis.astraApply ? globalThis.astraApply(' + settings + ') : "missing"',
    }, session.id);

    if (result.result.value === "missing" && show) {
      result = await send("Runtime.evaluate", {
        ...flags,
        expression: renderer + "\n" +
          "globalThis.astraApply = (selection) => astraBackgroundsRenderer.apply(selection, " +
          JSON.stringify(css) + ", " + JSON.stringify(mediaBase) + ");" +
          "globalThis.astraApply(" + settings + ")",
      }, session.id);
    }

    if (result.exceptionDetails) {
      throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
    }
    return result.result.value !== false;
  }

  async function sync() {
    syncing = true;
    let retry = false;
    try {
      const { targetInfos } = await send("Target.getTargets");
      const targets = targetInfos.filter(({ type, url }) => type === "page" && isWorkbench(url));
      const open = new Set(targets.map(({ targetId }) => targetId));
      ready ||= open.size > 0;
      for (const targetId of sessions.keys()) {
        if (!open.has(targetId)) sessions.delete(targetId);
      }

      const { mediaRoot, ...selection } = await readSelection(prefs);
      const show = hasActiveScene(selection);
      const settings = JSON.stringify({
        ...selection,
        enabled: show,
        ...(mediaRoot ? { customBase: workbenchUrl(mediaRoot + "/") } : {}),
      });
      for (const targetId of open) {
        if (!show && !sessions.has(targetId)) continue;
        try {
          if (!sessions.has(targetId)) {
            const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
            sessions.set(targetId, { id: sessionId, retries: 0 });
            await send("Page.enable", {}, sessionId);
          }
          const session = sessions.get(targetId);
          if (session.settings === settings) continue;
          if (await setScene(session, settings, show)) {
            session.settings = settings;
            session.retries = 0;
          } else if (session.retries++ < 25) {
            retry = true;
          }
        } catch (error) {
          if (/закрыто/.test(error.message)) break;
          if (/execution context|context with specified id|context.*destroyed|frame.*detached/i.test(error.message)) {
            const session = sessions.get(targetId);
            if (session) {
              session.contextId = undefined;
              session.settings = undefined;
              if (session.retries++ < 25) retry = true;
            }
          } else if (/session.*(closed|not found)|target.*(closed|not found)/i.test(error.message)) {
            sessions.delete(targetId);
          } else {
            console.error(error.message);
          }
        }
      }
    } catch (error) {
      if (active && !child.killed && !/закрыто/.test(error.message)) console.error(error.message);
    } finally {
      syncing = false;
      if (pendingSync || retry) {
        schedule(pendingSync ? 25 : 250);
        pendingSync = false;
      }
    }
  }

  void send("Target.setDiscoverTargets", { discover: true, filter: [{ type: "page" }] })
    .catch(error => { if (!/закрыто/.test(error.message)) console.error(error.message); });
  schedule(0);

  return { child, send, prefs, done, isReady: () => ready };
}

async function main() {
  const args = process.argv.slice(2);
  if (args.some(arg => arg.startsWith("--remote-debugging"))) {
    throw new Error("Запускатель использует собственное локальное подключение к VS Code.");
  }
  const launched = await start(args);
  process.on("SIGINT", () => launched.child.kill("SIGTERM"));
  process.on("SIGTERM", () => launched.child.kill("SIGTERM"));
  console.log("ASTRA Backgrounds запущен. В VS Code нажми ⌘⇧P и выбери «ASTRA Backgrounds: Выбрать фон редактора».");
  await launched.done;

  if (!launched.isReady()) {
    throw new Error("Окно ASTRA не открылось. Полностью закрой уже запущенный VS Code через ⌘Q и запусти этот файл снова.");
  }
}

if (require.main === module) {
  main().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}

module.exports = { start };
